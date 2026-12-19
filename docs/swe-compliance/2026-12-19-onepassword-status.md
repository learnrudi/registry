# 1Password desktop status investigation

Base 61a4b62. Scope limited to discovery, tests, operator guidance and package versions. No credential or CLI provider changes. Revert the registry change to restore the identity-only check.

## Evidence and hypotheses

1. An identity-only probe could miss desktop approval. Admin returned a successful vault list and then a negative identity result through one router. Direct whoami also exited 1 in under a second.
2. A router error would be absent in the direct CLI. The direct result rules that out.
3. An approval timeout could also look signed out. A separate vault request timed out after 25 seconds. Neither failure proves that the desktop app is signed out.

The first incorrect inference occurred when discovery treated every identity error as a definitive status. Test a valid desktop response with failed identity, then timeout and invalid output. Keep authorization decisions with 1Password, bound the probe, return no metadata and never cache approval.

## Verification

Stack npm test reproduced the false negative, missing timeout reason and missing CLI classification before their respective fixes. Five tests passed again after extracting the shared vault-list function. Registry npm test passed 433 with 11 skipped. Validation, index sync/check, catalog hygiene, build, pack preview, focused SWE debt scan and independent review passed. Live desktop approval remains a rollout check. Retain the Codex op-status-1219 registry worktree through acceptance.
