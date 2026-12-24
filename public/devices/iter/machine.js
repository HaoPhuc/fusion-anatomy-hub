// ITER · metres, +z up. Angles run counterclockwise from +x seen from above.
// z = 0 is the mid-plane of the toroidal field coils. Source ids refer to data.js.
// `photo`: read off a published drawing, about ±0.05 m unless noted. Values without a tag are drawing choices.
// The machine angle of coil 1 or port 1 is not public here, so every azimuth is a drawing choice.
(function (root) {
  const D = {
    plasma: { R: 6.2, a: 2, k: 1.85, delta: 0.485, z: 0.305 }, // S5; z photo (S5 cross-section)
    // Toroidal field coil outline, photo of the S5 elevation (2001), ±0.1 m. Inboard radii and heights checked with S6.
    tf: {
      n: 18, a0: 10, half: 0.516, gap: 0.001, wall: 0.065, pack: 0.64, packHalf: 0.42, plate: 0.112, plates: 7, // S1, S2, S3, S6
      inner: [[3.085, 0], [3.085, 2], [3.085, 4], [3.3, 4.62], [3.8, 5.25], [4.5, 5.7], [5.3, 5.873], [6.3, 5.72], [7.3, 5.27], [8.3, 4.6], [9.1, 3.75], [9.68, 2.7], [10.05, 1.5], [10.18, 0.3], [10.1, -0.9], [9.8, -2.05], [9.25, -3.15], [8.35, -4.2], [7.3, -5.05], [6.3, -5.62], [5.3, -5.873], [4.5, -5.7], [3.8, -5.25], [3.3, -4.62], [3.085, -4], [3.085, -2]],
      outer: [[2.17, 0], [2.17, 2], [2.17, 4.1], [2.35, 4.9], [2.7, 5.55], [3.2, 6.1], [4, 6.58], [5.3, 6.78], [6.5, 6.6], [7.6, 6.1], [8.8, 5.3], [9.75, 4.17], [10.47, 2.9], [10.95, 1.6], [11.1, 0.3], [11, -1.1], [10.65, -2.4], [10.05, -3.7], [9.1, -4.95], [7.8, -5.95], [6.5, -6.6], [5.3, -6.8], [4, -6.6], [3.2, -6.1], [2.7, -5.55], [2.35, -4.9], [2.17, -4.1], [2.17, -2]],
    },
    // Winding sections: a third-party equilibrium model (S8), within 0.15 m of the 2001 elevation (S5).
    pf: {
      PF1: { r: 3.9431, z: 7.5741, w: 0.959, h: 0.9841, clamps: 9 }, PF2: { r: 8.2851, z: 6.5398, w: 0.5801, h: 0.7146, clamps: 18 },
      PF3: { r: 11.9919, z: 3.2752, w: 0.6963, h: 0.9538, clamps: 18 }, PF4: { r: 11.963, z: -2.2336, w: 0.6382, h: 0.9538, clamps: 18 },
      PF5: { r: 8.3908, z: -6.7269, w: 0.8125, h: 0.9538, clamps: 18 }, PF6: { r: 4.334, z: -7.4665, w: 1.559, h: 1.1075, clamps: 9 }, // clamps S1
    },
    cs: { ri: 1.329, ro: 2.063, h: 2.12, z: [-5.415, -3.245, -1.075, 1.095, 3.265, 5.435], z0: -6.475, z1: 6.495, bottom: -8.9, top: 9.1 }, // S8; 18 m with structure S3
    cc: { r: 11.287, z0: -3, z1: 4.2, span: 41.9 }, // S1: radius, 7.2 m high and 8.4 m along the arc
    pcr: { ri: 2.5, ro: 2.78, h: 0.27, z: [6.25, 6.6, 6.95] }, // inner diameter S10, three and three S1
    // Vessel faces, photo of S12 figure 2.2-3 (2001). Inboard radii printed there.
    vessel: {
      t: 0.06,
      outer: [[3.228, -3.77], [3.228, -1.9], [3.228, 0], [3.228, 1.9], [3.228, 4.04], [3.27, 4.34], [3.38, 4.6], [3.56, 4.93], [3.82, 5.18], [4.12, 5.39], [4.51, 5.54], [4.89, 5.64], [5.24, 5.67], [5.53, 5.66], [5.96, 5.57], [6.39, 5.43], [6.82, 5.22], [7.25, 4.96], [7.72, 4.62], [8.28, 4.07], [8.7, 3.53], [9.09, 2.93], [9.39, 2.28], [9.6, 1.51], [9.67, 1], [9.69, 0.65], [9.67, 0.27], [9.6, -0.2], [9.47, -0.76], [9.22, -1.32], [8.79, -2.26], [8.36, -3.25], [8.02, -3.98], [7.76, -4.41], [7.42, -4.84], [6.99, -5.22], [6.48, -5.48], [5.96, -5.63], [5.36, -5.68], [4.85, -5.63], [4.34, -5.44], [3.91, -5.16], [3.61, -4.86], [3.39, -4.49], [3.27, -4.15]],
      inner: [[3.565, -3.72], [3.565, -1.9], [3.565, 0], [3.565, 1.9], [3.565, 3.83], [3.61, 4.13], [3.72, 4.39], [3.89, 4.6], [4.16, 4.83], [4.51, 5.05], [4.85, 5.14], [5.19, 5.16], [5.53, 5.11], [5.92, 4.94], [6.39, 4.64], [6.91, 4.26], [7.42, 3.81], [7.85, 3.34], [8.19, 2.82], [8.49, 2.27], [8.75, 1.62], [8.89, 1.11], [8.94, 0.65], [8.93, 0.27], [8.83, -0.2], [8.7, -0.63], [8.53, -1.06], [8.28, -1.62], [7.93, -2.39], [7.59, -3.12], [7.38, -3.72], [7.08, -4.15], [6.73, -4.54], [6.22, -4.91], [5.71, -5.08], [5.24, -5.12], [4.85, -5.1], [4.42, -4.98], [3.99, -4.68], [3.74, -4.37], [3.61, -4.07]],
    },
    // Port openings: heights S12 (2001), axes and ends photo (S5, S12). `half`: half angle of the opening.
    port: {
      t: 0.08, closed: 160,
      upper: { half: 5.2, top: [[5, 4.8], [11.6, 6.06]], bottom: [[5, 3.64], [11.6, 4.9]], wMax: 1.154, end: 11.6, duct: [4.2, 7.73], plug: 10.7 },
      equatorial: { half: 6.2, top: [[7, 1.72], [11.6, 1.72]], bottom: [[7, -0.48], [11.6, -0.48]], wMax: 1.748, end: 11.6, duct: [-1.18, 2.35], plug: 10.8 },
      lower: { half: 5, top: [[5, -2.92], [9.6, -3.5], [12.4, -3.5]], bottom: [[5, -5.095], [9.6, -5.675], [12.4, -5.675]], wMax: 1.39, end: 12.4, duct: [-6.43, -2.9], plug: 11.4 },
      ductHalf: 1.1, nb: [180, 200, 220], tangent: 5.3, nbW: 0.582, nbH: 1.36, // tangency radius and duct exit S15
    },
    // First-wall line, photo (S5 cross-section). 0: inboard foot, 18: outboard foot. Rows 1-6, 7-10 and 11-18 (S17).
    wall: [[4.36, -2.44], [4.05, -1.29], [4.05, -0.35], [4.05, 0.59], [4.05, 1.53], [4.05, 2.47], [4.05, 3.41], [4.45, 4.2], [5.1, 4.63], [5.92, 4.44], [6.6, 3.9], [7.27, 3.29], [7.81, 2.55], [8.22, 1.75], [8.42, 0.6], [8.22, -0.51], [7.82, -1.48], [7.2, -2.24], [6.42, -3.02]],
    panel: 0.081, module: 0.45, moduleOut: 0.36, moduleRow11: 0.2, // S18 (2001)
    divertor: {
      n: 54, rows: 22, blocks: 145, block: 0.012, gap: 0.0004, w: 0.028, h: 0.026, front: 0.007, cu: 0.001, od: 0.015, id: 0.012, tapeW: 0.0119, tape: 0.001, pitch: 0.024, // S20-S24, S27
      innerRows: 16, // as many 28 mm rows as fit at the inner target
      outer: [[5.56, -4.5], [5.565, -4.3], [5.57, -4.1], [5.57, -3.9], [5.6, -3.62], [5.74, -3.41], [5.95, -3.26], [6.21, -3.19], [6.5, -3.24]],
      inner: [[4.1, -3.84], [4.17, -3.71], [4.24, -3.58], [4.4, -3.34], [4.48, -3.1], [4.45, -2.85], [4.3, -2.67], [4.08, -2.56]],
      dome: [[4.22, -3.93], [4.5, -3.76], [4.6, -3.67], [4.76, -3.61], [4.97, -3.64], [5.15, -3.75], [5.25, -3.93], [5.3, -4.15], [5.46, -4.5]],
      body: [[3.8, -2.78], [3.68, -3.2], [3.68, -3.8], [3.8, -4.2], [4.05, -4.58], [4.45, -4.86], [5.2, -5.02], [5.7, -4.98], [6.15, -4.8], [6.55, -4.5], [6.95, -4.05], [7.1, -3.85], [7.07, -3.44], [6.68, -3.34], [6.5, -3.46], [6.1, -3.5], [5.9, -3.66], [5.82, -3.95], [5.82, -4.5], [5.6, -4.74], [5.1, -4.7], [4.35, -4.46], [4, -4.12], [3.9, -3.85], [4.06, -3.5], [4.2, -3.2], [4.2, -2.95], [4.02, -2.8]],
    },
    ivc: { VSU: [5.8261, 4.9], VSL: [7.5222, -2.4912], od: 0.059 }, // positions S8, conductor S1
    // Cryostat: 28 m bore (S14), 29 m overall height (S16), 8.6 m upper cylinder (S13). Levels are drawing choices.
    cryo: { ri: 14, t: 0.1, z0: -13.06, step: -7.5, base: -7.2, mid: 3.4, lid: 12, top: 15.94, floorR: 9.8 },
    cts: { r: 13.55, t: 0.03, z0: -6.9, z1: 11.4 },
    support: { r: 10.65, z0: -7.25, h: 2.65, plates: 21, t: 0.03, gap: 0.019 }, // S1, S2, S7; r photo S5
    open: { from: -120, to: 0 }, // the wedge taken out of the cutaway
  };

  function build(THREE, paint) {
    const K = root.TokamakKit(THREE), { DEG, V, seq, merge, offset, resample, cutAt, shell, arc, box2, prism, dring, bar, box, rod } = K;
    let unitOpen;
    const rootGroup = new THREE.Group(), pieces = [], T10 = Math.tan(10 * DEG), O = V(0, 0, 0);
    const norm = (a) => ((a + 540) % 360) - 180;
    const inWedge = (a, m = 0) => { const x = norm(a); return x > D.open.from + m && x < D.open.to - m; };
    // A piece in its own frame: x points outward at azimuth `angle`.
    function piece(part, label, angle, apart, { detach = O, front = false, z = 0 } = {}) {
      const parent = new THREE.Group(); parent.rotation.z = angle * DEG; parent.position.z = z; rootGroup.add(parent);
      const g = new THREE.Group(); Object.assign(g.userData, { part, label, apart, detach, front, az: angle }); parent.add(g); pieces.push(g); return g;
    }
    const tag = (pc, m, sub, ex, mode) => { m.userData.sub = sub; m.userData.ex = (ex || O).clone(); if (mode) m.userData.mode = mode; pc.add(m); return m; };
    const add = (pc, g, tone, sub, ex, mode) => tag(pc, paint(g, tone, { part: pc.userData.part }), sub, ex, mode);
    const inst = (pc, g, tone, list, sub, ex, mode) => tag(pc, paint.instanced(g, tone, list, { part: pc.userData.part }), sub, ex, mode);
    // How many separate items a merged mesh holds, for the drawn quantities in Install. Without an entry it is one.
    const items = (pc, sub, n) => { (pc.userData.items ??= {})[sub] = n; };
    const turn = (deg) => new THREE.Matrix4().makeRotationZ(deg * DEG);
    // A smooth closed contour through the points, and its crossing with rays from a centre, so two contours pair up.
    const smooth = (p, n, closed = true) => new THREE.CatmullRomCurve3(p.map(([x, z]) => V(x, 0, z)), closed, 'centripetal').getSpacedPoints(n).slice(0, closed ? n : n + 1).map((q) => [q.x, q.z]);
    function polar(p, n, cx = 6, cz = 0) {
      return seq(n, (i) => {
        const a = Math.PI + 2 * Math.PI * i / n, x = Math.cos(a), z = Math.sin(a); let best = null;
        for (let k = 0; k < p.length; k++) {
          const u = p[k], v = p[(k + 1) % p.length], ex = v[0] - u[0], ez = v[1] - u[1], d = x * ez - z * ex; if (Math.abs(d) < 1e-12) continue;
          const s = ((u[0] - cx) * ez - (u[1] - cz) * ex) / d, t = ((u[0] - cx) * z - (u[1] - cz) * x) / d; if (s > 0 && t >= -1e-9 && t <= 1 + 1e-9 && (best === null || s > best)) best = s;
        }
        return [cx + x * best, cz + z * best];
      });
    }
    // Piecewise linear z(x).
    const line = (pts) => (x) => { let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i++; const [a, b] = [pts[i], pts[i + 1]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };

    // ---------- Plasma ----------
    {
      const { R, a, k, delta, z } = D.plasma, pc = piece('plasma', 'Confined volume', 0, O, { z });
      const p = seq(96, (i) => { const t = 2 * Math.PI * i / 96; return [R + a * Math.cos(t + Math.asin(delta) * Math.sin(t)), k * a * Math.sin(t)]; });
      const n = K.normals(p, true), S = 160, pos = [], nor = [], idx = [];
      for (let j = 0; j <= S; j++) p.forEach(([r, h], i) => { const q = 2 * Math.PI * j / S, c = Math.cos(q), s = Math.sin(q); pos.push(r * c, r * s, h); nor.push(n[i][0] * c, n[i][0] * s, n[i][1]); });
      for (let j = 0; j < S; j++) for (let i = 0; i < 96; i++) { const A = j * 96 + i, B = j * 96 + (i + 1) % 96, C = A + 96, E = B + 96; idx.push(A, C, B, B, C, E); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
      add(pc, g, 'plasma', 'Plasma boundary');
    }

    // ---------- Ports: which openings are where ----------
    const P = D.port, KIND = { upper: { list: seq(18, (i) => 20 * i) }, equatorial: { list: seq(18, (i) => 20 * i).filter((a) => a !== P.closed && !P.nb.includes(a)) }, lower: { list: seq(9, (i) => 20 + 40 * i) } };
    for (const k in KIND) { const o = P[k]; Object.assign(KIND[k], { zt: line(o.top), zb: line(o.bottom), half: o.half }); }
    const nbHole = P.nb.map((a) => [a - 9.8, a - 0.2]);
    const within = (a, list, h) => list.some((c) => Math.abs(norm(a - c)) < h);
    // True where the wall of the vessel or its thermal shield is open. `m` widens the opening (metres in height, degrees in angle).
    const openAt = (m, da) => (r, z, a) => {
      for (const k in KIND) { const q = KIND[k]; if (r > 5.2 && z < q.zt(r) + P.t + m && z > q.zb(r) - P.t - m && within(a, q.list, q.half + da) && (k !== 'upper' || z > 3.2)) return true; }
      return r > 7 && Math.abs(z - 0.55) < P.nbH / 2 + 0.1 + m && nbHole.some(([x, y]) => norm(a - x) > -da && norm(a - y) < da);
    };
    const edgesFor = (c, da) => [...Object.values(KIND).flatMap((q) => q.list.flatMap((a) => [a - q.half - da, a + q.half + da])), ...nbHole.flatMap(([x, y]) => [x - da, y + da])].map((a) => norm(a - c)).filter((a) => a > -20 && a < 20);
    const cutLines = (p, m) => cutAt(p, [...Object.values(KIND).flatMap((q) => [(r, z) => (r > 5.2 ? z - q.zt(r) - P.t - m : 1), (r, z) => (r > 5.2 ? z - q.zb(r) + P.t + m : 1)]), (r, z) => (r > 7 ? z - 0.55 - P.nbH / 2 - 0.1 - m : 1), (r, z) => (r > 7 ? z - 0.55 + P.nbH / 2 + 0.1 + m : 1)]);

    // ---------- Vacuum vessel: nine 40° sectors ----------
    const vOut = smooth(K.ccw(D.vessel.outer), 110), vIn = smooth(K.ccw(D.vessel.inner), 110), sectors = seq(9, (i) => 20 + 40 * i);
    const innerWall = offset(vIn, D.vessel.t);
    const shieldOut = polar(offset(vOut, -D.vessel.t), 88), shieldIn = polar(innerWall, 88);
    for (const [i, c] of sectors.entries()) {
      const front = inWedge(c), pc = piece('vessel', `Sector at ${c}°`, c, V(9, 0, 0), { front });
      const o = { step: 4, edges: edgesFor(c, 0), hole: (r, z, a) => openAt(0, 0)(r, z, a + c) };
      add(pc, shell(cutLines(vOut, 0), D.vessel.t, -20, 20, o), 'steel', 'Outer shell', V(4.2, 0, 0));
      add(pc, shell(cutLines(innerWall, 0), D.vessel.t, -20, 20, o), 'steel2', 'Inner shell');
      const blocks = [];
      for (let k = 0; k < 44; k++) for (let j = 0; j < 8; j++) {
        const u = shieldOut[k], v = shieldOut[(k + 1) % 44], x = shieldIn[(k + 1) % 44], y = shieldIn[k], a0 = -20 + 5 * j, q = [u, v, x, y], m = [0, 1].map((s) => q.reduce((t, w) => t + w[s], 0) / 4);
        if ([a0, a0 + 2.5, a0 + 5].some((a) => [u, v, m].some((w) => openAt(0.04, 0)(w[0], w[1], a + c)))) continue;
        blocks.push(arc(q.map(([r, z]) => [m[0] + (r - m[0]) * 0.955, m[1] + (z - m[1]) * 0.955]), a0 + 0.08, 4.84, 5));
      }
      add(pc, merge(blocks), 'teal', 'In-wall shielding', V(2.1, 0, 0));
      // One gravity support under the lower port of each sector.
      add(pc, merge([box(0.9, 1.1, 0.12, 9.6, 0, -5.82), box(0.6, 0.8, 0.98, 9.6, 0, -6.37), box(0.8, 1, 0.1, 9.6, 0, -6.91), box(1.3, 1.2, 0.22, 9.6, 0, -7.08)]), 'bolt', 'Vessel supports', V(0, 0, -2));
    }

    // ---------- Port structures ----------
    // Half of a rectangular duct on side s of the port axis, so a port can be cut on its centre plane.
    const frame = (s, w, z0, z1, t, x0, x1) => { const L = x1 - x0, X = (x0 + x1) / 2, H = z1 - z0; return merge([box(L, t, H, X, s * (w / 2 - t / 2), (z0 + z1) / 2), box(L, w / 2 - t, t, X, s * (w / 4 - t / 2), z1 - t / 2), box(L, w / 2 - t, t, X, s * (w / 4 - t / 2), z0 + t / 2)]); };
    const tanOf = (k) => Math.tan(P[k].half * DEG), halfW = (k) => (x) => Math.min(P[k].wMax / 2, x * tanOf(k) - P.t);
    function stub(k, s) {
      const o = P[k], { zt, zb } = KIND[k], t = P.t, hw = halfW(k);
      const at = cutAt(vIn, [(r, z) => (r > 5.2 ? z - zt(r) : 1), (r, z) => (r > 5.2 ? z - zb(r) : 1)]).filter(([r, z]) => r > 5.2 && z < zt(r) + 1e-6 && z > zb(r) - 1e-6 && (k !== 'upper' || z > 3)).sort((a, b) => b[1] - a[1]);
      const xt = at[0][0], xb = at[at.length - 1][0], kink = (x0) => [x0, ...o.top.map((q) => q[0]).filter((x) => x > x0 + 0.05 && x < o.end), o.end];
      const lo = s > 0 ? (x) => hw(x) : (x) => -hw(x) - t, hi = s > 0 ? (x) => hw(x) + t : (x) => -hw(x);
      const side = [...at, ...kink(xb).slice(1).map((x) => [x, zb(x)]), ...kink(xt).slice(1).reverse().map((x) => [x, zt(x)])];
      const plate = (x0, f, g) => prism([...kink(x0).map((x) => [x, f(x)]), ...kink(x0).reverse().map((x) => [x, g(x)])], s > 0 ? 0 : (x) => -hw(x) - t, s > 0 ? (x) => hw(x) + t : 0);
      return merge([prism(side, lo, hi), plate(xt, zt, (x) => zt(x) + t), plate(xb, (x) => zb(x) - t, zb)]);
    }
    // The plug that fills a port from its plasma end, and its closure plate.
    function plug(k, s) {
      const o = P[k], { zt, zb } = KIND[k], hw = halfW(k), y = (f) => (s > 0 ? [0, (x) => f(x)] : [(x) => -f(x), 0]), f = (x) => hw(x) - 0.03, X = o.plug;
      const nose = k === 'upper' ? [[5.98, 4.4], [6.55, zb(6.55) + 0.03]] : k === 'equatorial' ? [[8.38, zt(8.4) - 0.04], [8.46, 0.62], [8.38, zb(8.4) + 0.04]] : null;
      const lid = prism([[o.end - 0.2, zb(o.end)], [o.end, zb(o.end)], [o.end, zt(o.end)], [o.end - 0.2, zt(o.end)]], ...y(hw));
      if (!nose) return lid;
      const body = prism([...nose, [X, zb(X) + 0.03], [X, zt(X) - 0.03]], ...y(f));
      return merge([body, lid]);
    }
    const geo = {};
    for (const k in KIND) {
      const [z0, z1] = P[k].duct, w = 2 * P.ductHalf, x0 = P[k].end - 0.25;
      geo[k] = [1, -1].map((s) => ({
        stub: stub(k, s), plug: plug(k, s),
        duct: merge([frame(s, w, z0, z1, 0.04, x0, 13.45), frame(s, w, z0, z1, 0.04, 13.95, 14.4), ...[1].map(() => { const hw = halfW(k)(P[k].end) + P.t, o = P[k].end, zt = KIND[k].zt(o) + P.t, zb = KIND[k].zb(o) - P.t; return merge([box(0.04, P.ductHalf - hw, z1 - z0, x0 + 0.02, s * (P.ductHalf + hw) / 2, (z0 + z1) / 2), box(0.04, hw, z1 - zt, x0 + 0.02, s * hw / 2, (z1 + zt) / 2), box(0.04, hw, zb - z0, x0 + 0.02, s * hw / 2, (z0 + zb) / 2)]); })]),
        bellows: merge(seq(5, (i) => frame(s, w + (i % 2 ? -0.06 : 0.12), z0 - (i % 2 ? -0.03 : 0.06), z1 + (i % 2 ? -0.03 : 0.06), 0.05, 13.45 + 0.1 * i, 13.55 + 0.1 * i))),
      }));
    }
    const NAME = { upper: 'Upper', equatorial: 'Equatorial', lower: 'Lower' }, EC = [60, 80, 100, 120], IC = 40, ECE = 20, PUMP = [20, 60, 140, 180, 260, 300];
    // Add both halves; on the edge of the wedge only the near half goes in the cutaway.
    function halves(pc, az, make) {
      const a = norm(az), cut = a === D.open.from ? 1 : a === D.open.to ? -1 : 0;
      if (!cut) return make((k, s) => merge([k(0), k(1)]), null);
      make((k) => k(cut > 0 ? 0 : 1), 'front'); make((k) => k(cut > 0 ? 1 : 0), 'back');
    }
    for (const k in KIND) for (const az of KIND[k].list) {
      const pc = piece('ports', `${NAME[k]} port at ${norm(az)}°`, az, V(12, 0, 0), { front: inWedge(az) });
      const busy = (k === 'upper' && EC.includes(az)) || (k === 'equatorial' && (az === IC || az === ECE)), pumped = k === 'lower' && PUMP.includes(az);
      halves(pc, az, (g, mode) => {
        add(pc, g((i) => geo[k][i].stub), 'steel', 'Port stub and extension', O, mode);
        if (!busy && !pumped) add(pc, g((i) => geo[k][i].plug), 'blue', 'Port plug', V(3.4, 0, 0), mode);
        add(pc, g((i) => geo[k][i].duct), 'cryo', 'Cryostat duct', V(5.2, 0, 0), mode);
        add(pc, g((i) => geo[k][i].bellows), 'gold', 'Bellows', V(6.4, 0, 0), mode);
      });
    }

    // ---------- Vessel thermal shield: one inboard and two outboard panels per sector ----------
    const tfIn = smooth(K.ccw(D.tf.inner), 120), tfOut = smooth(K.ccw(D.tf.outer), 120), N = 96;
    const inP = polar(tfIn, N), outP = polar(tfOut, N), vP = polar(vOut, N), mid = vP.map(([r, z], i) => [(r + inP[i][0]) / 2, (z + inP[i][1]) / 2]);
    const isIn = ([r, z]) => r < 4.3 && Math.abs(z) < 5.3, cutMid = K.ccw(cutLines(mid, 0.06)), mk = cutMid.length;
    const start = cutMid.findIndex((q, i) => !isIn(q) && isIn(cutMid[(i + 1) % mk])), roll = seq(mk + 1, (i) => cutMid[(start + 1 + i) % mk]), inCount = roll.findIndex((q) => !isIn(q));
    for (const c of sectors) {
      const pc = piece('vvts', `Shield sector at ${c}°`, c, V(0, 0, 14), { front: inWedge(c) }), o = { closed: false, step: 5, edges: edgesFor(c, 0.7), hole: (r, z, a) => openAt(0.06, 0.7)(r, z, a + c) };
      add(pc, shell(roll.slice(0, inCount + 1), 0.02, -19.9, 19.9, o), 'shield', 'Inboard panel', V(-1.6, 0, 0));
      for (const s of [-1, 1]) add(pc, shell(roll.slice(inCount), 0.02, s < 0 ? -19.9 : 0.1, s < 0 ? -0.1 : 19.9, o), 'shield', 'Outboard panels', V(1.6, 1.4 * s, 0));
    }

    // ---------- Toroidal field coils ----------
    {
      const T = D.tf, wedge = (h, gap) => (x) => Math.min(h, x * T10 - gap), hC = wedge(T.half, T.gap), hP = wedge(T.packHalf, 0.075), neg = (f) => (x) => -f(x);
      const wi = polar(offset(tfIn, T.wall), N), wo = polar(offset(tfIn, T.wall + T.pack), N), thin = polar(offset(tfIn, T.wall + 0.4), N);
      // Case: a U-section open on one side, and the plate that closes it.
      const caseG = merge([dring(outP, wo, neg(hC), hC), dring(wi, inP, neg(hC), hC), dring(wo, wi, neg(hC), neg(hP))]);
      const cover = dring(wo, wi, hP, hC);
      const plates = seq(T.plates, (i) => { const y = (i - 3) * T.plate, o = i === 0 || i === 6 ? thin : wo; return dring(o, wi, y - T.plate / 2 + 0.002, y + T.plate / 2 - 0.002); });
      const turns = seq(T.plates, (i) => {
        const y = (i - 3) * T.plate, rows = i === 0 || i === 6 ? 6 : 11, W = i === 0 || i === 6 ? 0.4 : T.pack;
        return merge(seq(rows, (j) => { const d = T.wall + (j + 0.5) * W / rows, a = polar(offset(tfIn, d + 0.0217), 64), b = polar(offset(tfIn, d - 0.0217), 64); return dring(a, b, y + T.plate / 2 - 0.004, y + T.plate / 2 + 0.004); }));
      });
      // Flanges that hold the pre-compression rings, top and bottom.
      const flange = merge([1, -1].map((s) => prism([[2.2, s * 4.9], [2.47, s * 4.9], [2.47, s * 7.2], [2.2, s * 7.2]], neg((x) => x * T10 - 0.01), (x) => x * T10 - 0.01)));
      // Outer intercoil structures: panels that reach half-way to the next coil.
      const web = (x0, x1, z0, z1) => { const c = outP.map((q, i) => [(q[0] + inP[i][0]) / 2, (q[1] + inP[i][1]) / 2]), n = K.normals(c, true); const run = c.map((q, i) => [q, n[i]]).filter(([[r, z]]) => r > x0 && r < x1 && z > z0 && z < z1); const p = [...run.map(([q, m]) => [q[0] + m[0] * 0.07, q[1] + m[1] * 0.07]), ...run.reverse().map(([q, m]) => [q[0] - m[0] * 0.07, q[1] - m[1] * 0.07])]; const h = (x) => x * T10 - 0.004; return [prism(p, T.half, h), prism(p, neg(h), -T.half)]; };
      const ois = merge([...web(9, 11, 2.15, 4.1), ...web(9, 11, -3.1, -1), ...web(6.1, 7.6, 4, 7), ...web(6.1, 7.6, -7, -4)]);
      const S = D.support, st = S.t + S.gap, w0 = -(S.plates - 1) / 2 * st;
      const foot = merge([...seq(S.plates, (i) => box(S.t, 0.95, S.h - 0.3, S.r + w0 + i * st, 0, S.z0 + S.h / 2)), box(1.2, 1.1, 0.15, S.r, 0, S.z0 + 0.075), box(1.2, 1.1, 0.15, S.r, 0, S.z0 + S.h - 0.075), prism([[9.95, -4.62], [11.2, -4.62], [10.95, -3.2], [10.35, -3.35], [9.62, -4.35]], -0.45, 0.45)]);
      for (let i = 0; i < T.n; i++) {
        const az = T.a0 + 20 * i, pc = piece('tf', `Coil at ${norm(az)}°`, az, V(17, 0, 0), { front: inWedge(az) });
        add(pc, caseG, 'steel2', 'Case U-section');
        add(pc, cover, 'steel2', 'Case cover plate', V(0, 4.6, 0));
        plates.forEach((g, j) => { const ex = V(0, 0.9 + j * 0.45, 0); add(pc, g, 'steel', 'Radial plates', ex, 'inner'); add(pc, turns[j], 'bronze', 'Conductor turns', ex, 'inner'); });
        add(pc, flange, 'steel2', 'Ring flanges'); items(pc, 'Ring flanges', 2);
        add(pc, ois, 'blue', 'Intercoil structures');
        add(pc, foot, 'bolt', 'Gravity support', V(0, 0, -2.2));
      }
    }

    // ---------- Pre-compression rings ----------
    for (const s of [1, -1]) seq(3, (i) => {
      const { ri, ro, h, z } = D.pcr, y = s * z[i], pc = piece('pcr', `${s > 0 ? 'Upper' : 'Lower'} ring ${i + 1}`, 0, V(0, 0, s * (17 + 0.5 * i)), { detach: V(0, 0, s * 0.35 * i) });
      add(pc, arc(box2(ri, ro, y - h / 2, y + h / 2), 0, 360, 4), 'gold', 'Glass-fibre ring');
    });

    // ---------- Central solenoid ----------
    {
      const C = D.cs, names = ['CS3 lower', 'CS2 lower', 'CS1 lower', 'CS1 upper', 'CS2 upper', 'CS3 upper'], pan = C.h / 40;
      names.forEach((n, m) => {
        const pc = piece('cs', n, 0, V(0, 0, (m - 2.5) * 1.2), { detach: V(0, 0, (m - 2.5) * 0.5) }); let z = C.z[m] - C.h / 2;
        [6, 6, 6, 4, 6, 6, 6].forEach((k, j) => { add(pc, arc(box2(C.ri, C.ro, z + 0.008, z + k * pan - 0.008), 0, 360, 5), 'bronze', k === 6 ? 'Six-pancake units' : 'Four-pancake unit', V(0, 0, (j - 3) * 0.42)); z += k * pan; });
      });
      const pc = piece('cs', 'Pre-compression structure', 0, V(0, 0, 0), { detach: V(4.8, 0, 0) });
      const plate = (r, n, off, da) => merge(seq(n, (i) => arc(box2(r, r + 0.045, C.z0 - 0.9, C.z1 + 0.9), off + 360 / n * i - da / 2, da, 4)));
      add(pc, plate(1.262, 9, 0, 26), 'steel', 'Tie plates'); add(pc, plate(2.078, 18, 10, 11), 'steel', 'Tie plates');
      items(pc, 'Tie plates', 9 + 18); items(pc, 'Key blocks', 2 * 9); items(pc, 'End supports', 2);
      for (const s of [1, -1]) {
        const a = s > 0 ? C.z1 + 0.06 : C.z0 - 0.06, e = s > 0 ? C.top : C.bottom, b = a + s * 1.35, p = (q) => (s > 0 ? q : q.map(([r, z]) => [r, z]));
        add(pc, merge(seq(9, (i) => arc(box2(1.312, 2.07, Math.min(a, b), Math.max(a, b)), 40 * i - 19, 38, 5))), 'steel2', 'Key blocks', V(0, 0, s * 1.4));
        add(pc, merge([arc(p(box2(1.35, 1.95, Math.min(b, b + s * 0.25), Math.max(b, b + s * 0.25)))), arc(box2(1.5, 1.72, Math.min(b + s * 0.25, e), Math.max(b + s * 0.25, e)))]), 'blue', 'End supports', V(0, 0, s * 2.8));
      }
    }

    // ---------- Poloidal field coils ----------
    {
      const packs = { PF1: 8, PF2: 6, PF3: 8, PF4: 8, PF5: 8, PF6: 9 }, up = { PF1: 17, PF2: 17, PF3: 8, PF4: -9, PF5: -9, PF6: -9 }, { from, to } = D.open;
      for (const n in D.pf) {
        const { r, z, w, h, clamps } = D.pf[n], pc = piece('pf', `${n}`, 0, V(0, 0, up[n]), { detach: V(0, 0, Math.sign(up[n]) * (n === 'PF1' || n === 'PF6' ? 1.5 : 0)) }), d = h / packs[n];
        const rings = (a, len) => merge(seq(packs[n], (i) => arc(box2(r - w / 2, r + w / 2, z - h / 2 + i * d + 0.007, z - h / 2 + (i + 1) * d - 0.007), a, len, 3)));
        add(pc, rings(to, 360 + from - to), 'nbti', 'Double pancakes', O, 'back'); add(pc, rings(from, to - from), 'nbti', 'Double pancakes', O, 'front');
        const e = 0.09, W = w + 0.04, H = h + 0.04, pair = n === 'PF3' || n === 'PF4', jaw = pair ? 0.82 : 0.42; // paired plates pass either side of a side correction coil
        // The strut runs from the clamp to the nearest point of the coil case.
        const c = [r, z], near = outP.reduce((a, b) => (Math.hypot(b[0] - c[0], b[1] - c[1]) < Math.hypot(a[0] - c[0], a[1] - c[1]) ? b : a)), side = Math.abs(near[0] - r) / W > Math.abs(near[1] - z) / H;
        const p = side ? V(r + Math.sign(near[0] - r) * W / 2, 0, z) : V(r, 0, z + Math.sign(near[1] - z) * H / 2), q = V(near[0], 0, near[1]).lerp(p, -0.03);
        const plate = (y, t) => bar([p, q].map((v) => V(v.x, y, v.z)), [V(0, 1, 0), V(0, 1, 0)], t, side ? 0.5 : 0.42, false), strut = pair ? merge([plate(-0.36, 0.08), plate(0.36, 0.08)]) : plate(0, 0.34);
        const g = merge([box(e, jaw, H + 2 * e, r - W / 2 - e / 2, 0, z), box(e, jaw, H + 2 * e, r + W / 2 + e / 2, 0, z), box(W, jaw, e, r, 0, z + H / 2 + e / 2), box(W, jaw, e, r, 0, z - H / 2 - e / 2), strut]);
        const at = seq(clamps, (i) => 10 + 360 / clamps * i);
        inst(pc, g, 'steel2', at.filter((a) => !inWedge(a)).map(turn), 'Clamps', V(0, 0, -1.6 * Math.sign(up[n]))); tag(pc, paint.instanced(g, 'steel2', at.filter((a) => inWedge(a)).map(turn), { part: 'pf' }), 'Clamps', V(0, 0, -1.6 * Math.sign(up[n])), 'front');
      }
    }

    // ---------- Correction coils ----------
    {
      const C = D.cc, loop = (pts, nrm, a, b) => bar(pts, nrm, a, b, true);
      // A loop in (angle, u) with rounded corners.
      const path = (a0, a1, u0, u1, ra, ru) => { const o = []; const arcTo = (ca, cu, s) => { for (let i = 0; i <= 4; i++) { const t = (s + i / 4) * Math.PI / 2; o.push([ca + ra * Math.cos(t), cu + ru * Math.sin(t)]); } }; arcTo(a1 - ra, u1 - ru, 0); for (let i = 1; i < 10; i++) o.push([a1 - ra + (a0 - a1 + 2 * ra) * i / 10, u1]); arcTo(a0 + ra, u1 - ru, 1); arcTo(a0 + ra, u0 + ru, 2); for (let i = 1; i < 10; i++) o.push([a0 + ra + (a1 - a0 - 2 * ra) * i / 10, u0]); arcTo(a1 - ra, u0 + ru, 3); return o; };
      const flat = (z) => { const p = path(-28, 28, z > 0 ? 4.68 : 5.4, 7.42, 5, 0.45).map(([a, r]) => V(r * Math.cos(a * DEG), r * Math.sin(a * DEG), z)); return [p, p.map(() => V(0, 0, 1))]; };
      const curved = () => { const q = path(-C.span / 2, C.span / 2, C.z0, C.z1, 3, 0.55); return [q.map(([a, z]) => V(C.r * Math.cos(a * DEG), C.r * Math.sin(a * DEG), z)), q.map(([a]) => V(Math.cos(a * DEG), Math.sin(a * DEG), 0))]; };
      for (const [name, zz, up, w] of [['Top', 7, 17, [0.233, 0.144]], ['Side', null, 0, [0.144, 0.164]], ['Bottom', -7.03, -9, [0.233, 0.144]]]) {
        const [p, n] = zz === null ? curved() : flat(zz), g = loop(p, n, w[0], w[1]), inner = loop(p.map((q, i) => q.clone().addScaledVector(n[i], 0.004)), n, w[0] - 0.03, w[1] - 0.04);
        for (let i = 0; i < 6; i++) { const a = 30 + 60 * i, pc = piece('cc', `${name} coil at ${norm(a)}°`, a, V(zz === null ? 17 : 0, 0, up), { front: inWedge(a) }); add(pc, g, 'blue', 'Coil case'); add(pc, inner, 'nbti', 'Winding', V(zz === null ? 0.9 : 0, 0, Math.sign(up) * 0.9), 'inner'); }
      }
    }

    // ---------- Blanket: 18 rows ----------
    {
      const L = D.wall, n = K.normals(L, false).map(([x, z]) => [-x, -z]), dir = [L[1][0] - L[0][0], 0][0] < 0 ? 1 : -1; // away from the plasma
      const out = (i, d) => { const s = Math.abs(n[i][0]) > 1e-9 && (L[i][0] - 6.2) * n[i][0] + (L[i][1] - 0.6) * n[i][1] < 0 ? -1 : 1; return [L[i][0] + s * n[i][0] * d, L[i][1] + s * n[i][1] * d]; };
      // Without the real cut-outs: outboard blocks are thinner to clear the in-vessel coils, row 11 to clear the port plugs.
      const rows = seq(18, (i) => {
        const M = i === 10 ? D.moduleRow11 : i > 10 ? D.moduleOut : D.module;
        const g = 0.008, e = [L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]], l = Math.hypot(...e), t = [e[0] / l * g, e[1] / l * g], A = (d) => { const p = out(i, d); return [p[0] + t[0], p[1] + t[1]]; }, B = (d) => { const p = out(i + 1, d); return [p[0] - t[0], p[1] - t[1]]; };
        return { panel: [A(0), B(0), B(D.panel - 0.006), A(D.panel - 0.006)], block: [A(D.panel + 0.006), B(D.panel + 0.006), B(M), A(M)], group: i < 6 ? 0 : i < 10 ? 1 : 2, mid: [(out(i, 0)[0] + out(i + 1, 0)[0]) / 2, (out(i, 0)[1] + out(i + 1, 0)[1]) / 2], back: [(out(i, M)[0] + out(i + 1, M)[0]) / 2, (out(i, M)[1] + out(i + 1, M)[1]) / 2] };
      });
      // Toroidal places of the modules of one row: [centre, width] in degrees.
      const around = (i) => {
        if (i < 9) return seq(18, (j) => [10 + 20 * j, 20]); // rows 1-9, 18 each (2001 layout S18, rows 7-9 assumed)
        if (i === 9) return seq(18, (j) => [10 + 20 * j, 20 - 2 * P.upper.half - 0.4]); // row 10: between the upper ports
        if (i === 13 || i === 14) return [...seq(18, (j) => 10 + 20 * j).filter((a) => !P.nb.includes(a + 10)).map((a) => [a, 20 - 2 * P.equatorial.half - 0.4]), ...P.nb.map((a) => [a + 0.2, 10.6]), [P.closed, 11.8]]; // rows 14-15: between the equatorial ports
        return seq(36, (j) => [5 + 10 * j, 10]);
      };
      const ex = [[V(1.1, 0, 0), V(0.5, 0, 0)], [V(0, 0, -1.1), V(0, 0, -0.5)], [V(-1.1, 0, 0), V(-0.5, 0, 0)]]; let total = 0;
      for (const c of sectors) {
        const pc = piece('blanket', `Modules at ${c}°`, c, O, { front: inWedge(c) }), panels = [[], [], []], blocks = [[], [], []], studs = [];
        rows.forEach((row, i) => { for (const [a, w] of around(i)) { const b = norm(a - c); if (b < -20 || b >= 20) continue; total++; const gap = 0.09; panels[row.group].push(arc(row.panel, b - w / 2 + gap, w - 2 * gap, 5)); blocks[row.group].push(arc(row.block, b - w / 2 + gap, w - 2 * gap, 5));
          for (const [u, v] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const q = [(row.block[2][0] + row.block[3][0]) / 2 + (row.block[2][0] - row.block[3][0]) * 0.3 * v, (row.block[2][1] + row.block[3][1]) / 2 + (row.block[2][1] - row.block[3][1]) * 0.3 * v], h = [row.back[0] - row.mid[0], row.back[1] - row.mid[1]], l = Math.hypot(...h), k = (b + u * w * 0.28) * DEG, at = (d) => { const r = q[0] + h[0] / l * d, z = q[1] + h[1] / l * d; return V(r * Math.cos(k), r * Math.sin(k), z); }; studs.push(rod(at(-0.02), at(0.07), 0.055, 10)); } } });
        [0, 1, 2].forEach((g) => { add(pc, merge(panels[g]), 'tungsten', 'First-wall panels', ex[g][0]); add(pc, merge(blocks[g]), 'steel2', 'Shield blocks', ex[g][1]); });
        add(pc, merge(studs), 'gold', 'Flexible supports', O, 'inner');
        items(pc, 'First-wall panels', panels.flat().length); items(pc, 'Shield blocks', blocks.flat().length); items(pc, 'Flexible supports', studs.length);
      }
      D.modulesDrawn = total;
    }

    // ---------- In-vessel coils ----------
    {
      const I = D.ivc, mark = O;
      for (const [n, [r, z], s] of [['Upper VS coil', I.VSU, 1], ['Lower VS coil', I.VSL, -1]]) {
        const pc = piece('ivc', n, 0, V(0, 0, s * 4.5)), d = I.od / 2 + 0.003, ring = (a, len) => merge([[-d, -d], [d, -d], [d, d], [-d, d]].map(([x, y]) => arc(seq(10, (i) => [r + x + I.od / 2 * Math.cos(i * Math.PI / 5), z + y + I.od / 2 * Math.sin(i * Math.PI / 5)]), a, len, 4)));
        add(pc, ring(D.open.to, 240), 'copper', 'VS turns', mark, 'back'); add(pc, ring(D.open.from, 120), 'copper', 'VS turns', mark, 'front');
      }
      // Three window-frame coils per sector, on the vessel wall behind the blanket.
      const near = (z) => { for (let i = 0; i < vIn.length; i++) { const a = vIn[i], b = vIn[(i + 1) % vIn.length]; if (Math.min(a[0], b[0]) > 6 && (a[1] - z) * (b[1] - z) <= 0 && a[1] !== b[1]) { const f = (z - a[1]) / (b[1] - a[1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), nr = Math.abs(b[1] - a[1]) / l; return { r: a[0] + f * (b[0] - a[0]), nr, nz: (b[0] - a[0]) / (b[1] - a[1]) * -nr }; } } };
      for (const [n, z0, z1, w] of [['Upper', 2.2, 3.55, 15], ['Equatorial', -0.72, 1.96, 8.6], ['Lower', -2.25, -0.95, 15]]) {
        const m = 12, frame = (w0, w1) => { const w = (w1 - w0) / 2, c = (w0 + w1) / 2, pts = []; const P0 = (a, z) => { const w = near(z), r = w.r - 0.075 * w.nr, h = z - 0.075 * w.nz; return V(r * Math.cos(a * DEG), r * Math.sin(a * DEG), h); };
        const N0 = (a, z) => { const w = near(z); return V(w.nr * Math.cos(a * DEG), w.nr * Math.sin(a * DEG), w.nz); };
        for (let i = 0; i < m; i++) pts.push([-w + 2 * w * i / m, z0]); for (let i = 0; i < m; i++) pts.push([w, z0 + (z1 - z0) * i / m]); for (let i = 0; i < m; i++) pts.push([w - 2 * w * i / m, z1]); for (let i = 0; i < m; i++) pts.push([-w, z1 - (z1 - z0) * i / m]); for (const q of pts) q[0] += c;
        const p = pts.map(([a, z]) => P0(a, z)), g = bar(p, pts.map(([a, z]) => N0(a, z)), 0.062, 0.36, true); return g; }, usual = frame(-w, w), narrow = n === 'Equatorial' ? frame(-3.2, w) : null; // narrowed where a neutral beam enters
        for (const c of sectors) add(piece('ivc', `${n} ELM coil at ${c}°`, c, V(2, 0, 0), { front: inWedge(c) }), narrow && P.nb.includes(norm(c) < 0 ? norm(c) + 360 : norm(c) === -180 ? 180 : norm(c)) ? narrow : usual, 'copper', 'ELM turns');
      }
    }

    // ---------- Divertor: 54 cassettes ----------
    const V0 = D.divertor, step = 360 / V0.n, rowA = 0.291, angleOf = (j) => (j - (V0.rows - 1) / 2) * rowA;
    {
      const half = (x) => x * Math.tan(step / 2 * DEG) - 0.01, len = V0.blocks * (V0.block + V0.gap) - V0.gap;
      // A target face: points at equal steps along it, with tangents and normals towards the plasma.
      function face(pts, L, n, side) { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), false, 'centripetal'); c.arcLengthDivisions = 800; const T = c.getLength(), f = Math.min(1, L / T); return seq(n, (i) => { const u = f * i / (n - 1), p = c.getPointAt(u), t = c.getTangentAt(u); return { p, t, n: V(-t.z * side, 0, t.x * side) }; }); }
      const strip = (F, d0, d1, w) => bar(F.map((q) => q.p.clone().addScaledVector(q.n, -(d0 + d1) / 2)), F.map((q) => q.n), d1 - d0, w, false);
      const back = (F, d0, d1) => { const a = F.map((q) => q.p.clone().addScaledVector(q.n, -d0)), b = F.map((q) => q.p.clone().addScaledVector(q.n, -d1)).reverse(); return prism([...a, ...b].map((q) => [q.x, q.z]), (x) => -half(x), half); };
      const Fo = face(V0.outer, len, 22, 1), Fi = face(V0.inner, 9, 20, -1);
      const bodyG = merge([prism(V0.body, (x) => -half(x) + 0.004, (x) => half(x) - 0.004), ...[-0.13, 0.13].map((y) => prism([[4.5, -4.6], [5, -4.75], [4.98, -3.73], [4.62, -3.77]], y - 0.02, y + 0.02))]);
      const supportG = merge([back(Fo, 0.036, 0.13), back(Fi, 0.036, 0.13)]);
      const Dm = V0.dome, dn = K.normals(Dm, false), domeG = (a, b) => prism([...Dm.map(([x, z], i) => [x + dn[i][0] * a, z + dn[i][1] * a]), ...Dm.map(([x, z], i) => [x + dn[i][0] * b, z + dn[i][1] * b]).reverse()], (x) => -half(x), half);
      const outerRow = strip(Fo, 0, V0.h, V0.w), innerRow = strip(Fi, 0, V0.h, V0.w), rowsOf = (n, a) => seq(n, (i) => turn((i - (n - 1) / 2) * a));
      // The open unit. Local axes: X towards the plasma, Y toroidal, Z along the tube.
      const hole = V0.od / 2 + V0.cu, x1 = V0.front + hole, x0 = x1 - V0.h, w = V0.w / 2, extr = (s, d) => { const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 20 }); g.deleteAttribute('uv'); return g; };
      const whole = new THREE.Shape([[x0, -w], [x1, -w], [x1, w], [x0, w]].map(([a, b]) => new THREE.Vector2(a, b))); { const h = new THREE.Path(); h.absarc(0, 0, hole, 0, 2 * Math.PI, true); whole.holes.push(h); }
      const cHalf = (ro) => seq(17, (i) => { const t = Math.PI + Math.PI * i / 16; return [ro * Math.cos(t), ro * Math.sin(t)]; });
      const cutBlock = new THREE.Shape([[x0, 0], [x0, -w], [x1, -w], [x1, 0], ...cHalf(hole).reverse()].map(([a, b]) => new THREE.Vector2(a, b)));
      const ringS = (ro, ri) => { const s = new THREE.Shape(); s.absarc(0, 0, ro, 0, 2 * Math.PI, false); const h = new THREE.Path(); h.absarc(0, 0, ri, 0, 2 * Math.PI, true); s.holes.push(h); return s; };
      const halfRing = (ro, ri) => new THREE.Shape([...cHalf(ro), ...cHalf(ri).reverse()].map(([a, b]) => new THREE.Vector2(a, b)));
      const line = face(V0.outer, len, V0.blocks + 1, 1).map((q) => ({ ...q, p: q.p.clone().addScaledVector(q.n, -x1) }));
      // X × Y = Z: with the normal as X and the tangent as Z, Y is -y in the machine frame.
      const place = (i, ex = 0) => { const q = line[i], t = line[i + 1].p.clone().sub(q.p).normalize(), n = q.n.clone().addScaledVector(t, -q.n.dot(t)).normalize(); return new THREE.Matrix4().makeBasis(n, V(0, 0, 0).crossVectors(t, n), t).setPosition(q.p); };
      unitOpen = [line[36].p, line[68].p]; // the camera frames this stretch: tape, tube, copper and tungsten end one after the other
      const all = seq(V0.blocks, (i) => place(i)), OPEN = 60, HALF = all.slice(0, OPEN), FULL = all.slice(OPEN), segL = V0.block + V0.gap;
      // Which half stays: the one away from the camera, at -y in the machine frame.
      const flip = V(0, 1, 0).applyMatrix4(new THREE.Matrix4().extractRotation(all[0])).y < 0, mir = (s) => (flip ? new THREE.Shape([...s.getPoints(20)].map((q) => new THREE.Vector2(q.x, -q.y))) : s);
      const tubeRun = (shape, list) => merge(list.map((m) => extr(shape, segL + 0.0002).applyMatrix4(m)));
      const N1 = OPEN - 1, straight = 48, tapePos = [], tapeIdx = [], tapeNor = []; // the tape sits in the straight, strongly heated part only
      { const S = straight * 4; for (let i = 0; i <= S; i++) { const j = Math.min(straight - 1, Math.floor(i / 4)), f = i / 4 - j, q = Math.PI * (i / 4 * segL) / V0.pitch, c = Math.cos(q), s = Math.sin(q); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const u = a * V0.tapeW / 2, v = b * V0.tape / 2, p = V(u * c - v * s, u * s + v * c, f * segL).applyMatrix4(all[j]); tapePos.push(p.x, p.y, p.z); const nn = V(-s * b, c * b, 0).transformDirection(all[j]); tapeNor.push(nn.x, nn.y, nn.z); } if (i < S) for (let k = 0; k < 4; k++) { const A = i * 4 + k, B = i * 4 + (k + 1) % 4; tapeIdx.push(A, B, A + 4, B, B + 4, A + 4); } } }
      const tapeG = new THREE.BufferGeometry(); tapeG.setAttribute('position', new THREE.Float32BufferAttribute(tapePos, 3)); tapeG.setAttribute('normal', new THREE.Float32BufferAttribute(tapeNor, 3)); tapeG.setIndex(tapeIdx);
      const tubeG = merge([tubeRun(mir(halfRing(V0.od / 2, V0.id / 2)), HALF.slice(0, OPEN - 12)), tubeRun(ringS(V0.od / 2, V0.id / 2), [...HALF.slice(OPEN - 12), ...FULL])]);
      const cuG = merge([tubeRun(mir(halfRing(hole, V0.od / 2)), HALF.slice(0, OPEN - 6)), tubeRun(ringS(hole, V0.od / 2), [...HALF.slice(OPEN - 6), ...FULL])]);
      const blockG = extr(whole, V0.block), halfG = extr(mir(cutBlock), V0.block);
      const O1 = V(0.15, 0, 1.45), I1 = V(-0.6, 0, 1.75); // up and away from the dome
      for (let i = 0; i < V0.n; i++) {
        const az = step * (i + 0.5), pc = piece('divertor', `Cassette ${i + 1}`, az, V(0, 0, -5), { front: inWedge(az, 10), detach: V(0, 0, 0) });
        add(pc, bodyG, 'steel2', 'Cassette body', V(0, 0, -0.5));
        add(pc, supportG, 'blue', 'Target supports', V(0, 0, 0.35));
        add(pc, domeG(0, -0.012), 'tungsten', 'Dome tiles', V(0, 0, 2.1)); add(pc, domeG(-0.014, -0.07), 'copper', 'Dome heat sink', V(0, 0, 1.75));
        inst(pc, innerRow, 'arrayTile', rowsOf(V0.innerRows, step / (V0.innerRows + 0.35)), 'Inner target rows', I1);
        inst(pc, outerRow, 'arrayTile', rowsOf(V0.rows, rowA), 'Tungsten monoblocks', O1, 'array');
        inst(pc, blockG, 'tungsten', FULL, 'Tungsten monoblocks', O, 'unit'); inst(pc, halfG, 'tungsten', HALF, 'Tungsten monoblocks', O, 'unit');
        add(pc, cuG, 'gold', 'Copper interlayer', O, 'unit'); add(pc, tubeG, 'copper', 'Cooling tube', O, 'unit'); add(pc, tapeG, 'teal', 'Swirl tape', O, 'unit');
      }
    }

    // ---------- Torus cryopumps in six lower ports ----------
    for (const az of PUMP) {
      const pc = piece('cryopumps', `Pump at ${norm(az)}°`, az, V(15, 0, 0), { front: inWedge(az) }), z = -4.6, R = 0.62, tube = (ro, ri, a, b) => { const s = new THREE.Shape(); s.absarc(0, 0, ro, 0, 2 * Math.PI, false); const h = new THREE.Path(); h.absarc(0, 0, ri, 0, 2 * Math.PI, true); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: b - a, bevelEnabled: false, curveSegments: 28 }); g.deleteAttribute('uv'); return g.applyMatrix4(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)).setPosition(a, 0, z)); };
      add(pc, tube(R, R - 0.03, 10.6, 12.1), 'steel', 'Pump housing'); add(pc, prism([[12.1, KIND.lower.zb(12.4)], [12.4, KIND.lower.zb(12.4)], [12.4, KIND.lower.zt(12.4)], [12.1, KIND.lower.zt(12.4)]], (x) => -halfW('lower')(x), halfW('lower')), 'blue', 'Pump flange', V(1.2, 0, 0));
      add(pc, merge(seq(12, (i) => box(1.2, 0.025, 0.2, 11.35, 0, 0.4).applyMatrix4(new THREE.Matrix4().makeRotationX(i * Math.PI / 6)).translate(0, 0, z))), 'gold', 'Cryopanels', V(-1.7, 0, 0));
      add(pc, rod(V(10.3, 0, z), V(10.38, 0, z), 0.5, 32), 'bolt', 'Inlet valve', V(-2.6, 0, 0));
    }

    // ---------- Heating ----------
    {
      const hw = 0.82, [zb, zt] = [-0.45, 1.69], plugBody = (x0) => merge([box(10.8 - x0, 2 * hw, zt - zb, (10.8 + x0) / 2, 0, (zt + zb) / 2), box(0.2, 1.7, 2.16, 11.5, 0, 0.62)]), out = V(12, 0, 0);
      let pc = piece('heating', 'Ion cyclotron antenna', IC, out, { detach: V(0, 0, 0) });
      add(pc, plugBody(8.72), 'blue', 'Antenna plug');
      add(pc, merge(seq(4, (i) => seq(2, (j) => box(0.05, 0.3, 0.92, 8.63, -0.585 + 0.39 * i, 0.12 + 1 * j))).flat()), 'copper', 'Current straps', V(-0.8, 0, 0));
      add(pc, merge(seq(22, (i) => box(0.03, 2 * hw, 0.045, 8.5, 0, zb + 0.05 + (zt - zb - 0.1) * i / 21))), 'gold', 'Faraday screen', V(-1.6, 0, 0));
      pc = piece('heating', 'Equatorial electron cyclotron launcher', ECE, out);
      add(pc, plugBody(8.72), 'blue', 'Launcher plug');
      const slats = []; let z = zb; for (const s of [0.1, 0.62, 1.14]) { slats.push([z, s - 0.13]); z = s + 0.13; } slats.push([z, zt]);
      add(pc, merge([...slats.map(([a, b]) => box(0.2, 2 * hw, b - a, 8.56, 0, (a + b) / 2)), ...[0.1, 0.62, 1.14].flatMap((s) => [-1, 1].map((k) => box(0.2, 0.12, 0.26, 8.56, k * (hw - 0.06), s)))]), 'tungsten', 'Front shield', V(-1.1, 0, 0));
      add(pc, merge([0.1, 0.62, 1.14].map((s) => box(0.03, 1.2, 0.2, 8.69, 0, s))), 'gold', 'Steering mirrors', V(-0.5, 0, 0));
      const up = merge([geo.upper[0].plug, geo.upper[1].plug]);
      for (const az of EC) { pc = piece('heating', `Upper electron cyclotron launcher at ${az}°`, az, out); add(pc, up, 'blue', 'Launcher plug'); add(pc, merge([-0.14, 0.14].map((y) => box(0.05, 0.2, 0.16, 6.24, y, 4.16).applyMatrix4(new THREE.Matrix4()))), 'gold', 'Beam openings', V(-0.8, 0, -0.5)); }
      // Beam ducts, tangent to a circle of 5.3 m round the machine axis.
      for (const [i, az] of P.nb.entries()) {
        const s = (r) => Math.sqrt(r * r - P.tangent ** 2), a = s(8.95), b = s(14.35), t = 0.05, w = P.nbW + 2 * t, h = P.nbH + 2 * t, z0 = 0.55;
        pc = piece('heating', i === 0 ? 'Neutral beam duct, reserved port' : `Neutral beam duct ${3 - i}`, az - 60, V(-6, 12, 0));
        const body = merge([box(w, b - a, t, P.tangent, (a + b) / 2, z0 + h / 2 - t / 2), box(w, b - a, t, P.tangent, (a + b) / 2, z0 - h / 2 + t / 2), box(t, b - a, h - 2 * t, P.tangent + w / 2 - t / 2, (a + b) / 2, z0), box(t, b - a, h - 2 * t, P.tangent - w / 2 + t / 2, (a + b) / 2, z0)]);
        add(pc, body, 'steel', 'Beam duct'); add(pc, box(w + 0.5, 0.12, h + 0.5, P.tangent, b + 0.06, z0), i === 0 ? 'blue' : 'steel2', 'Duct flange', V(0, 1, 0));
      }
    }

    // ---------- Cryostat and its thermal shield ----------
    {
      const C = D.cryo, R1 = C.ri + C.t, W = { from: D.open.from - 6, to: D.open.to + 6 }, m = (r) => (r < 13.9 ? 0.2 : 0.02), da = (r) => Math.asin((P.ductHalf + m(r)) / C.ri) / DEG;
      // The beam ducts cross the wall off to one side, because they aim beside the machine axis.
      const NB = { list: P.nb.map((a) => a - 60 + Math.acos(P.tangent / C.ri) / DEG), da: 2.4, z: [0.55 - P.nbH / 2 - 0.12, 0.55 + P.nbH / 2 + 0.12] };
      const hole = (r, z, a) => { if (r < 13) return false; if (z > NB.z[0] && z < NB.z[1] && within(a, NB.list, NB.da)) return true; for (const k in KIND) { const [z0, z1] = P[k].duct; if (z > z0 - m(r) && z < z1 + m(r) && within(a, KIND[k].list, da(r))) return true; } return false; };
      const edges = [...Object.values(KIND).flatMap((q) => q.list.flatMap((a) => [13, 14].flatMap((r) => [norm(a - da(r)), norm(a + da(r))]))), ...NB.list.flatMap((a) => [norm(a - NB.da), norm(a + NB.da)])];
      const cuts = [...Object.keys(KIND).flatMap((k) => P[k].duct.flatMap((v, i) => [0.02, 0.2].map((d) => (r, z) => z - (v + (i ? d : -d))))), ...NB.z.map((v) => (r, z) => z - v)];
      const parts = (f) => [[f(W.to, W.from + 360), 'back'], [f(W.from, W.to), 'front']];
      const wall = (p, t, holes, smoothIt = false) => parts((a, b) => shell(holes ? cutAt(p, cuts, false) : p, t, a, b, { closed: false, smooth: smoothIt, step: 5, edges: holes ? edges : [], hole: holes ? hole : null }));
      const ring = (r0, r1, z0, z1) => parts((a, b) => arc(box2(r0, r1, z0, z1), a, b - a, 5));
      const both = (pc, list, tone, sub, ex) => list.forEach(([g, m]) => add(pc, g, tone, sub, ex, m));
      const join = (...l) => [0, 1].map((i) => [merge(l.map((q) => q[i][0])), l[0][i][1]]);
      let pc = piece('cryostat', 'Base section', 0, V(0, 0, -24));
      both(pc, wall([[0.01, C.z0], [C.floorR, C.z0], [C.floorR, C.step], [R1, C.step], [R1, C.base]], C.t, false), 'cryo', 'Cryostat wall');
      both(pc, join(ring(9.9, 11.5, C.step + C.t, -7.27), ring(R1, R1 + 0.3, C.base - 0.1, C.base)), 'steel2', 'Pedestal ring and flanges', V(0, 0, 2.5));
      pc = piece('cryostat', 'Lower cylinder', 0, V(0, 0, -17));
      both(pc, wall([[R1, C.base], [R1, C.mid]], C.t, true), 'cryo', 'Cryostat wall'); both(pc, join(ring(R1, R1 + 0.3, C.base, C.base + 0.1), ring(R1, R1 + 0.3, C.mid - 0.1, C.mid)), 'steel2', 'Pedestal ring and flanges');
      pc = piece('cryostat', 'Upper cylinder', 0, V(0, 0, 26));
      both(pc, wall([[R1, C.mid], [R1, C.lid]], C.t, true), 'cryo', 'Cryostat wall'); both(pc, join(ring(R1, R1 + 0.3, C.mid, C.mid + 0.1), ring(R1, R1 + 0.25, 9.6, 9.72), ring(R1, R1 + 0.3, C.lid - 0.1, C.lid)), 'steel2', 'Pedestal ring and flanges');
      pc = piece('cryostat', 'Top lid', 0, V(0, 0, 30));
      const dome = smooth([[R1, C.lid + 0.35], [13.4, 13.3], [11.6, 14.35], [8.5, 15.3], [4.5, 15.82], [0.01, C.top]], 24, false);
      both(pc, wall([[R1, C.lid], ...dome], C.t, false, true), 'cryo', 'Cryostat wall'); both(pc, join(ring(R1, R1 + 0.3, C.lid, C.lid + 0.1)), 'steel2', 'Pedestal ring and flanges');
      const rib = (list) => merge(list.map((a) => prism([...dome.slice(2, 22), ...dome.slice(2, 22).map(([r, z]) => [r, z + 0.28]).reverse()], -0.03, 0.03).applyMatrix4(turn(a)))), at = seq(18, (i) => 10 + 20 * i);
      add(pc, rib(at.filter((a) => !inWedge(a, -6))), 'steel2', 'Lid ribs', O, 'back'); add(pc, rib(at.filter((a) => inWedge(a, -6))), 'steel2', 'Lid ribs', O, 'front');
      const S = D.cts; pc = piece('cts', 'Shield cylinder', 0, V(0, 0, 25));
      both(pc, wall([[11.7, S.z0], [S.r, S.z0], [S.r, S.z1]], S.t, true), 'shield', 'Shield panels');
      pc = piece('cts', 'Shield roof', 0, V(0, 0, 28)); both(pc, wall([[S.r, S.z1 + 0.04], [2.9, S.z1 + 0.04]], S.t, false), 'shield', 'Shield panels');
    }

    K.clean(rootGroup);
    const unit = { part: 'divertor', count: V0.rows, home: 11, az: 118, el: 16, note: 'outer target, seen along the torus', open: unitOpen, subs: ['Tungsten monoblocks', 'Copper interlayer', 'Cooling tube', 'Swirl tape'], only: ['Copper interlayer', 'Cooling tube', 'Swirl tape'] };
    return { root: rootGroup, pieces, angleOf, unit };
  }
  root.MachineGeometry = { build, D };
})(globalThis);
