/* ==== GROW START ==== (made from tools/nature by install.mjs: don't edit it in the page)
   The trees, grown: trunks with flared roots and curved, forking limbs (smooth tubes in scanned bark), crowns of leafy twigs all over the
   boughs, leaves that glow when the sun is behind them. treeKit() makes the same seven kinds as forestKit (0 conifer, 1 broadleaf,
   2 poplar, 3 oak, 4 birch, 5 bush, 6 palm), each about as tall as before. geometry.userData.low is the trunk seen from afar. */
const GROW = {};
function treeKit() {
  const old = forestKit(), v = (x, y, z) => new THREE.Vector3(x, y, z); let sd = 77; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + r() * (b - a);
  // ---- a leafy twig: a stem, side twigs, leaves in pairs along them, darker ones behind ----
  const cv = document.createElement("canvas"); cv.width = cv.height = 512; const x = cv.getContext("2d"); x.lineCap = "round";
  const leaf = (px, py, a, L, l, warm) => { x.save(); x.translate(px, py); x.rotate(a); const W = L * 0.30; x.fillStyle = `rgb(${(l * 0.80 + warm) | 0},${l * 0.94 | 0},${(l * 0.50) | 0})`; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(L * 0.25, -W * 1.25, L * 0.7, -W, L, 0); x.bezierCurveTo(L * 0.7, W, L * 0.25, W * 1.25, 0, 0); x.fill();
    x.fillStyle = "rgba(255,255,210,0.13)"; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(L * 0.25, -W * 1.25, L * 0.7, -W, L, 0); x.fill(); x.strokeStyle = "rgba(225,235,165,0.4)"; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 0); x.lineTo(L * 0.92, 0); x.stroke(); x.restore(); };
  for (const [n, lo, hi, D] of [[460, 46, 78, 205], [0, 92, 178, 0]]) {
    for (let k = 0; k < n; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * D; leaf(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, r() * 6.283, rr(20, 30), rr(lo, hi), 0); }
    if (n) continue;
    for (let t = 0; t < 17; t++) { const s = t / 16, sg = t % 2 ? 1 : -1, bx = 256 + Math.sin(s * 5) * 14, by = 500 - s * 400, a = -Math.PI / 2 + sg * rr(0.55, 1.15) * (1 - s * 0.6), L = (190 - 90 * Math.abs(s - 0.35)) * rr(0.75, 1.1), ux = Math.cos(a), uy = Math.sin(a);
      x.strokeStyle = "rgb(84,66,46)"; x.lineWidth = 3; x.beginPath(); x.moveTo(256 + Math.sin(Math.max(0, s - 0.06) * 5) * 14, by + 24); x.lineTo(bx, by); x.lineTo(bx + ux * L, by + uy * L); x.stroke();
      for (let q = 18; q < L; q += rr(6, 13)) for (const g of [-1, 1]) { if (r() < 0.12) continue; const l = Math.min(230, rr(lo, hi) + (300 - by) * 0.09); leaf(bx + ux * q + rr(-5, 5), by + uy * q + rr(-5, 5), a + g * rr(0.15, 1.6), rr(14, 29), l * rr(0.8, 1.1), r() < 0.13 ? 34 : 4); } leaf(bx + ux * L, by + uy * L, a, 26, rr(120, 185), 6); }
  }
  const leafT = new THREE.CanvasTexture(cv); leafT.colorSpace = THREE.SRGBColorSpace; leafT.anisotropy = 4;
  // (the sun through a leaf: the brighter the more nearly you look into it)
  const glow = m => { const f = m.onBeforeCompile; m.customProgramCacheKey = () => "tree-foliage2"; m.onBeforeCompile = sh => { f(sh); sh.fragmentShader = sh.fragmentShader.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
  { float bk = max( 0.0, -dot( normalize( vViewPosition ), directionalLights[ 0 ].direction ) ); reflectedLight.directDiffuse += diffuseColor.rgb * vec3( 1.05, 1.1, 0.55 ) * directionalLights[ 0 ].color * ( 0.05 + 0.34 * bk * bk * bk ); }
#endif`); }; return m; };
  const leaves = glow(old.kinds[1].leafMat), needles = glow(old.kinds[0].leafMat); leaves.map = leafT; leaves.alphaTest = 0.4; const fronds = old.kinds[6].leafMat;
  const wood = (k, was, col) => { const p = LANDS.pics[k]; return p ? std(col, { roughness: 0.95, metalness: 0, map: p[0], normalMap: p[1], normalScale: new THREE.Vector2(1.6, 1.6) }) : was; };
  const bark = wood("bark", old.kinds[1].woodMat, 0xc9bfb2), pine = wood("pine", old.kinds[0].woodMat, 0xb8a698), palmB = wood("palm", old.kinds[6].woodMat, 0xc9bca8);
  // ---- a limb: a smooth tube through the points P, from r0 to r1 thick; flare: how much wider at the root, with buttresses ----
  const tube = (out, P, r0, r1, sides, steps, flare = 0) => {
    const C = new THREE.CatmullRomCurve3(P), len = C.getLength(), pos = [], nor = [], uv = [], ix = [], N = v(0, 0, 0), B = v(0, 0, 0), T = v(0, 0, 0), up = Math.abs(P[1].y - P[0].y) > 0.7 * P[0].distanceTo(P[1]) ? v(1, 0, 0) : v(0, 1, 0), ru = Math.max(1, Math.round(r0 * 6.283 / 1.1));
    for (let i = 0; i <= steps; i++) { const s = i / steps, c = C.getPoint(s), R = r0 + (r1 - r0) * Math.pow(s, 0.8); C.getTangent(s, T); N.crossVectors(up, T).normalize(); B.crossVectors(T, N);
      for (let j = 0; j <= sides; j++) { const a = j / sides * 6.283185, fl = 1 + flare * Math.exp(-s * len * 1.7) * (0.65 + 0.55 * Math.cos(a * 5 + 1)), w = R * fl, nx = N.x * Math.cos(a) + B.x * Math.sin(a), ny = N.y * Math.cos(a) + B.y * Math.sin(a), nz = N.z * Math.cos(a) + B.z * Math.sin(a); pos.push(c.x + nx * w, c.y + ny * w, c.z + nz * w); nor.push(nx, ny, nz); uv.push(j / sides * ru, s * len / 1.3); } }
    for (let i = 0; i < steps; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); out.push(g); return C;
  };
  const shade = (g, c, lift) => { const p = g.attributes.position, n = g.attributes.normal, q = v(0, 0, 0); for (let j = 0; j < p.count; j++) { q.set(p.getX(j) - c.x, p.getY(j) - c.y + lift, p.getZ(j) - c.z).normalize(); n.setXYZ(j, q.x, q.y, q.z); } };
  const twigs = (L, c, rad, n, size, mid) => { for (let k = 0; k < n; k++) { const g = new THREE.PlaneGeometry(size, size), s = rr(0.8, 1.2); g.scale(s, s, s); g.rotateX(rr(-1.3, 1.3)); g.rotateZ(rr(-1, 1)); g.rotateY(r() * 6.283); const a = r() * 6.283, u = r() * 2 - 1, d = rad * Math.cbrt(r()), h = Math.sqrt(1 - u * u); g.translate(c.x + Math.cos(a) * h * d, c.y + u * d * 0.75, c.z + Math.sin(a) * h * d); shade(g, mid, 0.5); L.push(g); } };
  const kind = (build, leafMat, woodMat) => { const W = [], L = [], F = []; build(W, L, F); const w = mergeGeometries(W); if (F.length) w.userData.low = mergeGeometries(F).toNonIndexed(); return { wood: w, leaf: mergeGeometries(L), leafMat, woodMat }; };
  // ---- a broad crown: `boughs` limbs curving up and out of a trunk `h` high, each forking twice; twigs sit on every fork and along the limbs ----
  const crown = o => (W, L, F) => {
    const lean = v(rr(-0.25, 0.25), o.h, rr(-0.25, 0.25)), mid = v(0, o.top * 0.62, 0);
    tube(W, [v(0, -0.25, 0), v(lean.x * 0.1, o.h * 0.45, lean.z * 0.9), lean], o.r, o.r * 0.72, 10, 5, 0.75); tube(F, [v(0, -0.2, 0), v(0, o.h * 0.5, 0), lean], o.r * 1.15, o.r * 0.75, 5, 2);
    for (let k = 0; k < o.roots; k++) { const a = k * 6.283 / o.roots + rr(-0.3, 0.3), l = o.r * rr(2.2, 3.6), c = Math.cos(a), s = Math.sin(a); tube(W, [v(c * o.r * 0.5, o.r * rr(1.3, 2.1), s * o.r * 0.5), v(c * o.r * 1.25, o.r * 0.55, s * o.r * 1.25), v(c * l, -0.12, s * l)], o.r * 0.42, o.r * 0.1, 4, 2); }
    for (let k = 0; k < o.boughs; k++) { const lead = k === 0, a = k * 2.399 + rr(-0.3, 0.3), out = lead ? 0.5 : o.wide * rr(0.72, 1.05), rise = lead ? o.top - o.h - 0.5 : (o.top - o.h) * rr(0.32, 0.78), s = v(lean.x, lean.y - (lead ? 0.1 : rr(0, 0.35) * o.h * 0.6), lean.z);
      const at = (d, y, da = 0) => v(s.x + Math.cos(a + da) * d, s.y + y, s.z + Math.sin(a + da) * d), P = [s, at(out * 0.3, rise * 0.42, rr(-0.2, 0.2)), at(out * 0.68, rise * 0.74, rr(-0.25, 0.25)), at(out, rise)], q = lead ? 0.62 : 0.46;
      const C = tube(W, P, o.r * q, o.r * 0.1, 5, 3); tube(F, [P[0], P[2], P[3]], o.r * q, o.r * 0.12, 3, 2);
      twigs(L, P[3], o.puff, o.n, o.size, mid);
      for (let j = 0; j < o.forks; j++) { const t = 0.34 + 0.56 * (j + r() * 0.5) / o.forks, b = C.getPoint(t), sg = j % 2 ? 1 : -1, fa = a + sg * rr(0.55, 1.15), fl = o.wide * rr(0.3, 0.5) * (1.15 - t * 0.5), e = v(b.x + Math.cos(fa) * fl, b.y + rr(0.25, 0.9) * fl * o.up, b.z + Math.sin(fa) * fl);
        tube(W, [b, v((b.x + e.x) / 2, (b.y + e.y) / 2 + fl * 0.13, (b.z + e.z) / 2), e], o.r * 0.17, o.r * 0.04, 3, 2); twigs(L, e, o.puff * 0.9, o.n, o.size, mid); } }
  };
  const conifer = kind((W, L, F) => {
    tube(W, [v(0, -0.2, 0), v(0.06, 4, 0.03), v(-0.04, 8, 0), v(0, 11.2, 0)], 0.33, 0.03, 8, 6, 0.5); tube(F, [v(0, -0.2, 0), v(0, 5, 0), v(0, 11, 0)], 0.36, 0.04, 4, 2);
    for (let y = 2.05, i = 0; y < 10.9; y += 0.56 + 0.22 * (1 - y / 11), i++) { const f = (y - 1.3) / 9.6, full = (3.0 * Math.pow(1 - f, 0.85) + 0.32) * (i % 3 === 1 ? 0.8 : 1), n = f > 0.7 ? 4 : 5, mid = v(0, y + 0.3, 0);
      for (let k = 0; k < n; k++) { if (r() < 0.07 && f < 0.7) continue; const a = k * 6.283 / n + i * 0.73 + rr(-0.25, 0.25), len = full * rr(0.72, 1.12), droop = 0.1 + (1 - f) * 0.32 + rr(-0.08, 0.1);
        for (const tw of [-0.45, 0.45]) { const g = new THREE.PlaneGeometry(len * 0.74, len), p = g.attributes.position; g.translate(0, len / 2, 0); g.rotateY(tw); for (let j = 0; j < p.count; j++) if (p.getY(j) > len * 0.5) p.setZ(j, p.getZ(j) + len * 0.12); g.rotateX(-Math.PI / 2 - droop); g.rotateY(-a - Math.PI / 2); g.translate(0, y, 0); shade(g, mid, len * 0.45); L.push(g); }
        if (f < 0.55 && k % 2 === 0 && i % 2 === 0) tube(W, [v(0, y + 0.05, 0), v(Math.cos(a) * len * 0.4, y - len * 0.4 * droop, Math.sin(a) * len * 0.4), v(Math.cos(a) * len * 0.8, y - len * 0.75 * droop, Math.sin(a) * len * 0.8)], 0.055, 0.012, 3, 2); } }
    for (let k = 0; k < 3; k++) { const g = new THREE.PlaneGeometry(0.5, 1); g.translate(0, 0.5, 0); g.rotateY(k * 1.05); g.translate(0, 10.5, 0); shade(g, v(0, 10, 0), 0.4); L.push(g); }
  }, needles, pine);
  const broad = kind(crown({ h: 4.9, r: 0.47, boughs: 8, wide: 3.9, top: 13.4, forks: 3, up: 0.8, puff: 1.35, n: 4, size: 2.9, roots: 5 }), leaves, bark);
  const oak = kind(crown({ h: 3.9, r: 0.76, boughs: 8, wide: 5.8, top: 12.2, forks: 4, up: 0.6, puff: 1.65, n: 3, size: 3.45, roots: 7 }), leaves, bark);
  const poplar = kind((W, L, F) => { tube(W, [v(0, -0.2, 0), v(0.08, 5, 0), v(0, 11, 0)], 0.28, 0.03, 9, 7, 0.5); tube(F, [v(0, -0.2, 0), v(0, 5, 0), v(0, 10.5, 0)], 0.3, 0.05, 4, 2);
    for (let y = 1.9, k = 0; y < 11; y += 0.36, k++) { const f = Math.max(0, y - 6.5) / 5, d = 0.85 * (1 - f * f) * Math.min(1, (y - 0.8) / 2) + 0.12, a = k * 2.4, t = v(Math.cos(a) * d, y + 0.7, Math.sin(a) * d); if (k % 2) tube(W, [v(0, y - 0.3, 0), v(t.x * 0.6, y + 0.1, t.z * 0.6), t], 0.05, 0.012, 4, 2); twigs(L, t, 0.42, 3, 1.6, v(0, y, 0)); } }, leaves, bark);
  const birch = kind((W, L, F) => { const T = tube(W, [v(0, -0.2, 0), v(0.2, 3, 0.05), v(0.1, 6.5, -0.05), v(0.35, 9.8, 0.1)], 0.18, 0.025, 9, 8, 0.35); tube(F, [v(0, -0.2, 0), v(0.2, 5, 0), v(0.35, 9.6, 0.1)], 0.2, 0.05, 4, 2);
    for (let k = 0; k < 15; k++) { const s = 0.3 + k * 0.045, b = T.getPoint(s), a = k * 2.4, d = 1.75 * (1.15 - s) * rr(0.8, 1.2) + 0.25, m = v(b.x + Math.cos(a) * d * 0.55, b.y + 0.75, b.z + Math.sin(a) * d * 0.55), e = v(b.x + Math.cos(a) * d, b.y + 0.7, b.z + Math.sin(a) * d); tube(W, [b, m, e], 0.045, 0.01, 4, 3); twigs(L, m, 0.45, 2, 1.2, v(0.2, 6, 0)); twigs(L, v(e.x, e.y - 0.25, e.z), 0.55, 3, 1.4, v(0.2, 6, 0)); } twigs(L, v(0.35, 9.8, 0.1), 0.5, 6, 1.0, v(0.2, 6, 0)); }, leaves, old.kinds[4].woodMat);
  const bush = kind((W, L) => { for (let k = 0; k < 7; k++) { const a = k * 2.4, d = rr(0.35, 0.8), e = v(Math.cos(a) * d, rr(0.55, 1.05), Math.sin(a) * d); tube(W, [v(0, -0.1, 0), v(e.x * 0.35, e.y * 0.6, e.z * 0.35), e], 0.035, 0.01, 4, 2); twigs(L, e, 0.42, 3, 1.15, v(0, 0.15, 0)); } }, leaves, bark);
  const pw = []; { tube(pw, [v(0, -0.3, 0), v(0.35, 2.8, 0), v(0.95, 5.6, 0), v(1.6, 8.25, 0)], 0.25, 0.14, 10, 9, 0.5); } const palm = { wood: mergeGeometries(pw), leaf: old.kinds[6].leaf, leafMat: fronds, woodMat: palmB }; { const f = []; tube(f, [v(0, -0.3, 0), v(0.65, 4.2, 0), v(1.6, 8.25, 0)], 0.27, 0.15, 4, 2); palm.wood.userData.low = f[0].toNonIndexed(); }
  const tall = (K, f, w = 1) => { for (const g of [K.wood, K.leaf, K.wood.userData.low]) if (g) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * w, p.getY(i) > 0 ? p.getY(i) * f : p.getY(i), p.getZ(i) * w); g.computeBoundingSphere(); g.boundingBox = null; } };
  tall(conifer, 1.75, 1.22); tall(poplar, 1.6, 1.15); tall(birch, 1.5, 1.2);
  { palm.leaf = palm.leaf.clone().translate(0, -8.25, 0).scale(1.18, 1.18, 1.18).translate(0, 11.8, 0); palm.leaf.translate(1.6 - 1.6 * 1.18, 0, 0); for (const g of [palm.wood, palm.wood.userData.low]) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) * 11.8 / 8.25); g.computeBoundingSphere(); } }
  return { kinds: [conifer, broad, poplar, oak, birch, bush, palm] };
}
// whole woods: `open` says where a tree may stand, `line` up to what height. Close enough together for their crowns to meet, thinner towards the edge.
GROW.woods = (open, line) => {
  let s = 4711; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; let n = 0;
  for (let w = 0, tries = 0; w < 120 && tries < 900; tries++) { const W = w % 3 ? 2 * CORE * 0.93 : 2150, x = (r() - 0.5) * W, z = (r() - 0.5) * W, R = 38 + r() * 62; if (!open(x, z)) continue; const h = terrainHeight(x, z); if (h > line(x, z) - 8) continue; w++; const far = x * x + z * z > 270400;      // (none in the open valley round the factory: it made the world look small)
    const hi = h > 30 || Math.max(Math.abs(x), Math.abs(z)) > 1700, pines = r() < (hi ? 0.8 : 0.35), m = Math.min(105, Math.round(R * R * 3.14 / 78));
    for (let i = 0; i < m; i++) { const a = r() * 6.283, d = R * Math.pow(r(), 0.62) * (0.8 + 0.2 * Math.sin(a * 3 + w)), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, q = r(), sc = 0.75 + r() * 0.75; if (!open(px, pz)) continue; const y = terrainHeight(px, pz); if (y > line(px, pz)) continue;
      const k = pines ? (q < 0.86 ? 0 : 4) : q < 0.5 ? 1 : q < 0.68 ? 3 : q < 0.86 ? 4 : 0; if (far) TREES.plant(px, y - 0.15, pz, k, sc, null); if (far) addPost(px, pz, (k === 3 ? 0.6 : k === 4 ? 0.3 : 0.45) * sc); n += far;
      if (r() < 0.45) { const bx = px + (r() - 0.5) * 7, bz = pz + (r() - 0.5) * 7; if (far && open(bx, bz)) TREES.plant(bx, terrainHeight(bx, bz) - 0.1, bz, 5, 0.6 + r() * 0.8, null); } } }
  GROW.n = n;
};
/* ==== GROW END ==== */
