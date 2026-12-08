// Inserts the link-preview tags into the six hand-written style pages.
// The dashboard gets the same block from build-dashboard.mjs instead.
//   node tools/build-og-meta.mjs
// tools/check-og.mjs gates the result, so drift fails npm test.

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { STYLES } from './styles.mjs';
import { ROOT, metaBlock } from './og-data.mjs';

const START = '<!-- OG:META:START -->';
const END = '<!-- OG:META:END -->';
const VIEWPORT = /(<meta name="viewport"[^>]*>\r?\n)/;

for (const { id, file } of STYLES) {
  const path = join(ROOT, file);
  let html = readFileSync(path, 'utf8');
  const a = html.indexOf(START);
  const b = html.indexOf(END);
  if ((a < 0) !== (b < 0)) throw new Error(`${file}: orphaned OG marker`);
  if (a >= 0) {
    if (b < a) throw new Error(`${file}: OG markers out of order`);
    html = html.slice(0, a) + html.slice(b + END.length).replace(/^\r?\n/, '');
  }
  if (!VIEWPORT.test(html)) throw new Error(`${file}: no viewport meta tag`);
  html = html.replace(VIEWPORT, `$1${metaBlock(id)}\n`);
  writeFileSync(path, html);
  console.log(`${file}: link-preview tags updated`);
}
