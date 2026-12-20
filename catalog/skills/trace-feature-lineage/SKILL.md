---
name: Trace Feature Lineage
description: "Map feature origins, data lineage or downstream change impact on request. Use a full trace only when requested or required."
version: 1.1.0
category: code
tags:
  - capability:assess
  - feature-trace
  - data-lineage
  - debugging
  - architecture
  - testing
  - repo-analysis
  - capability:review
---

# Trace a feature

Start at the behavior the user named. Follow the actual calls upstream until you locate the source of truth or the first unverified link. Check the producer, transformation, filters, permissions and relevant tests where they affect the answer. Distinguish active wiring from similar code nearby.

For a downstream question use the [impact map](references/map-change-impact.md). Include conditional paths and the tests that would catch a regression. Expand to full lineage on request or when the evidence demands it.

Link the key files and explain what each proves. Separate code evidence, verified live observations, inference, missing wiring and unverified claims. Use only authorized read-only data in the correct environment. Protect private values. If live verification is unavailable, identify the gap. Stop at the explanation unless the user asks for a change.

For a full trace, follow the [lineage procedure](references/lineage.md).
