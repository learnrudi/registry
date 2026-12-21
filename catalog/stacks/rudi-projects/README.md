# RUDI Projects

This stack packages [RUDI Projects 0.7.0](https://github.com/learnrudi/rudi-projects/tree/cb75ef2d90a5fa9ef1400c1027999f79775d273e). It includes the local plan model, editor, CLI and stdio MCP server. No provider credentials or third-party Node modules are required.

Choose **Add section** and then **+ Add task**. Open a task and choose **Add subtask**, or use the action below an expanded group. Fold one parent with its chevron or use **Collapse subtasks** and **Expand subtasks** in Gantt and Tasks. Completing all children checks the parent. Reopening a subtask restores the prior open status. Decisions stay manual.

Choose **Add link** in Overview to save private resource links. Edit or remove them in place and use the arrows to reorder them. The CLI command `link` and the `projects_link` MCP tool use the same saved order and revision rules. Reviewed schedule exports omit these references. Use 0.7.0 or later for every writer before adding links. Reopen older editors to avoid losing data.

Navigation and the status footer stay in place as the active view scrolls. Analytics shows saved assignments in progress, blockers and open milestones. The app does not run agents or track their processes.

Choose **More → Customize tabs** to arrange the optional views or add a named list with checkboxes and notes. Each plan retains Overview, Team, Gantt and Tasks. Existing plans keep their default tabs until customized. Upgrade all writers to 0.4.0 or later before using this feature. Visibility changes preserve the underlying data.

From the catalog checkout run `npm run verify` for offline contract, model, workspace and transport tests. The standalone distribution and macOS launcher live upstream. For the editor use `node src/projects.mjs serve <id> --direct --dir <folder>` after checking the ID.

[Shared editing and host setup](src/SHARING.md) explains access boundaries. Without workspace configuration, the default MCP command exposes tool definitions only. The optional profile is local to each host. Keep separate owners isolated. Verify the exact ID, revision and plan type before editing.

The catalog splits the editor source into tab controls, links, the schedule, record views and the shared session. The packager concatenates them in upstream order within the same module scope.

The catalog keeps all runtime files under `src/` so the standard remote installer includes them. Launch via the manifest. Update any custom CLI link pointing to `scripts/projects.mjs` to run `node src/projects.mjs` from the installed stack. Reconnect sessions that cached the old command.
