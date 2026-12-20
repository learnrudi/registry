---
name: "GitHub Operator"
description: "Inspect or manage GitHub repositories, branches, pull requests, issues, Actions and releases. Keep review requests read-only."
version: 1.0.2
category: "code"
tags:
  - rudi
  - operator
  - github
  - capability:manage
  - provider:github
requires:
  stacks:
    - stack:github
---

# GitHub Operator

For a readiness review, resolve the owner, repository, base and exact head SHA. Match checks and reviews to that SHA and distinguish skipped or missing checks from passes. Return PR and run links, blockers and unknown coverage. Do not post, rerun, approve or merge on a review request.

## Task Routing And Verification

Resolve the exact owner/repository before operating. For repository content, inspect
the target branch/ref and file; for an issue, read its number and current state;
for a pull request, inspect base/head, diff and checks before proposing a change.
Use the narrow named repository, issue or PR tools first. Use the generic REST tool
only after verifying its method, endpoint and payload in the live schema.
Prepare requested mutations against those exact targets, apply only the authorized
action, and read back the resulting object or revision. A request to inspect a PR
does not authorize merging it or changing repository visibility.

Use the live `stack:github` schema. [Tool names](references/tool-names.md)

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
