# RUDI Registry Schema v2

**Status:** Canonical
**Date:** 2026-08-01

---

## Design Principles

1. **Single acquisition vocabulary** - `source` tells you HOW to get it
2. **Platform overrides** - `platforms` handles OS/arch differences
3. **Explicit delivery policy** - `delivery` tells you distribution model
4. **Verification required** - checksums for downloads, version pins for packages
5. **Everything is a package** - runtimes, binaries, agents share same shape

---

## Locked Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| `delivery:"bundled"` | Future only - means offline/shipped bits | Not yet implemented; all current packages are `remote` or `system` |
| Linux musl (Alpine) | Unsupported | `linux-x64` implies glibc; add musl later if demand |
| Runtimes special? | No, just `kind:"runtime"` | Same install shape as binaries |
| Allow "latest"? | No for downloads, warn for npm/pip | Downloads must pin version |
| Supply chain minimum | sha256 required for downloads | Foreign binaries must verify |

### Canonical Representation

Schema version 2 is stored at unversioned canonical paths. The registry does not
maintain parallel v1/v2 files or generate compatibility manifests. Historical
migration material lives under `docs/archive/`.

---

## Package Types

| Type | Purpose | Location |
|------|---------|----------|
| `runtime` | Language interpreter | `catalog/runtimes/{name}.json` |
| `binary` | CLI tool | `catalog/binaries/{name}.json` |
| `agent` | AI assistant | `catalog/agents/{name}.json` |
| `stack` | MCP server | `catalog/stacks/{name}/manifest.json` |
| `skill` | Reusable skill template | `catalog/skills/{name}/SKILL.md` (legacy flat files remain readable) |
| `prompt` | Legacy prompt template | `catalog/prompts/{name}.md` |

---

## Core Fields

### `id` (required)
```
runtime:node
binary:ffmpeg
binary:vercel
agent:claude
stack:video-editor
skill:rudi-decision-frontier
```

### `kind` (required)
```json
"kind": "runtime" | "binary" | "agent" | "stack" | "skill" | "prompt"
```

### `name` (required)
Human-readable display name.
```json
"name": "FFmpeg"
"name": "Claude Code"
```

### `version` (required)
```json
"version": "7.1.0"        // pinned (required for downloads)
"version": "latest"       // npm/pip only (with warning)
"version": "system"       // system binaries
```

---

## Delivery & Installation

### `delivery` (required)

| Value | Meaning |
|-------|---------|
| `remote` | Fetched from internet at install time |
| `system` | Must exist on system or user installs via OS |
| `bundled` | (Future) Shipped with RUDI installer |

### `install` (required)

```json
"install": {
  "source": "download" | "npm" | "pip" | "system" | "catalog",
  "package": "pkg-name",           // npm/pip only
  "path": "catalog/stacks/...",    // explicit for official stacks
  "platforms": { ... }             // download/system, or overrides
}
```

| Source | Used For | Required Fields |
|--------|----------|-----------------|
| `download` | Tarballs, zips from URLs | `platforms.{key}.url`, `platforms.{key}.checksum`, `platforms.{key}.extract.type` |
| `npm` | npm packages | `package`, optionally `version` |
| `pip` | pip packages | `package`, optionally `version` |
| `system` | Pre-installed or OS package manager | `detect.command`, `installHints` recommended |
| `catalog` | In-repo packages (stacks, skills, prompts) | `path` matching the id for official stacks |

### Catalog Source

Official stacks use `install.source` equal to `catalog` and an explicit
`install.path` of `catalog/stacks/<slug>` for `stack:<slug>`. Stack platform
overrides are unsupported. Bundled skills use `catalog/skills/<slug>`.
The resolver still understands older catalog entries with derived paths.

### Stack file inventory

The compiler adds `inventory` only to official stack objects in the schema
version `"2"` base and platform indexes. Keep it out of authored manifests.
The complete object has exactly two fields, `version` equal to the number
`1` and `files` containing a nonempty array. Each record has exactly three
fields.

| Field | Contract |
| --- | --- |
| `path` | Unique relative POSIX path below the stack folder |
| `size` | Integer byte length of the original file |
| `sha256` | Lowercase SHA-256 digest as 64 hex characters |

Sort by JavaScript code units. Include `manifest.json` unchanged and hash
raw bytes before any install-time normalization. Limit each stack to 4,096
files, 32 MiB per file and 128 MiB total. Portable names use ASCII letters,
digits, underscore, hyphen and dot. Start each segment with a letter, digit
or underscore. Reject trailing dots, device names, case collisions including
directory names, symlinks, traversal, URLs and local state. See
[stack source selection](docs/stack-catalog.md#verification-and-release-identity).

An inventory-aware consumer must verify every entry before replacing the
installed stack. A missing or corrupt file, duplicate entry or unsupported
inventory fails the install. Never retry such a failure as a legacy install.
Older v2 indexes may lack the field during migration. Only explicit bounded
legacy handling applies to those inputs. Publish compatible registry data
before relying on new CLI behavior. Checksums bind bytes to an index and
do not establish publisher identity.

Catalog source must remain portable. Do not publish generated runtime state, local account state, dependency installs, downloaded media, rendered outputs, browser profiles, or private workflow artifacts under `catalog/`. Stack state belongs under `~/.rudi/state/stacks/{stack-id}` by default, and registry checks exclude forbidden stack-local paths such as `node_modules`, `runs`, `downloads`, `tmp`, `.chrome-profiles`, `.test-rudi`, `clips`, `output`, `outputs`, and `composer/public/media`.

At the stack root, reserve `databases.json`, `accounts` and `config.local.json`
for install-local state. Reject those names and their descendants. Reject
private names such as `id_rsa`, `id_ed25519`, `token.json` and `credentials.json`
in any path component. These checks ignore case and apply to both inventory
paths and executable declarations.

### Executable stack scripts

An official stack package may carry `executablePaths` alongside `inventory`.
For example, `"executablePaths": ["bin/launcher", "scripts/start.sh"]`.
The compiler emits this field in all indexes only when the list is nonempty.
It derives membership from Git mode `100755` on inventoried files and
requires a shebang with an absolute interpreter path at the start of each
script. A shebang alone does not grant execution. The three fields of each
inventory file record remain unchanged.

Paths must be unique, relative, strictly sorted in the same order as the
inventory and present in that inventory. Reject non-stack declarations,
missing inventories, empty lists, unknown paths and numeric modes. Never
author either generated field in a manifest. On POSIX, the consumer may
create only the verified listed scripts with mode `0755` subject to umask.
Other files remain nonexecutable. Older indexes may omit the field and
older clients may ignore it.

## Package Lifecycle

Lifecycle metadata is optional so existing schema-v2 consumers remain
compatible. Omission means **unclassified**; it must not be interpreted as
stable or supported.

```json
{
  "lifecycle": {
    "maturity": "experimental",
    "support": "maintenance",
    "deprecation": {
      "announcedAt": "2026-08-02",
      "message": "Use stack:replacement for new installations.",
      "replacementId": "stack:replacement",
      "removalAfter": "2026-11-01"
    }
  }
}
```

- `maturity` is `experimental` or `stable`.
- `support` is `supported`, `maintenance`, or `unsupported`.
- `deprecation`, when present, requires an ISO calendar `announcedAt` date and
  a non-empty migration `message`. `replacementId` must resolve to another
  published package. `removalAfter`, when present, cannot precede
  `announcedAt`.
- `support: "unsupported"` requires deprecation guidance while the package is
  still published.
- Dates are informational contract data. The compiler and CLI never change
  behavior based on the wall clock.
- Retirement is physical removal from the canonical catalog and generated
  public indexes. Retired definitions do not remain as hidden or versioned
  schema-v2 packages.

### Stack classification

Authored stacks use `catalog/stacks/{id}/manifest.json`. Their `meta.category`
must be one of `web`, `code`, `data`, `documents`, `media`, `communication`, or
`agents`, matching the primary operator skill. `meta.tags` requires at least
one `capability:<slug>`; optional `domain:<slug>` and `provider:<slug>` facets
use lowercase kebab-case. Ordinary keywords remain supported. The compiler and
validator enforce authored metadata; legacy readers remain compatible. See
[Stack catalog organization](docs/stack-catalog.md).

### Skill Packages

Author skills in `catalog/skills/{name}/SKILL.md`. Bundles may carry `scripts/`, `references/`, `assets/`, and `agents/openai.yaml`; the complete directory is the install payload. Legacy flat Markdown input remains readable, but the public validator and compiler require canonical folders for authored catalog entries.
During v2 validation and compile, the registry derives:

- `id`: `skill:{name}` from the flat Markdown filename or bundled directory name
- `kind`: `skill`
- `delivery`: `remote`
- `install.source`: `catalog`
- `install.path`: the flat Markdown file path or bundled directory path

Only top-level flat `*.md` files and exact `*/SKILL.md` entries are package entrypoints. Nested Markdown references are payload files, not additional packages. Entry frontmatter must include `name` and `description`; legacy input defaults `version` to `1.0.0` when omitted. Authored catalog skills also require one primitive `category` and at least one `capability:` tag; `domain:` and `provider:` facets are optional. See [Skill catalog organization](docs/skill-catalog.md). Optional `requires.stacks` entries are normalized to canonical `stack:*` package IDs and must resolve to existing v2 stack packages.

Public registry skills must avoid personal, client-specific, machine-specific, or brand-specific defaults. Consumers can edit the installed local copy or layer a private skill on top of the public one.

---

## Platform Keys

### Canonical Format
```
darwin-arm64      macOS Apple Silicon
darwin-x64        macOS Intel
linux-x64         Linux x86_64 (glibc)
linux-arm64       Linux ARM64 (glibc)
win32-x64         Windows x86_64
```

### Fallback Resolution
```
1. darwin-arm64   (exact)
2. darwin         (os only)
3. default        (fallback)
```

### Platform Object
```json
"platforms": {
  "darwin-arm64": {
    "url": "https://...",
    "checksum": { "algo": "sha256", "value": "..." },
    "extract": { "type": "zip", "strip": 0 }
  },
  "linux-x64": { ... },
  "win32-x64": { ... }
}
```

### Platform Override
A platform can override `source` (e.g., system on mac, download on win):

```json
"platforms": {
  "darwin": {
    "source": "system",
    "preinstalled": true
  },
  "win32-x64": {
    "source": "download",
    "url": "https://...",
    "checksum": { "algo": "sha256", "value": "..." },
    "extract": { "type": "zip" }
  }
}
```

---

## Resolution (Precedence Rules)

When resolving a package for installation, the resolver MUST follow these steps:

### 1. Platform Key Resolution
```
1. Try exact match: darwin-arm64
2. Try OS only: darwin
3. Try default: default
4. No download match means the target is unsupported
```

The base index retains every canonical package. Each generated target index
omits unmatched downloads, their aliases and their contribution to total and
per-kind counts. A selected download must supply a usable HTTPS URL without
credentials, a nonzero SHA-256 checksum and a supported `extract.type`.
A malformed selection fails the
build before any index is written. System packages can still override their
source to download on a matching platform.

### 2. Field Merge Order
```
1. Start with top-level fields: delivery, install.source, install.package
2. Find matching platform object from install.platforms
3. Merge platform fields INTO top-level (platform wins on conflict)
4. Effective config = merged result
```

### 3. Override Rules
- If platform defines `source`, it replaces top-level `install.source`
- If platform defines `delivery`, it replaces top-level `delivery`
- `url`, `checksum`, `extract` come from platform (no top-level equivalent)
- `preinstalled` is platform-only

### 4. Example Resolution

Given this manifest:
```json
{
  "delivery": "system",
  "install": {
    "source": "system",
    "platforms": {
      "darwin": { "preinstalled": true },
      "win32-x64": {
        "source": "download",
        "delivery": "remote",
        "url": "https://...",
        "checksum": {...},
        "extract": { "type": "zip" }
      }
    }
  }
}
```

**On darwin-arm64:** effective = `{ source: "system", delivery: "system", preinstalled: true }`
**On win32-x64:** effective = `{ source: "download", delivery: "remote", url: "...", checksum: {...}, extract: { type: "zip" } }`

---

## Verification

### `checksum` (required for downloads)
```json
"checksum": { "algo": "sha256", "value": "e3b0c44..." }
```

### `detect` (required for system, optional for others)
```json
"detect": {
  "command": "ffmpeg -version",
  "expectExitCode": 0
}
```

### `installHints` (for system sources)
```json
"installHints": {
  "brew": "brew install sqlite",
  "apt": "sudo apt install sqlite3",
  "manual": "Download from https://..."
}
```

---

## Binaries

### `bins` (required for binary/runtime/agent)

**Simple:**
```json
"bins": ["ffmpeg", "ffprobe"]
```

**Mapped (when path differs):**
```json
"bins": {
  "ffmpeg": { "path": "ffmpeg-7.1/bin/ffmpeg" },
  "ffprobe": { "path": "ffmpeg-7.1/bin/ffprobe" }
}
```

---

## Authentication

```json
"auth": {
  "required": true,
  "command": "vercel login",
  "instructions": "Log in with your Vercel account"
}
```

---

## Extraction

Each effective download requires an explicit `extract.type`, including
downloads inherited from the top-level source and platform overrides.
Use `raw` for a file needing no unpacking. An absent extraction setting is
invalid even when a lower-priority platform entry would be valid.

```json
"extract": {
  "type": "zip" | "tar.gz" | "tar.xz" | "raw",
  "strip": 0,
  "subdir": "bin"
}
```

---

## Stack-Specific Fields

### `runtime`
```json
"runtime": "node" | "python" | "deno" | "bun"
```

### `requires`
```json
"requires": {
  "binaries": ["ffmpeg"],
  "stacks": ["stack:video-editor"],
  "secrets": [
    {
      "key": "OPENAI_API_KEY",
      "label": "OpenAI API Key",
      "required": true,
      "helpUrl": "https://..."
    }
  ]
}
```

Use `requires.stacks` for skill packages that need one or more stacks to perform their workflow. Stack dependencies are hard requirements; optional workflow recommendations belong under `related.skills`.

### `provides`
```json
"provides": {
  "tools": ["video_trim", "video_speed"]
}
```

### `surface` and `toolSurfaces`

Stack remote-execution eligibility is explicit and fail-closed:

```json
"surface": "both",
"toolSurfaces": {
  "video_trim": "cloud-hosted",
  "video_speed": "local-only"
}
```

Allowed values are `local-only`, `cloud-hosted`, and `both`.

- Omitted `surface` resolves to `local-only`.
- A `local-only` or unclassified stack cannot elevate a tool through an
  override.
- On a `both` stack, an omitted tool override resolves to `local-only`.
- Every `toolSurfaces` key must appear in the same manifest's
  `provides.tools` list.
- The local stdio router continues to expose installed stack tools; these
  fields control hosted eligibility, not local removal.
- Registry eligibility is necessary but not sufficient for hosted execution.
  A hosted service must additionally pin and review an immutable first-party
  adapter and enforce its own exact allowlist and tenant policy.

The connector pilot uses the same exact-tool rule for property reads, Brave search and Calendar list. A client cannot infer permissions, an account, or an execution route from the package alone. Hosting a tool requires a separately reviewed server adapter.

### `related`
```json
"related": {
  "operatorSkill": "skill:rudi-video-editor",
  "skills": [
    "skill:rudi-video-editor",
    "skill:shortform-your-words-script"
  ]
}
```

Every published stack declares one `related.operatorSkill`. This is the primary
host-invokable workflow that operates the stack's tools. The operator must also
appear in `related.skills`, and its skill package must declare the stack in
`requires.stacks`. Catalog validation enforces all three sides of this
relationship.

Use the remaining `related.skills` entries for optional companion workflows. A
stack does not provide skills as MCP tools; it advertises them so agents and
installers can discover the instruction layer that belongs with the execution
layer.

### `mcp`
```json
"mcp": {
  "transport": "stdio",
  "command": "npx",
  "args": ["tsx", "src/index.ts"],
  "env": {},
  "cwd": "."
}
```

---

## Complete Examples

### Runtime (Node.js)

```json
{
  "id": "runtime:node",
  "kind": "runtime",
  "name": "Node.js",
  "version": "20.10.0",

  "delivery": "remote",
  "install": {
    "source": "download",
    "platforms": {
      "darwin-arm64": {
        "url": "https://github.com/learnrudi/registry/releases/.../node-20.10.0-darwin-arm64.tar.gz",
        "checksum": { "algo": "sha256", "value": "..." },
        "extract": { "type": "tar.gz", "strip": 1 }
      },
      "darwin-x64": { "url": "...", "checksum": {...}, "extract": {...} },
      "linux-x64": { "url": "...", "checksum": {...}, "extract": {...} },
      "win32-x64": { "url": "...", "checksum": {...}, "extract": { "type": "zip" } }
    }
  },

  "bins": ["node", "npm", "npx"],
  "detect": { "command": "node --version" }
}
```

### Binary (Download) - FFmpeg

```json
{
  "id": "binary:ffmpeg",
  "kind": "binary",
  "name": "FFmpeg",
  "version": "7.1",

  "delivery": "remote",
  "install": {
    "source": "download",
    "platforms": {
      "darwin-arm64": {
        "url": "https://evermeet.cx/ffmpeg/ffmpeg-7.1.zip",
        "checksum": { "algo": "sha256", "value": "..." },
        "extract": { "type": "zip" }
      },
      "linux-x64": {
        "url": "https://johnvansickle.com/ffmpeg/.../ffmpeg-7.1-amd64-static.tar.xz",
        "checksum": { "algo": "sha256", "value": "..." },
        "extract": { "type": "tar.xz", "strip": 1 }
      },
      "win32-x64": {
        "url": "https://github.com/BtbN/FFmpeg-Builds/.../ffmpeg-win64-gpl.zip",
        "checksum": { "algo": "sha256", "value": "..." },
        "extract": { "type": "zip", "strip": 1 }
      }
    }
  },

  "bins": {
    "ffmpeg": { "path": "ffmpeg" },
    "ffprobe": { "path": "ffprobe" }
  },
  "detect": { "command": "ffmpeg -version" },

  "meta": { "category": "media", "tags": ["video", "audio"] }
}
```

### Binary (npm) - Vercel

```json
{
  "id": "binary:vercel",
  "kind": "binary",
  "name": "Vercel CLI",
  "version": "latest",

  "delivery": "remote",
  "install": {
    "source": "npm",
    "package": "vercel"
  },

  "bins": ["vercel", "vc"],
  "detect": { "command": "vercel --version" },

  "auth": {
    "required": true,
    "command": "vercel login"
  }
}
```

### Binary (pip) - yt-dlp

```json
{
  "id": "binary:yt-dlp",
  "kind": "binary",
  "name": "yt-dlp",
  "version": "latest",

  "delivery": "remote",
  "install": {
    "source": "pip",
    "package": "yt-dlp"
  },

  "bins": ["yt-dlp"],
  "detect": { "command": "yt-dlp --version" }
}
```

### Binary (System with Override) - SQLite

```json
{
  "id": "binary:sqlite",
  "kind": "binary",
  "name": "SQLite",
  "version": "system",

  "delivery": "system",
  "install": {
    "source": "system",
    "platforms": {
      "darwin": {
        "preinstalled": true
      },
      "linux": {
        "preinstalled": false
      },
      "win32-x64": {
        "source": "download",
        "delivery": "remote",
        "url": "https://sqlite.org/2024/sqlite-tools-win-x64-3450000.zip",
        "checksum": { "algo": "sha256", "value": "..." },
        "extract": { "type": "zip" }
      }
    }
  },

  "bins": ["sqlite3"],
  "detect": { "command": "sqlite3 --version" },

  "installHints": {
    "brew": "brew install sqlite",
    "apt": "sudo apt install sqlite3",
    "manual": "Pre-installed on macOS"
  }
}
```

### Agent - Claude

```json
{
  "id": "agent:claude",
  "kind": "agent",
  "name": "Claude Code",
  "version": "system",

  "delivery": "system",
  "install": {
    "source": "system"
  },

  "bins": ["claude"],
  "detect": { "command": "claude --version" },

  "installHints": {
    "manual": "Install or update with Anthropic's supported native installer"
  },

  "auth": {
    "required": true,
    "command": "claude auth login",
    "instructions": "Authenticate with your Anthropic account"
  }
}
```

### Stack - Video Editor

```json
{
  "id": "stack:video-editor",
  "kind": "stack",
  "name": "Video Editor",
  "version": "1.0.0",

  "delivery": "remote",
  "install": {
    "source": "catalog",
    "path": "catalog/stacks/video-editor"
  },

  "runtime": "node",

  "requires": {
    "binaries": ["ffmpeg"],
    "secrets": []
  },

  "provides": {
    "tools": ["video_trim", "video_speed", "video_compress"]
  },

  "related": {
    "skills": ["skill:shortform-your-words-script"]
  },

  "mcp": {
    "transport": "stdio",
    "command": "npx",
    "args": ["tsx", "src/index.ts"]
  },

  "meta": { "category": "media", "icon": "🎬" }
}
```

### Stack - Google AI (with secrets)

```json
{
  "id": "stack:google-ai",
  "kind": "stack",
  "name": "Google AI Suite",
  "version": "1.0.0",

  "delivery": "remote",
  "install": {
    "source": "catalog",
    "path": "catalog/stacks/google-ai"
  },

  "runtime": "node",

  "requires": {
    "binaries": [],
    "secrets": [
      {
        "key": "GOOGLE_AI_API_KEY",
        "label": "Google AI API Key",
        "required": true,
        "helpUrl": "https://makersuite.google.com/app/apikey"
      }
    ]
  },

  "provides": {
    "tools": ["generate_image", "generate_video"]
  },

  "mcp": {
    "transport": "stdio",
    "command": "npx",
    "args": ["tsx", "src/index.ts"]
  }
}
```

---

## Historical Migration

The v1-to-v2 field mapping and superseded layout design are retained only in
`docs/archive/manifest-schema-v2-design.md`. New and updated catalog packages
must use this canonical contract directly.

---

## Validation Rules

Validation applies to the **effective resolved config** (after platform merge):

### By Effective Source

| Effective Source | Required | Recommended |
|------------------|----------|-------------|
| `download` | `url`, `checksum`, `extract.type`, pinned `version` | `detect` |
| `npm` | `package` | `version` (warn if "latest") |
| `pip` | `package` | `version` (warn if "latest") |
| `system` | `detect.command` | `installHints`, `preinstalled` |
| `catalog` | canonical `path` for official stacks | explicit `path` |

### By Kind

| Kind | Required Fields |
|------|-----------------|
| `runtime` | `id`, `kind`, `name`, `version`, `delivery`, `install`, `bins` |
| `binary` | `id`, `kind`, `name`, `version`, `delivery`, `install`, `bins` |
| `agent` | `id`, `kind`, `name`, `version`, `delivery`, `install`, `bins` |
| `stack` | `id`, `kind`, `name`, `version`, `delivery`, `install`, `runtime`, `mcp`, `provides` |
| `skill` | `id`, `kind`, `name`, `version`, `delivery`, `install` |
| `prompt` | `id`, `kind`, `name`, `version`, `delivery`, `install` |

### Conditional Rules

1. **Effective downloads** require a pinned version, HTTPS URL, SHA-256 checksum and supported extraction type.
2. **If effective `source == "system"`**: `detect.command` required
3. **If effective `source in ("npm", "pip")`**: `package` required, warn if `version == "latest"`
4. **If effective `source == "catalog"`**: no checksum required (registry-level integrity)
5. **If `kind == "stack"`**: `runtime` and `mcp` required
6. **All packages**: `name` required (used for display)
7. **If `lifecycle.support == "unsupported"`**: `lifecycle.deprecation` required
8. **If `lifecycle.deprecation.replacementId` is present**: it must reference another published package
9. **If `kind == "agent"`**: `version`, `delivery`, and `install.source` must all be `"system"`; `detect` and actionable `installHints` are required

---

## Current Limitations

- `linux-*-musl` (Alpine) - document as unsupported
- `delivery: "bundled"` - future enhancement
- Custom registries - use defaults only
- Signature verification - future enhancement
