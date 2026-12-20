---
name: "Lot Site Planner"
description: "Use the pinned Site Planner workspace to inspect concepts, generate lot layouts and preview or apply authorized revisions. Verify the selected site first."
version: 1.0.2
category: "data"
tags:
  - rudi
  - operator
  - site-planner
  - capability:analyze
  - domain:real-estate
requires:
  stacks:
    - stack:site-planner
---

# Lot Site Planner

Verify the pinned root, concept and revision. Preview proposed commands before an approved apply. Recheck the resulting concept and preserve unrelated edits.

Use the live `stack:site-planner` schema. [Tool names](references/tool-names.md)

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
