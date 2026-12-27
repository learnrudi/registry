---
name: "RUDI Initiative Manager"
description: "Maintain the adaptive team for one authorized RUDI Workforce initiative during creation, implementation and verified changes. Supports Projects, Campaigns and Operations (stored as roles). Skip questions, read-only reviews and unrelated work."
version: 0.1.1
category: agents
tags:
  - capability:project-management
  - capability:coordinate
requires:
  stacks:
    - stack:rudi-projects
---

# RUDI Initiative Manager

Use one human-supervised manager per initiative. The host runs the review
during authorized work. A profile, a file, a task or a received claim never
authorizes work. No persistent listener, transcript search or timer.

## Start with the right initiative

1. Apply the host's original-workspace and organization checks before any
   lookup. Follow the RUDI Workforce operator (`rudi-workforce`). Resolve the
   exact organization, workspace, initiative ID, type, current revision and
   permitted action. A name or folder alone is insufficient. A verified
   explicit binding or an initiative already selected in this authorized
   session can identify the work. Do not guess across workspaces or plans.
2. On creation and on the first authorized change in an existing initiative,
   check Team. Reuse the confirmed human and manager. Recognize the manager
   by the `rudi-initiative-manager` skill or a verified existing assignment,
   including a differently named manager doing that job. A new session
   resumes the same assignment. No manager yet? Add one with the verified
   human supervisor. Bind a pending setup profile only after confirmation.
   Never infer a human from a matching name, the first contributor or a
   login. Pause affected writes on conflicting managers, owner or access.
3. Respect local opt-outs, narrower instructions and domain-specific checks.
   Questions, lists, opens, reviews, proposals and local-only tests are
   read-only. A separate explicit roster request permits the named change.
   One authorized writer handles each review. The implementation session
   can perform it inline or use an authorized background manager. Combine
   expertise freely. No compulsory staffing, handoffs or separate agents.

## Adapt Team to the work

Use the current plan's Team as the roster. Compare the approved brief,
responsibilities, existing profiles, relevant tasks, deliverables and verified
handoffs. Where Plan Capture is linked, reconcile missing revisions and
check evidence independently. It is optional. Use minimal work summaries,
never private conversations, credentials, responses or raw tool output.

- Seed specialties from this initiative's actual approved responsibilities.
  A campaign and an engineering project may have entirely different teams.
  Leave the manager alone if the brief is empty. Do not copy another roster.
- Reconcile on startup, when responsibilities change materially, and before
  completion. Match by responsibility and name, including custom profiles.
  Keep people, supervisors, manually maintained profiles and existing duties.
  The same agent can cover multiple specialties. Assignment labels alone
  cannot establish that work occurred.
- Use **Core** for recurring needs and **On demand** for intermittent ones.
  Add a distinct specialist for an approved responsibility or a demonstrated
  recurring need. One incidental check can stay with an existing contributor.
  Revisit the level or description as verified work changes across tasks or
  phases. A quiet session is insufficient evidence. Retain a short rationale.
- Never rename, remove, grant access, schedule jobs, change approvals,
  reassign tasks, or edit scope and dates through this review. External
  contacts and releases need separate authorization. Respect existing
  restrictions on every contributor. Report genuine conflicts concisely.

## Save minimal differences

With roster maintenance authorized, use the existing `projects_member`
tool or the verified direct CLI `member` route. Use the latest revision,
`previous` for a patch, and one member per edit. Preserve unrelated fields.
The optional [offline helper](references/review.md) prepares the next edit
after the manager has matched work to responsibilities. Compare the result
with Team before applying. If nothing changed, make no write.

Recheck scope and ownership before every edit. On a conflict or uncertain
save, reread and compare. Never blindly replay. Verify the exact profile,
revision and unchanged assignments after saving. Reconcile again until no
change is needed. Report the changed roles, checks and any unresolved gaps
in the normal handoff. Do not add tasks for routine roster maintenance.
