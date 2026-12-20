const assert = require("node:assert/strict");
const childProcess = require("node:child_process");
const {dirname, join, delimiter} = require("node:path");
const {createInterface} = require("node:readline");

if (require.main === module) {
  const lines = createInterface({input: process.stdin});
  lines.on("line", line => {
    const request = JSON.parse(line);
    const result = request.method === "initialize" ? {
      protocolVersion: request.params.protocolVersion, serverInfo: {name: "qualification-bridge", version: "1"},
      capabilities: {tools: {}},
    } : request.method === "tools/list" ? {
      tools: [{name: "qualification_adapter", inputSchema: {type: "object"}}],
    } : undefined;
    if (result) process.stdout.write(JSON.stringify({jsonrpc: "2.0", id: request.id, result}) + "\n");
  });
} else {
  const spawn = childProcess.spawn;
  childProcess.spawn = (command, args, options) => {
    const nodeDirectory = dirname(process.execPath);
    assert.equal(command, process.execPath);
    assert.deepEqual(args, [
      join(nodeDirectory, "..", "lib", "node_modules", "npm", "bin", "npx-cli.js"),
      "-y", "mcp-remote@0.1.38", process.env.QUALIFICATION_BRIDGE_URL,
    ]);
    assert.equal(options.stdio, "inherit");
    assert.equal(options.env.PATH.split(delimiter)[0], nodeDirectory);
    return spawn(command, [__filename], options);
  };
}
