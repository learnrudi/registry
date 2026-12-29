---
name: "RUDI Task Manager"
description: "Report saved progress, dependencies, blockers, handoffs and decisions for one RUDI Workspace initiative. Read only."
version: 0.9.34
category: data
tags:
  - workspace
  - initiatives
  - capability:project-management
requires:
  stacks:
    - stack:rudi-projects
---

# RUDI Task Manager

Apply the host's organization and access checks in the original working
directory before discovery. Use the Workspace operator's workspace rules
(`rudi-workspace`), including any private locator. Stop on missing or mixed
scope. Never change directories, switch owners or widen a failed lookup.

Use only the verified initiative and approved evidence. If none is selected,
ask for the initiative. Never edit tasks, reconcile teams, open an editor,
schedule a monitor, launch agents, publish or contact anyone.

Connector labels and skill badges describe context. They provide no evidence
of a provider connection, execution or acceptance. A report-only session
cannot enumerate documents, account settings or other initiatives.

Use `initiatives_report` for a verified ID in a matching MCP scope. In a
report-only session, use only `projects_report` for the bound ID. For direct
access, substitute the verified ID and directory in this example.

```sh
rudi-workspace initiatives report '{"id":"example"}' --direct --dir "<verified-folder>"
```

Add `--workspace-tree` for a categorized record and use its workspace root.
For a one-level record use `--initiative-tree` and the original owner folder.
Check the returned identity and revision against the selection. Stop on
mismatch or lost access. Run once by default. For an explicitly requested
bounded foreground check with a confirmed owner, use the requested interval
and count (for example `--every 15 --checks 4`). Compare only consecutive
successful checks of the same source. A single snapshot shows current state.

Report the source, check time, revision, owner, progress including subtasks,
blockers, waiting dependencies, decisions, items awaiting review and next
eligible task with its owner and date. Flag missing supervision. Disclose
only authorized prerequisite details. For unavailable sources say the
requirement could not be verified. Distinguish recorded completion from
independent evidence of execution, acceptance or release. Report discrepancies
in this session without changing the record.
