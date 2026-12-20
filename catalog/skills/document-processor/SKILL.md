---
name: "PDF and Slide Images"
description: "Extract PDF pages or presentation slides as images, or process a selected watermark on request. Use Word and Excel extraction for document text."
version: 1.0.2
category: "documents"
tags:
  - rudi
  - operator
  - document-processor
  - capability:extract
requires:
  stacks:
    - stack:document-processor
---

# PDF and Slide Images

## Task Routing And Verification

Use this stack to transform an accepted PDF or presentation into page/slide images
and for specifically requested watermark processing. Confirm page range and output
location, preserve the original, and check output count, order and legibility.
For other tasks see Word and Excel extraction, HTML export or document layout QA.

Use the live `stack:document-processor` schema. Tool names include `pdf_to_images`, `remove_watermark`, `pdf_extract_slides`, `batch_remove_watermark`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
