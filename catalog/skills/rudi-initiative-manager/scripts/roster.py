"""Prepare the next Workspace member edit from a manager's verified review.

Offline only. A caller handles identity, authority, evidence and revision checks.
Never read a project file, contact a service or execute plan content here.
"""
import json
import sys
import unicodedata

SKILL = "rudi-initiative-manager"
TITLES = {"project": "Project Manager", "campaign": "Campaign Manager", "role": "Operations Manager"}
MANAGER = "Initiative Manager"
RESERVED = tuple(name.casefold() for name in (MANAGER, *TITLES.values()))
SETUP = MANAGER + " · Setup required"
SCOPE = "Review verified work and maintain this initiative's adaptive team. Combine expertise as needed. Preserve assignments and flag decisions for the human supervisor."
LIMITS = "Planning profile only. No access, execution, external actions, task assignments or approval authority."


def require(condition, message):
    if not condition:
        raise ValueError(message)


def key(value):
    return " ".join(unicodedata.normalize("NFKC", value).casefold().split())


def label(text, limit=100):
    require(isinstance(text, str) and text.strip() == text and 0 < len(text) <= limit
            and text.isprintable(), "Invalid profile text")
    return text


def manager_profile(team, supervisor, selected, title):
    explicit = [m for m in team if m["type"] == "agent" and (
        SKILL in m.get("skills", "").replace(",", " ").split()
        or key(m["name"]) in RESERVED
        or key(m.get("role", "")).startswith(RESERVED)
        or key(m["name"]).endswith(" initiative manager"))]
    require(len(explicit) <= 1, "Multiple managers require review")
    if explicit:
        require(not selected or selected == explicit[0]["name"], "Manager changed")
        prior = explicit[0]
    elif selected:
        prior = next((m for m in team if m["name"] == selected), None)
        require(prior is not None, "Selected manager is missing")
    else:
        require(not any(key(m["name"]) in (key(title), key(MANAGER)) for m in team), "Name conflict")
        return dict(type="agent", supervisor=supervisor,
                    role=title+" · Adaptive team review", skills=SKILL,
                    context=SCOPE, permissions=LIMITS), None

    require(prior["type"] == "agent", "Manager must be an agent")
    patch = {}
    if prior.get("supervisor") != supervisor:
        require(not prior.get("supervisor") and prior.get("role") in (SETUP, title+" · Setup required")
                and SKILL in prior.get("skills", "").split(" · "), "Supervisor changed or missing")
        prefix = MANAGER if prior["role"] == SETUP else title
        patch.update(supervisor=supervisor, role=prefix+" · Adaptive team review")
    if SKILL not in prior.get("skills", "").replace(",", " ").split():
        skills = " · ".join(filter(None, [prior.get("skills"), SKILL]))
        patch["skills"] = label(skills, 600)
        context = " ".join(filter(None, [prior.get("context"), SCOPE]))
        patch["context"] = label(context, 600)
    return patch, prior


def specialist(spec, members, supervisor, task_ids):
    name = label(spec["name"])
    require("," not in name and key(name) not in RESERVED
            and not key(name).endswith(" initiative manager"), "Invalid specialist name")
    level = spec["level"]
    require(level in ("Core", "On demand"), "Invalid role level")
    duty = label(spec["duty"], 108)
    role = label(level + " · " + duty, 120)
    require(not key(duty).startswith(RESERVED), "Reserved role")
    refs = spec.get("tasks", [])
    require(isinstance(refs, list) and set(refs) <= task_ids, "Unknown task evidence")
    basis = spec.get("basis", "recurring")
    require(basis in ("recurring", "brief", "requested"), "Unknown review basis")
    prior = members.get(key(name))
    if prior:
        require(prior["type"] == "agent" and prior.get("supervisor") == supervisor
                and prior["name"] == name, "Profile conflict")
        if prior.get("role") == role:
            return None
        require(prior.get("role", "").startswith(("Core · ", "On demand · ")),
                "Retain custom profiles and review overlap")
        require(basis != "brief", "A brief cannot override existing responsibilities")
    if basis == "recurring" and len(set(refs)) < 2:
        return None
    reason = label(spec["reason"], 220)
    if prior:
        context = " ".join(filter(None, [prior.get("context"), reason]))
        return {"previous": name, "member": dict(name=name, role=role, context=label(context, 600))}
    return {"member": dict(name=name, type="agent", role=role, supervisor=supervisor,
                           permissions=LIMITS, context=reason)}


def review(snapshot, request):
    """Return at most one revision-bound proposal. Replay on a verified read."""
    plan = snapshot["plan"]
    require(plan["type"] in TITLES, "Unsupported initiative")
    require(all(snapshot.get(k) and request[k] == snapshot[k] for k in ("id", "revision"))
            and plan["type"] == request["type"], "Stale or different initiative")
    team = plan["team"]
    members = {key(m["name"]): m for m in team}
    require(len(members) == len(team), "Ambiguous roster")
    supervisor = label(request["supervisor"])
    person = members.get(key(supervisor))
    require(person and person["type"] == "human" and person["name"] == supervisor,
            "Confirm the human supervisor")
    owners = [m["name"] for m in team if m.get("access", {}).get("role") == "owner"]
    require(not owners or owners == [supervisor], "Conflicting owners")
    title = TITLES[plan["type"]]
    patch, prior = manager_profile(team, supervisor, request.get("manager"), title)
    manager = prior["name"] if prior else title
    proposals = []
    if patch:
        proposals.append({"member": dict(name=manager, **patch),
                          **({"previous": manager} if prior else {})})
    task_ids = {t["id"] for t in plan["tasks"]}
    used = {key(manager)}
    for spec in request.get("roles", []):
        identity = key(spec["name"])
        require(identity not in used, "Duplicate or conflicting proposal")
        used.add(identity)
        proposed = specialist(spec, members, supervisor, task_ids)
        if proposed:
            proposals.append(proposed)
    if not proposals:
        return None
    return {"id": snapshot["id"], "revision": snapshot["revision"], **proposals[0]}


if __name__ == "__main__":
    try:
        data = json.load(sys.stdin)
        print(json.dumps(review(data["snapshot"], data["review"]), ensure_ascii=False))
    except (ValueError, TypeError, KeyError, AttributeError):
        sys.exit("Invalid or conflicting review. Verify scope, supervisor, evidence and revision.")
