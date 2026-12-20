import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {lstat, mkdir, readFile, writeFile} from "node:fs/promises";
import {dirname, join} from "node:path";

const prefix = "catalog/stacks/";
const manifestPath = /^catalog\/stacks\/([a-z0-9][a-z0-9_-]*)\/manifest\.json$/;

function safePath(relative) {
  return typeof relative === "string" && relative.split("/").every(
    part => /^[A-Za-z0-9_.@+-][A-Za-z0-9_.@+ -]*$/.test(part)
      && part !== "." && part !== ".." && !part.endsWith(".") && !part.endsWith(" "),
  );
}

export function trackedCatalog(root, extra) {
  const paths = execFileSync("git", ["ls-files", "-z", "--", prefix], {
    cwd: root, encoding: "utf8", maxBuffer: 8 * 1024 * 1024,
  }).split("\0").filter(Boolean);
  const stacks = [...new Set(paths.map(file => file.match(manifestPath)?.[1]).filter(Boolean))].sort();
  for (const file of extra) {
    assert.ok(file.startsWith(prefix) && safePath(file), "Unsafe explicit package file: " + file);
    assert.ok(stacks.includes(file.slice(prefix.length).split("/")[0]), "Unknown stack: " + file);
  }
  return {stacks, paths: [...new Set([...paths, ...extra])]};
}

async function readRegular(root, relative, expectedSize) {
  assert.ok(safePath(relative), "Unsafe package path: " + relative);
  const segments = relative.split("/");
  let target = root;
  for (const [index, segment] of segments.entries()) {
    target = join(target, segment);
    const stat = await lstat(target);
    assert.ok(index + 1 === segments.length ? stat.isFile() : stat.isDirectory(),
      "Expected a regular file with real parent directories: " + relative);
  }
  const stat = await lstat(target);
  if (expectedSize !== undefined) assert.equal(stat.size, expectedSize, relative + " source size");
  return {bytes: await readFile(target), mode: stat.mode & 0o777};
}

function inventoryFiles(inventory, slug) {
  assert.equal(inventory?.version, 1, slug + " inventory version");
  const files = inventory.files;
  assert.ok(Array.isArray(files) && files.length > 0 && files.length <= 4096, "Invalid inventory size");
  const paths = new Set();
  let previous = "";
  let total = 0;
  for (const record of files) {
    assert.deepEqual(Object.keys(record ?? {}).sort(), ["path", "sha256", "size"], "Unexpected inventory fields");
    const {path, size, sha256} = record;
    assert.ok(safePath(path) && path > previous && !paths.has(path.toLowerCase()), "Invalid inventory path: " + path);
    assert.ok(Number.isSafeInteger(size) && size >= 0 && size <= 32 * 1024 ** 2, "Invalid size: " + path);
    assert.match(sha256, /^[a-f0-9]{64}$/);
    total += size;
    previous = path;
    paths.add(path.toLowerCase());
  }
  assert.ok(paths.has("manifest.json") && total <= 128 * 1024 ** 2, "Incomplete or oversized inventory");
  return files;
}

function declaredScripts(pkg, records) {
  if (!pkg || !Object.hasOwn(pkg, "executablePaths")) return new Set();
  const paths = pkg.executablePaths;
  assert.ok(pkg.kind === "stack" && Array.isArray(paths) && paths.length > 0
    && paths.length <= records.length, "Invalid executablePaths");
  const scripts = new Set(paths);
  // Inventory order is strict. Comparing the subset also rejects unknown,
  // repeated or out-of-order declarations before any files are copied.
  assert.deepEqual(records.map(record => record.path).filter(path => scripts.has(path)),
    paths, "Invalid executablePaths");
  return scripts;
}

export async function installPayload({root, cwd, slug, paths, index, legacy}) {
  const directory = prefix + slug + "/";
  const records = index
    ? inventoryFiles(index.packages["stack:" + slug]?.inventory, slug)
    : paths.filter(file => file.startsWith(directory)).map(file => ({path: file.slice(directory.length)}));
  const scripts = declaredScripts(index?.packages["stack:" + slug], records);
  let files = 0;
  let bytes = 0;
  const binary = [];
  for (const record of records) {
    const relative = record.path;
    if (legacy && !relative.startsWith("src/") && !["manifest.json", "package.json", "package-lock.json"].includes(relative)) continue;
    let file;
    try {
      file = await readRegular(root, directory + relative, index ? record.size : undefined);
    } catch (error) {
      // A tracked file moved in this uncommitted candidate may be absent.
      if (!index && error.code === "ENOENT") continue;
      throw error;
    }
    if (index) {
      assert.equal(file.bytes.length, record.size, relative + " delivered size");
      assert.equal(createHash("sha256").update(file.bytes).digest("hex"), record.sha256, relative + " delivered SHA-256");
    }
    if (scripts.has(relative)) {
      assert.match(file.bytes.toString("latin1", 0, 256), /^#![ \t]*\/[^\s\0]+/,
        "Executable requires a shebang: " + relative);
    }
    const destination = join(cwd, relative);
    await mkdir(dirname(destination), {recursive: true});
    const installedMode = scripts.has(relative) && process.platform !== "win32" ? 0o755 : 0o644;
    await writeFile(destination, file.bytes, {mode: index ? installedMode : file.mode, flag: "wx"});
    if (relative.endsWith(".png")) {
      assert.equal(file.bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", relative);
      binary.push({path: relative, size: file.bytes.length, sha256: createHash("sha256").update(file.bytes).digest("hex")});
    }
    files++;
    bytes += file.bytes.length;
  }
  return {files, bytes, binary};
}
