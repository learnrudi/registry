---
name: "Slack Operator"
description: "Search Slack channels and threads, or send approved messages, files and reactions in the verified workspace. Preserve the intended audience."
version: 1.0.2
category: "communication"
tags:
  - rudi
  - operator
  - slack
  - capability:communicate
  - provider:slack
requires:
  stacks:
    - stack:slack
---

# Slack Operator

## Task Routing And Verification

For discovery, use `slack_search` or read the resolved channel/thread. Resolve the
exact workspace, channel ID and thread before preparing communication; do not infer
a destination from a similarly named channel. Sending, updating, reacting and
uploading each require scope that covers that action. After an authorized write,
record the returned message timestamp/ID and read back the exact channel/thread
when supported. Never retry an uncertain send without checking for the message.

Use the live `stack:slack` schema. [Tool names](references/tool-names.md)

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
