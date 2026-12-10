# Yoda inversion and card themes

## In progress

- None.

## Todo

- Decide whether `CACHE_VERSION` needs another bump: the preset, dictionary,
  text-size slider and Surprise Me reseed touched cached files after v24, so
  per the standing rule it was left at v24.
- Lighthouse report: user will run it once the site is live.

## Done

- Asked and answered all behaviour questions.
- Yoda: Light keeps word swaps and phrases but never inverts; Balanced and
  Dramatic invert every safe clause; invert toggle is the master switch.
- Added modal + verb, possessed-NP and demonstrative copular inversion. Fixed
  replies and "This is the way" stay put.
- Added seven named card skins (ocean, slate, rose, amber, forest, orchid,
  charcoal); ten named skins plus auto. Contrast gate passes.
- Moved asides and inversion toggles out of Advanced settings; only Seed remains
  behind the disclosure on all eight pages.
- Preset chips now use engine-rewritten sentences ("We are ending our old
  friendship", "We need a big apple and fresh bread"); Corporate has its own
  workplace Surprise Me pool.
- Expanded Corporate word/phrase tables: 100% engine-only rewrite on the
  117-line corpus with all optional additions disabled, now locked by a
  permanent 99% coverage gate in `test-corporate.mjs`.
- Added a 70–130% text-size slider to the quote-card modal, with live preview
  and a test locking the rendered font change.
- Surprise Me now reseeds once from the clock on a fresh page when no seed is
  pinned, so the first pick changes across reloads; picks still use rand().
- Updated tests and docs; regenerated `Screenshot.png`.
- `/ponytail-review` findings fixed; debt-marker scan clean outside `tools/`.
- `npm test` passes all 36 steps.
