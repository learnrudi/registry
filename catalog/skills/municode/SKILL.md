---
name: "Municode Public Codes Operator"
description: "Find Cincinnati zoning code evidence for a parcel using the reviewed Municode mappings and complete CAGIS zoning context. Flag gaps in coverage."
version: 1.0.2
category: "data"
tags:
  - rudi
  - operator
  - municode
  - capability:analyze
  - domain:real-estate
requires:
  stacks:
    - stack:municode
---

# Municode Public Codes Operator

Keep lookups read-only. Data refreshes require separate authorization on the verified host and database.

Match the reviewed release to the jurisdiction and complete zoning context. Cite applicable sections and flag unverified overlays or unmapped cases.

Use the live `stack:municode` schema. Tool names include `municode_get_reviewed_zoning_evidence_bundle`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
