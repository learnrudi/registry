---
name: RUDI Design Rulebook
description: "Design or audit interfaces, pages and reports on request, including Apple interaction design and motion."
version: 1.0.2
category: web
icon: 📐
tags:
  - design
  - ux
  - ui
  - audit
  - slides
  - landing-page
  - html
  - css
  - copy
  - anti-pattern
  - laws-of-ux
  - capability:review
---

# Design and review

Start with the task the person needs to complete. Check the rendered result at the sizes that matter. Show useful content early, group by alignment and space, keep actions near their targets and check narrow-screen reading order, focus, contrast, text scaling and reduced motion. Honor the chosen design system.

Use [layout guidance](references/layout-review.md), [common interface problems](references/generic-ui-tells.md) or [UX principles](references/laws-of-ux.md) to investigate a specific issue. For Apple interfaces, gestures or motion see the [interaction reference](references/apple-interactions.md).

For a requested source audit, run `node scripts/audit-ui-tells.mjs --root <path> --format markdown` from the skill root when useful. Confirm findings visually. Report concrete user impact, evidence and a practical fix. State which views you could not inspect. Keep review read-only unless edits are requested.

## Sources

The tells list is adapted from [a short video by @millee.md on
TikTok](https://www.tiktok.com/t/ZP8c22okY/). The laws list is adapted from [a
short video by @adam_ha_yes on
TikTok](https://www.tiktok.com/t/ZP8cYccuT/). The supplied extraction and
screenshot establish the source inventory. The reference files record the
Inter caption correction, the duplicated Postel overlay label, and the drift
between the spoken goal-gradient rule and the overlay's Pareto principle.
Operational mechanisms and fixes are the rulebook's transparent interpretation
of that source material.
