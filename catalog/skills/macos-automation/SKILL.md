---
name: "macOS Automation Operator"
description: "Use macOS automation to inspect apps, operate Finder, manage reminders or run selected shortcuts. Verify the Mac and relevant permissions first."
version: 1.0.2
category: "agents"
tags:
  - rudi
  - operator
  - macos-automation
  - capability:manage
  - provider:apple
requires:
  stacks:
    - stack:macos-automation
---

# macOS Automation Operator

Verify the machine, visible target and relevant macOS permission. A status check grants no app control, shortcut execution or settings changes. Respect denied access.

Use the live `stack:macos-automation` schema. [Tool names](references/tool-names.md)

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
