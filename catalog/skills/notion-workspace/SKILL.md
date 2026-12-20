---
name: "Notion Workspace Operator"
description: "Search or update selected Notion pages and databases. Verify the workspace, page or data source before a requested change."
version: 1.0.2
category: "documents"
tags:
  - rudi
  - operator
  - notion-workspace
  - capability:manage
  - provider:notion
requires:
  stacks:
    - stack:notion-workspace
---

# Notion Workspace Operator

## Task Routing And Verification

Discover the exact workspace page or database, then read its current content and
`notion_get_database_schema` before choosing property names or types. Reuse returned
page/database IDs. Preview requested field and body changes against existing content;
check for an existing matching section before appending. After authorized writes,
read back both properties and body blocks. Preserve unrelated notes and distinguish
a missing database from an access failure.

Use the live `stack:notion-workspace` schema. [Tool names](references/tool-names.md)

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
