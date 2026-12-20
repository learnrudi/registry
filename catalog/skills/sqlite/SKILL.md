---
name: "SQLite Operator"
description: "Inspect tables, schemas and records in the selected local SQLite database. Keep inspection read-only and verify the exact file before any change."
version: 1.0.2
category: "data"
tags:
  - rudi
  - operator
  - sqlite
  - capability:manage
requires:
  stacks:
    - stack:sqlite
---

# SQLite Operator

## Task Routing And Verification

Resolve the exact user-supplied database scope and verify that the stack’s configured
`SQLITE_DB_PATH` points to that database before queries. Do not substitute a default
application database. Inspect tables and schema before selecting columns, bound
read result sizes, and use the live SQL tool contract. For an authorized write,
preview the affected rows, preserve a recovery path, and read back the affected
records. If the configured database cannot be verified, stop before running SQL.

Use the live `stack:sqlite` schema. Tool names include `sqlite_query`, `sqlite_execute`, `sqlite_list_tables`, `sqlite_describe_table`, `sqlite_schema`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
