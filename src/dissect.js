// Scroll-choreographed 4-stage hardware dissection scene registered on window.Scenes,
// paired with a drag-to-rotate 360-degree turntable controller driven by 6x4 RGBA sprite sheets.
(() => {
  window.Scenes = window.Scenes || {};

  const SHEET_COLS = 6;
  const SHEET_ROWS = 4;
  const SHEET_FRAMES = SHEET_COLS * SHEET_ROWS;
  const CELL = 600;
  const BEAT_STOPS = [0.0, 0.36, 0.62, 0.88];

  function buildTimeline(tl, frames, beats, visual, isPhone) {
    if (frames.length < 4 || beats.length < 4) return;

    window.gsap.set(frames[0], { autoAlpha: 1, scale: 1, y: 0 });
    window.gsap.set([frames[1], frames[2], frames[3]], { autoAlpha: 0, scale: 0.96, y: 12 });
    window.gsap.set(beats[0], { opacity: 1 });
    window.gsap.set([beats[1], beats[2], beats[3]], { opacity: 0.42 });

    tl.set(frames[0], { autoAlpha: 1, scale: 1, y: 0 }, 0)
      .set([frames[1], frames[2], frames[3]], { autoAlpha: 0, scale: 0.96, y: 12 }, 0)
      .set(beats[0], { opacity: 1 }, 0)
      .set([beats[1], beats[2], beats[3]], { opacity: 0.42 }, 0);

    if (visual && !isPhone) {
      tl.fromTo(visual, { y: 14 }, { y: -14, duration: 1 }, 0);
    } else {
      tl.to({}, { duration: 1 }, 0);
    }

    // Beat 0 -> 1: Assembled -> Exploded
    tl.to(frames[0], { autoAlpha: 0, scale: 0.96, y: -10, duration: 0.08 }, 0.22)
      .to(frames[1], { autoAlpha: 1, scale: 1, y: 0, duration: 0.08 }, 0.22)
      .to(beats[0], { opacity: 0.42, duration: 0.08 }, 0.22)
      .to(beats[1], { opacity: 1, duration: 0.08 }, 0.22);

    // Beat 1 -> 2: Exploded -> Cutaway (unobstructed full stage)
    tl.to(frames[1], { autoAlpha: 0, scale: 0.96, y: -10, duration: 0.08 }, 0.48)
      .to(frames[2], { autoAlpha: 1, scale: 1, y: 0, duration: 0.08 }, 0.48)
      .to(beats[1], { opacity: 0.42, duration: 0.08 }, 0.48)
      .to(beats[2], { opacity: 1, duration: 0.08 }, 0.48);

    // Beat 2 -> 3: Cutaway -> Viewport close-up (dedicated full stage)
    tl.to(frames[2], { autoAlpha: 0, scale: 0.96, y: -10, duration: 0.08 }, 0.73)
      .to(frames[3], { autoAlpha: 1, scale: 1, y: 0, duration: 0.08 }, 0.73)
      .to(beats[2], { opacity: 0.42, duration: 0.08 }, 0.73)
      .to(beats[3], { opacity: 1, duration: 0.08 }, 0.73);
  }

  function setupTurntable(root) {
    if (root.__turntableReady) return;
    root.__turntableReady = true;

    const visual = root.querySelector('.dissect-visual');
    const frames = [...root.querySelectorAll('.stage-frame[data-turn-key]')];
    const beats = [...root.querySelectorAll('.beat[data-beat-panel]')];
    if (!visual || !frames.length) return;

    const sheets = new Map();
    const loading = new Map();
    let trioIdx = 0;
    let vpIdx = 0;
    let startedPreload = false;

    function modFrame(n) {
      return ((n % SHEET_FRAMES) + SHEET_FRAMES) % SHEET_FRAMES;
    }

    function activeKey() {
      const idx = Number(root.dataset.beat ?? 0);
      return frames[Math.min(Math.max(idx, 0), frames.length - 1)]?.dataset.turnKey || 'assembled';
    }

    function loadSheet(key) {
      if (sheets.has(key)) return Promise.resolve(sheets.get(key));
      if (loading.has(key)) return loading.get(key);
      const p = new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          sheets.set(key, img);
          loading.delete(key);
          renderAll();
          resolve(img);
        };
        img.onerror = () => {
          loading.delete(key);
          resolve(null);
        };
        img.src = `/heroes/spm1-turntable-${key}.webp`;
      });
      loading.set(key, p);
      return p;
    }

    function preloadAll() {
      if (startedPreload) return;
      startedPreload = true;
      for (const f of frames) loadSheet(f.dataset.turnKey);
    }

    function drawFrame(frameEl) {
      const key = frameEl.dataset.turnKey;
      const idx = key === 'viewport' ? vpIdx : trioIdx;
      const canvas = frameEl.querySelector('.turn-canvas');
      if (!canvas) return;

      const sheet = sheets.get(key);
      if (idx === 0 || !sheet) {
        frameEl.classList.remove('has-turn');
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const sx = (idx % SHEET_COLS) * CELL;
      const sy = Math.floor(idx / SHEET_COLS) * CELL;
      ctx.clearRect(0, 0, CELL, CELL);
      ctx.drawImage(sheet, sx, sy, CELL, CELL, 0, 0, CELL, CELL);
      frameEl.classList.add('has-turn');
    }

    function renderAll() {
      for (const f of frames) drawFrame(f);
    }

    function setAngle(key, nextIdx) {
      const wrapped = modFrame(nextIdx);
      if (key === 'viewport') vpIdx = wrapped;
      else trioIdx = wrapped;
      renderAll();
    }

    // Preload lazily when #dissect approaches the viewport.
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            preloadAll();
            io.disconnect();
          }
        },
        { rootMargin: '600px 0px' },
      );
      io.observe(root);
    } else {
      preloadAll();
    }

    let dragging = false;
    let pointerId = null;
    let startX = 0;
    let startIdx = 0;
    let dragKey = 'assembled';

    visual.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      preloadAll();
      dragging = true;
      pointerId = e.pointerId;
      startX = e.clientX;
      dragKey = activeKey();
      startIdx = dragKey === 'viewport' ? vpIdx : trioIdx;
      visual.classList.add('is-dragging');
      visual.setPointerCapture?.(e.pointerId);
    });

    visual.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      const step = Math.round(dx / 16);
      setAngle(dragKey, startIdx + step);
    });

    function endDrag(e) {
      if (!dragging || (e && e.pointerId !== pointerId)) return;
      dragging = false;
      visual.classList.remove('is-dragging');
      if (pointerId != null) {
        try { visual.releasePointerCapture?.(pointerId); } catch {}
      }
      pointerId = null;
    }

    visual.addEventListener('pointerup', endDrag);
    visual.addEventListener('pointercancel', endDrag);

    visual.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      preloadAll();
      const key = activeKey();
      const cur = key === 'viewport' ? vpIdx : trioIdx;
      setAngle(key, cur + (e.key === 'ArrowRight' ? 1 : -1));
    });

    // Clicking any beat smoothly scrolls to that stage inside #dissect.
    beats.forEach((beatEl, i) => {
      beatEl.addEventListener('click', () => {
        if (!root.classList.contains('is-live')) return;
        const rect = root.getBoundingClientRect();
        const top = rect.top + window.scrollY;
        const span = Math.max(0, root.offsetHeight - window.innerHeight);
        const targetY = Math.round(top + span * (BEAT_STOPS[i] ?? 0));
        if (window.Stage?.lenis) window.Stage.lenis.scrollTo(targetY, { duration: 0.7 });
        else window.scrollTo({ top: targetY, behavior: 'smooth' });
      });
    });
  }

  window.Scenes.dissect = (root, opts = {}) => {
    setupTurntable(root);
    return window.Stage.scene(root, {
      hold: opts.hold ?? 3.0,
      scrub: 0.2,
      beats: 4,
      phone: {
        hold: 2.2,
        build(tl, { q }) {
          buildTimeline(tl, q('.stage-frame'), q('.beat'), q('.dissect-visual')[0], true);
        },
      },
      build(tl, { q }) {
        buildTimeline(tl, q('.stage-frame'), q('.beat'), q('.dissect-visual')[0], false);
      },
    });
  };
})();
