# Text Repriser Collection

A collection of single-page web apps that rewrite modern English into seven
literary, historical and corporate styles. Everything runs client-side in the
browser. Each page is fully self-contained (bundled word data, CSS, and
JavaScript) with zero dependencies.

![Shakespeare Text Repriser](./Screenshot.png)

## Live Demo

Hosted with GitHub Pages: **[Live site](https://cuber7649.github.io/shakespeare-repriser/)**

| Page | Link |
| ----- | ---- |
| Dashboard (all styles at once) | [Open](https://cuber7649.github.io/shakespeare-repriser/index.html) |
| Shakespeare | [Open](https://cuber7649.github.io/shakespeare-repriser/shakespeare.html) |
| Pirate | [Open](https://cuber7649.github.io/shakespeare-repriser/pirate.html) |
| Victorian | [Open](https://cuber7649.github.io/shakespeare-repriser/victorian.html) |
| Chaucer | [Open](https://cuber7649.github.io/shakespeare-repriser/chaucer.html) |
| Yoda | [Open](https://cuber7649.github.io/shakespeare-repriser/yoda.html) |
| Norse | [Open](https://cuber7649.github.io/shakespeare-repriser/norse.html) |
| Corporate | [Open](https://cuber7649.github.io/shakespeare-repriser/corporate.html) |

The site is installable: browsers that support web apps will offer to install
it from `manifest.json`, and iOS users can use Share → Add to Home Screen. Over
secure contexts (https, or localhost for testing), a service worker caches all
eight pages and the icons, so the app also opens offline. Opened as a local
`file://` page, no service worker is registered.

## Styles

| Page | Style | Example |
| ---- | ----- | ------- |
| `shakespeare.html` | Elizabethan English | "how are you" → "How dost thou fare" |
| `pirate.html` | Golden Age of Piracy | "you are my friend" → "Ye be my matey" |
| `victorian.html` | Victorian English | "really" → "Truly"; "you are" → "One is" |
| `chaucer.html` | Middle English | "you are happy" → "Thou art blisful" |
| `yoda.html` | Jedi Master speech | "you are brave" → "Brave, you are"; "I love the bright sun" → "The bright sun, I love" (object–subject–verb) |
| `norse.html` | Vikings and Norse myth | "you are happy" → "Ye are merry" |
| `corporate.html` | Corporate email-speak | "I think we should fix this problem later" → "It is my considered view that we should remediate this challenge going forward" |

Yoda is deliberately conservative: it reorders a clear subject–verb–object or
copular clause and leaves ordinary prose in its original order when the parser
cannot be sure. Corporate also leaves sentences it cannot safely rewrite —
bare "do", "it's" and unclear auxiliary forms — in their original wording.
The other five styles rewrite every sentence they can.

## Features

- **Themed word replacement** — hundreds of verbs, adjectives, nouns, and phrases per style
- **Sentence-level transforms** — e.g. "I want to" becomes "my heart hungereth to" (Norse) or "I be yearning to" (Pirate)
- **Contraction handling** — e.g. "don't" becomes "thou dost nat" (Chaucer) or "ye do not" (Norse)
- **Random quotations** — Shakespeare, Austen, the Hávamál, pirate sayings, Jedi wisdom, and original corporate buzzword wisdom
- **Themed insults** — e.g. "ye scurvy dog", "thou cherl", "you insufferable bounder"; Corporate uses family-friendly passive-aggressive phrases such as "per my last email" and "as previously mentioned"
- **Dramatic asides and stage directions** — e.g. "[The longship sets sail.]"
- **Metaphors and similes** — e.g. "as fierce as a berserker", "as wild as the open sea"
- **Sentence inversion** — reordered syntax for emphasis
- **Transformation settings** — a three-stop intensity slider (Light, Balanced,
  Dramatic) plus toggles for opening phrases, metaphors and similes, stage
  directions and asides, and sentence inversion, on every page and the
  dashboard. Balanced with everything on matches the original behaviour;
  choices are remembered in your browser and follow you between pages, and a
  Reset button restores the defaults. The seed field, stage directions and
  sentence inversion sit behind an Advanced settings disclosure
- **Reproducible runs** — an optional Seed field pins the random choices, so
  the same input, settings and seed give the same output; leave it empty for a
  fresh variation on each click
- **Shareable links** — a Copy Link button puts the text, style, settings and
  seed in the URL fragment, so opening the link reproduces the run; the text is
  capped and the fragment never leaves the browser
- **Style-switcher navigation** — move between styles from any page
- **Side-by-side dashboard** — one input, all seven styles at once, on `index.html`
- **Original/output comparison** — a Compare button beside every result opens
  a word-by-word diff of your input against the rewrite, lining the two up and
  marking what changed
- **Quote card export** — turn any style's output into a shareable 1080×1350
  PNG, previewed before you save it. Pick a skin (the page's own look,
  parchment, midnight, or verdant), a background (lit parchment, flat, or
  wash), text alignment, and whether the original text appears in a band
  beneath the quote. Authored asides and stage directions are stripped so only
  the speech appears; bracketed text you wrote yourself stays. Long text shrinks
  to fit the card (never below a readable
  size), and the preview warns you when it had to shrink a lot or when the end
  has been cut short. Open it from the dashboard or from the Make Card button
  beside Copy and Save on every style page.
- **Saved quotes** — keep a list of quotes you like: Save stores the output
  together with your original input, the style, the settings, and an optional
  title (up to 50 quotes, newest first), shared by the dashboard and every
  style page. Search the list, filter by style, load a quote back with Use,
  regenerate it with Re-run, delete single rows or clear everything (the clear
  button asks you to confirm first), export to `repriser-quotes.json`, and
  import that file back: the page reports how many quotes were added or
  skipped, duplicates are skipped, and malformed files are rejected with a
  message
- **Installable web app** — `manifest.json` plus generated icons, no backend
- **Agent-friendly live site** — `llms.txt` describes the pages, a `window.Repriser` object transforms text from page context, and stable `data-agent-action` hooks work on every page
- **Keyboard shortcut** — press Ctrl+Enter to transform
- **Copy to clipboard** — supported on local files and HTTPS, with an announced confirmation
- **Surprise Me!** — one click inserts a random, family-friendly sample sentence into the input and immediately runs the transformation. The same sentence never appears twice in a row. Three quick-sample chips beside it fill in a ready-made scenario and transform it in one click.
- **Responsive layout** — verified from mobile to desktop viewports
- **Screen-reader support** — live regions announce results and copy confirmations; every input has a real label
- **Reduced-motion support** — all decorative animation stops when the OS asks for it
- **Family-friendly content** — all word lists audited; no profanity, slurs, or explicit material, enforced by a test over every line the site can display

## Getting Started

No build step or installation is required — the pages run straight from
`file://` or from any static file server you prefer.

1. Open `index.html` for all styles at once, or any single style page (start
   with `shakespeare.html`), or use the live demo above.
2. Enter modern English text in the input field.
3. Click the transform button, or press **Ctrl+Enter**.
4. Copy the result with the **Copy to Clipboard** button.

> `index.html` is a generated file. Editing it directly will be overwritten the
> next time the dashboard is rebuilt; change a style page instead.

## Examples

| Input | Style | Output |
| ----- | ----- | ------ |
| `hello how are you today` | Shakespeare | Hail how dost thou fare this day |
| `hello how are you today` | Pirate | Ahoy how be ye today |
| `hello how are you today` | Chaucer | Hail how fareth thou today |
| `hello how are you today` | Norse | Hail how fare ye this day |
| `I am so happy to see my friend` | Pirate | I be so jolly to spy my matey |
| `I am so happy to see my friend` | Chaucer | I am so blisful to seen my freend |
| `we will travel tomorrow and find the treasure` | Victorian | We will journey the morrow and come upon the treasure |
| `the warrior is strong` | Norse | The berserker is mighty |
| `you are brave` | Yoda | Brave, you are |
| `I like pie` | Yoda | Pie, I like |
| `he whispered a terrible secret` | Yoda | A terrible secret, he whispered |
| `the old king ruled the land` | Yoda | The land, the ancient king ruled |

> These are single runs at seed 2. Output varies each time — openings,
> interjections, metaphors, alliterations, asides and stage directions are all
> rolled at random, so `"hello how are you today"` might equally come out as
> `"Hail how as I live dost thou fare this day"`. Regenerate the tables with
> `node tools/check-readme.mjs --write`.

## Project Structure

```text
shakespeare-repriser/
├── index.html         # Dashboard: all seven styles side by side (generated)
├── shakespeare.html   # Elizabethan style (original page)
├── pirate.html        # Pirate style
├── victorian.html     # Victorian style
├── chaucer.html       # Middle English style
├── yoda.html          # Yoda speech style
├── norse.html         # Norse style
├── corporate.html     # Corporate email style
├── manifest.json      # Web app manifest, for installability
├── icon-180.png       # App icons (generated)
├── icon-192.png
├── icon-512.png
├── icon-round-192.png # Round "any" icons, with transparent corners
├── icon-round-512.png
├── icon.svg           # Scalable SVG favicon (generated)
├── fonts/             # Bundled Cinzel, Cormorant Garamond and Unifraktur woff2 + OFL licences
├── og/                # Link-preview images, one per page (generated)
├── sw.js              # Offline cache (hand-written; bump CACHE_VERSION on deploy)
├── package.json       # build and test commands (no dependencies)
├── llms.txt           # agent-readable guide to the live site and its page API
├── README.md
├── AGENTS.md          # contributor/agent guide: architecture invariants and workflow
├── DEVELOPMENT.md     # pipeline, settings, adding a style, running one test
├── CONTRIBUTING.md    # required pre-PR steps
├── CONTENT_POLICY.md  # family-friendly rules and reviewed exceptions
├── WORDLISTS.md       # dictionary format and how to change an entry
├── ACCESSIBILITY.md   # what is tested, target level and known gaps
├── LICENSE            # MIT license
├── Screenshot.png
└── tools/             # build + test tooling (not shipped to the browser)
```

Each `.html` file is a standalone app: open it directly in a browser or serve the
directory with any static file server. There are no shared runtime files.

Two files here are **generated** rather than hand-written:

- **`index.html`** — the side-by-side dashboard. It is the one page that needs
  every dictionary in a single file, so it is built from the seven style pages by
  copying each page's dictionaries, engine, helpers and transform function
  verbatim. That keeps this repository free of shared runtime files; the
  generator removes the duplication, and `verify-dashboard.mjs` compares the
  dashboard's output with every style page, so drift fails the suite rather
  than shipping silently.
- **`icon-*.png`, `icon.svg` and `manifest.json`** — drawn programmatically, so
  there is no image editor in the loop; the artwork is a round medallion on a
  square canvas, which keeps the install and iOS home-screen icons maskable-safe,
  and the SVG is the crisp primary favicon in browsers that support it.

The generator and test scripts live in [`tools/`](./tools/README.md), with a
README of their own. Shared logic — transformation settings, saved quotes, the
comparison view, the quote-card modal — lives once under `tools/` and is pasted
verbatim into every page, so each page stays a standalone file. That pasting is
deliberate: it is what lets the whole site work from `file://` with no runtime
dependency, no module loader and no build step for visitors. The cost is larger
pages (about 160 KB each, around 200 KB for Yoda) and several copies to update when shared logic
changes; `paste-shared.mjs --check` fails the suite when a copy drifts. To
change it:

1. Edit the file under `tools/`, never its pasted copies inside the `.html`
   pages or `index.html`.
2. Run `node tools/paste-shared.mjs` to repaste all seven style pages and
   rebuild the dashboard.
3. Run the suite before committing:

```bash
npm run build   # regenerate index.html from the seven style pages
npm test        # run the whole suite (36 steps, ~10 s)
```

`npm test` includes `paste-shared --check`, which fails the build the moment a
pasted copy or a generated file no longer matches its source; the same check
runs in `node tools/prepush-check.mjs`.

There are no dependencies — `npm install` is never needed.

## Browser Support

Tested in headless Chrome, with Edge as a fallback, on desktop and at mobile
widths by the automated suite. Firefox, Safari and iOS have been tested manually.
No internet connection is needed: the display fonts ship with
the pages.

## Privacy

Everything runs in your browser, on your device: there is no backend,
account, analytics, or tracking of any kind. Saved quotes live in your
browser's `localStorage` under `repriser.savedQuotes` and your transformation
settings under `repriser.settings`, shared between this site's pages on the
same origin (the dashboard and all seven styles) and never sent anywhere. Share
links carry their payload in the URL fragment, which browsers never send to a
server. The pages make no third-party network requests; fonts are bundled with
the site.
Clearing site data removes both — use Export first if you want to keep your
saved quotes.

## License

MIT licensed: free to use, including commercially, with no attribution
required. The full terms are in [`LICENSE`](./LICENSE), and `package.json`
declares `"license": "MIT"`. The bundled fonts are third-party and stay under
their SIL Open Font License; see `fonts/OFL-*.txt`.
