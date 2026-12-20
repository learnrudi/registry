---
name: "Compute Jobs and Schedules"
description: "Prepare a Compute job for a selected identity or inspect, pause or revise a schedule. Review the exact job before activation or a manual run."
version: 1.0.3
category: agents
tags:
  - capability:schedule
  - capability:review
  - provider:codex
  - provider:claude
---

# Compute Jobs and Schedules

For advice, propose a job in chat. For status, verify the execution host, selected identity, worker, job ID, revision and timezone. Keep inspection read-only. Never infer recurring work from a one-time request.

For a new job or a revision follow the [job review](references/job-review.md) and [task contract](references/task-workflow.md). Use a configured private target. Verify provider, model, effort, schedule, account, access limits and release. Never switch identities, copy credentials, broaden access or schedule a manual-only target. Keep [identity configuration](references/shortcut-setup.md) local.

Prepare an inactive revision. Show the exact settings, permissions, schedule, outputs and hashes. Wait for approval of that revision before activation or a manual run. Recheck the stored hashes first. Reconcile uncertain results before retrying. Report admission and completion separately.

Pause only the selected schedule on request. Verify future admissions are paused and report any running jobs separately.
