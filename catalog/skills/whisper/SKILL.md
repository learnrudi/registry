---
name: "Local Whisper Operator"
description: "Transcribe recordings with faster-whisper on the selected machine. Use for local speech recognition without an external transcription service."
version: 1.0.2
category: "media"
tags:
  - rudi
  - operator
  - whisper
  - capability:extract
requires:
  stacks:
    - stack:whisper
---

# Local Whisper Operator

A request for local transcription keeps audio on the named machine. If
Whisper is only on another host, do not transfer audio without permission.

Transcribe with faster-whisper on the verified host without an external transcription API.

Verify the selected recording, model and language. Compare transcript coverage to the recording and mark unclear speech. Keep raw transcription distinct from edited text.

Use the live `stack:whisper` schema. Tool names include `whisper_transcribe`, `whisper_list_models`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
