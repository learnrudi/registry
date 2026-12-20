---
name: "File Search and Audit"
description: "Search the local file index, inspect metadata or audit a workspace. Ordinary code navigation can use the repository directly."
version: 1.0.2
category: "data"
tags:
  - rudi
  - operator
  - rudi-processor
  - capability:extract
requires:
  stacks:
    - stack:rudi-processor
---

# File Search and Audit

Verify the selected execution host and limit inspection to the requested paths. Distinguish index matches from verified current files. Indexing and configuration changes need their own scope.

Use the live `stack:rudi-processor` schema. Tool names include `rudi_process_file`, `rudi_audit_files`, `rudi_search_index`, `rudi_processor_config`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
