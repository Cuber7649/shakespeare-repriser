// Corporate style gate: golden outputs, whole-text chrome, length, safety,
// do-not-mangle, quote-card stripping, content policy and Surprise Me.
//   node tools/test-corporate.mjs
// Wired into npm test and tools/prepush-check.mjs.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { loadPage } from './harness.mjs';
import { CORPUS } from './corpus.mjs';
import {
  PROFANITY, EXPLICIT, SLURS, scanTerms, allowedMatches, hasEmoji,
} from './content-policy.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const page = loadPage(join(ROOT, 'corporate.html'), 'corporify');
let failures = 0;
const ok = (m) => console.log(`  ok    ${m}`);
const no = (m) => { console.log(`  FAIL  ${m}`); failures++; };
const eq = (label, got, want) => (got === want
  ? ok(`${label}: ${JSON.stringify(got)}`)
  : no(`${label}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`));

function set(intensity, toggles = {}) {
  page.document.getElementById('optIntensity').value =
    intensity === 'light' ? '0' : intensity === 'dramatic' ? '2' : '1';
  for (const [id, key] of [['optOpenings', 'openings'], ['optMetaphors', 'metaphors'],
    ['optAsides', 'asides'], ['optInvert', 'invert']]) {
    if (key in toggles) page.document.getElementById(id).checked = toggles[key];
  }
}
const run = (text, intensity = 'balanced', toggles) => {
  set(intensity, toggles);
  return page.transform(text, 2);
};

// --- 1. golden outputs at fixed seeds -----------------------------------------
console.log('\ngolden outputs');
eq('light whole-word/capitalization/longest',
  run('Use the document because it is important.', 'light'),
  'Leverage the document given that it is high-priority.');
eq('balanced phrase rewrite',
  run('I think we should fix this problem later.'),
  'It is my considered view that we should remediate this challenge going forward.');
eq('question closer', run('Where are you?'),
  'Where are you? Could you kindly advise on the above?');
eq('exclamation', run('Hello!'), 'Just a quick note to flag that Hello.');
eq('slang', run('lol that is cool'), 'I appreciate the levity that is a net positive');
eq('undo is untouched', run('Undo the change.', 'light'), 'Undo the pivot.');
eq('longest-phrase-first', run("I'll do it later.", 'light'),
  "I'll queue that for the next sprint.");
const dramatic = run('I think we should fix this problem later.', 'dramatic');
eq('dramatic', dramatic,
  'It is my considered view that we should remediate this challenge going forward.\n\n'
  + 'Subject: Re: Re: Re: Strategic alignment follow-up\n'
  + 'From: Alex Morgan <alex.morgan@example.com>\n'
  + 'To: All stakeholders (please do not reply all)\n'
  + 'CC: Relevant parties\nImportance: High\n'
  + "I'll loop in the relevant stakeholders.\n"
  + "Let's put a pin in this and revisit in Q1.\n"
  + 'Best regards,\n'
  + 'Alex Morgan | Senior Synergy Lead | alex.morgan@example.com\n'
  + 'Sent from my iPhone\n'
  + 'Disclaimer: This message contains confidential information. If you are not the intended recipient, please notify the sender and delete it.\n'
  + 'Disclaimer: The views expressed are my own and do not reflect those of the organisation.');

// --- 2. whole-text behavior ---------------------------------------------------
console.log('\nwhole-text chrome');
const multi = "I can't make the meeting.\n\nThis plan has a problem.\nI will send it tomorrow.";
const full = run(multi, 'dramatic');
for (const [label, needle] of [['subject', 'Subject: Re: Re: Re:'],
  ['signature', 'Alex Morgan | Senior Synergy Lead'],
  ['confidentiality', 'contains confidential information'],
  ['views', 'views expressed are my own'],
  ['per my last email', 'Per my last email,']]) {
  (full.split(needle).length - 1 === 1) ? ok(`${label} appears exactly once`)
    : no(`${label} appears ${full.split(needle).length - 1} times`);
}
full.includes('\n\n') ? ok('multi-line input keeps its line breaks')
  : no('multi-line input lost its line breaks');

for (const intensity of ['light', 'balanced', 'dramatic']) {
  const out = run('I see you.', intensity);
  !/\[(?:Name|Title|Phone|LinkedIn|name|company)\]/i.test(out)
    ? ok(`${intensity}: no unfilled placeholders`) : no(`${intensity}: unfilled placeholder`);
}
const brackets = run('the sign said [beware] ahead of the bridge', 'light');
brackets.includes('[beware]') ? ok('user-typed bracketed text survives')
  : no('user-typed bracketed text was removed');

const noChrome = run(multi, 'dramatic', { asides: false });
for (const needle of ['Subject:', 'From:', 'CC:', 'Importance:',
  'Alex Morgan | Senior Synergy Lead', 'Sent from my iPhone', 'Disclaimer:',
  'Per my last email,', "I'll loop in the relevant stakeholders."]) {
  !noChrome.includes(needle) ? ok(`asides off removes ${needle}`)
    : no(`asides off left ${needle}`);
}

// --- 3. added-text cap --------------------------------------------------------
console.log('\nlength');
for (const [label, text] of [['short', 'I see you.'], ['long', 'This is a long message. '.repeat(80)]]) {
  set('dramatic', { asides: true });
  page.api.seedRandom(2);
  const withChrome = page.api.corporateChrome(text, { intensity: 'dramatic', asides: true });
  const at = withChrome.indexOf('\n\nSubject:');
  const added = at < 0 ? 0 : withChrome.length - at;
  added <= 600 ? ok(`${label} input: ${added} added chars <= 600`)
    : no(`${label} input: ${added} added chars exceeds 600`);
}

// --- 4. do-not-mangle ---------------------------------------------------------
console.log('\ndo-not-mangle');
for (const text of ['I do.', 'The quiet room held several empty wooden chairs today.']) {
  eq(`unchanged: ${text}`, run(text), text);
}

// --- 5. quote card strips chrome ----------------------------------------------
console.log('\nquote card');
const sandbox = { console, module: { exports: {} } };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(readFileSync(join(ROOT, 'tools', 'quotecard.js'), 'utf8'), sandbox,
  { filename: 'quotecard.js' });
const stripped = sandbox.module.exports.stripStageBusiness(full);
const leftover = ['Subject:', 'From:', 'Alex Morgan |', 'Sent from my iPhone',
  'Disclaimer:', 'Per my last email,'].filter((s) => stripped.includes(s));
leftover.length ? no(`quote card kept chrome: ${leftover.join(', ')}`)
  : ok('quote card output contains no chrome');

// --- 6. every displayable line passes the content policy ----------------------
console.log('\ncontent policy');
const displayable = [];
for (const name of ['openings', 'midInsertions', 'quotes', 'metaphors', 'insults',
  'asides', 'stageDirections', 'alliterations', 'commonWords', 'verbs', 'adjectives',
  'nouns', 'contractions', 'sentenceTransforms', 'negatives', 'verbForms']) {
  for (const row of [].concat(page.api[name] || [])) {
    for (const value of (Array.isArray(row) ? row.slice(0, 2) : [row])) {
      if (typeof value === 'string') displayable.push(value);
    }
  }
}
displayable.push(...(page.api.SURPRISE_SENTENCES || []));
for (const s of page.api.SURPRISE_SAMPLES || []) displayable.push(s.label, s.text);
for (const line of withChromeLines()) displayable.push(line);

function withChromeLines() {
  set('dramatic', { asides: true });
  page.api.seedRandom(2);
  const out = page.api.corporateChrome('I see you.', { intensity: 'dramatic', asides: true });
  return out.split('\n').map((s) => s.trim()).filter(Boolean);
}

let hits = 0;
for (const text of displayable) {
  const allowed = allowedMatches(text);
  for (const [label, terms] of [['profanity', PROFANITY], ['explicit', EXPLICIT], ['slur', SLURS]]) {
    for (const term of scanTerms(text, terms)) {
      if (!allowed.length) { no(`${label} "${term}" in "${text}"`); hits++; }
    }
  }
  if (hasEmoji(text)) { no(`literal emoji in "${text}"`); hits++; }
}
hits === 0 ? ok(`${displayable.length} displayable lines pass the content policy`)
  : no(`${hits} content-policy hits`);

// --- 7. Surprise Me never repeats twice in a row ------------------------------
console.log('\nsurprise me');
page.api.surpriseReset();
let previous = '';
let repeated = false;
for (let i = 0; i < 30; i++) {
  const next = page.api.surprisePick();
  if (next === previous) repeated = true;
  previous = next;
}
repeated ? no('Surprise Me repeated the same sentence twice') : ok('Surprise Me never repeats in a row');

// --- 8. engine-only coverage --------------------------------------------------
// With every optional addition off, the word/phrase tables must rewrite at
// least 99% of inputs. This keeps decorative insertions from masking a gap.
console.log('\nengine-only coverage');
set('balanced', { openings: false, metaphors: false, asides: false, invert: false });
const subjects = ['I', 'You', 'We', 'They', 'He', 'She', 'The team', 'My friend'];
const verbs = ['need', 'want', 'like', 'know', 'think', 'see', 'find', 'give',
  'take', 'make', 'get', 'go', 'come', 'leave', 'work', 'read', 'write', 'speak',
  'hear', 'learn', 'teach', 'answer', 'call', 'build', 'show', 'help', 'try'];
const objects = ['the document', 'the plan', 'the problem', 'the idea',
  'the meeting', 'the report', 'the task', 'the answer', 'the goal'];
const adverbs = ['', 'very', 'really', 'quickly', 'soon', 'later', 'today', 'always'];
let seed = 123456789;
const next = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const pickWord = (arr) => arr[Math.floor(next() * arr.length)];
const lines = CORPUS.map((s) => String(s).trim()).filter(Boolean);
for (let i = 0; i < 1000; i++) {
  const adv = pickWord(adverbs);
  lines.push(`${pickWord(subjects)} ${adv ? adv + ' ' : ''}${pickWord(verbs)} ${pickWord(objects)}.`);
}
let rewritten = 0;
for (const line of lines) {
  if (page.transform(line, 42).trim() !== line.trim()) rewritten++;
}
const rate = rewritten / lines.length;
rate >= 0.99
  ? ok(`engine rewrites ${(rate * 100).toFixed(1)}% of ${lines.length} inputs`)
  : no(`engine rewrites only ${(rate * 100).toFixed(1)}% of ${lines.length} inputs (need 99%)`);

console.log('');
console.log(failures ? `${failures} corporate check(s) failed` : 'corporate style is sound');
process.exit(failures ? 1 : 0);
