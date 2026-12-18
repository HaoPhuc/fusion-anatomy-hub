// Scroll-choreographed 3-stage hardware dissection scene registered on window.Scenes.
// Uses the tasteskill Stage engine so scroll stays native, prefers-reduced-motion
// sees the finished composition cleanly, and phones scrub cleanly through all 3 states.
(() => {
  window.Scenes = window.Scenes || {};

  function buildTimeline(tl, frames, beats, visual, isPhone) {
    if (frames.length < 4) return;

    window.gsap.set(frames[0], { autoAlpha: 1, scale: 1, y: 0, xPercent: 0, yPercent: 0 });
    window.gsap.set([frames[1], frames[2], frames[3]], { autoAlpha: 0, scale: 0.96, y: 12, xPercent: 0, yPercent: 0 });
    if (beats[0]) window.gsap.set(beats[0], { opacity: 1 });
    if (beats[1] && beats[2]) window.gsap.set([beats[1], beats[2]], { opacity: 0.42 });

    tl.set(frames[0], { autoAlpha: 1, scale: 1, y: 0 }, 0)
      .set([frames[1], frames[2], frames[3]], { autoAlpha: 0, scale: 0.96, y: 12 }, 0);
    if (beats[0]) tl.set(beats[0], { opacity: 1 }, 0);
    if (beats[1] && beats[2]) tl.set([beats[1], beats[2]], { opacity: 0.42 }, 0);

    if (visual && !isPhone) {
      tl.fromTo(visual, { y: 16 }, { y: -16, duration: 1 }, 0);
    } else {
      tl.to({}, { duration: 1 }, 0);
    }

    // Beat 0 -> 1: Explode subsystems
    tl.to(frames[0], { autoAlpha: 0, scale: 0.96, y: -10, duration: 0.12 }, 0.28)
      .to(frames[1], { autoAlpha: 1, scale: 1, y: 0, duration: 0.14 }, 0.30);
    if (beats[0] && beats[1]) {
      tl.to(beats[0], { opacity: 0.42, duration: 0.10 }, 0.28)
        .to(beats[1], { opacity: 1, duration: 0.12 }, 0.30);
    }

    // Beat 1 -> 2: Cutaway + Viewport close-up detail inset
    tl.to(frames[1], { autoAlpha: 0, scale: 0.96, y: -10, duration: 0.12 }, 0.62)
      .to(frames[2], { autoAlpha: 1, scale: 1, y: 0, duration: 0.14 }, 0.64)
      .to(frames[3], { autoAlpha: 0.96, scale: isPhone ? 0.45 : 0.42, xPercent: 30, yPercent: 25, duration: 0.16 }, 0.68);
    if (beats[1] && beats[2]) {
      tl.to(beats[1], { opacity: 0.42, duration: 0.10 }, 0.62)
        .to(beats[2], { opacity: 1, duration: 0.12 }, 0.64);
    }
  }

  window.Scenes.dissect = (root, opts = {}) => window.Stage.scene(root, {
    hold: opts.hold ?? 2.2,
    scrub: 0.2,
    beats: 3,
    phone: {
      hold: 1.6,
      build(tl, { q }) {
        buildTimeline(tl, q('.stage-frame'), q('.beat'), q('.dissect-visual')[0], true);
      },
    },
    build(tl, { q }) {
      buildTimeline(tl, q('.stage-frame'), q('.beat'), q('.dissect-visual')[0], false);
    },
  });
})();
