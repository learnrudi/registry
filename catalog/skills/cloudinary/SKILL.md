---
name: "Cloudinary Operator"
description: "Upload selected media to Cloudinary when authorized and verify the resulting HTTPS URL. Posting to social channels needs separate permission."
version: 1.0.2
category: "media"
tags:
  - rudi
  - operator
  - cloudinary
  - capability:manage
  - provider:cloudinary
requires:
  stacks:
    - stack:cloudinary
---

# Cloudinary Operator

Check the approved file, destination and visibility. Uploading can create a public URL. Verify the returned resource and HTTPS link. Posting remains separate.

Use the live `stack:cloudinary` schema. Tool names include `cloudinary_config_status`, `cloudinary_upload_video`, `cloudinary_get_resource`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
