---
name: "PostgreSQL Operator"
description: "Inspect schemas and query or manage the selected PostgreSQL database. Verify the server, database and environment before executing a change."
version: 1.0.2
category: "data"
tags:
  - rudi
  - operator
  - postgres
  - capability:manage
requires:
  stacks:
    - stack:postgres
---

# PostgreSQL Operator

Confirm host, server, database, schema and environment. Keep inspections read-only. Respect workspace limits on rebuilds and refreshes. Never switch environments to recover from a failed operation.

Use the live `stack:postgres` schema. Tool names include `pg_query`, `pg_execute`, `pg_list_tables`, `pg_describe_table`, `pg_list_schemas`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
