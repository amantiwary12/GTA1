/* ==== JUNGLE LAND START ==== (made from tools/jungle by install.mjs: don't edit it in the page)
   The lost jungle: a valley nobody has put on a map, inside a ring of cliffs in the far south-west, a kilometre from the nearest road. The highest
   waterfall in the world comes down its north wall into a lagoon; the stream leaves through a narrow, winding canyon in the south, the only way in
   on foot. Everything here is measured from the middle of the valley: a = the angle (atan2(dz, dx)), r = the distance. */
const JUNGLE = (() => {
  const X = -4100, Z = 4100, R = 470, AW = -Math.PI / 2 + 0.12, AC = 1.3, S = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, wrap = d => Math.atan2(Math.sin(d), Math.cos(d));
  const J = { x: X, z: Z, R, aw: AW, ac: AC, y: 8, planting: false, on: false };
  const vn = (x, z) => { const i = Math.floor(x), k = Math.floor(z), f = x - i, g = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); }; return (h(i, k) * (1 - u) + h(i + 1, k) * u) * (1 - v) + (h(i, k + 1) * (1 - u) + h(i + 1, k + 1) * u) * v; }; J.vn = vn;
  // where the wall begins (the valley's edge) and how high it is above the floor
  const rin = J.rin = a => 150 + 13 * Math.sin(3 * a + 1) + 8 * Math.sin(5 * a + 2.2) + 9 * Math.exp(-((wrap(a - AW) / 0.1) ** 2));
  const top = J.top = a => 110 + 12 * Math.sin(2 * a + 0.6) + 6 * Math.sin(7 * a + 1) + 36 * Math.exp(-((wrap(a - AW) / 0.45) ** 2));
  // the canyon's middle line
  const ca = J.ca = r => AC + 0.17 * Math.sin((r - 150) / 33) * S(140, 175, r) * (1 - 0.5 * S(300, 400, r));
  J.polar = (r, a) => ({ x: X + Math.cos(a) * r, z: Z + Math.sin(a) * r });
  const LR = J.lr = 44, L = J.lagoon = J.polar(112, AW), RF = J.rf = rin(AW), FOOT = J.foot = J.polar(RF - 14, AW);
  // the plunge pool under the fall and the ledge behind it (dr along the radius, dt across)
  const plunge = (r, a) => Math.hypot((r - RF + 14) / 9.2, wrap(a - AW) * r / 19);
  // the stream: out of the lagoon, across the valley in bends, along the canyon's right-hand side and into a pond in the forest outside
  const ST = J.stream = []; let base = null;
  const lay = () => {
    let s = 0; for (let i = 0; i < 9; i++) for (let k = 0; k < 9; k++) s += baseHeight(X - 400 + i * 100, Z - 400 + k * 100); J.y = Math.round(Math.max(4, s / 81) * 2) / 2; J.wl = J.y - 0.7;
    const P = [], out = 402, e = J.polar(out, ca(out)); base = baseHeight(e.x, e.z); J.outY = Math.min(base, J.y + 3) - 0.5;
    for (let i = 0; i <= 14; i++) { const t = i / 14, r0 = 112 - LR + 6, a = AW + Math.PI * t * 0.93, r = 54 * (1 - t) + 132 * t, q = J.polar(Math.max(10, Math.abs(r0 - t * 190)), t < 0.29 ? AW : ca(150)); P.push([q.x + Math.sin(t * 9) * 13 * Math.sin(t * Math.PI), q.z]); }
    for (let r = 150; r <= out; r += 9) { const a = ca(r) + 2.3 / r, q = J.polar(r, a); P.push([q.x, q.z]); }
    const c = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], 0, p[1]))), len = c.getLength(), n = Math.ceil(len / 4); for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n); ST.push({ x: p.x, z: p.z, y: 0, w: 3.3 + 0.7 * Math.sin(i * 0.4) }); }
    for (const p of ST) { const k = S(120, 150, Math.hypot(p.x - X, p.z - Z)); p.w += (1.75 - p.w) * k; }
    // the water only ever falls: level from the lagoon to the canyon, then gently down to the land outside
    ST.forEach((p, i) => { const r = Math.hypot(p.x - X, p.z - Z); p.y = J.wl - 0.5 * Math.min(1, i / 40) - S(150, out, r) * Math.max(0, J.wl - 0.5 - (J.outY - 0.5)); }); for (let i = 1; i < ST.length; i++) ST[i].y = Math.min(ST[i].y, ST[i - 1].y); J.pond = { x: ST.at(-1).x, z: ST.at(-1).z, r: 13, y: ST.at(-1).y };
  };
  const near = (x, z) => { let b = null, d = 1e9; for (const p of ST) { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; b = p; } } return b && [Math.sqrt(d), b]; };
  J.off = /[?&]drawmap/.test(globalThis.location?.search ?? "");                     // (when the map's pictures are made it isn't there: it's on no map)
  J.has = (x, z) => !J.off && Math.abs(x - X) < R && Math.abs(z - Z) < R && (x - X) ** 2 + (z - Z) ** 2 < R * R;
  J.fine = (x, z) => { if (!J.has(x, z)) return false; const dx = x - X, dz = z - Z, r = Math.hypot(dx, dz); return r < 228 || Math.abs(wrap(Math.atan2(dz, dx) - ca(r))) * r < 48; };
  // the ground: b is what the land would be without the mountain
  J.h = (x, z, b) => {
    if (!ST.length) lay(); const dx = x - X, dz = z - Z, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx), ri = rin(a), Y = J.y, n = vn(x * 0.045, z * 0.045), n2 = vn(x * 0.17 + 9, z * 0.17); let y;
    if (r < ri) y = Y + 0.5 * n + 0.35 * n2 + 5.5 * S(ri - 26, ri + 2, r) * (0.45 + 0.8 * n) * S(0.09, 0.3, Math.abs(wrap(a - ca(150))));
    else { const T = Y + top(a) + 7 * (n - 0.5) + 3 * n2, w = 15 + 4 * n2; y = r < ri + w + 3.5 ? Y + 5.5 * (0.45 + 0.8 * n) + (T - Y - 4) * Math.pow(S(ri + 3.5, ri + w + 3.5, r), 0.85) : T - 4 * S(ri + 24, ri + 50, r); const k = S(ri + 46, Math.min(R - 6, ri + 250), r + 26 * (vn(a * 9 + 40, r * 0.012) - 0.5)); y += (b - y) * Math.pow(k, 0.8); }
    // the river that feeds the fall, on top of the wall
    { const d = Math.abs(wrap(a - AW)) * r; if (r > ri - 2 && r < ri + 78 && d < 21) { const bed = Y + top(AW) - 2.6 + (r - ri) * 0.02; y = Math.min(y, bed + 6 * S(9.5, 20, d) + 40 * S(ri + 60, ri + 78, r)); } }
    // the canyon
    if (r > ri - 26) { const d = Math.abs(wrap(a - ca(r))) * r, f = Y - 0.1 + (J.outY - Y) * S(170, 400, r) + 0.5 * n2; if (d < 40 && r < R - 8) { const wall = d < 5.6 ? 0 : (d - 5.6) * (6.5 + 3 * n); y = Math.min(y, f + wall + Math.max(0, b - f) * S(385, R - 8, r)); } }
    // lagoon, stream, pond
    const dl = Math.hypot(x - L.x, z - L.z) * (1 + 0.07 * Math.sin(Math.atan2(z - L.z, x - L.x) * 5)), WL = J.wl; if (dl < LR + 14) y = Math.min(y, dl < LR ? WL - 0.35 - 5.6 * S(LR, LR * 0.35, dl) : WL - 0.35 + (dl - LR) * 0.32);
    { const e = plunge(r, a), dt = Math.abs(wrap(a - AW)) * r; if (e < 1.5) y = Math.min(y, WL - 0.3 - 4.2 * S(1, 0.3, e) + 3.4 * Math.max(0, e - 1)); if (dt < 40 && r > RF - 6.2 && r < ri + 3) { const f = WL + 0.75 + 0.16 * Math.max(0, dt - 17) + 0.25 * n2, k = S(RF - 6.2, RF - 4.6, r) * (1 - S(24, 40, dt)); if (r < ri - 0.4) y += (f - y) * k; } }
    if (r < 420) { const q = near(x, z); if (q && q[0] < q[1].w + 7) { const d = q[0], p = q[1]; y = Math.min(y, p.y - 1.05 + 1.25 * S(p.w * 0.45, p.w + 1.6, d) + 2.6 * Math.max(0, d - p.w - 1.6)); } const pd = Math.hypot(x - J.pond.x, z - J.pond.z); if (pd < 22) y = Math.min(y, J.pond.y - 1.3 + 1.8 * S(7, 14.5, pd) + 0.4 * Math.max(0, pd - 14.5)); }
    return y;
  };
  // the water at a spot: { y: its level, sd: how far to the bank (below 0: in it) }
  const wq = { y: 0, sd: 0 };
  J.water = (x, z) => { if (!J.has(x, z)) return null; if (!ST.length) lay(); const l = Math.hypot(x - L.x, z - L.z) - LR - 1; if (l < 9) { wq.y = J.wl; wq.sd = l; return wq; } { const r = Math.hypot(x - X, z - Z), e = (plunge(r, Math.atan2(z - Z, x - X)) - 1) * 10; if (e < 9) { wq.y = J.wl; wq.sd = e; return wq; } } const p = Math.hypot(x - J.pond.x, z - J.pond.z) - J.pond.r; if (p < 4) { wq.y = J.pond.y; wq.sd = p; return wq; } const q = near(x, z); if (q && q[0] < q[1].w + 6) { wq.y = q[1].y; wq.sd = q[0] - q[1].w; return wq; } return null; };
  // on foot: no way up what's steeper than about 55 degrees (the cliffs)
  J.clip = (x, z, nx, nz) => { if (!J.has(nx, nz)) return null; const d = Math.hypot(nx - x, nz - z); if (d < 1e-5) return null;
    { const dx = nx - X, dz = nz - Z, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx), ri = rin(a), e = wrap(a - ca(r)); if (r < ri + 9 && Math.hypot(x - X, z - Z) < ri + 12 && Math.abs(e) * r > 5) { const m = ri - 2.3 + 1.1 * Math.exp(-((wrap(a - AW) * ri / 13) ** 2)); if (r > m) { const q = Math.max(m - 0.02, 1); return [X + dx / r * q, Z + dz / r * q]; } } else if (r > ri - 2.3 && r < 384 && Math.abs(e) < 0.2 && Math.abs(wrap(Math.atan2(z - Z, x - X) - ca(r))) * r < 9) { const m = 4.25; if (Math.abs(e) * r > m) { const b = ca(r) + Math.sign(e) * m / r; return [X + Math.cos(b) * r, Z + Math.sin(b) * r]; } } }
    const k = 1.1 / d, ok = (ux, uz) => terrainHeight(x + ux * k, z + uz * k) - terrainHeight(x, z) < 1.6; if (ok(nx - x, nz - z)) return null; if (ok(nx - x, 0) && Math.abs(nx - x) > 1e-5) return [nx, z]; if (ok(0, nz - z) && Math.abs(nz - z) > 1e-5) return [x, nz]; return [x, z]; };
  J.wall = (x, z, y) => J.has(x, z) ? Math.max(0, terrainHeight(x, z) - y - 2.4) : 0;
  // the colour of the ground: dark, mossy earth below, wet rock on the walls, forest on the outside
  const c1 = new THREE.Color(0x2f5a22), c2 = new THREE.Color(0x4a3b24), c3 = new THREE.Color(0x5d6156), c4 = new THREE.Color(0x3d6a2c);
  J.colour = (c, x, z) => { const dx = x - X, dz = z - Z, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx), ri = rin(a), n = vn(x * 0.09, z * 0.09), n2 = vn(x * 0.31, z * 0.31); if (r < ri - 1) c.copy(c1).lerp(c2, S(0.5, 0.8, n) * 0.8).multiplyScalar(0.75 + 0.5 * n2); else { const e = 1 - S(395, R - 4, r), s = Math.abs(terrainHeight(x + 2, z) - terrainHeight(x - 2, z)) + Math.abs(terrainHeight(x, z + 2) - terrainHeight(x, z - 2)), k = S(4.2, 8, s); c.lerp(c4, 0.92 * e).multiplyScalar(1 + e * (0.45 * n2 - 0.28)).lerp(c3, k); if (k > 0.5) c.lerp(c1, S(0.55, 0.8, n) * 0.6).multiplyScalar(0.7 + 0.5 * n2); } return c; };
  return J;
})();
/* ==== JUNGLE LAND END ==== */
