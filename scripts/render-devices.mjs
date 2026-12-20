// Captures transparent RGBA WebP hardware views for Wendelstein 7-X and WEST Phase 2
// by serving their local static folders with in-memory WebGL alpha masking transforms
// (never modifies either device repository on disk).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, execFileSync } from 'node:child_process';

const HERO_DIR = 'S:/TU Eindhoven/Projects/Minimak/fusion-anatomy-hub/public/heroes';
const W7X_ROOT = 'S:/TU Eindhoven/Projects/Minimak/wendelstein-7x-anatomy';
const WEST_ROOT = 'S:/TU Eindhoven/Projects/Minimak/west-tokamak-anatomy';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.woff2': 'font/woff2',
};

function transformHtml(kind, html) {
  let out = html.replace(
    'new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true })',
    'new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true })',
  );
  if (kind === 'w7x') {
    out = out.replace(
      'uInk: U.uInk, uLitC: U.uLitC, uDetail: { value: 1 }, uDpr: U.uDpr, uDepthT: { value: 0.4 }',
      'uInk: U.uInk, uLitC: U.uLitC, uPaper: U.uPaper, uDetail: { value: 1 }, uDpr: U.uDpr, uDepthT: { value: 0.4 }',
    );
    out = out.replace(
      'uniform vec3 uInk, uLitC;',
      'uniform vec3 uInk, uLitC, uPaper;',
    );
    out = out.replace(
      'gl_FragColor = vec4(mix(c, mix(uLitC, uInk, c0.b > 0.4 ? 0.3 : 0.0), line * 0.9), 1.0);',
      'float _bgA = max(step(0.001, c0.a), max(clamp(e, 0.0, 1.0), smoothstep(0.015, 0.055, length(texture2D(tColor, vUv).rgb - uPaper)))); gl_FragColor = vec4(mix(c, mix(uLitC, uInk, c0.b > 0.4 ? 0.3 : 0.0), line * 0.9), _bgA);',
    );
  } else {
    out = out.replace(/if\(c0\.a==0\. && d0>uRange-\.1\)\{[\s\S]*?\}/, '');
    out = out.replace(
      'gl_FragColor = vec4(mix(c, mix(uLitC, uInk, c0.b > 0.4 ? 0.3 : 0.0), line * 0.9), 1.0);',
      'float _bgA = (c0.a < 0.001 && d0 > uRange - 0.1 && e < 0.05) ? 0.0 : 1.0; gl_FragColor = vec4(mix(c, mix(uLitC, uInk, c0.b > 0.4 ? 0.3 : 0.0), line * 0.9), _bgA);',
    );
  }
  out = out.replace(
    'depthTest: false, depthWrite: false,',
    'transparent: true, depthTest: false, depthWrite: false,',
  );
  return out;
}

function startServer(root, kind) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const reqPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
      const full = path.join(root, rel);
      fs.readFile(full, (err, data) => {
        if (err) { res.writeHead(404); res.end(); return; }
        const ext = path.extname(full).toLowerCase();
        if (rel === 'index.html') {
          const transformed = transformHtml(kind, data.toString('utf8'));
          res.writeHead(200, { 'content-type': TYPES['.html'], 'cache-control': 'no-store' });
          res.end(transformed);
          return;
        }
        res.writeHead(200, { 'content-type': TYPES[ext] || 'application/octet-stream', 'cache-control': 'no-store' });
        res.end(data);
      });
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}/index.html` }));
  });
}

const HIDE_CSS = 'html,body,.app,#stage,#canvas{background:transparent!important;border:0!important} header,aside,nav,.side,.bar,.top,.hud,.isobar,#compass,.viewport,.controls,.sheet,#sheets,#fallback{display:none!important} .app>*:not(#stage),#stage>*:not(#canvas){display:none!important} .app,#stage{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;display:block!important;margin:0!important;padding:0!important;grid-template-columns:none!important} #canvas{width:100vw!important;height:100vh!important;display:block!important}';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'dev-hero-'));
const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'dev-raw-'));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`,
  '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
  'about:blank',
], { stdio: 'ignore' });

let wsUrl;
for (let i = 0; i < 120 && !wsUrl; i++) {
  await sleep(250);
  try {
    const [port] = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n');
    const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl;
  } catch { /* waiting */ }
}
if (!wsUrl) throw new Error('Chrome did not start');
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener('open', r));
let msgId = 0;
const pending = new Map();
ws.addEventListener('message', (m) => {
  const d = JSON.parse(m.data);
  if (d.method === 'Runtime.consoleAPICalled' && (d.params.type === 'error' || d.params.type === 'warning')) {
    console.log('  [page]', d.params.type, d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 260));
  }
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
});
const send = (method, params = {}) => new Promise((r) => { const i = ++msgId; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) console.log('  JS error:', JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  return r.result?.result?.value;
};

async function openApp(url) {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 960, deviceScaleFactor: 1.5, mobile: false });
  await send('Page.navigate', { url });
  let ready = false;
  for (let i = 0; i < 160 && !ready; i++) {
    await sleep(150);
    ready = !!(await evalJs('return !!(window.__app && window.__app.ready && window.__app.ready())'));
  }
  if (!ready) throw new Error(`App never became ready at ${url}`);
  await evalJs(`
    document.head.insertAdjacentHTML('beforeend', '<style>${HIDE_CSS}</style>');
    window.dispatchEvent(new Event('resize'));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return true;
  `);
  await sleep(500);
}

async function waitStill(extra = 500) {
  for (let i = 0; i < 60; i++) {
    await sleep(100);
    const s = await evalJs('return !!window.__app.still()');
    if (s) break;
  }
  await sleep(extra);
  await evalJs('await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return true;');
}

async function captureUnion(name) {
  const diag = await evalJs(`
    const c = document.getElementById('canvas');
    const r = c.getBoundingClientRect();
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    let mid = null;
    if (gl) { const px = new Uint8Array(4); gl.readPixels(Math.floor(c.width/2), Math.floor(c.height/2), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); mid = Array.from(px); }
    return { cw: c.width, ch: c.height, rect: { x: r.x, y: r.y, w: r.width, h: r.height }, disp: getComputedStyle(c).display, vis: getComputedStyle(c).visibility, mid };
  `);
  console.log(`  diag ${name}:`, JSON.stringify(diag));
  const shot = await send('Page.captureScreenshot', {
    format: 'png',
    fromSurface: true,
    clip: { x: 0, y: 0, width: 1200, height: 960, scale: 1 },
  });
  if (!shot.result?.data) throw new Error(`Screenshot failed for ${name}: ${JSON.stringify(shot)}`);
  fs.writeFileSync(path.join(tmpOut, `${name}.png`), Buffer.from(shot.result.data, 'base64'));
  console.log(`captured ${name}`);
}

fs.mkdirSync(HERO_DIR, { recursive: true });

// 1. Wendelstein 7-X
const w7xSrv = await startServer(W7X_ROOT, 'w7x');
await openApp(w7xSrv.url);
await evalJs(`__app.setTheme('drawing'); __app.homeView(); return true;`);
await waitStill(600);
await captureUnion('w7x-assembled', 1.12);

await evalJs(`__app.setExplode(true); __app.setSpread(1.35); __app.homeView(); return true;`);
await waitStill(700);
await captureUnion('w7x-exploded', 1.12);

await evalJs(`__app.setExplode(false); __app.applyLink('#part=divertor&apart=1'); __app.setGhost(false); return true;`);
await waitStill(900);
await captureUnion('w7x-divertor', 1.24, ['divertor']);
w7xSrv.srv.close();

// 2. WEST Phase 2
const westSrv = await startServer(WEST_ROOT, 'west');
await openApp(westSrv.url);
await evalJs(`__app.setTheme('drawing'); __app.setMode('cut'); __app.setPlasma(true); __app.homeView(); return true;`);
await waitStill(600);
await captureUnion('west-cutaway', 1.10);

await evalJs(`__app.setMode('explode'); __app.setSpread(1.35); __app.homeView(); return true;`);
await waitStill(700);
await captureUnion('west-exploded', 1.10);

await evalJs(`__app.setMode('cut'); __app.applyLink('#part=lower&apart=1'); __app.setGhost(false); return true;`);
await waitStill(900);
await captureUnion('west-divertor', 1.24, ['lower']);
westSrv.srv.close();

ws.close();
chrome.kill();

// Key out flat paper background -> crisp transparent 1100x1100 RGBA WebPs with centered bbox.
const pyScript = `
import os
from collections import deque
from PIL import Image

raw = ${JSON.stringify(tmpOut)}
out = ${JSON.stringify(HERO_DIR)}
names = ['w7x-assembled', 'w7x-exploded', 'w7x-divertor', 'west-cutaway', 'west-exploded', 'west-divertor']

def knock_bg(im, tol_edge=12, tol_hole=3):
  im = im.convert('RGBA')
  w, h = im.size
  px = im.load()
  br, bg, bb, _ = px[0, 0]
  def dist(r, g, b):
    return max(abs(r - br), abs(g - bg), abs(b - bb))
  # 1. Flood fill from all 4 outer borders with generous anti-alias edge tolerance.
  seen = bytearray(w * h)
  q = deque()
  for x in range(w):
    q.append((x, 0))
    q.append((x, h - 1))
  for y in range(h):
    q.append((0, y))
    q.append((w - 1, y))
  while q:
    x, y = q.popleft()
    idx = y * w + x
    if seen[idx]:
      continue
    seen[idx] = 1
    r, g, b, a = px[x, y]
    if dist(r, g, b) <= tol_edge:
      px[x, y] = (r, g, b, 0)
      if x > 0: q.append((x - 1, y))
      if x + 1 < w: q.append((x + 1, y))
      if y > 0: q.append((x, y - 1))
      if y + 1 < h: q.append((x, y + 1))
  # 2. Clear enclosed background holes (e.g. inside torus / coils) matching exact paper tone.
  for y in range(h):
    for x in range(w):
      r, g, b, a = px[x, y]
      if a > 0 and dist(r, g, b) <= tol_hole:
        px[x, y] = (r, g, b, 0)
  return im

for name in names:
  im = knock_bg(Image.open(os.path.join(raw, f'{name}.png')))
  bbox = im.getbbox()
  if bbox:
    crop = im.crop(bbox)
    cw, ch = crop.size
    target_box = 980
    scale = min(target_box / max(1, cw), target_box / max(1, ch))
    nw, nh = max(1, int(round(cw * scale))), max(1, int(round(ch * scale)))
    crop = crop.resize((nw, nh), Image.LANCZOS)
    canvas = Image.new('RGBA', (1100, 1100), (0, 0, 0, 0))
    canvas.paste(crop, ((1100 - nw) // 2, (1100 - nh) // 2))
    im = canvas
  else:
    im = im.resize((1100, 1100), Image.LANCZOS)
  dst = os.path.join(out, f'{name}.webp')
  im.save(dst, 'WEBP', quality=88, method=6)
  print('wrote', dst, os.path.getsize(dst), 'bytes', im.size, 'bbox=', bbox)
`;
execFileSync('python', ['-c', pyScript], { stdio: 'inherit' });
setTimeout(() => {
  try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
  try { fs.rmSync(tmpOut, { recursive: true, force: true }); } catch {}
  process.exit(0);
}, 400);
