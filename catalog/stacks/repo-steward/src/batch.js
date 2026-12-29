import { verifyArchive } from "./archive.js";
import { createCheckpoint } from "./checkpoint.js";
import { fingerprintFiles } from "./fingerprints.js";
import { homedir } from "node:os";
import path from "node:path";

export function createBatchVerifier({
  assertAllowedKeys, loadStewardConfig, requireRepositoryId, nonEmptyString, boundedInteger, boundedSafeText, requireOwner, requireLeaseId, assertRepositoryWorktree, getResolvedRepositoryStatus, listRepositoryCloseouts, batchConfig, runGit, assertActiveLease
}) {
  // One configuration snapshot per request. Recheck each target locally.
  return async function verifyBatch(args = {}, options = {}) {
    assertAllowedKeys(args, "arguments", ["targets"]);
    const { targets } = args;
    if (!Array.isArray(targets) || !targets.length || targets.length > 64) {
      throw new Error("Supply 1 to 64 targets.");
    }
    const config = await loadStewardConfig(options);
    if (config.discovery.failures.length) throw new Error("Incomplete repository discovery.");
    const seen = new Set();
    const selected = targets.map(target => {
      assertAllowedKeys(target, "target", ["repo_id", "path", "head", "files", "checkpoint", "receipt_id", "receipt_version"]);
      const id = requireRepositoryId(target.repo_id);
      const repo = config.repositories.find(r => r.id === id);
      if (!repo || repo.path !== target.path || seen.has(id) || !/^[a-f0-9]{40}$/.test(target.head)) {
        throw new Error("Invalid or duplicate batch identity.");
      }
      seen.add(id);
      if (target.receipt_id !== undefined || target.receipt_version !== undefined) {
        nonEmptyString(target.receipt_id, "receipt_id", 128);
        boundedInteger(target.receipt_version, "receipt_version", { min: 1, max: 1000000 });
        if (!target.receipt_version) throw new Error("Missing receipt version.");
      }
      const files = target.files ?? [];
      if (!Array.isArray(files) || files.length > 500 || new Set(files).size !== files.length) {
        throw new Error("Invalid file selection.");
      }
      if (target.checkpoint !== undefined) {
        const cp = target.checkpoint;
        assertAllowedKeys(cp, "checkpoint", ["owner", "lease_id", "approval_reference"]);
        boundedSafeText(cp.approval_reference, "approval_reference", 1000);
        requireOwner(cp.owner);
        requireLeaseId(cp.lease_id);
      }
      return { repo, target, files };
    });
    const repositories = [];
    const matches = new Map();
    for (const { repo, target, files } of selected) {
      try {
        await assertRepositoryWorktree(repo);
        const status = await getResolvedRepositoryStatus(repo);
        if (status.head !== target.head) throw new Error("HEAD changed");
        const checkReceipt = async () => {
          if (!target.receipt_id) return;
          const { receipts } = await listRepositoryCloseouts({ repo_id: repo.id, limit: 500 },
            { ...options, [batchConfig]: config });
          const r = receipts.find(item => item.receipt_id === target.receipt_id);
          if (r?.acceptance_reference?.startsWith("archive-v1") &&
              (r.classification !== "archive_candidate" ||
               r.cleanup.approval_reference !== "Retire " + status.path + " at " + status.head ||
               !await verifyArchive(status, r.git.base, r.acceptance_reference, r.validation_evidence,
                 runGit, options, false))) throw new Error("Archive proof changed.");
          if (!r || r.version !== target.receipt_version || r.repository.path !== repo.path ||
              r.state !== "cleanup_approved" || !r.cleanup.eligible || !r.cleanup.approval_reference ||
              r.git.head !== status.head || r.git.branch !== status.branch || status.dirty.total ||
              r.git.upstream.ref !== status.upstream || r.git.upstream.ahead !== status.ahead ||
              r.git.upstream.behind !== status.behind ||
              (await runGit(repo.path, ["rev-parse", "--verify", r.git.base.ref + "^{commit}"])).stdout.trim() !== r.git.base.head) {
            throw new Error("Receipt changed or no longer valid.");
          }
        };
        await checkReceipt();
        const evidence = await fingerprintFiles(repo.path, files, runGit);
        const cp = target.checkpoint;
        let checkpoint;
        if (cp) {
          await assertActiveLease(config, repo, cp.owner, cp.lease_id, options);
          const root = options.recoveryRoot ?? path.join(homedir(), ".rudi", "archives", "output-recovery", "repo-steward");
          checkpoint = await createCheckpoint(status, root);
          await assertActiveLease(config, repo, cp.owner, cp.lease_id, options);
        }
        await assertRepositoryWorktree(repo);
        const current = await getResolvedRepositoryStatus(repo);
        if (current.head !== status.head || current.branch !== status.branch ||
            current.upstream !== status.upstream || JSON.stringify(current.dirty) !== JSON.stringify(status.dirty) ||
            JSON.stringify(evidence) !== JSON.stringify(await fingerprintFiles(repo.path, files, runGit))) {
          throw new Error("Checkout changed");
        }
        await checkReceipt();
        for (const file of evidence) {
          const key = file.sha256 + ":" + file.executable;
          if (!matches.has(key)) matches.set(key, []);
          matches.get(key).push({ repo_id: repo.id, ...file });
        }
        repositories.push({ ...current, files: evidence, checkpoint });
      } catch {
        repositories.push({ repo_id: repo.id, error: "Verification failed. Recheck identity, files, lease and recovery." });
      }
    }
    return { verified: repositories.every(r => !r.error), removal_authorized: false, repositories,
      duplicates: [...matches.values()].filter(group => new Set(group.map(f => f.repo_id)).size > 1) };
  };
}
