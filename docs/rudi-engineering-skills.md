# RUDI engineering skills

Start with the requested outcome, scope, authority and proof. Ordinary changes
can stay in the current conversation. Honor the repository’s required gates.
A request for proof calls for reproducible checks. Use a formal workflow when
requested or required by the project.

## Choose a workflow

| Request | Registry package | Boundary |
| --- | --- | --- |
| Plan a feature or challenge an assumption | `skill:rudi-decision-frontier` | Explore the code, resolve decisions and stop at a plan. Prototypes, documentation edits and delegation each need authority. |
| Trace a feature or map downstream impact | `skill:trace-feature-lineage` | Cite paths, active wiring and tests. Keep mapping read-only. |
| Review a change or shared architecture | `skill:rudi-code-review` | Start with concrete findings. Preserve required independent acceptance checks. |
| Run a formal checklist or an issue and PR ledger | `skill:swe-compliance-checklist` | Ledger writes and Git operations each require permission. |
| Audit defensive controls | `skill:repo-red-team-review` | Keep the review local and read-only. |
| Review durable instructions | `skill:rudi-context-gardener` | Separate recommendations from authorized edits. |
| Propose chat assignments | `skill:plan-and-route` | Agree on destinations and model choices before dispatch. |
| Orchestrate a goal | `skill:rudi-chief-of-staff` | Recommend assignments, models and effort. Run only authorized work and verify it here. |
| Prepare a continuation note or runbook | `skill:handoff` | A transfer cannot expand authority. |
| Publish a task-owned diff | `skill:publish-task-changes` | Stop at the authorized Git endpoint. |
| Inspect a fleet or record worktree closeout | `skill:rudi-repo-steward` | A receipt cannot authorize deletion. |

The [migration table](skill-catalog.md#moving-to-the-consolidated-skills)
maps former entrypoints to the current packages. With the example naming
policy, use `$plan-feature` for a conversational plan. Without aliases, use
`$rudi-decision-frontier`. The durable decision record remains optional.
Promotion creates proposed nodes and grants no implementation permission.

### Orchestrate from a goal

Use `$orchestrate` with the example naming policy or `$rudi-chief-of-staff`
with default package names. This explicit workflow accepts a goal or existing
plan directly. There is no prerequisite planning command.

- “$orchestrate How would we migrate this service?” returns a read-only
  breakdown with proposed workers, models, reasoning effort, dependencies
  and checks. No workers or chats start.
- “$orchestrate Implement the agreed migration. Choose the workers, models
  and effort. Create separate project chats where helpful.” authorizes those
  chats. The coordinator checks the target, runs ready work, integrates and
  verifies the result. Publication requires separate authority.

Use `skill:plan-and-route` when you specifically want to approve a proposed
set of chat assignments before dispatch.

## Shared context and continuity

Every team assignment, review, handoff, and restart uses the
[shared context contract](../catalog/skills/rudi-chief-of-staff/references/shared-context.md).
The coordinator maintains the common outcome, accepted decisions, exact source
and dependency revisions, relevant execution sequence, and current acceptance
state in the existing plan and its referenced artifacts. Workers receive the
slice their role needs and briefly read back the dependencies and behavior they
must preserve. Compaction, retries, and replacement workers reload that current
authority and inspect active attempts before continuing.

Changed interfaces or assumptions are routed to affected workers; incompatible
dependent writes wait while unaffected work proceeds. Handoffs distinguish actual
proof, accepted results, pending work, and next ownership. One integration owner
checks the combined producer/consumer behavior. Independent reviewers receive
neutral factual context while retaining the freedom to challenge the contract.

The canonical contract is bundled with `skill:rudi-chief-of-staff`. Other skills
resolve it through the host's skill catalog or the coordinator's exact supplied
copy; repository-relative links are not proof of co-installation. The catalog
does not currently encode skill-to-skill dependencies. Missing contract access
must be reported before dependent delegation, without installing packages or
inventing dependency fields. Simple independent work remains available.

These are instruction-level requirements. Catalog validation and package hashes
do not prove live agents follow them. Publishing source also does not update
already loaded chat context, install a release, or deploy a service.

## Authority Model

1. Conversation and discovery artifacts propose evidence.
2. Human decisions approve consequential choices.
3. Decision Frontier promotion creates proposed nodes only.
4. Chief of Staff alone owns durable execution dependencies and acceptance.
5. SWE Compliance proves implementation; Code Review independently checks
   Standards, Spec, and Proof.
6. Git operations, publication, deployment, external writes, and cleanup remain
   separate explicit authority gates.
