---
name: hunter
description: Find or verify a professional email address through the Hunter stack assigned to a client worker.
version: 0.1.0
category: data
tags: [hunter, email, operator, "capability:research", "provider:hunter"]
requires:
  stacks: [stack:hunter]
---

# Hunter email lookups

Use the Hunter tools provided by the assigned client worker. Finder accepts a first name, last name and employer domain. Verifier accepts one work email. A request to find or verify an address may use the client’s Hunter credits.

Report the returned address with Hunter’s status. A null address means Finder found no match. An `accept_all` domain accepts mail for arbitrary recipients, so that status leaves the individual mailbox unconfirmed. Keep `unknown` and other inconclusive results explicit.

The operator binds each worker to its own Hunter account and credential. If the binding is absent or the account check fails, report the problem for that worker. Keep credentials out of prompts and tool arguments.
