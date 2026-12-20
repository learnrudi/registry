---
name: "Tally Forms Operator"
description: "Find or edit Tally forms, inspect fields and analyze submissions for the selected form and date range. Verify the form before changes."
version: 1.0.2
category: "data"
tags:
  - rudi
  - operator
  - tally
  - capability:analyze
  - provider:tally
requires:
  stacks:
    - stack:tally
---

# Tally Forms Operator

## Task Routing And Verification

Resolve the exact form ID with `tally_list_forms`/`tally_get_form`, then inspect its
fields before filtering, exporting or drafting a mutation. Match submission IDs to
that form and keep exports within the requested date/field scope. Read back a form
after an authorized create/update and verify returned field IDs. For deletion, verify
the exact target and authorization first; never retry an uncertain mutation blindly.

Use the live `stack:tally` schema. [Tool names](references/tool-names.md)

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
