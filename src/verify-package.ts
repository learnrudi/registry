import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { list } from "tar";

const run = promisify(execFile);

export async function verifyPackage(
  root: string,
  required: ReadonlyMap<string, string>,
  catalog: Readonly<Record<string, string>>,
  executable: ReadonlySet<string>,
): Promise<void> {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "registry-verify-"));
  try {
    // Never run package hooks during verification (including this prepack hook).
    const args = ["pack", "--ignore-scripts", "--dry-run=false", "--silent", "--pack-destination", directory];
    const npm = process.platform === "win32" ? process.env.npm_execpath : undefined;
    await run(npm ? process.execPath : "npm", npm ? [npm, ...args] : args,
      { cwd: root, timeout: 120_000 });
    const names = await fs.readdir(directory);
    if (names.length !== 1 || !names[0].endsWith(".tgz")) throw new Error("Expected one npm archive");

    const missing = new Set(required.keys());
    const seen = new Set<string>();
    const errors: string[] = [];
    // Hash archive bytes in memory without extracting attacker-controlled paths.
    await list({
      file: path.join(directory, names[0]),
      strict: true,
      onReadEntry(entry) {
        const file = entry.path.slice("package/".length);
        if (!entry.path.startsWith("package/") || entry.type !== "File" || seen.has(file)) {
          errors.push("Invalid npm archive entry: " + entry.path);
          return;
        }
        seen.add(file);
        const isStackFile = /^catalog\/stacks\/[^/]+\//.test(file);
        const expected = required.get(file) ?? (isStackFile ? undefined : catalog[file]);
        if (!expected) {
          if (file.startsWith("catalog/") || file.startsWith("dist/")) {
            errors.push("Unexpected npm archive file: " + file);
          }
          return;
        }
        if (isStackFile && entry.mode !== (executable.has(file) ? 0o755 : 0o644)) {
          errors.push("npm mode mismatch: " + file);
        }
        const hash = createHash("sha256");
        entry.on("data", bytes => hash.update(bytes));
        entry.on("end", () => {
          if (hash.digest("hex") !== expected) errors.push("npm SHA-256 mismatch: " + file);
          missing.delete(file);
        });
      },
    });
    for (const file of missing) errors.push("Missing from npm archive: " + file);
    if (errors.length) throw new Error(errors.join("\n"));
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
}
