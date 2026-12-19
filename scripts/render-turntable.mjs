// Captures 72-angle (5-degree step) transparent 360-degree turntable sprite sheets
// for Step 01 (assembled MinimaK SPM1) split across two 6x6 RGBA WebP sheets (3600x3600 each).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, execFileSync } from 'node:child_process';

const ROOT = 'S:/TU Eindhoven/Projects/Minimak/fusion-anatomy-hub/.devices/spm1';
const HERO_DIR = 'S:/TU Eindhoven/Projects/Minimak/fusion-anatomy-hub/public/heroes';
const FRAMES = 72;
const PER_SHEET = 36;
const COLS = 6;
const ROWS = 6;
const CELL = 600;

const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.pdf': 'application/pdf',
};
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  fs.readFile(p.endsWith(path.sep) ? path.join(p, 'index.html') : p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(data);
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/index.html`;

const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'spm1-turn72-'));
const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'spm1-turn72-raw-'));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`,
  '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
  'about:blank',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl;
for (let i = 0; i < 120 && !wsUrl; i++) {
  await sleep(250);
  try {
    const [port] = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n');
    const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl;
  } catch { /* not up yet */ }
}
if (!wsUrl) { console.log('Chrome did not start'); process.exit(1); }
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0;
const pending = new Map();
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) console.log('  JS error:', JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  return r.result?.result?.value;
};

const HIDE_CHROME = '.app>*:not(#card),#card>*:not(#stage),#stage>*:not(#canvas){display:none!important}';
const waitFrames = () => evalJs(`await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return true;`);
const waitSettle = async () => {
  for (let i = 0; i < 50; i++) {
    await sleep(80);
    const done = await evalJs(`const { view: v, goal: g } = __spm1; return Math.abs(v.zoom - g.zoom) < 1e-4 * g.zoom && v.target.distanceTo(g.target) < 1e-3 && Math.abs(v.az - g.az) < 0.01 && Math.abs(v.el - g.el) < 0.01;`);
    if (done) break;
  }
  await sleep(250);
  await waitFrames();
};

async function openFresh(width, height, dpr = 1.5) {
  await send('Page.enable');
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile: false });
  await send('Page.navigate', { url: base });
  await sleep(350);
  await evalJs(`localStorage.clear(); localStorage.setItem('spm1-theme', 'lab');`);
  await send('Page.navigate', { url: base });
  let up = false;
  for (let i = 0; i < 120 && !up; i++) { await sleep(150); up = !!(await evalJs('return !!window.__spm1')); }
  if (!up) throw new Error('app never came up');
  await sleep(700);
}

const partUnionBox = () => evalJs(`
  const ids = window.SPM1_DOCS.PARTS.map((p) => p.id);
  const c = document.getElementById('canvas').getBoundingClientRect();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const pid of ids) {
    if (window.__spm1.hidden.has(pid)) continue;
    const b = __spm1.boxOfPart(pid);
    if (b.isEmpty()) continue;
    const s = __spm1.screenRect(b);
    x0 = Math.min(x0, s.x0); y0 = Math.min(y0, s.y0); x1 = Math.max(x1, s.x1); y1 = Math.max(y1, s.y1);
  }
  return { x0: c.left + x0, y0: c.top + y0, x1: c.left + x1, y1: c.top + y1, w: c.width, h: c.height, l: c.left, t: c.top };
`);

function toClip(box, pad = 1.08) {
  const side = Math.min(Math.max(box.x1 - box.x0, box.y1 - box.y0) * pad + 16, box.w, box.h);
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
  const x = Math.min(Math.max(cx - side / 2, box.l), box.l + box.w - side);
  const y = Math.min(Math.max(cy - side / 2, box.t), box.t + box.h - side);
  return { x, y, width: side, height: side };
}

async function capturePng(idx, clip) {
  const params = {
    format: 'png',
    fromSurface: true,
    clip: { x: Math.round(clip.x), y: Math.round(clip.y), width: Math.round(clip.width), height: Math.round(clip.height), scale: 1 },
  };
  const shot = await send('Page.captureScreenshot', params);
  if (!shot.result?.data) throw new Error(`captureScreenshot failed for frame ${idx}: ${JSON.stringify(shot)}`);
  fs.writeFileSync(path.join(tmpOut, `${String(idx).padStart(2, '0')}.png`), Buffer.from(shot.result.data, 'base64'));
}

fs.mkdirSync(HERO_DIR, { recursive: true });

// Match scripts/render-hero.mjs framing identically so frame 0 aligns pixel-for-pixel with spm1-assembled.webp.
await openFresh(1200, 960, 1.5);
await evalJs(`
  document.head.insertAdjacentHTML('beforeend', '<style>${HIDE_CHROME}</style>');
  document.getElementById('bPanels').click();
  __spm1.setScreens(false);
  __spm1.setCutout(true);
  document.getElementById('sSpread').value = '0.9';
  __spm1.state.spread = 0.9;
  __spm1.setExplode(true);
  __spm1.fitAll();
  return true;
`);
await sleep(900);
await waitSettle();
const explodedBox = await partUnionBox();
const trioClip = toClip(explodedBox, 1.08);

await evalJs(`__spm1.setExplode(false); return true;`);
await sleep(900);
await waitSettle();

const baseCam = await evalJs(`return { az: __spm1.view.az, el: __spm1.view.el, zoom: __spm1.view.zoom };`);
console.log('trioClip:', JSON.stringify(trioClip), 'baseCam:', JSON.stringify(baseCam));

for (let k = 0; k < FRAMES; k++) {
  const az = baseCam.az + (k * 360) / FRAMES;
  await evalJs(`
    __spm1.lookFrom(${az}, ${baseCam.el});
    __spm1.view.az = ${az};
    __spm1.goal.az = ${az};
    __spm1.view.el = ${baseCam.el};
    __spm1.goal.el = ${baseCam.el};
    __spm1.view.zoom = ${baseCam.zoom};
    __spm1.goal.zoom = ${baseCam.zoom};
    __spm1.setCutout(true);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return true;
  `);
  await capturePng(k, trioClip);
  if ((k + 1) % 18 === 0) console.log(`captured ${k + 1}/${FRAMES}`);
}

ws.close();
chrome.kill();
server.close();

// Stitch 72 frames into two 6x6 RGBA WebP sprite sheets (0..35 and 36..71).
const pyScript = `
import os
from PIL import Image

raw = ${JSON.stringify(tmpOut)}
out = ${JSON.stringify(HERO_DIR)}
cols, rows, cell, per_sheet = ${COLS}, ${ROWS}, ${CELL}, ${PER_SHEET}
for s in range(2):
  sheet = Image.new('RGBA', (cols * cell, rows * cell), (0, 0, 0, 0))
  for local in range(per_sheet):
    k = s * per_sheet + local
    p = os.path.join(raw, f'{k:02d}.png')
    im = Image.open(p).convert('RGBA')
    if im.size != (cell, cell):
      im = im.resize((cell, cell), Image.LANCZOS)
    x = (local % cols) * cell
    y = (local // cols) * cell
    sheet.paste(im, (x, y))
  dst = os.path.join(out, f'spm1-turntable-{s}.webp')
  sheet.save(dst, 'WEBP', quality=82, method=4)
  print('wrote', dst, os.path.getsize(dst), 'bytes', sheet.size)
`;
execFileSync('python', ['-c', pyScript], { stdio: 'inherit' });
setTimeout(() => {
  try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
  try { fs.rmSync(tmpOut, { recursive: true, force: true }); } catch {}
  process.exit(0);
}, 400);
