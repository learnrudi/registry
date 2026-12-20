---
name: "Social Media Publisher Operator"
description: "Validate content, media and destinations for social posts. Check readiness before approved publishing and verify the platform receipt."
version: 1.0.2
category: "communication"
tags:
  - rudi
  - operator
  - social-media-publisher
  - capability:publish
  - domain:content-production
requires:
  stacks:
    - stack:social-media-publisher
---

# Social Media Publisher Operator

Verify platform, identity, content, media and visibility. Validate and check readiness before approved publishing. Submit once and verify the platform receipt. Reconcile pending attempts before resubmitting.

Use the live `stack:social-media-publisher` schema. [Tool names](references/tool-names.md)

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
