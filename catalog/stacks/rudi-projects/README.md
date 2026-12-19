# RUDI Projects

This stack packages [RUDI Projects 0.3.0](https://github.com/learnrudi/rudi-projects/tree/ec94f421e0e5dc926f58912dfb379e7d96706960). It includes the local plan model, editor, CLI and stdio MCP server. No provider credentials or third-party Node modules are required.

From the catalog checkout run `npm run verify` for offline contract, model, workspace and transport tests. The standalone distribution and macOS launcher live upstream. For the editor use `node src/projects.mjs serve <id> --direct --dir <folder>` after checking the ID.

[Shared editing and host setup](src/SHARING.md) explains access boundaries. Without workspace configuration, the default MCP command exposes tool definitions only. The optional profile is local to each host. Keep separate owners isolated. Verify the exact ID, revision and plan type before editing.

The catalog splits the editor source into the schedule, record views and shared session. The packager concatenates them in upstream order within the same module scope.

Catalog patch 0.3.1 keeps all runtime files under `src/` so the standard remote installer includes them. Launch via the manifest. Update any custom CLI link pointing to `scripts/projects.mjs` to run `node src/projects.mjs` from the installed stack. Reconnect sessions that cached the old command.
