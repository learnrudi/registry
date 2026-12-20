import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { verifyPackage } from "./verify-package.js";
import { compileCatalog } from "./compile.js";
import { verifyReleaseArtifacts } from "./release-provenance.js";

async function main(): Promise<void> {
  const root = process.cwd();
  const result = await verifyReleaseArtifacts(root);
  const release = await fs.readFile("dist/release.json");
  const { generatedAt } = JSON.parse(release.toString("utf8"));
  if (typeof generatedAt !== "string" || new Date(generatedAt).toISOString() !== generatedAt) {
    throw new Error("Invalid release timestamp");
  }
  const { baseIndex, platformIndexes, catalogHash } = await compileCatalog(root, generatedAt);
  const expected = new Map<string, unknown>([
    ["index.json", baseIndex],
    ["dist/index.json", baseIndex],
    ["dist/catalog.sha256.json", catalogHash],
  ]);
  for (const index of platformIndexes) expected.set("dist/index." + index.platform + ".json", index);
  const required = new Map<string, string>();
  for (const [file, data] of expected) {
    const content = JSON.stringify(data, null, 2) + "\n";
    if (!(await fs.lstat(file)).isFile() || await fs.readFile(file, "utf8") !== content) {
      throw new Error("Release source mismatch: " + file);
    }
    required.set(file, createHash("sha256").update(content).digest("hex"));
  }
  required.set("dist/release.json", createHash("sha256").update(release).digest("hex"));
  const executable = new Set<string>();
  for (const pkg of Object.values(baseIndex.packages)) {
    for (const file of pkg.executablePaths ?? []) executable.add(pkg.install.path + "/" + file);
    for (const file of pkg.inventory?.files ?? []) required.set(pkg.install.path + "/" + file.path, file.sha256);
  }
  await verifyPackage(root, required, catalogHash.files, executable);
  const report = process.env.npm_lifecycle_event === "prepack" ? console.error : console.log;
  report("Verified " + executable.size + " executable stack scripts.");
  report("Verified " + required.size + " required npm payload hashes.");
  report(`Verified ${result.verified} release artifact SHA-256 hash(es).`);
}

const isDirectExecution = process.argv[1]
  ? path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
  : false;

if (isDirectExecution) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
