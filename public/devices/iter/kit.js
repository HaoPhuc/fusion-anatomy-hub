// Geometry kit for large tokamaks. Metres, +z up, machine axis through the origin.
// Every solid is closed and wound outward, so a back face on screen is a cut surface.
(function (root) {
  root.TokamakKit = function (THREE) {
    const DEG = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);
    const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
    // Collects triangles with their normals.
    function mesh() {
      const pos = [], nor = [], idx = [];
      const add = (p, n) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); return pos.length / 3 - 1; };
      // A quad a, b, c, d counterclockwise seen from outside. `n` holds one normal, four normals or nothing (flat).
      function quad(a, b, c, d, n) {
        if (!n) n = V(0, 0, 0).crossVectors(c.clone().sub(a), d.clone().sub(b)).normalize();
        const ns = Array.isArray(n) ? n : [n, n, n, n], i = [a, b, c, d].map((p, k) => add(p, ns[k]));
        idx.push(i[0], i[1], i[2], i[0], i[2], i[3]);
      }
      // A flat polygon given as points and triangles.
      function face(pts, tris, n) { const b = pts.map((p) => add(p, n)); for (const t of tris) idx.push(b[t[0]], b[t[1]], b[t[2]]); }
      function done() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        g.setIndex(idx); return g;
      }
      return { quad, face, done };
    }
    function merge(list) {
      const pos = [], nor = [], idx = [];
      for (const g of list) {
        const p = g.attributes.position, n = g.attributes.normal, b = pos.length / 3;
        for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); }
        if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(b + g.index.getX(i)); else for (let i = 0; i < p.count; i++) idx.push(b + i);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setIndex(idx); return g;
    }
    const area = (p) => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) / 2;
    const ccw = (p) => (area(p) < 0 ? [...p].reverse() : p);
    const triangulate = (p) => THREE.ShapeUtils.triangulateShape(p.map(([x, y]) => new THREE.Vector2(x, y)), []);

    // Unit normals (dr, dz) of a contour, outward for a counterclockwise one, averaged at each point.
    function normals(p, closed) {
      const n = p.length;
      return p.map((_, i) => {
        const a = p[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = p[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
        const x = b[1] - a[1], z = a[0] - b[0], l = Math.hypot(x, z) || 1; return [x / l, z / l];
      });
    }
    const offset = (p, d, closed = true) => { const n = normals(p, closed); return p.map(([r, z], i) => [r + n[i][0] * d, z + n[i][1] * d]); };
    // Resample a contour to `n` points equally spaced along it.
    function resample(p, n, closed = true) {
      const q = closed ? [...p, p[0]] : p, s = [0];
      for (let i = 1; i < q.length; i++) s.push(s[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
      const L = s[s.length - 1]; let k = 0;
      return seq(n, (i) => {
        const t = L * i / (closed ? n : n - 1); while (k < s.length - 2 && s[k + 1] < t) k++;
        const f = (t - s[k]) / (s[k + 1] - s[k] || 1); return [q[k][0] + (q[k + 1][0] - q[k][0]) * f, q[k][1] + (q[k + 1][1] - q[k][1]) * f];
      });
    }
    // Add points where f(r, z) = 0 crosses the contour, so an opening has exact edges.
    function cutAt(p, fs, closed = true) {
      let q = p;
      for (const f of fs) {
        const out = [];
        for (let i = 0; i < q.length; i++) {
          out.push(q[i]); if (!closed && i === q.length - 1) break;
          const a = q[i], b = q[(i + 1) % q.length], u = f(...a), v = f(...b);
          if (u * v < 0) { const t = u / (u - v); if (t > 1e-3 && t < 1 - 1e-3) out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
        }
        q = out;
      }
      return q;
    }
    // A wall of thickness t inside the contour `p`, turned from angle a0 to a1 (degrees), with openings.
    // hole(r, z, angle) says whether the wall is missing at that place. `edges` are the angles where openings start and end.
    function shell(p, t, a0, a1, { closed = true, smooth = true, step = 5, edges = [], hole = null } = {}) {
      const m = mesh(), full = a1 - a0 >= 359.99, n = normals(p, closed), inn = p.map(([r, z], i) => [r - n[i][0] * t, z - n[i][1] * t]);
      const base = seq(Math.max(2, Math.ceil((a1 - a0) / step)) + 1, (i) => a0 + (a1 - a0) * i / Math.max(2, Math.ceil((a1 - a0) / step)));
      const cuts = edges.flatMap((e) => [e - 360, e, e + 360]).filter((e) => e > a0 + 1e-6 && e < a1 - 1e-6);
      const th = [...base.filter((b) => !cuts.some((c) => Math.abs(b - c) < 0.35) || b === a0 || b === a1), ...cuts].sort((x, y) => x - y).filter((x, i, l) => !i || x - l[i - 1] > 1e-6);
      const S = closed ? p.length : p.length - 1, T = th.length - 1, open = new Uint8Array(S * T).fill(1);
      if (hole) for (let i = 0; i < S; i++) for (let j = 0; j < T; j++) {
        const u = p[i], v = p[(i + 1) % p.length]; if (hole((u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (th[j] + th[j + 1]) / 2)) open[i * T + j] = 0;
      }
      const P = (q, i, j) => { const [r, z] = q[(i + p.length) % p.length], a = th[j] * DEG; return V(r * Math.cos(a), r * Math.sin(a), z); };
      const N = (i, j, s) => { const [x, z] = n[(i + p.length) % p.length], a = th[j] * DEG; return V(s * x * Math.cos(a), s * x * Math.sin(a), s * z); };
      const flat = (i, j, s) => { const u = p[i], v = p[(i + 1) % p.length], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, x = (v[1] - u[1]) / l, z = (u[0] - v[0]) / l, a = th[j] * DEG; return V(s * x * Math.cos(a), s * x * Math.sin(a), s * z); };
      const has = (i, j) => {
        if (closed) i = (i + S) % S; else if (i < 0 || i >= S) return false;
        if (full) j = (j + T) % T; else if (j < 0 || j >= T) return false; return !!open[i * T + j];
      };
      for (let i = 0; i < S; i++) for (let j = 0; j < T; j++) {
        if (!open[i * T + j]) continue;
        const F = smooth ? N : (_, k, s) => flat(i, k, s);
        m.quad(P(p, i, j), P(p, i, j + 1), P(p, i + 1, j + 1), P(p, i + 1, j), [F(i, j, 1), F(i, j + 1, 1), F(i + 1, j + 1, 1), F(i + 1, j, 1)]);
        m.quad(P(inn, i, j), P(inn, i + 1, j), P(inn, i + 1, j + 1), P(inn, i, j + 1), [F(i, j, -1), F(i + 1, j, -1), F(i + 1, j + 1, -1), F(i, j + 1, -1)]);
        if (!has(i, j - 1)) m.quad(P(p, i, j), P(p, i + 1, j), P(inn, i + 1, j), P(inn, i, j));
        if (!has(i, j + 1)) m.quad(P(p, i, j + 1), P(inn, i, j + 1), P(inn, i + 1, j + 1), P(p, i + 1, j + 1));
        if (!has(i - 1, j)) m.quad(P(p, i, j), P(inn, i, j), P(inn, i, j + 1), P(p, i, j + 1));
        if (!has(i + 1, j)) m.quad(P(p, i + 1, j), P(p, i + 1, j + 1), P(inn, i + 1, j + 1), P(inn, i + 1, j));
      }
      return m.done();
    }
    // A solid ring segment from a closed (r, z) polygon, capped at both ends, with flat sides.
    function arc(poly, a0 = 0, len = 360, step = 5) {
      const p = ccw(poly), m = mesh(), k = Math.max(1, Math.ceil(len / step)), P = ([r, z], a) => V(r * Math.cos(a), r * Math.sin(a), z);
      for (let i = 0; i < p.length; i++) {
        const u = p[i], v = p[(i + 1) % p.length], l = Math.hypot(v[0] - u[0], v[1] - u[1]); if (l < 1e-9) continue;
        const x = (v[1] - u[1]) / l, z = (u[0] - v[0]) / l;
        for (let j = 0; j < k; j++) {
          const a = (a0 + len * j / k) * DEG, b = (a0 + len * (j + 1) / k) * DEG, na = V(x * Math.cos(a), x * Math.sin(a), z), nb = V(x * Math.cos(b), x * Math.sin(b), z);
          m.quad(P(u, a), P(u, b), P(v, b), P(v, a), [na, nb, nb, na]);
        }
      }
      if (len < 359.99) {
        const tr = triangulate(p);
        for (const e of [0, 1]) {
          const a = (a0 + len * e) * DEG, s = e ? 1 : -1;
          m.face(p.map((q) => P(q, a)), tr.map(([i, j, q]) => (e ? [i, q, j] : [i, j, q])), V(-Math.sin(a) * s, Math.cos(a) * s, 0));
        }
      }
      return m.done();
    }
    const box2 = (r0, r1, z0, z1) => [[r0, z0], [r1, z0], [r1, z1], [r0, z1]];
    // A prism: a closed (x, z) polygon standing between y = lo(x, z) and y = hi(x, z).
    function prism(poly, lo, hi) {
      const p = ccw(poly), m = mesh(), f = (g) => (typeof g === 'function' ? g : () => g); lo = f(lo); hi = f(hi);
      const L = p.map(([x, z]) => V(x, lo(x, z), z)), H = p.map(([x, z]) => V(x, hi(x, z), z));
      p.forEach((_, i) => { const j = (i + 1) % p.length; m.quad(L[i], H[i], H[j], L[j]); });
      const tr = triangulate(p); m.face(L, tr, V(0, -1, 0)); m.face(H, tr.map(([a, b, c]) => [a, c, b]), V(0, 1, 0));
      return m.done();
    }
    // Turn a solid that came out inside out: its winding, and its normals too when they were taken from the winding.
    function fix(g, normalsToo) { if (volume(g) < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } if (normalsToo) { const n = g.attributes.normal.array; for (let i = 0; i < n.length; i++) n[i] = -n[i]; } } return g; }
    function volume(g) {
      const p = g.attributes.position, ix = g.index.array, a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0); let v = 0;
      for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]); c.fromBufferAttribute(p, ix[i + 2]); v += a.dot(b.cross(c)); }
      return v / 6;
    }
    // A flat ring in the (x, z) plane between two counterclockwise contours with the same number of points, standing between y = lo and y = hi.
    // With `from` and `to` (point indices) it is an open segment with capped ends.
    function dring(outer, inner, lo, hi, from = 0, to = outer.length) {
      const m0 = mesh(), n = outer.length, closed = to - from >= n, f = (g) => (typeof g === 'function' ? g : () => g); lo = f(lo); hi = f(hi);
      const m = { quad: (p, q, r, s, w) => m0.quad(s, r, q, p, Array.isArray(w) ? [...w].reverse() : w) };
      const no = normals(outer, true), ni = normals(inner, true);
      const at = (c, i, g) => { const [x, z] = c[i % n]; return V(x, g(x, z), z); }, nn = (l, i, s) => V(l[i % n][0] * s, 0, l[i % n][1] * s);
      const up = V(0, 1, 0), dn = V(0, -1, 0);
      for (let i = from; i < to; i++) {
        const j = i + 1;
        m.quad(at(outer, i, hi), at(outer, i, lo), at(outer, j, lo), at(outer, j, hi), [nn(no, i, 1), nn(no, i, 1), nn(no, j, 1), nn(no, j, 1)]);
        m.quad(at(inner, i, lo), at(inner, i, hi), at(inner, j, hi), at(inner, j, lo), [nn(ni, i, -1), nn(ni, i, -1), nn(ni, j, -1), nn(ni, j, -1)]);
        m.quad(at(outer, i, lo), at(inner, i, lo), at(inner, j, lo), at(outer, j, lo), dn);
        m.quad(at(outer, i, hi), at(outer, j, hi), at(inner, j, hi), at(inner, i, hi), up);
      }
      if (!closed) for (const [i, s] of [[from, 0], [to, 1]]) {
        const q = [at(outer, i, lo), at(outer, i, hi), at(inner, i, hi), at(inner, i, lo)]; s ? m.quad(...q) : m.quad(q[3], q[2], q[1], q[0]);
      }
      return m0.done();
    }
    // A bar of rectangular section swept along points, each with a unit normal. a: size along the normal, b: across it.
    function bar(pts, nrm, a, b, closed = true) {
      const m = mesh(), n = pts.length, F = pts.map((p, i) => {
        const q = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], o = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
        const t = q.clone().sub(o).normalize(), u = nrm[i].clone().addScaledVector(t, -nrm[i].dot(t)).normalize(), w = V(0, 0, 0).crossVectors(t, u);
        return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => p.clone().addScaledVector(u, x * a / 2).addScaledVector(w, y * b / 2));
      });
      for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < 4; k++) { const A = F[i], B = F[(i + 1) % n], l = (k + 1) % 4; m.quad(A[k], A[l], B[l], B[k]); }
      if (!closed) { m.quad(...[...F[0]].reverse()); m.quad(...F[n - 1]); }
      return fix(m.done(), true);
    }
    // A rectangular tube along +x from x0 to x1: outside w × h, wall t, centred on y = 0, z = 0. `open` ends stay open.
    function duct(w, h, t, x0, x1) {
      const s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.closePath();
      const q = new THREE.Path(), a = w / 2 - t, b = h / 2 - t; q.moveTo(-a, -b); q.lineTo(-a, b); q.lineTo(a, b); q.lineTo(a, -b); q.closePath(); s.holes.push(q);
      const g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }); g.deleteAttribute('uv');
      return g.applyMatrix4(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)).setPosition(x0, 0, 0));
    }
    const plain = (g) => { g.deleteAttribute('uv'); return g; };
    const box = (x, y, z, X = 0, Y = 0, Z = 0) => plain(new THREE.BoxGeometry(x, y, z).translate(X, Y, Z));
    // A cylinder from point p to point q.
    function rod(p, q, r, seg = 20) {
      const d = q.clone().sub(p), g = plain(new THREE.CylinderGeometry(r, r, d.length(), seg));
      return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
    }
    // Drop triangles with no area, once per shared buffer: a ray on one has no normal.
    function clean(rootGroup) {
      const seen = new Set(), a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0);
      rootGroup.traverse((o) => {
        if (!o.isMesh || seen.has(o.geometry)) return; seen.add(o.geometry);
        const g = o.geometry, p = g.attributes.position, ix = g.index?.array, n = ix?.length ?? p.count, out = [];
        for (let j = 0; j < n; j += 3) {
          const x = ix ? ix[j] : j, y = ix ? ix[j + 1] : j + 1, z = ix ? ix[j + 2] : j + 2;
          a.fromBufferAttribute(p, x); b.fromBufferAttribute(p, y).sub(a); c.fromBufferAttribute(p, z).sub(a);
          const l = b.lengthSq() * c.lengthSq(); if (l - b.dot(c) ** 2 > l * 1e-9) out.push(x, y, z);
        }
        if (out.length !== n) g.setIndex(out);
      });
    }
    return { DEG, V, seq, merge, normals, offset, resample, cutAt, shell, arc, box2, prism, dring, bar, duct, box, rod, plain, clean, volume, ccw };
  };
})(globalThis);
