// Scroll-choreographed 4-stage hardware dissection scene registered on window.Scenes,
// paired with a smooth 72-angle (5-degree) drag-to-rotate turntable strictly on Step 01.
(() => {
  window.Scenes = window.Scenes || {};

  const SHEET_COLS = 6;
  const PER_SHEET = 36;
  const TOTAL_FRAMES = 72;
  const CELL = 600;
  const BEAT_STOPS = [0.0, 0.36, 0.62, 0.88];

  function buildTimeline(tl, frames, beats, visual, orbitCue, isPhone) {
    if (frames.length < 4 || beats.length < 4) return;

    window.gsap.set(frames[0], { autoAlpha: 1, scale: 1, y: 0 });
    window.gsap.set([frames[1], frames[2], frames[3]], { autoAlpha: 0, scale: 0.96, y: 12 });
    window.gsap.set(beats[0], { opacity: 1 });
    window.gsap.set([beats[1], beats[2], beats[3]], { opacity: 0.42 });
    if (orbitCue) window.gsap.set(orbitCue, { autoAlpha: 1 });

    tl.set(frames[0], { autoAlpha: 1, scale: 1, y: 0 }, 0)
      .set([frames[1], frames[2], frames[3]], { autoAlpha: 0, scale: 0.96, y: 12 }, 0)
      .set(beats[0], { opacity: 1 }, 0)
      .set([beats[1], beats[2], beats[3]], { opacity: 0.42 }, 0);
    if (orbitCue) tl.set(orbitCue, { autoAlpha: 1 }, 0);

    if (visual && !isPhone) {
      tl.fromTo(visual, { y: 14 }, { y: -14, duration: 1 }, 0);
    } else {
      tl.to({}, { duration: 1 }, 0);
    }

    // Beat 0 -> 1: Assembled -> Exploded (hide orbit arrow as Step 01 exits)
    tl.to(frames[0], { autoAlpha: 0, scale: 0.96, y: -10, duration: 0.08 }, 0.22)
      .to(frames[1], { autoAlpha: 1, scale: 1, y: 0, duration: 0.08 }, 0.22)
      .to(beats[0], { opacity: 0.42, duration: 0.08 }, 0.22)
      .to(beats[1], { opacity: 1, duration: 0.08 }, 0.22);
    if (orbitCue) tl.to(orbitCue, { autoAlpha: 0, duration: 0.08 }, 0.22);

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
    const frameEl = root.querySelector('.stage-frame.is-a[data-turn-key="assembled"]');
    const canvas = frameEl?.querySelector('.turn-canvas');
    const ctx = canvas?.getContext('2d');
    const beats = [...root.querySelectorAll('.beat[data-beat-panel]')];
    if (!visual || !frameEl || !ctx) return;

    const sheets = [null, null];
    let startedPreload = false;
    let targetFrame = 0;
    let displayFrame = 0;
    let lastDrawnIdx = 0;
    let velocity = 0;
    let rafId = null;

    let dragging = false;
    let pointerId = null;
    let startX = 0;
    let startFrame = 0;
    let lastX = 0;
    let lastT = 0;

    const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isStepOne = () => !root.dataset.beat || root.dataset.beat === '0';
    const wrapIdx = (n) => ((n % TOTAL_FRAMES) + TOTAL_FRAMES) % TOTAL_FRAMES;

    root.__turnIdx = () => lastDrawnIdx;

    function syncStepState() {
      const active = isStepOne() && !root.classList.contains('is-rest');
      visual.classList.toggle('can-rotate', active);
      if (!active && dragging) endDrag();
    }

    const beatObs = new MutationObserver(syncStepState);
    beatObs.observe(root, { attributes: true, attributeFilter: ['data-beat', 'class'] });
    syncStepState();

    function drawCurrent() {
      const idx = wrapIdx(Math.round(displayFrame));
      lastDrawnIdx = idx;
      const sheet = sheets[idx < PER_SHEET ? 0 : 1];
      if (idx === 0 || !sheet) {
        frameEl.classList.remove('has-turn');
        return;
      }
      const local = idx % PER_SHEET;
      const sx = (local % SHEET_COLS) * CELL;
      const sy = Math.floor(local / SHEET_COLS) * CELL;
      ctx.clearRect(0, 0, CELL, CELL);
      ctx.drawImage(sheet, sx, sy, CELL, CELL, 0, 0, CELL, CELL);
      frameEl.classList.add('has-turn');
    }

    function stepLoop() {
      if (reduced()) {
        displayFrame = targetFrame;
        velocity = 0;
        drawCurrent();
        rafId = null;
        return;
      }

      if (!dragging && Math.abs(velocity) > 0.03) {
        targetFrame += velocity;
        velocity *= 0.88;
      } else if (!dragging) {
        velocity = 0;
      }

      const diff = targetFrame - displayFrame;
      displayFrame += diff * 0.24;
      drawCurrent();

      if (Math.abs(diff) > 0.02 || (!dragging && Math.abs(velocity) > 0.03)) {
        rafId = requestAnimationFrame(stepLoop);
      } else {
        displayFrame = targetFrame;
        drawCurrent();
        rafId = null;
      }
    }

    function wakeLoop() {
      if (rafId == null) rafId = requestAnimationFrame(stepLoop);
    }

    function preloadAll() {
      if (startedPreload) return;
      startedPreload = true;
      [0, 1].forEach((s) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          sheets[s] = img;
          drawCurrent();
        };
        img.src = `/heroes/spm1-turntable-${s}.webp`;
      });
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
        { rootMargin: '800px 0px' },
      );
      io.observe(root);
    } else {
      preloadAll();
    }

    function endDrag(e) {
      if (!dragging || (e && pointerId != null && e.pointerId !== pointerId)) return;
      dragging = false;
      visual.classList.remove('is-dragging');
      if (pointerId != null) {
        try { visual.releasePointerCapture?.(pointerId); } catch {}
      }
      pointerId = null;
      wakeLoop();
    }

    visual.addEventListener('pointerdown', (e) => {
      if (!isStepOne() || root.classList.contains('is-rest')) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      preloadAll();
      dragging = true;
      pointerId = e.pointerId;
      startX = e.clientX;
      lastX = e.clientX;
      lastT = performance.now();
      startFrame = targetFrame;
      velocity = 0;
      visual.classList.add('is-dragging');
      visual.setPointerCapture?.(e.pointerId);
    });

    visual.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const now = performance.now();
      const dx = e.clientX - startX;
      // Moving mouse LEFT (dx < 0) increases az so the front face turns LEFT with the pointer.
      const nextTarget = startFrame - dx / 5.5;
      const dt = Math.max(8, now - lastT);
      const instVel = -((e.clientX - lastX) / 5.5) * (16 / dt);
      velocity = Math.max(-1.6, Math.min(1.6, instVel));
      lastX = e.clientX;
      lastT = now;
      targetFrame = nextTarget;
      wakeLoop();
    });

    visual.addEventListener('pointerup', endDrag);
    visual.addEventListener('pointercancel', endDrag);

    visual.addEventListener('keydown', (e) => {
      if (!isStepOne() || root.classList.contains('is-rest')) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      preloadAll();
      velocity = 0;
      // ArrowLeft turns the front LEFT (+2 frames = +10 deg); ArrowRight turns RIGHT (-2 frames = -10 deg).
      targetFrame += e.key === 'ArrowLeft' ? 2 : -2;
      wakeLoop();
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
          buildTimeline(tl, q('.stage-frame'), q('.beat'), q('.dissect-visual')[0], q('.orbit-cue')[0], true);
        },
      },
      build(tl, { q }) {
        buildTimeline(tl, q('.stage-frame'), q('.beat'), q('.dissect-visual')[0], q('.orbit-cue')[0], false);
      },
    });
  };
})();
