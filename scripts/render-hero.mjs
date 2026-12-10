// One-off: render the whole assembled MinimaK SPM1 as the hub's hero shot.
// Adapted from .devices/spm1/review-panel/thumbs.mjs: serve the device app,
// headless Chrome on the GPU, light theme, UI folded and hidden, then capture
// a square around the union of every part's screen box, as WebP (~900 px).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const ROOT = 'S:/TU Eindhoven/Projects/Minimak/fusion-anatomy-hub/.devices/spm1';
const OUT = 'S:/TU Eindhoven/Projects/Minimak/fusion-anatomy-hub/public/heroes/spm1.webp';
const SIZE = 900;

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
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

const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'spm1-hero-'));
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

const HIDE = '.wheel,.dial,.navcluster,.turn,.corner,.triad,.hud,.callouts,.overlay,.draft,.loupe,.tip,.top,.isobar,.guide{visibility:hidden!important}';
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 900, deviceScaleFactor: 2, mobile: false });
await send('Page.navigate', { url: base });
await sleep(400);
await evalJs(`localStorage.clear(); localStorage.setItem('spm1-theme', 'light');`);
await send('Page.navigate', { url: base });
let up = false;
for (let i = 0; i < 120 && !up; i++) { await sleep(150); up = !!(await evalJs('return !!window.__spm1')); }
if (!up) { console.log('app never came up'); process.exit(1); }
await sleep(900);
await evalJs(`
  document.head.insertAdjacentHTML('beforeend', '<style>${HIDE}</style>');
  document.getElementById('bPanels').click();
  __spm1.setScreens(false);
  const b = document.getElementById('bContext');
  if (b && b.getAttribute('aria-pressed') === 'true') b.click();
  return true;`);
// the camera glides on load: wait for it to settle
for (let i = 0; i < 40; i++) {
  await sleep(100);
  if (await evalJs(`const { view: v, goal: g } = __spm1; return Math.abs(v.zoom - g.zoom) < 1e-4 * g.zoom && v.target.distanceTo(g.target) < 1e-3 && Math.abs(v.az - g.az) < 0.01;`)) break;
}
await sleep(500);
const box = await evalJs(`
  const ids = window.SPM1_DOCS.PARTS.map((p) => p.id);
  const c = document.getElementById('canvas').getBoundingClientRect();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const pid of ids) {
    const s = __spm1.screenRect(__spm1.boxOfPart(pid));
    x0 = Math.min(x0, s.x0); y0 = Math.min(y0, s.y0); x1 = Math.max(x1, s.x1); y1 = Math.max(y1, s.y1);
  }
  return { x0: c.left + x0, y0: c.top + y0, x1: c.left + x1, y1: c.top + y1, w: c.width, h: c.height, l: c.left, t: c.top };`);
console.log('union box:', JSON.stringify(box));
const side = Math.min(Math.max(box.x1 - box.x0, box.y1 - box.y0) * 1.1 + 16, box.w, box.h);
const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
const x = Math.min(Math.max(cx - side / 2, box.l), box.l + box.w - side);
const y = Math.min(Math.max(cy - side / 2, box.t), box.t + box.h - side);
const shot = await send('Page.captureScreenshot', { format: 'webp', quality: 88, clip: { x, y, width: side, height: side, scale: SIZE / side } });
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, Buffer.from(shot.result.data, 'base64'));
console.log('saved', OUT, fs.statSync(OUT).size, 'bytes');
ws.close();
chrome.kill();
server.close();
setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch { /* still locked */ } process.exit(0); }, 500);
