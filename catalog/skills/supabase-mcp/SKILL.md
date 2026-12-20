---
name: "Supabase MCP Operator"
description: "Use the hosted Supabase connection to inspect or manage projects, databases, migrations and Edge Functions. Verify the target before changes."
version: 1.0.2
category: "data"
tags:
  - rudi
  - operator
  - supabase-mcp
  - capability:manage
  - provider:supabase
requires:
  stacks:
    - stack:supabase-mcp
---

# Supabase MCP Operator

Confirm organization, project, branch and environment. Keep inspection read-only. Migrations and function deployments need specific approval. Redact private values from logs.

Use the live `stack:supabase-mcp` schema. [Tool names](references/tool-names.md)

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
