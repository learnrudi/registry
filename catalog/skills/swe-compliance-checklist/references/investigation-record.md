# Investigation Record

A diagnosis request authorizes read-only investigation. Identify the first incorrect state and compare competing explanations with reproducible evidence. Obtain explicit authority before adding tests, instrumentation or edits. Keep a requested explanation in chat. Use this outline for a formal record.

```markdown
## Delta
- Expected:
- Observed:
- Impact:

## Reproduction
- Minimal input/state:
- Command or method:
- Reliability:

## Localization
- Last known-correct state:
- First incorrect state:
- Boundary evidence:

## Hypotheses
| Rank | Hypothesis | If true, observe | Disproving check | Result |
|------|------------|------------------|------------------|--------|

## Cause And Correction
- Supported cause:
- Smallest correction:
- Regression test:
- Adjacent checks:

## Cleanup And Gaps
- Instrumentation removed:
- Unresolved uncertainty:
- Authority still required:
```
