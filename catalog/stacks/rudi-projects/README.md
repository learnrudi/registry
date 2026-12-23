# RUDI Workforce

Projects remains a feature in RUDI Workforce. Existing `stack:rudi-projects`, `$rudi-projects` and `projects_*` integrations keep their identifiers.

This stack updates the branding of [RUDI Projects 0.9.3](https://github.com/learnrudi/rudi-projects/tree/0efe4eb572c8b728e631a2c7cdff781aba2d943d). It includes the local plan model, editor, CLI and stdio MCP server. No provider credentials or third-party Node modules are required.

Choose **Add section** and then **+ Add task**. Open a task and choose **Add subtask**, or use the action below an expanded group. Completing all children checks the parent. Reopening a subtask restores the prior open status. Decisions stay manual.

In **Gantt** and **Tasks**, each section starts open and subtasks start collapsed. A parent’s count shows how many subtasks are done. Use its chevron to open one task. Choose a section in **All sections** to focus on it. **Expand all** and **Collapse all** affect only the visible sections and their subtasks. Both tabs share these choices until reload. These controls do not change saved work.

Open a work item in **Gantt** or **Tasks** to see its details on the right. On phones the panel uses the full width. Close it with **Escape** or the close button to return to your row. Editors keep their task controls and Notes. Reviewed exports show the approved schedule and dependency links without editing controls.

Choose **Add link** in Overview to save private resource links. Edit or remove them in place and use the arrows to reorder them. The CLI command `link` and the `projects_link` MCP tool use the same saved order and revision rules. Reviewed schedule exports omit these references. Use 0.7.0 or later for every writer before adding links. Reopen older editors to avoid losing data.

Navigation and the status footer stay in place as the active view scrolls. Analytics shows saved assignments in progress, blockers and open milestones. The app does not run agents or track their processes.

Choose **More → Customize tabs** to arrange the optional views or add a named list with checkboxes and notes. Each plan retains Overview, Team, Gantt and Tasks. Existing plans keep their default tabs until customized. Upgrade all writers to 0.4.0 or later before using this feature. Visibility changes preserve the underlying data.

From the catalog checkout run `npm run verify` for offline contract, model, workspace and transport tests. The standalone distribution and macOS launcher live upstream. For the editor use `node src/projects.mjs serve <id> --direct --dir <folder>` after checking the ID.

[Shared editing and host setup](src/SHARING.md) explains access boundaries. Without workspace configuration, the default MCP command exposes tool definitions only. The optional profile is local to each host. Keep separate owners isolated. Verify the exact ID, revision and plan type before editing.

The catalog splits the editor source into tab controls, links, workspace settings, the schedule, record views and the shared session. The packager concatenates them in upstream order within the same module scope.

The catalog keeps all runtime files under `src/` so the standard remote installer includes them. Launch via the manifest. Update any custom CLI link pointing to `scripts/projects.mjs` to run `node src/projects.mjs` from the installed stack. Reconnect sessions that cached the old command.

## Workspace branding and Library

Use **0.8.0 or later** on every writer and reopen older editors before saving branding or documents. Each project or campaign keeps its own settings. An older writer can discard these fields.

Open **More → Workspace settings**. Choose the name, header and accent colors. The editor picks a contrasting header text color. Upload a PNG, JPEG or WebP up to 4 MiB. The editor fits it into 480 × 180 pixels and stores a PNG up to 256 KiB. Remove the logo to display the name, or restore the original branding.

Use **Library** to create folders, search, upload, move, rename, download or remove documents. Link larger files using an HTTPS URL. A link leaves access with the provider. Uploads support PDF, TXT, MD, CSV, PNG, JPEG, DOCX, XLSX and PPTX, up to 1 MiB each and 2 MiB total per plan. The shared editor also limits the entire save request to 4,100,000 bytes. Files are embedded in the plan and its editable copies. Treat downloads as untrusted. Keep private copies in the owning workspace.

The default viewer excludes these fields. For a reviewed workspace, add a `workspace` object to the private export profile. An empty object opens Overview with the reviewed schedule, lead teams and downloadable brief and activity list. Set `branding` to `true` only to approve the current identity, or supply a reviewed object with `name`, `header`, `foreground`, `accent` and an optional PNG data URL in `logo`. Supply `team` as a list of approved human `name` and `role` pairs. A mismatch stops the export. Supply `documents` as a list of approved `title` and HTTPS `url` pairs. No uploaded file is included. Review the entire HTML before sharing. A viewer file carries no authentication of its own.

## Shared interface in Projects 0.9.0

Editor and reviewed exports use the same template, CSS, tabs, Overview, Team, schedule and Library components. Editors include the local forms, storage and save logic. A reviewed export receives only the approved projection and has no writer. Regenerate older HTML files to adopt the shared layout.

In a private export profile, `workspace.tabs` can narrow the read-only audience. If supplied, every omitted tab is hidden. For example, `{"overview":"view","team":"view","gantt":"view","tasks":"view","library":"view"}` enables the five reviewed areas. Use `"hidden"` to omit an area explicitly. Gantt and Tasks share the same approved schedule fields. Hide both to omit the schedule. Deliverables and Analytics remain private. The profile rejects write access and unknown areas. Everyone with a copy receives the same snapshot.

Approve additional Overview text with `workspace.strategy`, `workspace.target`, `workspace.sections` (title and body pairs) and `workspace.reviews` (meeting dates mapped to labels). Confirm the entire export, including names in free text. Library links retain their provider protections. Hidden tabs in the local editor are a layout preference only.

The seven project tab names follow the v1 authorization contract. A hosted frontend can pass a server decision and its contract validator to `decisionNavigation` in `src/visibility.mjs` for navigation. It returns no tabs on a denial or missing read mask. Use the server to project fields, recheck each action, and enforce changes in membership. This static export has no individual sign-in, invitation or write service.
