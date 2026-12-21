"""Turn a worker's minimal, in-context observations into a local plan preview."""
from argparse import ArgumentParser
from copy import deepcopy
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from automatic import ProjectReview, on_event
from preview import (HOSTS, SCOPE, Access, ProjectManagerPreview, demo_access, exact,
                     identifier, items, read_batch, require, result, validate_plan)


def proposed_steps(event, previous):
    def check(step):
        exact(step, ("id", "title", "dependencies"))
        identifier(step["id"])

    items(event["steps"], 64, check)
    prior = {s["id"]: s for s in previous["steps"]} if previous else {}
    steps = []
    for spec in event["steps"]:
        old = prior.get(spec["id"])
        if (old and previous["objective"] == event["objective"]
                and all(old[k] == v for k, v in spec.items())):
            steps.append(deepcopy(old))
        else:
            steps.append(dict(spec, status="proposed", evidenceRefs=[]))
    return steps


def material_fields(event, previous):
    common = ("kind", "id", "after")
    if event["kind"] == "progress":
        exact(event, (*common, "stepId", "status", "evidenceRefs"))
        steps = deepcopy(previous["steps"])
        step = next((s for s in steps if s["id"] == event["stepId"]), None)
        require(step is not None)
        step.update(status=event["status"], evidenceRefs=event["evidenceRefs"])
        return dict(objective=previous["objective"], steps=steps,
                    scopeChanges=previous["scopeChanges"])
    if event["kind"] == "direction":
        exact(event, (*common, "objective", "steps"))
    else:
        require(event["kind"] == "revision")
        exact(event, (*common, "objective", "steps", "scopeChanges"))
    return dict(objective=event["objective"], steps=proposed_steps(event, previous),
                scopeChanges=event.get("scopeChanges", []))


class ConversationCapture:
    """One authorized worker plan. Source snapshots and intake receipts are separate."""

    def __init__(self, binding):
        require(isinstance(binding, Access))
        self._binding = binding
        self._records = {}
        self._missing = set()
        self._intake = ProjectManagerPreview()
        self._review = ProjectReview(self._intake)

    def _current(self, resolve):
        access = resolve()
        if access != self._binding or not self._binding.enabled():
            raise PermissionError
        return self._binding

    def observe(self, event, resolve, *, source, deliver=True):
        """The host supplies a verified (reference, session) pair outside the observation."""
        try:
            grant = self._current(resolve)
            if source not in grant.references:
                return result("denied")
            event = deepcopy(event)
            require(type(event) is dict and "kind" in event)
            kind = event["kind"]
            if kind in ("context", "question", "idea"):
                exact(event, ("kind",))
                return result("ignored")
            require(kind in ("direction", "revision", "progress"))
            identifier(event.get("id"))
            key = event["id"]
            seen = self._records.get(key)
            if seen:
                original, pair, plan = seen
                if event != original or pair != source:
                    return result("conflict")
            else:
                require("after" in event)
                last = next(reversed(self._records), None)
                if event["after"] is not None:
                    identifier(event["after"])
                if event["after"] != last or (last is None) != (kind == "direction"):
                    # Missing source data cannot be repaired from delivery receipts.
                    if event["after"] is not None and event["after"] not in self._records:
                        self._current(resolve)
                        self._missing.add(key)
                    return result("out_of_order")
                previous = self._records[last][2] if last else None
                changes = material_fields(event, previous)
                version = len(self._records) + 1
                plan = dict(schemaVersion=1, planId=grant.planId, workerId=grant.workerId,
                            scope={k: getattr(grant, k) for k in SCOPE},
                            requester=dict(kind=grant.requester[0], id=grant.requester[1]),
                            source=dict(host=grant.host, accountId=grant.accountId,
                                        referenceId=source[0], sessionId=source[1], method="selected"),
                            version=version, previousVersion=version - 1 or None, **changes)
                validate_plan(plan)
                if not self._current(resolve).permits(plan):
                    return result("denied")
                if previous and all(previous[k] == v for k, v in changes.items()):
                    self._missing.discard(key)
                    return result("unchanged")
                if version > 32:
                    self._missing.add(key)
                    return result("coverage_gap")
                self._missing.discard(key)
                # Keep an independent source snapshot even if dispatch is lost.
                self._records[key] = (event, source, plan)
            if not deliver:
                self._current(resolve)
                return result("pending")
            name = "plan.created" if plan["version"] == 1 else "plan.revised"
            response = on_event(self._intake, name, plan, lambda: self._current(resolve))
            if "receipt" in response:
                response["eventId"] = key
            elif response["outcome"] == "out_of_order":
                response["pendingDelivery"] = True
            return response
        except PermissionError:
            return result("denied")
        except OSError:
            return result("unavailable")
        except (KeyError, ValueError, TypeError, RecursionError):
            return result("invalid")

    def review(self, resolve, *, now):
        def inventory():
            require(self._records and not self._missing)
            return [plan for _, _, plan in self._records.values()]

        report = self._review.check(lambda: self._current(resolve), inventory, now=now)
        if report["outcome"] == "checked":
            ids = list(self._records)
            report["eventIds"] = [ids[r["version"] - 1] for r in report["recovered"]]
        return report


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--host", required=True, choices=HOSTS)
    parser.add_argument("--miss", type=int, help="Withhold one numbered observation, counting from 1")
    args = parser.parse_args()
    grant = demo_access(args.host)
    capture = ConversationCapture(grant)
    try:
        events = read_batch()
        require(args.miss is None or 1 <= args.miss <= len(events))
    except (ValueError, RecursionError):
        print(json.dumps(result("invalid")))
        return 1
    outputs = []
    for index, event in enumerate(events, 1):
        response = capture.observe(event, lambda: grant, source=grant.references[0],
                                   deliver=index != args.miss)
        outputs.append(response)
        if not response.get("pendingDelivery") and response["outcome"] not in (
                "ignored", "unchanged", "proposed", "revision", "pending", "duplicate"):
            print(json.dumps(response))
            return 1
    report = capture.review(lambda: grant, now=900)
    print(json.dumps(dict(simulation=True, events=outputs, review=report), indent=2))
    return int(report["outcome"] != "checked")


if __name__ == "__main__":
    sys.exit(main())
