---
name: "Video Generator Operator"
description: "Generate new video from text, images or references with a supported model. Use the video editor to change existing footage."
version: 1.0.3
category: "media"
tags:
  - rudi
  - operator
  - video-generator
  - capability:generate
requires:
  stacks:
    - stack:video-generator
---

# Video Generator Operator

## Task Routing And Verification

Use `list_video_models` to match the requested provider, input mode, duration, aspect
ratio and output requirements to a supported model. Validate source assets and the
accepted prompt before `generate_video`. Reuse the returned job ID for bounded
`get_video_job` polling with a deadline; pending status is not a completed video.
On timeout preserve the job ID for resumption. Verify the resulting artifact’s
playback, duration and dimensions before reporting success; record failed or partial
jobs without automatically submitting another paid generation.

## Routing

Use this entrypoint for a video-generation request without an explicit provider. Honor a named provider and use the compatible live schema; the `openai` or `google-ai` operator may provide that selected route. Video editing belongs to `rudi-video-editor`. Assign one submission/job owner and resume its returned job instead of submitting through a second provider skill.

Use the live `stack:video-generator` schema. Tool names include `list_video_models`, `generate_video`, `get_video_job`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
