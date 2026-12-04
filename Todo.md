# Text Repriser Collection — Open Work

Previous UX checklist (declutter, contrast, spacing, quick-sample pills) is shipped; git history keeps it.

## 1. Say when something is silently truncated

- [ ] **Share link text cap:** Input over `SHARE_MAX_TEXT` (1200 chars), or a fragment trimmed to fit `SHARE_MAX_HASH`, is cut with no notice while the button still says "Share link copied". Change the status to "Share link copied (first N characters)" when the payload was trimmed. `tools/sharelink.js`; pass the final length into `shareCopyText`.
- [ ] **Saved-quote cap:** Saving a 51st quote drops the oldest at `SQ_MAX` (50) without saying so. Change "Quote saved" to "Quote saved (oldest removed)" when the cap displaced one. `tools/savedquotes.js`.
- [ ] **Tests:** one check in `tools/test-sharelinks.mjs` and one in `tools/test-savedquotes.mjs` that the message names the truncation.
- [ ] Repaste shared blocks (`node tools/paste-shared.mjs`) and rebuild `index.html`; bump `CACHE_VERSION` in `sw.js` because pages change.

## 2. Pin line endings (own commit, no code mixed in)

- [ ] **Add `.gitattributes`:** `text eol=lf` for `tools/**`, `index.html`, `manifest.json`, `sw.js`, `package.json` and docs. Leave the six style pages alone — their mixed endings are documented and byte-spliced.
- [ ] **Verify no reformatting:** `node tools/paste-shared.mjs`, `npm test`, `git diff --stat`. Stop and revert if `test-reproducible` flags drift.
