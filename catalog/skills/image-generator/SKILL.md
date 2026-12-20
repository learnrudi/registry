---
name: "Image Generator Operator"
description: "Generate images from a brief or references when the user leaves the provider open. Honor the host’s required image tool and any explicit provider choice."
version: 1.0.3
category: "media"
tags:
  - rudi
  - operator
  - image-generator
  - capability:generate
requires:
  stacks:
    - stack:image-generator
---

# Image Generator Operator

## Routing

Use this entrypoint for an image request without an explicit provider. Discover supported models; honor provider and runtime requirements. For an explicit Midjourney request, use the `midjourney` skill for its session, reference, submission and export safeguards. For explicit OpenAI or Google requests, use the matching provider operator only when that route is available. Do not silently switch a chosen provider or duplicate a paid generation.

Use the live `stack:image-generator` schema. [Tool names](references/tool-names.md)

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
