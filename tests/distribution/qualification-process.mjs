import assert from "node:assert/strict";
import {execFile, spawn} from "node:child_process";
import {mkdir, realpath} from "node:fs/promises";
import {join} from "node:path";
import {createInterface} from "node:readline";
import {promisify} from "node:util";
import {buildVerificationSandbox} from "../../src/verification-sandbox.ts";

const execute = promisify(execFile);
const deadlineMs = 20_000;

export async function sandboxCommand(context, command, args, network = false) {
  const {root, home, cwd, runtime, guard} = context;
  const temporary = join(home, "tmp");
  await mkdir(temporary, {recursive: true});
  const sandbox = await buildVerificationSandbox({
    root, home, cwd: guard, executable: command, args, network, runtime,
  });
  // tsx CLI requires a Unix socket. Permit sockets inside this run's temp
  // directory while keeping Internet and loopback IP traffic blocked.
  if (runtime === "python") {
    // Python mimetypes probes this system file even during ensurepip.
    sandbox.args[1] += '\n(allow file-read* (literal "/private/etc/apache2/mime.types"))';
  }
  if (!network) {
    sandbox.args[1] += "\n(allow network* (local unix-socket (subpath "
      + JSON.stringify(await realpath(temporary)) + ")))";
  }
  return {
    file: sandbox.executable,
    args: sandbox.args,
    options: {
      cwd,
      env: {
        PATH: sandbox.path, HOME: home, USERPROFILE: home, TMPDIR: temporary,
        RUDI_HOME: join(home, ".rudi"), XDG_CACHE_HOME: join(home, ".cache"),
        npm_config_cache: join(home, ".npm"), npm_config_userconfig: "/dev/null",
        npm_config_globalconfig: join(home, "npm-global.conf"), npm_config_offline: network ? "false" : "true",
        npm_config_registry: "https://registry.npmjs.org/",
        PIP_CONFIG_FILE: "/dev/null", PIP_DISABLE_PIP_VERSION_CHECK: "1",
        PIP_INDEX_URL: "https://pypi.org/simple", PYTHONNOUSERSITE: "1",
        PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: "1", TSX_DISABLE_CACHE: "1",
        ...context.fixtureEnv,
      },
    },
  };
}

export async function runCommand(context, command, args, {network = false} = {}) {
  const spec = await sandboxCommand(context, command, args, network);
  try {
    return await execute(spec.file, spec.args, {
      ...spec.options, timeout: 240_000, maxBuffer: 2 * 1024 * 1024,
    });
  } catch (error) {
    const output = [error.stderr, error.stdout].filter(Boolean).join("\n").trim();
    throw new Error(command + " " + args.join(" ") + " (" + (error.signal ?? error.code)
      + "): " + (output ? output.slice(-2400) : error.message));
  }
}

async function inspectMcp(session, smokeTool) {
  const initialized = await session.request("initialize", {
    protocolVersion: "2024-11-05", capabilities: {},
    clientInfo: {name: "registry-catalog-qualification", version: "1"},
  });
  assert.ok(initialized.serverInfo?.name);
  assert.ok(initialized.capabilities?.tools);
  session.send({method: "notifications/initialized"});
  const names = [];
  const cursors = new Set();
  let cursor;
  do {
    const result = await session.request("tools/list", cursor ? {cursor} : {});
    assert.ok(Array.isArray(result.tools));
    for (const tool of result.tools) {
      assert.equal(typeof tool.name, "string");
      assert.equal(tool.inputSchema?.type, "object", tool.name);
      names.push(tool.name);
    }
    cursor = result.nextCursor;
    if (cursor) {
      assert.ok(!cursors.has(cursor) && cursors.size < 20, "Invalid tools/list pagination");
      cursors.add(cursor);
    }
  } while (cursor);
  if (smokeTool) await smokeTool(session.request);
  return {server: initialized.serverInfo, tools: names.sort()};
}

export async function probeMcp(context, command, args, smokeTool) {
  const spec = await sandboxCommand(context, command, args);
  const child = spawn(spec.file, spec.args, {...spec.options, detached: true});
  const lines = createInterface({input: child.stdout});
  const pending = new Map();
  let stderr = "";
  let sequence = 0;
  let failure;
  function rejectPending(error) {
    failure = error;
    for (const promise of pending.values()) promise.reject(error);
    pending.clear();
  }
  child.on("error", rejectPending);
  child.stdin.on("error", rejectPending);
  child.on("close", (code, signal) => {
    rejectPending(new Error("entrypoint exited (" + (signal ?? code) + ")"));
  });
  child.stderr.on("data", chunk => { stderr = (stderr + chunk).slice(-2400); });
  lines.on("line", line => {
    try {
      const response = JSON.parse(line);
      assert.equal(response.jsonrpc, "2.0");
      const promise = pending.get(response.id);
      if (!promise) return;
      pending.delete(response.id);
      if (response.error) promise.reject(new Error(JSON.stringify(response.error)));
      else promise.resolve(response.result);
    } catch (error) {
      rejectPending(error);
    }
  });
  function send(message) {
    child.stdin.write(JSON.stringify({jsonrpc: "2.0", ...message}) + "\n");
  }
  function request(method, params) {
    if (failure) throw failure;
    return new Promise((resolve, reject) => {
      pending.set(++sequence, {resolve, reject});
      send({id: sequence, method, params});
    });
  }
  const timer = setTimeout(() => rejectPending(new Error("MCP handshake timed out")), deadlineMs);
  try {
    return await inspectMcp({request, send}, smokeTool);
  } catch (error) {
    throw new Error(error.message + (stderr.trim() ? "\n" + stderr.trim() : ""));
  } finally {
    clearTimeout(timer);
    lines.close();
    child.stdin.destroy();
    if (child.pid) {
      try { process.kill(-child.pid, "SIGKILL"); }
      catch (error) { if (error.code !== "ESRCH") throw error; }
    }
  }
}
