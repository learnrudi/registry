---
name: "NBA Stats"
description: "Find NBA player statistics, splits and team data for a specified season. Check the live tools for supported sources and projections."
version: 1.0.2
category: "data"
tags:
  - rudi
  - operator
  - sports-stats
  - capability:analyze
  - domain:sports
requires:
  stacks:
    - stack:sports-stats
---

# NBA Stats

## Task Routing And Verification

Core NBA tools include `extract_nba_stats`, `save_nba_splits` and `query_nba_db`.
Check live support for team ratings, pace, rest days and game projections.
Verify the provider, league, seasons and statistic fields in the live schema and
do not promise universal sports-site coverage. Resolve the exact player/team and
season, retain source and retrieval dates, and distinguish missing splits from zero.
Before saving, inspect existing records and the tool’s duplicate handling; query
back saved rows and compare counts and totals with the extracted source.

Use the live `stack:sports-stats` schema. Tool names include `extract_nba_stats`, `save_nba_splits`, `query_nba_db`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
