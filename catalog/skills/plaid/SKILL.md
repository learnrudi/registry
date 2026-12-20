---
name: "Plaid Operator"
description: "Use Plaid for authorized bank connections, account balances or transaction sync. Keep tokens private and use stored finance records for historical reviews."
version: 1.0.2
category: "data"
tags:
  - rudi
  - operator
  - plaid
  - capability:analyze
  - domain:finance
  - provider:plaid
requires:
  stacks:
    - stack:plaid
---

# Plaid Operator

Confirm the institution, account scope and dates. Keep link tokens private. Check pagination, pending transactions and the sync cursor before reporting completeness.

Use the live `stack:plaid` schema. [Tool names](references/tool-names.md)

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
