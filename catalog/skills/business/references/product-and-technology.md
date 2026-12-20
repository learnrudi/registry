# Product and Technology

Resolve the organization and this domain's authoritative source from the user's
request, selected workspace instructions, and existing source map (including
`ORGANIZATION.md` when present). If that identity or root is unclear, ask for it;
do not assume a personal path, provider, account, or database. Read applicable
instructions and domain entry records, then search only the requested material.
Use the [organization workflow](organization-workflow.md) to identify the right sources.

Read the selected product's current model, decisions, scope, and implementation
pointers. Distinguish proposed architecture, prototype, implemented code, tested
behavior, and verified live deployment. A roadmap or another agent's summary
alone does not establish that a feature or database service is active.

Use business source for plans and product decisions. Locate executable source
through the product's declared repository or workspace map; read that repository's
instructions and state before engineering changes. Do not duplicate application
code into a business-context folder or infer deployment authority from source access.

For database or service migrations, consult the exact active runbook and accepted
source contract. An available PostgreSQL implementation does not replace the
current authority until verified cutover. Do not guess database credentials,
perform migration, or activate services during a product brief.

A bare invocation explains the domain and any configured source without fetching
sensitive records. A brief cites evidence dates, source links, status, and coverage;
local files alone do not establish current provider state. Missing or denied access
is a gap, never an empty result or permission to switch accounts. For requested
local edits, preserve existing work and follow source ownership/review rules.
External actions retain their explicit authorization and read-back requirements.

Examples: `$business product-and-technology brief`, `$business product-and-technology find the repository and decisions behind this feature`.
