---
name: RUDI Repo Red-Team Review
description: "Review repository safeguards, trust boundaries and defensive test coverage on an explicit security review request."
version: 1.0.3
category: code
tags:
  - rudi
  - security
  - red-team
  - threat-modeling
  - code-review
  - auth
  - webhooks
  - llm-tools
  - capability:review
---

# Defensive repository review

Conduct a read-only review of the authorized code and configuration. Establish the scope, revision, assets and expected access rules. Follow the sensitive data or privilege boundary through the implementation. Focus on controls that matter for this project and inspect relevant regression coverage.

Keep secrets and personal data out of the report. Stay within local review scope. Do not contact live targets, modify data, attempt exploitation, open issues or launch workers. Keep remediation proposals separate from changes.

Lead with supported findings by impact. Give the affected path and line, expected protection, evidence, uncertainty, and a practical fix or defensive test. Distinguish confirmed defects from unanswered questions and rejected concerns. Include coverage and skipped checks. A request for a report grants no publishing authority.

For a requested structured review, consult the [review checklist](references/review.md) within these limits.
