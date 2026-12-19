# 1Password approval window

Codex task op-timeout-1219. Bases CLI ca53fee and registry fc2c086. Preserve both worktrees for review through rollout. Credential boundary change limited to timing. Keep the current operation, no automatic retry or credential migration.

- Prove 60 seconds for op read and discovery, sharing a single status budget. Allow 65 seconds at the router for delivery while retaining explicit overrides and unrelated defaults.
- Run focused red/green, repository gates and debt checks. Update the current guides and generated artifacts. Review CLI source and generated bundles separately from the registry stack.
- Verify the installed router using delayed synthetic approval. Preserve real credentials. Roll back by reverting the scoped changes and reinstalling accepted packages.

Stack npm test initially observed 20000 ms. Six tests passed with one shared 60000 ms status budget. Registry test passed 433 and skipped 11. Index generation, index check, validation, hygiene, build, dry-run pack and focused debt scan passed.
