# Repo Steward

Repo Steward is a local MCP stack for turning one directory path into a safely
observed fleet of nested Git worktrees. It discovers repositories again on
every stewardship run, reports their state, optionally fetches remote metadata
when root policy allows it, grants one bounded worker lease per repository,
and records a durable action and verification ledger.
It also records immutable, versioned worktree-closeout receipts with task and
agent lineage, validation evidence, preservation requirements, disposition,
and fail-closed cleanup eligibility.

The stack never stages, commits, pushes, merges, resets, or cleans. GitHub
issues and pull requests are also outside this stack; use `stack:github` under
the related operator skill when those actions are authorized.
Closeout approval states record authority only; the stack never deletes,
archives, moves, prunes, retires, or attests cleanup of a worktree.

## One-path flow

A user can say:

> Steward every Git repository under `/workspace/RUDI`.

The operator calls `repo_steward_enroll_root` once with that absolute path.
Enrollment is stored beneath `$RUDI_HOME/state/repo-steward`, and the response
immediately identifies the root worktree and every nested worktree. Later
preflight, discovery, fleet, status, lease, and ledger calls rediscover the
subtree, so repositories created by other agents appear automatically.

Discovery is deterministic and bounded. It does not follow symlinks or descend
into `.git`, `node_modules`, `.venv`, `venv`, `.cache`, `.rudi`, Python cache,
pytest, mypy, or tox directories. The default maximum depth is 12 and the hard
maximum is 32. At most 100,000 directories and 1,000 repositories are accepted
per root discovery.

Repository IDs remain stable while the root ID and relative path remain the
same. The root worktree is `<root-id>--root`; a child such as `apps/registry`
is `<root-id>--apps--registry`.

## Optional external configuration

Local enrollment is the normal user path. Deployments can also set
`REPO_STEWARD_CONFIG_PATH` to an absolute JSON file containing explicit
repositories, discovery roots, or both:

```bash
export REPO_STEWARD_CONFIG_PATH=/workspace/config/repo-steward.json
```

```json
{
  "schemaVersion": 1,
  "roots": [
    {
      "id": "rudi",
      "path": "/workspace/RUDI",
      "fetchAllowed": false,
      "maxDepth": 12
    }
  ],
  "repositories": [
    {
      "id": "primary-app",
      "path": "/workspace/primary-app",
      "fetchAllowed": false
    }
  ]
}
```

Explicit repository paths must resolve to exact Git top-level directories.
Root paths must be real directories and cannot overlap another configured or
enrolled root. Duplicate IDs, duplicate paths, unknown fields, and
unconfigured repositories are rejected. `fetchAllowed` defaults to `false`.

Local state is written beneath `$RUDI_HOME/state/repo-steward`. No credentials
or repository contents are copied into the ledger. Remote URLs are returned
without embedded credentials, and token-like text in summaries is redacted.

## Tools

- `repo_steward_preflight` validates configuration, Git availability, and the
  local state directory.
- `repo_steward_enroll_root` persistently enrolls one absolute directory path
  and immediately returns its discovered Git worktrees.
- `repo_steward_update_root_policy` changes only one locally enrolled root's
  fetch permission with explicit confirmation, approval evidence and the
  current enrollment version. It never fetches or changes repository content.
- `repo_steward_discover_repositories` rediscovers configured roots without
  reading repository file contents or changing Git state.
- `repo_steward_scan_fleet` scans every configured repository and can perform
  an explicit policy-permitted `git fetch --prune` first.
- `repo_steward_get_status` returns one repository's branch, upstream,
  divergence, worktree classifications, and safe remote identity.
- `repo_steward_acquire_lease` grants one time-bounded worker lease for a
  repository.
- `repo_steward_release_lease` releases the matching lease token.
- `repo_steward_list_actions` reads the local improvement-action ledger.
- `repo_steward_list_closeouts` reads active closeout receipt projections.
- `repo_steward_record_action` creates or transitions a versioned action while
  the caller holds the repository lease.
- `repo_steward_record_closeout` creates or transitions an immutable,
  versioned closeout receipt while the caller holds the repository lease.
- `repo_steward_record_verification` appends test or inspection evidence while
  the caller holds the repository lease.

## Explicit fetch-policy changes

Enrollment still rejects a repeated root with different policy. When the owner
authorizes a policy change, read the current enrollment version and root from
preflight, then call `repo_steward_update_root_policy` with `root_id`, exact
`root_path`, `owner`, explicit boolean `fetch_allowed`, `expected_version`,
`approval_reference` and `confirm_update: true`. The approval reference records
the caller's authority evidence; it does not authenticate or grant approval.

The operation uses the existing enrollment lock, preserves the previous state
document, atomically saves the new version and appends a redacted audit event.
It preserves every root ID/path/depth and changes only the selected root's fetch
permission. External configuration, stale versions, identity mismatches, missing
approval evidence and unknown fields fail closed. An exact immediate retry is
idempotent; an intervening transition rejects stale intent. A current-version
request for the already-selected policy is a no-op.

Permission is not execution: future status or scan calls must still explicitly
request fetch. Observation schedules continue using `fetch: false`. Repository
leases and commit/push/merge authority are unchanged. Never edit enrollment JSON
or widen an enrolled root to work around a denied operation.

## Repositories awaiting their first commit

Status distinguishes committed history (`head_state: "committed"`) from an
unborn branch (`head_state: "unborn"`, `head: null`). Unborn observations include
the intended branch and staged, unstaged and untracked counts. Their upstream
and ahead/behind counts are null, never evidence of alignment. Fleet summaries
count them in `awaiting_first_commit` and in successful observations. Invalid
HEADs and unreadable or corrupt references remain failures.

For a new first-commit action, explicitly pass `source_head: null`. The stack
checks that the repository is unborn while holding the action record lock. An
omitted source is still invalid; committed repositories still require a SHA.
A retry of the same initial action remains idempotent after the first commit,
and later transitions retain the original null source. Existing lease, version
and verification gates still apply. This records intent, not authority to commit
or publish. Closeout receipts require a committed HEAD and reject unborn work.

## Action lifecycle

Actions begin as `proposed`, then move through explicit states such as
`approved`, `running`, `blocked`, `completed`, or `cancelled`. Updates require
the current action version, preventing one worker from silently overwriting
another. Completion requires at least one passing verification record.

Repo Steward supplies discovery, coordination, and evidence, not autonomous
authority. A host agent or scheduler decides when to run the workflow. The
operator must inspect repository instructions and diffs, protect unknown user
changes, separate coherent work, run repository verification, and obtain any
approval required for Git or GitHub mutations. That agent may make targeted
commits; the stack itself never guesses what should be committed.

## Worktree closeout lifecycle

Closeout receipts move through evidence-backed states: `observed`,
`classified`, `preservation_required`, `retained`, `archive_eligible`,
`cleanup_pending_approval`, `cleanup_approved`, and `blocked`. Dirty,
conflicted, untracked, ahead-only, unaccepted, unvalidated, or explicitly
preserved evidence blocks archive eligibility. `cleanup_approved` requires an
exact approval reference but records no cleanup side effect. Each version is
immutable and the active projection advances only with the current version and
repository lease.

### Accepted feature merges

Version 0.3.5 retains the actual ahead count. A one-ahead, zero-behind tip
can clear the upstream check only for a two-parent merge whose second parent
is the tracked origin feature tip. Supply the full HEAD hash in the acceptance
reference and use `origin/main` as the base. Both the pinned base and current
local origin/main must contain that merge. Recheck the live provider before
retirement. These local checks perform no fetch. Validation, preservation,
classification and exact owner approval still apply.

## Verification

```bash
npm test
```

## Worktree lifecycle

Enroll a durable workspace. New roots inside linked worktrees or other
indirect Git roots are rejected. Existing entries stay reserved. A missing
local enrollment appears in preflight under `missing_enrollment_roots` and
as a discovery failure. Other roots remain available. Inspect failures before
claiming full coverage. External configuration and access errors remain strict.

After each merge, check the owning primary with `git worktree list --porcelain`.
Include links outside discovery roots. Queue the exact path for owner review
only after verifying acceptance, recovery, local and ignored files, stashes
and consumers. Never schedule removal. Recheck preflight after approved
retirement. Daily reviews should compare paths and report scope changes.

### Linked checkout recovery (0.3.6)

For a detached or untracked linked checkout, first verify live origin/main
against the local remote-tracking ref. Supply full commit IDs. Use base
`refs/remotes/origin/main` and acceptance `published HEAD_ID MAIN_ID` for
contained commits. For one patch-equivalent unpublished commit use its exact
ID as base and `restored HEAD_ID MAIN_ID` only after comparing accepted files
and independently restoring a verified bundle. Record passing evidence with
command `git bundle verify and independent restore` and summary
`HEAD_ID BUNDLE_SHA256`. Keep the bundle and restore manifest separately.
Steward checks local ancestry or patch equivalence and the operator's attestation.
It does not contact the remote or restore files. Recheck live refs, ignored
files, consumers and exact owner approval separately before normal removal.
Unknown tracking counts remain null.

### Batch verification and recovery (0.3.7)

Call `repo_steward_verify_batch` with 1–64 distinct configured targets. Each
needs `repo_id`, canonical `path` and the expected full `head`. Discovery runs
once per call. An optional `receipt_id` and `receipt_version` pair checks a
stored cleanup approval against current Git state. Existing receipt writes,
leases and independent retirement checks remain separate.

Select up to 500 safe source paths per target in `files`. Use only reviewed
non-sensitive paths. Regular files up to 32 MiB are compared by SHA-256 and
executable bit across targets, including renamed files. Ignored untracked
files, links, unsafe paths and common secret names fail verification. Check
all errors and dirty counts. A match proves only selected bytes and mode.
Verification never authorizes removal or implies publication or a clean tree.

For separately approved local history preservation, supply `checkpoint` with
`owner`, active `lease_id` and `approval_reference` for that exact target.
A private unique directory under `~/.rudi/archives/output-recovery/repo-steward`
holds a HEAD bundle and SHA-256 manifest with restore commands. An independent
bare restore and full integrity check must pass. Only committed HEAD history
is included. Preserve edits, stashes, ignored evidence, submodule contents
and external assets separately. Review history for sensitive material first.
A failed batch can leave partial local artifacts. Trust only verified manifests.

### Verified archival of unpublished history (0.3.8)

Use only for owner-authorized retirement of a completed recovery effort on a
clean linked checkout without an upstream. Review ignored files, consumers,
stashes and live publication separately. Preserve all non-Git evidence first.
The archive records recovery of the exact commit, never acceptance into main.

Use the existing leased closeout tool with the full HEAD ID as base and
`archive-v1 HEAD_ID BUNDLE_SHA256 GROUP/DIRECTORY` as acceptance_reference.
The two directory components are relative to the private local
`~/.rudi/archives/output-recovery` root. Use a Repo Steward HEAD checkpoint
with its original manifest. Include passing validation evidence with command
`owner archive review` and summary `Archive ABSOLUTE_PATH at HEAD_ID`.
Use the actual canonical path and full ID throughout. Classify as
`archive_candidate`. After eligibility and pending approval, record
`Retire ABSOLUTE_PATH at HEAD_ID` only with separate exact owner authority.
Recheck the stored version with batch verification before normal removal.

The verifier checks the private manifest and bundle hash at each transition
and independently restores the bundle at observation and final approval.
A changed or missing proof requires a fresh review. The tool records the
decision only. It never removes a checkout, branch or stash.
