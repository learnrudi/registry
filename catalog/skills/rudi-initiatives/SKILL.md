---
name: "RUDI Initiatives"
description: "List, find, open, create or update Workspace projects, campaigns and operations by name or ID, including tasks, dependencies and deliverables."
version: 0.1.1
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

CLI equivalents use `rudi-projects` and the verb after `projects_`. Keep
`--direct --dir <verified-folder>` on direct calls. For categorized initiatives
keep `--workspace-tree` with the verified root. For existing one-level folders
keep `--initiative-tree` with their original owner folder. Check CLI support first.
Never fall back to creating a flat record.
