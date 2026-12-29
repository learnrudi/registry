import fs from "node:fs/promises";
import path from "node:path";
import { homedir, tmpdir } from "node:os";
import { digest, restore } from "./checkpoint.js";

// Archival is an explicit alternative disposition. It never implies a merge.
export async function verifyArchive(status, base, reference, evidence, runGit, options, replay) {
  const match = /^archive-v1 ([a-f0-9]{40}) ([a-f0-9]{64}) ([a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+)$/.exec(reference);
  if (!match || status.head !== match[1] || status.upstream || status.dirty.total ||
      base.ref !== status.head || base.head !== status.head || base.ahead || base.behind) return false;
  const [, head, hash, relative] = match;
  if (!evidence.some(v => v.command === "owner archive review" && v.outcome === "passed" &&
      v.summary === "Archive " + status.path + " at " + head)) return false;
  const root = options.archiveRoot ?? path.join(homedir(), ".rudi", "archives", "output-recovery");
  const directory = path.join(root, relative);
  if (relative.split("/").some(part => part === "." || part === "..") ||
      directory.startsWith(status.path + path.sep) || directory === status.path) return false;
  const bundle = path.join(directory, "HEAD.bundle");
  const file = path.join(directory, "manifest.json");
  const read = async (...args) => (await runGit(status.path,
    ["--no-replace-objects", ...args], { operation: "Verify archive identity" })).stdout.trim();
  try {
    const dirs = (await read("rev-parse", "--path-format=absolute", "--git-dir", "--git-common-dir")).split("\n");
    if (dirs.length !== 2 || dirs[0] === dirs[1] || await fs.realpath(root) !== root) return false;
    const entry = (await read("worktree", "list", "--porcelain")).split("\n\n")
      .find(item => item.startsWith("worktree " + status.path + "\n"));
    if (!entry || !entry.includes("\nHEAD " + head + "\n") || /\n(locked|prunable)/.test(entry)) return false;
    for (const item of [directory, file, bundle]) {
      const stat = await fs.lstat(item);
      if (await fs.realpath(item) !== item || (stat.mode & 0o077) ||
          (item === directory ? !stat.isDirectory() : !stat.isFile())) return false;
    }
    if ((await fs.stat(file)).size > 65536) return false;
    const m = JSON.parse(await fs.readFile(file, "utf8"));
    if (m.scope !== "committed_head_only" || m.head !== head || m.restored_head !== head ||
        m.bundle !== bundle || m.manifest !== file || m.sha256 !== hash ||
        JSON.stringify(m.refs) !== '["HEAD"]' || await digest(bundle) !== hash) return false;
    if (replay) {
      await restore(tmpdir(), bundle, head);
      if (await digest(bundle) !== hash || await read("rev-parse", "HEAD") !== head ||
          await read("status", "--porcelain", "--untracked-files=all") ||
          await read("branch", "--show-current") !== (status.branch ?? "")) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function checkArchiveTransition(existing, status, state, classification, acceptanceReference, approvalReference) {
  if (acceptanceReference?.startsWith("archive-v1") &&
      !["blocked", "retained", "preservation_required"].includes(state)) {
    if (acceptanceReference !== existing.acceptance_reference || !existing.cleanup.eligible ||
        existing.git.head !== status.head || existing.git.branch !== status.branch ||
        classification !== "archive_candidate" ||
        (state === "cleanup_approved" && approvalReference !== "Retire " + status.path + " at " + status.head)) {
      throw new Error("Archive review requires unchanged identity, eligible evidence and exact retirement approval.");
    }
  }
}
