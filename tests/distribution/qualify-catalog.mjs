import assert from "node:assert/strict";
import {access, copyFile, mkdir, mkdtemp, readFile, rm} from "node:fs/promises";
import {join, resolve} from "node:path";
import {parseArgs} from "node:util";
import {installPayload, trackedCatalog} from "./qualification-payload.mjs";
import {probeMcp, runCommand} from "./qualification-process.mjs";

const adapters = {
  "dwellow-mcp": "https://dwellow-mcp.learnrudi.com/mcp",
  "otter-mcp": "https://mcp.otter.ai/mcp",
  "supabase-mcp": "https://mcp.supabase.com/mcp?project_ref=fixture123&read_only=true&features=database%2Cdocs",
};
const jsonFile = async file => JSON.parse(await readFile(file, "utf8"));

async function exists(file) {
  try { await access(file); return true; }
  catch (error) { if (error.code === "ENOENT") return false; throw error; }
}

async function prepNode(context, entry) {
  const {cwd} = context;
  if (await exists(join(cwd, "package-lock.json"))) {
    const lock = await jsonFile(join(cwd, "package-lock.json"));
    for (const item of Object.values(lock.packages)) {
      if (!item.resolved) continue;
      const sheetJs = "https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz";
      const url = new URL(item.resolved);
      assert.ok((url.origin === "https://registry.npmjs.org" || item.resolved === sheetJs)
        && !url.username && !url.password, "Unapproved Node dependency: " + item.resolved);
      assert.match(item.integrity ?? "", /^sha(1|256|384|512)-[A-Za-z0-9+/=]+$/);
    }
    await runCommand(context, "npm", ["ci", "--ignore-scripts", "--no-audit", "--no-fund"],
      {network: true});
  }
  if (entry.startsWith("dist/") && !await exists(join(cwd, entry))) {
    await runCommand(context, "npm", ["run", "build"]);
    return "package build generated " + entry;
  }
  return "entrypoint delivered";
}

async function prepPython(context, command, entry) {
  const {cwd, home} = context;
  for (const directory of [cwd, resolve(cwd, entry, "../..")]) {
    const requirements = join(directory, "requirements.txt");
    if (!await exists(requirements)) continue;
    const lines = (await readFile(requirements, "utf8")).split(/\r?\n/)
      .map(line => line.split("#", 1)[0].trim()).filter(Boolean);
    assert.ok(lines.every(line => /^[a-zA-Z0-9][a-zA-Z0-9_.[\],<>=!~ *;'"-]*$/.test(line)),
      "Requirements must identify public packages without URLs or directives");
    const venv = join(home, "venv");
    await runCommand(context, "python3", ["-m", "venv", "--without-pip", venv]);
    const python = join(venv, "bin", "python");
    await runCommand(context, python, ["-m", "ensurepip"]);
    await runCommand(context, python, ["-m", "pip", "install", "--only-binary=:all:",
      "--no-input", "-r", requirements], {network: true});
    return python;
  }
  return command === "python" ? "python3" : command;
}

async function assertSandbox(context) {
  const code = "const net = require('node:net'); const fs = require('node:fs');"
    + " try { fs.readFileSync(process.argv[1]); process.exit(2); }"
    + " catch (error) { if (!['EPERM','EACCES'].includes(error.code)) throw error; }"
    + " net.connect(9,'127.0.0.1').on('connect',()=>process.exit(3))"
    + " .on('error',error=>{ if (!['EPERM','EACCES'].includes(error.code)) throw error; });";
  await runCommand({...context, runtime: "node"}, "node", ["-e", code, new URL(import.meta.url).pathname]);
}

function fixtureEnvironment(slug, manifest) {
  const environment = Object.fromEntries((manifest.requires?.secrets ?? [])
    .filter(secret => secret.required && /^[A-Z_][A-Z0-9_]*$/.test(secret.key))
    .map(secret => [secret.key, "qualification-fixture"]));
  if (slug === "opencounter") {
    environment.OPENCOUNTER_SESSION_ENCRYPTION_KEY = Buffer.alloc(32, 17).toString("base64");
  }
  return environment;
}

async function inspectAdapter(context, slug, args) {
  const hook = join(context.home, "bridge-fixture.cjs");
  await copyFile(new URL("./qualification-adapter.cjs", import.meta.url), hook);
  const fixtureEnv = {...context.fixtureEnv, QUALIFICATION_BRIDGE_URL: adapters[slug]};
  if (slug === "supabase-mcp") Object.assign(fixtureEnv, {
    SUPABASE_MCP_PROJECT_REF: "fixture123",
    SUPABASE_MCP_READ_ONLY: "true",
    SUPABASE_MCP_FEATURES: "database,docs",
  });
  const observed = await probeMcp({...context, fixtureEnv}, "node", ["--require", hook, ...args]);
  assert.equal(observed.server.name, "qualification-bridge");
  assert.deepEqual(observed.tools, ["qualification_adapter"]);
  return "validated bridge argv, inherited stdio, initialize and tools/list against a local bridge fixture";
}

async function inspectProjectsEditor(context) {
  const code = [
    'import assert from "node:assert/strict";',
    'import {build} from "./src/package.mjs";',
    'import {createPlan, encodePlan} from "./src/plan.mjs";',
    'const snapshot = encodePlan(createPlan("Qualification fixture", "2027-04"), "fixture");',
    'const page = build({mode: "editor", snapshot});',
    'assert.ok(page.includes(\'id="saveCopy"\'));',
    'assert.ok(page.includes(\'id="baseline">\' + snapshot + "</script>"));',
    'assert.match(page, /data:image\\/svg\\+xml;base64,[A-Za-z0-9+/]{50}/);',
    'assert.match(page, /<style>\\s*\\S/);',
  ].join("\n");
  await runCommand(context, "node", ["--input-type=module", "--eval", code]);
  return "built editor with CSS and embedded SVG, then verified the embedded snapshot";
}

async function inspectStack(settings, slug) {
  const result = {stack: slug, status: "failed"};
  let phase = "payload";
  try {
    const root = await mkdtemp(join(settings.scratch, slug + "-"));
    const home = join(root, "home");
    const cwd = join(home, ".rudi", "stacks", slug);
    const guard = join(root, "catalog", "stacks", slug);
    await mkdir(cwd, {recursive: true});
    await mkdir(guard, {recursive: true});
    result.payload = await installPayload({...settings, cwd, slug});
    const manifest = await jsonFile(join(cwd, "manifest.json"));
    assert.equal(manifest.id, "stack:" + slug);
    assert.equal(manifest.install.path, "catalog/stacks/" + slug);
    const {runtime, mcp} = manifest;
    assert.ok(["node", "python"].includes(runtime), "Unsupported runtime: " + runtime);
    assert.equal(mcp.transport, "stdio");
    assert.equal(mcp.cwd ?? ".", ".");
    assert.ok(["node", "npx", "python", "python3"].includes(mcp.command));
    const entry = mcp.args.find(arg => /^(src|dist|python)\/[\w./-]+$/.test(arg));
    assert.ok(entry && !entry.split("/").includes(".."), "Missing relative MCP entrypoint");
    const context = {root, home, cwd, guard, runtime, fixtureEnv: fixtureEnvironment(slug, manifest)};
    phase = "isolation";
    await assertSandbox(context);
    phase = "prepare";
    let command = mcp.command;
    if (runtime === "node") result.entrypoint = await prepNode(context, entry);
    else command = await prepPython(context, command, entry);
    assert.ok(await exists(join(cwd, entry)), "Missing MCP entrypoint: " + entry);
    result.entrypoint ??= "entrypoint delivered";
    phase = "startup";
    if (Object.hasOwn(adapters, slug)) {
      result.fixture = await inspectAdapter(context, slug, mcp.args);
      return {...result, status: "adapter-contract", exception: "Hosted provider OAuth and advertised tools require a live connection"};
    }
    Object.assign(result, await probeMcp(context, command, mcp.args, slug === "opencounter"
      ? async request => {
        const catalog = await request("tools/call", {name: "opencounter_get_zoning_use_catalog", arguments: {}});
        assert.ok(!catalog.isError);
        assert.match(JSON.stringify(catalog), /cincinnati-opencounter-zoning-use-catalog-v1/);
      } : undefined));
    phase = "tools";
    const declared = [...(manifest.provides?.tools ?? [])].sort();
    result.missing = declared.filter(tool => !result.tools.includes(tool));
    result.extra = result.tools.filter(tool => !declared.includes(tool));
    assert.equal(new Set(result.tools).size, result.tools.length, "Duplicate tools returned");
    assert.ok(!result.missing.length && !result.extra.length,
      "Tool contract mismatch. Missing [" + result.missing.join(", ") + "], extra [" + result.extra.join(", ") + "]");
    if (slug === "rudi-projects") {
      phase = "editor";
      result.editor = await inspectProjectsEditor(context);
    }
    return {...result, status: "passed"};
  } catch (error) {
    return {...result, phase, error: error.message.replaceAll(settings.scratch, "<scratch>")};
  }
}

async function main() {
  assert.equal(process.platform, "darwin", "This installed-layout runner requires the macOS verification sandbox");
  const {values} = parseArgs({options: {
    stack: {type: "string", multiple: true, default: []},
    include: {type: "string", multiple: true, default: []},
    index: {type: "string"},
    "legacy-opencounter": {type: "boolean", default: false},
  }});
  const root = process.cwd();
  const {stacks, paths} = trackedCatalog(root, values.include);
  const legacy = values["legacy-opencounter"];
  assert.ok(!legacy || (!values.index && !values.stack.length), "Legacy OpenCounter is a standalone proof");
  const selected = legacy ? ["opencounter"] : values.stack.length ? [...new Set(values.stack)] : stacks;
  assert.ok(selected.length && selected.every(slug => stacks.includes(slug)), "Unknown or empty stack selection");
  const index = values.index ? await jsonFile(values.index) : undefined;
  // macOS Unix socket paths have a short fixed byte limit.
  const scratch = await mkdtemp("/private/tmp/rq-");
  const settings = {root, scratch, paths, index, legacy};
  try {
    const results = [];
    let next = 0;
    await Promise.all(Array.from({length: Math.min(8, selected.length)}, async () => {
      while (next < selected.length) {
        const position = next++;
        const result = await inspectStack(settings, selected[position]);
        results[position] = result;
        console.error(result.stack + " " + result.status + (result.phase ? " (" + result.phase + ")" : ""));
      }
    }));
    console.log(JSON.stringify({node: process.version,
      payloadSource: legacy ? "legacy src plus metadata" : index ? "verified index inventory" : "tracked candidate paths",
      results}, null, 2));
    if (results.some(result => result.status === "failed")) process.exitCode = 1;
  } finally {
    await rm(scratch, {recursive: true, force: true});
  }
}

await main();
