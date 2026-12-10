// The fusion swirl, now a fixed stage-wide backdrop that reacts to scroll:
// it drifts, scales and dims per chapter and spins faster while you scroll.
// Clearer than a nebula: defined arms, filaments, a hot ring and sparks.
// Static single frame under reduced motion (re-rendered per chapter).

const EASE = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const LERP = (a, b, f) => a + (b - a) * f;

export function mountPlasma(canvas, stages) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, dpr = 1, raf = 0;
  let t = 0.7, boost = 0, lastY = window.scrollY;
  let tops = [];

  // sparks: fixed orbits, re-seeded on resize
  let sparks = [];
  function seed() {
    let s = 7;
    const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
    sparks = Array.from({ length: 34 }, () => ({
      r: 0.55 + rand() * 0.75,     // orbit radius, in R units
      a: rand() * Math.PI * 2,     // start angle
      sp: 0.1 + rand() * 0.35,     // angular speed
      size: 0.012 + rand() * 0.022,
      hue: rand() < 0.4 ? 184 : 268 + rand() * 40,
    }));
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
    measure();
  }

  function measure() {
    tops = stages.map((s) => {
      const el = document.getElementById(s.id);
      return el ? el.offsetTop : 0;
    });
  }

  // Interpolated stage parameters for the current scroll position.
  function stageNow() {
    const y = window.scrollY;
    let i = 0;
    while (i < tops.length - 1 && y >= tops[i + 1]) i++;
    const a = stages[i];
    const b = stages[i + 1] ?? a;
    const span = Math.max(1, (tops[i + 1] ?? tops[i] + h) - tops[i]);
    const f = EASE((y - tops[i]) / span);
    return {
      x: LERP(a.x, b.x, f), y: LERP(a.y, b.y, f),
      scale: LERP(a.scale, b.scale, f), alpha: LERP(a.alpha, b.alpha, f),
    };
  }

  function blob(x, y, r, hue, sat, light, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `hsla(${hue} ${sat}% ${light}% / ${alpha})`);
    g.addColorStop(1, `hsla(${hue} ${sat}% ${light}% / 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function render() {
    const s = stageNow();
    const cx = s.x * w, cy = s.y * h;
    const R = Math.min(w, h) * 0.5 * s.scale;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = s.alpha;

    // ambient field: a bluer, brighter halo so the wisps sit on colour, not void
    let g = ctx.createRadialGradient(cx, cy, R * 0.12, cx, cy, R * 1.9);
    g.addColorStop(0, 'hsla(258 82% 52% / 0.5)');
    g.addColorStop(0.5, 'hsla(288 70% 40% / 0.24)');
    g.addColorStop(1, 'hsla(288 62% 22% / 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = 'lighter';

    // main arms: white-cyan where they leave the core, pink to violet outside
    const arms = 5, steps = 34;
    for (let arm = 0; arm < arms; arm++) {
      const a0 = (arm / arms) * Math.PI * 2;
      for (let i = 0; i < steps; i++) {
        const u = i / (steps - 1);
        const ang = a0 + u * 2.15 + t * (0.5 + 0.5 * (1 - u));
        const r = R * (0.2 + 0.8 * u);
        const x = cx + Math.cos(ang) * r;
        const y = cy + Math.sin(ang) * r * 0.84;
        const flick = 0.8 + 0.2 * Math.sin(t * 2.6 + i * 1.9 + arm * 2.1);
        const hue = u < 0.12 ? 188 : u < 0.3 ? 320 : 262 + 48 * Math.sin(u * 2.4 + t * 0.7);
        const light = u < 0.3 ? 78 - 8 * u : 60 - 12 * u;
        blob(x, y, R * (0.1 + 0.3 * u), hue, u < 0.3 ? 95 : 80, light, (1 - u * 0.72) * 0.22 * flick);
      }
    }

    // counter-rotating filaments: thin, bright, opposite direction
    const fans = 3, fsteps = 22;
    for (let arm = 0; arm < fans; arm++) {
      const a0 = (arm / fans) * Math.PI * 2 + t * 0.22;
      for (let i = 0; i < fsteps; i++) {
        const u = i / (fsteps - 1);
        const ang = a0 - u * 2.9 - t * 0.28;
        const r = R * (0.3 + 0.68 * u);
        const x = cx + Math.cos(ang) * r;
        const y = cy + Math.sin(ang) * r * 0.84;
        blob(x, y, R * 0.085, u < 0.3 ? 182 : 300, 90, 72, 0.09 * (1 - u));
      }
    }

    // sparks on their own orbits
    for (const sp of sparks) {
      const ang = sp.a + t * sp.sp;
      const x = cx + Math.cos(ang) * R * sp.r;
      const y = cy + Math.sin(ang) * R * sp.r * 0.84;
      blob(x, y, R * sp.size * 1.9, sp.hue, 90, 80, 0.28);
    }

    // the hot ring where the wisps meet the core (breathes)
    const ring = R * (0.42 + 0.028 * Math.sin(t * 1.4));
    g = ctx.createRadialGradient(cx, cy, ring * 0.55, cx, cy, ring * 1.12);
    g.addColorStop(0, 'hsla(0 0% 100% / 0)');
    g.addColorStop(0.45, 'hsla(186 95% 86% / 0.55)');
    g.addColorStop(0.75, 'hsla(315 90% 74% / 0.4)');
    g.addColorStop(1, 'hsla(315 90% 64% / 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, ring * 1.12, 0, Math.PI * 2); ctx.fill();

    ctx.globalCompositeOperation = 'source-over';

    // the core: white-hot centre glowing out through cyan, violet, magenta
    const core = R * (0.36 + 0.02 * Math.sin(t * 1.4));
    g = ctx.createRadialGradient(cx, cy, 0, cx, cy, core);
    g.addColorStop(0, 'hsla(190 100% 97% / 0.95)');
    g.addColorStop(0.16, 'hsla(188 96% 86% / 0.62)');
    g.addColorStop(0.42, 'hsla(282 92% 74% / 0.34)');
    g.addColorStop(1, 'hsla(300 90% 62% / 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, core, 0, Math.PI * 2); ctx.fill();

    ctx.globalAlpha = 1;
  }

  function frame() {
    const y = window.scrollY;
    const delta = Math.abs(y - lastY);
    lastY = y;
    boost = boost * 0.9 + Math.min(delta * 0.0011, 0.05); // spin up while scrolling
    t += 0.0062 + boost;
    render();
    raf = requestAnimationFrame(frame);
  }

  resize();
  render();

  if (!reduced) {
    raf = requestAnimationFrame(frame);
    window.addEventListener('resize', () => { resize(); });
    window.addEventListener('load', measure);
    setTimeout(measure, 800); // after device rows and fonts settle
  } else {
    // one static frame per chapter position
    window.addEventListener('scroll', () => render(), { passive: true });
    window.addEventListener('resize', () => { resize(); render(); });
  }
}
