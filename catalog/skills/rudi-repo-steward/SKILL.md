---
name: "Repository Maintenance"
description: "Handle requested repository enrollment, maintenance, monitoring or worktree closeout. Routine coding and status checks do not require enrollment."
version: 0.4.1
category: code
tags:
  - capability:closeout
  - git
  - github
  - repositories
  - continuous-improvement
  - maintenance
  - capability:review
requires:
  stacks:
    - stack:repo-steward
    - stack:github
---

# Repository Maintenance

Match the named repository, root or worktree and owner. Use existing inventory for status. Flag stale information, dirty state, conflicts and leases. Ordinary coding, review and status requests never enroll a root or start monitoring.

For requested enrollment, fleet scans, policy updates or observation schedules use [fleet operations](references/fleet-operations.md). Check the live `stack:repo-steward` schema. Start without fetch. Fetch needs explicit authorization and permitting configuration. Keep observation bounded and read-only. Honor version checks and leases. Git changes and external actions need their own authority.

After a merge, review the exact linked checkout for closeout. Keep approval separate from removal. Never persist a temporary checkout as a new root.

For required or requested closeout use the [decision procedure](references/rudi-worktree-closeout.md) and [receipt contract](references/receipt-contract.md). Preserve dirty or unaccepted work. Verify the stored receipt, disposition and blockers. Neither enrollment nor a receipt permits retirement. Require exact-path owner approval and the governing retirement checks. Never force removal.

Report verified state, actions taken, evidence and deferred items.
