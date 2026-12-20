---
name: "CRM Engagement History"
description: "Look up historical engagements, contacts and correspondence in the selected RUDI CRM database. Keep discovery read-only."
version: 1.0.2
category: "data"
tags:
  - rudi
  - operator
  - rudi-crm
  - capability:manage
  - domain:client-services
requires:
  stacks:
    - stack:rudi-crm
---

# CRM Engagement History

Verify the workspace, requested identifier and period. Query the engagement database through `stack:rudi-crm`. Return dated records, candidate matches and reconciliation gaps. Distinguish historical records from current deal state. Never merge people by name alone.

Keep discovery read-only. Classifying an address, promoting a contact, ingesting data and recording a financial event require separate authority. Check the live schema and idempotency rules. Verify the record after a write and reconcile any ambiguous outcome before retrying. Protect contact and financial data.

See [tool names](references/tool-names.md) for lookup and validation. Use `rudi_crm_list_people` to check the primary address and verified aliases. `rudi_crm_classify_contact_address` records a category without creating or merging a person.
