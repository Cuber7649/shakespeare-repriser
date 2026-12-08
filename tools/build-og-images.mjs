// Draws the seven 1200x630 link-preview images with the bundled fonts and each
// style's own palette. The before/after text comes from og-data.mjs, which runs
// the real engine at a fixed seed -- nothing here is typed by hand.
//
// Rendering uses the same zero-dependency headless Chrome/CDP pattern as
// tools/build-screenshot.mjs; Chrome is primary, Edge the fallback.
//
//   node tools/build-og-images.mjs             # og/*.png
//   node tools/build-og-images.mjs --contact-sheet  # + og/contact-sheet-v1.png

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import {
  ROOT, VERSION, WIDTH, HEIGHT, PAGES, DEMO, OUTPUTS, BY_PAGE, imageName,
  DASH_TITLE, DASH_SUBTITLE,
} from './og-data.mjs';

const BROWSER_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium', '/usr/bin/chromium-browser',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/microsoft-edge',
];
const browser = process.env.BROWSER_PATH
  || BROWSER_CANDIDATES.find((p) => existsSync(p));
if (!browser || !existsSync(browser)) {
  console.error('FAIL  no Chrome or Edge found; set BROWSER_PATH to a browser binary');
  process.exit(1);
}

const PORT = 9337;
const PROFILE = join(ROOT, 'tools', '.og-images-profile');
const RENDER_FILE = join(ROOT, 'tools', '.og-render.html');
const OUT_DIR = join(ROOT, 'og');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForDevtools() {
  for (let i = 0; i < 80; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (r.ok) return true;
    } catch { /* not up yet */ }
    await sleep(250);
  }
  return false;
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    let nextId = 1;
    const pending = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve: res, reject: rej } = pending.get(msg.id);
        pending.delete(msg.id);
        msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
      }
    });
    ws.addEventListener('error', reject);
    ws.addEventListener('open', () => resolve({
      send(method, params = {}) {
        const id = nextId++;
        return new Promise((res, rej) => {
          pending.set(id, { resolve: res, reject: rej });
          ws.send(JSON.stringify({ id, method, params }));
        });
      },
      close() { ws.close(); },
    }));
  });
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Font URLs are relative to tools/.og-render.html, so the file:// origin can
// load the bundled faces without a server or a CDN.
const FACES = `
  @font-face { font-family: 'Cinzel'; font-weight: 400 900;
    src: url('../fonts/cinzel-latin.woff2') format('woff2'); }
  @font-face { font-family: 'Cormorant Garamond'; font-weight: 400 600;
    src: url('../fonts/cormorant-garamond-latin.woff2') format('woff2'); }
  @font-face { font-family: 'Cormorant Garamond'; font-style: italic; font-weight: 400 600;
    src: url('../fonts/cormorant-garamond-italic-latin.woff2') format('woff2'); }
  @font-face { font-family: 'UnifrakturMaguntia'; font-weight: 400;
    src: url('../fonts/unifrakturmaguntia-latin.woff2') format('woff2'); }
`;

function shell(body, css) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">
<style>${FACES}
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; }
  body { background: var(--bg); color: var(--parch);
    font-family: 'Cormorant Garamond', Georgia, serif; }
  ${css}</style></head><body>${body}</body></html>`;
}

function styleCard(p, demo, out) {
  return shell(`
    <div class="frame">
      <div class="name measure" style="font-family:'${p.palette.face}',serif;color:var(--accent)">${esc(p.label)}</div>
      <div class="rule"></div>
      <div class="line before measure"><span class="tag">BEFORE</span>${esc(demo)}</div>
      <div class="line after measure"><span class="tag after-tag">AFTER</span>${esc(out)}</div>
    </div>`, `
    :root { --bg:${p.palette.bg}; --accent:${p.palette.accent};
      --muted:${p.palette.muted}; --parch:#fdf6e3; }
    .frame { position: relative; width:100%; height:100%; padding:60px;
      display:flex; flex-direction:column; justify-content:center;
      background: radial-gradient(ellipse at 25% 0%, rgba(255,255,255,0.06), transparent 60%), var(--bg); }
    .name { font-size:88px; line-height:1.05; }
    .rule { width:100%; height:4px; margin:24px 0 48px;
      background:linear-gradient(90deg,var(--accent),transparent); }
    .line { font-size:48px; line-height:1.2; white-space:nowrap; }
    .line.before { color:var(--muted); }
    .line.after { margin-top:36px; font-style:italic; color:var(--parch); }
    .tag { color:var(--accent); font-family:'Cinzel',serif; font-size:40px;
      letter-spacing:0.04em; margin-right:24px; }
    .after-tag { color:var(--accent); }
  `);
}

function dashboardCard(pages, demo, outputs) {
  const cells = pages.map((p) => `
    <div class="cell">
      <div class="cell-name measure" style="color:var(--${p.id})">${esc(p.label)}</div>
      <div class="cell-out measure">${esc(outputs[p.id])}</div>
    </div>`).join('');
  return shell(`
    <div class="frame">
      <div class="title measure">${esc(DASH_TITLE)}</div>
      <div class="sub measure">${esc(DASH_SUBTITLE)}: &ldquo;${esc(demo)}&rdquo;</div>
      <div class="grid">${cells}</div>
    </div>`, `
    :root { --bg:#2b2d42; --parch:#fdf6e3;
      --shakespeare:#d4a056; --pirate:#c47a2a; --victorian:#9a7aba;
      --chaucer:#baa040; --yoda:#4ac44a; --norse:#7a5aba; }
    .frame { width:100%; height:100%; padding:60px; background:var(--bg); }
    .title { font-family:'Cinzel',serif; font-weight:900; font-size:72px;
      line-height:1.05; color:var(--shakespeare); }
    .sub { font-style:italic; font-size:40px; line-height:1.2;
      color:#e8d9b8; margin-top:12px; }
    .grid { display:grid; grid-template-columns:repeat(3,1fr);
      grid-template-rows:repeat(2,1fr); gap:16px 24px; margin-top:20px; height:330px; }
    .cell { border:2px solid rgba(212,160,86,0.35); border-radius:10px;
      padding:10px 16px; background:rgba(244,232,205,0.06); }
    .cell-name { font-family:'Cinzel',serif; font-weight:900; font-size:40px;
      line-height:1.1; }
    .cell-out { font-style:italic; font-size:40px; line-height:1.1;
      margin-top:6px; color:var(--parch); }
  `);
}

function contactSheet(names) {
  const first = names[0];
  const rest = names.slice(1).map((n) => `<img src="../og/${esc(n)}">`).join('');
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
    html,body { margin:0; background:#2b2d42; width:1220px; }
    img { display:block; width:600px; height:315px; object-fit:cover; }
    .full { width:1200px; height:630px; margin:10px; }
    .grid { display:grid; grid-template-columns:repeat(2,600px); gap:10px; margin:0 10px 10px; }
  </style></head><body><img class="full" src="../og/${esc(first)}">
  <div class="grid">${rest}</div></body></html>`;
}

async function checkLayout(client) {
  const r = await client.send('Runtime.evaluate', { returnByValue: true, expression: `(() => {
    const bad = [];
    for (const el of document.querySelectorAll('.measure')) {
      const cs = getComputedStyle(el);
      const size = parseFloat(cs.fontSize);
      const lines = Math.round(el.getBoundingClientRect().height / parseFloat(cs.lineHeight));
      if (size < 40) bad.push('font below 40px: ' + el.textContent.slice(0, 24));
      if (el.scrollWidth > el.clientWidth + 1) bad.push('clipped: ' + el.textContent.slice(0, 24));
      if (lines > 2) bad.push('over two lines: ' + el.textContent.slice(0, 24));
      const box = el.getBoundingClientRect();
      if (box.left < 59 || box.top < 59 || box.right > ${WIDTH - 59} || box.bottom > ${HEIGHT - 59}) {
        bad.push('outside safe area: ' + el.textContent.slice(0, 24));
      }
    }
    return { bad, fonts: [document.fonts.check('700 88px Cinzel'),
      document.fonts.check('italic 400 48px "Cormorant Garamond"')] };
  })()` });
  return r.result.value;
}

async function render(client, html, file, format) {
  writeFileSync(RENDER_FILE, html);
  await client.send('Page.navigate', { url: 'file:///' + RENDER_FILE.replace(/\\/g, '/') });
  for (let i = 0; i < 80; i++) {
    const r = await client.send('Runtime.evaluate', {
      expression: 'document.readyState', returnByValue: true,
    });
    if (r.result.value === 'complete') break;
    await sleep(100);
  }
  await client.send('Runtime.evaluate', {
    awaitPromise: true, returnByValue: true,
    expression: `(async () => {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      for (let i = 0; i < 40 && document.fonts.status !== 'loaded'; i++) {
        await new Promise(r => setTimeout(r, 100));
      }
      return document.fonts.status;
    })()`,
  });
  const layout = await checkLayout(client);
  if (layout.bad.length) throw new Error(`${file}: ${layout.bad.join('; ')}`);
  const shot = await client.send('Page.captureScreenshot', {
    format, ...(format === 'jpeg' ? { quality: 85 } : {}),
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT, scale: 1 },
  });
  const buf = Buffer.from(shot.data, 'base64');
  if (format === 'png' && buf.length >= 200 * 1024) {
    throw new Error(`${file} is ${(buf.length / 1024).toFixed(1)} KB; `
      + `set format: 'jpeg' for this page in tools/og-data.mjs`);
  }
  writeFileSync(join(OUT_DIR, file), buf);
  console.log(`  ${file}  ${(buf.length / 1024).toFixed(1)} KB`);
  return buf;
}

const child = spawn(browser, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars',
  '--force-color-profile=srgb', '--remote-allow-origins=*',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  '--window-size=1200,630', '--allow-file-access-from-files', 'about:blank',
], { stdio: 'ignore' });

let client;
try {
  mkdirSync(OUT_DIR, { recursive: true });
  if (!await waitForDevtools()) throw new Error('DevTools endpoint never came up');
  let target = null;
  for (let i = 0; i < 20 && !target; i++) {
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
    target = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    if (!target) await sleep(250);
  }
  if (!target) throw new Error('no page target available');
  client = await connect(target.webSocketDebuggerUrl);
  await client.send('Page.enable');
  await client.send('Runtime.enable');
  await client.send('Emulation.setDeviceMetricsOverride', {
    width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false,
  });

  for (const p of PAGES) {
    const html = p.id === 'index'
      ? dashboardCard(PAGES.slice(1), DEMO, OUTPUTS)
      : styleCard(p, DEMO, OUTPUTS[p.id]);
    await render(client, html, imageName(p.id), BY_PAGE[p.id].format === 'png' ? 'png' : 'jpeg');
  }

  if (process.argv.includes('--contact-sheet')) {
    const names = PAGES.map((p) => imageName(p.id));
    // The contact sheet is a throwaway inspection aid, not a preview image.
    writeFileSync(RENDER_FILE, contactSheet(names));
    await client.send('Page.navigate', { url: 'file:///' + RENDER_FILE.replace(/\\/g, '/') });
    await client.send('Emulation.setDeviceMetricsOverride', {
      width: 1220, height: 1660, deviceScaleFactor: 1, mobile: false,
    });
    for (let i = 0; i < 40; i++) {
      const r = await client.send('Runtime.evaluate', {
        expression: 'document.readyState', returnByValue: true,
      });
      if (r.result.value === 'complete') break;
      await sleep(100);
    }
    const metrics = await client.send('Page.getLayoutMetrics');
    const size = metrics.cssContentSize || metrics.contentSize;
    const shot = await client.send('Page.captureScreenshot', {
      format: 'png', captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: 1220, height: Math.ceil(size.height), scale: 1 },
    });
    const name = `contact-sheet-${VERSION}.png`;
    writeFileSync(join(OUT_DIR, name), Buffer.from(shot.data, 'base64'));
    console.log(`  ${name}  (inspection sheet, not a preview image)`);
  }
} catch (e) {
  console.log(`FAIL  ${e.message}`);
  process.exitCode = 1;
} finally {
  if (client) client.close();
  child.kill();
  try { rmSync(PROFILE, { recursive: true, force: true }); } catch { /* best effort */ }
  try { rmSync(RENDER_FILE, { force: true }); } catch { /* best effort */ }
}
