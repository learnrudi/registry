---
name: RUDI Code Review
description: "Review a diff or shared architecture read-only. Use a focused review by default and formal checks for acceptance, release, high risk or required gates."
category: code
tags:
  - architecture
  - capability:review
version: 1.1.0
---

# Review a change

Stay read-only. Compare the actual diff and affected callers with the requested behavior and local rules. Trace a realistic failure through the code and check whether tests cover it. Focus on defects introduced by this change.

Lead with actionable findings ordered by severity. Give a file and line, the scenario, impact and smallest useful fix or test. If you find none, say so. Name evidence you checked and any gaps. Publish comments or make changes only when authorized.

For a requested architecture review, use [shared contracts and duplication](references/horizontal-engineering-review.md). For acceptance, merge, release, high risk or required formal review, apply the [review contract](references/assessment-contract.md). Keep independent review independent. Assess Standards, Spec and Proof separately against the exact revision. Report P0–P3 findings and pass, revise or blocked for each axis and overall. Missing requirements stay unknown. A focused recheck cannot replace required independent evidence.

For the full acceptance procedure see [formal assessment](references/formal-assessment.md).
