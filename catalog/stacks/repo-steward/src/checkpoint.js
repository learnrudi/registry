import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const execute = promisify(execFile);

// Never inherit an alternate object store or allow a partial clone to fetch.
async function git(cwd, ...args) {
  const env = {
    PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_ALLOW_PROTOCOL: "", GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0",
    GIT_OPTIONAL_LOCKS: "0", GIT_NO_REPLACE_OBJECTS: "1",
  };
  try {
    const result = await execute("git", ["-c", "core.hooksPath=/dev/null",
      "-c", "maintenance.auto=false", ...args], { cwd, env, timeout: 300_000 });
    return result.stdout.trim();
  } catch {
    // stderr and arguments may contain private repository information.
    throw new Error("Checkpoint Git verification failed.");
  }
}

export async function digest(file) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
}

async function verifyDestination(root, source) {
  let parent = path.resolve(root);
  while (true) {
    try {
      const resolved = await fs.realpath(parent);
      if (resolved === source || resolved.startsWith(source + path.sep)) {
        throw new Error("Checkpoint destination must be outside the source.");
      }
      return;
    } catch (error) {
      if (error.code !== "ENOENT" || parent === path.dirname(parent)) throw error;
      parent = path.dirname(parent);
    }
  }
}

export async function restore(directory, bundle, head) {
  const bare = await fs.mkdtemp(path.join(directory, "restore-"));
  try {
    await git(bare, "init", "--bare", "--template=", "--quiet");
    await git(bare, "bundle", "verify", bundle);
    const advertised = await git(bare, "bundle", "unbundle", bundle);
    if (advertised !== head + " HEAD") throw new Error("Unexpected bundle ref.");
    await git(bare, "update-ref", "HEAD", head);
    await git(bare, "fsck", "--full", "--strict");
    if (await git(bare, "rev-parse", "HEAD") !== head) throw new Error("Restored HEAD mismatch.");
  } finally {
    await fs.rm(bare, { recursive: true, force: true });
  }
}

export async function createCheckpoint({ path: source, head, repo_id }, root) {
  if (!path.isAbsolute(root) || !path.isAbsolute(source) || !/^[a-f0-9]{40}$/.test(head) ||
      !/^[a-z0-9][a-z0-9._-]{0,127}$/.test(repo_id)) {
    throw new Error("Invalid checkpoint identity or destination.");
  }
  const canonical = await fs.realpath(source);
  if (await git(source, "rev-parse", "--show-toplevel") !== canonical ||
      await git(source, "rev-parse", "HEAD") !== head) {
    throw new Error("Checkpoint source or HEAD changed.");
  }
  for (const name of (await git(source, "remote")).split("\n").filter(Boolean)) {
    for (const flags of [[], ["--push"]]) {
      const urls = await git(source, "remote", "get-url", "--all", ...flags, "--", name);
      if (/https?:\/\/[^/\s]*@|:\/\/[^/\s]*:[^/\s]*@|[?#]/i.test(urls)) {
        throw new Error("Checkpoint blocked by unsafe remote configuration.");
      }
    }
  }
  await verifyDestination(root, canonical);
  await fs.mkdir(root, { recursive: true, mode: 0o700 });
  const directory = await fs.mkdtemp(path.join(await fs.realpath(root), repo_id + "-"));
  const bundle = path.join(directory, "HEAD.bundle");
  const manifest = path.join(directory, "manifest.json");
  await git(source, "bundle", "create", bundle, "HEAD");
  await fs.chmod(bundle, 0o600);
  const sha256 = await digest(bundle);
  await restore(directory, bundle, head);
  if (await digest(bundle) !== sha256 || await git(source, "rev-parse", "HEAD") !== head) {
    throw new Error("Checkpoint or HEAD changed during restore.");
  }
  const result = { repo_id, head, bundle, sha256, manifest, scope: "committed_head_only",
    restored_head: head, refs: ["HEAD"], verified_at: new Date().toISOString(),
    restore: [["git", "init", "--bare", "RESTORE"], ["git", "-C", "RESTORE", "bundle", "unbundle", bundle],
      ["git", "-C", "RESTORE", "update-ref", "HEAD", head], ["git", "-C", "RESTORE", "fsck", "--full", "--strict"]] };
  await fs.writeFile(manifest, JSON.stringify(result, null, 2) + "\n", { mode: 0o600, flag: "wx" });
  return result;
}
