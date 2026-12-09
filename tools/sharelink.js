// Shareable links: encode the current text, style, settings and seed into the
// URL hash. Fragments are never sent to a server, so the privacy story holds.
// This is the ninth shared JS block, pasted into all eight standalone pages.
// It also exposes window.Repriser, the browser API for agents driving a live
// page; both use the same controls and transform button as a person would.

var SHARE_MAX_TEXT = 1200;
var SHARE_MAX_HASH = 8000;

// A plain, human-readable fragment: share=1&i=0&f=15&d=&text=...
// Only the individual values are encoded, so the link reads like a sentence
// instead of a wall of %7B%22 escapes. The style lives in the page path.
function shareEncode(text, opts) {
  return [
    'share=1',
    'i=' + (opts.intensity === 'light' ? 0 : opts.intensity === 'dramatic' ? 2 : 1),
    'f=' + ((opts.openings ? 1 : 0) | (opts.metaphors ? 2 : 0) |
            (opts.asides ? 4 : 0) | (opts.invert ? 8 : 0)),
    'd=' + ((opts.seed === null || opts.seed === undefined) ? '' : opts.seed),
    'text=' + encodeURIComponent(String(text == null ? '' : text).slice(0, SHARE_MAX_TEXT)),
  ].join('&');
}

function shareDecode(hash) {
  if (!/(?:^#|&)share=1(?:&|$)/.test(hash || '')) return null;
  var q = {};
  var parts = (hash || '').replace(/^#/, '').split('&');
  for (var i = 0; i < parts.length; i++) {
    var eq = parts[i].indexOf('=');
    if (eq > 0) q[parts[i].slice(0, eq)] = parts[i].slice(eq + 1);
  }
  if (q.share !== '1') return null;
  var text;
  try {
    text = decodeURIComponent(q.text || '');
  } catch (e) { return null; }
  if (text.length > SHARE_MAX_TEXT) return null;
  var f = q.f === undefined ? 15 : Number(q.f);
  if (!isFinite(f)) return null;
  var seed = (q.d === undefined || q.d === '') ? null : Number(q.d);
  // optSeedValue() only accepts whole non-negative integers. Reject fractional
  // seeds here too, so the fragment cannot advertise a seed that is silently
  // dropped when the page applies the link.
  if (seed !== null && (!isFinite(seed) || seed < 0 || Math.floor(seed) !== seed)) seed = null;
  return {
    text: text,
    opts: {
      intensity: q.i === '0' ? 'light' : q.i === '2' ? 'dramatic' : 'balanced',
      openings: !!(f & 1),
      metaphors: !!(f & 2),
      asides: !!(f & 4),
      invert: !!(f & 8),
      seed: seed
    }
  };
}

function shareStyle() {
  if (typeof location === 'undefined') return 'all';
  var name = String(location.pathname || '').split('/').pop().replace(/\.html?$/, '');
  return name === 'index' ? 'all' : (name || 'all');
}

function shareCopyText(text, message) {
  var status = document.getElementById('copyStatus');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () {
      if (status) status.textContent = message || 'Share link copied';
    }).catch(function () { shareCopyFallback(text, status, message); });
  } else {
    shareCopyFallback(text, status, message);
  }
}

function shareCopyFallback(text, status, message) {
  var ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
  if (status) status.textContent = message || 'Share link copied';
}

function shareApply(data) {
  var input = document.getElementById('input');
  if (input) {
    input.value = data.text;
    if (typeof charCountEl !== 'undefined' && charCountEl) {
      charCountEl.textContent = String(data.text.length);
    }
    if (typeof Event !== 'undefined' && input.dispatchEvent) {
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
  if (typeof optApply === 'function') {
    // A shared link applies for this run only. Saving here would overwrite the
    // visitor's preferences across every page just because they opened a link.
    optApply(data.opts);
  }
  var primary = document.querySelector('.btn-row .btn-primary');
  if (primary && primary.click) primary.click();
  var status = document.getElementById('copyStatus');
  if (status) status.textContent = 'Shared link restored';
}

function shareLink(btn) {
  var input = document.getElementById('input');
  var text = input ? input.value : '';
  var opts = getTransformOptions();
  var style = (btn && btn.getAttribute && btn.getAttribute('data-share')) || shareStyle();
  var originalLength = text.length;
  var fragment = shareEncode(text, opts);
  // Trim the text (never the settings) until the hash fits in a browser URL.
  while (fragment.length > SHARE_MAX_HASH && text.length > 100) {
    text = text.slice(0, Math.floor(text.length * 0.8));
    fragment = shareEncode(text, opts);
  }
  var sharedLength = Math.min(text.length, SHARE_MAX_TEXT);
  var notice = sharedLength < originalLength
    ? 'Share link copied (first ' + sharedLength + ' characters)'
    : 'Share link copied';
  // A per-style button on the dashboard links to that style's own page. The
  // homepage is served at ".../" as well as ".../index.html".
  var path = location.pathname;
  if (style !== shareStyle() && /(^|\/)(index\.html)?$/.test(path)) {
    path = path.replace(/index\.html$/, '') + style + '.html';
  }
  var target = path + location.search + '#' + fragment;
  if (path !== location.pathname) {
    // The dashboard's per-style links point at another page. Copy the absolute
    // URL without leaving the dashboard — file:// rejects a cross-file push.
    shareCopyText(new URL(target, location.href).href, notice);
    return fragment;
  }
  try {
    if (typeof history !== 'undefined' && history.replaceState) {
      history.replaceState(null, '', target);
    } else {
      location.hash = fragment;
    }
  } catch (e) {
    location.hash = fragment;
  }
  shareCopyText(location.href, notice);
  return fragment;
}

function addShareButton(host, style, id) {
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn-copy';
  btn.id = id;
  btn.setAttribute('data-share', style);
  btn.setAttribute('title', 'Copy Link');
  btn.setAttribute('aria-label', 'Copy Link');
  btn.innerHTML = '<span aria-hidden="true">&#128279;</span> Copy Link';
  btn.addEventListener('click', function () { shareLink(btn); });
  var status = host.querySelector ? host.querySelector('#copyStatus') : null;
  if (status && status.parentNode === host) host.insertBefore(btn, status);
  else host.appendChild(btn);
}

(function () {
  if (typeof document === 'undefined' || !document.getElementById) return;
  if (typeof location === 'undefined' || !location.pathname) return;
  var actions = document.querySelectorAll('.output-actions');
  if (actions.length > 1) {
    // Dashboard: one per style card, reading the style from its Make Card
    // button. Each link opens that style's own page.
    for (var i = 0; i < actions.length; i++) {
      var cardBtn = actions[i].querySelector('[data-card]');
      var style = cardBtn ? cardBtn.getAttribute('data-card') : 'all';
      addShareButton(actions[i], style, 'shareBtn-' + style);
    }
  } else {
    addShareButton(actions[0] || document.querySelector('.btn-row'),
      shareStyle(), 'shareBtn');
  }
  var data = shareDecode(location.hash);
  if (data) shareApply(data);
})();

// ---------------------------------------------------------------------------
// Agent-facing browser API.
//
// Browser-driving agents can call window.Repriser from devtools or CDP on any
// deployed page. It drives the same input, settings and transform button a
// person uses, so there is no second engine or word list to keep in sync. Only
// the seven style ids are valid; the dashboard exposes all of them at once.
var REPRISER_AGENT_STYLES = [
  { id: 'shakespeare', label: 'Shakespeare' },
  { id: 'pirate', label: 'Pirate' },
  { id: 'victorian', label: 'Victorian' },
  { id: 'chaucer', label: 'Chaucer' },
  { id: 'yoda', label: 'Yoda' },
  { id: 'norse', label: 'Norse' },
  { id: 'corporate', label: 'Corporate' },
];

function repAgentPageStyle() {
  if (typeof location === 'undefined' || !location.pathname) return 'shakespeare';
  var name = String(location.pathname).split('/').pop().replace(/\.html?$/, '');
  return name === 'index' ? 'all' : (name || 'shakespeare');
}

function repAgentSeed(seed) {
  var value = (seed === undefined || seed === null) ? 1 : seed;
  if (!/^\d{1,10}$/.test(String(value))) {
    throw new Error('Repriser: seed must be a whole number from 0 to 9999999999');
  }
  return String(value);
}

function repAgentOptions(options, seed) {
  var o = options || {};
  var intensity = o.intensity === 'light' || o.intensity === 'dramatic'
    ? o.intensity : 'balanced';
  var el = document.getElementById('optIntensity');
  if (el) el.value = intensity;
  var toggles = [
    ['openings', 'optOpenings'], ['metaphors', 'optMetaphors'],
    ['asides', 'optAsides'], ['invert', 'optInvert'],
  ];
  for (var i = 0; i < toggles.length; i++) {
    var toggle = document.getElementById(toggles[i][1]);
    if (toggle) toggle.checked = o[toggles[i][0]] !== false;
  }
  var seedEl = document.getElementById('optSeed');
  if (seedEl) seedEl.value = repAgentSeed(seed);
}

function repAgentOutputs() {
  var out = {};
  var cards = document.querySelectorAll ? document.querySelectorAll('[id^="out-"]') : [];
  if (cards.length) {
    for (var i = 0; i < cards.length; i++) out[cards[i].id.slice(4)] = cards[i].textContent;
  } else {
    var single = document.getElementById('output');
    if (single) out[repAgentPageStyle()] = single.textContent;
  }
  return out;
}

function repAgentRun(text, seed, options) {
  var input = document.getElementById('input');
  if (!input) throw new Error('Repriser: no input on this page');
  input.value = String(text == null ? '' : text);
  if (typeof Event !== 'undefined' && input.dispatchEvent) {
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  repAgentOptions(options, seed);
  var btn = document.querySelector('[data-agent-action="transform"]');
  if (!btn || typeof btn.click !== 'function') {
    throw new Error('Repriser: transform button not found');
  }
  btn.click();
  return repAgentOutputs();
}

var Repriser = {
  // The seven supported style ids and their display labels.
  styles: function () {
    return REPRISER_AGENT_STYLES.slice();
  },

  // Transform on the current page. Always an object keyed by style id: one key
  // on a style page, seven on the dashboard.
  transform: function (text, seed, options) {
    return repAgentRun(text, seed, options);
  },

  // Transform one style. On a style page only its own id is available; on the
  // dashboard any of the seven works, because the transform button fills all seven
  // cards and this returns the requested one.
  transformStyle: function (id, text, seed, options) {
    var page = repAgentPageStyle();
    if (page !== 'all' && id !== page) {
      throw new Error('Repriser: open ' + id + '.html to transform that style');
    }
    var out = repAgentRun(text, seed, options);
    if (!Object.prototype.hasOwnProperty.call(out, id)) {
      throw new Error('Repriser: unknown style "' + id + '"');
    }
    return out[id];
  },

  // All seven outputs at once. Intended for index.html; on a style page it
  // returns the one output that page owns.
  transformAll: function (text, seed, options) {
    return repAgentRun(text, seed, options);
  },
};

if (typeof window !== 'undefined') window.Repriser = Repriser;
