import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { createCheckpoint, restore } from "../src/checkpoint.js";

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(tmpdir(), "steward-history-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const source = path.join(root, "source");
  await fs.mkdir(source);
  const git = (...args) => execFileSync("git", args, {
    cwd: source, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
  }).trim();
  git("init", "-b", "main");
  await fs.writeFile(path.join(source, "one"), "accepted");
  git("add", "one");
  git("-c", "user.name=Fixture", "-c", "user.email=test@example.invalid", "commit", "-m", "one");
  git("checkout", "--detach");
  return { input: { repo_id: "fixture", path: source, head: git("rev-parse", "HEAD") },
    output: path.join(root, "output"), git };
}

test("checkpoint verifies detached history, excludes local files and never overwrites", async (t) => {
  const { input, output, git } = await fixture(t);
  git("remote", "add", "origin", "https://example.invalid/repo");
  await fs.writeFile(path.join(input.path, "one"), "modified");
  await fs.writeFile(path.join(input.path, "local"), "local-only");
  const before = git("status", "--porcelain");
  const saved = await createCheckpoint(input, output);
  const again = await createCheckpoint(input, output);
  assert.notEqual(saved.bundle, again.bundle);
  assert.equal(saved.restored_head, input.head);
  assert.equal(git("bundle", "list-heads", saved.bundle), input.head + " HEAD");
  assert.equal(createHash("sha256").update(await fs.readFile(saved.bundle)).digest("hex"), saved.sha256);
  assert.deepEqual(JSON.parse(await fs.readFile(saved.manifest, "utf8")), saved);
  assert.equal((await fs.stat(saved.bundle)).mode & 0o077, 0);
  assert.equal((await fs.stat(saved.manifest)).mode & 0o077, 0);
  assert.equal(git("status", "--porcelain"), before);
  assert.equal(git("rev-parse", "HEAD"), input.head);
});

test("checkpoint rejects stale identity, source destinations and unsafe URLs", async (t) => {
  const { input, output, git } = await fixture(t);
  await assert.rejects(createCheckpoint({ ...input, head: "0".repeat(40) }, output), /HEAD changed/);
  await assert.rejects(createCheckpoint({ ...input, repo_id: "../invalid" }, output), /identity/);
  await assert.rejects(createCheckpoint(input, path.join(input.path, "new")), /outside/);
  git("remote", "add", "origin", "https://fixture@example.invalid/repo");
  await assert.rejects(createCheckpoint(input, output), /unsafe remote/);
  await assert.rejects(fs.stat(output), { code: "ENOENT" });
});

test("independent restore rejects corrupt bytes and wrong advertised heads", async t => {
  const { input, output } = await fixture(t);
  const { bundle } = await createCheckpoint(input, output);
  await assert.rejects(restore(output, bundle, "0".repeat(40)), /Unexpected bundle ref/);
  await fs.writeFile(bundle, "broken");
  await assert.rejects(restore(output, bundle, input.head));
});
