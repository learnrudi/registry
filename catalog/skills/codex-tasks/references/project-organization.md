# Project creation and chat assignment

Read this for `create-project` or `assign-project`. These commands add narrow
mutation adapters while the other commands retain their native mappings.
Discover current app tools and schemas; adapter names are policy labels, not
callable tool names. Copying this skill to another agent host does not install
or authenticate Codex app controls.

## Create or reuse a folder-backed project

`create-project cwd=/absolute/folder name="Project label" [host=...]`

1. Use the first `list_projects` read to find a unique project by host and
   canonical root set. Reuse the intended existing project. A matching label
   at another path is a different destination; ambiguous matches stop execution.
2. Verify the folder on its owning host. A request for a new folder-backed
   project authorizes creating the specified missing folder within that scope.
   Preserve existing contents and symlinks. It does not authorize Git setup,
   file relocation, a new chat, or agent work. Infer an obvious folder from
   established context; ask only when the location remains consequentially
   ambiguous.
3. Prefer a live native project-creation capability whose discovered schema
   supports that folder and label. Otherwise, on macOS only, use the observed
   Codex app's folder-open handler through an argument-array-capable runner:
   executable `open`, arguments `-a`, the observed app bundle, and the absolute
   folder. Discover the actual application on that host; do not hardcode its
   branding or use another host as a substitute.
4. Use the second `list_projects` read to require the requested host, root set,
   and label. Folder-open may choose the folder basename. If a different label
   was requested and no supported operation can set it, report that unresolved
   step. An exit code or backend record alone does not prove sidebar registration.
   Never create repeated backend registrations to force a refresh.

Record an already-correct project as `no-op` after verification. If the owning
host has no usable registration control, report the verified folder and missing
capability without claiming the project was created.

## Assign one existing chat

`assign-project task=<exact UUID or URI> to-project=<saved project selector> [host=...]`

1. Read the exact chat with `read_thread`, then use `list_projects` to resolve
   the destination on the same host. Inspect the current project association,
   execution folder, backing kind, and host. Do not substitute a same-name
   section, infer membership from cwd, or create a replacement chat.
2. Prefer a dedicated live native assignment capability. Otherwise use an
   available supported UI control that explicitly assigns the selected chat to
   the selected project. If neither exists, read
   [app-server-chat-assignment.md](app-server-chat-assignment.md) for the bounded
   `app-server-metadata` adapter. That adapter applies only to Codex-backed local
   chats and projects on their owning host; cloud or ChatGPT-backed objects need
   their own live capability.
3. Preserve history and the execution folder. A separately authorized folder
   change requires its own supported live operation for subsequent turns.
   Never load an active chat into a second execution session or restart the app
   to force adoption. Report any folder mismatch or blocked folder change.
4. Read the chat again, then refresh `list_threads` to verify live membership.
   Map differing app and backend project IDs through verified host and complete
   root sets. Require agreement between saved membership and the app listing or
   supported UI evidence. A truncated listing may omit a target; use direct
   reads or explicit UI membership evidence rather than treating omission as
   proof. Adjacency to a project row, accepted navigation, and a successful write
   are insufficient.

If saved membership is verified but live placement is unconfirmed, report
`indeterminate` with **saved only** evidence. Do not assume a cache issue or retry
the write automatically. A fully verified move is `accepted`; already-correct
membership is `no-op` only when live and saved evidence agree. Conflicting
identity or unavailable capabilities stop execution before a mutation.

## Combine explicitly requested organization steps

Validate each step separately and execute dependencies sequentially:

- Create or reuse the project with `create-project`.
- Assign the existing chat with `assign-project`, or create a requested new chat
  with `start` and the user's actual work prompt.
- Create a requested missing section with `create-section`.
- Place the project or a directly selected chat using `move ... to-section=...`.

For “put this chat in Project A under Section B,” assign the chat to Project A
and place Project A in Section B. Add a direct chat placement only if requested;
otherwise it can produce a separate sidebar entry. Reuse existing sections and
leave unrelated items alone. Verify project membership and the project's
section; a member chat need not be a direct section item. An indeterminate
dependency stops the remaining sequence; report earlier verified changes.
