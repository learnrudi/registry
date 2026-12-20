---
name: "Agent Hosts Operator"
description: "Check availability or run one explicitly delegated task through the local Agent Host gateway. Use orchestration for coordinated workers."
version: 1.0.3
category: "agents"
tags:
  - rudi
  - operator
  - agent-hosts
  - capability:manage
requires:
  stacks:
    - stack:agent-hosts
---

# Agent Hosts Operator

## Task Routing And Verification

Use this operator for a bounded invocation through the installed Agent Host gateway.
Use `agent_host_list` and `agent_host_probe` to resolve a supported host before
`agent_host_invoke`. Pass the exact working directory, task and execution limits
from the user’s scope; inspect the returned status and output. Multi-step task
orchestration belongs to its workflow skill; managing native desktop tasks belongs
to the native task surface. Neither is implied by gateway availability.

For an invocation that is part of coordinated work, apply
[shared context and continuity](../rudi-chief-of-staff/references/shared-context.md)
to the task brief and returned handoff. Pass the common outcome, exact source and
dependency evidence, relevant behavior, authority, and proof; require a brief
readback and a result stating context used, checks, gaps, and next action. Verify
source access on the selected host and recheck current state on retry. Keep
acceptance with the owning coordinator; gateway success is not task acceptance.

Use the live `stack:agent-hosts` schema. Tool names include `agent_host_list`, `agent_host_probe`, `agent_host_invoke`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.

If the shared contract is unavailable, request the applicable copy before dependent work. Do not install another skill implicitly.
