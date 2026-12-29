# Stack catalog organization

The [RUDI Workspace package](../catalog/stacks/rudi-projects/README.md) uses the `rudi-workspace` CLI and keeps `stack:rudi-projects`, the `rudi-projects` executable and `projects_*` tools for compatibility. The packaged stdio server operates on local folders. Cloudflare hosting is separate.

Each stack keeps one stable `stack:<id>` and one folder at
`catalog/stacks/<id>/`, with `manifest.json`, implementation, dependencies and
its verification contract. Categories belong in metadata, never in additional
directory levels. Keep existing IDs stable so installed packages, tool routes
and skill dependencies continue to resolve.

Stacks and their primary operator skills use the same seven categories:
`web`, `code`, `data`, `documents`, `media`, `communication`, and `agents`.
The category describes the primary object of the work; see the definitions in
[Skill catalog organization](skill-catalog.md). Vercel is `web`, Cloudinary is
`media`, and database and finance integrations are `data`.

Every authored stack declares at least one `capability:<slug>` tag. Optional
`domain:<slug>` and `provider:<slug>` tags describe subject area and provider.
Values use lowercase kebab-case. Preserve useful ordinary search tags as well.
For example:

```json
"meta": {
  "category": "web",
  "tags": ["hosting", "capability:deploy", "provider:vercel"]
}
```

The compiler and validator enforce this contract and category agreement with
the primary operator. Legacy package readers remain tolerant of older metadata.
`related.operatorSkill` identifies the primary operator, which must also appear
in `related.skills` and require its stack. Other related skills are optional
companions. A stack has facets but no skill role; requiring a stack alone does
not make a skill its operator.

```bash
rudi search --all --stacks --category=web
rudi search --all --stacks --provider=vercel --capability=deploy
rudi list stacks --domain=real-estate
rudi info stack:vercel --json
rudi which vercel
```

## Verification and release identity

Keep the manifest, Node package and lockfile root versions aligned. A server's
MCP initialization response should report that same release identity. A metadata
category does not establish runtime health, hosted eligibility or maturity:
omitted `surface` remains `local-only`, and omitted lifecycle remains unclassified.

### Connector eligibility

Use the [exact-tool surface contract](../SCHEMA.md#surface-and-toolsurfaces)
to nominate a read for hosted use. The property stacks, Brave Search and Google
Workspace each nominate one tool. Other Workspace operations stay local. The
engineering stack retains its existing manual reads. The consumer may select a
smaller set or narrow the input schema. Installation, operator skills and local
secret requirements continue to describe the local installation.

Registry never turns a tool on for an account. The gateway owns the approved
implementation, tenant grants, user choice, connection checks and execution.
A remote Calendar read uses the selected user's primary calendar. Local account
selectors and other calendars are outside that adapter's contract.

Every stack owns `scripts.verify` in `package.json` or `verify.py`. Run all
contracts with `npm run stacks:verify -- --all --prepare --json` in an isolated
checkout: preparation installs package dependencies and can create build output.
The runner isolates HOME and RUDI_HOME and omits user credentials. Python stacks
need a compatible Python interpreter and package download access. Passing a
contract proves the behavior that contract exercises; record MCP initialization
and tool-list coverage separately from live authenticated provider operations.
Never infer provider availability from an offline or mocked test.

Run `npm run typecheck`, `npm run indexes:sync` and `npm run release:verify`
in a clean Git checkout before preparing stack dependencies. The compiler
takes path membership from Git and hashes the working tree bytes. Source
fixtures for compilation must also use a Git index. Never add a filesystem
fallback that could pick up untracked files.

The [stack inventory](../SCHEMA.md#stack-file-inventory) covers all tracked
portable files below the stack directory. Include nested lockfiles, runtime
JSON and SQL, editor assets, images, code and portable test fixtures.
Reviewed hidden authoring files such as `.gitignore`, `.env.example` and
plugin metadata stay in the source hash tree only. Unknown hidden paths,
links, generated outputs and secret-like names fail compilation. Keep any
test fixture that cannot ship outside the stack folder.

Keep `accounts/`, `config.local.json` and `databases.json` out of the stack
root. Never include private keys or directories named `id_rsa` or
`id_ed25519` at any depth. The compiler checks all tracked paths before
reading bytes. npm also excludes these names from the package if they
appear as untracked state. See the [path rules](../SCHEMA.md#stack-file-inventory).

The release gate checks the actual npm archive against the inventory, including
binary bytes and permissions. The compiler emits
[`executablePaths`](../SCHEMA.md#executable-stack-scripts) only for tracked
executable scripts. Validation rejects missing shebangs. The release check
expects npm mode `0755` for those files and `0644` for every other inventoried
file. A checkout with local permission drift can compile the same index but
fail packaging. The release check verifies the base index, all five target indexes and
release metadata. Run it again after changing the catalog or npm layout.
A verified archive establishes local packaging compatibility. Check actual
CLI installs and MCP behavior separately before rollout.

## Reproducible generated indexes

After editing source, run `npm run indexes:sync`. To check an existing index
using the same timestamp policy as CI, run this from the repository root:

```bash
node --input-type=module <<'JS'
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
const { generatedAt } = JSON.parse(fs.readFileSync('index.json', 'utf8'));
const epoch = Date.parse(generatedAt) / 1000;
if (typeof generatedAt !== 'string' || !Number.isInteger(epoch)
    || new Date(epoch * 1000).toISOString() !== generatedAt) {
  throw new Error('index.json generatedAt must be an ISO timestamp with whole-second precision');
}
const result = spawnSync('npm', ['run', 'indexes:check'], {
  stdio: 'inherit', env: { ...process.env, SOURCE_DATE_EPOCH: String(epoch) },
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
JS
```

Without `SOURCE_DATE_EPOCH`, compilation uses the current commit timestamp.
A later merge commit can therefore change only `generatedAt`; distinguish that
from package or hash drift. Never hand-edit generated indexes or relax the
source hygiene and module-size gates to make verification pass.

### 1Password discovery

[1Password](../catalog/stacks/1password/README.md) pairs `stack:1password` with `skill:1password` and the system executable `binary:op`. Its read-only metadata tools are separate from the CLI's stack-scoped credential provider.
