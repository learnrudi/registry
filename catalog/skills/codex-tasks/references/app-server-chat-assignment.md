# Local app-server fallback for chat assignment

Read this only when a live Codex tool or supported UI control cannot assign an
existing chat to a project. This fallback updates local saved membership. It
does not by itself prove the running app has adopted the change.

## Discover the local interface

Resolve the host that owns the chat. Discover the installed CLI associated with
that Codex application, inspect its `--version` and `app-server --help`, and
generate its current protocol schema into a temporary directory:

```sh
"$codex_bin" app-server generate-json-schema --experimental --out "$schema_dir"
```

Set these task-specific variables to discovered, safely quoted paths. Binary
locations and available methods vary across app releases and hosts. Inspect
`ClientRequest.json` and the relevant parameter schemas; do not copy a binary
path or project/chat ID from a prior run. Do not inspect or print credentials.

A documented connection to the app's live server is preferable because it can
deliver updates to the active app. Verify the endpoint's host and chat identity
through read-only calls. `app-server proxy` can be tried only when advertised
by that installed CLI. A timeout is a failed connection, not authority to
restart, upgrade, or reconfigure the daemon. Terminate only the helper connection
you created and inspect the saved assignment before retrying a mutation.

An isolated `app-server --stdio` process can expose the same host's saved local
project/chat records. Use it only for these metadata operations; it is not a
second agent execution session. Do not invoke `thread/resume`, `thread/start`,
`turn/start`, or lifecycle operations. Close the helper afterward. Its updates
may not notify the original app connection: label that evidence **saved only**
until the live app or UI agrees. Never edit SQLite databases or session files
directly to repair an assignment.

## Narrow JSON-RPC sequence

Use newline-delimited JSON on the advertised stdio interface, unique request
IDs, and a bounded timeout, such as 10 seconds per response. Ignore unrelated
notifications while matching responses by ID. Stop on an error response,
connection close, malformed required data, or timeout. Keep reads and writes
sequential on this connection.

1. Send `initialize`, using the installed schema's client information and
   experimental capability fields where required. Then send `initialized`.
2. Read `project/list`, following `nextCursor` until the exact destination is
   found or the list ends. Require a unique match by the complete intended root
   set and project name on this host. Confirm with `project/read`.
3. Read the selected chat with `thread/read` and `includeTurns: false` where
   supported. Verify its ID, title, previous project ID, and execution folder.
   If its current assignment conflicts with an earlier preflight snapshot,
   inspect that change before overwriting it.
4. If already assigned, skip the write. Otherwise use the installed schema's
   `thread/metadata/update` method with only:

   ```json
   {"threadId": "<verified chat ID>", "projectId": "<verified app-server project ID>"}
   ```

5. Read `thread/read` again. Require the same chat ID and the exact destination
   project ID. Read `project/read` to map that ID back to the intended name and
   roots. Preserve a compact before/after receipt, excluding message history,
   previews, secrets, and unrelated settings.
6. Check fresh app inventories or actual UI evidence. Map app IDs and backend
   IDs through the verified roots; do not compare differently named ID spaces
   literally. If the app still reports no project or a different project,
   disclose the disagreement. Repeating the same write is not verification.

The observed `ThreadMetadataUpdateParams` contract allows omitting `projectId`
to preserve assignment, an empty string to clear it, or an existing project ID
to assign it. This workflow uses an existing ID for an authorized assignment;
inspect the installed schema again if that contract changes.

## Execution folder

`thread/metadata/update` does not carry a working-directory field. Inspect the
folder separately. The observed `thread/settings/update` schema offers `cwd`
for subsequent turns, but that operation must be supported on the live owning
connection and authorized by the user's request or established preference.
Do not use a standalone server to resume an active chat just to change its folder.
Do not assume a metadata-only read proves the loaded agent uses a new directory.

## Failure and verification limits

- A saved readback can succeed while `list_threads` still reports no project.
  Report both facts; do not call the whole move complete from the saved record.
- Navigation success says a navigation request was accepted. It is not proof
  of visible placement or a cache refresh.
- UI evidence must show the chat as a member of the intended project. Adjacency
  to a project row is insufficient; use the actual grouping, indentation,
  expansion state, or an explicit current-project control.
- Do not create a replacement chat, move it into a similarly named section,
  or switch hosts as a workaround for a failed project assignment.
- If unavailable in Claude or another host, retain the skill's planning and
  instructions but report the absent Codex app capability. Installation of the
  skill does not install or authenticate that capability.
