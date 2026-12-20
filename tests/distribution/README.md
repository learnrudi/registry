# Catalog installed-layout qualification

Run from the Registry checkout on macOS with Git, Node 22 or Node 24.22+ on the 24 line, npm, Python 3.12 and a working sandbox-exec. Use local runtime binaries ahead of other versions on PATH. Install the Registry development dependencies with npm ci --ignore-scripts --no-audit --no-fund. The runner uses the Registry's tsx loader and verification sandbox.

~~~sh
node --import tsx tests/distribution/qualify-catalog.mjs > /tmp/catalog-qualification.json
node --test tests/distribution/qualification-payload.test.mjs
~~~

Stack discovery uses tracked catalog manifests. By default the runner copies files whose paths are tracked and reads their current candidate bytes. Pass --include with the repo-relative path of a newly added package file while reviewing an uncommitted change. Use a clean checkout of the candidate or a reviewed task checkout. Each stack has a disposable HOME, a package installed under .rudi/stacks, and a separate process sandbox. The JSON on stdout preserves the per-stack result, MCP tool names, payload counts and binary digests. Progress appears on stderr.

Pass --index with the compiled candidate index to read its stack inventories and verify their sizes and SHA-256 values before startup. Indexed staging follows the package’s sorted, unique executablePaths list even if checkout permissions differ. Only declared scripts with an interpreter line receive execute permissions. Missing paths, repeated declarations and missing interpreter lines fail qualification. --stack can select one or more slugs. With no selection the runner qualifies the discovered catalog. It exits 1 on any failed assessment. An extra or missing tool fails the stack and reports both differences. An adapter-contract result means the installed wrapper negotiated MCP through a local fixture after validating its pinned bridge command, arguments and stdio. The fixture's tool is synthetic.

~~~sh
node --import tsx tests/distribution/qualify-catalog.mjs --index dist/index.json \
  > /tmp/catalog-inventory-qualification.json

node --import tsx tests/distribution/qualify-catalog.mjs --legacy-opencounter \
  --include catalog/stacks/opencounter/src/catalog/cincinnati-opencounter-zoning-use-catalog-v1.json
~~~

The legacy proof stages OpenCounter's src tree and selected root metadata. It starts the actual MCP entrypoint and calls the local catalog-read tool. The Projects check builds its installed editor and checks CSS, the embedded wordmark and the embedded fixture snapshot. These checks use their installed source and require no package test directories.

Dependency preparation uses locked npm packages with lifecycle hooks disabled and public Python wheels in a disposable venv. A declared dist entrypoint can be generated with the stack's existing build script. Builds, MCP startup and fixtures run with IP networking denied. Each stack first checks that the sandbox denies loopback IP and reads of the runner's file, and startup can use Unix sockets within its disposable temp directory. No live tool invocation is part of qualification.
