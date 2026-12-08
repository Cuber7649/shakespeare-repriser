// Single source of truth for link-preview copy and image text.
//
// The "after" strings are never typed here: they come from each page's real
// engine at a fixed seed, so the meta tags and the rendered images cannot
// disagree with what the site actually produces.
//
//   og:{id}-v1.png / .jpg  -- bump VERSION when an image changes

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPage } from './harness.mjs';
import { STYLES, DASHBOARD } from './styles.mjs';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const BASE = 'https://cuber7649.github.io/shakespeare-repriser/';
export const VERSION = 'v1';
export const WIDTH = 1200;
export const HEIGHT = 630;

// Short, clearly different in every style, and family-friendly.
export const DEMO = 'The old king is here.';
const SEED = 2;

const SITE = 'Text Repriser Collection';
// Also drawn into the dashboard image, so they are part of the text the
// content-policy check sees.
export const DASH_TITLE = SITE;
export const DASH_SUBTITLE = 'One sentence, six literary styles';
const PALETTES = {
  shakespeare: { bg: '#1a1209', accent: '#d4a056', muted: '#b8956a', face: 'Cinzel' },
  pirate: { bg: '#0a1210', accent: '#c47a2a', muted: '#6a8a7a', face: 'Cinzel' },
  victorian: { bg: '#120e18', accent: '#9a7aba', muted: '#9274a1', face: 'Cinzel' },
  chaucer: { bg: '#1a1608', accent: '#baa040', muted: '#9a8a4a', face: 'UnifrakturMaguntia' },
  yoda: { bg: '#0a1408', accent: '#4ac44a', muted: '#5a8a5a', face: 'Cinzel' },
  norse: { bg: '#100c18', accent: '#7a5aba', muted: '#8679a0', face: 'Cinzel' },
  index: { bg: '#2b2d42', accent: '#d4a056', muted: '#b8956a', face: 'Cinzel' },
};

export const PAGES = [
  {
    id: 'index', file: DASHBOARD, label: SITE,
    title: 'Text Repriser Collection — Rewrite in Six Literary Styles',
    description: 'Type a sentence. See it rewritten in six literary styles, side by side.',
    palette: PALETTES.index, format: 'png',
  },
  ...STYLES.map((s) => ({
    id: s.id, file: s.file, label: s.label,
    title: `${s.label} Text Repriser — Rewrite Your Words`,
    description: {
      shakespeare: 'Type anything. Get it back in Shakespearean English.',
      pirate: 'Type anything. Get it back in swashbuckling Pirate English.',
      victorian: 'Type anything. Get it back in proper Victorian English.',
      chaucer: "Type anything. Get it back in Chaucer's Middle English.",
      yoda: 'Type anything. Hear it spoken back to you like Yoda.',
      norse: 'Type anything. Get it back in mythic Norse English.',
    }[s.id],
    palette: PALETTES[s.id], format: 'png',
  })),
];

export const BY_PAGE = Object.fromEntries(PAGES.map((p) => [p.id, p]));

/** The six real, seeded engine outputs used by every preview image. */
export const OUTPUTS = Object.fromEntries(STYLES.map((s) => [
  s.id,
  loadPage(join(ROOT, s.file), s.entry).transform(DEMO, SEED),
]));

export const imageName = (id) => `${id}-${VERSION}.${BY_PAGE[id].format === 'png' ? 'png' : 'jpg'}`;
export const imageType = (id) => BY_PAGE[id].format === 'png' ? 'image/png' : 'image/jpeg';
export const imageUrl = (id) => BASE + 'og/' + imageName(id);
export const pageUrl = (id) => BASE + (id === 'index' ? '' : `${id}.html`);

export function imageText(id) {
  if (id === 'index') {
    return [DASH_TITLE, `${DASH_SUBTITLE}: ${DEMO}`, ...STYLES.map((s) => OUTPUTS[s.id])].join('\n');
  }
  return [BY_PAGE[id].label, DEMO, OUTPUTS[id]].join('\n');
}

function alt(id) {
  if (id === 'index') {
    return `Six cards rewriting the plain sentence "${DEMO}" into ${STYLES.map((s) =>
      `${s.label} ("${OUTPUTS[s.id]}")`).join(', ')}.`;
  }
  return `A ${BY_PAGE[id].label} preview card: the plain sentence "${DEMO}" above its rewrite "${OUTPUTS[id]}"`;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;')
  .replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The exact tag block inserted into a page's head. */
export function metaBlock(id) {
  const p = BY_PAGE[id];
  const lines = [
    '<!-- OG:META:START -->',
    `<meta name="description" content="${esc(p.description)}">`,
    `<link rel="canonical" href="${esc(pageUrl(id))}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${esc(SITE)}">`,
    `<meta property="og:title" content="${esc(p.title)}">`,
    `<meta property="og:description" content="${esc(p.description)}">`,
    `<meta property="og:url" content="${esc(pageUrl(id))}">`,
    `<meta property="og:image" content="${esc(imageUrl(id))}">`,
    `<meta property="og:image:type" content="${imageType(id)}">`,
    `<meta property="og:image:width" content="${WIDTH}">`,
    `<meta property="og:image:height" content="${HEIGHT}">`,
    `<meta property="og:image:alt" content="${esc(alt(id))}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${esc(p.title)}">`,
    `<meta name="twitter:description" content="${esc(p.description)}">`,
    `<meta name="twitter:image" content="${esc(imageUrl(id))}">`,
    '<!-- OG:META:END -->',
  ];
  return lines.join('\n');
}
