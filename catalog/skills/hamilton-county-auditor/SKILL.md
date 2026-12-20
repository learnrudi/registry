---
name: "Hamilton County Auditor Public Data Operator"
description: "Look up Hamilton County parcel ownership, assessed values, property details and recorded sales. Use CAGIS for zoning and activity."
version: 1.0.2
category: "data"
tags:
  - rudi
  - operator
  - hamilton-county-auditor
  - capability:extract
  - domain:real-estate
requires:
  stacks:
    - stack:hamilton-county-auditor
---

# Hamilton County Auditor Public Data Operator

Keep lookups read-only. Data refreshes require separate authorization on the verified host and database.

Match the exact parcel, tax year and recorded sale. Keep assessed values separate from market estimates. Cite the provider record and date.

Use the live `stack:hamilton-county-auditor` schema. Tool names include `auditor_lookup_parcel_facts`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
