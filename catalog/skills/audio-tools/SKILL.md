---
name: "Audio Tools Operator"
description: "Transcribe audio from files or links, analyze transcripts and search indexed speech. Use Whisper for a specifically local transcription."
version: 1.0.2
category: "media"
tags:
  - rudi
  - operator
  - audio-tools
  - capability:extract
requires:
  stacks:
    - stack:audio-tools
---

# Audio Tools Operator

## Task Routing And Verification

Resolve whether the input is a local file, direct media URL, supported video page,
or base64 payload using the live schema. Use `audio_transcribe` for speech text,
`audio_enrich` for analysis of an existing transcript, and `audio_query` for questions
against indexed material. Reuse returned transcript IDs. Verify source identity,
language, transcript length and any missing segments before synthesis. Local
Whisper is a separate transcription route; provider-only transcription does not
by itself provide this stack’s enrichment and query workflow.

Use the live `stack:audio-tools` schema. Tool names include `audio_transcribe`, `audio_enrich`, `audio_query`, `audio_sync`, `audio_stats`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
