---
name: "OpenAI Suite Operator"
description: "Use the selected OpenAI media tools for images, video, transcription or speech. Direct Codex and API documentation questions to OpenAI Docs."
version: 1.0.3
category: "media"
tags:
  - rudi
  - operator
  - openai
  - capability:generate
  - provider:openai
requires:
  stacks:
    - stack:openai
---

# OpenAI Suite Operator

OpenAI tools: DALL-E images, Whisper transcription, TTS speech, Sora video

## Routing

Use this operator for an explicit OpenAI provider or `stack:openai` request, or as the selected provider inside a task workflow. For an unspecified provider, prefer `image-generate`, `video-generate`, `speech-generate`, or `audio-tools` as appropriate. Obey the active host’s required native image tool when applicable. One task has one submission owner; do not generate again merely because both skills apply.

Use the live `stack:openai` schema. Tool names include `generate_image`, `transcribe_audio`, `text_to_speech`, `generate_video`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
