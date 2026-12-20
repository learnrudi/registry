## Task

Convert or refine an HTML document so it reads like a polished Word/PDF document: fixed letter-size pages, black-and-white legal or business styling when appropriate, balanced page breaks, no overflow, and no awkward white-space gaps except where intentional.

Use this for:
- consulting agreements, PSAs, MSAs, SOWs, contracts, legal-style docs
- proposals and client packets that need browser review and print/PDF export
- HTML versions of Word documents
- fixing paginated HTML after comparing against a DOCX/PDF render

## Core Process

1. **Identify the document role.**
   - PSA/MSA/contract: simple legal styling, black and white, Times-style font, no decorative design.
   - Proposal/SOW/client packet: can use branded styling, but still needs clean print behavior.
   - Keep umbrella legal terms in the PSA/MSA and project-specific scope, selected option, pricing, milestones, and handoff terms in the SOW.

2. **Use a reference render when available.**
   - If a DOCX/PDF exists, render or inspect it first.
   - Use it to learn the expected density, page count, typography, and signature layout.
   - Do not assume text extraction is enough; visual page flow matters.

3. **Make real page boxes in HTML.**
   - Wrap the document in `.document`.
   - Wrap each page in `<section class="page">`.
   - Use letter geometry:

```css
.document {
  padding: 24px 0;
}

.page {
  width: 8.5in;
  min-height: 11in;
  margin: 0 auto 24px;
  padding: 0.75in 0.8in;
  background: #ffffff;
  break-after: page;
  page-break-after: always;
}

.page:last-child {
  break-after: auto;
  page-break-after: auto;
}

@media print {
  @page { size: letter; margin: 0; }
  .page {
    width: auto;
    min-height: auto;
    margin: 0;
    box-shadow: none;
  }
}
```

4. **Balance page breaks by content, not by section count.**
   - Start with logical breaks, then rebalance.
   - Avoid single-clause pages unless the clause is intentionally isolated.
   - It is normal for legal clauses to continue across pages.
   - Keep signature blocks together.
   - A signature page can have more white space than body pages.

5. **Measure page fit in Chrome.**
   - At 96 DPI, letter page height is `1056px`.
   - Each `.page` should measure no more than `1056px` high.
   - For body pages, aim for bottom whitespace around `0.75in` to `2.5in`.
   - For signature pages, more whitespace is acceptable.

Use a measurement pass like:

```js
const data = await page.$$eval(".page", els => els.map((el, i) => {
  const pageRect = el.getBoundingClientRect();
  const children = [...el.children].filter(child => getComputedStyle(child).display !== "none");
  const rects = children.map(child => child.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
  const bottom = Math.max(...rects.map(r => r.bottom));
  return {
    page: i + 1,
    height: Math.round(pageRect.height),
    over: Math.max(0, Math.round(pageRect.height) - 1056),
    bottomWhite: Math.round(pageRect.bottom - bottom),
    bottomWhiteInches: +((pageRect.bottom - bottom) / 96).toFixed(2),
    start: el.innerText.trim().slice(0, 65),
    end: el.innerText.trim().slice(-75)
  };
}));
```

6. **Iterate deliberately.**
   - If a page overflows, first move a section or paragraph to the next page.
   - If several pages are sparse, merge adjacent sections before shrinking type.
   - If only a few pixels overflow, make a tiny spacing adjustment.
   - Prefer clean page breaks over cramming.
   - Do not hide overflow to make the metric pass.

7. **Create a contact sheet for visual QA.**
   - Screenshot each `.page`.
   - Build a thumbnail contact sheet.
   - Visually inspect all pages for:
     - large unintended gaps
     - clipped content
     - overlapping lines
     - signature blocks split across pages
     - local file paths or internal notes
     - stale pricing or stale dates

8. **Run content hygiene scans.**
   - Search for local paths: `absolute home directories`, `file://`, `docs/`, `located at`.
   - Search for stale commercial terms, old dates, and obsolete pricing.
   - For legal/business docs, confirm the agreement body and SOW separation is correct.

## Acceptance Criteria

- HTML parses cleanly.
- Every `.page` fits the intended letter page height.
- No body page has avoidable oversized whitespace.
- Final signature page has enough room to sign.
- Client-facing copy contains no local file paths, workspace paths, or internal notes.
- Any DOCX/PDF reference mismatch is either corrected or explicitly noted.
- The user can reload the browser and see the finished paginated document.

## Notes

This workflow is not about making a web page. It is about making an HTML file behave like a reviewed Word/PDF document while keeping it editable in code.
