---
name: "Vercel Operator"
description: "Inspect Vercel projects, deployments and environment settings. Verify the team and target environment before approved deployment or promotion."
version: 1.0.2
category: "web"
tags:
  - rudi
  - operator
  - vercel
  - capability:deploy
  - provider:vercel
requires:
  stacks:
    - stack:vercel
---

# Vercel Operator

Verify the team, project, revision and environment. Keep environment values private. Preview deployment and production promotion need their own authority. Verify the resulting target and status.

Use the live `stack:vercel` schema. [Tool names](references/tool-names.md)

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
