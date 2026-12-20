# Registry distribution producer • 2026-12-19

## 0–1. Baseline and scope

High risk. Registry cc6d2e048cb2ac08343d4dc2bbc0c33aa6c7a0d7 supplies CLI 08501c818223ed354740d65642f9d42130e06d39.
The registry-1 assignment in regdist-20261219 uses contract SHA-256
f9ad8fe5daf3f39f1aa3c43f1b277e37e210c24afe1288ffa0e4dff0164f2dac.
Clean branch codex/registry-dist-1219 at start. Reviewed AGENTS, manual index,
Master Doctrine including Appendix C, co-pilot and horizontal standards.
Inspected compiler, discovery, resolver, release provenance, public readiness,
package patterns, workflow, recent catalog layout changes and tests.

Planned uncommitted slices and exit gates

1. Restore strict root type checking including tests and require it in CI.
2. Verify upstream archives and update only the default Node runtime.
3. Filter unavailable downloads during resolution for each generated target.
4. Standardize the version 1 stack file contract across the v2 indexes and CLI.
   Share source selection and byte checks between compilation and verification.
   Fail on unsafe paths, invalid inputs, missing files and npm pack drift.
5. Regenerate the tracked index, update guides and rerun all local gates.

The manager owns combined catalog and CLI qualification, separate review and
worktree closeout. No stack edits, publication, service calls or commits.
Withhold the patches to roll back before release.

## 2–4. Behavior proofs

Each row records the failing case before its corresponding fix. Repeated
focused runs and the full suite below passed after implementation.

| Command or file filter | First failure | Passing behavior |
| --- | --- | --- |
| `./node_modules/.bin/tsc --noEmit` | Missing Node types, NodeNext imports and strict fixture errors | Both direct invocation and `npm run typecheck` pass with unchanged strict config |
| `npm test -- src/quality-gates.test.ts src/runtime-catalog-contract.test.ts` | Missing typecheck gate and expected 24.24.0, received 24.21.0 | CI gate and pinned runtime checks pass |
| `npm test -- src/compile.test.ts -t "available downloads"` | Unsupported packages present on Linux | All five sets, aliases and counts match |
| `npm test -- src/resolver.test.ts -t "malformed selected"` | Invalid selection fell through | Bad selections throw, including invalid checksums and extraction metadata |
| `npm test -- src/compile.test.ts -t "original bytes"` | Missing inventory | All portable tracked files match the base and target indexes |
| `npm test -- src/catalog-source.test.ts` | Per-case failures for unsafe tracked names, symlink substitution, case collision, size and aggregate overflow, wrong install path, authored inventories and untracked metadata | Cases run individually with `-t`, then together. Git-backed fixtures cover source membership, versioned names and changes during parsing |
| `npm test -- src/catalog.test.ts -t misdirected` | Validation accepted the wrong install path | Validation and compilation enforce canonical stack locations |
| `npm test -- src/compile.test.ts -t "real npm"` | 17 missing portable files including CSS, SVG, PNG and scripts, plus four hidden metadata entries | Actual pack membership and sizes match the inventory |
| `npm test -- src/distribution-release.test.ts` | Verifier accepted same-size changed bytes, an omitted asset and an extra untracked file in sequential tests | All rejected. Additional regression covers a rehashed platform index with an unsupported inventory |
| `npm test -- src/quality-gates.test.ts -t "before packing"` | Absent prepack hook | npm verification runs before packaging. Release tar uses the Git file list |
| `npm pack --dry-run --json` followed by JSON parse | Prepack log polluted stdout | Prepack reports on stderr and leaves valid JSON |

## 5. Verification on the assigned Mac

- Downloaded all four 24.24.0 tar.gz files directly from
  [Node](https://nodejs.org/dist/v24.24.0/) and matched each archive using
  `shasum -a 256 -c -` against the [official list](https://nodejs.org/dist/v24.24.0/SHASUMS256.txt).
  Checked all four archives for bin/node, bin/npm and bin/npx. Executed only
  Darwin arm64. No runtime installations or changes to other runtime manifests.
- Node 24.24.0 with bundled npm 11.21.3, disposable HOME, TMPDIR and npm cache.
  `npm ci --ignore-scripts --no-audit --no-fund` installed 82 locked packages.
  Development dependencies added for Node types and streaming tar inspection.
- `npm run typecheck` and `npm test` passed after refactoring. 465 passed,
  11 skipped (Linux-specific process tests and opt-in browser smoke).
  Two earlier sandbox tests failed because the initial PATH combined the
  downloaded Node with npm outside its runtime root. With the bundled pair,
  `npm test -- src/stack-verification.test.ts -t 'same isolated session|CPU model'`
  passed without changing sandbox policy. A later loaded run exceeded the
  five-second default in three integration tests. Shared the real pack and
  reused compilation results. Only expensive compiler and archive checks use
  explicit longer deadlines.
- `npm run validate` and `npm run validate:public -- --json` passed for 194
  packages. Zero errors and warnings. `npm run indexes:sync`, `npm run indexes:check`,
  `npm run catalog:clean:check`, `npm run build` and `git diff --check` passed.
  `npm run stacks:verify -- --changed-from cc6d2e048cb2ac08343d4dc2bbc0c33aa6c7a0d7 --prepare --json`
  selected zero stacks. Stack sources are unchanged by this worker.
- `npm run release:verify` verified seven provenance hashes and 1,052 required
  npm entries. Both `npm pack --dry-run --json` and `npm pack --json --pack-destination "$HOME"`
  reported the same 1,270 files. Independently streamed both the actual npm
  archive and a local replay of the release tar command with Python tarfile.
  Matched 1,043 unique inventory paths, lengths and SHA-256 values in each,
  totaling 9,945,324 bytes across 54 stacks. The base index matches the
  pinned base after removing inventories, the changed Node entry and timestamp.
- Both Darwin targets have 194 packages, Linux x64 193, Linux arm64 185,
  Windows x64 181. The first four have two aliases each, Windows has zero.
- The default `npm run debt:scan` command exits successfully but reports an
  empty graph because its unanchored dist regex matches this worktree name.
  Repeated RUDI `swe_debt_scan` with the CI profile and a disposable config
  anchoring the same three ignores to whole directory names. 65 files in
  graph, 30 edited src files reported, zero errors or warnings. The scanner
  does not discover .d.mts declarations. TypeScript checked the declaration
  via its imported module. The manager should recheck graph size at integration.

### Local producer hashes before catalog integration

| Item | SHA-256 |
| --- | --- |
| Root and dist index | `fddf30b956c30412bcc561710759be595294a03786fce5a2b06124dabf4cb696` |
| Catalog root | `9256280906f63a00ed4df385232188474139659e78e700413164d588a1f0201a` |
| dist/release.json | `7699700a82a8cbbd24b8665ab88057715d3ed0c47c3bd1ce7eb7645f20b4bbef` |
| npm tarball | `ff7189cdec7d9735edbf215839c4382cae2fb5bf125708ce2607632f2442447e` |

## 6. Handoff

Ready for integration and independent review. Reviewed README, CONTRIBUTING,
SCHEMA and docs/stack-catalog and checked relative links and commands.
The skill catalog needs no change because skill delivery is unchanged.
The separate CLI consumer and registry producer share the schema contract.
The manager must verify combined installation and rollback, regenerate with
all intended catalog paths tracked, obtain independent review and record
acceptance and closeout. An integration rehearsal can use a disposable
`GIT_INDEX_FILE` populated with `git read-tree HEAD` and only explicitly
reviewed added or removed paths before running `npm run indexes:sync`.
Use a subshell so the override ends before unrelated Git commands.

Keep the assigned registry-dist-1219 checkout and uncommitted slices for the
manager until acceptance. No hosted CI, live provider, installed CLI, external
publication, push, merge or deployment claims. No retirement authorization.

## Review corrections • producer-fix-1 • 2026-12-19

The evidence above describes the original producer-only candidate. This
follow-up covers the integrated catalog at the same Git base. Before editing
I matched all 65 reviewed files and patch SHA-256
`fc52f1e168aeddba14ea21c022012b38e9d0dbd6b955fe820dec4a7951b011b6`.
The review and integration checks requested three producer changes. Keep the staged
OpenCounter rename and all catalog and qualification files intact.

### Red, green and regression evidence

Each command below reproduced its defect before the fix and passed afterward.

| Focused command | Observed before repair | Verified after repair |
| --- | --- | --- |
| `npm test -- src/extract-schema.test.ts -t "absent extraction"` | Both validation layers accepted missing extract on Node and Windows SQLite | Both reject inherited and explicit downloads without extraction metadata |
| `npm test -- src/compile.test.ts -t "Git executable"` | Empty list against 15 Git scripts | Exact paths on base and all five targets |
| `npm test -- src/catalog-source.test.ts -t "requires a shebang"` | Plain text accepted with Git mode 100755 | Invalid script rejected and checkout-only execute bit ignored |
| `npm test -- src/catalog-source.test.ts -t "authored executablePaths"` | Handwritten declaration accepted | Compiler rejects the reserved field |
| `npm test -- src/resolver.test.ts -t "malformed executable"` | Invalid executable declarations accepted | Rejects empty, duplicate, unordered, unsafe, unknown, non-stack and missing inventory cases and arbitrary mode values |
| `npm test -- src/distribution-release.test.ts -t "archive execute"` | Release check missed a lost execute bit | Losing or gaining execute permission fails the real npm archive check |
| `npm test -- src/distribution-release.test.ts -t "fails validation"` | Validator accepted a binary marked executable in the fixture index | Validator and release verification reject it before delivery |

Shared path checks now cover both source selection and resolved executable
lists. Only Git mode 100755 and original bytes with a shebang qualify.
The inventory stays version 1. Release verification rebuilds the six indexes
from Git and compares serialized outputs before checking archive hashes
and permissions. See [the updated contract](../../SCHEMA.md#executable-stack-scripts).

### Install-local state correction

Integration reported three reserved root names and two private key names.
The following commands reproduced the gap using synthetic files.

- `npm test -- src/catalog-source.test.ts src/resolver.test.ts src/public-readiness.test.ts -t 'install state|authoring metadata|malformed executable'`
  initially failed 14 cases. Tracked state was accepted, executable paths
  passed and public validation missed the forbidden names. The control for
  tracked authoring metadata and unrelated nested assets passed throughout.
  All focused cases now pass, including an additional database directory.
- `npm test -- src/distribution-release.test.ts src/public-readiness.test.ts -t 'install state'`
  first found five extra untracked entries with npm scripts disabled and a
  parse error on private JSON. Both cases pass with the npm exclusions and
  the public validator checking names before parsing.
- Applied the shared checks case-insensitively. Reserve `accounts`,
  `config.local.json` and `databases.json` at the stack root including their
  descendants. Reject `id_rsa`, `id_ed25519` and other private names in any
  component. Git validation precedes byte reads. Existing hidden authoring
  metadata remains in the source hash tree only. See the
  [inventory path rules](../../SCHEMA.md#stack-file-inventory).

### Integrated producer checks

- Repeated the seven focused suites after refactoring. 171 tests passed.
  Full `npm test` on Darwin arm64, Node 24.24.0 and npm 11.21.3 passed 488
  tests. Ten Linux lifetime tests and one opt-in browser test skipped.
- Passed `npm run typecheck`, `npm run validate`, `npm run indexes:sync`,
  `npm run indexes:check`, `npm run catalog:clean:check`, `npm run build`,
  `npm run release:verify`, `npm run validate:public -- --json` and
  `git diff HEAD --check`. 194 packages validated, no public readiness issues.
- `npm run debt:scan` still selects zero files due to the worktree name.
  Repeated scoped RUDI `swe_debt_scan` using the directory-only ignore patterns
  described above. 65 files in the graph, all 14 changed TS files examined,
  zero errors or warnings.
- `npm pack --dry-run --json` and real `npm pack --json --pack-destination "$HOME/producer-fix"`
  agreed on 1,270 entries. A separate Python tarfile read compared every
  inventoried member with its length, hash and mode from `git ls-files -sz`.
  All 1,043 matched, including 15 scripts at 0755 and 1,028 files at 0644.
  Verified the root, dist base and five target indexes each list the same
  15 paths on seven stacks. Removing the new property produces the reviewed
  index byte for byte. No stack manifests or inventory records changed.
- Rechecked guide links and the staged R100 rename. No changes to catalog,
  tests/distribution, coordination records or publication state. The manager
  owns consumer installation checks, cross-repository confirmation, acceptance,
  Admin adoption and closeout. Keep the uncommitted worktree for that review.

| Integrated artifact | SHA-256 |
| --- | --- |
| Root and dist index | `2027a7b496ec819627ab8b98be4d2bc8c0cd0b63161d9f700145005a0a32bfe2` |
| dist/release.json | `11371185fec0a13db20d51c43768bb48eb237b07004d099d9172afe943afcfd9` |
| npm tarball | `44da509c75216d92b3ff0cee83cee9e5c41fe3f268582c843a570cc3a4817c82` |
