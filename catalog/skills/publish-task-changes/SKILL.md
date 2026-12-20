---
name: Publish Task Changes
description: "Publish only a verified task-owned diff to the explicitly requested Git endpoint."
category: code
tags:
  - capability:publish
version: 1.0.3
---

# Publish this task

Establish the authorized endpoint first. Commit means one local commit. Push only to the requested remote and branch. A requested PR defaults to draft unless otherwise specified. No implicit merge, release, deploy, cleanup or force operations.

Verify repository, owner, worktree, branch, HEAD, base, remote and applicable instructions. Compare staged, unstaged and untracked changes with the task. Preserve existing staged work. Stop if a path or hunk cannot be attributed safely. Never reset, clean, stash or overwrite unrelated work. Keep credentials private.

Verify the exact change and required review evidence. Stage only explicit paths or task-owned hunks. Audit `git diff --staged --check`, the stat and full staged diff for scope, generated files and secrets. Recheck state before each authorized step.

Verify the resulting commit and paths, remote revision and PR base, head and state as applicable. Report what actually landed, links, checks, unrelated work preserved and any incomplete step. In coordinated work, return the evidence to the owner.

For an explicitly requested delivery use the [publication checks](references/publication.md) for the selected endpoint only.
