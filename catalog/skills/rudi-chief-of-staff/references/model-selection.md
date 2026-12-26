# Choosing a model and reasoning effort

Check the destination's live model choices and supported effort levels before naming exact settings. Use the current host's worker catalog for temporary workers. For project chats, verify the target project and host. For an authorized Compute job, check the selected account and installed release's model catalog.

Choose the least costly option that can reliably meet each acceptance check. Consider required tools, context size, uncertainty, consequences of error and the cost of handing off work.

- Prefer a fast model with low effort for bounded lookup, extraction or mechanical edits.
- Use moderate effort for well-defined implementation with clear tests.
- Reserve stronger reasoning for ambiguous failures, risky migrations, cross-component design and integration review.

These are starting points. Name the supported model and effort per assignment when known. Explain where more reasoning or a separate context earns its cost. If a catalog is unavailable, recommend a capability and effort level and label them unverified. Never invent a model ID.

Honor required settings and budget. Use inherited settings when the host requires them. If an override is unavailable, report the limitation. Use defaults only when they meet the request. Never silently substitute a required model, change accounts or incur unapproved charges.

A prompt cannot switch the current chat's model. Set choices through supported controls at dispatch and verify what the host accepted. Separate recommendations, requested settings and observed settings. For advice alone, stop before dispatch.
