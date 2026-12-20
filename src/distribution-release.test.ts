import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { afterEach, beforeEach, expect, it } from "vitest";

const run = promisify(execFile);
const tsx = path.resolve("node_modules/.bin/tsx");
const env = {
  PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR,
  SOURCE_REVISION: "a".repeat(40), SOURCE_DATE_EPOCH: "0",
};
let root: string;
const stack = "catalog/stacks/demo";

function verify() {
  return run(tsx, [path.resolve("src/verify-release.ts")], { cwd: root, env });
}

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), "registry-package-"));
  await fs.mkdir(path.join(root, stack), { recursive: true });
  await fs.mkdir(path.join(root, "catalog/skills/demo"), { recursive: true });
  await fs.writeFile(path.join(root, stack, "manifest.json"), JSON.stringify({
    id: "stack:demo", kind: "stack", name: "Demo", version: "1.0.0", delivery: "remote",
    install: { source: "catalog", path: stack },
    runtime: "node", provides: { tools: ["demo"] }, mcp: { command: "node", transport: "stdio" },
    related: { operatorSkill: "skill:demo", skills: ["skill:demo"] },
    meta: { category: "code", tags: ["capability:demo"] },
  }));
  await fs.writeFile(path.join(root, stack, "asset.png"), Buffer.from([0, 255, 10, 128]));
  await fs.writeFile(path.join(root, "catalog/skills/demo/SKILL.md"), [
    "---", "name: demo", "description: Demo", "category: code", "tags: [capability:demo]",
    "requires:", "  stacks: [stack:demo]", "---", "",
  ].join("\n"));
  await fs.writeFile(path.join(root, "package.json"), JSON.stringify({
    name: "demo", version: "1.0.0", files: ["index.json", "dist", "catalog"],
  }));
  await run("git", ["init", "-q"], { cwd: root, env });
  await run("git", ["add", "--", "catalog"], { cwd: root, env });
  await run(tsx, [path.resolve("src/compile.ts")], { cwd: root, env });
  await fs.copyFile(path.join(root, "dist/index.json"), path.join(root, "index.json"));
}, 15_000);

afterEach(async () => {
  await fs.rm(root, { recursive: true, force: true });
});

it("rejects same-size catalog drift after compiling", async () => {
  await expect(verify()).resolves.toHaveProperty("stdout");
  await fs.writeFile(path.join(root, stack, "asset.png"), Buffer.from([0, 255, 10, 129]));
  await expect(verify()).rejects.toThrow(/source mismatch/i);
}, 15_000);

it("rejects a valid index whose npm payload omits an asset", async () => {
  await fs.writeFile(path.join(root, "package.json"), JSON.stringify({
    name: "demo", version: "1.0.0", files: ["index.json", "dist", "catalog/**/*.json"],
  }));
  await expect(verify()).rejects.toThrow(/missing.*asset.png/i);
}, 15_000);

it("refuses untracked npm payloads even if the inventory is unchanged", async () => {
  await fs.writeFile(path.join(root, stack, "local.json"), "{}");
  await expect(verify()).rejects.toThrow(/unexpected.*local.json/i);
}, 15_000);

it("rejects unsupported inventory even after re-hashing the platform artifact", async () => {
  const file = "index.win32-x64.json";
  const artifact = path.join(root, "dist", file);
  const index = JSON.parse(await fs.readFile(artifact, "utf8"));
  index.packages["stack:demo"].inventory.version = 2;
  const content = JSON.stringify(index, null, 2) + "\n";
  await fs.writeFile(artifact, content);
  const releaseFile = path.join(root, "dist/release.json");
  const release = JSON.parse(await fs.readFile(releaseFile, "utf8"));
  release.provenance.artifacts[file] = createHash("sha256").update(content).digest("hex");
  await fs.writeFile(releaseFile, JSON.stringify(release));
  await expect(verify()).rejects.toThrow(/source mismatch.*index.win32-x64/i);
}, 15_000);

it.runIf(process.platform !== "win32")("rejects archive execute permissions that differ from Git", async () => {
  const script = path.join(stack, "launch");
  await fs.writeFile(path.join(root, script), "#!/bin/sh\nexit 0\n", { mode: 0o755 });
  await run("git", ["add", "--chmod=+x", "--", script], { cwd: root, env });
  await run(tsx, [path.resolve("src/compile.ts")], { cwd: root, env });
  await fs.copyFile(path.join(root, "dist/index.json"), path.join(root, "index.json"));
  await expect(verify()).resolves.toHaveProperty("stdout");
  await fs.chmod(path.join(root, script), 0o644);
  await expect(verify()).rejects.toThrow(/mode mismatch.*launch/i);
  await fs.chmod(path.join(root, script), 0o755);
  await fs.chmod(path.join(root, stack, "asset.png"), 0o755);
  await expect(verify()).rejects.toThrow(/mode mismatch.*asset.png/i);
}, 30_000);

it("fails validation and release verification on a tracked executable without a shebang", async () => {
  const validate = () => run(tsx, [path.resolve("src/validate.ts")], { cwd: root, env });
  await expect(validate()).resolves.toHaveProperty("stdout");
  await run("git", ["update-index", "--chmod=+x", "--", stack + "/asset.png"], { cwd: root, env });
  await expect(validate()).rejects.toThrow(/shebang/i);
  await expect(verify()).rejects.toThrow(/shebang/i);
}, 15_000);

it("excludes untracked install state from npm even with package scripts disabled", async () => {
  const { files } = JSON.parse(await fs.readFile("package.json", "utf8"));
  await fs.writeFile(path.join(root, "package.json"), JSON.stringify({ name: "demo", version: "1.0.0", files }));
  for (const file of ["databases.json", "Config.Local.json", "ACCOUNTS/user.json", "src/id_rsa/data.js",
    "bin/ID_ed25519", "src/accounts/asset.json"]) {
    const target = path.join(root, stack, file);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, "{}");
  }
  const { stdout } = await run("npm", ["pack", "--json", "--ignore-scripts"], { cwd: root, env });
  const [packed]: { files: { path: string }[] }[] = JSON.parse(stdout);
  const paths = packed.files.map(file => file.path);
  expect(paths.filter(file => file.startsWith(stack + "/")).sort()).toEqual(
    ["asset.png", "manifest.json", "src/accounts/asset.json"].map(file => stack + "/" + file)
  );
}, 15_000);
