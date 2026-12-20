# Incoming-mail filters

Use `gmail_filter_list`/`gmail_filter_get` to inspect rules and
`gmail_label_list` to resolve existing label IDs. Every filter call requires an
explicit `account` email and verifies its authenticated Gmail profile. Preserve
the selected identity; do not switch the active account.

Before proposing a rule, use `gmail_filter_preview` with a candidate search
`query` and inspect representative matches. Prefer `criteria.query` when the
same search can express the rule. Preview takes a query rather than structured
criteria and returns a bounded sample of message/thread IDs and an estimated
count; it excludes spam/trash, preserves unread state, and does not simulate
future delivery or apply a rule.

`gmail_filter_create` takes Gmail-native `criteria` and `action` objects;
`gmail_filter_delete` takes the exact `filter_id`. Creation/deletion requires
authorization for the concrete account and rule. Tool-development, testing and
audit requests authorize no mailbox changes. Honor already-given permission.
Use label IDs, not names; at most one user label can be added per filter.
Removing `INBOX` skips the inbox; removing `UNREAD` marks mail read; adding
`TRASH` moves matching mail to Trash. Forward only to an explicitly approved,
already verified address. Never infer these actions from a sender being automated.

Creation affects incoming mail; changing existing messages is separate work.
Gmail has no filter update method: replacing a rule requires explicit
create/delete steps and authorization for both. Verify the returned state;
if a mutation is unverified, inspect the rule/list before retrying. Do not
blindly repeat an uncertain create or delete.

Filter settings need `gmail.settings.basic` OAuth consent. Report missing scope
or administrator denial; do not switch accounts, copy tokens or silently start
reauthorization. If live schemas lack filter tools, report that source/installation
gap instead of pretending the skill itself installs the capability. Details and
schemas are in the stack's README and live tools.

## Calendar updates

For existing Calendar events, use `calendar_get` to inspect the exact event and
`calendar_update` to patch its title, notes, location, or timed interval. Pass
the selected account on both calls and the returned etag when updating. Choose
`send_updates` explicitly according to the user's authorization. Omitted fields
are preserved; empty notes/location clear those fields. Time changes require
both start and end with UTC offsets. An all-day event can receive metadata edits
but cannot be converted to a timed event. Recurring series edits are unsupported;
use an exact occurrence ID for one instance. The tool reads back the result;
if it reports an unverified update, inspect with `calendar_get` before retrying.

- Missing stack or tools: stop and ask the user to install, index, or integrate
  `stack:google-workspace`; do not simulate a successful tool call.
- Missing credentials or authorization: name the required setup without
  printing secret values.
- Invalid input: explain the rejected field or constraint and request only the
  information needed to continue.
- Tool or dependency failure: preserve successful prior work, avoid blind
  retries of mutations, and report a safe retry or recovery step.
- Partial completion: distinguish completed actions from pending or failed
  actions so the user can recover without duplicating side effects.

## Gmail signatures

With Google Workspace 1.2.3, an empty saved signature leaves the authored body
unchanged. Preserve the approved sign-off. A configured text signature still
appears once. An unsigned send returns `signatureVerified: null` after checking
the message ID and Sent label. If readback fails, inspect Sent before retrying.
