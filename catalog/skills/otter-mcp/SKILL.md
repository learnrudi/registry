---
name: "Otter Meeting Transcripts"
description: "Find an Otter meeting by date, title or participants and retrieve its transcript with timestamps. Verify the account and exact meeting first."
version: 1.0.2
category: "communication"
tags:
  - rudi
  - operator
  - otter-mcp
  - capability:extract
  - provider:otter
requires:
  stacks:
    - stack:otter-mcp
---

# Otter Meeting Transcripts

## Task Routing And Verification

Use `get_user_info` to verify the connected account without printing credentials.
Search by the supplied meeting details, then resolve the exact meeting using title,
date and participants before `fetch`. If multiple meetings fit, request only the
missing identifying detail. Verify the fetched transcript belongs to that meeting,
report incomplete coverage, and preserve timestamps when citing discussion.

Use the live `stack:otter-mcp` schema. Tool names include `get_user_info`, `search`, `fetch`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
