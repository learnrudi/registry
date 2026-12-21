"""Read explicitly selected fictional plans from stdin. No files, host APIs or writes."""
from argparse import ArgumentParser
from copy import deepcopy
from dataclasses import dataclass
import json
import re
import sys
import time

HOSTS = ("codex", "claude-desktop")
STATUSES = {"proposed", "ready", "running", "waiting", "needs_input",
            "review", "rework", "done", "failed", "cancelled"}
ID = re.compile(r"[a-zA-Z0-9][a-zA-Z0-9._-]{0,95}")
SCOPE = ("organizationId", "clientId", "workspaceId", "projectId", "taskId")
MAX_BYTES = 256 * 1024


def require(condition):
    if not condition:
        raise ValueError("invalid")


def exact(obj, names):
    require(type(obj) is dict and obj.keys() == set(names))


def identifier(value):
    require(type(value) is str and ID.fullmatch(value))


def text(value, limit):
    require(type(value) is str and value.strip() and len(value) <= limit and value.isprintable())


def items(values, limit, check):
    require(type(values) is list and len(values) <= limit)
    for value in values:
        check(value)


def validate_step(step):
    exact(step, ("id", "title", "status", "dependencies", "evidenceRefs"))
    identifier(step["id"])
    text(step["title"], 240)
    require(type(step["status"]) is str and step["status"] in STATUSES)
    for field in ("dependencies", "evidenceRefs"):
        values = step[field]
        items(values, 64, identifier)
        require(len(set(values)) == len(values))


def validate_plan(plan):
    exact(plan, ("schemaVersion", "scope", "source", "requester", "workerId",
                 "planId", "version", "previousVersion", "objective", "steps", "scopeChanges"))
    require(type(plan["schemaVersion"]) is int and plan["schemaVersion"] == 1)
    version, prior = plan["version"], plan["previousVersion"]
    require(type(version) is int and 1 <= version <= 2147483647)
    if version == 1:
        require(prior is None)
    else:
        require(type(prior) is int and prior == version - 1)
    identifier(plan["planId"])
    identifier(plan["workerId"])
    exact(plan["scope"], SCOPE)
    for key, value in plan["scope"].items():
        if key != "taskId" or value is not None:
            identifier(value)
    src = plan["source"]
    exact(src, ("host", "accountId", "referenceId", "sessionId", "method"))
    require(src["host"] in HOSTS and src["method"] in ("selected", "manual"))
    for field in ("accountId", "referenceId", "sessionId"):
        identifier(src[field])
    actor = plan["requester"]
    exact(actor, ("kind", "id"))
    require(actor["kind"] in ("human", "agent"))
    identifier(actor["id"])
    text(plan["objective"], 600)
    items(plan["scopeChanges"], 16, lambda value: text(value, 400))
    steps = plan["steps"]
    items(steps, 64, validate_step)
    pending = {step["id"]: set(step["dependencies"]) for step in steps}
    require(pending and len(pending) == len(steps))
    # An unknown dependency or cycle eventually leaves no ready step.
    while pending:
        ready = {name for name, deps in pending.items() if not deps}
        require(ready)
        pending = {name: deps - ready for name, deps in pending.items() if name not in ready}


@dataclass(frozen=True)
class Access:
    """Supplied by the simulator independently of the plan. No grants in input."""
    organizationId: str
    clientId: str
    workspaceId: str
    projectId: str
    taskId: str | None
    managerAssignmentId: str
    supervisorId: str
    host: str
    accountId: str
    references: tuple[tuple[str, str], ...]
    requester: tuple[str, str]
    workerId: str
    planId: str
    evidence: tuple[str, ...]
    active: bool
    supervised: bool
    canSubmit: bool
    canReturn: bool
    expiresAt: int
    canInspect: bool = False

    def enabled(self):
        return (
            self.active is True and self.supervised is True and self.canSubmit is True
            and self.canReturn is True and self.expiresAt > time.time()
            and bool(self.managerAssignmentId and self.supervisorId)
        )

    def permits(self, plan):
        src, actor = plan["source"], plan["requester"]
        return (
            self.enabled()
            and all(getattr(self, key) == plan["scope"][key] for key in SCOPE)
            and self.host == src["host"] and self.accountId == src["accountId"]
            and (src["referenceId"], src["sessionId"]) in self.references
            and (actor["kind"], actor["id"]) == self.requester
            and self.workerId == plan["workerId"] and self.planId == plan["planId"]
            and all(ref in self.evidence for step in plan["steps"] for ref in step["evidenceRefs"])
        )


def demo_access(host):
    """Explicitly fictional test bindings. Host choice never authenticates anyone."""
    require(host in HOSTS)
    codex = host == "codex"
    name = "codex" if codex else "claude"
    primary = "codex-thread" if codex else "claude-reference"
    return Access(
        organizationId="org-demo", clientId="client-north", workspaceId="ops",
        projectId="reporting", taskId="monthly", managerAssignmentId="manager-reporting",
        supervisorId="demo-supervisor", host=host, accountId=name + "-demo",
        references=((primary, name + "-one"), (name + "-followup", name + "-two")),
        requester=("human", "lead") if codex else ("agent", "coordinator"),
        workerId="analyst", planId=name + "-report", evidence=("totals-proof",),
        active=True, supervised=True, canSubmit=True, canReturn=True, canInspect=True, expiresAt=4102444800,
    )


def result(outcome, **fields):
    return dict(previewOnly=True, outcome=outcome, evidenceVerified=False,
                humanApproved=False, roadmapChanged=False, **fields)


def compare(old, new):
    before = {s["id"]: s for s in old["steps"]} if old else {}
    after = {s["id"]: s for s in new["steps"]}
    added = sorted(after.keys() - before.keys())
    removed = sorted(before.keys() - after.keys())
    changed = sorted(i for i in before.keys() & after.keys() if before[i] != after[i])
    structural = any(before[i][key] != after[i][key] for i in changed
                     for key in ("title", "dependencies"))
    declared = new["scopeChanges"] != (old["scopeChanges"] if old else [])
    objective = old is not None and old["objective"] != new["objective"]
    scope_review = bool(new["scopeChanges"] or declared or added or removed or structural or objective)
    return result("revision" if old else "proposed", proposal=deepcopy(new),
                  changes=dict(added=added, removed=removed, changed=changed,
                               scopeDeclarationChanged=declared, objectiveChanged=objective),
                  taskMatch="pending" if new["scope"]["taskId"] is None else "linked",
                  scopeReviewRequired=scope_review)


def receipt(plan):
    src = plan["source"]
    return dict(scope=deepcopy(plan["scope"]), host=src["host"], accountId=src["accountId"],
                referenceId=src["referenceId"], sessionId=src["sessionId"],
                workerId=plan["workerId"], planId=plan["planId"], version=plan["version"])


def same_delivery(a, b):
    # A retry may arrive through a different transport. All attribution must still match.
    return dict(a, source=dict(a["source"], method=b["source"]["method"])) == b


class ProjectManagerPreview:
    """Single-process, serial preview. Keep no history outside this instance."""

    def __init__(self):
        self._history = {}

    def submit(self, value, resolve, *, channel=None):
        try:
            plan = deepcopy(value)
            validate_plan(plan)
            if channel is not None:
                require(channel in ("standing", "native", "recovery"))
                plan["source"]["method"] = channel
        except (ValueError, TypeError, RecursionError):
            return result("invalid")
        try:
            access = resolve()
            if access is None:
                return result("unavailable")
            if not isinstance(access, Access) or not access.permits(plan):
                return result("denied")
            key = tuple(plan["scope"][k] for k in SCOPE[:-1]) + (access.planId,)
            reviewer = (access.managerAssignmentId, access.supervisorId)
            previous_reviewer, history = self._history.get(key, (reviewer, []))
            if previous_reviewer != reviewer or not all(access.permits(old) for old in history):
                return result("denied")
            response = self._preview(history, plan)
            # Recheck even for duplicates and conflicts before exposing any metadata.
            current = resolve()
            if current is None:
                return result("unavailable")
            if current != access or not current.permits(plan):
                return result("denied")
        except OSError:
            return result("unavailable")
        if response["outcome"] in ("revision", "proposed"):
            self._history[key] = (reviewer, history + [plan])
        if response["outcome"] in ("revision", "proposed", "duplicate"):
            response["reviewFor"] = access.managerAssignmentId
            response["receipt"] = receipt(plan)
        return response

    def reconcile(self, plans, access, resolve):
        """Match a complete authorized source snapshot against accepted revisions."""
        require(access.canInspect is True and access.enabled())
        key = tuple(getattr(access, k) for k in SCOPE[:-1]) + (access.planId,)
        reviewer, history = self._history.get(key, (None, []))
        require(len(history) <= len(plans))
        staged = ProjectManagerPreview()
        if history:
            staged._history[key] = (reviewer, history)

        def current_access():
            current = resolve()
            require(current == access and current.canInspect is True and current.enabled())
            return current

        recovered = []
        for plan in plans:
            response = staged.submit(plan, current_access, channel="recovery")
            require(response.get("receipt") == receipt(plan))
            require(response.get("reviewFor") == access.managerAssignmentId)
            if response["outcome"] in ("proposed", "revision"):
                recovered.append(response)
            else:
                require(response["outcome"] == "duplicate")
        current_access()
        if recovered:
            self._history[key] = staged._history[key]
        return recovered

    @staticmethod
    def _preview(history, plan):
        version = plan["version"]
        if version <= len(history):
            if same_delivery(history[version - 1], plan):
                return result("duplicate")
            return result("stale" if version < len(history) else "conflict")
        if version != len(history) + 1:
            return result("out_of_order")
        old = history[-1] if history else None
        if old and all(old[k] == plan[k] for k in ("objective", "steps", "scopeChanges")):
            return result("unchanged")
        return compare(old, plan)


def unique_object(pairs):
    obj = dict(pairs)
    require(len(obj) == len(pairs))
    return obj


def read_batch():
    raw = sys.stdin.buffer.read(MAX_BYTES + 1)
    require(len(raw) <= MAX_BYTES)
    batch = json.loads(raw.decode("utf-8"), object_pairs_hook=unique_object)
    require(type(batch) is list and 1 <= len(batch) <= 32)
    return batch


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--host", required=True, choices=HOSTS, help="fictional source profile")
    host = parser.parse_args().host
    try:
        batch = read_batch()
    except (ValueError, RecursionError):
        responses = [result("invalid")]
    else:
        intake = ProjectManagerPreview()
        responses = [intake.submit(plan, lambda: demo_access(host)) for plan in batch]
    print(json.dumps(responses, indent=2))
    return int(any(r["outcome"] not in ("proposed", "revision", "duplicate", "unchanged") for r in responses))


if __name__ == "__main__":
    sys.exit(main())
