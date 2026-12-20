import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";

import { discoverCatalogPackages } from "./catalog.js";
import { checkStackSize, readCatalogSource, withInventories } from "./catalog-source.js";

let root: string;
let stack: string;

const git = { env: { PATH: process.env.PATH, HOME: process.env.HOME } };

async function track(relative: string, data = "fixture") {
  const file = path.join(stack, relative);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, data);
  execFileSync("git", ["add", "-f", "--", file], { cwd: root, ...git });
}

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), "registry-source-"));
  stack = path.join(root, "catalog/stacks/demo");
  execFileSync("git", ["init", "-q"], { cwd: root, ...git });
  await track("manifest.json", JSON.stringify({ id: "stack:demo" }));
});

afterEach(async () => {
  await fs.rm(root, { recursive: true, force: true });
});

it.each([
  "src/credentials.json", "tmp/bytes.json", "src/.env.local", "src/output/bytes.txt",
  "node_modules/pkg/file.ts", "build/bundle.js", "src/file%2fother.ts", "CON.txt",
  "src/.npmrc", "src/state.json", "src/server.key", "src/data.sqlite", "src/host.log",
])("refuses unsafe tracked stack path %s", async file => {
  await track(file);
  await expect(readCatalogSource(root)).rejects.toThrow(/unsafe/i);
});

it.each([
  "databases.json", "DataBases.JSON/index", "accounts/profile.json", "ACCOUNTS",
  "config.local.json", "Config.LOCAL.json/data", "id_rsa", "src/ID_RSA/text",
  "nested/files/Id_Ed25519", "id_ed25519/entry", "src/ToKeN.json/text", "src/key.PEM/data", "src/data.DB/file",
])("rejects tracked install state and private path components in %s", async file => {
  await track(file);
  await expect(readCatalogSource(root)).rejects.toThrow(/unsafe/i);
});

it("keeps tracked authoring metadata out of the payload and permits unrelated nested assets", async () => {
  const metadata = [".env.example", ".gitignore", ".stackignore", ".claude-plugin/plugin.json",
    ".mcp.json", "composer/.debt-scan.json", "composer/public/.gitkeep"];
  const assets = ["src/accounts/schema.ts", "src/config.local.json", "src/databases.json", "src/id_rsa.pub"];
  for (const file of [...metadata, ...assets]) await track(file);
  const { stacks, hashes } = await readCatalogSource(root);
  for (const file of metadata) expect(hashes["catalog/stacks/demo/" + file]).toBeDefined();
  expect(stacks.get("demo")?.inventory.files.map(file => file.path)).toEqual(["manifest.json", ...assets]);
});

it.each(["file", "directory"])("refuses a substituted %s symlink", async kind => {
  await track("src/payload.json");
  const original = path.join(stack, kind === "file" ? "src/payload.json" : "src");
  const redirected = path.join(root, "elsewhere");
  await fs.rename(original, redirected);
  await fs.symlink(redirected, original, kind === "file" ? "file" : "dir");
  await expect(readCatalogSource(root)).rejects.toThrow(/symlink/i);
});

it("rejects case collisions between path components on any host", async () => {
  await track("src/first.json");
  // Preserve both spellings in the fixture index even on case-insensitive APFS.
  const oid = execFileSync("git", ["hash-object", "catalog/stacks/demo/src/first.json"],
    { cwd: root, ...git, encoding: "utf8" }).trim();
  execFileSync("git", ["update-index", "--add", "--cacheinfo", "100644", oid, "catalog/stacks/demo/SRC/second.json"],
    { cwd: root, ...git });
  await expect(readCatalogSource(root)).rejects.toThrow(/collision/i);
});

it("bounds stack files before reading their bytes", async () => {
  await track("large.bin");
  await fs.truncate(path.join(stack, "large.bin"), 32 * 1024 * 1024 + 1);
  await expect(readCatalogSource(root)).rejects.toThrow(/limit/i);
});

it("rejects aggregate count and byte overflow", async () => {
  expect(() => checkStackSize("demo", 4096, 128 * 1024 * 1024)).not.toThrow();
  expect(() => checkStackSize("demo", 4097, 1)).toThrow(/limit/i);
  expect(() => checkStackSize("demo", 8, 128 * 1024 * 1024 + 1)).toThrow(/limit/i);
});

it("refuses authored inventories and mismatched stack install paths", async () => {
  const { stacks } = await readCatalogSource(root);
  const entry = {
    path: "catalog/stacks/demo/manifest.json",
    manifest: {
      id: "stack:demo", kind: "stack", name: "Demo", version: "1.0.0", delivery: "remote",
      install: { source: "catalog", path: "catalog/stacks/other" },
    },
  } as const;
  expect(() => withInventories([entry], stacks)).toThrow(/install.path/);
  const manifest = { ...entry.manifest, install: { ...entry.manifest.install, path: "catalog/stacks/demo" },
    inventory: stacks.get("demo")?.inventory };
  expect(() => withInventories([{ ...entry, manifest }], stacks)).toThrow(/authored inventory/);
});

it("excludes untracked manifests, files and host state from the entire compiled catalog", async () => {
  await fs.writeFile(path.join(stack, "host.json"), "{}");
  await fs.mkdir(path.join(root, "catalog/binaries"));
  await fs.writeFile(path.join(root, "catalog/binaries/local.json"), JSON.stringify({ id: "binary:local" }));
  const { hashes, stacks } = await readCatalogSource(root);
  expect(Object.keys(hashes)).toEqual(["catalog/stacks/demo/manifest.json"]);
  expect(stacks.get("demo")?.inventory.files.map(file => file.path)).toEqual(["manifest.json"]);
  const entries = await discoverCatalogPackages(root, hashes);
  expect(entries.map(entry => entry.path)).toEqual(["catalog/stacks/demo/manifest.json"]);
});

it("rejects version-suffixed metadata in tracked compiler input", async () => {
  await track("manifest.v2.json", "{}");
  const { hashes } = await readCatalogSource(root);
  await expect(discoverCatalogPackages(root, hashes)).rejects.toThrow(/version-suffixed/i);
});

it("fails when a manifest changed between hashing and parsing", async () => {
  const { hashes } = await readCatalogSource(root);
  await fs.writeFile(path.join(stack, "manifest.json"), JSON.stringify({ id: "stack:else" }));
  await expect(discoverCatalogPackages(root, hashes)).rejects.toThrow(/changed/i);
});

it("requires a shebang for scripts tracked as executable regardless of checkout mode", async () => {
  await track("bin/demo", "plain text");
  const file = "catalog/stacks/demo/bin/demo";
  execFileSync("git", ["update-index", "--chmod=+x", "--", file], { cwd: root, ...git });
  await expect(readCatalogSource(root)).rejects.toThrow(/shebang/);
  await fs.writeFile(path.join(root, file), "#!/bin/sh\nexit 0\n");
  await track("bin/unlisted", "#!/bin/sh\nexit 0\n");
  await fs.chmod(path.join(stack, "bin/unlisted"), 0o755);
  expect((await readCatalogSource(root)).stacks.get("demo")?.executablePaths).toEqual(["bin/demo"]);
});

it("rejects authored executablePaths even on a stack with no executable files", async () => {
  const { stacks } = await readCatalogSource(root);
  const entry = {
    path: "catalog/stacks/demo/manifest.json",
    manifest: {
      id: "stack:demo", kind: "stack", name: "Demo", version: "1.0.0", delivery: "remote",
      install: { source: "catalog", path: "catalog/stacks/demo" },
      executablePaths: ["manifest.json"],
    },
  } satisfies import("./catalog.js").CatalogPackageFile;
  expect(() => withInventories([entry], stacks)).toThrow(/authored executablePaths/);
});
