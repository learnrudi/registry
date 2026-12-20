/**
 * RUDI Compiler Tests
 *
 * Tests compiler determinism and index generation.
 */

import { describe, it, expect, beforeAll, beforeEach, afterEach } from "vitest";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

// =============================================================================
// Helpers
// =============================================================================

async function readJson(file: string): Promise<unknown> {
  const raw = await fs.readFile(file, "utf8");
  return JSON.parse(raw);
}

const execFileAsync = promisify(execFile);

function hashObject(obj: unknown): string {
  const json = JSON.stringify(obj, null, 2);
  return crypto.createHash("sha256").update(json).digest("hex");
}

async function hashFile(file: string): Promise<string> {
  const content = await fs.readFile(file);
  return crypto.createHash("sha256").update(content).digest("hex");
}

async function runCompiler(): Promise<void> {
  const tsxBin = path.join(
    process.cwd(),
    "node_modules",
    ".bin",
    process.platform === "win32" ? "tsx.cmd" : "tsx"
  );
  await execFileAsync(tsxBin, ["src/compile.ts"], {
    cwd: process.cwd(),
    maxBuffer: 20 * 1024 * 1024,
  });
}

beforeAll(async () => {
  await runCompiler();
}, 30_000);

// =============================================================================
// Compiler Determinism Tests
// =============================================================================

describe("compiler determinism", () => {
  it("should produce consistent package ordering", async () => {
    const index = (await readJson("dist/index.json")) as {
      packages: Record<string, unknown>;
    };

    const packageIds = Object.keys(index.packages);

    // Packages should be in consistent order (insertion order from file discovery)
    expect(packageIds).toEqual(expect.arrayContaining(packageIds.sort()));
  });

  it("should produce valid stats", async () => {
    const index = (await readJson("dist/index.json")) as {
      stats: { total: number; byKind: Record<string, number> };
      packages: Record<string, unknown>;
    };

    expect(index.stats.total).toBe(Object.keys(index.packages).length);

    // Sum of byKind should equal total
    const kindSum = Object.values(index.stats.byKind).reduce((a, b) => a + b, 0);
    expect(kindSum).toBe(index.stats.total);
  });

  it("should generate all platform indexes", async () => {
    const platforms = [
      "darwin-arm64",
      "darwin-x64",
      "linux-arm64",
      "linux-x64",
      "win32-x64",
    ];

    for (const platform of platforms) {
      const filename = `dist/index.${platform}.json`;
      await expect(fs.access(filename)).resolves.toBeUndefined();

      const index = (await readJson(filename)) as { platform: string };
      expect(index.platform).toBe(platform);
    }
  });

  it("should have consistent schema version across all indexes", async () => {
    const platforms = [
      "",
      ".darwin-arm64",
      ".darwin-x64",
      ".linux-arm64",
      ".linux-x64",
      ".win32-x64",
    ];

    const versions = await Promise.all(
      platforms.map(async (p) => {
        const index = (await readJson(`dist/index${p}.json`)) as {
          schemaVersion: string;
        };
        return index.schemaVersion;
      })
    );

    expect(new Set(versions).size).toBe(1);
    expect(versions[0]).toBe("2");
  });

  it("should produce byte-equivalent logical output on consecutive runs", async () => {
    // beforeAll produced the first set of on-disk artifacts.
    const first = await Promise.all([
      readJson("dist/index.json"),
      readJson("dist/catalog.sha256.json"),
      readJson("dist/release.json"),
    ]);

    await runCompiler();
    const second = await Promise.all([
      readJson("dist/index.json"),
      readJson("dist/catalog.sha256.json"),
      readJson("dist/release.json"),
    ]);

    expect(second.map(hashObject)).toEqual(first.map(hashObject));
  }, 30_000);
});

// =============================================================================
// Index Structure Tests
// =============================================================================

describe("index structure", () => {
  it("indexes original bytes of every tracked portable stack file on all five targets", async () => {
    const { stdout } = await execFileAsync("git", ["ls-files", "-z", "--", "catalog/stacks"]);
    const tracked = stdout.split("\0").filter(file => file && !file.includes("/."));
    type Index = { packages: Record<string, { kind: string; inventory?: unknown }> };
    const index = await readJson("dist/index.json") as Index;
    const platforms = await Promise.all(["darwin-arm64", "darwin-x64", "linux-arm64", "linux-x64", "win32-x64"]
      .map(target => readJson(`dist/index.${target}.json`) as Promise<Index>));
    for (const [id, pkg] of Object.entries(index.packages)) {
      if (pkg.kind !== "stack") {
        expect(pkg).not.toHaveProperty("inventory");
        continue;
      }
      const prefix = `catalog/stacks/${id.slice(6)}/`;
      const files = await Promise.all(tracked.filter(file => file.startsWith(prefix)).sort().map(async file => ({
        path: file.slice(prefix.length), size: (await fs.stat(file)).size, sha256: await hashFile(file),
      })));
      expect(files.some(file => file.path === "manifest.json")).toBe(true);
      expect(await readJson(prefix + "manifest.json")).not.toHaveProperty("inventory");
      expect(pkg.inventory, id).toEqual({ version: 1, files });
      for (const target of platforms) expect(target.packages[id].inventory).toEqual(pkg.inventory);
    }
  });

  it("emits only inventoried Git executable scripts on the base and every target", async () => {
    const { stdout } = await execFileAsync("git", ["ls-files", "-s", "-z", "--", "catalog/stacks"]);
    const scripts = stdout.split("\0").filter(row => row.startsWith("100755 "))
      .map(row => row.split("\t")[1]).filter(file => !file.includes("/.")).sort();
    expect(scripts.length).toBeGreaterThan(0);
    for (const file of scripts) expect((await fs.readFile(file)).subarray(0, 2).toString()).toBe("#!");

    for (const suffix of ["", ".darwin-arm64", ".darwin-x64", ".linux-arm64", ".linux-x64", ".win32-x64"]) {
      type Entry = { kind: string; executablePaths?: string[]; inventory?: { files: { path: string }[] } };
      const index = await readJson("dist/index" + suffix + ".json") as { packages: Record<string, Entry> };
      const declared: string[] = [];
      for (const [id, pkg] of Object.entries(index.packages)) {
        if (!Object.hasOwn(pkg, "executablePaths")) continue;
        expect(pkg.kind).toBe("stack");
        const prefix = "catalog/stacks/" + id.slice(6) + "/";
        expect(pkg.executablePaths?.length).toBeGreaterThan(0);
        expect(pkg.executablePaths).toEqual(scripts.filter(f => f.startsWith(prefix)).map(f => f.slice(prefix.length)));
        for (const file of pkg.executablePaths!) {
          expect(pkg.inventory?.files.some(entry => entry.path === file)).toBe(true);
          declared.push(prefix + file);
        }
      }
      expect(declared.sort(), suffix).toEqual(scripts);
    }
  });

  it("should have required top-level fields", async () => {
    const index = (await readJson("dist/index.json")) as Record<string, unknown>;

    expect(index).toHaveProperty("$schema");
    expect(index).toHaveProperty("schemaVersion");
    expect(index).toHaveProperty("generatedAt");
    expect(index).toHaveProperty("stats");
    expect(index).toHaveProperty("packages");
  });

  it("should have valid ISO timestamp", async () => {
    const index = (await readJson("dist/index.json")) as {
      generatedAt: string;
    };

    const timestamp = new Date(index.generatedAt);
    expect(timestamp.toISOString()).toBe(index.generatedAt);
  });

  it("should have valid package IDs with kind prefix", async () => {
    const index = (await readJson("dist/index.json")) as {
      packages: Record<string, { id: string; kind: string }>;
    };

    for (const [id, pkg] of Object.entries(index.packages)) {
      expect(id).toBe(pkg.id);
      expect(id).toMatch(/^(runtime|binary|agent|stack|skill|prompt):/);
      expect(id.startsWith(`${pkg.kind}:`)).toBe(true);
    }
  });

  it("should include Markdown skills as package entries", async () => {
    const index = (await readJson("dist/index.json")) as {
      packages: Record<string, { kind: string; install: { source: string; path: string } }>;
      stats: { byKind: Record<string, number> };
    };

    expect(index.stats.byKind.skill).toBeGreaterThan(0);
    const skills = Object.values(index.packages).filter((pkg) => pkg.kind === "skill");
    expect(skills.length).toBe(index.stats.byKind.skill);
    expect(skills.every((skill) => (
      skill.install.source === "catalog" &&
      /^catalog\/skills\/[a-z0-9][a-z0-9-]*$/.test(skill.install.path)
    ))).toBe(true);
    expect(skills.every((skill) => !skill.install.path.endsWith(".md"))).toBe(true);
  });

  it("should preserve related skill relationships in generated indexes", async () => {
    const index = (await readJson("dist/index.json")) as {
      packages: Record<string, {
        kind: string;
        related?: { operatorSkill?: string; skills?: string[] };
        requires?: { stacks?: string[] };
      }>;
    };

    const relatedSkillIds = Object.values(index.packages)
      .flatMap((pkg) => pkg.related?.skills ?? []);
    expect(relatedSkillIds.length).toBeGreaterThan(0);
    expect(relatedSkillIds.every((id) => index.packages[id]?.kind === "skill")).toBe(true);

    const stacks = Object.entries(index.packages)
      .filter(([, pkg]) => pkg.kind === "stack");
    expect(stacks.length).toBeGreaterThan(0);
    for (const [stackId, stack] of stacks) {
      const operatorSkill = stack.related?.operatorSkill;
      expect(operatorSkill).toMatch(/^skill:/);
      expect(stack.related?.skills).toContain(operatorSkill);
      expect(index.packages[operatorSkill!]?.requires?.stacks).toContain(stackId);
    }
  });

  it("publishes declared lifecycle metadata and implemented packages", async () => {
    const index = (await readJson("dist/index.json")) as {
      packages: Record<string, {
        lifecycle?: { maturity: string; support: string };
      }>;
    };

    expect(index.packages["stack:content-extractor"]?.lifecycle).toEqual({
      maturity: "stable",
      support: "supported",
    });
    expect(index.packages["stack:stripe"]).toMatchObject({
      kind: "stack",
      runtime: "node",
      mcp: { command: "node", args: ["src/index.js"] },
    });
  });
});

// =============================================================================
// Platform Index Tests
// =============================================================================

describe("platform indexes", () => {
  it("counts only available downloads and their aliases on every target", async () => {
    type Entry = { kind: string; install: { source: string; platforms?: Record<string, unknown> } };
    type Index = { packages: Record<string, Entry>; aliases: Record<string, string>; stats: unknown };
    const base = await readJson("dist/index.json") as Index;
    for (const target of ["darwin-arm64", "darwin-x64", "linux-arm64", "linux-x64", "win32-x64"]) {
      const index = await readJson(`dist/index.${target}.json`) as Index;
      const supported = Object.entries(base.packages).filter(([, { install }]) =>
        install.source !== "download" ||
        [target, target.split("-")[0], "default"].some(key => Object.hasOwn(install.platforms ?? {}, key))
      );
      const ids = new Set(supported.map(([id]) => id));
      expect(Object.keys(index.packages), target).toEqual([...ids]);
      expect(index.aliases).toEqual(Object.fromEntries(
        Object.entries(base.aliases).filter(([, id]) => ids.has(id))
      ));
      const byKind: Record<string, number> = {};
      for (const [, { kind }] of supported) byKind[kind] = (byKind[kind] ?? 0) + 1;
      expect(index.stats).toEqual({ total: ids.size, byKind });
    }
    expect(base.packages["runtime:node"]).toBeDefined();
  });

  it("should resolve packages for each platform", async () => {
    const darwinIndex = (await readJson("dist/index.darwin-arm64.json")) as {
      packages: Record<
        string,
        {
          install: { source: string };
          _resolved: { platformKey?: string; keysTried: string[] };
        }
      >;
    };

    // Platform index should have resolved metadata
    for (const pkg of Object.values(darwinIndex.packages)) {
      expect(pkg).toHaveProperty("_resolved");
      expect(pkg._resolved).toHaveProperty("keysTried");
      expect(Array.isArray(pkg._resolved.keysTried)).toBe(true);

      // Only packages with platform-specific config will have platformKey
      // Catalog source packages (stacks/skills/prompts) won't have platform resolution
      if (pkg.install.source !== "catalog") {
        // For downloads/system, there should be platform resolution attempted
        expect(pkg._resolved.keysTried.length).toBeGreaterThan(0);
      }
    }
  });

  it("should have platform-specific URL for downloads", async () => {
    const darwinIndex = (await readJson("dist/index.darwin-arm64.json")) as {
      packages: Record<
        string,
        {
          install: { source: string };
          _resolved: { platform?: { url?: string } };
        }
      >;
    };

    for (const pkg of Object.values(darwinIndex.packages)) {
      if (pkg.install.source === "download" && pkg._resolved.platform) {
        expect(pkg._resolved.platform.url).toBeDefined();
      }
    }
  });
});

// =============================================================================
// Catalog Hash Tests
// =============================================================================

describe("catalog hash", () => {
  let packed: { files: { path: string; size: number }[] };
  beforeAll(async () => {
    const dest = await fs.mkdtemp(path.join(os.tmpdir(), "registry-pack-"));
    try {
      const { stdout } = await execFileAsync("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", dest],
        { maxBuffer: 20 * 1024 * 1024 });
      [packed] = JSON.parse(stdout);
    } finally {
      await fs.rm(dest, { recursive: true, force: true });
    }
  }, 30_000);

  it("packs the exact stack inventory including binary assets in a real npm archive", async () => {
    type Entry = { install: { path: string }; inventory?: { files: { path: string; size: number }[] } };
    const index = await readJson("dist/index.json") as { packages: Record<string, Entry> };
    const expected = Object.values(index.packages).flatMap(pkg => pkg.inventory?.files.map(file =>
      [pkg.install.path + "/" + file.path, file.size] as const) ?? []);
    const actual = packed.files.filter((file) => /^catalog\/stacks\/[^/]+\//.test(file.path));
    expect(new Map(actual.map((f) => [f.path, f.size]))).toEqual(new Map(expected));
  });

  it("binds every npm-distributed catalog payload to the hash tree", async () => {
    const hash = await readJson("dist/catalog.sha256.json") as { files: Record<string, string> };
    const catalogFiles = packed.files.map(file => file.path).filter(file => file.startsWith("catalog/"));
    expect(catalogFiles.length).toBeGreaterThan(0);
    expect(catalogFiles.filter(file => !Object.hasOwn(hash.files, file))).toEqual([]);
  });

  it("should generate catalog hash file", async () => {
    await expect(fs.access("dist/catalog.sha256.json")).resolves.toBeUndefined();
  });

  it("should have valid hash structure", async () => {
    const hash = (await readJson("dist/catalog.sha256.json")) as {
      algorithm: string;
      root: string;
      files: Record<string, string>;
    };

    expect(hash.algorithm).toBe("sha256");
    expect(hash.root).toMatch(/^[a-f0-9]{64}$/);
    expect(typeof hash.files).toBe("object");

    // All file hashes should be valid SHA256
    for (const fileHash of Object.values(hash.files)) {
      expect(fileHash).toMatch(/^[a-f0-9]{64}$/);
    }
  });

  it("should include manifest files in hash tree", async () => {
    const hash = (await readJson("dist/catalog.sha256.json")) as {
      files: Record<string, string>;
    };

    const hasManifests = Object.keys(hash.files).some(
      (f) => f.includes("manifest") && f.endsWith(".json")
    );
    expect(hasManifests).toBe(true);
  });

  it("should include bundled skill resources in the hash tree", async () => {
    const hash = (await readJson("dist/catalog.sha256.json")) as {
      files: Record<string, string>;
    };

    expect(hash.files).toHaveProperty(
      "catalog/skills/design-system-extractor/scripts/spec_utils.cjs"
    );
    expect(hash.files).toHaveProperty(
      "catalog/skills/design-system-extractor/references/spec.example.json"
    );
  });

  it("should exclude stack runtime artifacts from the hash tree", async () => {
    const runtimeArtifact = path.join(
      "catalog",
      "stacks",
      "video-editor",
      "runs",
      "__compile-test__",
      "leak.json"
    );

    await fs.mkdir(path.dirname(runtimeArtifact), { recursive: true });
    await fs.writeFile(runtimeArtifact, JSON.stringify({ shouldNotShip: true }) + "\n");

    try {
      await runCompiler();

      const hash = (await readJson("dist/catalog.sha256.json")) as {
        files: Record<string, string>;
      };

      expect(hash.files).not.toHaveProperty(runtimeArtifact);
    } finally {
      await fs.rm(path.dirname(runtimeArtifact), { recursive: true, force: true });
      await fs.rmdir(path.join("catalog", "stacks", "video-editor", "runs")).catch((error) => {
        if ((error as NodeJS.ErrnoException).code !== "ENOTEMPTY") throw error;
      });
    }
  }, 30_000);
});

// =============================================================================
// Release Manifest Tests
// =============================================================================

describe("release manifest", () => {
  it("should generate release.json", async () => {
    await expect(fs.access("dist/release.json")).resolves.toBeUndefined();
  });

  it("should list all generated files", async () => {
    const release = (await readJson("dist/release.json")) as {
      files: string[];
    };

    expect(release.files).toContain("index.json");
    expect(release.files).toContain("index.darwin-arm64.json");
    expect(release.files).toContain("index.darwin-x64.json");
    expect(release.files).toContain("index.linux-arm64.json");
    expect(release.files).toContain("index.linux-x64.json");
    expect(release.files).toContain("index.win32-x64.json");
    expect(release.files).toContain("catalog.sha256.json");
  });

  it("should include catalog root hash", async () => {
    const release = (await readJson("dist/release.json")) as {
      catalogRoot: string;
    };
    const catalogHash = (await readJson("dist/catalog.sha256.json")) as {
      root: string;
    };

    expect(release.catalogRoot).toBe(catalogHash.root);
  });

  it("should record source revision context and generated artifact SHA-256 hashes", async () => {
    const release = (await readJson("dist/release.json")) as {
      files: string[];
      provenance: {
        source: { repository: string; revision: string };
        artifacts: Record<string, string>;
      };
    };

    expect(release.provenance.source.repository).toBe(
      "https://github.com/learnrudi/registry"
    );
    expect(release.provenance.source.revision).toMatch(/^[a-f0-9]{40,64}$/);
    expect(Object.keys(release.provenance.artifacts).sort()).toEqual(
      [...release.files].sort()
    );

    for (const file of release.files) {
      expect(release.provenance.artifacts[file]).toBe(
        await hashFile(path.join("dist", file))
      );
    }
  });
});


describe("compiler policy failures", () => {
  it("rejects an invalid target platform before writing any indexes", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "registry-policy-"));
    try {
      await fs.mkdir(path.join(root, "catalog/binaries"), { recursive: true });
      await fs.writeFile(path.join(root, "catalog/binaries/demo.json"), JSON.stringify({
        id: "binary:demo", kind: "binary", name: "Demo", version: "1.0.0", delivery: "managed",
        install: { source: "download", platforms: {
          "darwin-arm64": { url: "https://example.com/demo", extract: { type: "raw" }, checksum: { algo: "sha256", value: "a".repeat(64) } },
          "win32-x64": { url: "https://example.com/demo" },
        } },
      }));
      const env = { PATH: process.env.PATH, HOME: process.env.HOME };
      await execFileAsync("git", ["init", "-q"], { cwd: root, env });
      await execFileAsync("git", ["add", "--", "catalog"], { cwd: root, env });
      await expect(execFileAsync(path.resolve("node_modules/.bin/tsx"), [path.resolve("src/compile.ts")], {
        cwd: root, env: { ...process.env, SOURCE_REVISION: "a".repeat(40), SOURCE_DATE_EPOCH: "0" },
      })).rejects.toThrow(/win32-x64[\s\S]*checksum/);
      await expect(fs.access(path.join(root, "dist/index.json"))).rejects.toThrow();
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });
});
