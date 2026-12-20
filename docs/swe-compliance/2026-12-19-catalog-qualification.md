# Catalog qualification · 2026-12-19

## Phases 0–1 · Baseline and scope

- Contract f9ad8fe5daf3f39f1aa3c43f1b277e37e210c24afe1288ffa0e4dff0164f2dac from manager run registry-distribution/regdist-20261219, node catalog, attempt catalog-1. Registry base cc6d2e048cb2ac08343d4dc2bbc0c33aa6c7a0d7, branch codex/registry-dist-catalog-1219. The assigned checkout was clean. Work was limited to catalog packages, distribution evidence and this record.
- Risk is high for the coordinated distribution change. This slice qualifies installed-layout behavior and changes one shipped file path. Review slices are OpenCounter path compatibility, the qualification runner, and evidence. The manager owns integrated index, CLI delivery and rollback, independent review and closeout.
- Reviewed Registry AGENTS.md, the SWE Operating Manual index, the Agent Co-Pilot Operating Standard, the Appendix C red-green section and the horizontal engineering standard. Compared the existing source-tree stack verifier, npm allowlist, manifest commands and package tests. The installed-layout harness reuses the Registry sandbox and deliberately observes the CLI-shaped scratch tree. Its standalone inventory reader verifies evidence and does not generate release inventories. The integration trigger for comparison is the first combined index; the manager owns checking the actual CLI download and root package parity.
- The compiler independently discovered 54 stack manifests. Inputs are tracked candidate paths plus an explicit source move, or the supplied inventory. Every stack is staged under its own temporary RUDI home. Test execution denies IP traffic and probes isolation before package startup. Only dependency preparation accesses the public npm registry, the lock-integrity-checked SheetJS CDN package, or PyPI wheels. Synthetic configuration supplies mandatory startup values.

## Phases 2–4 · Red, green and refactor

1. **OpenCounter legacy installation.** Ran the same command below before and after moving the byte-identical runtime JSON. Red exited 1 before MCP initialization with ENOENT at catalog/cincinnati-opencounter-zoning-use-catalog-v1.json. Green initialized, listed exactly eight tools and read the catalog ID through the offline MCP tool. The JSON move preserves SHA-256 40da805184d8794a767950acb1d6e8b63f5063a3ce1d09dcbc756441b0dce781. Updated the server path, thirteen existing test references, and the current catalog question reference. The manager independently reported the built old CLI advertising all eight tools with the new layout.
2. **Malformed inventory record.** Ran node --test tests/distribution/qualification-payload.test.mjs. Red failed with Missing expected rejection when an extra field passed through. Green rejects the unexpected field before copying any package bytes. The unchanged test also passed in final verification.
3. **Runner corrections after the first 54-stack pass.** The first pass isolated 25 failures, including an overlong tsx Unix socket path, Python ensurepip denied on /etc/apache2/mime.types, an omitted locked SheetJS CDN dependency and a Dwellow repository contract test that needed the sibling catalog skill. Short scratch paths, one fixed read-only MIME table grant, integrity-checked CDN preparation and actual wrapper startup against the fixture addressed those harness failures. Python and Node startup probes retained IP-deny verification. A final full run confirmed all 54 results.
4. **Negative MCP contract and integrity proofs.** A disposable Brand Assets manifest declared qualification_missing_tool in place of inspect_brand_source. The real server started and the runner exited 1 with both differences. A disposable inventory changed the expected SHA-256 of the Projects layout CSS. The runner exited 1 in payload staging. In the positive control, the same inventory-path runner passed OpenCounter, Projects, Video Editor and the three adapters with package test directories omitted.

~~~sh
node --import tsx tests/distribution/qualify-catalog.mjs --legacy-opencounter \
  --include catalog/stacks/opencounter/src/catalog/cincinnati-opencounter-zoning-use-catalog-v1.json
node --test tests/distribution/qualification-payload.test.mjs
node --import tsx tests/distribution/qualify-catalog.mjs \
  --include catalog/stacks/opencounter/src/catalog/cincinnati-opencounter-zoning-use-catalog-v1.json
~~~

## Phase 5 · Full verification

- Local RUDI Mac, macOS 26.7.3 arm64, Node 22.23.2, Python 3.12.12. Assessed 54 packages. The 51 local servers completed initialize and tools/list with 510 returned tools and exact manifest parity. Three hosted wrappers completed initialize and tools/list with a synthetic bridge, and their real provider tool lists remain unverified. See the matrix for every stack's evidence.
- The actual Projects package builder generated an editor with inline CSS, embedded SVG and a synthetic saved snapshot from installed files. The Video Editor installed payload contained seven PNGs with valid signatures and recorded digests, also verified in the standalone inventory projection. The check did not render a video or start a browser.
- npm run stacks:verify -- --stack stack:opencounter --stack stack:rudi-projects --json passed 2/2. Their package suites passed 125/125 and 35/35. Ran in a disposable checkout snapshot with Node 22.23.2 and OpenCounter's locked dependencies.
- In the disposable candidate snapshot, npm test passed 433 with 11 skipped. The archive requires SOURCE_REVISION and SOURCE_DATE_EPOCH to supply its recorded Git metadata. npm run validate, npm run catalog:clean:check and npm run build passed. npm run indexes:check reported the baseline checked-in index stale. The manager will regenerate the combined index.
- npm pack --dry-run --json --ignore-scripts succeeded and included OpenCounter's moved JSON. The baseline npm allowlist omitted the Projects CSS/SVG and Video Editor PNGs. The registry owner owns package inclusion; these assets were present in the byte-verified standalone inventory probe.
- Scoped RUDI swe_debt_scan reported 0 errors and 0 warnings for 5 distribution JS files and 14 edited OpenCounter JS files. Used the repository checks with the existing ignored names anchored to path segments in a scratch config. The default unanchored dist regex otherwise excluded the entire worktree because of its directory name. git diff --check passed.

## Phase 6 · Handoff

- Reproduction and interpretation are in [the qualification run instructions](../../tests/distribution/README.md). The source move is documented in the OpenCounter catalog question reference. Changes are left uncommitted in the assigned worktree. The manager owns the integrated review and closeout receipt.
- Catalog verdict is ready for integrated review. Remaining proofs are combined index and npm inclusion, actual updated CLI delivery, rollback and five-target checks. Actual provider OAuth, local OS permissions, native tool invocation, browsers, model downloads and service-backed tools are outside this startup qualification. The three adapter statuses explicitly retain that provider exception. Withhold this patch to roll back before publication.

### Installed-layout results

| Stack | Installed files | MCP tools | Result |
| --- | ---: | ---: | --- |
| 1password | 7 | 4 | Exact tools |
| agent-hosts | 22 | 3 | Exact tools |
| audio-tools | 30 | 5 | Exact tools |
| brand-assets | 9 | 4 | Exact tools |
| brave-search | 9 | 1 | Exact tools |
| cagis | 7 | 1 | Exact tools |
| cloudinary | 10 | 3 | Exact tools |
| content-extractor | 27 | 7 | Exact tools |
| creator-intelligence | 11 | 10 | Exact tools; package build produced dist/index.js |
| data-analysis | 5 | 10 | Exact tools |
| document-processor | 5 | 4 | Exact tools |
| document-qa | 9 | 1 | Exact tools |
| dwellow-mcp | 4 | — | Offline hosted bridge fixture passed; provider tool list unverified |
| editorial-markup | 11 | 4 | Exact tools; package build produced dist/index.js |
| github | 12 | 60 | Exact tools; package build produced dist/index.js |
| google-ai | 8 | 2 | Exact tools |
| google-workspace | 44 | 77 | Exact tools |
| hamilton-county-auditor | 7 | 1 | Exact tools |
| image-generator | 33 | 7 | Exact tools |
| macos-automation | 17 | 22 | Exact tools |
| managed-ai | 14 | 9 | Exact tools |
| microsoft-365 | 31 | 11 | Exact tools |
| ms-office | 5 | 2 | Exact tools |
| municode | 7 | 1 | Exact tools |
| neon | 11 | 9 | Exact tools |
| newsletter-extractor | 10 | 3 | Exact tools |
| notion-workspace | 7 | 22 | Exact tools |
| openai | 6 | 4 | Exact tools |
| opencounter | 76 | 8 | Exact tools; local catalog-read tool passed |
| otter-mcp | 4 | — | Offline hosted bridge fixture passed; provider tool list unverified |
| plaid | 18 | 8 | Exact tools |
| postgres | 5 | 5 | Exact tools |
| repo-steward | 16 | 13 | Exact tools |
| rudi-crm | 24 | 20 | Exact tools; package build produced dist/index.js |
| rudi-processor | 73 | 4 | Exact tools |
| rudi-projects | 30 | 16 | Exact tools; editable snapshot, CSS and SVG verified |
| rudi-share | 29 | 4 | Exact tools |
| site-planner | 10 | 7 | Exact tools |
| slack | 6 | 8 | Exact tools |
| social-media-publisher | 77 | 19 | Exact tools |
| speech-generator | 25 | 3 | Exact tools |
| sports-stats | 6 | 3 | Exact tools |
| sqlite | 5 | 5 | Exact tools |
| stripe | 4 | 7 | Exact tools |
| supabase-mcp | 4 | — | Offline hosted bridge fixture passed; provider tool list unverified |
| swe-engineering | 25 | 4 | Exact tools |
| tally | 8 | 12 | Exact tools; package build produced dist/index.js |
| twilio-sms | 11 | 4 | Exact tools |
| vercel | 7 | 11 | Exact tools |
| video-editor | 173 | 39 | Exact tools; seven PNGs verified |
| video-generator | 30 | 3 | Exact tools |
| web-export | 26 | 3 | Exact tools; package build produced dist/index.js |
| whisper | 4 | 2 | Exact tools |
| zoho-mail | 10 | 15 | Exact tools; package build produced dist/index.js |
