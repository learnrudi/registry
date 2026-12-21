"""Simulate normalized plan notifications and independent Project Manager reviews."""
from argparse import ArgumentParser
from copy import deepcopy
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from preview import (Access, HOSTS, ProjectManagerPreview, SCOPE, demo_access,
                     read_batch, require, result, validate_plan)


def on_event(intake, kind, plan, resolve, *, native=False):
    """Input is an explicitly linked plan change, never a conversation stream."""
    if kind not in ("plan.created", "plan.revised"):
        return result("ignored")
    try:
        validate_plan(plan)
        require((kind == "plan.created") == (plan["version"] == 1))
    except (TypeError, ValueError, RecursionError):
        return result("invalid")
    if native and plan["source"]["host"] != "codex":
        return result("unsupported")
    channel = "native" if native else "standing"
    return intake.submit(plan, resolve, channel=channel)


def checked_access(resolve):
    grant = resolve()
    require(isinstance(grant, Access) and grant.canInspect is True and grant.enabled())
    return grant


def source_key(grant):
    return (tuple(getattr(grant, field) for field in SCOPE), grant.managerAssignmentId,
            grant.supervisorId, grant.host, grant.accountId, grant.workerId, grant.planId)


class ProjectReview:
    """One serial review per linked source. No scheduler or external access."""

    def __init__(self, intake, interval_minutes=15):
        require(type(interval_minutes) is int and interval_minutes > 0)
        self.intake = intake
        self.interval = interval_minutes
        self._checkpoints = {}

    def check(self, resolve, inventory, *, now, paused=False):
        if paused:
            return result("paused")
        try:
            require(callable(inventory))
            access = checked_access(resolve)
            key = source_key(access)
            previous = self._checkpoints.get(key, {"version": 0, "checkedAt": -1})
            require(type(now) is int and now > previous["checkedAt"])
            # This inventory comes from the linked source, even with zero receipts.
            plans = deepcopy(inventory())
            require(checked_access(resolve) == access)
            require(type(plans) is list and previous["version"] <= len(plans) <= 32)
            for plan in plans:
                validate_plan(plan)
                require(access.permits(plan))
            plans.sort(key=lambda p: p["version"])
            require([p["version"] for p in plans] == list(range(1, len(plans) + 1)))
            # Stage recovery. A bad receipt or access change discards this pass.
            proposals = self.intake.reconcile(plans, access, resolve)
        except (ValueError, TypeError, OSError, RecursionError):
            return result("coverage_gap")
        checkpoint = {"version": len(plans), "checkedAt": now}
        self._checkpoints[key] = checkpoint.copy()
        return result("checked", intervalMinutes=self.interval, checkpoint=checkpoint,
                      proposals=proposals, recovered=[p["receipt"] for p in proposals],
                      scopeReviewRequired=any(p["scopeReviewRequired"] for p in proposals))


def simulate(host, plans, scenario):
    """Fictional source snapshots exist independently of the notification channel."""
    intake = ProjectManagerPreview()
    review = ProjectReview(intake)
    events = []

    def resolve():
        return demo_access(host)

    for index, plan in enumerate(plans):
        validate_plan(plan)
        if (scenario == "missed-first" and index == 0 or
                scenario == "missed-revision" and index == 1):
            continue
        kind = "plan.created" if plan["version"] == 1 else "plan.revised"
        events.append(on_event(intake, kind, plan, resolve))
        if scenario == "dual":
            events.append(on_event(intake, kind, plan, resolve, native=True))
    inventory = None if scenario == "offline" else lambda: plans
    check = review.check(resolve, inventory, now=900)
    return {"simulation": True, "events": events, "review": check}


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--host", required=True, choices=HOSTS)
    parser.add_argument("--scenario", choices=("normal", "missed-first", "missed-revision",
                                                "dual", "offline"), default="normal")
    args = parser.parse_args()
    try:
        data = simulate(args.host, read_batch(), args.scenario)
    except (TypeError, ValueError, RecursionError):
        print(json.dumps(result("invalid")))
        return 1
    print(json.dumps(data, indent=2))
    return int(data["review"]["outcome"] != "checked" or
               any(e["outcome"] not in ("proposed", "revision", "duplicate", "out_of_order")
                   for e in data["events"]))


if __name__ == "__main__":
    sys.exit(main())
