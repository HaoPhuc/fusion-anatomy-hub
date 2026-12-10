// The fusion swirl: a slowly turning plasma ring drawn on a 2D canvas and
// blurred by CSS into a soft nebula, like plasma circling a tokamak core.
// Decorative only. One static frame under reduced motion; pauses off-screen.

export function mountPlasma(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, raf = 0, visible = true;
  let t = 0.7;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth || 1;
    h = canvas.clientHeight || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
    const cx = w * 0.5, cy = h * 0.52, R = Math.min(w, h) * 0.46;
    ctx.clearRect(0, 0, w, h);

    // ambient violet field behind the ring
    let g = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.7);
    g.addColorStop(0, 'hsla(268 72% 42% / 0.5)');
    g.addColorStop(0.55, 'hsla(292 66% 34% / 0.26)');
    g.addColorStop(1, 'hsla(292 60% 20% / 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = 'lighter';

    // spiral arms: fast and cyan-hot near the core, violet to magenta outside
    const arms = 4, steps = 40;
    for (let arm = 0; arm < arms; arm++) {
      const a0 = (arm / arms) * Math.PI * 2;
      for (let i = 0; i < steps; i++) {
        const u = i / (steps - 1);
        const ang = a0 + u * 2.6 + t * (0.32 + 0.35 * (1 - u));
        const r = R * (0.16 + 0.84 * u);
        const x = cx + Math.cos(ang) * r;
        const y = cy + Math.sin(ang) * r * 0.86;
        const flick = 0.82 + 0.18 * Math.sin(t * 2.4 + i * 1.7 + arm);
        const hot = u < 0.22;
        const hue = hot ? 182 : 266 + 44 * Math.sin(u * 2.8 + t * 0.6);
        const light = hot ? 78 : 62 - 14 * u;
        blob(x, y, R * (0.05 + 0.16 * u), hue, hot ? 90 : 78, light, (1 - u * 0.75) * 0.34 * flick);
      }
    }

    // the bright ring where the plasma meets the core
    g = ctx.createRadialGradient(cx, cy, R * 0.3, cx, cy, R * 0.52);
    g.addColorStop(0, 'hsla(0 0% 100% / 0)');
    g.addColorStop(0.55, 'hsla(186 90% 82% / 0.5)');
    g.addColorStop(0.75, 'hsla(266 85% 70% / 0.35)');
    g.addColorStop(1, 'hsla(266 85% 60% / 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.52, 0, Math.PI * 2); ctx.fill();

    ctx.globalCompositeOperation = 'source-over';

    // the dark core
    g = ctx.createRadialGradient(cx, cy, R * 0.3, cx, cy, R * 0.44);
    g.addColorStop(0, 'hsla(262 45% 6% / 0.98)');
    g.addColorStop(0.8, 'hsla(262 45% 6% / 0.9)');
    g.addColorStop(1, 'hsla(262 45% 6% / 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.44, 0, Math.PI * 2); ctx.fill();
  }

  function frame() {
    t += 0.0088;
    render();
    if (visible && !reduced) raf = requestAnimationFrame(frame);
    else raf = 0;
  }

  resize();
  render();

  if (!reduced) {
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    }).observe(canvas);
    new ResizeObserver(() => { resize(); render(); }).observe(canvas);
    raf = requestAnimationFrame(frame);
  }
}
