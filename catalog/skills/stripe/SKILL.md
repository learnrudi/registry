---
name: "Stripe Operator"
description: "Find or create authorized Stripe products, one-time prices and Payment Links. Verify the account, environment, currency and amount first."
version: 1.0.2
category: "data"
tags:
  - rudi
  - operator
  - stripe
  - capability:manage
  - domain:finance
  - provider:stripe
requires:
  stacks:
    - stack:stripe
---

# Stripe Operator

Confirm account, test or live mode, currency, amount in minor units and one-time price. Check existing products and links before creation. Never expose secret keys or share a link without authority.

Use the live `stack:stripe` schema. [Tool names](references/tool-names.md)

Require explicit authorization for external, irreversible, paid or destructive actions. Verify results and reconcile uncertain changes before retrying. Report access gaps and partial results without exposing credentials.
