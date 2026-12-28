# RUDI Registry

Official registry of MCP stacks, binaries, agents, runtimes, and skills for the
RUDI CLI. The catalog uses schema version 2 with unversioned canonical paths.

## RUDI Workspace

[Workspace](catalog/stacks/rudi-projects/README.md) distributes the local
editor, CLI and MCP tools under `stack:rudi-projects`. The primary
[Workspace skill](catalog/skills/rudi-workforce/SKILL.md) routes authorized
requests to the initiative, manager and reporting skills. See the
[tool reference](catalog/stacks/rudi-projects/src/cli-mcp.md) and
[worker definitions](catalog/workers/README.md). Cloudflare hosting is
maintained in the [application repository](https://github.com/learnrudi/rudi-projects).

## Package Types

| Type | Description | Canonical source |
|------|-------------|------------------|
| Stack | MCP servers with tools | `catalog/stacks/{id}/manifest.json` |
| Binary | Standalone binaries and CLIs | `catalog/binaries/{id}.json` |
| Agent | AI coding assistants | `catalog/agents/{id}.json` |
| Runtime | Language interpreters | `catalog/runtimes/{id}.json` |
| Skill | Reusable agent workflows | `catalog/skills/{id}/SKILL.md` |

[Workers](catalog/workers/README.md) compose goals, processes, stacks and skills,
context, operating boundaries, and completion criteria. The workers authoring
area currently contains manually loaded Markdown definitions and a synthetic
Client Meeting Update example; it is not an installable package type.

`index.json` is the single generated package index. Do not add parallel
version-suffixed files or directories; the schema version belongs inside the
document, not in its path.

## Usage

```bash
rudi search whisper
rudi install whisper
rudi install ffmpeg
rudi list
```

## Repository Structure

```text
index.json                    # Generated schema-v2 package index
catalog/
├── stacks/{id}/
│   ├── manifest.json         # Canonical stack metadata
│   └── src/, node/, python/  # Stack implementation
├── skills/                   # Same-ID skill folders
├── workers/                  # Markdown worker definitions; authoring only
├── binaries/{id}.json        # Canonical binary metadata
├── agents/{id}.json          # Canonical agent metadata
└── runtimes/{id}.json        # Canonical runtime metadata
dist/                         # Generated indexes, hashes, and release metadata
```

Edit catalog manifests and skill sources by hand, then regenerate the index:

```bash
npm run indexes:sync
npm run indexes:check
```

## Creating a Stack

1. Create `catalog/stacks/{stack-id}/`.
2. Add `catalog/stacks/{stack-id}/manifest.json`.
3. Add the MCP implementation and focused tests.
4. Run the required checks below.

Minimal manifest:

```json
{
  "id": "stack:my-stack",
  "kind": "stack",
  "name": "My Stack",
  "version": "1.0.0",
  "lifecycle": {
    "maturity": "experimental",
    "support": "supported"
  },
  "delivery": "remote",
  "install": {
    "source": "catalog",
    "path": "catalog/stacks/my-stack"
  },
  "runtime": "node",
  "surface": "local-only",
  "requires": {
    "binaries": [],
    "secrets": [
      { "key": "MY_API_KEY", "label": "API key", "required": true }
    ]
  },
  "provides": { "tools": ["my_tool"] },
  "related": {
    "operatorSkill": "skill:my-stack",
    "skills": ["skill:my-stack"]
  },
  "mcp": {
    "transport": "stdio",
    "command": "node",
    "args": ["src/index.js"]
  },
  "meta": {
    "description": "What the stack does",
    "author": "Your Name",
    "license": "MIT",
    "category": "data",
    "tags": ["example", "capability:query"]
  }
}
```

Every stack must have one primary operator skill. Add its standalone catalog
skill, declare the stack in that skill's `requires.stacks`, set
`related.operatorSkill`, and include the same ID in `related.skills`. Additional
`related.skills` entries are optional companion workflows. `provides.tools` is
only for MCP tools exposed by the stack.

Stacks share the seven primitive categories and capability/domain/provider tags
with their primary operators. See [Stack catalog organization](docs/stack-catalog.md)
for naming, discovery, verification and reproducible index checks.

`surface` classifies hosted eligibility as `local-only`, `cloud-hosted`, or
`both`; omission fails closed to `local-only`. A `both` stack uses exact
`toolSurfaces` overrides to opt individual tools into hosted execution. See
[SCHEMA.md](SCHEMA.md#surface-and-toolsurfaces) for the no-elevation and
allowlist rules.

`lifecycle` is optional and omission means unclassified. Do not claim
`stable` or `supported` without evidence. Deprecated packages carry an
announcement date and migration message; retired packages are removed from the
canonical catalog rather than left as installable placeholders. See
[SCHEMA.md](SCHEMA.md#package-lifecycle).

## Creating a Skill

Author each skill in `catalog/skills/{skill-id}/SKILL.md`. Legacy flat files
remain readable for compatibility. Bundles may include `scripts/`,
`references/`, and `assets/`. Catalog packages must be portable: personal paths,
client state, account data, and brand-specific defaults belong in local/private
skills or `~/.rudi` state.

An operator skill translates user intent into actual stack tool calls. It must
name its required stack in frontmatter, use the live MCP tool schema as the
parameter authority, define mutation confirmation and failure behavior, and
verify externally visible changes when the stack supports a read-back.

Keep entrypoints concise. Place detailed procedures in the owning bundle’s
references and include a complete picker description. See [native names,
Codex discovery and migration](docs/skill-catalog.md#what-codex-reads) before
changing public IDs or adopting optional aliases.

## Adding a Binary, Runtime, or Agent

Create one JSON manifest in the matching unversioned directory. Downloaded
artifacts require a pinned version, HTTPS URL, supported extraction type, and a
SHA-256 checksum for every platform. See [SCHEMA.md](SCHEMA.md) for the complete
contract.

## Discovering Inventory

Do not maintain a hardcoded package list in documentation. Generate the current
inventory from the canonical index:

```bash
node -e "const i=require('./index.json'); console.log(Object.keys(i.packages).join('\\n'))"
```

## Required Checks

### Runtime compatibility

Catalog runtimes and consuming applications have independent release contracts.
Read `catalog/runtimes/node.json` and the consumer's declared `engines` before
selecting an execution runtime; a validated catalog download is not application
compatibility proof.

The default [Node manifest](catalog/runtimes/node.json) selects 24.24.0 for
Darwin and Linux on arm64 and x64. It meets the CLI's Node 24 floor of 24.22.
The separate versioned Node 20 package remains available to its own consumers.
The [upstream checksums](https://nodejs.org/dist/v24.24.0/SHASUMS256.txt)
cover all four archives. This change leaves already installed runtimes alone.

### Stack delivery

Each official stack in the base and target indexes carries an
[inventory of original files](SCHEMA.md#stack-file-inventory).
Build in a Git checkout. Review and track new catalog paths before running
`indexes:sync`. Use `release:verify` to compare the indexes with the catalog
and the bytes and [script permissions](SCHEMA.md#executable-stack-scripts)
inside a real npm archive. See the
[stack release guide](docs/stack-catalog.md#verification-and-release-identity).

### Repository verification

```bash
npm run typecheck
npm test
npm run validate
npm run indexes:sync
npm run indexes:check
npm run catalog:clean:check
npm run stacks:verify -- --changed-from origin/main --prepare
npm run debt:scan
npm run build
npm run release:verify
npm pack --dry-run --json
```

### Continuous integration

[Registry CI](.github/workflows/registry.yml) runs for every pull request to
`main` and every push to `main`, including documentation-only changes, and can
also be dispatched manually. It runs strict type checking, tests, build, provenance, readiness,
index, catalog, changed-stack, debt and package checks.
Ubuntu 22.04 runs the full verification job to preserve nested native sandbox
qualification. The manifest-validation matrix covers Ubuntu, macOS and Windows;
all matrix jobs are allowed to finish even when another platform fails. All three
CI execution paths (full verification, artifact-only Release and the validation
matrix) use Node 24 LTS. This CI runtime choice does not change the catalog's
runtime definitions or consumer engine requirements.

The full Ubuntu 22.04 job additionally runs
`npm run stacks:verify -- --stack stack:web-export --prepare` unconditionally.
This selects the Web Export package verification hook even when no catalog
stack changed. The earlier root-only CI pass did not execute that hook and
does not qualify its nested native browser sandbox. This new step must pass
on the final hosted revision with both sandboxes intact.

The accepted-main pinned Node 24 setup immediately before changed-stack
verification is retained, including its Microsoft 365 extraction compatibility
requirement. It runs before both changed-stack selection and the unconditional
Web Export hook. Importing accepted catalog source does not authorize provider
access, package deployment or database migrations.

The stable branch-protection check name is **`Registry CI required`**. It runs
with `always()` and requires `success` from both the full verification job and
the complete platform-validation matrix. Failure, cancellation, skipped jobs
or absent result values fail the gate. Configure the required-check setting
separately when enabling branch protection.

The source-free `delivery-binding` job runs before full verification and the
platform matrix. It validates provider repository/PR/head/base/merge/run/attempt
identity and records schema-v2 metadata with an opaque GitHub job-specific JWT
for audience `urn:rudi:platform-delivery:ci-proof`. Only metadata has job-local
`id-token: write`; all original jobs retain their previous permissions without
token minting. Redirects are prohibited, output is immutable, and its own log
records artifact ID/digest custody markers. Non-PR events succeed without an
identity request or artifact, preserving main/manual verification.

The canonical corrected [`rudi-system`](https://github.com/learnrudi/rudi-system)
producer has focused source approval; consumer-wide review, controller crypto,
final hosted custody and native Web Export qualification remain pending. This
source does not activate automatic live behavior or exchange cloud tokens.
Exact producer provenance and limits are in the
[binding compliance record](docs/swe-compliance/2026-10-21-platform-delivery-binding.md).

The push-only `Release` job builds and uploads release artifacts and is excluded
from the required gate because it does not run on PRs. Registry publication
remains a separate manual action; this CI change grants no deployment or live
host adoption authority. Local proof and hosted-run limits are in the
[CI compliance record](docs/swe-compliance/2026-10-21-platform-ci.md).

### Verification process cleanup

Stack verification signals only its detached subprocess group. On macOS,
`EPERM` can describe an exited-only group awaiting reaping. The verifier
reclassifies that signal result only when a bounded, shell-free `/bin/ps`
inspection proves the group absent or every listed member is a zombie with
the exact requested group ID and the current user's UID. The query has a
one-second timeout and a 64 KiB output limit. Live members, mismatched identity,
unknown output or inspection failure preserve the cleanup error. Other
platforms retain their original signal handling; no single-PID fallback or
sandbox bypass is used.

## URLs

- Index: `https://raw.githubusercontent.com/learnrudi/registry/main/index.json`
- Catalog stacks: `https://raw.githubusercontent.com/learnrudi/registry/main/catalog/stacks/{id}/`
- Binary releases: `https://github.com/learnrudi/registry/releases/download/{tag}/{name}`

## Security

Never commit API keys, credentials, tokens, account state, downloaded media, or
runtime output. Stacks declare secret names in `manifest.json`; secret values are
stored locally through RUDI and are never part of the registry.

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution and isolated-install
guidance.

## License

MIT

Skill category, naming, facet and dependency conventions are defined in
[Skill catalog organization](docs/skill-catalog.md).

[Organization context skills](docs/organization-context-skills.md) provide
portable business-domain entrypoints and a local source-map template, with
organization records and provider access kept outside the public packages.

Documentation ownership and the review requirements are in
[AGENTS.md](AGENTS.md#documentation-maintenance).
