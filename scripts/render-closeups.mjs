// Captures close-ups of single MinimaK SPM1 components for the hub's component
// numbers, plus a large trimmed cutaway for the hero, from the synced
// .devices/spm1 build. Usage: node scripts/render-closeups.mjs [name ...]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, execFileSync } from 'node:child_process';

const ROOT = 'S:/TU Eindhoven/Projects/Minimak/fusion-anatomy-hub/.devices/spm1';
const HERO_DIR = 'S:/TU Eindhoven/Projects/Minimak/fusion-anatomy-hub/public/heroes';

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

const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'spm1-hero-'));
const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'spm1-raw-'));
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
    await sleep(90);
    const done = await evalJs(`const { view: v, goal: g } = __spm1; return Math.abs(v.zoom - g.zoom) < 1e-4 * g.zoom && v.target.distanceTo(g.target) < 1e-3 && Math.abs(v.az - g.az) < 0.01 && Math.abs(v.el - g.el) < 0.01;`);
    if (done) break;
  }
  await sleep(300);
  await waitFrames();
};

async function openFresh(width, height, dpr = 2) {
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
  await sleep(800);
}

async function capturePng(name, clip, omitBackground = true) {
  const params = { format: 'png' };
  if (omitBackground) params.fromSurface = true;
  if (clip && Number.isFinite(clip.width) && clip.width > 0) {
    params.clip = { x: Math.round(clip.x), y: Math.round(clip.y), width: Math.round(clip.width), height: Math.round(clip.height), scale: 1 };
  }
  const shot = await send('Page.captureScreenshot', params);
  if (!shot.result?.data) {
    throw new Error(`captureScreenshot failed for ${name}: ${JSON.stringify(shot)}`);
  }
  const p = path.join(tmpOut, `${name}.png`);
  fs.writeFileSync(p, Buffer.from(shot.result.data, 'base64'));
  return p;
}

fs.mkdirSync(HERO_DIR, { recursive: true });

const FULL = { x: 0, y: 0, width: 1200, height: 960 };

async function openCutout(setup) {
  await openFresh(1200, 960, 2);
  await evalJs(`
    document.head.insertAdjacentHTML('beforeend', '<style>${HIDE_CHROME}</style>');
    document.getElementById('bPanels').click();
    __spm1.setScreens(false);
    __spm1.setCutout(true);
    ${setup}
    return true;
  `);
  await sleep(1200);
  await waitSettle();
}

const SHOTS = {
  'part-tf': `__spm1.applyLink('#part=tf'); if (__spm1.iso.context) document.getElementById('bContext').click();`,
  'part-viewport': `__spm1.applyLink('#part=viewport&piece=left&apart=1'); if (__spm1.iso.context) document.getElementById('bContext').click();`,
  // One gasket, turned until the copper face catches the light.
  'part-gaskets': `
    __spm1.applyLink('#part=gaskets');
    if (__spm1.iso.context) document.getElementById('bContext').click();
    __spm1.setFocus(__spm1.piecesOf.get('gaskets')[1]);
    const { az, zoom, target } = __spm1.goal;
    __spm1.lookFrom(az - 50, 20, { zoom, target: target.clone() });`,
  'part-pump': `__spm1.applyLink('#part=pump'); if (__spm1.iso.context) document.getElementById('bContext').click();`,
  'hero-spm1-cutaway': `__spm1.setCut(true); __spm1.fitAll();`,
};
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SHOTS);
for (const name of names) {
  const setup = SHOTS[name];
  await openCutout(setup);
  await capturePng(name, FULL, true);
  console.log('captured', name);
}

ws.close();
chrome.kill();
server.close();

// Trim each capture to the machine, then size it.
const pyScript = `
import os
from PIL import Image
raw, out = ${JSON.stringify(tmpOut)}, ${JSON.stringify(HERO_DIR)}
for name in ${JSON.stringify(names)}:
  im = Image.open(os.path.join(raw, name + '.png')).convert('RGBA')
  assert im.getpixel((0, 0))[3] == 0, name + ' background is not transparent'
  im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
  im.thumbnail((1500, 1800) if name.startswith('hero-') else (1100, 1100), Image.LANCZOS)
  dst = os.path.join(out, name + '.webp')
  im.save(dst, 'WEBP', quality=86, method=6)
  print('wrote', dst, os.path.getsize(dst), im.size)
  if name.startswith('hero-'):
    for sw in (900, 240):
      im.resize((sw, round(im.height * sw / im.width)), Image.LANCZOS).save(os.path.join(out, f'{name}-{sw}.webp'), 'WEBP', quality=84, method=6)
`;
execFileSync('python', ['-c', pyScript], { stdio: 'inherit' });
setTimeout(() => {
  try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
  try { fs.rmSync(tmpOut, { recursive: true, force: true }); } catch {}
  process.exit(0);
}, 500);
