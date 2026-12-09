# Accessibility

The target is **WCAG 2.1 AA in intent**. This is not a conformance claim: the
automated checks below cover markup and keyboard journeys, but no screen-reader
or full WCAG audit has been run.

## What is checked automatically

`tools/check-a11y.mjs` audits all eight shipped pages for:

- a language declaration and a viewport meta tag
- exactly one `h1`
- a label or accessible name for every form control
- every `label[for]` pointing at a real control
- a non-empty accessible name for every button
- dialog semantics (`role="dialog"`, `aria-modal`, real `aria-labelledby` /
  `aria-controls` targets)
- a live status region
- `alt` text on images
- a `:focus-visible` style
- a `prefers-reduced-motion: reduce` block
- `aria-hidden="true"` on decorative icon-only spans

`tools/browser-journeys.mjs` checks in real headless Chrome (Edge fallback):

- Tab reaches the input and the Transform button; Enter transforms
- the quote-card modal opens by keyboard, traps Tab focus and closes on Escape
- no horizontal overflow at 360 px and 1280 px
- the page still transforms with all remote requests blocked, using bundled fonts

`tools/check-css.mjs` checks stylesheet balance and the reduced-motion block.

## Known gaps

- **No axe-core or equivalent.** Adding it would introduce a dev dependency;
  the project ships with none. A one-off audit in a browser's accessibility
  tools is welcome, but not part of `npm test`.
- **No screen-reader run.** Names, roles and live regions are checked
  statically; actual announcements (especially the seven dashboard outputs) have
  not been listened to.
- **Contrast is measured for the shared styles, not for every page-local rule.**
  `tools/check-contrast.mjs` runs in `npm test` and checks each text colour in
  the shared blocks and the dashboard stylesheet against its real background,
  including gradient stops and alpha-blended fills, at the right bar for its
  font size. The quote card's large label ink is checked by
  `tools/test-quotecard.mjs`. A one-off browser audit can still catch issues
  the static pairings do not model.
- **Zoom and reflow are not tested** beyond the two viewport widths. The
  browser journey checks sideways overflow, not text spacing at 200% zoom.
- **Focus order is only covered on the main journey**, not every control.
- **Dynamic output on the dashboard** has one status message rather than one
  live region per style; announcing seven results individually would be noisy.

## Conventions

- Icon-only spans use numeric HTML entities and carry `aria-hidden="true"`; the
  adjacent visible text carries the name.
- No literal emoji in UI text. `tools/check-words.mjs` flags them in content.
- Status changes go through an existing `role="status"` region.
- New controls need a `<label for>` (or `aria-label`), and `check-a11y.mjs`
  fails without one.

If you change the palette, `check-contrast.mjs` fails below WCAG AA; add the
new text/background pairing to its family map if it introduces a new surface.
If you add a dialog or a new live region, extend `check-a11y.mjs` so the next
change cannot silently remove the semantics.
