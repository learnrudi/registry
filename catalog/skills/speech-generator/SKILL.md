---
name: "Speech Generator Operator"
description: "Generate spoken audio from supplied text with a compatible provider, model and voice. Use transcription tools to convert speech to text."
version: 1.0.3
category: "media"
tags:
  - rudi
  - operator
  - speech-generator
  - capability:generate
requires:
  stacks:
    - stack:speech-generator
---

# Speech Generator Operator

## Task Routing And Verification

Use `list_speech_models` and `list_speech_voices` to discover compatible current
provider/model/voice choices. Respect the requested voice, language, duration and
format and surface any required choice before generation. Generate from the accepted
text with `generate_speech`, then verify completion, output format and playable audio.
Check the spoken content and pronunciation when inspection is available; otherwise
state that listening verification remains pending. Preserve the returned artifact path.

## Routing

Use this entrypoint for text-to-speech, including supported OpenAI, ElevenLabs and Gemini voices. A named provider narrows model selection; it does not require a second generation through another skill. Transcription belongs to `audio-tools` or explicitly local `whisper`, not this speech-generation workflow.

Use the live `stack:speech-generator` schema. Tool names include `list_speech_models`, `list_speech_voices`, `generate_speech`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
