---
name: "Content Extractor Operator"
description: "Extract articles, transcripts, posts or repository content from web, YouTube, Reddit, TikTok and GitHub links. Flag incomplete or blocked sources."
version: 1.1.1
category: "data"
tags:
  - rudi
  - operator
  - content-extractor
  - capability:extract
requires:
  stacks:
    - stack:content-extractor
---

# Content Extractor Operator

## Task Routing And Verification

Route the exact source URL by input type: YouTube to `extract_youtube`, Reddit to
`extract_reddit`, TikTok to `extract_tiktok`, articles to `extract_article`, and
repository content to `extract_github`. Use `extract_links` for link discovery and
`extract_batch` only for a bounded accepted list. Inspect the live schema first.

Verify that every result matches its requested URL and includes substantive source
content. Record retrieved versus expected comments, pages, transcript segments or
batch items when available. Detect login pages, blocked responses, empty text and
truncation before summarizing. Report partial extraction and failed URLs explicitly;
never present a title, metadata-only response or sample as complete source coverage.

For missing TikTok captions, see [caption recovery and coverage checks](references/caption-recovery.md).

Use the live `stack:content-extractor` schema. [Tool names](references/tool-names.md)

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
