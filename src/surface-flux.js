// Interactive accent-coloured morphing magnetic field canvas for Fusion Anatomy Hub.
// Renders 14 parametric streamlines (96 samples each) behind the hero machine,
// morphing point-by-point between Simple Magnetised Torus (open helical B_T + B_V),
// Spherical Torus (low-A D-shaped flux surfaces + lower X-point separatrix),
// Modular Stellarator (3D twisted bean/triangular non-planar contours), and
// Linear Plasma Device (axial solenoid streamlines with 3 mirror pinch throats).

const FIELDS = ['smt', 'spherical', 'stellarator', 'linear', 'pinch', 'compact', 'beams', 'zpinch'];

const CURVES = 14;
const SAMPLES = 96;
const FLOAT_COUNT = CURVES * SAMPLES * 2;
const MORPH_MS = 650;
const PROBE_RADIUS = 220;
const MAX_DEFLECT = 42;
const DASH_COUNT = 18;
const TWO_PI = Math.PI * 2;

const ALPHA_BY_CURVE = [
  0.075, 0.085, 0.095, 0.11, 0.125, 0.135, 0.145, 0.15,
  0.14, 0.125, 0.11, 0.1, 0.08, 0.068,
];

let canvas = null;
let mount = null;
let visible = true;
let rgb = [242, 241, 238];
let rgbTo = [242, 241, 238];
let ctx = null;
let width = 1440;
let height = 900;
let dpr = 1;
let rafId = null;
let resizeTimer = null;
let currentId = 'smt';
let morphStart = 0;
let morphing = false;
let initialized = false;
let startedAt = 0;

let fromMesh = new Float32Array(FLOAT_COUNT);
let toMesh = new Float32Array(FLOAT_COUNT);
let liveMesh = new Float32Array(FLOAT_COUNT);
let renderBuf = new Float32Array(FLOAT_COUNT);

const pointer = {
  x: -9999,
  y: -9999,
  tx: -9999,
  ty: -9999,
  vx: 0,
  vy: 0,
  active: false,
  holding: false,
  pinch: 1,
};

const dashes = Array.from({ length: DASH_COUNT }, (_, i) => ({
  curve: i % 11,
  s: (i * 0.173) % 1,
  speed: 0.022 + (i % 5) * 0.006,
  len: 10 + (i % 4) * 2,
  alpha: 0.30 + (i % 5) * 0.04,
}));

function isReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function hexToRgb(hex) {
  const n = Number.parseInt(String(hex).replace('#', ''), 16);
  return Number.isNaN(n) ? [242, 241, 238] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function easeOutCubic(t) {
  const c = Math.min(1, Math.max(0, t));
  return 1 - (1 - c) ** 3;
}

function frameGeom() {
  const wide = width >= 900;
  return {
    cx: wide ? width * 0.72 : width * 0.5,
    cy: height * (wide ? 0.46 : 0.5),
    unit: Math.min(width, height) * (wide ? 0.41 : 0.46),
  };
}

function setPt(buf, c, s, x, y) {
  const i = (c * SAMPLES + s) * 2;
  buf[i] = x;
  buf[i + 1] = y;
}

// 1. Simple Magnetised Torus (MinimaK SPM1 pre-solenoid): inclined 3D torus
//    projection of open helical field spirals (B_T + B_V) + envelope reference rings.
function fillSMT(buf, phase, scrollShift) {
  const { cx, cy, unit } = frameGeom();
  const R0 = unit * 0.96;
  const r = unit * 0.39;
  const tilt = 0.43; // ~25 deg
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);

  for (let c = 0; c < 12; c++) {
    const phi0 = (c / 12) * TWO_PI + phase * 0.35 + scrollShift * 0.22;
    const turns = 3.2;
    const thetaSpan = 1.72 * Math.PI;
    const thetaStart = -0.86 * Math.PI + (c % 2 === 0 ? 0 : 0.14);
    for (let s = 0; s < SAMPLES; s++) {
      const u = s / (SAMPLES - 1);
      const phi = phi0 + u * turns * Math.PI;
      const theta = thetaStart + u * thetaSpan;
      const rr = R0 + r * Math.cos(theta);
      const x3 = rr * Math.cos(phi);
      const y3 = r * Math.sin(theta);
      const z3 = rr * Math.sin(phi);
      const py = y3 * cosT - z3 * sinT;
      const pz = y3 * sinT + z3 * cosT;
      const persp = 1 / (1 + pz / (unit * 4.4));
      setPt(buf, c, s, cx + x3 * persp, cy - py * persp);
    }
  }

  // Curves 12..13: subtle outer and inner toroidal envelope reference rings.
  for (let k = 0; k < 2; k++) {
    const c = 12 + k;
    const radius = k === 0 ? R0 + r * 1.04 : R0 - r * 0.96;
    const zOff = k === 0 ? 0 : -r * 0.08;
    for (let s = 0; s < SAMPLES; s++) {
      const phi = (s / (SAMPLES - 1)) * TWO_PI;
      const x3 = radius * Math.cos(phi);
      const z3 = radius * Math.sin(phi);
      const py = zOff * cosT - z3 * sinT;
      const pz = zOff * sinT + z3 * cosT;
      const persp = 1 / (1 + pz / (unit * 4.4));
      setPt(buf, c, s, cx + x3 * persp, cy - py * persp);
    }
  }
}

// 2. Spherical Torus: tight low-aspect-ratio elongated D-shaped nested flux surfaces
//    with lower X-point separatrix, diverging divertor legs, and slender central column.
function fillSpherical(buf, phase, scrollShift) {
  const { cx, cy, unit } = frameGeom();
  const baseR = cx - unit * 0.06;
  const baseY = cy - unit * 0.04;
  const breathe = 1 + Math.sin(phase * 1.1) * 0.015;

  // Curves 0..9: nested closed D-shaped Miller equilibrium surfaces.
  for (let c = 0; c < 10; c++) {
    const rho = 0.14 + (c / 9) * 0.80;
    const a = unit * 0.50 * rho * breathe;
    const kappa = 1.72 + rho * 0.28;
    const delta = 0.34 + rho * 0.20;
    const shift = (1 - rho * rho) * unit * 0.13 + scrollShift * 4 * (1 - rho);
    const asinD = Math.asin(Math.min(0.9, delta));
    for (let s = 0; s < SAMPLES; s++) {
      const t = (s / (SAMPLES - 1)) * TWO_PI;
      const x = baseR + shift + a * Math.cos(t + asinD * Math.sin(t));
      const y = baseY - a * kappa * Math.sin(t);
      setPt(buf, c, s, x, y);
    }
  }

  // Curves 10..11: lower X-point separatrix with diverging divertor legs.
  const xPtX = baseR - unit * 0.21;
  const xPtY = baseY + unit * 0.90;
  for (let k = 0; k < 2; k++) {
    const c = 10 + k;
    const side = k === 0 ? -1 : 1;
    for (let s = 0; s < SAMPLES; s++) {
      const u = s / (SAMPLES - 1);
      if (u < 0.72) {
        const v = u / 0.72;
        const angle = side < 0
          ? -Math.PI * 0.5 - v * Math.PI * 1.02
          : -Math.PI * 0.5 + v * Math.PI * 1.02;
        const a = unit * 0.56 * breathe;
        const kSep = 1.88;
        const pinch = Math.pow(Math.max(0, -Math.sin(angle)), 3.2);
        const rx = baseR + a * Math.cos(angle + 0.52 * Math.sin(angle)) * (1 - 0.52 * pinch);
        const ry = baseY - a * kSep * Math.sin(angle) + pinch * unit * 0.08;
        setPt(buf, c, s, rx, ry);
      } else {
        const leg = (u - 0.72) / 0.28;
        const lx = xPtX + side * (leg * unit * 0.28 + Math.sin(leg * 1.4) * unit * 0.06);
        const ly = xPtY + leg * unit * 0.34;
        setPt(buf, c, s, lx, ly);
      }
    }
  }

  // Curves 12..13: slender inboard central column boundary lines.
  for (let k = 0; k < 2; k++) {
    const c = 12 + k;
    const colX = baseR - unit * (k === 0 ? 0.68 : 0.79);
    for (let s = 0; s < SAMPLES; s++) {
      const u = s / (SAMPLES - 1);
      setPt(buf, c, s, colX, cy - unit * 1.15 + u * unit * 2.30);
    }
  }
}

// 3. Modular Stellarator: 3D twisted bean-to-triangular nested flux contours with
//    rotating helical m=2 / m=3 harmonics and enclosing modular coil loops.
function fillStellarator(buf, phase, scrollShift) {
  const { cx, cy, unit } = frameGeom();
  const phiRot = phase * 0.55 + scrollShift * 0.45;

  // Curves 0..10: nested non-axisymmetric twisted flux surfaces.
  for (let c = 0; c < 11; c++) {
    const rho = 0.16 + (c / 10) * 0.80;
    const baseR = unit * 0.76 * rho;
    const shellTwist = phiRot + rho * 0.85;
    for (let s = 0; s < SAMPLES; s++) {
      const t = (s / (SAMPLES - 1)) * TWO_PI;
      const bean = 0.28 * Math.cos(2 * t + shellTwist) + 0.13 * Math.sin(3 * t - shellTwist * 1.15);
      const dent = 0.09 * Math.cos(t + shellTwist * 0.5);
      const rad = baseR * (1 + bean - dent);
      const xLocal = rad * Math.cos(t) * 1.05;
      const yLocal = rad * Math.sin(t) * 0.90;
      const rot = 0.36 + 0.24 * Math.sin(phiRot * 0.5);
      const xr = xLocal * Math.cos(rot) - yLocal * Math.sin(rot);
      const yr = xLocal * Math.sin(rot) + yLocal * Math.cos(rot);
      setPt(buf, c, s, cx + xr, cy + yr);
    }
  }

  // Curves 11..13: faint enclosing non-planar modular coil sweeps.
  for (let k = 0; k < 3; k++) {
    const c = 11 + k;
    const coilPhase = phiRot * 0.8 + (k * TWO_PI) / 3;
    const rx = unit * (0.94 + k * 0.08);
    const ry = unit * (0.80 + k * 0.07);
    for (let s = 0; s < SAMPLES; s++) {
      const t = (s / (SAMPLES - 1)) * TWO_PI;
      const wobble = 1 + 0.10 * Math.cos(3 * t + coilPhase) + 0.08 * Math.sin(2 * t - coilPhase);
      const x = cx + rx * wobble * Math.cos(t);
      const y = cy + ry * wobble * Math.sin(t);
      setPt(buf, c, s, x, y);
    }
  }
}

// 4. Linear Plasma Device: parallel axial streamlines pinching smoothly through
//    three magnetic mirror coil throats + crisp vertical mirror-coil plane brackets.
function fillLinear(buf, phase, scrollShift) {
  const { cx, cy, unit } = frameGeom();
  const halfSpan = Math.max(width * 0.44, unit * 1.28);
  const throats = [-0.62, 0.0, 0.62];
  const drift = Math.sin(phase * 0.8 + scrollShift * 0.3) * 0.025;

  // Curves 0..10: axial mirror-bottle streamlines.
  for (let c = 0; c < 11; c++) {
    const lane = (c - 5) / 5; // -1..1
    const baseY = lane * unit * 0.66;
    for (let s = 0; s < SAMPLES; s++) {
      const u = s / (SAMPLES - 1);
      const z = (u * 2 - 1) * 1.05; // -1.05..1.05
      let pinch = 0;
      for (const zc of throats) {
        const dz = (z - (zc + drift)) / 0.19;
        pinch += Math.exp(-dz * dz);
      }
      const scale = 1 - 0.37 * Math.min(1.05, pinch);
      const x = cx - unit * 0.16 + z * halfSpan;
      const y = cy + baseY * scale;
      setPt(buf, c, s, x, y);
    }
  }

  // Curves 11..13: crisp vertical magnetic mirror coil-plane brackets at the 3 throats.
  for (let k = 0; k < 3; k++) {
    const c = 11 + k;
    const zc = throats[k] + drift;
    const coilX = cx - unit * 0.16 + zc * halfSpan;
    const spanY = unit * 0.88;
    for (let s = 0; s < SAMPLES; s++) {
      const u = s / (SAMPLES - 1);
      const tick = (u < 0.05 || u > 0.95) ? unit * 0.05 : 0;
      const y = cy - spanY + u * spanY * 2;
      setPt(buf, c, s, coilX + tick, y);
    }
  }
}

// 5. Toroidal pinch: a tilted ring whose field lines wind the short way round.
function fillPinch(buf, phase, scrollShift) {
  const { cx, cy, unit } = frameGeom();
  const R0 = unit * 1.02;
  const tilt = 0.5;
  for (let c = 0; c < CURVES; c++) {
    const r = unit * (0.2 + 0.24 * ((c % 3) / 2));
    const phi0 = (c / CURVES) * TWO_PI + scrollShift * 0.2;
    for (let s = 0; s < SAMPLES; s++) {
      const u = s / (SAMPLES - 1);
      const theta = u * TWO_PI * 2 + phase;
      const phi = phi0 + u * 0.9;
      const rr = R0 + r * Math.cos(theta);
      const z3 = rr * Math.sin(phi);
      const y3 = r * Math.sin(theta);
      setPt(buf, c, s, cx + rr * Math.cos(phi), cy - y3 * Math.cos(tilt) + z3 * Math.sin(tilt));
    }
  }
}

// 6. Compact torus: closed loops above and below the axis inside open guide lines.
function fillCompact(buf, phase, scrollShift) {
  const { cx, cy, unit } = frameGeom();
  const breathe = 1 + Math.sin(phase + scrollShift) * 0.02;
  for (let c = 0; c < 10; c++) {
    const side = c < 5 ? -1 : 1;
    const k = ((c % 5) + 1) / 5;
    for (let s = 0; s < SAMPLES; s++) {
      const a = (s / (SAMPLES - 1)) * TWO_PI;
      const x = cx + unit * 1.15 * k * breathe * Math.cos(a);
      setPt(buf, c, s, x, cy + side * unit * 0.3 + unit * 0.27 * k * Math.sin(a));
    }
  }
  for (let c = 10; c < CURVES; c++) {
    const side = c % 2 ? 1 : -1;
    const lane = c < 12 ? 0.62 : 0.76;
    for (let s = 0; s < SAMPLES; s++) {
      const u = (s / (SAMPLES - 1)) * 2 - 1;
      const neck = 0.34 * Math.pow(Math.abs(u), 3);
      setPt(buf, c, s, cx + u * unit * 1.75, cy + side * unit * (lane - neck));
    }
  }
}

// 7. Laser beams: straight lines meeting at the target from above and below.
function fillBeams(buf, phase, scrollShift) {
  const { cx, cy, unit } = frameGeom();
  for (let c = 0; c < CURVES; c++) {
    const top = c < CURVES / 2 ? -1 : 1;
    const lane = (c % 7) / 6 - 0.5;
    const a = lane * 1.75 + Math.sin(phase * 0.4 + scrollShift) * 0.015;
    for (let s = 0; s < SAMPLES; s++) {
      const q = 0.05 + (1 - s / (SAMPLES - 1)) * 1.65;
      setPt(buf, c, s, cx + Math.sin(a) * q * unit, cy + top * Math.cos(a) * q * unit);
    }
  }
}

// 8. Z pinch: rings of field around a current that runs along the axis.
function fillZPinch(buf, phase, scrollShift) {
  const { cx, cy, unit } = frameGeom();
  for (let c = 0; c < 12; c++) {
    const z = ((c + 0.5) / 12) * 2 - 1;
    const r = unit * (0.34 + 0.3 * z * z);
    for (let s = 0; s < SAMPLES; s++) {
      const a = (s / (SAMPLES - 1)) * TWO_PI + phase * 0.6;
      setPt(buf, c, s, cx + z * unit * 1.4 + r * 0.28 * Math.cos(a), cy + r * Math.sin(a) + scrollShift);
    }
  }
  for (let c = 12; c < CURVES; c++) {
    const side = c === 12 ? -1 : 1;
    for (let s = 0; s < SAMPLES; s++) {
      const u = (s / (SAMPLES - 1)) * 2 - 1;
      setPt(buf, c, s, cx + u * unit * 1.6, cy + side * unit * (0.05 + 0.05 * u * u));
    }
  }
}

function fillTopology(id, buf, phase, scrollShift) {
  if (id === 'spherical') fillSpherical(buf, phase, scrollShift);
  else if (id === 'stellarator') fillStellarator(buf, phase, scrollShift);
  else if (id === 'linear') fillLinear(buf, phase, scrollShift);
  else if (id === 'pinch') fillPinch(buf, phase, scrollShift);
  else if (id === 'compact') fillCompact(buf, phase, scrollShift);
  else if (id === 'beams') fillBeams(buf, phase, scrollShift);
  else if (id === 'zpinch') fillZPinch(buf, phase, scrollShift);
  else fillSMT(buf, phase, scrollShift);
}

function applyProbeAndCopy(baseBuf, outBuf, timeSec) {
  const vx = pointer.vx;
  const vy = pointer.vy;
  const speed = Math.min(3.5, Math.hypot(vx, vy) * 0.06);
  const strength = MAX_DEFLECT * pointer.pinch * (0.65 + speed * 0.35);
  const r2 = PROBE_RADIUS * PROBE_RADIUS;
  const hasPointer = pointer.active && pointer.x > -1000;

  for (let i = 0; i < FLOAT_COUNT; i += 2) {
    let x = baseBuf[i];
    let y = baseBuf[i + 1];
    if (hasPointer) {
      const dx = x - pointer.x;
      const dy = y - pointer.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < r2 * 2.8 && d2 > 0.001) {
        const w = Math.exp(-d2 / (r2 * 0.72));
        const invD = 1 / Math.sqrt(d2);
        const dir = pointer.holding ? -0.55 : 0.78;
        const bend = Math.sin(timeSec * 2.1 + (i * 0.006)) * 0.10;
        x += (dx * invD * dir + vx * 0.32) * strength * w * (1 + bend);
        y += (dy * invD * dir + vy * 0.32) * strength * w * (1 + bend);
      }
    }
    outBuf[i] = x;
    outBuf[i + 1] = y;
  }
}

function drawScene(now) {
  if (!ctx) return;
  const timeSec = (now - startedAt) * 0.001;
  const phase = isReducedMotion() ? 0 : timeSec * 0.25;
  const scrollShift = typeof window !== 'undefined' ? (window.scrollY / Math.max(1, height)) * 0.38 : 0;

  // Update smooth spring-damped pointer probe.
  if (!isReducedMotion()) {
    const prevX = pointer.x;
    const prevY = pointer.y;
    if (pointer.active) {
      pointer.x += (pointer.tx - pointer.x) * 0.18;
      pointer.y += (pointer.ty - pointer.y) * 0.18;
      pointer.vx = pointer.x - prevX;
      pointer.vy = pointer.y - prevY;
    } else {
      pointer.vx *= 0.86;
      pointer.vy *= 0.86;
    }
    const targetPinch = pointer.holding ? 1.45 : 1;
    pointer.pinch += (targetPinch - pointer.pinch) * 0.16;
  }

  fillTopology(currentId, toMesh, phase, scrollShift);

  let blended = toMesh;
  if (morphing) {
    const p = (now - morphStart) / MORPH_MS;
    if (p >= 1) {
      morphing = false;
      blended = toMesh;
    } else {
      const k = easeOutCubic(p);
      for (let i = 0; i < FLOAT_COUNT; i++) {
        liveMesh[i] = fromMesh[i] + (toMesh[i] - fromMesh[i]) * k;
      }
      blended = liveMesh;
    }
  }

  // Reuse pre-allocated renderBuf to keep animation frame GC-free.
  applyProbeAndCopy(blended, renderBuf, timeSec);

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.lineWidth = 1.1;
  const ease = isReducedMotion() ? 1 : 0.09;
  rgb = rgb.map((v, i) => v + (rgbTo[i] - v) * ease);
  const ink = rgb.map(Math.round).join(', ');
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let c = 0; c < CURVES; c++) {
    ctx.strokeStyle = `rgba(${ink}, ${(ALPHA_BY_CURVE[c] ?? 0.08) * 2.6})`;
    ctx.beginPath();
    const base = c * SAMPLES * 2;
    ctx.moveTo(renderBuf[base], renderBuf[base + 1]);
    for (let s = 1; s < SAMPLES; s++) {
      const idx = base + s * 2;
      ctx.lineTo(renderBuf[idx], renderBuf[idx + 1]);
    }
    ctx.stroke();
  }

  // Crisp guiding-center dashes travelling gently along active streamlines.
  if (!isReducedMotion()) {
    const boost = 1 + Math.min(2.4, Math.hypot(pointer.vx, pointer.vy) * 0.08);
    for (const d of dashes) {
      d.s = (d.s + d.speed * 0.016 * boost) % 1;
      const fIdx = d.s * (SAMPLES - 2);
      const s0 = Math.floor(fIdx);
      const frac = fIdx - s0;
      const base = d.curve * SAMPLES * 2;
      const i0 = base + s0 * 2;
      const i1 = i0 + 2;
      const x0 = renderBuf[i0];
      const y0 = renderBuf[i0 + 1];
      const x1 = renderBuf[i1];
      const y1 = renderBuf[i1 + 1];
      const tx = x1 - x0;
      const ty = y1 - y0;
      const mag = Math.hypot(tx, ty) || 1;
      const px = x0 + tx * frac;
      const py = y0 + ty * frac;
      const hx = (tx / mag) * d.len * 0.5;
      const hy = (ty / mag) * d.len * 0.5;
      ctx.strokeStyle = `rgba(${ink}, ${d.alpha + 0.35})`;
      ctx.beginPath();
      ctx.moveTo(px - hx, py - hy);
      ctx.lineTo(px + hx, py + hy);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function tick(now) {
  if (document.hidden || !visible || isReducedMotion()) {
    rafId = null;
    return;
  }
  drawScene(now);
  rafId = requestAnimationFrame(tick);
}

function startLoop() {
  if (isReducedMotion()) {
    drawScene(performance.now());
    return;
  }
  if (rafId == null && visible && !document.hidden) {
    rafId = requestAnimationFrame(tick);
  }
}

function resizeCanvas() {
  if (!canvas) return;
  width = Math.max(1, mount.clientWidth);
  height = Math.max(1, mount.clientHeight);
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  fillTopology(currentId, toMesh, 0, 0);
  if (!morphing) fromMesh.set(toMesh);
  if (isReducedMotion()) drawScene(performance.now());
}

export function getFluxTopology() {
  return currentId;
}

export function setFluxTopology(id, accent) {
  if (accent) rgbTo = hexToRgb(accent);
  if (!id || !FIELDS.includes(id) || id === currentId) return;
  const now = performance.now();
  if (initialized && !isReducedMotion()) {
    // Snapshot current blended mesh so rapid switches never snap or jump.
    if (morphing) {
      const k = easeOutCubic((now - morphStart) / MORPH_MS);
      for (let i = 0; i < FLOAT_COUNT; i++) {
        fromMesh[i] = fromMesh[i] + (toMesh[i] - fromMesh[i]) * k;
      }
    } else {
      fromMesh.set(toMesh);
    }
    morphStart = now;
    morphing = true;
  }
  currentId = id;
  const phase = isReducedMotion() ? 0 : (now - startedAt) * 0.00025;
  const scrollShift = typeof window !== 'undefined' ? (window.scrollY / Math.max(1, height)) * 0.38 : 0;
  fillTopology(currentId, toMesh, phase, scrollShift);

  if (isReducedMotion()) {
    morphing = false;
    drawScene(now);
  } else {
    startLoop();
  }
}

export function initFluxSurface(target, initialTopology = 'smt', accent) {
  if (!target || target.querySelector('.flux-canvas')) return;
  mount = target;
  if (accent) rgb = rgbTo = hexToRgb(accent);
  currentId = FIELDS.includes(initialTopology) ? initialTopology : 'smt';
  startedAt = performance.now();

  canvas = document.createElement('canvas');
  canvas.className = 'flux-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'absolute',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    display: 'block',
  });
  mount.append(canvas);
  ctx = canvas.getContext('2d');
  initialized = true;

  resizeCanvas();

  new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resizeCanvas, 90);
  }).observe(mount);

  // Stop drawing once the hero has scrolled away.
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) startLoop();
  }).observe(mount);

  const local = (e) => {
    const box = mount.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };

  window.addEventListener('pointermove', (e) => {
    if (!visible) return;
    const [x, y] = local(e);
    if (!pointer.active) {
      pointer.x = x;
      pointer.y = y;
    }
    pointer.tx = x;
    pointer.ty = y;
    pointer.active = true;
  }, { passive: true });

  window.addEventListener('pointerleave', () => {
    pointer.active = false;
    pointer.holding = false;
  }, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    if (e.target && e.target.closest?.('button, a, input, [data-ui], .dissect-visual')) return;
    if (!visible) return;
    const [x, y] = local(e);
    pointer.holding = true;
    pointer.tx = x;
    pointer.ty = y;
    if (!pointer.active) {
      pointer.x = x;
      pointer.y = y;
      pointer.active = true;
    }
  }, { passive: true });

  window.addEventListener('pointerup', () => { pointer.holding = false; }, { passive: true });
  window.addEventListener('pointercancel', () => { pointer.holding = false; }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) startLoop();
  });

  if (isReducedMotion()) drawScene(performance.now());
  else startLoop();
}
