# RUDI Projects

This stack packages [RUDI Projects 0.4.0](https://github.com/learnrudi/rudi-projects/tree/2fedf28df8c2409ce52cbe2b2d4d99bbd834417b). It includes the local plan model, editor, CLI and stdio MCP server. No provider credentials or third-party Node modules are required.

Choose **More → Customize tabs** to arrange the optional views or add a named list with checkboxes and notes. Each plan retains Overview, Team, Gantt and Tasks. Existing plans keep their default tabs until customized. Upgrade all writers to 0.4.0 before using this feature. Visibility changes preserve the underlying data.

From the catalog checkout run `npm run verify` for offline contract, model, workspace and transport tests. The standalone distribution and macOS launcher live upstream. For the editor use `node src/projects.mjs serve <id> --direct --dir <folder>` after checking the ID.

[Shared editing and host setup](src/SHARING.md) explains access boundaries. Without workspace configuration, the default MCP command exposes tool definitions only. The optional profile is local to each host. Keep separate owners isolated. Verify the exact ID, revision and plan type before editing.

The catalog splits the editor source into tab controls, the schedule, record views and the shared session. The packager concatenates them in upstream order within the same module scope.

The catalog keeps all runtime files under `src/` so the standard remote installer includes them. Launch via the manifest. Update any custom CLI link pointing to `scripts/projects.mjs` to run `node src/projects.mjs` from the installed stack. Reconnect sessions that cached the old command.
