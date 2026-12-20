import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {lstat, mkdir, mkdtemp, readFile, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import test from "node:test";
import {installPayload} from "./qualification-payload.mjs";

test("inventory staging rejects extra record fields before copying package bytes", async t => {
  const root = await mkdtemp(join(tmpdir(), "qualification-payload-"));
  t.after(() => rm(root, {recursive: true, force: true}));
  const slug = "sample";
  const source = join(root, "catalog/stacks", slug);
  const cwd = join(root, "installed");
  const manifest = JSON.stringify({id: "stack:sample"});
  await mkdir(source, {recursive: true});
  await writeFile(join(source, "manifest.json"), manifest);
  const record = {path: "manifest.json", size: Buffer.byteLength(manifest),
    sha256: createHash("sha256").update(manifest).digest("hex")};
  const index = {packages: {"stack:sample": {inventory: {version: 1, files: [
    {...record, unexpected: true},
  ]}}}};
  await assert.rejects(installPayload({root, cwd, slug, index}), /Unexpected inventory fields/);
  await assert.rejects(readFile(join(cwd, "manifest.json")), {code: "ENOENT"});
});

async function sampleInventory(t, executablePaths) {
  const root = await mkdtemp(join(tmpdir(), "qualification-mode-"));
  t.after(() => rm(root, {recursive: true, force: true}));
  const slug = "sample";
  const source = join(root, "catalog/stacks", slug);
  await mkdir(source, {recursive: true});
  const files = [];
  for (const [path, content] of [["launch.sh", "#!/bin/sh\nexit 0\n"], ["manifest.json", "{}"]]) {
    // Deliberately invert the expected permissions in the checkout.
    await writeFile(join(source, path), content, {mode: path === "launch.sh" ? 0o644 : 0o755});
    files.push({path, size: Buffer.byteLength(content), sha256: createHash("sha256").update(content).digest("hex")});
  }
  const pkg = {id: "stack:sample", kind: "stack", inventory: {version: 1, files}, executablePaths};
  return {root, cwd: join(root, "installed"), slug, index: {packages: {"stack:sample": pkg}}};
}

test("indexed qualification rejects an unknown executable before staging", async t => {
  const options = await sampleInventory(t, ["missing.sh"]);
  await assert.rejects(installPayload(options), /executablePaths/);
  await assert.rejects(readFile(join(options.cwd, "manifest.json")), {code: "ENOENT"});
});

test("indexed staging follows executable paths independently of checkout modes",
  {skip: process.platform === "win32"}, async t => {
    const options = await sampleInventory(t, ["launch.sh"]);
    await installPayload(options);
    assert.ok((await lstat(join(options.cwd, "launch.sh"))).mode & 0o100);
    assert.equal((await lstat(join(options.cwd, "manifest.json"))).mode & 0o111, 0);
  });

test("indexed qualification rejects invalid declarations and non-script bytes", async t => {
  for (const paths of [null, [], ["launch.sh", "launch.sh"], ["manifest.json", "launch.sh"]]) {
    await assert.rejects(installPayload(await sampleInventory(t, paths)), /executablePaths/);
  }
  await assert.rejects(installPayload(await sampleInventory(t, ["manifest.json"])), /shebang/);
});
