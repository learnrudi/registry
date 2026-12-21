# RUDI Plan Capture local verification, 2026-12-20

## Conversation pilot, version 0.2.0

This update broadens the 0.1.0 rehearsal beyond existing plan documents. The [worker guide](../../catalog/skills/rudi-plan-capture/references/conversation.md) covers ordinary direction, worker proposals, progress, scope review and missing sources. The skill description and picker now describe that trigger. The manual and normalized paths remain available.

- [x] Real input, local preview. A one-time, explicitly selected Codex conversation supplied three requester turns and two worker updates. The [optional English filter](../../catalog/skills/rudi-plan-capture/scripts/request.mjs) returned question, context and direction in order. The worker interpreted the intent, proposed two steps and summarized two progress changes. No planning command, Page or special message marker was required. Only synthetic identities and short observations reached the Python preview. No message text or source IDs are included in this record.
- [x] The [capture helper](../../catalog/skills/rudi-plan-capture/scripts/conversation.py) produced one proposed plan with three versions. With the first delivery withheld, the local reviewer recovered 1, 2 and 3. With only the final delivery withheld, it recovered 3. Both repeated reviews were empty. Both delayed retries returned the matching receipt. Task matching remained pending. No project data was changed.
- [x] The 14 initial conversation tests failed before implementation. Four further failures exposed a missing predecessor after a lost delivery being reported as checked. Review now surfaces the gap until the events are supplied in order. The routing test first failed with a missing module. The final suite passed all 76 Python tests and 505 Registry tests, with 11 Registry skips. The 76 run within one Registry case.
- [x] Repeated the Registry commands below. All 174 packages validated. The generated index, catalog hygiene, build, typecheck, projected entry validator and dry-run package passed. Packaging contained 11 skill files, including the four new intent-to-add paths. No content staged. The checkout remains on the same base. Main has since advanced to `8acd19b`. Regenerate the index at integration.
- [x] The default repository scan reported the skill's standalone JavaScript module as unreachable from the Registry compiler. The worker loads that entry point directly. Reran `swe_debt_scan` with `graph_root="."`, `scope="."`, the configured entrypoints plus `catalog/skills/rudi-plan-capture/scripts/request.mjs`, files set to that module and `src/plan-capture.test.ts`, heuristics on and warning threshold. Both files checked with zero findings. No changes to the repository scan policy.
- [ ] Automatic skill selection and unattended collection across new turns remain unverified. This pilot used an explicit read and worker interpretation. The source and receipt stores were separate in memory. A missed observation with no source record cannot be reconstructed. Review permissions, independent storage, host activation and a real 15-minute service still require separate work. Claude Desktop used fixtures only.

Repeat the public checks from the skill directory. The private messages are intentionally absent from the reproducible examples.

```sh
node --input-type=module -e 'import { requestCue } from "./scripts/request.mjs"; console.log(requestCue("Please check the monthly totals"))'
python3 -I -B scripts/conversation.py --host codex --miss 1 < references/conversation.json
python3 -I -B scripts/conversation.py --host claude-desktop < references/conversation.json
```

## Original verification, version 0.1.0

Connectors owns this local Registry prototype on `codex/rudi-plan-capture` at base `09e278ca56da1a9d3337a61f094fa367987319b0`. The changes are uncommitted. Keep the checkout for exact-path review of the intake and recovery contract with Backend and Projects. All examples use fictional data.

- [x] Model automatic delivery after authorized setup and manual fallback for two separate source profiles. Limit intake to structured plans, preserve task and actor attribution and prevent input from granting authority.
- [x] Compare independently supplied source versions with receipts in memory. A missed first delivery, a missed revision, replay, conflicting history and loss of access have separate regression coverage. Failed inspection leaves prior history and checkpoint intact.
- [x] Keep proposals, evidence verification, human approval and roadmap changes separate. Return proposed steps and changes to the intended manager, including scope withdrawals. No task metadata writes or transcript ingestion.
- [ ] Review the interface with Backend for durable version history, receipts and current authorization. Review it with Projects for independent source discovery, review cadence, human decisions and coverage reporting.
- [ ] Verify each host using separately authorized setup. No live plan events, account inspection, schedules, installation, publication, deployment or Admin adoption were exercised.

## Documentation impact

The [skill](../../catalog/skills/rudi-plan-capture/SKILL.md) defines the standing instruction and rehearsal. The [field contract](../../catalog/skills/rudi-plan-capture/references/submission.md) describes identity, versioning, review, failures and manual input. The example JSON files model normalized submissions, with a separate human requester in Codex and agent requester in Claude Desktop. Step IDs, reported statuses and dependencies follow the [execution plan contract](../../catalog/skills/rudi-chief-of-staff/references/project-plan-contract.md). This package uses the existing catalog schema and distribution layout. The compiler regenerated `index.json`. No change to installation or registry-wide contribution rules was needed.

CLI source at `a1a4875935f284052c6f15a0199fa6a1d89b4f90` projected the same entry document through `buildPortableSkillFiles` and `buildCodexSkillFiles` in `src/native-skills/lifecycle.js`. The projected skill passed the skill-creator validator in a temporary directory. Local links and UI metadata matched. This checks rendering only.

## Reproduction

Run from the Registry checkout with its locked dependencies. Used Node 24.21.0, npm 11.19.0 and Python 3.12.12. The compiler reads the Git file list. For this uncommitted rehearsal the seven new package paths have intent-to-add entries. No file content was staged.

```sh
python3 -I -B -m unittest discover -s tests -p test_plan_capture.py -v
npm run indexes:sync
npm run validate
npm run indexes:check
npm run catalog:clean:check
npm run build
npm pack --dry-run --json
npm test
npm run typecheck
git diff --check
```

- [x] Red then green. Both host suites first reproduced missing proposals in recovered results, then missing review for a withdrawn scope declaration. Both regressions passed after the fixes. [Python tests](../../tests/test_plan_capture.py) passed 56 of 56. The [Vitest entry](../../src/plan-capture.test.ts) runs the Python suite as one case.
- [x] Registry tests passed 504 with 11 skipped. Validation passed 174 of 174. Index check, catalog hygiene, build and typecheck passed. Dry run included all seven skill files and verified 1,062 package payload hashes.
- [x] RUDI `swe_debt_scan` with `files=["src/plan-capture.test.ts"]`, `graph_root="src"`, `scope="."`, heuristics enabled and warning threshold reported zero warnings or errors. Diff whitespace check passed.
- [x] Author checked guides and local examples. Independent review remains open.

Run these examples from the skill directory. Repeat with the other host and matching JSON. The offline scenario intentionally exits nonzero.

```sh
python3 -I -B scripts/preview.py --host codex < references/codex.json
python3 -I -B scripts/automatic.py --host codex --scenario dual < references/codex.json
python3 -I -B scripts/automatic.py --host claude-desktop --scenario missed-first < references/claude.json
python3 -I -B scripts/automatic.py --host claude-desktop --scenario missed-revision < references/claude.json
python3 -I -B scripts/automatic.py --host codex --scenario offline < references/codex.json
```

| Simulation | Codex | Claude Desktop |
| --- | --- | --- |
| Manual or standing delivery | Proposal then revision | Proposal then revision |
| Standing plus simulated native event | Duplicate per version | Standing delivery succeeds, native unsupported, nonzero exit |
| No first delivery | Recover 1 then 2 | Recover 1 then 2 |
| No revision delivery | Recover 2 only | Recover 2 only |
| Independent inventory offline | Coverage gap | Coverage gap |

The default 15-minute review is a simulated pass at 900 seconds. It checks one independently supplied, authorized plan history per call, with up to 32 versions. Even with no receipt, recovery requires a source reference and authorized history independent of delivery. The prototype cannot find unlisted live sessions or preserve state after process exit. It cannot guarantee delivery by either host.
