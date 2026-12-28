# Preparing a member edit

For a pending manager, retain the exact `rudi-initiative-manager` badge when
adding another skill. Separate badges with a spaced middle dot. Never infer
manager authority from a name or a phrase containing part of the identifier.
Confirm the human supervisor and leave conflicting assignments for review.

The manager interprets the work and checks equivalent responsibilities
before proposing a change. This optional Python 3 helper validates the
proposal. It has no filesystem discovery, provider access or write mode.
Run `python3 -IB scripts/roster.py` using the installed skill's absolute
script path from the original workspace. Pass JSON on stdin in memory.

Use a minimal snapshot from the current authorized read, including the Team
and task IDs. Use the exact supervisor spelling. Include an existing custom
manager's name in `manager` only when the assignment is confirmed.
Use a verified task set for recurring work. Reserve `basis` values
`brief` for initial approved responsibilities and `requested` for an
explicit request. Never insert private detail into role text or reasons.

```json
{
  "snapshot": {
    "id": "example",
    "revision": "r1",
    "plan": {
      "type": "campaign",
      "team": [{"type": "human", "name": "Sam"}],
      "tasks": [{"id": "t1"}, {"id": "t2"}]
    }
  },
  "review": {
    "id": "example",
    "revision": "r1",
    "type": "campaign",
    "supervisor": "Sam",
    "roles": [{
      "name": "Research Analyst",
      "duty": "Check audience fit",
      "level": "Core",
      "tasks": ["t1", "t2"],
      "reason": "Two audience reviews need the same qualification checks."
    }]
  }
}
```

The first proposal adds the Campaign Manager with skill `rudi-initiative-manager`. After verifying that save and
rechecking the binding, update both revisions from the new read. The
second proposal adds the analyst. The next review returns `null`.
The helper cannot authenticate the caller or authorize writes. Reject
any change in owner, initiative, scope, supervisor or caller between steps.
Use the approved Workspace edit route only, with its own revision checks.
