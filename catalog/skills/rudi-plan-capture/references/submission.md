# Selected plan submissions

For ordinary project conversation, start with [conversation capture](conversation.md). Use this full submission format for an already structured plan or a manual fallback.

The input is a UTF-8 JSON array in submission order, up to 32 entries and 256 KiB. Keep all revisions needed for one preview together. The process keeps versioned submissions and receipts in memory until it exits. It never connects to a service. The examples are synthetic envelopes, not native vendor events.

## Manual fallback

If a linked worker missed a submission, select only the fictional structured plan. From the skill directory preview it with one of these commands. Without a command runner, show the redacted structured example as **unvalidated**. Never claim a submission reached a service.

```sh
python3 -I -B scripts/preview.py --host codex < references/codex.json
python3 -I -B scripts/preview.py --host claude-desktop < references/claude.json
```

## Prepare a selection

- In Codex, select the relevant user-visible steps. Preserve existing RUDI step IDs. When a native list lacks durable IDs, assign stable IDs once and carry them through subsequent revisions. Map pending, in-progress and completed reports to `proposed`, `running` and `done`. Never derive identity from step order.
- In Claude Desktop, select the plan or a short summary of the work. Apply the same step mapping. Use an approved reference when thread identifiers are unavailable. A Claude Code session is a different source.
- For either host, use `method: manual` for a human-selected summary. This changes the input method only. A missing grant or inaccessible source cannot be recovered by switching methods.
- For an already approved RUDI execution plan, reuse the selected nodes' `id`, `title`, `status` and `dependencies`. Keep relevant dependencies together. Use the project ID only after confirming the exact client and workspace. Keep a stable capture plan ID and independent consecutive submission versions. A source ledger revision can be an authorized evidence reference. Do not import the entire ledger, run records, native account files, private paths or approval objects.

## Fields

Use exactly the keys shown in the examples. Identifiers use 1–96 ASCII letters, digits, periods, underscores or hyphens, starting with a letter or digit. Text fields are single-line summaries. Only use fictional content. The validator enforces shape and limits and cannot redact sensitive text.

| Field | Meaning |
|---|---|
| `schemaVersion` | Integer 1 |
| `scope` | Exact organization, client, workspace, project and task IDs. A separately allowed null task stays pending for matching. |
| `source` | Host, account, approved reference and session pair, and method (`selected` or `manual`). Use `codex` or `claude-desktop`. |
| `requester`, `workerId` | Human or agent originator with ID, and the worker producing the plan. |
| `planId`, `version`, `previousVersion` | Stable ID, positive consecutive integer and exact predecessor. Start with 1 and null. |
| `objective` | Intended outcome, up to 600 characters. |
| `steps` | One to 64 steps with unique IDs, titles up to 240 characters, reported statuses, dependency IDs and opaque evidence IDs. No cycles or missing dependencies. |
| `scopeChanges` | Up to 16 proposed changes of up to 400 characters each. Use an empty list for none. |

Reported statuses follow the RUDI execution vocabulary. Use `proposed`, `ready`, `running`, `waiting`, `needs_input`, `review`, `rework`, `done`, `failed` or `cancelled`. The simulator records the delivery channel as `standing`, `native` or `recovery` internally. Do not submit those values as input. A reported `done` step is still a claim. Evidence IDs are never opened.

## Project Manager review

The preview uses fixed fictional profiles independent of each submission. The host argument selects a demonstration and authenticates nobody. The Python interface accepts a separate trusted resolver for isolated simulations. The resolver must check the current supervisor, manager assignment, allowed action, actor, account, exact project and permitted references. The preview checks binding and expiry before comparison and again before releasing results. A different manager or supervisor needs a fresh review. No production identity or storage service is present.

- `proposed` and `revision` carry an unverified proposal, intended manager and added, changed and removed step IDs. Review the first submission, structural changes and declared scope changes with the human. The `changes` object flags `objectiveChanged` and `scopeDeclarationChanged` even when step IDs are unchanged. Withdrawing a previously proposed scope change also needs review. Keep previous open reviews pending. The preview flags differences per revision and never closes a review.
- `duplicate` returns the original receipt for any exact replay including a delayed delivery through another channel. `unchanged` skips a new version when only the session or delivery details changed. Keep the previous version number for unchanged work. A conflicting payload at the same version, a stale revision, or a gap leaves the current proposal untouched. Resolve conflicts outside the preview.
- `invalid`, `denied` and `unavailable` release no plan data. The command returns a nonzero exit code for these outcomes and for version errors. Entries are evaluated individually. Earlier successful previews remain in memory during the batch.
- Compare the proposed work with approved project tasks before considering additions. Treat overlaps as candidates for human matching. Never use names to merge tasks across clients. Keep worker history outside ordinary task notes and unsupported Projects 0.9.2 fields.

## Independent review contract

Source adapters supply normalized `plan.created` and `plan.revised` notifications. Ignore unrelated activity. The host adapter must retain stable version IDs and translate only material changes. A receipt includes the organization, client, workspace, project, task, host, account, approved reference, session, worker, plan ID and version. Keep the receipt alongside the intended Project Manager assignment. A receipt acknowledges intake only. The identity of a revision is the organization, client, workspace, project, plan ID and version together. Keep the task, worker, host and account bound to that plan. A permitted follow-up reference and session can change between versions.

`ProjectReview.check` represents one configured source for one authorized plan. Supply its independent, complete version inventory and an independently resolved binding with inspection rights. Check other sources individually. Do not use the receipts table as a list of sources. The fixture uses the original snapshots as the independent inventory. It can find a linked plan with zero deliveries. It cannot enumerate unknown live sessions. Duplicate version entries, missing history, unavailable inspection or revoked access produce a coverage gap. A successful check returns newly recovered proposals with step changes in `proposals` and their receipts in `recovered`. Repeating the check returns empty lists until more work is missed. A failed check leaves its prior checkpoint in place. Use `paused=True` to suppress inspection and stop invoking checks when disabled.

The two demonstration profiles model a previously authorized setup. No account is authenticated. Codex native events are simulated after normalization. Claude Desktop uses the standing-instruction simulation. No native Claude Desktop event feed has been verified. Neither Claude Code nor Cowork has been exercised. The local clock value of 900 models the first 15-minute check. There is no daemon. A real host adapter, independent inventory, durable storage and separate human approval flow remain integration work.
