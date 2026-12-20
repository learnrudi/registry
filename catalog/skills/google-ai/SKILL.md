---
name: "Google AI Suite Operator"
description: "Use Google AI for a selected Google image or video model. For a request without a provider, choose the relevant media workflow first."
version: 1.0.3
category: "media"
tags:
  - rudi
  - operator
  - google-ai
  - capability:generate
  - provider:google
requires:
  stacks:
    - stack:google-ai
---

# Google AI Suite Operator

Generate images and videos using the supported Google AI models selected for the requested media task

## Routing

Use this operator for an explicit Google AI provider or `stack:google-ai` request, or as the selected provider inside an image/video workflow. For an unspecified provider, enter through `image-generate` or `video-generate`. Use `speech-generate` for supported Gemini speech. Do not silently switch models/providers or duplicate generation when composing skills.

Use the live `stack:google-ai` schema. Tool names include `generate_image`, `generate_video`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
