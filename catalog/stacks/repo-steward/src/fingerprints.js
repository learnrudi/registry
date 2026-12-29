import { createHash } from "node:crypto";
import { constants } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";

export async function fingerprintFiles(root, files, runGit) {
  if (!files.length) return [];
  for (const file of files) {
    if (typeof file !== "string" || file.length > 1024 || /[\\:\x00-\x1f]/.test(file) ||
        file.split("/").some(s => !s || s === "." || s === ".." ||
          /^(?:\.git|\.env.*|\.ssh|\.aws|\.npmrc|\.netrc|id_rsa.*|id_ed25519.*)$|credential|secret|password|token|\.(?:key|pem|p12|db|sqlite.*)$/i.test(s))) {
      throw new Error("Unsafe file selection.");
    }
  }
  const output = await runGit(root, ["--literal-pathspecs", "ls-files", "-z", "--cached",
    "--others", "--exclude-standard", "--", ...files]);
  const allowed = new Set(output.stdout.split("\0"));
  const results = [];
  for (const file of files) {
    const absolute = path.join(root, file);
    if (!allowed.has(file) || await fs.realpath(absolute) !== absolute) throw new Error("Unverified path.");
    const handle = await fs.open(absolute, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const stat = await handle.stat();
      if (!stat.isFile() || stat.size > 32 * 1024 * 1024) throw new Error("Unsupported file.");
      const hash = createHash("sha256");
      for await (const chunk of handle.createReadStream({ autoClose: false })) hash.update(chunk);
      results.push({ file, sha256: hash.digest("hex"), executable: Boolean(stat.mode & 0o111) });
    } finally {
      await handle.close();
    }
  }
  return results;
}
