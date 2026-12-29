---
name: "RUDI Workspace (compatibility)"
description: "Preserve earlier shortcuts and filters when listing or managing initiatives in RUDI Workspace."
version: 0.9.23
category: data
tags:
  - workspace
  - initiatives
  - capability:project-management
requires:
  stacks:
    - stack:rudi-projects
---

# RUDI Workspace (compatibility)

Follow the `rudi-workforce` operator with the entire original request and
filters. Keep the original workspace and apply its organization check before
any lookup. A bare request lists initiatives read-only. If the operator is
missing, report the required skill and stop. The CLI remains `rudi-projects`.
