---
name: "RUDI Initiatives"
description: "List, find, open, create or update Workforce projects, campaigns and operations by name or ID, including tasks, dependencies and deliverables."
version: 0.1.0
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
directory before discovery. Use the Workforce operator's workspace rules
(`rudi-workforce`), including any private locator. Stop on missing or mixed
scope. Never change directories, switch owners or widen a failed lookup.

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
- **Edit** only the selected records. Read the Workforce tool guide, then
  get the latest revision with `projects_read`. Use `projects_task` for task
  changes, `projects_prerequisite` for dependencies or `projects_deliverable`
  for deliverables. Pass the revision and read back the change. On conflict
  refresh before reconsidering. Never blindly replay a write.
- **Status** uses `rudi-task-manager` or a single read-only `projects_report`.
  An adaptive roster review belongs to `rudi-initiative-manager`.

CLI equivalents use `rudi-projects` and the verb after `projects_`. Keep
`--direct --dir <verified-folder>` on direct calls. For verified nested
records also keep `--initiative-tree` and use the owner folder on every call.
Never fall back to creating a flat record.
