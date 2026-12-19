# 1Password

Install the [system CLI](https://developer.1password.com/docs/cli/get-started/) and enable desktop app integration. On macOS use `brew install --cask 1password-cli`. Verify `op --version` on the PATH used by the router. With this catalog, run `rudi install stack:1password` and `rudi index`. The [operator](../../skills/1password/SKILL.md) accompanies the stack.

| Tool | Input | Output |
| --- | --- | --- |
| onepassword_status | none | authenticated boolean. A false result includes a reason |
| onepassword_vault_list | none | accessible IDs and names |
| onepassword_item_search | vault ID, query | up to 50 title matches and a truncation flag |
| onepassword_item_metadata | vault ID, item ID | ID, title and category |

Status first runs `op whoami`. When it exits 1, a read-only `op vault list` checks desktop access within the same 20-second budget. This may prompt for approval. Status discards the list and never caches authorization. Success verifies the current request only. A false result with `timeout`, `cli_unavailable` or `unverified` means access could not be confirmed. It does not establish sign-out.

Use `vault` and `item` as argument keys. Discovery runs only whoami, vault list and vault-scoped item list. It uses the active CLI account. IDs, vault names and titles are visible to the requesting agent. Keep sensitive information out of titles. Large lists over 4 MiB and requests over 20 seconds fail closed.

Credential injection is separate. With a RUDI CLI supporting `secrets link`, link a declared key locally, for example `rudi secrets link github GITHUB_TOKEN 'op://Work/GitHub/token'`. Use the target stack's normal operation. This server has no field reader, arbitrary command runner, write tool or link management tool. The provider does not require this discovery stack.

For isolated checks run `npm ci --ignore-scripts` and `npm test` in a scratch copy of this directory.
