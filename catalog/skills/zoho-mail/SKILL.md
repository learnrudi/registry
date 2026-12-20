---
name: "Zoho Mail Operator"
description: "Search Zoho Mail, inspect folders and messages, or manage drafts and approved delivery. Verify the account and requested action first."
version: 1.0.2
category: "communication"
tags:
  - rudi
  - operator
  - zoho-mail
  - capability:communicate
  - provider:zoho
requires:
  stacks:
    - stack:zoho-mail
---

# Zoho Mail Operator

## Task Routing And Verification

Use `zoho_account_list`/`zoho_account_current` to resolve the intended account.
Choose search/read, draft, reply, send or deletion from the requested operation.
For replies, inspect the exact thread and recipient list; for attachments, resolve
the returned message and attachment IDs. Prepare draft/body/recipient changes before
an authorized write. Inspect the resulting draft, thread or sent message when
supported and report its ID. Check account and thread history before retrying an
uncertain send; changing accounts is not implied by a message search.

Use the live `stack:zoho-mail` schema. [Tool names](references/tool-names.md)

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
