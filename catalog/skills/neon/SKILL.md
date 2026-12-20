---
name: "Neon Operator"
description: "Inspect or manage Neon projects and branches and prepare authorized connection settings. Keep credentials private. Use Postgres for SQL queries."
version: 1.0.2
category: "data"
tags:
  - rudi
  - operator
  - neon
  - capability:manage
  - provider:neon
requires:
  stacks:
    - stack:neon
---

# Neon Operator

Confirm organization, project, branch and environment. Keep connection strings and generated secret-bearing settings private. Branch creation and configuration writes need specific authority.

Use the live `stack:neon` schema. [Tool names](references/tool-names.md)

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
