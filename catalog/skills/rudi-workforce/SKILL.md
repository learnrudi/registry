---
name: "RUDI Workspace (shortcut)"
description: "Forward an explicit request through the previous Workspace shortcut with the original scope and filters."
version: 0.9.34
category: data
tags:
  - workspace
  - initiatives
  - capability:project-management
requires:
  stacks:
    - stack:rudi-projects
---

# RUDI Workspace shortcut

Follow [RUDI Workspace](../rudi-workspace/SKILL.md) with the full original
request and filters. Apply its organization check in the original working
directory before discovery. A bare invocation lists authorized initiatives
read-only. If the operator is missing, stop and report the missing skill.
