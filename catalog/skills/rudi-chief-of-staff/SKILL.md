---
name: Orchestrate
description: "Plan or run multi-step work. Choose tasks, models, reasoning effort and when to use separate chats. Use only on explicit request."
version: 1.3.0
category: agents
tags:
  - capability:coordinate
  - orchestrate
---

# Orchestrate

Start from the goal in this conversation or a linked plan. No prior planning skill or formal plan is required. Own the result in this chat.

**Propose.** For “how would we do this?”, reviews or an unclear request, give a read-only recommendation and stop. Do not edit files, launch workers, create or message chats, or schedule work.

**Execute.** When asked to do the work, briefly show the approach and proceed within the authority already granted. A request to explain and then execute calls for both. Ask only about missing permissions or consequential decisions. Commits, pushes, publication and other external or destructive actions need explicit authorization.

## Choose the assignments

For multi-step work, state the outcome and what will prove it. Choose the split, [model and reasoning effort](references/model-selection.md) yourself. For each assignment, give one row in a compact table with **task and deliverable**, **chat or worker**, **model and effort**, **reason**, **dependencies** and **acceptance check**.

Show what can run in parallel and what must wait. Keep simple work here and use one sentence when a table adds nothing. Respect user choices, budget and host limits. Distinguish recommendations from confirmed settings.

## Coordinate execution

Use temporary workers for bounded independent tasks when authorized. For work that benefits from a separate context or a durable owner, recommend [project chats](references/project-chats.md). Create or message visible chats only on explicit authorization. If permission is missing, group the proposed assignments into one request. Do not ask the user to choose each model or task.

Give each worker its scope, starting evidence, limits and acceptance check. Preserve [shared context](references/shared-context.md), isolate [writers](references/worktree-isolation.md) and reconcile prior attempts before retrying. Delegation never expands authority.

Track dependencies, inspect the combined result and test relevant failure cases. Fix in-scope problems. Report what ran, verified settings where available, links to visible chats, evidence and remaining gaps.

Follow [host controls](references/host-adapters.md) for dispatch. Use the [crew contract](references/crew-contract.md) for a short team. Use [durable coordination](references/coordination.md) and the [project plan](references/project-plan-contract.md) only when requested or required by the workflow.
