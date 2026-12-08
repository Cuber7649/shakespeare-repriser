// Gate for link-preview metadata and images on all seven pages.
//   node tools/check-og.mjs
// Wired into npm test and tools/prepush-check.mjs.

import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  ROOT, BASE, WIDTH, HEIGHT, PAGES, OUTPUTS, DEMO,
  imageName, imageType, imageUrl, pageUrl, imageText, metaBlock,
} from './og-data.mjs';
import {
  PROFANITY, EXPLICIT, SLURS, scanTerms, allowedMatches, hasEmoji,
} from './content-policy.mjs';

let failures = 0;
const ok = (m) => console.log(`  ok    ${m}`);
const no = (m) => { console.log(`  FAIL  ${m}`); failures++; };

const REQUIRED = [
  'description', 'og:type', 'og:site_name', 'og:title', 'og:description',
  'og:url', 'og:image', 'og:image:type', 'og:image:width',
  'og:image:height', 'og:image:alt', 'twitter:card',
  'twitter:title', 'twitter:description', 'twitter:image',
];
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const read = (f) => readFileSync(join(ROOT, f), 'utf8');

function pngSize(b) {
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

function jpegSize(b) {
  for (let i = 2; i < b.length - 9;) {
    if (b[i] !== 0xff) { i++; continue; }
    const marker = b[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    }
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01) { i += 2; continue; }
    i += 2 + b.readUInt16BE(i + 2);
  }
  return [0, 0];
}

const titles = new Map();
const descriptions = new Map();
const sw = read('sw.js');

for (const p of PAGES) {
  console.log(`\n${p.file}`);
  let html;
  try { html = read(p.file); } catch { no(`${p.file} is missing`); continue; }
  const head = html.match(/<head>([\s\S]*?)<\/head>/i)?.[1] || '';
  if (!head) { no(`${p.file} has no <head>`); continue; }

  const meta = new Map();
  for (const m of head.matchAll(/<meta\b[^>]*>/gi)) {
    const key = m[0].match(/\b(?:name|property)="([^"]+)"/i)?.[1];
    if (key) meta.set(key.toLowerCase(), decode(m[0].match(/\bcontent="([^"]*)"/i)?.[1] ?? ''));
  }
  const canonicalTag = head.match(/<link\b[^>]*\brel="canonical"[^>]*>/i)?.[0] || '';
  const canonical = decode(canonicalTag.match(/\bhref="([^"]+)"/i)?.[1] ?? '');

  const missing = REQUIRED.filter((name) => !meta.has(name));
  if (!canonical) missing.push('canonical');
  missing.length ? no(`missing tags: ${missing.join(', ')}`) : ok('all required tags present');

  // Early placement: every tag must be in the head, in the first 4 KB, and
  // before the first inline style or script.
  const raw = [...head.matchAll(/<(?:meta|link)\b[^>]*>/gi)].map((m) => m[0]);
  const previewTags = [
    ...raw.filter((t) => /\b(?:og:|twitter:|canonical|name="description")/.test(t)),
    canonicalTag,
  ];
  const firstAsset = html.search(/<(?:style|script)\b/i);
  const offsets = previewTags.map((t) => html.indexOf(t));
  const lastTag = Math.max(...offsets);
  if (offsets.includes(-1)) {
    no('could not locate preview tags in the page');
  } else if (lastTag >= 4096 || (firstAsset >= 0 && lastTag >= firstAsset)) {
    no(`preview tags too late (byte ${lastTag}, first style/script byte ${firstAsset})`);
  } else {
    ok(`preview tags near the top of <head> (byte ${lastTag})`);
  }

  if (meta.get('og:type') !== 'website') no('og:type is not website');
  if (meta.get('og:site_name') !== 'Text Repriser Collection') no('og:site_name is wrong');
  if (meta.get('twitter:card') !== 'summary_large_image') no('twitter:card is not summary_large_image');
  if (meta.get('og:image:width') !== String(WIDTH)
    || meta.get('og:image:height') !== String(HEIGHT)) no('og:image dimensions are not 1200x630');
  const alt = meta.get('og:image:alt') || '';
  const samples = p.id === 'index' ? PAGES.slice(1).map((s) => OUTPUTS[s.id]) : [OUTPUTS[p.id]];
  if (!alt.includes(DEMO) || !samples.every((sample) => alt.includes(sample))) {
    no('og:image:alt does not describe the before/after example');
  }

  for (const [label, value] of [['canonical', canonical], ['og:url', meta.get('og:url')],
    ['og:image', meta.get('og:image')], ['twitter:image', meta.get('twitter:image')]]) {
    if (!value?.startsWith(BASE)) no(`${label} is not an absolute ${BASE} URL`);
  }
  if (canonical !== pageUrl(p.id) || meta.get('og:url') !== pageUrl(p.id)) no('canonical/og:url is wrong for this page');
  if (meta.get('og:image') !== imageUrl(p.id) || meta.get('twitter:image') !== imageUrl(p.id)) {
    no('og:image/twitter:image is wrong for this page');
  }

  const desc = meta.get('og:description') || '';
  if (desc.length > 160) no(`og:description is ${desc.length} characters`);
  else if (desc.length > 110) console.log(`  note og:description is ${desc.length} characters`);
  if (meta.get('twitter:description') !== desc || meta.get('description') !== desc) {
    no('description, og:description and twitter:description disagree');
  }
  if (meta.get('twitter:title') !== meta.get('og:title')) no('twitter:title differs from og:title');
  if (titles.has(meta.get('og:title'))) no(`title duplicates ${titles.get(meta.get('og:title'))}`);
  if (descriptions.has(desc)) no(`description duplicates ${descriptions.get(desc)}`);
  titles.set(meta.get('og:title'), p.file);
  descriptions.set(desc, p.file);

  // The generated block must be byte-for-byte what og-data.mjs defines.
  const block = metaBlock(p.id);
  if (html.includes(block.replace(/\r?\n/g, '\n'))) ok('preview block matches og-data.mjs');
  else no('preview block drifted; run node tools/build-og-meta.mjs (or npm run build)');

  // Image: exists, 1200x630, <= 200 KB, not WebP, and the declared type is real.
  const file = imageName(p.id);
  const path = join(ROOT, 'og', file);
  if (!existsSync(path)) { no(`og/${file} is missing`); continue; }
  const b = readFileSync(path);
  if (b.length >= 200 * 1024) no(`og/${file} is ${(b.length / 1024).toFixed(1)} KB (limit 200 KB)`);
  const isPng = b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isJpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const isWebp = b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP';
  if (isWebp) no(`og/${file} is WebP`);
  if (!isPng && !isJpeg) no(`og/${file} is not PNG or JPEG`);
  const [w, h] = isPng ? pngSize(b) : isJpeg ? jpegSize(b) : [0, 0];
  if (w !== WIDTH || h !== HEIGHT) no(`og/${file} is ${w}x${h}, not 1200x630`);
  if (meta.get('og:image:type') !== imageType(p.id)
    || (isPng && meta.get('og:image:type') !== 'image/png')
    || (isJpeg && meta.get('og:image:type') !== 'image/jpeg')) {
    no(`og:image:type does not match og/${file}`);
  }
  if (!sw.includes(`'./og/${file}'`)) no(`sw.js cache list is missing ./og/${file}`);
  ok(`og/${file}: ${w}x${h}, ${(b.length / 1024).toFixed(1)} KB, ${imageType(p.id)}`);

  // The text drawn into the image uses the same policy as authored UI copy.
  const text = imageText(p.id);
  const hits = [
    ...scanTerms(text, PROFANITY).map((t) => `profanity: ${t}`),
    ...scanTerms(text, EXPLICIT).map((t) => `explicit: ${t}`),
    ...scanTerms(text, SLURS).map((t) => `slur: ${t}`),
  ].filter((hit) => !allowedMatches(text).length);
  if (hits.length) no(`image text fails content policy: ${hits.join(', ')}`);
  else if (hasEmoji(text)) no('image text contains a literal emoji');
  else ok('image text passes the content policy');
}

console.log('');
console.log(failures ? `${failures} link-preview check(s) failed` : 'all link previews are valid');
process.exit(failures ? 1 : 0);
