// Hand gestures for the SPM1 anatomy page. Camera coordinates drive the
// mirrored cursor. Finger bends are measured separately in hand-local 3D.
(function (root) {
  'use strict';

  const PROFILES = {
    laptop: { label: 'Laptop webcam', bounds: { x0: 0.18, y0: 0.14, x1: 0.82, y1: 0.86 }, scale: 1 },
    monitor: { label: 'External monitor', bounds: { x0: 0.12, y0: 0.09, x1: 0.88, y1: 0.91 }, scale: 1.15 },
    big: { label: 'Big screen / projector', bounds: { x0: 0.06, y0: 0.05, x1: 0.94, y1: 0.95 }, scale: 1.5 },
  };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const length = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
  const bases = [5, 9, 13, 17]; // Index to little finger, each followed by PIP, DIP and tip.
  const defaults = [0.07, 0.44, 0.89]; // Open, apple grip, fist.
  const validPoses = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite)
    && p[0] >= 0 && p[0] < 0.25 && p[1] > 0.14 && p[1] < 0.68 && p[2] > 0.64 && p[2] <= 1
    && p[1] - p[0] >= 0.09 && p[2] - p[1] >= 0.19;

  // Invert inset corner markers (e.g. 0.06..0.94, 0.08..0.92) back to full
  // [0..1] viewport bounds so repeated calibration stays idempotent instead of
  // shrinking the active area by 12-16% on every run.
  function calibrateBounds(points, corners) {
    if (!Array.isArray(points) || points.length < 4) return null;
    const xs = points.map(p => p.x), ys = points.map(p => p.y);
    const rawX0 = Math.min(...xs), rawX1 = Math.max(...xs);
    const rawY0 = Math.min(...ys), rawY1 = Math.max(...ys);
    if (rawX1 - rawX0 < 0.15 || rawY1 - rawY0 < 0.15) return null;
    const cx0 = corners?.length ? Math.min(...corners.map(c => c.x)) : 0;
    const cx1 = corners?.length ? Math.max(...corners.map(c => c.x)) : 1;
    const cy0 = corners?.length ? Math.min(...corners.map(c => c.y)) : 0;
    const cy1 = corners?.length ? Math.max(...corners.map(c => c.y)) : 1;
    const dx = Math.max(0.2, cx1 - cx0);
    const dy = Math.max(0.2, cy1 - cy0);
    const spanX = (rawX1 - rawX0) / dx;
    const spanY = (rawY1 - rawY0) / dy;
    const x0 = clamp(rawX0 - cx0 * spanX, 0, 0.45);
    const x1 = clamp(rawX1 + (1 - cx1) * spanX, 0.55, 1);
    const y0 = clamp(rawY0 - cy0 * spanY, 0, 0.45);
    const y1 = clamp(rawY1 + (1 - cy1) * spanY, 0.55, 1);
    if (x1 - x0 < 0.18 || y1 - y0 < 0.18) return null;
    return { x0, y0, x1, y1 };
  }

  // Deflection at b. Straight bones give zero, a right angle gives pi/2.
  function bend(a, b, c) {
    const ab = length(a, b), bc = length(b, c);
    if (ab * bc < 1e-10) return NaN;
    const cos = (length(a, c) ** 2 - ab * ab - bc * bc) / (2 * ab * bc);
    return Math.acos(clamp(cos, -1, 1));
  }
  function fingerCurl(p, i, arc) {
    const flex = bend(p[0], p[i], p[i+1]) + arc;
    const reach = length(p[0], p[i+3]) / length(p[0], p[i]);
    // A fist also draws fingertips towards the wrist. A curved finger
    // reaching forward around an apple should score well below a fist.
    return 0.65 * clamp(flex / (260 * Math.PI / 180), 0, 1) + 0.35 * clamp((1.9 - reach) / 1.3, 0, 1);
  }

  // Measure extension relative to each finger's length and the hand's own
  // plane. A spread palm can have noisy joint angles, but its fingertips
  // still reach out along this plane. A cupped grip reaches away from it.
  function fingerShape(p) {
    const vector = (a, b) => [b.x-a.x, b.y-a.y, (b.z ?? 0)-(a.z ?? 0)];
    const [x,y,z] = vector(p[0], p[5]), [u,v,w] = vector(p[0], p[17]);
    const nx = y*w-z*v, ny = z*u-x*w, nz = x*v-y*u;
    const norm = Math.hypot(nx, ny, nz);
    let flat = 0, tucked = 0, compact = 0, indexExtended = false;
    for (const i of bases) {
      const tip = p[i+3], base = p[i];
      const chain = length(base,p[i+1]) + length(p[i+1],p[i+2]) + length(p[i+2],tip);
      const baseDist = length(p[0],base);
      if (chain < 1e-6 || baseDist < 1e-6) continue;
      const reach = length(p[0],tip) / baseDist;
      const straightness = length(base,tip) / chain;
      const [dx,dy,dz] = vector(base,tip);
      // Guard collinear/edge-on palm normals so depth never becomes NaN.
      const depth = norm > 1e-6 ? Math.abs(dx*nx + dy*ny + dz*nz) / (norm * chain) : 0;
      if (i === 5) indexExtended = reach > 1.28 && straightness > 0.91;
      if (reach > 1.36 && straightness > 0.945 && depth < 0.47) flat++;
      if (reach < 1.12 && straightness < 0.81) tucked++;
      if (reach < 1.24 && straightness < 0.84) compact++;
    }
    return { flat, tucked, compact, indexExtended };
  }

  function handSide(meta) {
    if (!meta) return null;
    if (typeof meta === 'string') return meta;
    if (Array.isArray(meta)) return meta[0]?.categoryName || meta[0]?.displayName || null;
    return meta.categoryName || meta.displayName || null;
  }

  function readHand(image, world, aspect = 1, poses = defaults, side = null) {
    if (!image || image.length !== 21 || image.some(p => !p || !Number.isFinite(p.x) || !Number.isFinite(p.y))) return null;
    // MediaPipe's fallback image z uses the same units as x.
    const p = world?.length === 21 ? world : image.map(v => ({ x: v.x, y: v.y / aspect, z: v.z }));
    const size = length(p[0], p[9]);
    // Measure the two joints past each knuckle separately. Spreading fingers
    // sideways changes the wrist-to-knuckle angle even on a flat palm.
    const arcs = bases.map(i => bend(p[i], p[i+1], p[i+2]) + bend(p[i+1], p[i+2], p[i+3]));
    const curls = bases.map((i, j) => fingerCurl(p, i, arcs[j]));
    const arc = [...arcs].sort((a, b) => a - b)[1] * 180 / Math.PI; // met by at least three fingers
    if (!(size > 1e-5) || !curls.every(Number.isFinite)) return null;
    const [index, middle, ring, little] = curls;
    const sorted = [...curls].sort((a, b) => a - b);
    const curl = (sorted[1] + sorted[2]) / 2;
    const spread = sorted[3] - sorted[0];
    const [open, claw, fist] = poses;
    // A wide grip calibration should still keep pointing distinct while letting
    // shallower personal grips adjust the fist boundary gently.
    const refClaw = Math.max(claw, 0.36);
    const low = (open + Math.max(claw, defaults[1])) / 2;
    const high = (refClaw + fist) / 2;
    const pinchRatio = length(p[4], p[8]) / size;
    // Depth is noisy when thumb and index overlap. Allow a little extra
    // depth only if the tips are close in the image and outside the fist.
    const planar = (i,j) => Math.hypot(image[i].x - image[j].x, (image[i].y - image[j].y) / aspect);
    const imageSize = Math.max(planar(0,9), planar(5,17), 1e-5);
    const visibleGap = planar(4,8) / imageSize;
    const indexFree = length(p[0],p[8]) > 1.07 * size && index < 0.66;
    const contact = indexFree && (pinchRatio < 0.36 || (pinchRatio < 0.48 && visibleGap < 0.25));
    const shape = fingerShape(p);
    // Give release first priority, including during an active drag or zoom.
    const palmOpen = pinchRatio > 0.34 && (shape.flat >= 3 || (arc < 20 && sorted[2] < low - 0.025));
    const straight = c => c < low - 0.025;
    const folded = c => c > high - 0.07;
    // A V sign must not have index and middle pressed tightly together, while
    // tolerating extensor tendon coupling on the ring finger.
    const veeTipSep = length(p[8], p[12]);
    const veeMcpSep = length(p[5], p[9]);
    const veeSpread = veeMcpSep > 1e-5 && veeTipSep >= veeMcpSep * 0.92;
    const veeRingFolded = folded(ring) || (ring > 0.44 && ring - middle > 0.24);
    const veeLittleFolded = folded(little) || (little > 0.44 && little - middle > 0.24);
    const isVee = straight(index) && straight(middle) && veeSpread && veeRingFolded && veeLittleFolded;
    // A natural point can leave the other fingers loosely curled. Compare
    // their median to the index rather than requiring three fully folded tips.
    const others = [middle, ring, little].sort((a,b) => a-b)[1];
    const pointing = shape.indexExtended && arcs[0] < 35 * Math.PI / 180 && index < 0.32
      && middle > 0.30 && (Math.min(ring,little) > 0.18 || others > 0.59)
      && others > 0.35 && others - index > 0.21;
    const keepPoint = shape.indexExtended && middle > 0.26 && others - index > 0.14;
    // The little finger often closes further than the index around an apple.
    // Require a curved majority, with the two middle scores still clear of
    // both release and pan. One foreshortened finger can be an outlier.
    const startCurl = Math.min(clamp(open + 0.11, 0.17, 0.24), open + (claw - open) * 0.65);
    const startArc = claw < 0.24 ? 25 : 32;
    const grip = arc >= startArc && curl >= startCurl && sorted[2] < high + 0.055 && pinchRatio > 0.35;
    const keepGrip = arc >= 20 && curl > Math.max(open + 0.035, startCurl - 0.065)
      && sorted[2] < high + 0.07 && curl < high && pinchRatio > 0.34;
    // The thumb often touches the index in a fist. Look for three tucked
    // fingertips before testing for a pinch. A pointing index stays distinct.
    const closed = !shape.indexExtended && !straight(index) && shape.tucked >= 3 && curl >= clamp(high - 0.03, 0.58, 0.68);
    const keepFist = !shape.indexExtended && !straight(index) && shape.compact >= 3 && curl >= high - 0.105;
    let gesture = 'hand';
    // Leave gaps between poses. Mixed fingers, half-open transitions and
    // uncertain grips should release motion instead of choosing a neighbour.
    if (palmOpen) gesture = 'open';
    else if (closed || (folded(index) && folded(middle) && folded(ring) && folded(little) && curl > high + 0.045)) gesture = 'fist';
    else if (pinchRatio < 0.34) gesture = 'pinch';
    else if (isVee) gesture = 'vee';
    else if (pointing || (straight(index) && folded(middle) && folded(ring) && folded(little))) gesture = 'point';
    else if (grip && curl < high - 0.025) gesture = 'claw';

    // Use the palm as the movement anchor so bending fingers cannot move it.
    const centre = axis => (image[0][axis] + bases.reduce((s, i) => s + image[i][axis], 0) / 4) / 2;
    const palm = { x: 1 - centre('x'), y: centre('y') };
    const raw = { x: 1 - image[8].x, y: image[8].y };
    const joint = { x: 1 - image[7].x, y: image[7].y };
    return { gesture, raw, joint, palm, curl, arc, spread, pinchRatio, contact, indexFree,
      keepGrip, keepFist, keepPoint, coreSpread: sorted[2] - sorted[1],
      imageSize, side: handSide(side) };
  }

  // Learn three stable examples without retaining images or individual joints.
  // Exposes live progress (0..1) and a diagnostic hint when a hold is rejected.
  function poseSampler() {
    const samples = [], poses = [];
    let progress = 0, hint = '';
    function push(hand, t) {
      const i = poses.length;
      if (!hand) { samples.length = 0; progress = 0; hint = 'Show one hand clearly'; return; }
      const even = i === 1 ? hand.coreSpread < 0.24 : hand.spread < 0.34;
      const inRange = [
        hand.curl < 0.25 && (hand.gesture === 'open' || hand.arc < 24),
        hand.curl > 0.14 && hand.curl < 0.68 && hand.arc >= 25 && hand.pinchRatio > 0.35
          && (hand.gesture === 'claw' || hand.gesture === 'hand'),
        hand.curl > 0.64,
      ][i];
      const distinct = !i || hand.curl >= poses[i-1] + (i === 1 ? 0.09 : 0.19);
      const valid = even && inRange && distinct;
      if (!valid) {
        samples.length = 0;
        progress = 0;
        if (!even) hint = 'Keep all four fingers even';
        else if (i === 0) hint = 'Open your palm flatter';
        else if (i === 1) hint = hand.pinchRatio <= 0.35 ? 'Keep thumb clear of index' : 'Curve fingers like holding an apple';
        else hint = 'Close fingers tighter into a fist';
        return;
      }
      if (samples.length && (t - samples.at(-1).t > 320 || Math.abs(hand.curl - samples[0].curl) > 0.08)) {
        samples.length = 0;
        hint = 'Hold steady';
      }
      samples.push({ t, curl: hand.curl });
      const elapsed = t - samples[0].t;
      progress = clamp(elapsed / 650, 0, 1);
      hint = 'Holding…';
      if (samples.length < 4 || elapsed < 650) return;
      poses.push(samples.reduce((s, v) => s + v.curl, 0) / samples.length);
      samples.length = 0;
      progress = 0;
      hint = '';
    }
    return { push, poses, get progress() { return progress; }, get hint() { return hint; } };
  }

  // The nail can wobble while the joint just behind it is steady. Filter
  // only their relative offset, so moving the whole hand has no extra lag.
  // Scales window slightly on slower webcams so 10-15 fps still filters spikes.
  function supportedTip(history, hand, t, frameDt = 33) {
    const {raw, joint} = hand;
    const windowMs = clamp(frameDt * 3.8, 130, 340);
    history.push({ x: raw.x-joint.x, y: raw.y-joint.y, t });
    while (history.length > 3 || t - history[0].t > windowMs) history.shift();
    if (history.length < 3) return raw;
    const median = axis => history.map(p => p[axis]).sort((a,b) => a-b)[1];
    return { x: joint.x + median('x'), y: joint.y + median('y') };
  }

  // Only the pointing cursor has this filter. Keep a short history in view
  // coordinates so calibration, the skeleton and other gestures stay raw.
  function steadyPoint(samples, cursor, target, t, dt, frameDt = 33) {
    const windowMs = clamp(frameDt * 3.8, 130, 320);
    samples.push({ ...target, t });
    while (t - samples[0].t > windowMs) samples.shift();
    const n = samples.length;
    if (n === 1) return target;
    const offset = dist(cursor, target);
    const mean = { x: 0, y: 0 };
    let path = 0;
    for (let i = 0; i < n; i++) {
      mean.x += samples[i].x / n;
      mean.y += samples[i].y / n;
      if (i) path += dist(samples[i], samples[i-1]);
    }
    const travel = dist(samples[0], target);
    // Two aligned steps also detect the start of a sweep after a hold,
    // even if the earlier samples contain only jitter.
    const recent = n >= 3 && dist(samples[n-3], target) > 0.96 *
      (dist(samples[n-3], samples[n-2]) + dist(samples[n-2], target));
    const coherent = n >= 3 && offset > 0.016 && ((travel > 0.02 && travel > 0.72 * path)
      || (recent && dist(samples[n-3], target) > 0.022));
    const mix = (p, fraction) => ({
      x: cursor.x + (p.x - cursor.x) * fraction,
      y: cursor.y + (p.y - cursor.y) * fraction,
    });
    // Follow deliberate motion without waiting for the average to catch up.
    // Shorten the trail so old positions cannot pull the pointer backwards
    // once the hand stops. Never project past the measured fingertip.
    if (offset > 0.04 || coherent) {
      samples.splice(0, offset > 0.04 ? n - 1 : Math.max(0, n - 3));
      return mix(target, offset > 0.04 ? 1 : 1 - Math.exp(-dt / 14));
    }
    // The holding radius grows with measured scatter. Repeated samples in
    // one new position shrink it again, allowing fine corrections.
    const scatter = samples.reduce((sum, p) => sum + dist(p, mean), 0) / n;
    const radius = Math.min(0.016, 0.0015 + 1.5 * scatter);
    const drift = dist(cursor, mean);
    if (drift <= radius) return cursor;
    return mix(mean, (1 - radius / drift) * (1 - Math.exp(-dt / (scatter < 0.002 ? 18 : 40))));
  }

  function createTracker(options = {}) {
    const bounds = options.bounds || PROFILES.monitor.bounds;
    const poses = validPoses(options.poses) ? options.poses : defaults;
    const map = raw => ({
      x: clamp((raw.x - bounds.x0) / (bounds.x1 - bounds.x0), 0, 1),
      y: clamp((raw.y - bounds.y0) / (bounds.y1 - bounds.y0), 0, 1),
    });
    let cursor = null, lastT = null, mode = '', since = 0, frames = 0;
    let anchor = null, zoomDist = null, fired = false, aim = null;
    let lastVoice = -Infinity, lastGrip = -Infinity, lastRaw = null, dragging = false;
    let lastPoint = -Infinity, previousStep = null;
    let frameDt = 33;
    const pointSamples = [], tipOffsets = [];
    function reset() {
      cursor = anchor = zoomDist = aim = null;
      mode = '';
      lastT = null;
      lastGrip = -Infinity;
      lastPoint = -Infinity;
      previousStep = null;
      pointSamples.length = 0;
      tipOffsets.length = 0;
      lastRaw = null;
      dragging = false;
    }

    // Point -> closing -> contact. A bent index can look like a fist in
    // isolation. Only a recent point from the same nearby hand arms a click.
    // Keep that point until the thumb opens, even after the click fires.
    // If all fingers curl symmetrically into an apple grip without contact,
    // exit immediately so Point -> Orbit never feels stuck.
    function pinchAtAim(a, t) {
      if (!aim) return null;
      const age = t - aim.t;
      const held = aim.clicked && a.pinchRatio < 0.54 && (a.indexFree || t - aim.lastContact <= 100);
      if (a.gesture === 'open' || a.gesture === 'vee' || (!held && !a.contact && a.gesture === 'claw')
          || dist(a.palm, aim.palm) > 0.15 || (!held && age > 380)) {
        aim = null;
        return null;
      }
      const closing = a.pinchRatio < 0.74 && aim.gap - a.pinchRatio > 0.13
        && (a.indexFree || age <= 110);
      const obscured = a.gesture === 'hand' && age <= 100;
      if (!held && !a.contact && !closing && !obscured) {
        aim = null;
        return null;
      }
      // Partial closure can keep the circle visible, but cannot select.
      // Never use an ambiguous frame as evidence of contact.
      if (a.contact) {
        aim.start ??= t;
        aim.contacts++;
        aim.lastContact = t;
      } else if (aim.start != null && t - aim.lastContact > 70) {
        aim.start = null;
        aim.contacts = 0;
      }
      const events = [{ type: 'hover', x: aim.x, y: aim.y, raw: aim.raw, t, sample: a,
        gesture: a.contact || held ? 'pinch' : 'point', locked: true, pinchRatio: a.pinchRatio }];
      if (!aim.clicked && a.contact && aim.contacts >= 2 && t - aim.start >= 30) {
        aim.clicked = true;
        events.push({ type: 'pinch', x: aim.x, y: aim.y, raw: aim.raw, t });
      }
      return events;
    }

    // Both pair metrics are independent of detection order. Grips change
    // scale by separation. Fists translate by the midpoint alone.
    function twoHands(a, b, t, aspect) {
      const gap = Math.hypot(a.palm.x - b.palm.x, (a.palm.y - b.palm.y) / aspect);
      const fist = h => h.gesture === 'fist' || (mode === 'pairPan' && h.keepFist);
      const grip = h => h.gesture === 'claw' || (h.gesture === 'hand' && h.keepGrip);
      const released = a.gesture === 'open' || b.gesture === 'open';
      const next = released ? 'pair' : fist(a) && fist(b) ? 'pairPan'
        : grip(a) && grip(b) && gap > 0.08 ? 'zoom' : 'pair';
      const centre = map({ x: (a.palm.x + b.palm.x)/2, y: (a.palm.y + b.palm.y)/2 });
      if (next !== mode) {
        reset();
        mode = next;
        since = t;
        frames = 0;
        zoomDist = gap;
        anchor = centre;
      }
      lastT = t;
      frames++;
      const ready = mode !== 'pair' && frames >= 2 && t - since >= 60;
      const armProgress = mode !== 'pair' ? clamp((t - since) / 60, 0, 1) : 0;
      const events = [{ type: 'hover', ...centre, gesture: mode === 'pair' ? 'hand' : mode,
        pair: true, released, ready, armProgress, t, sample: null }];
      if (!ready) return events;
      if (mode === 'pairPan') {
        const distance = dist(centre, anchor);
        if (distance < 0.006) return events;
        if (distance < 0.5) events.push({ type: 'pan', pair: true, dx: centre.x - anchor.x, dy: centre.y - anchor.y });
        anchor = centre;
        return events;
      }
      // Include movement during confirmation. Small changes accumulate until
      // distinguishable from jitter. Dampen close-gap ratio sensitivity.
      if (Math.abs(gap - zoomDist) >= Math.max(0.005, zoomDist * 0.018)) {
        const rawRatio = gap / zoomDist;
        const maxStep = zoomDist < 0.16 ? 1.16 : 1.25;
        const minStep = zoomDist < 0.16 ? 0.86 : 0.8;
        events.push({ type: 'zoom', factor: clamp(rawRatio, minStep, maxStep), ...centre });
        zoomDist = gap;
      }
      return events;
    }

    function push(hands, t, worlds = [], aspect = 1, handedness = []) {
      const events = [];
      const read = (hands || []).map((h, i) => readHand(h, worlds[i], aspect, poses, handedness[i]));
      const resumeMs = clamp(frameDt * 5.2, 180, 420);
      const staleMs = clamp(frameDt * 3.6, 200, 650);
      // Only an already active drag can survive a brief dropout. Retain the
      // hold, never the displacement. A distant reappearance fails the jump
      // check below, and a longer absence requires the full hold again.
      if (dragging && !anchor && t - lastGrip > resumeMs) {
        reset();
        events.push({ type: 'lost' });
      }
      if (!read.length || read.some(h => !h)) {
        // A brief occlusion as the fingers meet may hold the visible aim,
        // but cannot count as contact or advance dwell selection.
        if (aim && read.length < 2 && lastT != null && t > lastT && t - lastT <= Math.max(95, frameDt * 2.5)) {
          aim.start = null;
          aim.contacts = 0;
          return [{ type: 'hover', gesture: aim.clicked ? 'pinch' : 'point', locked: true,
            x: aim.x, y: aim.y, raw: aim.raw, t, sample: null }];
        }
        if (dragging && read.length < 2 && lastT != null && t > lastT && t - lastGrip <= resumeMs) {
          anchor = null;
          return [{ type: 'lost', pausedDrag: true }];
        }
        if (mode) events.push({ type: 'lost' });
        reset();
        return events;
      }
      if (lastT != null && t > lastT) {
        const gapMs = t - lastT;
        // Track sustained camera cadence (including 5-15 fps dim-light/CPU feeds)
        // without letting a true stall or sudden long pause inflate frameDt.
        if (gapMs <= 260 && (gapMs <= frameDt * 2.4 || frames < 2)) {
          frameDt = clamp(frameDt * 0.72 + gapMs * 0.28, 16, 220);
        }
      }
      const adaptiveStale = clamp(frameDt * 3.6, 200, 650);
      if (lastT != null && (t - lastT > adaptiveStale || t <= lastT)) {
        reset();
        events.push({ type: 'lost' });
      }
      let [a, b] = read;
      // Bystander rejection: two hands with the same handedness (two Left or
      // two Right hands) or a >2.2× scale ratio cannot belong to the same user.
      // Keep the larger foreground hand instead of hijacking into two-hand mode.
      if (b) {
        const sameSide = a.side && b.side && a.side === b.side;
        const ratio = Math.max(a.imageSize, b.imageSize) / Math.max(1e-5, Math.min(a.imageSize, b.imageSize));
        if (sameSide || ratio > 2.2) {
          a = a.imageSize >= b.imageSize ? a : b;
          b = null;
        }
      }
      if (b) return events.concat(twoHands(a, b, t, aspect));
      if (mode === 'zoom' || mode === 'pair' || mode === 'pairPan') reset();
      const dt = lastT == null ? frameDt : Math.max(1, t - lastT);
      lastT = t;
      const locked = pinchAtAim(a, t);
      if (locked) return locked;
      let next = a.gesture;
      if (next === 'point') lastPoint = t;
      if (mode === 'point' && a.keepPoint && (next === 'hand' || next === 'claw')
          && t - lastPoint <= Math.max(100, frameDt * 2.5)) next = 'point';
      if (mode === 'pinch' && a.pinchRatio < 0.45 && next !== 'fist' && next !== 'open') next = 'pinch';
      // A confirmed drag tolerates a softer version of the initiating pose.
      // A fist can hide the thumb against the index, mimicking a pinch.
      if (dragging && mode === 'claw' && next === 'hand' && a.keepGrip) next = 'claw';
      if (dragging && mode === 'fist' && a.keepFist && next !== 'open') next = 'fist';
      // Ignore a flicker into another gesture, but never debounce a release
      // or a second hand. There is no motion while the pose is uncertain.
      const ambiguous = next === 'hand' && (mode === 'claw' || mode === 'fist')
        && t - lastGrip <= (dragging ? resumeMs : Math.max(110, frameDt * 2.8));
      const flicker = dragging && next !== mode && next !== 'open' && t - lastGrip <= Math.max(85, frameDt * 2.2);
      if (ambiguous || flicker) {
        cursor = map(a.palm);
        anchor = null;
        return [{ type: 'hover', ...cursor, raw: a.palm, gesture: 'hand',
          ready: false, pausedDrag: dragging, t, sample: a }];
      }
      const travelMs = dragging && !anchor ? t - lastGrip : dt;
      if (next === 'claw' || next === 'fist') lastGrip = t;
      if (next !== mode) tipOffsets.length = 0;
      const raw = next === 'point' ? supportedTip(tipOffsets, a, t, frameDt) : next === 'pinch' ? a.raw : a.palm;
      const target = map(raw);
      // Measure on the sensor, before calibration magnifies movement. A
      // fast sweep can cross the normal jump threshold. Accept the measured
      // step if it continues a recent direction at a plausible speed. Never
      // invent movement across missing frames or a change of gesture.
      const step = lastRaw && next === mode && dragging && anchor
        ? { x: raw.x-lastRaw.x, y: raw.y-lastRaw.y, dt, size: dist(raw, lastRaw) } : null;
      const continues = step && previousStep && previousStep.size > 0.04
        && step.x*previousStep.x + step.y*previousStep.y > 0.75*step.size*previousStep.size
        && step.size / dt < 3 * previousStep.size / previousStep.dt;
      const limit = continues ? 0.46 : clamp(0.10 + travelMs * 0.0045, step ? 0.28 : 0.20, 0.46);
      const jump = lastRaw && dist(raw, lastRaw) > limit;
      previousStep = jump ? null : step;
      lastRaw = raw;
      if (next !== mode || jump) {
        mode = next; since = t; frames = 0; fired = false;
        pointSamples.length = 0;
        cursor = target; anchor = null; zoomDist = null;
      }
      if (dragging && !anchor) cursor = target;
      const offset = dist(target, cursor);
      const speed = offset * 1000 / dt;
      if (mode === 'point') cursor = steadyPoint(pointSamples, cursor, target, t, dt, frameDt);
      else {
        const alpha = clamp(0.22 + speed * 0.75, 0.22, 1);
        cursor = { x: cursor.x + (target.x - cursor.x) * alpha, y: cursor.y + (target.y - cursor.y) * alpha };
      }
      frames++;
      const minFrames = frameDt > 90 ? 2 : 3;
      const ready = t - since >= 200 && frames >= minFrames;
      dragging = (mode === 'claw' || mode === 'fist') && ready;
      if (mode === 'point') aim = { ...cursor, raw, t, palm: a.palm, gap: a.pinchRatio, contacts: 0 };
      const armProgress = (mode === 'claw' || mode === 'fist') ? clamp((t - since) / 200, 0, 1)
        : mode === 'vee' ? clamp((t - since) / 550, 0, 1) : 0;
      events.push({ type: 'hover', x: cursor.x, y: cursor.y, raw,
        gesture: mode, ready, armProgress, pinchRatio: a.pinchRatio, t, sample: a });

      if (dragging) {
        if (anchor && dist(cursor, anchor) < 0.006) return events;
        if (anchor) events.push({ type: mode === 'claw' ? 'orbit' : 'pan', dx: cursor.x - anchor.x, dy: cursor.y - anchor.y });
        anchor = cursor;
      } else if (mode === 'vee' && !fired) {
        if (speed > 0.3) since = t;
        if (t - since >= 550 && t - lastVoice > 1200) {
          fired = true;
          lastVoice = t;
          events.push({ type: 'voice' });
        }
      }
      return events;
    }
    return { push, reset };
  }

  root.SPM1_HAND = { PROFILES, readHand, createTracker, poseSampler, calibrateBounds };
})(typeof window !== 'undefined' ? window : globalThis);
