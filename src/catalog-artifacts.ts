export const CATALOG_PACKAGE_ARTIFACT_EXCLUDES = [
  "!catalog/stacks/**/node_modules/**",
  "!catalog/stacks/**/runs/**",
  "!catalog/stacks/**/downloads/**",
  "!catalog/stacks/**/tmp/**",
  "!catalog/stacks/**/.chrome-profiles/**",
  "!catalog/stacks/**/.test-rudi/**",
  "!catalog/stacks/**/clips/**",
  "!catalog/stacks/**/output/**",
  "!catalog/stacks/**/outputs/**",
  "!catalog/stacks/**/composer/public/media/**",
  "!catalog/skills/**/node_modules/**",
  "!catalog/skills/**/runs/**",
  "!catalog/skills/**/output/**",
  "!catalog/skills/**/outputs/**",
  "!catalog/**/.DS_Store",
];

const FORBIDDEN_CATALOG_ARTIFACT_PATTERNS = [
  /^catalog\/stacks\/[^/]+\/node_modules(?:\/|$)/,
  /^catalog\/stacks\/[^/]+\/runs(?:\/|$)/,
  /^catalog\/stacks\/[^/]+\/downloads(?:\/|$)/,
  /^catalog\/stacks\/[^/]+\/tmp(?:\/|$)/,
  /^catalog\/stacks\/[^/]+\/\.chrome-profiles(?:\/|$)/,
  /^catalog\/stacks\/[^/]+\/\.test-rudi(?:\/|$)/,
  /^catalog\/stacks\/[^/]+\/clips(?:\/|$)/,
  /^catalog\/stacks\/[^/]+\/output(?:\/|$)/,
  /^catalog\/stacks\/[^/]+\/outputs(?:\/|$)/,
  /^catalog\/stacks\/[^/]+\/composer\/public\/media(?:\/|$)/,
  /^catalog\/skills\/[^/]+\/node_modules(?:\/|$)/,
  /^catalog\/skills\/[^/]+\/runs(?:\/|$)/,
  /^catalog\/skills\/[^/]+\/output(?:\/|$)/,
  /^catalog\/skills\/[^/]+\/outputs(?:\/|$)/,
  /^catalog\/.*\/\.DS_Store$/,
];

export function normalizeCatalogPath(filePath: string): string {
  return filePath.replace(/\\/g, "/");
}

// Reserve these names only at the stack root, including their descendants.
const STACK_STATE = /^(?:accounts|databases\.json|config\.local\.json)(?:\/|$)/i;

export function isForbiddenCatalogArtifact(filePath: string): boolean {
  const normalized = normalizeCatalogPath(filePath);
  const stackPath = /^catalog\/stacks\/[^/]+\/(.+)$/.exec(normalized);
  if (stackPath && STACK_STATE.test(stackPath[1])) return true;
  return FORBIDDEN_CATALOG_ARTIFACT_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function isForbiddenSecretFile(filePath: string): boolean {
  return normalizeCatalogPath(filePath).toLowerCase().split("/").some(isSecretName);
}

const SECRET_NAMES = new Set(["credentials.json", "token.json", "state.json", "secrets.json", "id_rsa", "id_ed25519"]);

function isSecretName(base: string): boolean {
  if (base === ".env.example") return false;
  if (base === ".env" || base.startsWith(".env.")) return true;
  if (SECRET_NAMES.has(base)) return true;
  if (/^client_secret.*\.json$/.test(base)) return true;
  return /\.(pem|key|p12|pfx)$/.test(base);
}

// Only reviewed authoring metadata can be hidden. It remains in the catalog
// provenance tree but never becomes part of an installed stack.
const AUTHORING = new Set([
  ".gitignore", ".stackignore", ".gitkeep", ".debt-scan.json", ".env.example",
  ".claude-plugin", ".mcp.json",
]);
const LOCAL = /^(?:node_modules|dist|build|coverage|runs|downloads|tmp|clips|outputs?|__pycache__|venv|cache|logs?)$/i;
const DEVICE = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;

export function isLocalArtifact(file: string): boolean {
  return isForbiddenSecretFile(file) || /(?:^|\/)composer\/public\/media\//i.test(file)
    || /\.(?:log|db|sqlite3?|pyc|tsbuildinfo)(?:\/|$)/i.test(file);
}

export function isPortableStackPath(file: string, source: "catalog" | "inventory" = "inventory"): boolean {
  if (source === "catalog" ? isForbiddenCatalogArtifact(file) : STACK_STATE.test(file)) return false;
  return !isLocalArtifact(file) && file.split("/").every(part =>
    (source === "catalog" && AUTHORING.has(part)) ||
    (/^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/.test(part) && !part.endsWith(".")
      && part.length <= 255 && !DEVICE.test(part) && !LOCAL.test(part))
  );
}
