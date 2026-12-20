# Contributing to RUDI Registry

Catalog manifests and skill sources are the hand-maintained source of truth.
`index.json` is generated from them; never edit it directly. Canonical paths are
unversioned even though the documents use schema version 2.

## Setup

Use Git and Node.js 24.24.0 with its bundled npm to reproduce the registry checks.
CLI smoke tests also require the RUDI CLI.

```bash
git clone https://github.com/learnrudi/registry.git
cd registry
npm install
```

## Adding a Stack

1. Create `catalog/stacks/{stack-id}/`.
2. Add the canonical `manifest.json`.
3. Add MCP source under `src/`, `node/`, or `python/`, following nearby package
   conventions.
4. Add a primary operator skill under `catalog/skills/`. Set the manifest's
   `related.operatorSkill`, include it in `related.skills`, and declare the
   stack in the skill's `requires.stacks` frontmatter.
5. Add focused tests for the exposed behavior and the stack-local verification
   entrypoint described below.
6. Run the validation and generation gates below.
7. Test installation with an isolated RUDI home and local registry checkout.

The manifest must identify the package as `stack:{stack-id}`, use
`kind:"stack"`, declare `install.source:"catalog"` and the exact path
`catalog/stacks/<id>`, expose real MCP tools, and
list all required binaries and secret names. See [SCHEMA.md](SCHEMA.md) for the
complete shape.

For a directly executable script, include a shebang and verify that
`git ls-files --stage -- <path>` reports `100755`. Leave other files at
`100644`. Never add `executablePaths` to a manifest. The
[compiler and release checks](SCHEMA.md#executable-stack-scripts) enforce
the executable list and npm archive permissions.

The operator skill is part of the stack contract, not an optional example. It
must tell an agent when to use the stack, use real manifest-declared tools,
validate tool results, obtain confirmation before destructive or externally
visible actions, and define verification and partial-failure behavior. Optional
cross-stack recipes remain companion entries in `related.skills`.

Lifecycle metadata is a public compatibility promise. Omit it when the package
has not been classified. Use `experimental` or `stable` for maturity and
`supported`, `maintenance`, or `unsupported` for support. Deprecation requires
an actionable message and announcement date; replacement IDs must resolve.
Dates communicate policy but never cause automatic wall-clock removal. Retire
a package by deleting its canonical catalog source and regenerating the index.
Never publish a manifest for an implementation that does not exist.

Never hardcode secrets or commit `.env`, credentials, browser profiles, user
state, downloads, rendered outputs, dependency folders, or runtime artifacts.
Check the [reserved path names](SCHEMA.md#stack-file-inventory) before
adding nested assets or fixtures.

### Stack verification contract

Every changed official stack must expose one non-interactive, offline
verification entrypoint:

- Node stacks define a non-empty `scripts.verify` in their stack-local
  `package.json` and commit `package-lock.json` whenever dependencies exist.
- Python stacks provide `verify.py`; dependency preparation uses the
  stack-local `requirements.txt` inside a temporary virtual environment.
- Local MCP implementations verify their build/import, focused behavior, and
  manifest-declared tool surface. Hosted MCP bridges verify their pinned local
  adapter contract without contacting the provider.

Verification must not require credentials, paid calls, or live provider
access. The registry runner removes token/provider variables, supplies an
isolated home, disables Python bytecode writes, and invokes commands without a
shell at the runner boundary. macOS requires `sandbox-exec`; Linux requires
`bubblewrap` and usable user namespaces. Other platforms fail closed. Run the
runner from a dedicated checkout: it exposes that checkout read-only except for
the selected stack, plus a writable temporary home. Dependency downloads during
`--prepare` have network access; package preparation hooks and verification do
not. Direct Playwright dependencies receive Chromium provisioning into the
session browser cache before those offline hooks. Running `npm run verify` directly bypasses these controls. Existing oversized stack source modules are also
held to the line counts in `.stack-debt-baseline.json`; they may shrink, but
growth requires decomposition rather than raising the baseline casually. Run a
selected stack or the changed set with:

```bash
npm run stacks:verify -- --stack stack:my-stack --prepare
npm run stacks:verify -- --changed-from origin/main --prepare
```

Each command has a ten-minute deadline. The runner sends termination signals to
its detached process group and reports cleanup errors without treating denied
signals as success. On Linux, Bubblewrap's launcher may exit before its PID
namespace finishes shutting down. The runner uses Bubblewrap's private metadata
pipe and the host's `/proc` to wait for the namespace init to terminate, including
after a timeout, before returning the command result. This observation has a
separate five-second bound; missing/invalid metadata, unreadable process state,
or a still-live sandbox produces an explicit cleanup failure. Linux verification
therefore requires readable `/proc` in the runner's PID namespace as well as
working Bubblewrap isolation.
An absent procfs entry is checked independently with a signal-0 existence probe
(which delivers no signal); hidden processes and denied probes fail closed.

## Adding a Binary, Runtime, or Agent

Create its only manifest in the matching canonical directory:

- `catalog/binaries/{id}.json`
- `catalog/runtimes/{id}.json`
- `catalog/agents/{id}.json`

Downloaded artifacts require a pinned version, HTTPS URL, supported extraction
type, and SHA-256 checksum for every platform. System packages require
`detect.command`; npm/pip packages require `install.package`.

## Adding a Skill

Use one same-ID folder rooted at
`catalog/skills/{id}/SKILL.md`. Include portable YAML frontmatter with at least
`name` and `description`. Keep personal, client-specific, brand-specific, and
machine-specific workflow state out of public packages.

When the skill is a stack operator, add `requires.stacks` and keep the
relationship reciprocal through the stack's `related.operatorSkill` and
`related.skills` fields.

Unsupported package ideas belong under `docs/proposals/`, not `catalog/`.
The documented exception is the [workers authoring area](catalog/workers/README.md):
portable Markdown definitions and explicitly synthetic teaching examples may
live there without manifests. This does not make workers installable or include
them in package discovery or release payloads. See [worker status](docs/proposals/workers.md).

## Required Checks

Build from Git with the reviewed catalog files tracked. The compiler uses
Git for membership and the checked-out files for bytes. Add new files and
record renames and deletions in the Git index before regeneration. Keep generated
output, dependencies and private state outside the catalog. See the
[stack inventory contract](SCHEMA.md#stack-file-inventory).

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

`indexes:sync` rebuilds the single root `index.json` and generated `dist/`
artifacts. Include generated changes in the same pull request. CI first checks
the committed index, then runs `indexes:sync` and rejects any tracked index
drift. This keeps missing generated changes visible while recording actual
regeneration in the current revision’s CI evidence.

`debt:scan` runs the repository's deterministic architecture checks against the
registry kernel. Error findings block CI; warning findings must be fixed when in
scope or documented as accepted debt.

`release:verify` checks the provenance hashes, regenerates the expected
catalog hash tree and all six indexes in memory, and compares them with the
root and distribution files. It reads a real npm tarball in a temporary
directory and rejects missing, changed or extra stack payloads. Normal
`npm pack` runs this gate through `prepack`. Build and sync first. If a new
asset type fails packaging, extend the root `files` allowlist and test the
archive. Keep package checks ahead of dependency preparation on clean builds.

For local CLI smoke tests, isolate all installed state:

```bash
RUDI_HOME="$(mktemp -d)" \
USE_LOCAL_REGISTRY=true \
RUDI_REGISTRY_ROOT="$PWD" \
rudi search my-stack
```

## Pull Requests

For scoped automated source delivery, see the
[Registry source review and delivery guide](docs/registry-source-delivery.md).

- Keep one concern per change.
- Describe user-visible behavior, validation performed, and known gaps.
- Review the [documentation ownership map](AGENTS.md#documentation-maintenance)
  and complete the PR template. Update the affected current guide/operator
  references, or explain why the change does not affect documented behavior.
- Check compatibility against the consuming package's source/release, including
  runtime requirements. Catalog validation alone does not prove that consumer
  can execute the selected runtime.
- Add or update tests for install, resolution, and failure behavior.
- Never mix catalog source with local generated/runtime state.
- Do not add packages to `index.json` manually.

By contributing, you agree that your contribution is licensed under the MIT
License.

Skill category, naming, facet and dependency conventions are defined in
[Skill catalog organization](docs/skill-catalog.md).

Native Chromium verification currently fails closed under the macOS runner:
Chromium attempts to apply an inner sandbox that macOS disallows inside the
outer sandbox. Browser provisioning can succeed, but it does not establish
rendering compatibility. Run those verification contracts in a separately
validated Linux sandbox or VM; do not disable Chromium's sandbox or bypass the
registry runner. Linux browser compatibility still requires an integration run.
