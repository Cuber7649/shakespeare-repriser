# AGENTS.md — Working on shakespeare-repriser

Read this before changing anything. The repo has hard invariants that tests
enforce; violating them fails `npm test` or corrupts generated files. After the
operational sections come the "why" content — engine design, content judgment
calls, known open work, git conventions and a compressed history.

## What this is

A collection of eight single-page web apps (dashboard + seven styles) that
rewrite modern English into literary, historical and corporate styles.
Everything runs client-side; zero dependencies; no build toolchain beyond
plain Node scripts
in `tools/`. Live on GitHub Pages.

## Architecture invariants

1. **Every `.html` page is fully standalone.** Shared logic lives once under
   `tools/` and is pasted **verbatim** into each page by
   `tools/paste-shared.mjs` — 16 blocks: nine JS (`options.js`,
   `savedquotes.js`, `compare.js`, `cardui.js`, `cardpage.js`, `quotecard.js`,
   `surprise.js`, `sw-register.js`, `sharelink.js`), four CSS (`options.css`,
   `savedquotes.css`, `compare.css`, `card-modal.css`), three HTML
   (`options.html`, `savedquotes.html`, `card-modal.html`).
   Edit the file under `tools/`, never the pasted copy inside a page.
   The generator/test side of the style list lives once in `tools/styles.mjs`;
   consumers derive their arrays and maps from its exports. Adding a style still
   needs its page, switcher links, `quotecard.js` palette and `sw.js` cache
   entry — `test-links.mjs` and `test-serviceworker.mjs` gate the last three.
2. **Never hand-edit generated files:**
   - The pasted copies inside the seven style pages.
   - `index.html` — built from the style pages by `tools/build-dashboard.mjs`
     (`npm run build`); copies each page's dictionaries, engine, helpers and
     transform function verbatim so the dashboard cannot drift.
   - `manifest.json`, `icon-180/192/512.png`, `icon-round-192/512.png`,
     `icon.svg` — drawn by `tools/build-icons.mjs` from shared `GEO` constants.
     The maskable PNGs and the iOS `icon-180.png` are full-bleed: opaque navy
     reaches every edge and the foreground stays inside the maskable safe zone,
     so an Android launcher mask cannot expose a white plate. The `any` icons
     are round PNGs with transparent corners for the Windows taskbar; iOS and
     Android keep the full-bleed files. `manifest.json` looks hand-written and
     is not: a direct edit renders, commits, deploys, then vanishes on the next
     `build-icons` run.
3. **`Screenshot.png` is hand-maintained**, not part of the suite. Regenerate
   only deliberately: `node tools/build-screenshot.mjs` (pins Math.random for
   reproducibility, drives headless Edge over CDP, waits for webfonts, skips
   cleanly if Edge is absent). It was once wired into the suite and silently
   overwrote the committed image every run — that is how a stale one survived
   a page removal.
4. **`sw.js` cache version is manual.** Bump `CACHE_VERSION` on every deploy
   that changes a cached file, or returning visitors keep the previous version.
   `test-serviceworker.mjs` checks the cache manifest against
   `tools/styles.mjs`, but not the version string — that bump is the
   deployer's job.
5. **Determinism:** every style page seeds its own PRNG (mulberry32). Any new
   randomness must go through `rand()`, never `Math.random()` — one unseeded
   call voids the whole regression suite (`snapshot.mjs`/`compare.mjs`).
6. **Line endings:** generated output (`index.html`, `manifest.json`) is pure
   LF. The seven style pages have mixed endings (~1088 CR bytes each from pasted
   blocks) — when splicing, be byte-precise; the tools are LF. If you add a
   generator, normalise on write and add it to `test-reproducible.mjs`.
7. **Design language:** parchment/medieval throughout; the six original style
   pages share one visual template. Corporate uses a cool corporate theme.
   Existing animation names: `quillBob`, `floatA`,
   `floatB`, `cardIn`, `outputGlow`, `btnSparkle`.

## Workflow

```bash
# 1. Edit the source under tools/ (never a pasted copy or a generated file)
# 2. Repaste shared blocks into all pages + rebuild the dashboard:
node tools/paste-shared.mjs
# 3. Run the full suite (36 steps, ~10 s):
npm test
# 4. Commit, then:
node tools/prepush-check.mjs   # MUST run AFTER committing (staleness vs HEAD)
```

- `npm run build` alone regenerates only `index.html`.
- No `npm install` — there are no dependencies. Node built-ins only.
- Any individual script runs directly, e.g. `node tools/verify-dashboard.mjs`.
- Review engine/word-list changes with the snapshot diff:
  `node tools/snapshot.mjs before.json` → edit → `node tools/snapshot.mjs after.json`
  → `node tools/compare.mjs before.json after.json` (blast radius + defect
  census). `pick` is index-based, so removing or reordering word-list entries
  shifts every seeded output downstream — that is expected; the diff tells you
  whether the shift is proportionate to the edit.

## Engine

- The replacement engine is a **single-pass longest-match**, not the old
  cascade of ~900 sequential whole-sentence regexes. It sits between banner
  comments (`// ============ REPLACEMENT ENGINE ============`) in each style
  page; `build-dashboard.mjs` extracts that block verbatim, so **if you change
  the engine, change all six original pages**; Corporate has its own
   case-preserving copy.
- The RNG is seeded mulberry32: each page has `_randomSeed`, `_rngState`,
  `seedRandom(seed)`, `rand()`, `pick(arr)`, `chance(p)`. The dashboard
  derives a per-run seed from `Math.random()` and advances it per click, then
  passes `(baseSeed + i) >>> 0` to each style. If a test fails
  nondeterministically, look for an unseeded `Math.random()` first.
- Quirk: the page never reseeds itself. `_rngState` starts at 0 and advances
  with every `rand()`, so a freshly loaded page returns the same output for the
  same input on the first click and a different one on the next; a reload
  resets the sequence. The optional Seed field calls `seedRandom()` before the
  main function, pinning a run; an empty field keeps the advancing sequence.
  The dashboard derives a per-run seed unless the field is filled. Tests seed
  explicitly through `seedRandom()`. The suite runs in Node only; real-browser
  coverage is `browser-journeys.mjs` in headless Chrome (Edge fallback).
- **Yoda's contract (deliberate):** Balanced and Dramatic invert every clear
  copular or subject–verb–object clause; Light never inverts. Prose the parser
  cannot safely reorder still comes back in its original order, and the
  Sentence inversion toggle is a master switch for all reordering.
  `test-yoda.mjs` locks the 100% reorderings, the no-op cases and the toggle.
  Do not "fix" the no-op cases by loosening the object guard — they are
  holdout-accuracy fixes.

## Content rules

- **Family-friendly** everywhere: no profanity, slurs, or explicit material;
  `test-content.mjs` enforces this over every displayable line.
- **No emoji in UI** — use HTML entities (e.g. `&#128220;`) if a pictogram is
  needed; literal emoji characters fail review/tests.
- **Voice:** literary/historical parody, warm not mean. Insults stay playful.
- README examples must match real output — `check-readme.mjs` parses both
  example tables and checks them across corpus seeds (any matching run passes,
  since output is randomised). `readme-features.mjs` verifies every feature
  bullet's quoted strings exist in the code.

### Content judgment calls (from the project owner — do not "helpfully" undo)

`test-content.mjs` enforces the mechanical parts; the reasoning below is not
obvious from a diff and was settled deliberately:

- **Slavery is never a punchline.** The four Norse roasts that used
  `thrall`/`slave` were reworded to attack conduct instead ("withered old
  fool", "craven liar", …): it is not humour about a vice, it uses a real
  historical oppression as the punchline. The ban is **scoped to roasts on
  purpose** — two pirate quotes argue _against_ slavery ("I'd rather be a free
  man…", "Better dead than to be a slave") and must stay; a blanket ban would
  delete them.
- **Drunkenness, filth and oath-breaker roasts were deliberately KEPT** (an
  earlier recommendation to strip them was wrong): drunkenness and disease
  imagery are in scripture, attacking liars and traitors is pro-virtue, and
  sanitising would gut Chaucer/Shakespeare/pirate voice — inauthenticity is
  its own disrespect. Shakespearean comic abuse ("thou knob of a dunghill")
  stays for the same reason.
- **Scans must use word boundaries.** Naive substring matching produced 18
  false positives: `arse` inside "co**arse**r", `prick` in _"the pricking of
  my thumbs"_ (canonical Shakespeare), `slave` in the anti-slavery quotes,
  `damn` in _"Out, damned spot!"_. Every reviewed exception lives in
  `ALLOWED` with a written reason — new ones need a reason too. Secret
  scanning has the same trap (the dictionaries contain `secret`→`mystery`,
  `_TOKEN_CHAR`, the Chaucer phrase "with token and tryste"), so
  `prepush-check.mjs` matches credential _shapes_, not bare words.

## Known open work

- **Known cosmetic artefact:** a ~6px stray mark in the textarea of
  `Screenshot.png`, composited by headless Edge; survives
  `caret-color: transparent`, `cursor: none` and moving the virtual pointer.
  ~3px at README width. Documented rather than fixed — suppressing it is not
  worth the machinery.

## Testing

`npm test` = `tools/run-all.mjs`, which runs everything in
`tools/README.md`'s table in order. Highlights:

- `paste-shared.mjs --check` — pasted copies byte-match `tools/` sources.
- `verify-dashboard.mjs` — dashboard output matches every style page.
- `browser-journeys.mjs` — real headless Chrome over CDP (Edge fallback):
  transforms on every page, settings persistence, saved-quotes flow, card export,
  keyboard nav, responsive overflow, console errors. **Skips (exit 0) when no
  browser is present; `REQUIRE_BROWSER=1` makes it fail instead.**
- `smoke-dashboard.mjs` ×3 — full DOM in a `vm` with a fake canvas at dpr
  1/2/3; exercises the modal via `initCardUI({ themes, render, download })`
  with injected fakes.
- `check-a11y.mjs`, `check-css.mjs` — static audits (labels, focus-visible,
  reduced-motion, decorative icon spans, brace balance).
- `test-grammar.mjs` — pattern gate over all seven styles × corpus × seeds:
  pronoun case, agreement, doubled intensifiers, filler placement, stacked
  inserts, clause-crossing inversions.
- `test-edgecases.mjs`, `test-budgets.mjs` — edge inputs, timings and page-size
  budgets.
- `test-settings.mjs`, `test-savedquotes.mjs`, `test-compare.mjs`,
  `test-cardpages.mjs` — byte-identical paste checks + behaviour.
- `check-style-overlap.mjs` — reports vocabulary shared between styles and
  fails when a README input documented for two styles produces the same line.
- `test-links.mjs` — every local href resolves, all pages share one switcher.
  It was written _after_ a missing-page-link mistake: deleting a page means
  deleting its switcher links on all 7 pages and in the README.

Last line of a green `npm test`: `all steps passed`. `working tree is ready to
push` is printed by `node tools/prepush-check.mjs` after you commit.

## Platform notes (this machine)

- **Windows / cmd.exe:** `&` splits commands; findstr garbles `//`; no
  `tail`/`rg` on PATH; **`node -e` with nested quotes fails silently — write a
  temp `.mjs` file** (scratch dir: any writable directory outside the repo,
  e.g. `%TEMP%`) and run it. Heredocs do not work either: `git commit -F -`
  with `<<EOF` fails — write the message to a file and use `git commit -F
<path>`.
- **`edit` on files with CRLF endings can fail to match:** a large multi-line
  `oldString` written as LF will not match a file git normalised to CRLF.
  Prefer a small unique anchor, or write a script.
- **The live site lags the push.** GitHub Pages takes a minute or two; a
  screenshot taken from the live URL shows the _previous_ deploy (this is how
  a screenshot advertising a deleted page got committed). For a current shot,
  use the local file (`file:///<repo-root>/index.html`).
- Chrome is the primary CDP browser: `C:\Program Files\Google\Chrome\Application\chrome.exe`
  on Windows, `/usr/bin/google-chrome` on Linux, and the app bundle on macOS.
  Edge (`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`, or x64)
  is the fallback. CDP harnesses use ports 9333–9338; `connect()` delivers events
  to `on(fn)` listeners.

## Git conventions

- **Only commit when the owner explicitly asks.** This has been restated more
  than once and is checked. When you want to commit, ask.
- Do not force-push, amend, or rewrite published history unless asked;
  `git push` only on explicit instruction — publishing is the owner's call.
- The owner commits directly too: re-read `git status` and `git log` before
  assuming you know the state — they take screenshots and make commits
  mid-session.
- Commit style: imperative title, blank line, wrapped prose body ~80 columns.
  No conventional-commit prefixes.
- Run `node tools/prepush-check.mjs` after committing, before any push.

## License

`LICENSE` is MIT, also reflected in `package.json` as `"license": "MIT"`:
free use including commercial, with the copyright and permission notice kept in
copies; AS-IS disclaimer. The bundled fonts stay under their own SIL Open Font
License. Relicensing is the owner's call, not an agent's.

## Where things live

| Path | Role |
| ---- | ---- |
| `shakespeare.html`, `pirate.html`, `victorian.html`, `chaucer.html`, `yoda.html`, `norse.html`, `corporate.html` | The seven style apps (standalone) |
| `index.html` | Dashboard (generated) |
| `fonts/` | Bundled woff2 faces and OFL licences; no third-party font CDN |
| `tools/` | All build + test scripts; shared-block sources; see `tools/README.md` |
| `tools/corpus.mjs` | Test inputs and `SEEDS` |
| `tools/engine-proto.mjs` | Frozen old engine for `test-engine.mjs` |
| `AGENTS.md` | This file — invariants, workflow, judgment calls, history |
| `README.md` | User-facing docs; its tables are test-checked |
| `llms.txt` | Agent-readable guide served by GitHub Pages; describes `window.Repriser` and the `data-agent-action` hooks |
| `LICENSE` | Terms above |
