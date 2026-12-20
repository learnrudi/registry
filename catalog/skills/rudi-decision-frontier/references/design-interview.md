# Challenge a design

Work in chat and keep the repository read-only. Check the code and existing decisions first. Look for CONTEXT-MAP.md and use the right domain's CONTEXT.md and docs/adr/. A single-context project may use root-level documents.

Test an assumption with a concrete example or failure case. Show where the code, a previous decision or the glossary contradicts the proposal. Suggest a precise term if one word has several meanings. Ask one consequential question at a time, give your recommendation and wait. Skip questions the repository can settle. Reflect accepted choices and any open ones in the plan.

## When the user separately requests documentation

Record only accepted decisions within the authorized files. Create a document only when it has content. Keep CONTEXT.md a glossary. Give the preferred project term, a one- or two-sentence definition and variants to avoid. Put context relationships in the map.

Suggest an architecture decision record only for a real tradeoff that would be costly to reverse and hard to understand later. Use the next sequential `docs/adr/NNNN-slug.md` in the owning context. Give the decision, context and reasoning in a few sentences. Include status, alternatives or consequences where useful. Check the diff and links. Documentation approval never authorizes implementation.

Optional formats for approved documentation edits. [CONTEXT template](CONTEXT-FORMAT.md) [ADR template](ADR-FORMAT.md)
