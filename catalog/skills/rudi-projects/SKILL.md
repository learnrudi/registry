---
name: "RUDI Projects (legacy)"
description: "Compatibility shortcut for existing rudi-projects skill requests. Use RUDI Workspace for new requests."
version: 0.9.17
category: data
tags:
  - workforce
  - capability:project-management
requires:
  stacks:
    - stack:rudi-projects
---

# RUDI Projects (legacy)

Follow the `rudi-workforce` operator with the entire original request and
filters. Keep the original workspace and apply its organization check before
any lookup. A bare request lists initiatives read-only. If the operator is
missing, report the required skill and stop. The CLI remains `rudi-projects`.
