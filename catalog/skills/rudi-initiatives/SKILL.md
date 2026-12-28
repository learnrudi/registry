---
name: "RUDI Initiatives"
description: "List, find, open, create or update Workspace projects, campaigns and operations by name or ID, including tasks, dependencies and deliverables."
version: 0.1.5
category: data
tags:
  - workforce
  - capability:project-management
requires:
  stacks:
    - stack:rudi-projects
---

# RUDI Initiatives

Apply the host's organization and access checks in the original working
directory before discovery. Use the Workspace operator's workspace rules
(`rudi-workforce`), including any private locator. Stop on missing or mixed
scope. Never change directories, switch owners or widen a failed lookup.

The hosted **RUDI Workspace Owner** connector lists the signed-in RUDI portfolio.
Use `initiatives_list` with `status` set to `Current` (default, excludes archived),
`Active`, `Completed`, `Paused`, `Archived` or `All`. Follow `nextOffset` until null,
including empty pages. Check `writable` before an edit. Original projects,
client-labeled RUDI plans and shared views are read-only in this connector.
The local CLI and stdio MCP keep their folder scope and existing arguments.

The 0.9.29 CLI supports `rudi-projects initiatives list`, `initiatives read`,
`initiatives create`, `initiatives update` and `tasks save`. Inspect grouped
commands with `rudi-projects --help initiatives create`. Prefer MCP names
`initiatives_list`, `initiatives_read`, `initiatives_create`, `initiatives_update`
and `tasks_save`. The short CLI verbs and `projects_*` names are compatibility
aliases for the same 32 operations. Use only one name per edit. The restricted
report-only session still exposes only `projects_report`.

Use `teams_member_save` (CLI `member`) for profiles and `teams_inbox` (CLI
`inbox`) for direct assignments. Set `task.assignee` in `tasks_save` to the
full list of exact Team names separated by commas. Omit it to keep the list
or send an empty string to clear it. Confirm a human supervisor before
assigning an AI teammate. Assignments never launch agents or grant access.

Use `project`, `campaign` or `operation` when creating an initiative.
An Operation is stored as `role`. New campaigns default to Deliverables.
Select `"capabilities":["deliverables","outreach"]` to add Prospects, Sequences
and Pipeline. Older campaign records without capabilities keep Outreach.
Changing the displayed tools preserves existing records. Tool visibility
does not change access. Local commands never select a hosted plan by name.

Use the selected workspace's locator or the scoped `projects_list` result.
Keep explicit owner, unit and type filters. Use `project`, `campaign` and
`role` for Projects, Campaigns and Operations respectively.

- **List** by default. Group by unit or type and flag incomplete coverage.
  A type alone filters the list. Keep an explicit ID exact.
- **Find** by full name or ID. Ask which match when ambiguous. A reference
  alone returns the verified match and link. Only open on explicit request
  after `projects_read` confirms identity. A miss never opens or creates.
- **Create** only on request. Check for duplicate names and IDs within the
  authorized owner. Confirm the folder, type, slug ID, name and start month
  (`YYYY-MM`). Use `projects_create` and pass a verified human supervisor
  when supported. Verify the saved identity and team. Use the Initiative
  Manager for authorized setup and implementation. Leave unknown supervision pending.
- **Edit** only the selected records. Read the Workspace tool guide, then
  get the latest revision with `projects_read`. Use `projects_task` for task
  changes, `projects_prerequisite` for dependencies or `projects_deliverable`
  for deliverables. Pass the revision and read back the change. On conflict
  refresh before reconsidering. Never blindly replay a write.
- **Connections and documents** use the current local tools in the operator guide.
  Verify the initiative and owner authority first. Read labels with `projects_connections`
  and patch only requested fields with `projects_brief`. List document metadata with
  `projects_documents`, save HTTPS references with `projects_document` and use
  `projects_task_document` for a single link or unlink. Verify edits by ID.
  A label never authorizes a provider action. Leave file uploads to the editor.
- **Status** uses `rudi-task-manager` or a single read-only `projects_report`.
  An adaptive roster review belongs to `rudi-initiative-manager`.

For compatibility, `rudi-projects` still accepts the verb after `projects_`. Keep
`--direct --dir <verified-folder>` on direct calls. For categorized initiatives
keep `--workspace-tree` with the verified root. For existing one-level folders
keep `--initiative-tree` with their original owner folder. Check CLI support first.
Never fall back to creating a flat record.

For repeatable Operations work use the installed rudi-workforce workflow guide. Use `operations_discover` to find a unique trigger, then `operations_context` and `workflows_list`. Read back linked tasks and results with `operations_work`. Keep one run per request and human decisions in Workspace.
