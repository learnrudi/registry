---
name: "Twilio SMS Operator"
description: "Inspect Twilio SMS history or send an explicitly approved text. Verify the sender, recipient and final message before delivery."
version: 1.0.2
category: "communication"
tags:
  - rudi
  - operator
  - twilio-sms
  - capability:communicate
  - provider:twilio
requires:
  stacks:
    - stack:twilio-sms
---

# Twilio SMS Operator

## Task Routing And Verification

Use `twilio_config_status` to verify readiness without exposing credentials. Resolve
the exact recipient, sender and final message body; a search/read request does not
authorize sending. After an authorized `twilio_send_sms`, retain the returned SID
and use `twilio_get_message` to inspect status. Distinguish accepted/queued from
delivered. Check message history before retrying an uncertain send to avoid duplicates.

Use the live `stack:twilio-sms` schema. Tool names include `twilio_config_status`, `twilio_send_sms`, `twilio_list_messages`, `twilio_get_message`.

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
