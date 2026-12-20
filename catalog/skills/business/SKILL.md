---
name: business
description: "Map an organization’s sources or find records across company, legal, operations, growth, product, education and research. Keep client and personal records separate."
version: 1.1.0
category: agents
tags:
  - operations
  - organizational-context
  - capability:retrieve
  - capability:review
  - domain:organizational-context
---

# Business

Use the [organization workflow](references/organization-workflow.md). Resolve
the organization and its source map from the user's request and workspace
instructions; no filesystem path, mailbox, vendor, or database is implicit.

## Domain vocabulary

Read only the relevant guide. Finance and content remain optional, separately installed skills.

| Entry | Responsibility |
| --- | --- |
| [Company](references/company.md) | Company context, governance routes, reusable templates |
| `$finance` | Financial source authority and evidence-backed review |
| [Legal and corporate](references/legal-and-corporate.md) | Agreement, corporate, and policy source |
| [Operations](references/operations.md) | Internal procedures, ownership, and operational follow-through |
| `$content-and-brand` | Brand authority and content production source |
| [Education and programs](references/education-and-programs.md) | Curriculum, programs, and delivery source |
| [Growth and revenue](references/growth-and-revenue.md) | Offers, sales, partnerships, and commercial context |
| [Product and technology](references/product-and-technology.md) | Product plans and implementation ownership |
| [Research and intelligence](references/research-and-intelligence.md) | Reusable research, citations, and freshness |

Load an installed domain skill when it applies, respecting local specialization.
If absent, a bounded brief can use the selected domain's own instructions and
records. Do not claim a missing skill or connector was invoked.

## Requests

- **Bare invocation:** show this vocabulary and any already configured root;
  do not audit all domains or retrieve private records.
- **Setup:** map the organization's existing sources. When requested, create
  a local `ORGANIZATION.md` using the [template](assets/ORGANIZATION.template.md)
  and the workflow's setup rules. Do not migrate records or create databases.
- **Brief/find/review:** retrieve only the selected areas and period. Separate
  confirmed decisions, proposed work, completed work, and unresolved actions.
- **Draft/update:** preserve ownership and follow the exact source's editing
  and approval rules. Cross-domain synthesis does not authorize cross-domain writes.

For workload reviews, join calendar, correspondence, and work evidence only
when requested and accessible. Deduplicate the same commitment across sources;
meeting hours or message counts alone do not establish total work or productivity.

Examples: `$business setup for this organization`, `$business brief`,
`$business review documented priorities for this week`.
