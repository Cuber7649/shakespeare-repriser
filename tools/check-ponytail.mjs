// "ponytail:" is a debt marker for scripts under tools/ only. Nothing shipped
// in a page, doc, image or config may carry it.
//   node tools/check-ponytail.mjs
// Wired into npm test and tools/prepush-check.mjs.

import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SELF = 'tools/check-ponytail.mjs';
const EXCLUDE = new Set(['.git', 'node_modules']);

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (EXCLUDE.has(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, out);
    else if (entry.isFile()) out.push(path);
  }
  return out;
}

const files = walk(ROOT).filter((f) => relative(ROOT, f).replace(/\\/g, '/') !== SELF);
const hits = [];
for (const file of files) {
  const rel = relative(ROOT, file).replace(/\\/g, '/');
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, i) => {
    if (/ponytail:/i.test(line)) hits.push([rel, i + 1, line.trim()]);
  });
}

const outside = hits.filter(([rel]) => !rel.startsWith('tools/'));
for (const [rel, line, text] of outside) {
  console.log(`  FAIL  ${rel}:${line}: ${text}`);
}
if (outside.length) {
  console.log(`\n${outside.length} "ponytail:" marker(s) outside tools/`);
  process.exit(1);
}
console.log(`  ok    no "ponytail:" markers outside tools/ (${hits.length} inside tools/)`);
console.log('ponytail markers are confined to tools/');
