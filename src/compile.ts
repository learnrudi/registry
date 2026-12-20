/**
 * RUDI Registry Index Compiler
 *
 * Compiles all v2 manifests into a single index.json for O(1) lookups.
 *
 * Outputs:
 * - dist/index.json (all packages keyed by id)
 * - dist/index.{platform}.json (platform-specific resolved packages)
 * - dist/catalog.sha256 (hash tree of catalog payloads)
 */

import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { readCatalogSource, withInventories } from "./catalog-source.js";

import {
  resolve,
  assertEffectivePolicy,
  buildAliasMap,
  type Package,
  type ResolveContext,
  type ResolvedPackage,
} from "./resolver.js";
import {
  assertCatalogReferences,
  discoverCatalogPackages,
  type CatalogPackageFile,
} from "./catalog.js";
import { RELEASE_ARTIFACTS } from "./release-provenance.js";

// =============================================================================
// Types
// =============================================================================

interface RegistryIndex {
  $schema: string;
  schemaVersion: string;
  generatedAt: string;
  stats: {
    total: number;
    byKind: Record<string, number>;
  };
  packages: Record<string, Package>;
  aliases: Record<string, string>;
}

interface PlatformIndex extends Omit<RegistryIndex, "packages" | "aliases"> {
  platform: string;
  packages: Record<string, ResolvedPackage>;
  aliases: Record<string, string>;
}

interface CatalogHash {
  generatedAt: string;
  algorithm: string;
  files: Record<string, string>;
  root: string;
}

// =============================================================================
// Constants
// =============================================================================

const PLATFORMS: Array<{ os: "darwin" | "linux" | "win32"; arch: "arm64" | "x64" }> = [
  { os: "darwin", arch: "arm64" },
  { os: "darwin", arch: "x64" },
  { os: "linux", arch: "x64" },
  { os: "linux", arch: "arm64" },
  { os: "win32", arch: "x64" },
];

const SCHEMA_URL = "https://learn-rudi.dev/schemas/registry/v2/index.schema.json";

function resolveGeneratedAt(): string {
  const sourceDateEpoch = process.env.SOURCE_DATE_EPOCH;
  if (sourceDateEpoch !== undefined) {
    if (!/^\d+$/.test(sourceDateEpoch)) {
      throw new Error("SOURCE_DATE_EPOCH must be an integer number of seconds");
    }
    return new Date(Number(sourceDateEpoch) * 1000).toISOString();
  }

  try {
    const commitDate = execFileSync("git", ["log", "-1", "--format=%cI"], {
      cwd: process.cwd(),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    return new Date(commitDate).toISOString();
  } catch {
    return new Date(0).toISOString();
  }
}

function resolveSourceRevision(): string {
  const configuredRevision = process.env.SOURCE_REVISION;
  if (configuredRevision !== undefined) {
    if (!/^[a-f0-9]{40,64}$/i.test(configuredRevision)) {
      throw new Error("SOURCE_REVISION must be a 40- or 64-character hexadecimal commit ID");
    }
    return configuredRevision.toLowerCase();
  }

  return execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: process.cwd(),
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim().toLowerCase();
}

const SOURCE_REPOSITORY = "https://github.com/learnrudi/registry";

// =============================================================================
// File Utilities
// =============================================================================

async function writeJson(file: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(data, null, 2) + "\n");
}

async function hashFile(file: string): Promise<string> {
  const content = await fs.readFile(file);
  return crypto.createHash("sha256").update(content).digest("hex");
}

// =============================================================================
// Index Building
// =============================================================================

function buildBaseIndex(manifests: CatalogPackageFile[], generatedAt: string): RegistryIndex {
  const packages: Record<string, Package> = {};
  const aliases = Object.fromEntries(buildAliasMap(manifests.map(item => item.manifest)));
  const byKind: Record<string, number> = {};

  for (const { manifest } of manifests) {
    const id = manifest.id;
    packages[id] = manifest;

    const kind = manifest.kind;
    byKind[kind] = (byKind[kind] ?? 0) + 1;
  }

  return {
    $schema: SCHEMA_URL,
    schemaVersion: "2",
    generatedAt,
    stats: {
      total: manifests.length,
      byKind,
    },
    packages,
    aliases,
  };
}

function buildPlatformIndex(
  manifests: CatalogPackageFile[],
  ctx: ResolveContext,
  generatedAt: string,
): PlatformIndex {
  const packages: Record<string, ResolvedPackage> = {};
  const aliases: Record<string, string> = Object.create(null);
  const byKind: Record<string, number> = {};
  const errors: string[] = [];

  for (const { manifest } of manifests) {
    try {
      const resolved = resolve(manifest, ctx);
      assertEffectivePolicy(resolved);
      if (resolved.install.source === "download" && !resolved._resolved.platform) continue;

      packages[manifest.id] = resolved;

      const kind = manifest.kind;
      byKind[kind] = (byKind[kind] ?? 0) + 1;

      // Collect aliases
      if (manifest.aliases) {
        for (const alias of manifest.aliases) {
          aliases[alias] = manifest.id;
        }
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      errors.push(`${manifest.id}: ${msg}`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Invalid catalog for ${ctx.os}-${ctx.arch}:\n${errors.join("\n")}`);
  }

  return {
    $schema: SCHEMA_URL,
    schemaVersion: "2",
    generatedAt,
    platform: `${ctx.os}-${ctx.arch}`,
    stats: {
      total: Object.keys(packages).length,
      byKind,
    },
    packages,
    aliases,
  };
}

// =============================================================================
// Catalog Hash Tree
// =============================================================================

function buildCatalogHash(hashes: Record<string, string>, generatedAt: string): CatalogHash {
  // Compute root hash (hash of all hashes)
  const allHashes = Object.entries(hashes)
    .map(([k, v]) => `${k}:${v}`)
    .join("\n");
  const root = crypto.createHash("sha256").update(allHashes).digest("hex");

  return {
    generatedAt,
    algorithm: "sha256",
    files: hashes,
    root,
  };
}

// =============================================================================
// Main
// =============================================================================

export async function compileCatalog(root: string, generatedAt: string) {
  const source = await readCatalogSource(root);
  const entries = await discoverCatalogPackages(root, source.hashes);
  const manifests = withInventories(entries, source.stacks);
  assertCatalogReferences(manifests, { canonicalSkills: true, canonicalStacks: true });
  if (!manifests.length) throw new Error("No tracked catalog packages found");

  // Resolve every target before writing any output. Verification independently
  // repeats this step against the current catalog and compares all artifacts.
  return {
    baseIndex: buildBaseIndex(manifests, generatedAt),
    platformIndexes: PLATFORMS.map(ctx => buildPlatformIndex(manifests, ctx, generatedAt)),
    catalogHash: buildCatalogHash(source.hashes, generatedAt),
  };
}

async function main() {
  console.log("RUDI Registry Compiler\n");
  const sourceRevision = resolveSourceRevision();
  const { baseIndex, platformIndexes, catalogHash } = await compileCatalog(process.cwd(), resolveGeneratedAt());
  await writeJson("dist/index.json", baseIndex);
  console.log(`  → dist/index.json (${baseIndex.stats.total} packages)`);

  // Build platform-specific indexes
  console.log("\nBuilding platform indexes...");
  for (const platformIndex of platformIndexes) {
    const filename = `dist/index.${platformIndex.platform}.json`;
    await writeJson(filename, platformIndex);
    console.log(`  → ${filename} (${platformIndex.stats.total} packages)`);
  }

  // Build catalog hash tree
  console.log("\nBuilding catalog hash tree...");
  await writeJson("dist/catalog.sha256.json", catalogHash);
  console.log(`  → dist/catalog.sha256.json (${Object.keys(catalogHash.files).length} files)`);
  console.log(`  → root: ${catalogHash.root.slice(0, 16)}...`);

  // Summary
  console.log("\n" + "─".repeat(60));
  console.log("Compilation complete!");
  console.log(`\nStats by kind:`);
  for (const [kind, count] of Object.entries(baseIndex.stats.byKind)) {
    console.log(`  ${kind}: ${count}`);
  }

  // Write a simple manifest for release
  const releaseFiles = [...RELEASE_ARTIFACTS];
  const artifactHashes = Object.fromEntries(
    await Promise.all(
      releaseFiles.map(async (file) => [file, await hashFile(path.join("dist", file))])
    )
  );
  const releaseManifest = {
    version: "2.0.0",
    generatedAt: baseIndex.generatedAt,
    files: releaseFiles,
    stats: baseIndex.stats,
    catalogRoot: catalogHash.root,
    provenance: {
      source: {
        repository: SOURCE_REPOSITORY,
        revision: sourceRevision,
      },
      catalog: {
        algorithm: catalogHash.algorithm,
        root: catalogHash.root,
      },
      artifacts: artifactHashes,
    },
  };
  await writeJson("dist/release.json", releaseManifest);
  console.log(`\n  → dist/release.json`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.stack : e);
    process.exit(1);
  });
}
