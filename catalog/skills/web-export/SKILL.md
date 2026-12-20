---
name: "HTML to PDF or PNG"
description: "Render selected HTML as PDF, PNG or both and verify the output files. Use document layout QA to check visual defects."
version: 1.0.2
category: "documents"
tags:
  - rudi
  - operator
  - web-export
  - capability:export
requires:
  stacks:
    - stack:web-export
---

# HTML to PDF or PNG

Render the selected HTML revision to the requested formats and paths. Verify each artifact opens and check page or image dimensions. Use visual inspection for pagination and overflow claims.

Use the live `stack:web-export` schema. Tool names include `html_to_png`, `html_to_pdf`, `html_to_png_pdf`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
