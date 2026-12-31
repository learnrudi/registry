# RUDI Workspace

Where people and AI teammates get work done.

An initiative is a Project, Campaign or Operation. Use the grouped commands
in the [CLI and MCP reference](src/cli-mcp.md). Use `rudi-workspace` for the CLI and `$rudi-workspace` for the skill.

Each initiative has its own responsible Team. During authorized hosted Team
maintenance, the initiative manager checks the destination Team first. Before
adding a specialist, search the RUDI directory for a suitable existing agent by
name or role. Confirm the exact ID and fit, even when names match. If no agent
fits, create an ad hoc agent with a verified local human supervisor. A business
unit can contain initiatives with different Teams. Its membership is never a
staffing rule. Keep local-only sessions and narrower bindings in their scope.

RUDI owners can reuse people and AI teammates from **Team → Add to initiative**.
Business units filter the directory by initiative. Membership in a unit never grants access.
In Claude and Codex, select RUDI and page through `directory_list` to choose the exact
profile ID. Pass `profileId`, the existing name and type, and a destination role to
`teams_member_save`. An agent needs a human supervisor already on the destination Team.
Review the fresh initiative revision first. Do not infer identity from names or copy
private context between initiatives. Check the new membership and the returned revision.

For the online CLI run `rudi-workspace --help directory`. The separate `--owner` commands
`directory list`, `directory target` and `directory assign` use the hosted owner connection.
They require an authenticated host bridge or a short-lived owner token and never use
local folders, local plan copies or report-only sessions.

For a separately configured remote Owner MCP, use
`workspace_organizations` and `workspace_switch` within the host's authorized
organization. Repeat the returned `organization` ID on every operation.
Verify the selected workspace, `readOnly` and `writes` before a save.
Never substitute another organization on failure. The local CLI and stdio
server keep their original folder boundaries and do not provide these tools.

For RUDI Owner 0.9.51 or later, check the loaded tools and
`workspace_context.managementFields` first. Require `organization: "rudi"`,
the hosted initiative UUID, owner role and `writable: true`. Read
`initiatives_analytics` for visible totals. An omitted group is unavailable.
For outreach, verify the initiative has the outreach capability and the
relevant view enabled. Use `outreach_prospects`, `outreach_sequences` and
`outreach_pipeline` for filtered reads. Request an exact `recordId` only
when private details are needed. For `outreach_prospect`, `outreach_sequence`
and `outreach_move`, check `writes` and use the current revision, a unique
`requestId` and `preview: true`. Save only when authorized, then read back
the returned record ID. These tools never send messages or schedule work.
Separate campaign enrollment keeps its own access rules.

For RUDI Owner 0.9.38 or later, verify `workspace_context` and the loaded fields before
using these edits on a writable initiative. Send `organization: "rudi"`, the
initiative UUID, current revision and a unique request ID. Preview first and
read back by ID. Reuse an unchanged request on retry.

- Use `documents_save` with `document` for an HTTPS Library reference or a
  metadata patch. Use `tasks_document` to link or unlink by task and document
  IDs. Read `documents_list` by `recordId` or `taskId`. Upload files in the web
  Library. Portal file saves require separate enrollment.
- Use `deliverables_list` and `deliverables_save` for enabled outputs. For
  Overview links use `initiatives_read` with `includeLinks` and `initiatives_link`.
- Read `initiatives_connections` and edit `connections` on create or update.
  Use `teams_list` with an exact `memberName` for private agent details. Keep
  `connectors`, `context` and `permissions` on the supervised placement.
  Labels confer no authority. Never copy private notes to another placement.

On RUDI Owner 0.9.38 or later, read `sections` with `initiatives_read`
and use `initiatives_section` to create or rename a section. A task can move
under another work parent or detach with an empty `parentId`. Use `kind`
for work, meetings, estimates and milestones. A milestone reads back as
`decision`. For external dependencies use `tasks_prerequisites` to check
both directions and `tasks_prerequisite` with a source initiative UUID and
task ID to change a link. Check `initiatives_report` with `detail: true`
for blockers, decisions, readiness and supervision. Preview authorized
edits at the latest revision, then verify the saved result from a fresh read.

Check the active RUDI Owner schema with `workspace_context` after selection.
Compare `serverVersion` and `managementFields` with the tools loaded in this
chat. A matching tool count can hide missing fields. Refresh stale connector
definitions and verify the new session before writing. Keep permissions intact.
For a local dependency, preview `tasks_save` with `task.needs` set to the full
list of prerequisite task IDs in that initiative. Omit to preserve, or send
`[]` to clear. Check `dependencies.waitingFor`, then reread the saved task.
Never substitute a display name, another initiative's ID or a task comment
for a dependency.

For writable RUDI initiatives, page through `tasks_list` to check dependencies.
Pass the exact `taskId` for notes and comment history. For approved work use
`tasks_save` with the latest revision and `task.appendNote` to preserve prior
evidence. Read back the saved item. Browser refresh is optional for review.

The hosted **RUDI Workspace Owner** connector lists the signed-in RUDI portfolio.
Use `initiatives_list` with `status` set to `Current` (default, excludes archived),
`Active`, `Completed`, `Paused`, `Archived` or `All`. Follow `nextOffset` until null,
including empty pages. Check `writable` before an edit. Original projects,
client-labeled RUDI plans and shared views are read-only in this connector.
The local CLI and stdio MCP keep their folder scope and existing arguments.

### Reuse a team for each new request

In an Operation, choose **Overview → Manage workflows** to define a repeatable
process. Start a run for each request. In **View runs**, check the results,
retry blocked work or review a decision. A connected host such as Claude
can run the same steps through MCP. The [workflow guide](src/SHARING.md#run-a-workflow-in-an-operation)
includes an address example, staffing checks and recovery instructions.
Local workflows use file format 6, or 8 when a task has selected sources.
Use an editor and plan finder that support format 8 before sharing those local files.
Hosted workflows stay in their original
workspace and are excluded from plan exports.

### Follow a request across Workspace

Use `operations_discover` before selecting a specialist for an incoming
request. Read every page of 20 active workflow summaries, match the trigger
and input label, then verify the selected Operation and workflow version.
Ask if ambiguous. Never route across owners. An unavailable catalog is not
an empty result. Intake is manual or host-driven. No timer watches an inbox.

Every run is a separate request. **Tasks** groups the assigned steps and
their states by request. **Deliverables** tracks the expected outputs and
shows submissions. **Library** opens and downloads submitted text and files. Select a
row to inspect its evidence or prerequisites. Use **Refresh requests** to
pick up host changes. These private sections span all weeks, including past
runs. The weekly schedule, its counts and shared files stay separate.

Use `operations_work` with the Operation ID and optional `query`, `runId`
or `offset`. Each page has up to five groups. Task IDs bind a run and step.
Each deliverable links to its task and each saved document links to both.
Read the full result with `runs_read` and the document's step key. Work is
derived from versioned run records, so retrying a step cannot create extra
tasks. Never copy private results into guest-visible fields automatically.

For example, marketing can draft copy and a budget in parallel before human
approval. An inbox team can classify a message, draft a response and wait
for review. A property workflow can add a supervised finance step after
parcel research and require both finance and zoning before the final brief.
Add a specialist once to Team and update the workflow for new requests.
Use a separate Project when a request needs its own timeline and membership.

## Task assignments in 0.9.43

Use **Assigned to** in Tasks and Gantt to choose a person or AI teammate.
Edit their **Role** on **Team**. Task filters and Analytics use the assignee.
Older files retain their saved task role values when you edit or export a plan.

### Initiative permissions

In the hosted editor, open **Settings → Manage access by email** and select an approved sign-in. Choose an initiative role, set the visible tabs, move them with the arrows and choose **Open first**. Preview the draft before saving. A preview is read-only. An explicit link to a visible tab takes priority over the opening preference. With Tasks and Board enabled, both layouts share one navigation tab. A Board-only grant opens directly on the board.

Owners retain organization controls. Managers can edit assigned initiative views and manage existing Viewers and Contributors through Team. Only owners can grant Manager access. Contributors can update scheduled work in their editable views. Viewers can read the shared views. Hiding all tabs blocks access to that initiative.

Portable Team profiles and local layout choices remain separate from hosted sign-ins. A change here does not grant CLI or MCP access.

## View-only layouts per initiative

Customize tabs controls your own layout. Under Team, edit a person's permissions to allow Board or Calendar independently, then preview that profile. With both Tasks and Board, switch layouts inside Tasks. A Board-only grant opens the board directly. These layouts share schedule data without adding edit rights. Portable profiles are local simulations. Hosted access requires the owner's explicit grant for each initiative.

### When a shared save fails

Keep the tab open. Unsaved edits stay in memory. After a temporary outage,
choose **Retry save** to submit the latest draft against the last confirmed
revision. If a save may have reached the server, a conflict stops the retry.
Use **More → Save copy** where available before reloading. Compare with the
latest plan and reapply only your intended changes. With restricted access,
keep permitted edits separately and check with the owner.

The hosted editor warns after a save reaches 90% of its 1,800,000-byte plan
metadata allowance. File contents have separate limits. For oversized or
invalid edits, correct the draft and save again. A support reference can
help the operator locate a failure without sharing plan contents.

## Task priority and retirement

In an open task, choose **Priority** and save. **Urgent** comes first,
followed by **High**, **Normal** (the default) and **Low**. Tasks keep their
section, parent, dates and status. Ties keep their order in the task list.
The Board orders each column by priority. A higher priority never clears a
dependency or grants permission to start work.

In the hosted editor, only the initiative owner can retire or restore a task
and read its retirement history. Members and tab previews see active tasks
only. After a restore, members can see the task again in their permitted
views. Its retirement reason and history stay private. Members who can edit
tasks can still change priority.

Choose **Retire task** when a change in scope makes the task unnecessary.
Enter a reason and your display name. Optionally choose a replacement from
this initiative. Review active subtasks and tasks that depend on it first.
Move those subtasks or change the dependencies before retiring the task.
The replacement link records where work went. It does not redirect dependencies.
Other initiatives see a retired prerequisite as unavailable and stay on hold.

Use **Filter by status → Show retired** to search history and choose **Restore task**.
On compact screens, open **View options** first. Restoring brings back the
original ID, assignment, dates, priority, comments and files. Retired tasks
stay out of active counts and inboxes. Retiring a recurring original stops
new dates. Existing occurrences remain separate. Retiring one occurrence
keeps that date off the weekly schedule without stopping the series.
To defer a task, change its dates. Reserve **Delete** for a task created
in error.

## Customer Operations

A separately enrolled owner can use the hosted Operations view to manage
workflows and runs. Human decisions require the assigned reviewer’s linked
sign-in in that view. The local stack cannot enroll a workspace or grant
hosted access. See the [browser access guide](https://github.com/learnrudi/rudi-projects/blob/main/docs/architecture.md#customer-operations-in-the-browser).

## Local tools in 0.9.54

The 0.9.54 CLI supports `rudi-workspace initiatives list`, `initiatives read`,
`initiatives create`, `initiatives update` and `tasks save`. Inspect grouped
commands with `rudi-workspace --help initiatives create`. Prefer MCP names
`initiatives_list`, `initiatives_read`, `initiatives_create`, `initiatives_update`
and `tasks_save`. The short CLI verbs and `projects_*` names are compatibility
aliases for the same actions. Use only one name per edit. The restricted
report-only session still exposes only `projects_report`.

Use `teams_member_save` (CLI `teams member_save`) for profiles and `teams_inbox` (CLI
`teams inbox`) for direct assignments. Set `task.assignee` in `tasks_save` to the
full list of exact Team names separated by commas. Omit it to keep the list
or send an empty string to clear it. Confirm a human supervisor before
assigning an AI teammate. Assignments never launch agents or grant access.

Use `project`, `campaign` or `operation` when creating an initiative.
An Operation is stored as `role`. New campaigns default to Deliverables.
Select `"capabilities":["deliverables","outreach"]` to add Prospects, Sequences
and Pipeline. Older campaign records without capabilities keep Outreach.
Changing the displayed tools preserves existing records. Tool visibility
does not change access. Local commands never select a hosted plan by name.

The [command reference](src/cli-mcp.md) lists all 25 CLI and MCP operations.
Use [the worked example](src/SHARING.md#library-and-connection-tools) to read
connection labels, patch sources and link documents to tasks. Teammate edits
also accept `teamGroup`. Use `rudi-workspace --help <command>` for exact inputs.
A browser sign-in does not select local storage. Hosted access, activity and
business units remain in the Cloudflare application.

## Task data sources

Open a task and choose **Data sources → + Add**. Select any mix of the initiative’s Settings labels and Library items, or choose **Clear all**. Choose **Apply** and save the task. Selected labels are visible to people who can see the task. They grant no provider access. A selected Library item also appears in Links or Documents for people with Library access. Clearing its source designation keeps the attachment. Unlinking it removes both relationships.

Operations show the column by default. In any initiative, use **More → Customize tabs → My work views → Show Data sources in the task list**. When the column is hidden, add the first source under **Task details**. Compact phone rows show a single line when a source is selected.

An authorized agent can read the selected connector and data source labels in the task’s `sourceLabels` and check `sourceTaskIds` on Library results filtered by task ID. The labels stay on the task if Settings later changes. Library references follow the item by ID.

## Local workspace folders

For a client that has adopted v2, select `workspace/initiatives/` as the categorized root. A `hosted.json` folder reserves the ID for the signed-in web editor. Keep its documents private. Never create a local plan for that ID or use the link as authorization.

Select one verified private workspace with `--workspace-tree --direct --dir <root>` on **every** CLI or direct MCP call. Check the installed help for `--workspace-tree` first. Use `initiatives list` and `initiatives read` before editing. Only explicit `initiatives create` makes folders. A Project lives in `projects/<id>/initiative.rudi.json`, a Campaign in `campaigns/<id>/initiative.rudi.json` and an Operation in `operations/<id>/initiative.rudi.json`. Creation accepts `operation` and the compatible `role`. Saved operations still use `role`. Keep the ID unique across categories and equal to the saved `edition`. Supporting files stay outside the Library unless added explicitly.

Existing one-level folders keep `--initiative-tree --direct --dir <owner-folder>`. Flat files keep their original direct or registered workflow. Neither tree mode follows registrations. Never switch layouts on a miss, move a plan or clear a reservation to resolve a conflict. Keep the workspace root stable for dependency checks.

See [the folder guide](src/workspace-tree.md) for the complete tree, examples and compatibility rules.

The editor uses compact dropdowns with a 44 px touch target on phones and tablets. Native menus and keyboard selection remain available.

## Workspace in 0.9.19

Campaigns and Operations use the Projects overview. Select progress to filter tasks, an avatar to open a teammate or a row to inspect the work. Campaigns include follow-ups and a pipeline shortcut. Operations use the selected week for progress, responsibilities, upcoming work and deliverables.

Open **Settings** to edit **Dates & brief**, **Customize tabs**, **Branding** or **Connectors and data sources**, or to read **Task Manager**. Use the back arrow, browser Back, Escape or Cancel to return to Settings. Confirm before discarding edits. Save applies the change and closes the dialog. The × closes Settings. Direct shortcuts still open just the selected screen.

**Branding** previews the name, logo, header and accent colors. **Task Manager** shows recorded progress, blockers and handoffs. Checks stop when you leave the report. Hosted owners can find saved changes under **More → Activity log** when enabled.

Open the initiative’s **Settings → Connectors and data sources** to record services and sources for this initiative. In **Team → AI teammate → Edit profile**, choose skills such as RUDI Router and select relevant sources as data context. You can search, add a label or edit existing text. Context is saved with the teammate. Editing initiative settings leaves those assignments intact. Older profile connector notes remain under Settings for reference.

Labels do not connect providers, grant permissions or run tools. The owner controls setup. Team viewers can see context included in a profile. Keep credentials out of these fields. Connection labels require at least format 5. Upgrade all editors and tools to 0.9.19 before adding these labels. Plans without them keep their original format.

## Workspace in 0.9.18

[Sign in to RUDI Workspace](https://workspace.learnrudi.com/) to open your private portfolio. The [public demo](https://demo.workspace.learnrudi.com/) keeps example edits in your browser. **Save online** opens a separate sign-in window for review. Existing invitation links, guest links and the earlier workspace address remain supported. Keep using the original browser and address for unsaved demo drafts.

## Workspace in 0.9.17

Search section and task names in Tasks or Gantt, then combine the search with the status, assignee and document filters available to you. Team uses People and AI teammates. The hosted workspace handles sign-in, private profiles and permissions separately. Existing file formats and tools remain compatible.

## Task documents in 0.9.16

Open a task or subtask in **Tasks** or **Gantt**. **Previous** and **Next** follow the visible rows in order, including expanded subtasks. The position stays at the top while you scroll. When you edit a task, its actions stay at the bottom, even with Comments open. Use ↑ and ↓ outside fields, or press Escape to return to the current row. Save changes before moving on. If prompted, cancel the discard to keep editing.

Read **Notes**, open a title under **Links**, preview **Documents** or review **Comments**. Open **Task details** to change the name, status, assignment, dates and dependencies. New tasks start with these fields open.

Web addresses in Notes appear in Links without changing the note or adding Library items. **Add link** stages an HTTPS link with a title in the Library. It requires edit access to both the schedule and Library. **Save changes** keeps the link with the task. An attached link takes precedence over a matching address in Notes. Unlinking it leaves the Library item and any original text in place.

Use the paperclip in Tasks or Gantt to attach, preview or unlink a Library item. You can also choose **Assign to tasks** in the Library. In Library List or Grid view, select the task count to open a single linked task or choose from several. Operations show the date for each occurrence. Unlinking keeps the file and any other links. Filter either view by attachment status. On a phone, open **View options** to show detailed task rows.

Update every editor, CLI and hosted workspace before linking documents. Reopen older tabs after saving your work. Task links use format 4 unless initiative connection labels require format 5. Removing the last link preserves format 5 while labels remain. Otherwise prerequisites, a chosen finish or the base plan determine the format.

## Agent skills

| Example in Codex | What the agent does |
| --- | --- |
| `$rudi-workspace` | Lists initiatives in the active organization and routes follow-up requests. |
| `$rudi-initiatives open Launch Plan` | Verifies the match before opening it. Also supports list, find, create and edit. |
| `$rudi-initiative-manager review the selected team` | Checks the adaptive team. Changes require authorized work and a verified selection. |
| `$rudi-task-manager what is blocked?` | Reports on the selected initiative without editing it. |

Workspace is the primary operator. Install companions with
`rudi install stack:rudi-projects --with-related-skills`. Use
`$rudi-workspace` or its shortcut `$rudi-workforce`. The older skill shortcuts
`$rudi-project` and `$rudi-projects` are retired.
The `rudi-workspace` CLI keeps `rudi-projects` available for existing scripts. Existing
`projects_*` calls still work through compatibility aliases.
The agent host runs these skills within the user's existing permissions.

## Adaptive teams in RUDI Workspace

Workspace organizes initiatives by type. Projects and Campaigns cover targeted work.
Operations keep `role` as their saved type for compatibility. For each authorized creation or implementation change,
use the **RUDI Initiative Manager** skill (`rudi-initiative-manager`) with
the selected initiative. Check the existing Team on startup, on material
changes and before finishing. Reuse one verified supervisor and manager.
Keep regular specialties as Core and occasional ones as On demand. Preserve
existing responsibilities. The delivery agent can combine roles freely.
A read-only request, an unrelated conversation or a missing binding must
never trigger roster edits.

New projects start with a Project Manager, campaigns with a Campaign Manager
and operations (stored as `role`) with an Operations Manager. All three use
`rudi-initiative-manager`. Reuse existing manager names and assignments.
When the human is confirmed,
`initiatives create` accepts `supervisor` as a display name on supporting writers. With
an older writer, verify the result and use revision-checked `member` edits.
Leave missing supervision at Setup required. Reconcile existing initiatives
only during authorized work. A profile grants no access or execution.

This package builds on [the 0.9.19 application base](https://github.com/learnrudi/rudi-projects/tree/13c925b243450b8a1a1f436ff32099f62cd41bc1) with the local tool changes described above. It includes the local editor, CLI and stdio MCP server for Projects, Campaigns and Operations. They need no provider credentials. Verify the accepted [application](https://github.com/learnrudi/rudi-projects) and registry revisions together before distributing a release.

## Guarded migrations in 0.9.13

For a separately approved move, verify an independent restore and the exact current bytes first. Use Workspace 0.9.13 or later for guarded saves. While all writers are idle, reserve the old exclusive-create path by creating a new directory `<id>.rudi.json.lock/` in the owner folder. Stop if that path or `<id>.rudi.json.tree.lock` already exists. Put the exact UTF-8 `guardText` from `src/initiative-tree.mjs` in its `README.md`. Keep this directory permanently. It contains no plan data. Old writers that require the flat lock cannot create a second plan.

Recheck the revision, move the unchanged file into the ID folder without replacing anything and reopen with the tree flags. Guarded saves and prerequisite checks use the transient sibling `<id>.rudi.json.tree.lock`. Unguarded rehearsals keep their original lock. Never clear a reservation as a stale lock. A rollback requires all writers stopped, exclusive ownership of the active lock, a verified copy of the latest nested bytes and an absent flat destination. Move those bytes back first, then retire the reservation and reopen. Never restore an older copy over later work.

## Updating to 0.9.11

Use this version on all writers before editing plans with team groups. Older installations can lose group labels on save. Team groups stay private in a reviewed export unless the owner explicitly includes them. Existing project, campaign and recurring operation files keep their formats.

In Library, switch between List and Grid. Expand a folder to see its files and links or search across closed folders. Use **+ Add** to upload, link or create a folder. The included PDF.js preview uses the pinned upstream asset with its bundled license and works offline.

Update the stack and its operator skill with `rudi update stack:rudi-projects --with-related-skills`. Reopen local editors and reconnect MCP sessions. Use 0.9.6 or later on all writers to keep partial parent progress consistent. This update keeps the existing file versions.

When a linked task finishes, reopens or becomes unavailable, the local editor updates Overview on the next prerequisite check, even while you are in Gantt or Tasks. If a task form is open, close it to see the updated status.

Gantt and Tasks share a compact status footer. Gantt keeps the chart legend visible. In the local editor, open a saved prerequisite to see the exact source task. Readable prerequisites include the assignee. Unavailable sources stay private.

## Existing single-level folders since 0.9.10

Use `rudi-workspace initiatives list --initiative-tree --direct --dir <owner-folder>` for a verified local folder containing existing plans. This explicit mode reads both `<id>.rudi.json` and `<id>/initiative.rudi.json` one level down. Use the same flags for read, report, serve, edits and direct stdio MCP. The ID is the directory name and must match the saved edition. The owner folder stays the same for dependency links and locks. The normal host profile and registered workspaces do not opt in.

This compatibility mode refuses creation, ambiguous locations, links and records the writer cannot preserve. Normal saves refuse to shadow a nested record. Reopen after a location change. Keep older writers away from nested records. No file moves, automatic folder imports, access changes or migrations occur on update.

## Follow work across local projects

Run `rudi-workspace portfolio permits dock launch --direct --dir /path/to/plans` with the IDs of at least two existing plans you may view together. Open the private local address printed by the command and keep it private. Stop the server with Control-C.

In **All tasks**, look below the task for the project holding it up. Select a source to see which tasks it affects directly and indirectly. Choose **All dependencies → Blocked or waiting** to narrow the list without changing saved status. Choose **Open source** in a task’s details to open the exact prerequisite in its usual editor. Missing or unverified sources show **Unavailable**. The portfolio is read-only. It rechecks on return and every 40 seconds while visible.

In 0.9.9, the details show which task comes first when a prerequisite is due the day another task starts. **Pending decision** marks an unfinished same-day decision milestone. The footer counts open same-day links across the portfolio, even when filtered. A shared date never releases a hold.

## File compatibility since 0.9.5

Existing projects and campaigns on the default three months keep their file version. Catalog 0.9.4 and earlier reject an Operation and formats 2 and above, and leave the file unchanged. They can open other plans but drop newer document types and sections when they save.

| When you save | File version |
| --- | --- |
| A chosen project finish (`endDate`) | 2 |
| A task that waits for work in another project | 3 |
| A Library item linked to a task | 4 |
| Initiative connections | 5 |
| Local Operation workflows and runs | 6 |

Use the highest applicable format.

Update every editor, CLI, MCP installation and hosted workspace that shares the plan first. Then reconnect agent sessions and reopen editors. An older file that already has a finish date moves to version 2 the next time 0.9.5 saves it. Installing 0.9.4 over a newer local build can also lose access to a plan with a chosen finish.

## Plan and track work

A project covers three calendar months unless you choose **Project finish** in the brief. It can then run for years. A finish that would leave scheduled work out is refused. Operations have no finish.

Open a task and use **In other projects** to make it wait for a task or milestone in another plan. Only the waiting task saves the link. [Prerequisites in other projects](src/SHARING.md#prerequisites-in-other-projects) covers states, copied folders and the `confirm-folder` command, which a person must run.

Use `initiatives_report` (CLI `initiatives report`) for progress, blockers, decisions and supervision. A restricted `mcp --report-only <id> --direct --dir <folder>` session exposes only `projects_report` for that initiative.

**Tasks** offers **List** and **Board**. Search or filter once, then switch views to review the same work. Open a card for the task sidebar. To change status, drag a card or choose a status on the card. Check outstanding requirements and record milestone outcomes in the task. The arrow beside **+ Task** offers sections, milestones and meetings.

**More → Customize tabs → My work views** lets you enable **Calendar** and choose a starting view for this initiative in this browser. Month and Week use the full calendar width. Select a date or **+ more** to open that day’s sidebar. Select a task title directly to see its details. Use **Back to day** to return to the list or **Escape** to return to the grid. Editors can add tasks and meetings on the selected date. Agenda keeps the full list. Select **Meetings only** to narrow the results. On phones, open **View options** for these controls. Tasks and Calendar share access. Choose **All dates** to clear a date restriction. Gantt also offers **Auto zoom** and **Fit to screen**.

In **Deliverables**, search or filter by status, owner and due date. Open the title to review the output and acceptance criteria. An exact output URL can connect a visible Library link and its tasks, or a link in task Notes. Related file previews require Library access. Editors can choose a Library link and use **Accept deliverable** to save an acceptance.

Use the arrow beside **+ Task** to add a section, then choose **+ Add task**. Open a task and choose **Add subtask**, or use the action below an expanded group. A planned parent moves to **In progress** when some subtasks are complete and **Done** when all are complete. Reopening a subtask resumes work. A parent marked **Blocked** stays blocked while work remains and returns to **Blocked** if reopened. Decisions stay manual.

In **Gantt** and **Tasks**, each section starts open and subtasks start collapsed. A parent’s count shows how many subtasks are done. Use its chevron to open one task. Choose a section in **All sections** to focus on it. On smaller screens or touch devices, open **View options** for filters and section controls. **Expand all** and **Collapse all** affect only the visible sections and their subtasks. Both tabs share these choices until reload. These controls do not change saved work.

Open a work item in **Gantt** or **Tasks** to see its details on the right. On phones the panel uses the full width. Close it with **Escape** or the close button to return to your row. Editors keep their task controls and Notes. Reviewed exports show the approved schedule and dependency links without editing controls.

Choose **Add link** in Overview to save private resource links. Edit or remove them in place and use the arrows to reorder them. The CLI command `initiatives link` and the `initiatives_link` MCP tool use the same saved order and revision rules. Reviewed schedule exports omit these references. Use 0.7.0 or later for every writer before adding links. Reopen older editors to avoid losing data.

Navigation and the status footer stay in place as the active view scrolls. Analytics shows saved assignments in progress, blockers and open milestones. The app does not run agents or track their processes.

Open **Settings → Customize tabs** or use **More → Customize tabs**. Check the tabs to show and use the arrows to put them in order. Choose **Open first** from the visible tabs, then **Save tabs**. Leave at least one tab visible. Direct links open the requested view when available. Reloading a tab restores its current view.

**This browser** covers Overview, Team, Gantt, Tasks and Calendar. Their visibility and placement, the opening tab and the List and Board choices under Tasks are personal to this browser for this plan. **Shared** tabs keep their visibility, names and relative order in the plan. Hiding a tab preserves its contents and leaves permissions unchanged.

New projects, campaigns and operations in the editor include Deliverables, Library and Analytics. Projects also start with a Decisions list. **Dates & brief → Plan tools** can add Outreach (Prospects, Sequences and Pipeline) to all three. Projects and campaigns can use Outreach alone. Operations keep Deliverables. Earlier campaigns may already use Outreach. Available tabs depend on the tools, saved lists and access.

Choose **Add tab** to create a named list with checkboxes and notes. Upgrade all writers to 0.4.0 or later before using shared tabs.

From the catalog checkout run `npm run verify` for offline contract, model, workspace and transport tests. Run `npm run test:host` outside the verification sandbox for the editor routes and folder identity. It opens a loopback port and, on a Mac, mounts small temporary disk images. The standalone distribution and macOS launcher live upstream. For the editor use `node src/projects.mjs serve <id> --direct --dir <folder>` after checking the ID.

[Shared editing and host setup](src/SHARING.md) explains access boundaries. Without workspace configuration, the default MCP command exposes tool definitions only. The optional profile is local to each host. Keep separate owners isolated. Verify the exact ID, revision and plan type before editing.

The catalog splits the editor source into tab controls, links, workspace settings, the schedule, record views and the shared session. The packager concatenates them in upstream order within the same module scope.

The catalog keeps all runtime files under `src/` so the standard remote installer includes them. Launch via the manifest. For a standard local installation, link the executable once with
`ln -s "$HOME/.rudi/stacks/rudi-projects/src/projects.mjs" "$HOME/.rudi/bins/rudi-workspace"`.
Check existing links before adding one. The optional `rudi-workforce` command uses the same entry point. Reconnect sessions that cached the old command.

## Workspace branding and Library

Use **0.8.0 or later** on every writer and reopen older editors before saving branding or documents. Each project or campaign keeps its own settings. An older writer can discard these fields.

Open **More → Workspace settings**. Choose the name, header and accent colors. The editor picks a contrasting header text color. Upload a PNG, JPEG or WebP up to 4 MiB. The editor fits it into 480 × 180 pixels and stores a PNG up to 256 KiB. Remove the logo to display the name, or restore the original branding.

Use **Library** to create folders, search, upload, move, rename, download or remove documents. Link larger files using an HTTPS URL. A link leaves access with the provider. Uploads support PDF, TXT, MD, CSV, PNG, JPEG, DOCX, XLSX and PPTX, up to 1 MiB each and 2 MiB total per plan. The shared editor also limits the entire save request to 4,100,000 bytes. Files are embedded in the plan and its editable copies. Treat downloads as untrusted. Keep private copies in the owning workspace.

The default viewer excludes these fields. For a reviewed workspace, add a `workspace` object to the private export profile. An empty object opens Overview with the reviewed schedule, lead teams and downloadable brief and activity list. Set `branding` to `true` only to approve the current identity, or supply a reviewed object with `name`, `header`, `foreground`, `accent` and an optional PNG data URL in `logo`. Supply `team` as a list of approved human `name` and `role` pairs. A mismatch stops the export. Supply `documents` as a list of approved `title` and HTTPS `url` pairs. No uploaded file is included. Review the entire HTML before sharing. A viewer file carries no authentication of its own.

## Shared editor controls

Editor and reviewed exports use the same template, CSS, tabs, Overview, Team, schedule and Library components. Editors include the local forms, storage and save logic. A reviewed export receives only the approved projection and has no writer. Regenerate older HTML files to adopt the shared layout.

In a private export profile, `workspace.tabs` can narrow the read-only audience. If supplied, every omitted tab is hidden. For example, `{"overview":"view","team":"view","gantt":"view","tasks":"view","library":"view"}` enables the five reviewed areas. Use `"hidden"` to omit an area explicitly. Gantt and Tasks share the same approved schedule fields. Hide both to omit the schedule. Deliverables and Analytics remain private. The profile rejects write access and unknown areas. Everyone with a copy receives the same snapshot.

Approve additional Overview text with `workspace.strategy`, `workspace.target`, `workspace.sections` (title and body pairs) and `workspace.reviews` (meeting dates mapped to labels). Confirm the entire export, including names in free text. Library links retain their provider protections. Hidden tabs in the local editor are a layout preference only.

The seven project tab names follow the v1 authorization contract. A hosted frontend can pass a server decision and its contract validator to `decisionNavigation` in `src/visibility.mjs` for navigation. It returns no tabs on a denial or missing read mask. Use the server to project fields, recheck each action, and enforce changes in membership. This static export has no individual sign-in, invitation or write service.

### Plan work and require real files

For an authorized workflow, set each step's `days` to 1–90 calendar days and
`format` to `text` (default), `xlsx`, `png`, `jpg`, `pdf`, `csv` or `md`.
Use a separate work step for each required file. Decisions use text. The
private Gantt groups requests by run. Expand a row to see planned dates,
responsibilities, dependencies and status. The plan begins on the UTC intake
date. Independent branches can overlap. A successor starts the day after the
latest planned prerequisite finish. Actual execution follows readiness.

Claim the step normally. A required file step needs a summary in `result`
and `file` with a plain `filename` and standard `base64` on the same
`runs_update` submission. Up to 1 MiB per file. Verify the format, source
and actual content before submission. Do not invent bytes or put a path in
the payload. Block a step if the host lacks its required tool. The browser
also accepts a local attachment on a claimed step. Read metadata with
`operations_work` and use `runs_read` with `fileStep` for a specific download.
Only request bytes on a host that can handle the response. Private file
previews and downloads check current access.

For Claude Code, an operator can opt in for one session by setting
`RUDI_OPERATION_OUTPUTS` to a canonical, private directory and registering
`node /absolute/path/to/src/claude-attachment.mjs` as a PreToolUse command
matched only to `mcp__rudi-workspace-owner__runs_update`. Use fresh, owned
0700 directories for the exchange and each run. The host writes only its
authorized output under `<runId>/<stepKey>.<format>`. Use that basename for
`filename` and the literal `@attach` for `base64`. The hook resolves the
bytes before submission. It does not grant tool permission or read arbitrary
paths. Verify the saved result before disposing of temporary files.

Only on explicit instruction, promote a completed request with `runs_update`,
`action` set to `promote` and a new `projectName`. Supply the run ID, current
run version, Operation ID, revision and a unique request ID. In the full
Workspace owner view, choose **View run → Promote to Project**. The dedicated
Customer Operations browser does not offer promotion and rejects promotion
requests. Promotion creates one private Project with its own schedule,
evidence linked to the completed tasks and a follow-up task. Keep membership
separate. Future edits stay independent.
Local promotion uses the writable flat or categorized workspace and the
portable Library's 2 MiB total file limit.
