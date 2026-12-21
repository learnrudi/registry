# RUDI Projects

This stack packages [RUDI Projects 0.5.0](https://github.com/learnrudi/rudi-projects/tree/d349157bfac5c191537261d4bf79faa7dbb2cfd7). It includes the local plan model, editor, CLI and stdio MCP server. No provider credentials or third-party Node modules are required.

Gantt and Tasks use seven repeating phase colors in order of first appearance. Choose **+ Add task** on a phase heading, or choose **Add work item** and select an existing phase or **+ New phase**. A phase starts with its first saved work item. New tasks suggest dates in the selected phase until you enter dates yourself. Existing plans need no conversion.

Choose **More → Customize tabs** to arrange the optional views or add a named list with checkboxes and notes. Each plan retains Overview, Team, Gantt and Tasks. Existing plans keep their default tabs until customized. Upgrade all writers to 0.4.0 or later before using this feature. Visibility changes preserve the underlying data.

From the catalog checkout run `npm run verify` for offline contract, model, workspace and transport tests. The standalone distribution and macOS launcher live upstream. For the editor use `node src/projects.mjs serve <id> --direct --dir <folder>` after checking the ID.

[Shared editing and host setup](src/SHARING.md) explains access boundaries. Without workspace configuration, the default MCP command exposes tool definitions only. The optional profile is local to each host. Keep separate owners isolated. Verify the exact ID, revision and plan type before editing.

The catalog splits the editor source into tab controls, the schedule, record views and the shared session. The packager concatenates them in upstream order within the same module scope.

The catalog keeps all runtime files under `src/` so the standard remote installer includes them. Launch via the manifest. Update any custom CLI link pointing to `scripts/projects.mjs` to run `node src/projects.mjs` from the installed stack. Reconnect sessions that cached the old command.
