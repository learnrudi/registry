---
name: RUDI SWE Compliance Checklist
description: "Run a requested or required SWE compliance checklist, optionally with a reviewed GitHub issue and PR ledger."
version: 1.6.0
category: code
icon: ✅
tags:
  - capability:coordinate
  - rudi
  - swe
  - compliance
  - checklist
  - testing
  - verification
  - engineering
  - capability:review
requires:
  stacks:
    - stack:swe-engineering
---

# Formal engineering checks

Use the requested or required checks for this repository and revision. A request for proof needs reproducible results. A request for a plan ends with proposed checks in chat.

For a formal seven-phase record, use the [checklist and evidence format](references/formal-checklist.md). For an explicitly requested issue and PR ledger use [issue tracking](references/rudi-swe-issue-loop.md). Use `stack:swe-engineering` to locate the applicable SWE standard with `swe_manual_search` or the local index. Use the [investigation record](references/investigation-record.md) for formal incidents.

For authorized execution, establish baseline and scope. Demonstrate the failure, fix it, rerun behavior tests and check integration. Run required build, smoke, debt, documentation and independent review gates. JS/TS debt scan errors block completion. Preserve required evidence and closeout records. Document skipped checks, residual risk and the owner of each unresolved gate.

Return the verdict and links to proof. Writing a ledger, publishing changes, dispatching reviewers and cleanup each need appropriate authority.
