/* ==== TRUCKS START ==== (made from tools/trucks/trucks.js by tools/trucks/install.mjs: don't edit it here)
   Every truck. A cab is one smooth shell P(u, y): u runs from the middle of the nose round the corner and back along the
   side (metres), y is the height. Its canvas holds the shut lines and stripes, its alpha the windows and the doorway; the
   doors are the same surface cut out again. Kit gathers triangles per zone and material. Each design is built once
   (PROTO); the trucks you see share its geometry and get their own paint and lamps. */
const RIG = { kz: -2.05, kh: 1.33 };                                         // the fifth wheel: kingpin spot (tractor z) and height
const TRL = { L: 13.6, W: 2.55, y0: 1.32, H: 4.0, kp: 5.75, ax: -4.0 };     // the trailer: floor, roof, kingpin ahead of its middle, axle-group centre
const AMBER = glow(0xffa21a); AMBER.emissiveIntensity = 0.7;
const GRAVEL = std(0x8c847a, { roughness: 1 });
function gravelHeap(sx, sy, sz, seed = 1) {
  const geo = new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 0.08 * Math.sin(x * 9 + seed) * Math.cos(z * 7 + seed * 2) + 0.05 * Math.sin((x + z) * 17 + seed);
    p.setXYZ(i, x * sx * (1 + n * 0.5), Math.max(0, y + (y > 0.02 ? n : 0)) * sy, z * sz * (1 + n * 0.5));
  }
  geo.computeVertexNormals(); return geo;
}
const TRUCKS = (() => {
  const PI = Math.PI, Q = CARKIT.Q, LIT = [], mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const env = (m, k) => { m.envMap = CARKIT.ENV; m.envMapIntensity = k; m.userData.ek = k; LIT.push(m); return m; };
  const S = (color, roughness, metalness, k = 0.5, x = {}) => env(new THREE.MeshStandardMaterial({ color, roughness, metalness, ...x }), k);
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
  const ctex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const lerpKeys = k => y => { if (y <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (y <= k[i][0]) { let t = (y - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); t = mix(t, t * t * (3 - 2 * t), 0.7); return mix(k[i - 1][1], k[i][1], t); } return k[k.length - 1][1]; };
  /* ---- materials ---- */
  const burl = (() => { const [c, x] = cv(256, 256); x.fillStyle = "#5a2c14"; x.fillRect(0, 0, 256, 256); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) { x.strokeStyle = ["rgba(30,12,4,.28)", "rgba(150,80,34,.3)", "rgba(96,44,18,.4)"][i % 3]; x.lineWidth = 1 + r() * 3; const a = r() * 256, b = r() * 256, q = 6 + r() * 26; x.beginPath(); x.ellipse(a, b, q, q * (0.3 + r() * 0.5), r() * 3, 0, 5); x.stroke(); } return ctex(c); })();
  const cloth = (() => { const [c, x] = cv(64, 64); x.fillStyle = "#777"; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 4) for (let j = 0; j < 64; j += 4) { x.fillStyle = (i + j) % 8 ? "#8a8a8a" : "#666"; x.fillRect(i, j, 3, 3); } const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const mud = (() => { const [c, x] = cv(256, 256); x.fillStyle = "#fff"; x.fillRect(0, 0, 256, 256); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${90 + r() * 40},${78 + r() * 30},${55 + r() * 20},${r() * 0.16})`; x.beginPath(); x.arc(r() * 256, r() * 256, 2 + r() * 16, 0, 7); x.fill(); } const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const X = {
    frame: S(0x1a1c1f, 0.7, 0.4, 0.25), rubber: S(0x17181a, 0.9, 0, 0.18), rim: S(0xc9cdd2, 0.24, 0.95, 0.9), rimB: S(0x1b1c1f, 0.45, 0.5, 0.5), rimW: S(0xd8d6ce, 0.45, 0.3, 0.5), rimG: S(0x3c4530, 0.75, 0.2, 0.25),
    plastic: S(0x1d1f22, 0.62, 0.05, 0.3), alu: S(0xb7bcc1, 0.36, 0.9, 0.7), galv: S(0x8f959b, 0.5, 0.75, 0.5), tread: S(0x9aa0a6, 0.4, 0.85, 0.7), reflR: S(0xd01820, 0.4, 0.1, 0.4, { emissive: 0x3a0000 }), reflW: S(0xf2f2f2, 0.4, 0.1, 0.4), yellow: S(0xf0c419, 0.45, 0.1, 0.4),
    dash: S(0x2a2c30, 0.8, 0.02, 0.15), dash2: S(0x3a3d42, 0.75, 0.05, 0.2), grey: S(0x8b8780, 0.9, 0, 0.1), beige: S(0xb3a892, 0.9, 0, 0.1), wood: S(0xffffff, 0.22, 0.1, 0.55, { map: burl }), cloth: S(0x55585e, 1, 0, 0.04, { map: cloth }), clothD: S(0x26282c, 1, 0, 0.04, { map: cloth }), mattress: S(0x3d4654, 1, 0, 0.04), pillow: S(0xe9e6df, 1, 0, 0.05), rubmat: S(0x101113, 0.95, 0, 0.08),
    red: S(0xc8141e, 0.35, 0.1, 0.5), orange: S(0xf07a1c, 0.5, 0.05, 0.4), blue: S(0x1f5fb8, 0.5, 0.1, 0.4), canvas: S(0x5a5c40, 1, 0, 0.05, { map: mud, side: THREE.DoubleSide }), wood2: S(0x7a5a38, 0.9, 0, 0.1), lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d8, emissiveIntensity: 0.6 }), sack: S(0xc9b78c, 1, 0, 0.05, { map: mud }),
  };
  /* ---- triangles, gathered per zone and material ---- */
  const _n = V(0, 0, 0), _p = V(0, 0, 0);
  class Kit {
    constructor() { this.z = {}; }
    add(zone, mat, geo, m) {
      if (m) geo.applyMatrix4(m); const g = geo.index ? geo.toNonIndexed() : geo, Z = (this.z[zone] ??= new Map()); let b = Z.get(mat); if (!b) Z.set(mat, b = { p: [], n: [], u: [] });
      const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv?.array; for (let i = 0; i < P.length; i++) { b.p.push(P[i]); b.n.push(N[i]); } for (let i = 0; i < P.length / 3 * 2; i++) b.u.push(U ? U[i] : 0);
    }
    at(zone, mat, geo, x, y, z, r = [0, 0, 0]) { this.add(zone, mat, geo, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(1, 1, 1))); }
    box(zone, mat, w, h, d, x, y, z, { r = 0, rot } = {}) { this.at(zone, mat, r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, rot); }
    cyl(zone, mat, r, h, x, y, z, ax = "y", seg = 18, r2 = r) { this.at(zone, mat, new THREE.CylinderGeometry(r2, r, h, seg), x, y, z, ax === "x" ? [0, 0, -PI / 2] : ax === "z" ? [PI / 2, 0, 0] : undefined); }
    tube(zone, mat, pts, r = 0.02, n = 12, seg = 7, closed = false) { this.add(zone, mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p)), closed, "catmullrom", 0.2), n, r, seg, closed)); }
    rod(zone, mat, a, b, r = 0.02, seg = 8) { const d = V(...b).sub(V(...a)), l = d.length(); this.add(zone, mat, new THREE.CylinderGeometry(r, r, l, seg), new THREE.Matrix4().compose(V(...a).addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); }
    // a surface through rows of points; faces away from its own middle (inv: towards it), smooth, or creased along each row
    grid(zone, mat, R, { uv, inv = false, crease = false, wrap = false } = {}) {
      if (crease) { for (let j = 0; j < R[0].length - (wrap ? 0 : 1); j++) this.grid(zone, mat, R.map(r => [r[j], r[(j + 1) % r.length]]), { inv, c: 1, mid: 1, uv: uv && ((i, k) => uv(i, j + k)) , ...{ about: Kit.mid(R) } }); return; }
      this.surf(zone, mat, R, uv, inv, wrap, Kit.mid(R));
    }
    static mid(R) { const c = V(0, 0, 0); let n = 0; for (const r of R) for (const p of r) { c.add(p); n++; } return c.multiplyScalar(1 / n); }
    surf(zone, mat, R, uv, inv, wrap, c) {
      const m = R[0].length + (wrap ? 1 : 0), p = [], u = [], I = []; R.forEach((r, i) => { for (let j = 0; j < m; j++) { const q = r[j % r.length]; p.push(q.x, q.y, q.z); u.push(...(uv ? uv(i, j) : [i / (R.length - 1), j / (m - 1)])); } });
      let s = 0; const A = V(0, 0, 0), B = V(0, 0, 0), C = V(0, 0, 0); for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + 1, d = a + m, e = d + 1; I.push(a, d, b, b, d, e); A.fromArray(p, a * 3); B.fromArray(p, d * 3).sub(A); C.fromArray(p, b * 3).sub(A); s += B.cross(C).dot(A.sub(c)); }
      if ((s < 0) !== inv) for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2)); g.setIndex(I); g.computeVertexNormals(); this.add(zone, mat, g);
    }
    // a body through sections along z: each [z, half width, bottom, top, squareness], rounded over the top (or all round)
    loft(zone, mat, secs, { x = 0, all = false, n = 22, caps = true } = {}) {
      const R = secs.map(([z, w, y0, y1, e = 0.45]) => { const o = []; for (let i = 0; i <= n; i++) { const a = all ? i / n * PI * 2 : i / n * PI, c = Math.cos(a), s = Math.sin(a), h = all ? (y1 - y0) / 2 : y1 - y0; o.push(V(x + w * Math.sign(c) * Math.abs(c) ** e, (all ? (y0 + y1) / 2 : y0) + h * Math.sign(s) * Math.abs(s) ** e, z)); } return o; });
      this.grid(zone, mat, R, { uv: (i, j) => [i, j / n * 3] }); if (caps) for (const r of [R[0], R[R.length - 1]]) { const c = Kit.mid([r]), P = r.map(p => [p, c]), o = Kit.mid(R); this.surf(zone, mat, P, null, false, false, o); }
    }
    // a side view (z, y) pushed out across the truck
    ext(zone, mat, pts, w, x = 0, bev = 0) { const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), g = new THREE.ExtrudeGeometry(s, { depth: w - bev * 2, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -(w - bev * 2) / 2).rotateY(-PI / 2); this.at(zone, mat, g, x, 0, 0); }
    plane(zone, mat, w, h, x, y, z, ry = 0, rx = 0) { const g = new THREE.PlaneGeometry(w, h); g.rotateX(rx); this.at(zone, mat, g, x, y, z, [0, ry, 0]); }
    meshes(zone, parent, off, cast = true) { for (const [mat, b] of this.z[zone] ?? []) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(b.u, 2)); if (off) g.translate(-off.x, -off.y, -off.z);
      g.userData.shared = true; const m = new THREE.Mesh(g, mat); m.castShadow = cast && mat !== Q.glass; m.receiveShadow = true; parent.add(m); } }
  }
  const both = f => { f(1); f(-1); };
  /* ---- wheels: a tyre with tread and a dished steel or polished rim; `twin` puts two side by side ---- */
  const WG = new Map();
  function wheelGeo(r, w, lug, twin) {
    const id = [r, w, lug, twin].join(); let q = WG.get(id); if (q) return q;
    const K = new Kit(), rr = r * 0.56, T = [[rr, -w / 2 + 0.02], [r * 0.8, -w / 2], [r * 0.95, -w / 2 + 0.012], [r, -w / 2 + 0.05]]; if (!lug) for (const g of [-0.22, 0, 0.22]) T.push([r, g * w - 0.012], [r - 0.014, g * w - 0.008], [r - 0.014, g * w + 0.008], [r, g * w + 0.012]); T.push([r, w / 2 - 0.05], [r * 0.95, w / 2 - 0.012], [r * 0.8, w / 2], [rr, w / 2 - 0.02]);
    const offs = twin ? [0, -(w + 0.05)] : [0], lathe = pts => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 32).rotateZ(-PI / 2);
    for (const o of offs) { const g = lathe(T); g.translate(o, 0, 0); K.add("t", X.rubber, g); if (lug) for (let i = 0; i < 26; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? 0.5 : 0)) / 26 * PI * 2, b = new THREE.BoxGeometry(w * 0.52, 0.045, r * 0.13); b.rotateY(s * 0.35); b.translate(s * w * 0.25, r + 0.004, 0); b.rotateX(a); b.translate(o, 0, 0); K.add("t", X.rubber, b); } }
    const f = w / 2 - 0.02, d = twin ? -0.13 : 0.03, P = [[rr + 0.012, f + 0.012], [rr - 0.02, f + 0.014], [rr - 0.045, f - 0.05], [rr * 0.78, f + d * 0.9], [rr * 0.5, f + d], [rr * 0.44, f + d + 0.02], [0.001, f + d + 0.03]]; K.add("r", X.rim, lathe(P));
    for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2, c = Math.cos(a), s = Math.sin(a), e = new THREE.CircleGeometry(rr * 0.115, 12).rotateY(PI / 2); e.translate(f + d * 0.95 + 0.012, c * rr * 0.68, s * rr * 0.68); K.add("t", X.rubber, e); const n = new THREE.CylinderGeometry(0.013, 0.016, 0.035, 6).rotateZ(-PI / 2); n.translate(f + d + 0.03, Math.cos(a + 0.3) * rr * 0.4, Math.sin(a + 0.3) * rr * 0.4); K.add("r", X.rim, n); }
    const h = new THREE.CylinderGeometry(rr * 0.2, rr * 0.25, twin ? 0.2 : 0.1, 18).rotateZ(-PI / 2); h.translate(f + d + (twin ? 0.08 : 0.06), 0, 0); K.add("r", X.rim, h);
    const g = new THREE.Group(); K.meshes("t", g); K.meshes("r", g); WG.set(id, q = g.children.map(m => m.geometry)); return q;
  }
  function wheelAt(g, sx, x, y, z, r, w, { lug = false, twin = false, steer = false, rim = X.rim, letter } = {}) {
    let p = g; if (steer) { p = dynamic(sub(g, sx * x, y, z)); p.name = "steer"; } const t = dynamic(steer ? sub(p) : sub(p, sx * x, y, z)); t.name = "wheel"; const f = new THREE.Group(); if (sx < 0) f.rotation.y = PI; t.add(f);
    wheelGeo(r, w, lug, twin).forEach((q, i) => { const m = new THREE.Mesh(q, i ? rim : X.rubber); m.castShadow = true; m.receiveShadow = true; f.add(m); });
    if (letter) { const m = new THREE.Mesh(LETTER.geo ??= (() => { const q = new THREE.RingGeometry(0.66, 0.88, 48, 1), p = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (Math.atan2(p.getY(i), p.getX(i)) / PI / 2 + 1.0001) % 1, Math.hypot(p.getX(i), p.getY(i)) > 0.77 ? 1 : 0); for (let i = 0; i < 49; i++) { u.setX(i, i / 48); u.setX(i + 49, i / 48); } return q.rotateY(PI / 2); })(), LETTER.mat); m.scale.setScalar(r); m.scale.x = 1; m.position.x = w / 2 + 0.004; f.add(m); }
  }
  const LETTER = (() => { const [c, x] = cv(1024, 64); x.clearRect(0, 0, 1024, 64); x.fillStyle = "#f4f4f4"; x.font = "900 50px Arial Black, Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.save(); x.translate(1024, 0); x.scale(-1, 1); x.fillText("RIDGE GRIP", 256, 34, 330); x.fillText("RIDGE GRIP", 768, 34, 330); x.restore(); return { mat: S(0xffffff, 0.8, 0, 0.1, { map: ctex(c), alphaTest: 0.5 }) }; })();
  // words on a side, a door or a header board
  const TXT = new Map(), txt = (t, fg = "#fff", bg = null, k = 6, font = "900 92px Arial Black, Arial") => { const id = t + fg + bg + k; let m = TXT.get(id); if (!m) { const [c, x] = cv(1024, Math.round(1024 / k)); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, 1024, 1024); } x.fillStyle = fg; x.font = font; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, 512, 512 / k + 4, 980); TXT.set(id, m = S(0xffffff, 0.45, 0.05, 0.35, { map: ctex(c), alphaTest: bg ? 0 : 0.4 })); } return m; };

  /* ---- the cab shell ---- */
  const round = (pts, r) => { const o = [], n = pts.length; for (let i = 0; i < n; i++) { const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ka = Math.min(0.45, r / la), kb = Math.min(0.45, r / lb), A = [mix(p[0], a[0], ka), mix(p[1], a[1], ka)], B = [mix(p[0], b[0], kb), mix(p[1], b[1], kb)];
    for (let t = 0; t <= 5; t++) { const s = t / 5; o.push([(1 - s) ** 2 * A[0] + 2 * s * (1 - s) * p[0] + s * s * B[0], (1 - s) ** 2 * A[1] + 2 * s * (1 - s) * p[1] + s * s * B[1]]); } const C = [mix(b[0], p[0], Math.min(0.45, r / lb)), mix(b[1], p[1], Math.min(0.45, r / lb))]; for (let t = 1; t < 7; t++) o.push([mix(B[0], C[0], t / 7), mix(B[1], C[1], t / 7)]); } return o; };
  function Shell(o) {
    const zf = lerpKeys(o.zf), hw = typeof o.hw === "number" ? () => o.hw : lerpKeys(o.hw), rf = o.r ?? 0.3, bow = o.bow ?? 0.08, A0 = hw(o.yT) - rf, C0 = A0 + rf * PI / 2, zS = y => zf(y) - bow - rf, U = C0 + Math.max(...o.zf.map(k => k[1])) - bow - rf - o.zb;
    const P = (u, y, off = 0) => { const s = u < 0 ? -1 : 1, a = Math.abs(u), h = hw(y); if (a <= A0) { const x = a / A0 * (h - rf); return V(s * x, y, zf(y) - bow * (x / (h - rf)) ** 2 + off); } if (a < C0) { const t = (a - A0) / rf; return V(s * (h - rf + Math.sin(t) * (rf + off)), y, zS(y) + Math.cos(t) * (rf + off)); } return V(s * (h + off), y, zS(y) - (a - C0)); };
    const us = (z, y) => C0 + zS(y) - z, side = p => p.map(([z, y]) => [us(z, y), y]);          // (side view z, y -> u, y)
    return { o, P, us, side, hw, zf, zS, A0, C0, U };
  }
  const K256 = 256;
  // the shell's skin: painted canvas, windows and doorways cut out; then the doors, the glass, the rubbers and the lining
  function skin(k, g, B, { win, door, winD, sideWin = [], paint, liner, noDoorR = false }) {
    const { o, P, U } = B, D = round(B.side(door), 0.07), WD = round(B.side(winD), o.wr ?? 0.09), WS = round(win.map(([x, y]) => [x, y]), o.wrF ?? 0.1), SW = sideWin.map(q => round(B.side(q), 0.08)), dz = Math.max(...door.map(p => p[0]));
    const u0 = Math.min(...D.map(p => p[0])) - 0.03, u1 = Math.max(...D.map(p => p[0])) + 0.03, H = o.yT - o.yB, W = U + 0.06 + (u1 - u0), off = U + 0.05 - u0, [cA, a] = cv(Math.ceil(W * K256), Math.ceil(H * K256)), [cB, b] = cv(cA.width, cA.height), X2 = u => u * K256, Y2 = y => (o.yT - y) * K256;
    const path = (x, p) => { x.beginPath(); p.forEach(([u, y], i) => i ? x.lineTo(X2(u), Y2(y)) : x.moveTo(X2(u), Y2(y))); x.closePath(); }, line = (p, w = 0.012, c = "#0b0c0e") => { a.strokeStyle = c; a.lineWidth = w * K256; a.beginPath(); p.forEach(([u, y], i) => i ? a.lineTo(X2(u), Y2(y)) : a.moveTo(X2(u), Y2(y))); a.stroke(); }, fill = (p, c) => { a.fillStyle = c; path(a, p); a.fill(); };
    a.fillStyle = "#fff"; a.fillRect(0, 0, cA.width, cA.height); paint?.({ line, fill, side: B.side, us: B.us, a, X2, Y2 }); line([...D, D[0]], 0.014);
    const punch = (x, p) => { x.globalCompositeOperation = "destination-out"; path(x, p); x.fill(); x.globalCompositeOperation = "source-over"; };
    b.drawImage(cA, 0, 0); punch(b, D); punch(b, WS.map(q => q)); for (const w of SW) punch(b, w);
    b.clearRect(X2(U + 0.03), 0, cA.width, cA.height); b.save(); b.translate(X2(off), 0); path(b, D); b.clip(); b.drawImage(cA, 0, 0); punch(b, WD); b.restore();
    const map = ctex(cB), uv = (u, y, s = 0) => [(Math.abs(u) + s) / W, 1 - cl((o.yT - y) / H, 0.004, 1)], cols = []; for (let i = 0; i <= 10; i++) cols.push([0, i / 10]); for (let i = 1; i <= 7; i++) cols.push([1, i / 7]); for (let i = 1; i <= 20; i++) cols.push([2, i / 20]);
    const uAt = ([s, t], y) => s === 0 ? t * B.A0 : s === 1 ? mix(B.A0, B.C0, t) : mix(B.C0, B.us(o.zb, y), t), ny = 34, rr = o.rr ?? 0.16;
    for (const s of [1, -1]) {
      const R = [], RU = []; for (let j = 0; j <= ny; j++) { const y = mix(o.yB, o.yT, j / ny), r = [], q = []; for (const c of cols) { const u = uAt(c, y); r.push(P(s * u, y)); q.push(uv(u, y)); } R.push(r); RU.push(q); }
      k.surf("g", Q.PAINT, R, (i, j) => RU[i][j], false, false, V(0, mix(o.yB, o.yT, 0.5), mix(o.zb, B.zf(o.yB), 0.5)));
      const L = []; for (let j = 0; j <= ny; j++) { const y = mix(o.yB, o.yT, j / ny); L.push(cols.map(c => P(s * uAt(c, y), y, -0.05))); } k.surf("near", LINER, L, (i, j) => RU[i][j], true, false, V(0, mix(o.yB, o.yT, 0.5), mix(o.zb, B.zf(o.yB), 0.5)));
      // the roof: rounded over, then closed to the middle
      const T = []; for (let j = 0; j <= 9; j++) { const e = Math.min(1, j / 5) * PI / 2, i = rr * (1 - Math.cos(e)), y = o.yT + (o.rh ?? rr) * Math.sin(e), c = j > 5 ? (j - 5) / 4 : 0; T.push(cols.map(q => { const p = P(s * uAt(q, o.yT), o.yT); p.x = s * Math.max(0, Math.abs(p.x) - i); p.z = Math.max(o.zb, p.z - (q[0] < 2 ? i * (q[0] ? Math.cos(q[1] * PI / 2) : 1) : 0)); p.x *= 1 - c; p.y = y + (1 - (1 - c) ** 2) * (o.crown ?? 0.03); return p; })); } k.surf("g", Q.PAINT, T, () => [0.002, 0.999], false, false, V(0, o.yB, mix(o.zb, B.zf(o.yT), 0.5)));
      // the door: the same surface over the doorway, its lining, edges and glass
      const zone = s > 0 ? "door" : "g", zn = s > 0 ? "doornear" : "near", zg = s > 0 ? "doorglass" : "glass", M = Kit.mid(R), ya = Math.min(...D.map(p => p[1])) - 0.02, yb = Math.min(o.yT, Math.max(...D.map(p => p[1])) + 0.02), DR = [], DL = [], DU = [];
      for (let j = 0; j <= 18; j++) { const y = mix(ya, yb, j / 18), r = [], l = [], q = []; for (let i = 0; i <= 14; i++) { const u = mix(u0, u1, i / 14); r.push(P(s * u, y)); l.push(P(s * u, y, -0.06)); q.push(uv(u, y, off)); } DR.push(r); DL.push(l); DU.push(q); }
      k.surf(zone, Q.PAINT, DR, (i, j) => DU[i][j], false, false, M); k.surf(zn, LINER, DL, (i, j) => DU[i][j], true, false, M);
      const ins = (p, d) => { const c = [0, 0]; for (const q of p) { c[0] += q[0] / p.length; c[1] += q[1] / p.length; } return p.map(q => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]); return [q[0] + (c[0] - q[0]) * d / l, q[1] + (c[1] - q[1]) * d / l]; }); }, rim = (zo, m, p, a, b) => { const q = [...p, p[0]]; k.surf(zo, m, q.map(([u, y]) => [P(s * u, y, a), P(s * u, y, b)]), null, false, false, Kit.mid(p.map(([u, y]) => [P(s * u, y)]))); };
      rim(zone, X.plastic, ins(D, 0.008), 0, -0.06); rim("g", X.plastic, D, 0, -0.09);
      const pane = (zo, p, q = 0.02) => { const a0 = Math.min(...p.map(v => v[0])) - q, a1 = Math.max(...p.map(v => v[0])) + q, b0 = Math.min(...p.map(v => v[1])) - q, b1 = Math.max(...p.map(v => v[1])) + q, G = []; for (let j = 0; j <= 8; j++) G.push([...Array(9)].map((_, i) => P(s * mix(a0, a1, i / 8), mix(b0, b1, j / 8), -0.022))); k.surf(zo, Q.glass, G, null, false, false, M); }, gask = (zo, p) => k.tube(zo, Q.black, p.map(([u, y]) => P(s * u, y, 0.002)), 0.013, p.length, 5, true);
      pane(zg, WD); gask(zone, WD); for (const w of SW) { pane("glass", w); gask("g", w); } if (s > 0) { const G = [], x1 = Math.max(...WS.map(v => v[0])) + 0.02, b0 = Math.min(...WS.map(v => v[1])) - 0.02, b1 = Math.max(...WS.map(v => v[1])) + 0.02; for (let j = 0; j <= 10; j++) G.push([...Array(25)].map((_, i) => P(mix(-x1, x1, i / 24), mix(b0, b1, j / 10), -0.022))); k.surf("glass", Q.glass, G, null, false, false, M); const f = WS.filter(p => p[0] >= 0); k.tube("g", Q.black, [...f, ...f.map(([u, y]) => [-u, y]).reverse()].map(([u, y]) => P(u, y, 0.003)), 0.017, 90, 5, true); }
      // handles, inside and out; the door card's armrest, pocket and grab bar
      const zh = Math.min(...door.map(p => p[0])) + 0.2, yh = Math.min(...winD.map(p => p[1])) - 0.17, x = B.hw(yh); k.box(zone, Q.black, 0.03, 0.09, 0.22, s * x, yh - 0.045, zh, { r: 0.012 }); k.box(zone, o.handle ?? Q.black, 0.045, 0.03, 0.18, s * (x + 0.02), yh, zh, { r: 0.012 });
      const zc = (Math.min(...door.map(p => p[0])) + dz) / 2; k.box(zn, X.dash, 0.1, 0.07, 0.5, s * (x - 0.11), yh - 0.1, zc, { r: 0.03 }); k.box(zn, X.dash2, 0.05, 0.3, 0.62, s * (x - 0.085), yh - 0.52, zc, { r: 0.02 }); k.tube(zn, Q.satin, [V(s * (x - 0.07), yh + 0.03, zc + 0.28), V(s * (x - 0.13), yh + 0.08, zc + 0.16), V(s * (x - 0.13), yh + 0.08, zc), V(s * (x - 0.07), yh + 0.03, zc - 0.12)], 0.013, 14); k.box(zn, Q.satin, 0.02, 0.03, 0.12, s * (x - 0.07), yh + 0.05, zc + 0.36, { r: 0.008 });
    }
    // the back wall and the floor
    const y0 = o.yB, zb = o.zb, h = B.hw(y0 + 0.5); k.box("g", Q.PAINT2, h * 2 - 0.02, o.yT + rr * 0.7 - y0, 0.03, 0, y0, zb + 0.005); k.box("near", liner, h * 2 - 0.1, o.yT - y0, 0.02, 0, y0, zb + 0.05); k.box("g", X.frame, h * 2 - 0.04, 0.06, B.zf(y0) - zb - 0.35, 0, y0, (B.zf(y0) + zb) / 2 - 0.12); k.box("near", X.rubmat, h * 2 - 0.12, 0.02, B.zf(y0) - zb - 0.35, 0, y0 + 0.06, (B.zf(y0) + zb) / 2 - 0.12); k.box("near", liner, h * 2 - 0.12, 0.02, B.zf(o.yT) - zb - 0.25, 0, o.yT + 0.0, (B.zf(o.yT) + zb) / 2 - 0.05);
    return { map, hinge: V(B.hw(1.6), 0, dz) };
  }
  const LINER = S(0xffffff, 0.92, 0, 0.08);                                // (stand-in: every design gets its own lining with the shell's cut-outs)
//@CAB@
//@BODIES@
  const API = { make, dress, X, LIT, Kit, PROTO, DESIGNS, txt, env, paintMat, wheelAt, cv, ctex };
  return API;
})();
//@WRAP@
/* ==== TRUCKS END ==== */
