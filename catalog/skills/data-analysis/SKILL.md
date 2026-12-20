---
name: "Data Analysis Operator"
description: "Use RUDI’s data tools to inspect and analyze selected CSV, Excel or JSON files. Routine calculations can be handled directly."
version: 1.0.2
category: "data"
tags:
  - rudi
  - operator
  - data-analysis
  - capability:analyze
requires:
  stacks:
    - stack:data-analysis
---

# Data Analysis Operator

Use this operator for the selected stack. For ordinary analysis choose appropriate methods and verify the results directly.

## Task Routing And Verification

Load the accepted local CSV, Excel or JSON source with the matching `data_load_*`
tool, then use `data_describe` to inspect columns, types, row counts, missing values,
duplicates, units and date coverage. Resolve ambiguous measures before calculating.
Use `data_query` for selection, `data_transform` for explicit derived fields, and
`data_aggregate` for grouped measures. Retain the original input and record exclusions.

Use `data_chart` only after checking the underlying aggregation, labels and units.
Use `data_export` for requested deliverables and verify the returned artifact exists,
has the expected rows/columns and agrees with the computed totals. Distinguish
observed data, assumptions and interpretations; do not imply causal evidence from
correlation or silently treat missing values as zero.

Use the live `stack:data-analysis` schema. [Tool names](references/tool-names.md)

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
