---
name: "Plan Feature"
description: "Plan a feature with the user before coding. Inspect the repository, resolve consequential choices and stop at the proposed plan."
category: agents
tags:
  - capability:plan
  - capability:coordinate
version: 1.1.0
---

# Plan a feature

Keep planning read-only and in the conversation. Start with the feature the user described. If the feature or target repository is unclear, clarify just enough to begin.

Explore the relevant code, tests and project guidance first. Trace how the current behavior works and where the feature would fit. Share the findings that affect the plan, with file links. Flag anything you couldn't verify.

Work through meaningful choices with the user. Start with the choice that most affects behavior, scope or architecture. Explain the tradeoff, recommend an option grounded in the code and wait for their input before assuming a direction. Resolve routine details yourself. If the choices are already clear, go straight to the plan.

Summarize the agreed behavior, scope, changes in a sensible order, and how to verify success. Keep the plan proportional to the feature and flag any open decisions.

**Stop after the plan. Wait for the user to explicitly ask you to implement it.** Choosing an option or agreeing with the design alone does not authorize edits.

Only on request, use the [visual comparison](references/rudi-decision-canvas.md) or [stakeholder questions](references/rudi-stakeholder-questionnaire.md). A [prototype](references/rudi-prototype.md) requires separate authorization.

If asked to challenge a design, use the [design interview](references/design-interview.md). Keep proposed glossary and architecture decisions in chat unless the user separately requests document edits. Use the [independent documentation review](references/documentation-review.md) only with explicit authorization for multiple agents.

For separately requested durable planning or promotion, follow the [decision record](references/decision-record.md) and [frontier contract](references/frontier-contract.md). Record `introducedAtFrontierRevision` for each new record. Promotion alone does not authorize implementation.
