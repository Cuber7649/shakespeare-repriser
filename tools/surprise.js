// SURPRISE ME: curated sample sentences + one-click transform.
// "Surprise Me!": fill the input with a curated family-friendly sample
// sentence and immediately run the transformation.
//
// Sample selection is kept separate from the transformation engine: this
// block only picks a sentence and hands it to the page's own transform
// function. Randomness goes through the page's seeded rand(), never
// Math.random(), so behaviour stays deterministic for a given seed.
//
// Pasted verbatim into every style page by tools/paste-shared.mjs and
// inlined into the dashboard by tools/build-dashboard.mjs.

var SURPRISE_SENTENCES = (typeof SURPRISE_SENTENCES_OVERRIDE !== 'undefined'
  && SURPRISE_SENTENCES_OVERRIDE && SURPRISE_SENTENCES_OVERRIDE.length)
  ? SURPRISE_SENTENCES_OVERRIDE
  : [
  "hello how are you today",
  "I am so happy to see my friend",
  "we will travel tomorrow and find the treasure",
  "you are brave",
  "I like pie",
  "he whispered a terrible secret",
  "the old king ruled the land",
  "how are you",
  "good morning my lord",
  "thank you very much",
  "nice to meet you",
  "see you later",
  "don't you think it's great?",
  "I'm going to leave",
  "the angry dog ran quickly across the field",
  "she will jump over the broken wall",
  "the sun shines bright today",
  "a kind word goes a long way",
  "the cat sat on the mat",
  "we had a wonderful time",
  "it is a fine day",
  "the bird sang a sweet song",
  "she reads a good book",
  "he walks through the park",
  "they shared a lovely meal",
  "the flowers bloom in spring",
  "a cold drink on a hot day",
  "the rain falls on the roof",
  "we play in the garden",
  "he tells a funny joke",
  "she writes a letter home",
  "the stars shine at night",
  "all the world's a stage",
  "to be or not to be",
  "parting is such sweet sorrow",
  "something wicked this way comes",
  "all that glitters is not gold",
  "brevity is the soul of wit",
  "though she be but little she is fierce",
  "friends romans countrymen lend me your ears",
  "we few we happy few we band of brothers",
  "it was the best of times",
  "call me ishmael",
  "it is a truth universally acknowledged",
  "i have a dream",
  "ask not what your country can do for you",
  "four score and seven years ago",
  "we the people",
  "all men are created equal",
  "life liberty and the pursuit of happiness",
  "may the force be with you",
  "there's no place like home",
  "life is like a box of chocolates",
  "may the odds be ever in your favor",
  "you shall not pass",
  "not all those who wander are lost",
  "in a hole in the ground there lived a hobbit",
  "all we have to decide is what to do with the time",
  "even the smallest person can change the course",
  "that's one small step for man",
  "we choose to go to the moon",
  "to thine own self be true",
  "romeo romeo wherefore art thou romeo",
  "a rose by any other name",
  "the course of true love never did run smooth",
  "lord what fools these mortals be",
  "uneasy lies the head that wears a crown",
  "once more unto the breach",
  "cry god for harry england and saint george",
  "et tu brute",
  "cry havoc and let slip the dogs of war",
  "the fault is not in our stars",
  "fair is foul and foul is fair",
  "double double toil and trouble",
  "is this a dagger which i see before me",
  "to sleep perchance to dream",
  "the readiness is all",
  "the better part of valor is discretion",
  "i am a man more sinned against than sinning",
  "how sharper than a serpent's tooth",
  "out damned spot",
  "alas poor yorick",
  "the slings and arrows of outrageous fortune",
  "i could be bounded in a nutshell",
  "some are born great",
  "if music be the food of love play on",
  "the fool doth think he is wise but the wise man knows himself to be a fool",
  "sans teeth sans eyes sans taste sans everything",
  "my kingdom for a horse",
  "all's well that ends well",
  "the first thing we do let's kill all the lawyers",
  "a horse a horse my kingdom for a horse",
];

// Last chosen index, so the same sentence is never picked twice in a row
// when the pool has more than one entry.
let surpriseLastIndex = -1;
let surpriseSeeded = false;

// Test hook. The harness exports top-level `let` bindings as snapshots, so
// assigning api.surpriseLastIndex in a test cannot reach this variable; call
// this instead to reset the no-repeat guard.
function surpriseReset() { surpriseLastIndex = -1; }

function surprisePick() {
  // A fresh page starts the PRNG at the same state, which made the first
  // Surprise Me pick identical after every reload. Reseed once from the clock
  // unless the visitor pinned a seed; the pick itself still uses rand().
  if (!surpriseSeeded) {
    surpriseSeeded = true;
    const seedEl = typeof document !== 'undefined' && document.getElementById
      ? document.getElementById('optSeed') : null;
    if ((!seedEl || !seedEl.value) && typeof Date !== 'undefined') {
      seedRandom(Date.now() >>> 0);
    }
  }
  const n = SURPRISE_SENTENCES.length;
  if (n === 0) return '';
  if (n === 1) {
    surpriseLastIndex = 0;
    return SURPRISE_SENTENCES[0];
  }
  let idx;
  do {
    idx = Math.floor(rand() * n);
  } while (idx === surpriseLastIndex);
  surpriseLastIndex = idx;
  return SURPRISE_SENTENCES[idx];
}

// Put a random sample sentence into the input, refresh the character count,
// and run the page's own transformation. `transformFn` is the page's main
// transform (shakespearify, pirateify, ...) or transformAll on the dashboard.
function surpriseApply(inputEl, charCountEl, transformFn) {
  if (!inputEl || typeof transformFn !== 'function') return;
  const sentence = surprisePick();
  if (!sentence) return;
  inputEl.value = sentence;
  if (charCountEl) charCountEl.textContent = String(sentence.length);
  transformFn();
}

// Quick-sample chips: one click fills the input and runs the page's own
// transform. They are deliberately short, family-friendly scenarios so a
// first-time visitor can see a result without typing anything.
var SURPRISE_SAMPLES = (typeof SURPRISE_SAMPLES_OVERRIDE !== 'undefined'
  && SURPRISE_SAMPLES_OVERRIDE && SURPRISE_SAMPLES_OVERRIDE.length)
  ? SURPRISE_SAMPLES_OVERRIDE
  : [
  { id: 'layoff', label: 'Tech layoff email',
    text: 'I am writing to let you know that my position has been eliminated' },
  { id: 'breakup', label: 'Breakup text',
    text: 'We are ending our old friendship' },
  { id: 'grocery', label: 'Grocery list',
    text: 'We need a big apple and fresh bread' },
];

function surpriseSamples() {
  return SURPRISE_SAMPLES.slice();
}

function surpriseSampleApply(text) {
  const inputEl = document.getElementById('input');
  if (!inputEl) return;
  inputEl.value = text;
  const countEl = document.getElementById('charCount');
  if (countEl) countEl.textContent = String(text.length);
  if (typeof Event !== 'undefined' && inputEl.dispatchEvent) {
    inputEl.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const btn = document.querySelector('[data-agent-action="transform"]');
  if (btn && typeof btn.click === 'function') btn.click();
}

(function initSurpriseSamples() {
  // The Node harness has no querySelector, so it is skipped there. In a page,
  // the chips sit immediately after the Surprise Me button in .btn-row.
  if (typeof document === 'undefined' || typeof document.querySelector !== 'function'
    || typeof document.createElement !== 'function') return;
  const row = document.querySelector('.btn-row');
  const anchor = row && row.querySelector('[data-agent-action="surprise"]');
  if (!row || !anchor) return;
  const wrap = document.createElement('span');
  wrap.className = 'surprise-samples';
  wrap.setAttribute('role', 'group');
  wrap.setAttribute('aria-label', 'Quick samples');
  for (const sample of SURPRISE_SAMPLES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'surprise-sample';
    btn.setAttribute('data-sample', sample.id);
    btn.setAttribute('title', sample.text);
    btn.textContent = sample.label;
    btn.addEventListener('click', () => surpriseSampleApply(sample.text));
    wrap.appendChild(btn);
  }
  row.insertBefore(wrap, anchor.nextSibling);
})();
