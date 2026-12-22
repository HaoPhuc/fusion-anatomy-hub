// Captures transparent RGBA WebP hardware views for Wendelstein 7-X, WEST Phase 2,
// and Magnum-PSI by serving their local static folders with in-memory WebGL alpha
// masking transforms (never modifies any device repository on disk).
// Usage: node scripts/render-devices.mjs [w7x] [west] [magnum] [--hero]
// --hero renders only the cutaways, large and trimmed to the machine, as hero-<name>.webp.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, execFileSync } from 'node:child_process';

const HERO_DIR = 'S:/TU Eindhoven/Projects/Minimak/fusion-anatomy-hub/public/heroes';
const W7X_ROOT = process.env.W7X_ROOT || 'S:/TU Eindhoven/Projects/Minimak/wendelstein-7x-anatomy';
const WEST_ROOT = process.env.WEST_ROOT || 'S:/TU Eindhoven/Projects/Minimak/west-tokamak-anatomy';
const MAGNUM_ROOT = process.env.MAGNUM_ROOT || 'S:/TU Eindhoven/Projects/Minimak/magnum-psi-anatomy';

const heroOnly = process.argv.includes('--hero');
const only = new Set(process.argv.slice(2).filter((a) => !a.startsWith('--')));
const want = (k) => !only.size || only.has(k);

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.woff2': 'font/woff2',
};

function mustReplace(str, pattern, replacement, label) {
  const out = str.replace(pattern, replacement);
  if (out === str) {
    throw new Error(`transformHtml failed: pattern did not match for "${label}"`);
  }
  return out;
}

function transformHtml(kind, html) {
  let out = mustReplace(
    html,
    'new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true })',
    'new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true })',
    `${kind}: WebGLRenderer alpha`,
  );
  out = mustReplace(
    out,
    /function insets\(\)\s*\{[\s\S]*?\r?\n\}/,
    'function insets() { return { l: 0, r: 0, t: 0, b: 0 }; }',
    `${kind}: insets()`,
  );
  if (kind === 'magnum') {
    out = mustReplace(
      out,
      'renderer.setRenderTarget(output); renderer.render(postScene, postCam);',
      'renderer.setRenderTarget(output); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(postScene, postCam);',
      'magnum: clear before post pass',
    );
    out = mustReplace(
      out,
      'vec3 bg = backgroundAt(px);',
      'vec3 bg = vec3(0.0);',
      'magnum: empty bg',
    );
    out = mustReplace(
      out,
      'backgroundAt(px) * (1.0 - col.a) + col.rgb',
      'col.rgb',
      'magnum: translucent bg',
    );
    out = mustReplace(
      out,
      'gl_FragColor = vec4(mix(c, selLine, line * 0.9), 1.0);',
      'float _bgA = clamp(col.a, 0.0, 1.0); gl_FragColor = vec4(mix(c, selLine, line * 0.9), _bgA);',
      'magnum: post alpha',
    );
    return out;
  }
  out = mustReplace(
    out,
    'renderer.setRenderTarget(null); renderer.render(postScene, postCam);',
    'renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(postScene, postCam);',
    `${kind}: clear before post pass`,
  );
  const gas = html.includes('bool gas =') ? ' || gas' : '';
  if (kind === 'w7x') {
    out = mustReplace(
      out,
      'vec3 bg = backgroundAt(px);',
      'vec3 bg = vec3(0.0);',
      'w7x: empty bg',
    );
    out = mustReplace(
      out,
      'backgroundAt(px) * (1.0 - col.a) + col.rgb',
      'col.rgb',
      'w7x: translucent bg',
    );
    out = mustReplace(
      out,
      'gl_FragColor = vec4(mix(c, selLine, line * 0.92), 1.0);',
      `float _bgA = (d0 > uRange - 0.1${gas}) ? clamp(col.a, 0.0, 1.0) : 1.0; gl_FragColor = vec4(mix(c, selLine, line * 0.92), _bgA);`,
      'w7x: post alpha',
    );
  } else {
    out = mustReplace(
      out,
      `if(empty${gas})c+=workspaceAt(gl_FragCoord.xy/uDpr)*(1.-paint.a);`,
      '/* transparent sky */',
      'west: empty sky',
    );
    out = mustReplace(
      out,
      'c=mix(c,uInk,clamp(e,0.,1.)*weight);',
      'if(!empty)c=mix(c,uInk,clamp(e,0.,1.)*weight);',
      'west: ink edge mask',
    );
    out = mustReplace(
      out,
      'gl_FragColor = vec4(mix(c, mix(uLitC, uInk, c0.b > 0.4 ? 0.3 : 0.0), line * 0.9), 1.0);',
      `float _bgA = (empty${gas}) ? clamp(paint.a, 0.0, 1.0) : 1.0; gl_FragColor = vec4(mix(c, mix(uLitC, uInk, c0.b > 0.4 ? 0.3 : 0.0), line * 0.9), _bgA);`,
      'west: post alpha',
    );
  }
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

const HIDE_CSS = 'html,body,.app,#card,#stage,#canvas{background:transparent!important;border:0!important} body>*:not(.app),.app>*:not(#card),#card>*:not(#stage),#stage>*:not(#canvas){display:none!important} .app,#card,#stage{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;display:block!important;margin:0!important;padding:0!important;grid-template-columns:none!important} #canvas{width:100vw!important;height:100vh!important;display:block!important}';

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
  await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 960, deviceScaleFactor: heroOnly ? 2 : 1.5, mobile: false });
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
    let mid = null, corner = null;
    if (gl) {
      const px = new Uint8Array(4);
      gl.readPixels(Math.floor(c.width/2), Math.floor(c.height/2), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      mid = Array.from(px);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      corner = Array.from(px);
    }
    return { cw: c.width, ch: c.height, rect: { x: r.x, y: r.y, w: r.width, h: r.height }, disp: getComputedStyle(c).display, vis: getComputedStyle(c).visibility, mid, corner };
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

const captured = [];

// 1. Wendelstein 7-X (studio PBR 'lab' theme)
if (want('w7x')) {
  const w7xSrv = await startServer(W7X_ROOT, 'w7x');
  await openApp(w7xSrv.url);
  await evalJs(`__app.setTheme('lab'); __app.setMode('cut'); __app.setPlasma(true); __app.homeView(); return true;`);
  await waitStill(600);
  await captureUnion('w7x-assembled');
  captured.push('w7x-assembled');

  if (!heroOnly) {
    await evalJs(`__app.setMode('explode'); __app.setSpread(1.35); __app.homeView(); return true;`);
    await waitStill(700);
    await captureUnion('w7x-exploded');
    captured.push('w7x-exploded');

    await evalJs(`__app.setMode('full'); __app.applyLink('#part=divertor&apart=1'); __app.setGhost(false); return true;`);
    await waitStill(900);
    await captureUnion('w7x-divertor');
    captured.push('w7x-divertor');
  }
  w7xSrv.srv.close();
}

// 2. WEST Phase 2 (studio PBR 'lab' theme)
if (want('west')) {
  const westSrv = await startServer(WEST_ROOT, 'west');
  await openApp(westSrv.url);
  await evalJs(`__app.setTheme('lab'); __app.setMode('cut'); __app.setPlasma(true); __app.homeView(); return true;`);
  await waitStill(600);
  await captureUnion('west-cutaway');
  captured.push('west-cutaway');

  if (!heroOnly) {
    await evalJs(`__app.setMode('explode'); __app.setSpread(1.35); __app.homeView(); return true;`);
    await waitStill(700);
    await captureUnion('west-exploded');
    captured.push('west-exploded');

    await evalJs(`__app.setMode('cut'); __app.applyLink('#part=lower&apart=1'); __app.setGhost(false); return true;`);
    await waitStill(900);
    await captureUnion('west-divertor');
    captured.push('west-divertor');
  }
  westSrv.srv.close();
}

// 3. Magnum-PSI (studio PBR 'lab' theme)
if (want('magnum')) {
  const magnumSrv = await startServer(MAGNUM_ROOT, 'magnum');
  await openApp(magnumSrv.url);
  await evalJs(`__app.setTheme('lab'); __app.setMode('cut'); __app.setPlasma(true); __app.homeView(); return true;`);
  await waitStill(600);
  await captureUnion('magnum-cutaway');
  captured.push('magnum-cutaway');

  if (!heroOnly) {
    await evalJs(`__app.setMode('explode'); __app.setSpread(1.35); __app.homeView(); return true;`);
    await waitStill(700);
    await captureUnion('magnum-exploded');
    captured.push('magnum-exploded');

    await evalJs(`__app.setMode('full'); __app.applyLink('#part=ports&apart=1'); __app.setGhost(false); return true;`);
    await waitStill(900);
    await captureUnion('magnum-port');
    captured.push('magnum-port');
  }
  magnumSrv.srv.close();
}

ws.close();
chrome.kill();

// Direct alpha-channel bbox crop -> crisp transparent 1100x1100 RGBA WebPs centered in frame.
const pyScript = `
import os
from PIL import Image

raw = ${JSON.stringify(tmpOut)}
out = ${JSON.stringify(HERO_DIR)}
names = ${JSON.stringify(captured)}
hero_only = ${heroOnly ? 'True' : 'False'}

for name in names:
  im = Image.open(os.path.join(raw, f'{name}.png')).convert('RGBA')
  corner_a = im.getpixel((0, 0))[3]
  assert corner_a == 0, f'{name} background not transparent (corner alpha={corner_a})'
  bbox = im.getbbox()
  assert bbox is not None, f'{name} image is completely empty'
  crop = im.crop(bbox)
  cw, ch = crop.size
  if hero_only:
    w = min(1800, cw)
    dst = os.path.join(out, f'hero-{name}.webp')
    crop.resize((w, round(ch * w / cw)), Image.LANCZOS).save(dst, 'WEBP', quality=86, method=6)
    print('wrote', dst, os.path.getsize(dst), 'bytes', w, 'from', cw)
    for sw in (900, 240):
      crop.resize((sw, round(ch * sw / cw)), Image.LANCZOS).save(os.path.join(out, f'hero-{name}-{sw}.webp'), 'WEBP', quality=84, method=6)
    continue
  target_box = 980
  scale = min(target_box / max(1, cw), target_box / max(1, ch))
  nw, nh = max(1, int(round(cw * scale))), max(1, int(round(ch * scale)))
  crop = crop.resize((nw, nh), Image.LANCZOS)
  canvas = Image.new('RGBA', (1100, 1100), (0, 0, 0, 0))
  canvas.paste(crop, ((1100 - nw) // 2, (1100 - nh) // 2))
  dst = os.path.join(out, f'{name}.webp')
  canvas.save(dst, 'WEBP', quality=90, method=6)
  print('wrote', dst, os.path.getsize(dst), 'bytes', canvas.size, 'bbox=', bbox, 'corner_a=', corner_a)
`;
execFileSync('python', ['-c', pyScript], { stdio: 'inherit' });
setTimeout(() => {
  try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
  try { fs.rmSync(tmpOut, { recursive: true, force: true }); } catch {}
  process.exit(0);
}, 400);
