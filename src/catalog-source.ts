import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

import { isLocalArtifact, isPortableStackPath } from "./catalog-artifacts.js";
import { assertStackLocation, type CatalogPackageFile } from "./catalog.js";
import type { StackInventory } from "./resolver.js";

function assertSafePath(file: string): void {
  const unsafe = file.startsWith("catalog/stacks/")
    ? !isPortableStackPath(file, "catalog")
    : isLocalArtifact(file);
  if (unsafe) throw new Error("Unsafe catalog path: " + file);
}

async function regularFile(root: string, file: string, directories: Set<string>) {
  let directory = root;
  for (const part of file.split("/").slice(0, -1)) {
    directory = path.join(directory, part);
    if (directories.has(directory)) continue;
    if (!(await fs.lstat(directory)).isDirectory()) {
      throw new Error("Invalid catalog directory or symlink: " + file);
    }
    directories.add(directory);
  }
  const stat = await fs.lstat(path.join(root, file));
  if (!stat.isFile()) throw new Error("Invalid catalog file or symlink: " + file);
  return stat;
}

export function checkStackSize(slug: string, count: number, total: number): void {
  if (count > 4096 || total > 128 * 1024 * 1024) {
    throw new Error("Stack inventory limit exceeded: " + slug);
  }
}

interface StackPayload {
  inventory: StackInventory;
  executablePaths?: string[];
}

export async function readCatalogSource(root: string) {
  const tracked = execFileSync("git", ["ls-files", "--stage", "-z", "--", "catalog"], {
    cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024,
  });
  const hashes: Record<string, string> = {};
  const totals = new Map<string, number>();
  const stacks = new Map<string, StackPayload>();
  const directories = new Set<string>();
  const executable = new Set<string>();
  const files = tracked.split("\0").filter(Boolean).map(record => {
    const match = /^(100644|100755) [a-f0-9]+ 0\t([^\r\n]+)$/.exec(record);
    if (!match) throw new Error("Invalid Git catalog entry (symlink, conflict or non-file)");
    const [, mode, file] = match;
    if (mode === "100755") executable.add(file);
    return file;
  });
  const spellings = new Map<string, string>();
  for (const file of files) {
    assertSafePath(file);
    let prefix = "";
    for (const segment of file.split("/")) {
      prefix += "/" + segment;
      const key = prefix.toLowerCase();
      if (spellings.has(key) && spellings.get(key) !== prefix) {
        throw new Error("Catalog path case collision: " + file);
      }
      spellings.set(key, prefix);
    }
  }
  for (const file of files.sort()) {
    const { size } = await regularFile(root, file, directories);
    if (file.startsWith("catalog/stacks/") && size > 32 * 1024 * 1024) {
      throw new Error("Stack file size limit exceeded: " + file);
    }
    const match = /^catalog\/stacks\/([^/]+)\/(.+)$/.exec(file);
    if (match && !file.includes("/.")) {
      const slug = match[1];
      const total = (totals.get(slug) ?? 0) + size;
      checkStackSize(slug, (stacks.get(slug)?.inventory.files.length ?? 0) + 1, total);
      totals.set(slug, total);
    }
    const bytes = await fs.readFile(path.join(root, file));
    if (bytes.length !== size) throw new Error("Incomplete catalog read: " + file);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    hashes[file] = sha256;
    if (!match || file.includes("/.")) continue;
    const [, slug, relative] = match;
    const payload: StackPayload = stacks.get(slug) ?? { inventory: { version: 1, files: [] } };
    payload.inventory.files.push({ path: relative, size: bytes.length, sha256 });
    // The sorted Git file list controls membership and mode, even on non-POSIX checkouts.
    if (executable.has(file)) {
      if (!/^#![ \t]*\/[^\s\0]+/.test(bytes.toString("latin1", 0, 256))) {
        throw new Error("Executable stack file requires a shebang: " + file);
      }
      (payload.executablePaths ??= []).push(relative);
    }
    stacks.set(slug, payload);
  }
  return { hashes, stacks };
}

export function withInventories(entries: CatalogPackageFile[], stacks: Map<string, StackPayload>) {
  const pending = new Set(stacks.keys());
  const result = entries.map(entry => {
    const { manifest } = entry;
    if (Object.hasOwn(manifest, "inventory")) throw new Error("Unexpected authored inventory: " + entry.path);
    if (Object.hasOwn(manifest, "executablePaths")) {
      throw new Error("Unexpected authored executablePaths: " + entry.path);
    }
    if (manifest.kind !== "stack") return entry;
    const slug = assertStackLocation(entry);
    pending.delete(slug);
    const payload = stacks.get(slug);
    if (!payload?.inventory.files.some(file => file.path === "manifest.json")) {
      throw new Error(`Missing tracked manifest for ${manifest.id}`);
    }
    return { ...entry, manifest: { ...manifest, ...payload } };
  });
  if (pending.size) throw new Error("Missing stack manifest: " + [...pending].join(", "));
  return result;
}
