---
name: "Document Layout QA"
description: "Inspect rendered documents or screenshots for clipping, overlap, bad page breaks and unreadable text. Use HTML export to create the final PDF or PNG."
version: 1.0.2
category: "documents"
tags:
  - rudi
  - operator
  - document-qa
  - capability:review
requires:
  stacks:
    - stack:document-qa
---

# Document Layout QA

For paginated HTML or print layout, use the [page break and overflow checks](references/paginated-html-document-qa.md). Local checks can run independently of the vision service. Use the inspection tool for screenshots.

Pass the exact accepted HTML artifact to `document_qa_inspect` with the intended
page/viewport settings supported by the live schema. Inspect screenshots for
clipping, overflow, overlap, missing content, pagination and unreadable text.
Tie each finding to a visible page or region and verify repairs with a new inspection.
Use HTML export to render PDF or PNG files.
A successful render alone does not establish visual correctness.

Use the live `stack:document-qa` schema. Tool names include `document_qa_inspect`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
