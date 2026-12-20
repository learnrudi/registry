---
name: "OpenCounter Cincinnati Guidance Operator"
description: "Use OpenCounter for Cincinnati zoning, business permit, fee, event or residential guidance. Distinguish guidance from an approved permit."
version: 1.0.2
category: "data"
tags:
  - rudi
  - operator
  - opencounter
  - capability:analyze
  - domain:real-estate
requires:
  stacks:
    - stack:opencounter
---

# OpenCounter Cincinnati Guidance Operator

Use the verified address and intended use. Reconcile an uncertain start before opening another session. Distinguish guidance from an issued permit or paid filing.

Use the live `stack:opencounter` schema. [Tool names](references/tool-names.md)

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
