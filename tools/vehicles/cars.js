/* ==== CARS START ==== (made from tools/vehicles/cars.js + cabin.js by node tools/vehicles/build-cars.mjs: edit those, not this)
   Every car's body is one smooth surface F(u, v): u runs round the car from the middle of the nose to the middle of the
   tail, v from the sill up the side, over the shoulder and across the top to the centre line. Lamps, grilles, shut lines,
   trim and the doors are all cut from or laid on that surface: you give them in plain views ("f" front x,y / "s" side z,y /
   "t" top x,z / "r" rear x,y) and find() turns those into u, v. The paint's map holds shut lines, black trim and
   liveries (white = paint), its alpha the openings. Each kind of car is built once (PROTO); the rest share its geometry. */
const CARKIT = (() => {
  const PI = Math.PI, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, sp = (x, e) => Math.sign(x) * Math.abs(x) ** e;
  // a smooth curve through keys [[x, y], ...] (monotone cubic, so it never overshoots)
  function keys(k) {
    k = [...k].sort((a, b) => a[0] - b[0]).filter((p, i, a) => !i || p[0] - a[i - 1][0] > 1e-3); const n = k.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((k[i + 1][1] - k[i][1]) / (k[i + 1][0] - k[i][0]));
    for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
    return x => {
      if (x <= k[0][0]) return k[0][1]; if (x >= k[n - 1][0]) return k[n - 1][1];
      let i = 0; while (x > k[i + 1][0]) i++;
      const h = k[i + 1][0] - k[i][0], t = (x - k[i][0]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * k[i + 1][1] + (t3 - t2) * h * m[i + 1];
    };
  }
  /* ---- materials ---- */
  // what the paint, chrome and glass reflect: a clear sky with a sun and long soft clouds over dark ground (bright beyond
  // white where it should be, so highlights stay crisp)
  const ENV = (() => {
    const W = 512, H = 256, d = new Float32Array(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const e = ((y + 0.5) / H - 0.5) * PI, az = (x / W) * PI * 2, i = (y * W + x) * 4;
      let c;
      if (e > 0) {
        const h = Math.exp(-e * 3.2), g = 0.35 + 0.9 * h; c = [0.42 * g + 0.5 * h, 0.62 * g + 0.42 * h, 0.95 * g + 0.25 * h];
        const w = Math.sin(az * 2 + 1.3 * Math.sin(e * 7)) * 0.5 + Math.sin(az * 5 + e * 13) * 0.22, cloud = sm(0.12, 0.5, w * Math.sin(cl(e * 1.7) * PI)); c = c.map(v => mix(v, 1.55, cloud * 0.75));
        const ridge = 0.05 + 0.025 * Math.sin(az * 3) + 0.018 * Math.sin(az * 11 + 1) + 0.01 * Math.sin(az * 29); if (e < ridge) c = [0.09, 0.105, 0.085];
      } else { const g = 0.1 + 0.13 * Math.exp(e * 7); c = [g * 1.02, g, g * 0.95]; }
      const a = Math.acos(cl(Math.cos(e) * Math.cos(0.8) * Math.cos(az - 1.1) + Math.sin(e) * Math.sin(0.8), -1, 1)); if (e > 0) { const s = Math.exp(-((a / 0.09) ** 2)) * 26 + Math.exp(-a * 5) * 0.8; c = c.map((v, k) => v + s * [1, 0.95, 0.85][k]); }
      d.set([c[0], c[1], c[2], 1], i);
    }
    const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  })();
  const LIT = [];                                                    // everything that reflects ENV, dimmed as night falls
  const env = (m, k) => { m.envMap = ENV; m.envMapIntensity = k; m.userData.ek = k; LIT.push(m); return m; };
  const S = (color, roughness, metalness, k = 0.5, x = {}) => env(new THREE.MeshStandardMaterial({ color, roughness, metalness, ...x }), k);
  const canvas = (w, h = w) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext?.("2d")]; };
  const ctex = (c, o = {}) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return Object.assign(t, o); };
  const tile = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping };
  const honey = (() => { const [c, x] = canvas(128, 112); if (x) { x.fillStyle = "#050506"; x.fillRect(0, 0, 128, 112); x.strokeStyle = "#3a3d42"; x.lineWidth = 6;
    for (let j = -1; j < 4; j++) for (let i = -1; i < 4; i++) { const cx = i * 42.67 + (j & 1) * 21.33, cy = j * 37.33; x.beginPath(); for (let k = 0; k <= 6; k++) { const a = k * PI / 3 + PI / 6; x.lineTo(cx + Math.cos(a) * 24.6, cy + Math.sin(a) * 24.6); } x.stroke(); } } return ctex(c, tile); })();
  const carbonT = (() => { const [c, x] = canvas(64); if (x) { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const on = ((i + j) >> 1) & 1, g = x.createLinearGradient(i * 8, j * 8, i * 8 + (on ? 8 : 0), j * 8 + (on ? 0 : 8)); g.addColorStop(0, on ? "#2b2d30" : "#121315"); g.addColorStop(1, on ? "#1a1b1d" : "#1e2022"); x.fillStyle = g; x.fillRect(i * 8, j * 8, 8, 8); } } return ctex(c, tile); })();
  const Q = {
    black: S(0x0b0c0e, 0.55, 0.1, 0.45), gloss: S(0x060708, 0.12, 0.25, 0.8), well: S(0x08090a, 0.95, 0, 0.05, { side: THREE.DoubleSide }), rubber: S(0x141517, 0.86, 0, 0.25),
    chrome: S(0xe8ebee, 0.08, 1, 1.15), satin: S(0xa9adb2, 0.3, 0.95, 0.9), bowl: S(0x3b3e43, 0.22, 0.95, 0.8, { side: THREE.DoubleSide }), carbon: S(0xb0b0b0, 0.3, 0.2, 0.4, { map: carbonT }),
    honey: S(0xffffff, 0.5, 0.5, 0.5, { map: honey, side: THREE.DoubleSide }), disc: S(0x8d9196, 0.35, 0.9, 0.7), caliper: S(0xb3141b, 0.3, 0.2, 0.6), yellow: S(0xe8b21a, 0.3, 0.2, 0.6),
    redlens: S(0x4a0508, 0.08, 0.2, 0.9), amber: S(0xc56a10, 0.15, 0.1, 0.8), drl: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xeaf3ff, emissiveIntensity: 1.1 }),
    liner: S(0x8d8a84, 0.95, 0, 0.12), pad: S(0x1a1b1d, 0.78, 0.02, 0.2), carpet: S(0x17181a, 1, 0, 0.05), screen: new THREE.MeshBasicMaterial({ toneMapped: false }),
    farGlass: S(0x0a0e12, 0.06, 0.4, 1), glassLens: null, glass: null, mirror: S(0xb9c4ce, 0.04, 1, 1),
    // stand-ins: each car gets its own
    PAINT: S(0xffffff, 0.3, 0.5), PAINT2: S(0xffffff, 0.3, 0.5), HEAD: S(0xffffff, 0.3, 0), TAIL: S(0xff0000, 0.3, 0), RED: S(0xff0000, 0.3, 0), BLUE: S(0x0000ff, 0.3, 0), PLATE: S(0xffffff, 0.5, 0),
  };
  // glass: tinted and clear when you look straight through, mirror-like at a glancing angle; nearly nothing seen from inside
  function glassMat(color, opacity, edge) {
    const m = env(new THREE.MeshStandardMaterial({ name: "glass", color, roughness: 0.03, metalness: 0.35, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }), 1.25);
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `
      if (gl_FrontFacing) diffuseColor.a = mix(diffuseColor.a, ${edge.toFixed(2)}, pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.4)); else { diffuseColor.a *= 0.22; outgoingLight *= 0.5; }
      #include <opaque_fragment>`); };
    m.customProgramCacheKey = () => "carglass" + edge; return m;
  }
  Q.glass = glassMat(0x10171b, 0.42, 0.95); Q.glassLens = glassMat(0xdfe8ee, 0.1, 0.7); Q.glassLens.name = "lens"; Q.glassLens.userData.lens = true;
  const paintMat = (col, map, o = {}) => env(new THREE.MeshPhysicalMaterial({ color: col, metalness: o.metal ?? 0.6, roughness: o.rough ?? 0.3, clearcoat: 1, clearcoatRoughness: 0.03, ...(map ? { map, clearcoatMap: map, alphaTest: 0.5 } : {}) }), 1.05);
  const plates = ["HT 4201", "GV 1187", "MW 7730", "PR 5529", "CC 3016", "NP 9042"].map((t, i) => { const [c, x] = canvas(256, 64); if (x) { x.fillStyle = "#f3f3ee"; x.fillRect(0, 0, 256, 64); x.strokeStyle = "#20242a"; x.lineWidth = 4; x.strokeRect(3, 3, 250, 58); x.fillStyle = ["#1f4fa0", "#2e7d32", "#8a1c1c"][i % 3]; x.fillRect(5, 5, 26, 54); x.fillStyle = "#14171b"; x.font = "bold 46px Arial Narrow, Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, 143, 35); } return S(0xffffff, 0.45, 0, 0.3, { map: ctex(c) }); });
  let plateN = 0;

  /* ---- a bag of triangles per zone and material; made into meshes at the end ---- */
  const _a = V(0, 0, 0), _b = V(0, 0, 0), _n = V(0, 0, 0);
  class Bag {
    constructor() { this.z = {}; }
    arr(zone, mat) { const z = (this.z[zone] ??= new Map()); let a = z.get(mat); if (!a) z.set(mat, a = { p: [], n: [], t: [] }); return a; }
    // a grid of points P[i][j] (smooth over the whole grid); mat(i, j) names a cell's [zone, material] or null to leave it out
    grid(P, mat, { N = null, uv = null, wrap = false, flip = false, off = 0 } = {}) {
      const R = P.length, C = P[0].length;
      N ??= P.map((r, i) => r.map((_, j) => {
        const u0 = P[Math.max(0, i - 1)][j], u1 = P[Math.min(R - 1, i + 1)][j], v0 = r[wrap && j === 0 ? C - 2 : Math.max(0, j - 1)], v1 = r[wrap && j === C - 1 ? 1 : Math.min(C - 1, j + 1)];
        const n = V(0, 0, 0).crossVectors(_a.subVectors(u1, u0), _b.subVectors(v1, v0)); if (n.lengthSq() < 1e-14) return null; return n.normalize();
      }));
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) N[i][j] ??= (N[i][j + 1] ?? N[i][j - 1] ?? N[i + 1]?.[j] ?? N[i - 1]?.[j] ?? V(0, 1, 0)).clone();
      for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) {
        const m = typeof mat === "function" ? mat(i, j) : mat; if (!m) continue;
        const A = this.arr(m[0], m[1]), q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], s = flip ? -1 : 1;
        for (const k of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
          const [a, b] = q[k], p = P[a][b], n = N[a][b], t = uv ? uv(a, b) : [0, 0];
          A.p.push(p.x + n.x * off, p.y + n.y * off, p.z + n.z * off); A.n.push(n.x * s, n.y * s, n.z * s); A.t.push(t[0], t[1]);
        }
      }
    }
    geo(zone, mat, g, x = 0, y = 0, z = 0, r = null, s = null) {
      const o = new THREE.Object3D(); o.position.set(x, y, z); if (r) o.rotation.set(...r); if (s) o.scale.set(...(Array.isArray(s) ? s : [s, s, s])); o.updateMatrix();
      const q = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(o.matrix), A = this.arr(zone, mat), inv = o.matrix.determinant() < 0, p = q.attributes.position, n = q.attributes.normal, t = q.attributes.uv;
      for (let i = 0; i < p.count; i++) { const k = inv ? i - (i % 3) + [0, 2, 1][i % 3] : i; A.p.push(p.getX(k), p.getY(k), p.getZ(k)); A.n.push(n.getX(k), n.getY(k), n.getZ(k)); A.t.push(t ? t.getX(k) : 0, t ? t.getY(k) : 0); }
    }
    rbox(zone, mat, w, h, d, x, y, z, r = 0.015, rot = null) { this.geo(zone, mat, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), x, y, z, rot); }
    rod(zone, mat, a, b, r, seg = 10, r2 = r) { const g = new THREE.CylinderGeometry(r2, r, a.distanceTo(b), seg), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), e = new THREE.Euler().setFromQuaternion(q); this.geo(zone, mat, g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, [e.x, e.y, e.z]); }
    // a shape that faces +z, put at p facing n
    face(zone, mat, g, p, n, s = null) { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n.clone().normalize())); this.geo(zone, mat, g, p.x, p.y, p.z, [e.x, e.y, e.z], s); }
    // a tube of radius r along points
    tube(zone, mat, pts, r, seg = 24, k = 8, closed = false) { this.geo(zone, mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, k, closed)); }
    meshes(zone, parent, at = null, shadow = true) {
      for (const [mat, a] of this.z[zone] ?? []) {
        if (!a.p.length) continue; const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(a.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(a.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(a.t, 2));
        if (at) g.translate(-at.x, -at.y, -at.z); g.userData.shared = true;
        const m = new THREE.Mesh(g, mat); m.castShadow = shadow && mat !== Q.glass && mat !== Q.glassLens; m.receiveShadow = true; if (mat === Q.glass) m.renderOrder = 1; parent.add(m);
      }
    }
  }

  /* ---- the body surface ---- */
  function Body(o) {
    const f = o.L / 2, b = -o.L / 2, zA = f - o.cf, zB = b + o.cr, hw = keys(o.plan.map(([z, k]) => [z, k * o.W / 2])), tab = [];
    const push = (x, z) => tab.push({ x, z });
    for (let i = 0; i <= 90; i++) { const a = i / 90 * PI / 2, z = zA + (f - zA) * Math.cos(a) ** (2 / o.nf); push(hw(z) * Math.sin(a) ** (2 / o.nf), z); }
    for (let z = zA - 0.02; z > zB; z -= 0.02) push(hw(z), z);
    for (let i = 90; i >= 0; i--) { const a = i / 90 * PI / 2, z = zB - (zB - b) * Math.cos(a) ** (2 / o.nr); push(hw(z) * Math.sin(a) ** (2 / o.nr), z); }
    let s = 0; tab[0].s = 0; for (let i = 1; i < tab.length; i++) tab[i].s = s += Math.hypot(tab[i].x - tab[i - 1].x, tab[i].z - tab[i - 1].z);
    const LEN = s, at = q => { let a = 0, c = tab.length - 1; while (c - a > 1) { const m = (a + c) >> 1; if (tab[m].s <= q) a = m; else c = m; } const A = tab[a], B = tab[c], t = cl((q - A.s) / (B.s - A.s || 1)); return [mix(A.x, B.x, t), mix(A.z, B.z, t)]; };
    for (const p of tab) { const [x0, z0] = at(Math.max(0, p.s - 0.05)), [x1, z1] = at(Math.min(LEN, p.s + 0.05)), l = Math.hypot(x1 - x0, z1 - z0) || 1; p.nx = -(z1 - z0) / l; p.nz = (x1 - x0) / l; }
    tab[0].nx = 0; tab[0].nz = 1; tab[tab.length - 1].nx = 0; tab[tab.length - 1].nz = -1;
    const full = q => { let a = 0, c = tab.length - 1; while (c - a > 1) { const m = (a + c) >> 1; if (tab[m].s <= q) a = m; else c = m; } const A = tab[a], B = tab[c], t = cl((q - A.s) / (B.s - A.s || 1)); return { x: mix(A.x, B.x, t), z: mix(A.z, B.z, t), nx: mix(A.nx, B.nx, t), nz: mix(A.nz, B.nz, t) }; };
    const sAtZ = z => { let a = 0, c = tab.length - 1; if (z >= f) return 0; if (z <= b) return LEN; while (c - a > 1) { const m = (a + c) >> 1; if (tab[m].z >= z) a = m; else c = m; } const A = tab[a], B = tab[c]; return mix(A.s, B.s, cl((A.z - z) / (A.z - B.z || 1))); };
    const sh = keys(o.sh), mid = keys(o.mid), bot = keys(o.bot), Kf = keys(o.pf), Kr = keys(o.pr), Ks = keys(o.ps), rc = o.rc;
    const yMin = Math.min(...o.bot.map(k => k[1])) - 0.02, yMax = Math.max(...o.sh.map(k => k[1])) + 0.02, wheels = [[o.wf, o.arF ?? o.ar], [o.wr, o.arR ?? o.ar]].map(([z, a]) => [z, Math.min(a, sh(z) - rc - 0.015 - o.r)]);   // (an arch never reaches into the shoulder)
    function inset(y, p, yS, yB) {
      const t = (y - yB) / (yS - yB), wF = sm(0.3, 0.85, p.nz), wR = sm(0.3, 0.85, -p.nz), wS = 1 - wF - wR;
      let d = (wF ? wF * Kf(t) : 0) + (wR ? wR * Kr(t) : 0) + (wS ? wS * Ks(t) : 0);
      if (wS > 0.01) {
        for (const [wz, ar] of wheels) { const e = Math.max(0, Math.hypot(p.z - wz, y - o.r) - ar); if (e < 0.6) d -= wS * o.flare * Math.exp(-((e / o.flareW) ** 2)); }
        for (const c of o.crease ?? []) { const k = sm(c.z0, c.z0 + 0.3, p.z) * (1 - sm(c.z1 - 0.3, c.z1, p.z)); if (k) { const dy = y - (c.y0 + (c.y1 - c.y0) * (p.z - c.z0) / (c.z1 - c.z0)); d -= wS * k * c.h * (dy > 0 ? Math.exp(-dy / c.w) : Math.exp(dy / (c.wl ?? c.w * 2.5))); } }
      }
      for (const c of o.scoop ?? []) if (!c.end || (c.end > 0 ? p.nz > 0.2 : p.nz < -0.2)) { const e = ((((c.end ? p.x : p.z) - c.z) / c.rz) ** 2 + ((y - c.y - (c.tilt ?? 0) * (p.z - c.z)) / c.ry) ** 2); if (e < 6) d += c.d * Math.exp(-e); }
      return d;
    }
    const Rf = Math.min(o.cf * 0.9, 0.5), Rb = Math.min(o.cr * 0.9, 0.5), xB = keys(o.base), vy = y => (y - yMin) / (yMax - yMin) * 0.5;
    const bulge = (x, z) => { let y = 0; for (const c of o.bulge ?? []) { const e = ((Math.abs(x) - c.x) / c.sx) ** 2 + ((z - c.z) / (z > c.z ? c.sz : c.sb ?? c.sz)) ** 2; if (e < 6) y += c.h * Math.exp(-e); } return y; };
    const cache = new Map();
    function station(q) {
      let c = cache.get(q); if (c) return c; const p = full(q), yS = sh(p.z), yB = bot(p.z), iS = inset(yS, p, yS, yB), ex = Math.max(0, p.x - p.nx * iS), ez = p.z - p.nz * iS, zt = cl(p.z, b + Rb, f - Rf), len = Math.hypot(ex, zt - ez) || 1, r = Math.min(rc, len * 0.45);
      c = { p, yS, yB, ex, ez, zt, tc: r / len, vs: vy(yS - rc), t1: cl(1 - Math.min(xB(p.z), ex * 0.93) / (ex || 1), r / len + 0.02, 0.9) }; if (cache.size > 6000) cache.clear(); cache.set(q, c); return c;
    }
    const top = (c, t) => { const x = c.ex * (1 - t), z = mix(c.ez, c.zt, t); return V(x, c.yS + (mid(z) - c.yS) * (1 - (1 - t) ** o.crown) + bulge(x, z) * cl(t / 0.14), z); };
    const side = (c, y) => { const i = inset(y, c.p, c.yS, c.yB); return V(c.p.x - c.p.nx * i, y, c.p.z - c.p.nz * i); };
    function F(u, v) {
      let mir = 1; if (u < 0) { u = -u; mir = -1; } else if (u > 1) { u = 2 - u; mir = -1; }
      const c = station(Math.round(u * LEN * 1e5) / 1e5), ve = 0.5 + c.tc / 2; let P;
      if (v <= c.vs) P = side(c, yMin + v * 2 * (yMax - yMin));
      else if (v >= ve) P = top(c, Math.min(1, 2 * (v - 0.5)));
      else { const k = (v - c.vs) / (ve - c.vs), A = side(c, c.yS - rc), B = top(c, c.tc), w = 1 - k; P = V(0, 0, 0).addScaledVector(A, w * w).addScaledVector(V(c.ex, c.yS, c.ez), 2 * w * k).addScaledVector(B, k * k); }
      if (mir < 0) P.x = -P.x; return P;
    }
    const N = (u, v) => { const a = cl(v, 0, 0.98), eu = 0.012 / LEN, ev = 0.006, n = V(0, 0, 0).crossVectors(F(u + eu, a).sub(F(u - eu, a)), F(u, Math.min(1, a + ev)).sub(F(u, a - ev))); if (v > 0.985) n.x = 0; return n.lengthSq() < 1e-16 ? n.set(0, 1, 0) : n.normalize(); };
    const at3 = (u, v, off = 0) => F(u, v).addScaledVector(N(u, v), off);
    // samples of the surface, for finding a point of it from a view
    const G = [], NG = 101 * 57, gx = new Float64Array(NG), gy = new Float64Array(NG), gz = new Float64Array(NG); for (let i = 0, n = 0; i <= 100; i++) for (let j = 0; j <= 56; j++, n++) { const u = i / 100, v = j / 56, p = F(u, v); G.push([u, v]); gx[n] = p.x; gy[n] = p.y; gz[n] = p.z; }
    const VIEW = { f: [p => p.x, p => p.y], r: [p => p.x, p => p.y], s: [p => p.z, p => p.y], t: [p => p.x, p => p.z] };
    function find(view, a, c) {
      const neg = view !== "s" && a < 0; if (neg) a = -a; const [fa, fc] = VIEW[view], A = view === "s" ? gz : gx, C = view === "t" ? gz : gy, D = view === "t" ? gy : view === "s" ? gx : gz, sg = view === "r" ? -0.12 : 0.12; let bi = -1, bd = 1e9;
      for (let n = 0; n < NG; n++) { const x = A[n] - a, y = C[n] - c, e2 = x * x + y * y; if (e2 < 0.1225) { const d = Math.sqrt(e2) - D[n] * sg; if (d < bd) { bd = d; bi = n; } } }
      if (bi < 0) for (let n = 0; n < NG; n++) { const x = A[n] - a, y = C[n] - c, e2 = x * x + y * y; if (e2 < bd) { bd = e2; bi = n; } }
      let [u, v] = G[bi];
      for (let k = 0; k < 9; k++) { const p = F(u, v), ea = a - fa(p), ec = c - fc(p); if (Math.abs(ea) + Math.abs(ec) < 5e-4) break; const h = 0.003, pu = F(u + h, v), pv = F(u, Math.min(1, v + h)), a1 = (fa(pu) - fa(p)) / h, a2 = (fa(pv) - fa(p)) / h, c1 = (fc(pu) - fc(p)) / h, c2 = (fc(pv) - fc(p)) / h, D = a1 * c2 - a2 * c1; if (Math.abs(D) < 1e-3) break; u = cl(u + cl((ea * c2 - a2 * ec) / D, -0.02, 0.02), -0.02, 1.02); v = cl(v + cl((a1 * ec - ea * c1) / D, -0.03, 0.03), 0, 1); }
      return [neg ? (u > 0.5 ? 2 - u : -u) : u, v];
    }
    return { F, N, at3, find, station, sAtZ, LEN, sh, mid, bot, xB, vy, top, side, f, b, yMin, yMax, hw, wheels, inset };
  }
  // corners of an outline rounded by r, edges cut into short steps
  function smoothPoly(pts, r = 0.03, closed = true, step = 0.045) {
    const n = pts.length, out = [], add = p => out.push(p);
    for (let i = 0; i < n; i++) {
      const p = pts[i], a = pts[(i + n - 1) % n], c = pts[(i + 1) % n], rr = p[2] ?? r;
      if (!closed && (i === 0 || i === n - 1) || rr <= 0) { add([p[0], p[1]]); continue; }
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lc = Math.hypot(c[0] - p[0], c[1] - p[1]), ra = Math.min(rr, la * 0.48) / la, rb = Math.min(rr, lc * 0.48) / lc, A = [mix(p[0], a[0], ra), mix(p[1], a[1], ra)], B = [mix(p[0], c[0], rb), mix(p[1], c[1], rb)];
      for (let k = 0; k <= 4; k++) { const t = k / 4, w = 1 - t; add([w * w * A[0] + 2 * w * t * p[0] + t * t * B[0], w * w * A[1] + 2 * w * t * p[1] + t * t * B[1]]); }
    }
    const q = []; for (let i = 0; i < out.length; i++) { q.push(out[i]); if (!closed && i === out.length - 1) break; const a = out[i], c = out[(i + 1) % out.length], k = Math.floor(Math.hypot(a[0] - c[0], a[1] - c[1]) / step); for (let j = 1; j <= k; j++) q.push([mix(a[0], c[0], j / (k + 1)), mix(a[1], c[1], j / (k + 1))]); }
    return q;
  }
  const TW = 2048, TH = 512;
  // the drawing board on a body: the paint's map, and parts that follow the surface
  function Skin(B, bag) {
    const [cv, x] = canvas(TW, TH); if (x) { x.fillStyle = "#fff"; x.fillRect(0, 0, TW, TH); x.lineJoin = x.lineCap = "round"; }
    const px = ([u, v]) => [Math.abs(u) * TW, (1 - v) * TH], uvs = (view, pts) => pts.map(p => view === "uv" ? p : B.find(view, p[0], p[1]));
    const path = (q, closed) => { x.beginPath(); q.forEach((p, i) => x[i ? "lineTo" : "moveTo"](u2(p), px(p)[1])); if (closed) x.closePath(); }, u2 = p => p[0] * TW;
    // half outlines that start and end on the centre line are completed by their mirror image
    const whole = pts => { const c = Math.abs(pts[0][0]) < 0.004 && Math.abs(pts[pts.length - 1][0]) < 0.004; return c ? [pts.concat([...pts].reverse().slice(1, -1).map(p => [-p[0], p[1], p[2]])), true] : [pts, false]; };
    const sides = (centre, fn) => { fn(1); if (!centre) fn(-1); };
    const S0 = {
      cv, B, bag, u2,
      line(view, pts, w = 0.007, col = "#07080a", r = 0.05, closed = false) { if (!x) return; const q = uvs(view, smoothPoly(pts, r, closed)); path(q, closed); x.lineWidth = w / B.LEN * TW; x.strokeStyle = col; x.stroke(); },
      fill(view, pts, col, r = 0.03) { if (!x) return; const [p] = view === "s" || view === "uv" ? [pts] : whole(pts); path(uvs(view, smoothPoly(p, r)), true); x.fillStyle = col; x.fill(); },
      hole(q) { if (!x) return; x.save(); x.globalCompositeOperation = "destination-out"; path(q, true); x.fill(); x.restore(); },
      // a patch on the surface inside an outline: rings from the edge to the middle, at depth off(k) (k 0 edge .. 1 middle)
      patch(view, pts, mat, off = () => 0.004, { r = 0.03, zone = "g", rings = 4, tex = 0.09, only = 0, raw = null, shrink = 1 } = {}) {
        const [p, centre] = raw ? [raw, raw.centre] : view === "s" ? [pts, false] : whole(pts), q = raw ?? uvs(view, smoothPoly(p, r)); q.centre = centre;
        let cu = 0, cv = 0; for (const a of q) { cu += a[0]; cv += a[1]; } cu = centre ? (q[0][0] > 0.5 ? 1 : 0) : cu / q.length; cv /= q.length;
        const P = []; for (let k = 0; k <= rings; k++) { const t = 1 - k / rings; P.push([...q, q[0]].map(a => { const e = t * (k ? 1 : shrink), u = mix(cu, a[0], e), v = mix(cv, a[1], e); return B.at3(u, v, off(k / rings)); })); }
        const area = q.reduce((s, a, i) => { const c = q[(i + 1) % q.length]; return s + a[0] * c[1] - c[0] * a[1]; }, 0), uv = (i, j) => [P0[i][j].x / tex + P0[i][j].z / tex, P0[i][j].y / tex]; let P0 = P;
        sides(centre, s => { P0 = s > 0 ? P : P.map(r => r.map(a => V(-a.x, a.y, a.z))); if (only && only !== s) return; bag.grid(P0, [typeof zone === "function" ? zone(s) : zone, mat], { wrap: true, flip: (area > 0) === (s > 0), uv }); });
        return q;
      },
      // an opening cut in the body with a lined recess behind it; `grille` lies near its mouth
      cut(view, pts, { r = 0.03, depth = 0.09, mat = Q.well, grille = null, gd = 0.035, frame = null, fw = 0.016, fo = 0.006 } = {}) {
        const [p, centre] = view === "s" ? [pts, false] : whole(pts), q = uvs(view, smoothPoly(p, r)); q.centre = centre; S0.hole(q);
        S0.patch(view, pts, mat, k => -depth * Math.min(1, k * 4), { raw: q }); if (grille) S0.patch(view, pts, grille, () => -gd, { raw: q, rings: 5 });
        if (frame) S0.ribbon("uv", q, fw, fo, frame, { closed: true, centre }); return q;
      },
      // a raised strip of width w along a path on the surface
      ribbon(view, pts, w, off, mat, { closed = false, r = 0.03, centre = false, zone = "g", mirror = true, h = Math.min(0.01, w * 0.5) } = {}) {
        const q = view === "uv" ? pts : uvs(view, smoothPoly(pts, r, closed)), n = q.length, P = [], c = q.map(p => B.at3(p[0], p[1], off));
        for (let i = 0; i < (closed ? n + 1 : n); i++) { const k = i % n, a = c[closed ? (k + n - 1) % n : Math.max(0, k - 1)], d = c[closed ? (k + 1) % n : Math.min(n - 1, k + 1)], nn = B.N(q[k][0], q[k][1]), t = _a.subVectors(d, a).normalize(), s = V(0, 0, 0).crossVectors(nn, t).normalize(); P.push([[-0.5, -h], [-0.42, -h * 0.2], [-0.2, 0], [0.2, 0], [0.42, -h * 0.2], [0.5, -h]].map(([e, d]) => c[k].clone().addScaledVector(s, e * w).addScaledVector(nn, d))); }
        bag.grid(P, [typeof zone === "function" ? zone(1) : zone, mat]); if (mirror && !centre && !(closed && centre)) bag.grid(P.map(r => r.map(a => V(-a.x, a.y, a.z))), [typeof zone === "function" ? zone(-1) : zone, mat], { flip: true });
      },
    };
    return S0;
  }

  /* ---- wheels: tyres and rims by design; the wheel's axle is local y, its outer face +y ---- */
  const wheelCache = new Map();
  function wheelParts(o) {
    const { r, tw } = o, W = o.wheel, key = [r, tw, W.kind, W.n, W.k, W.knob].join(); if (wheelCache.has(key)) return wheelCache.get(key);
    const bag = new Bag(), hw = tw / 2, ri = r * (W.k ?? 0.74), v2 = (a, b) => new THREE.Vector2(a, b), lathe = (z, m, pts, n = 40) => bag.geo(z, m, new THREE.LatheGeometry(pts, n));
    // the tyre: bead, bulging sidewall with a rim protector, rounded shoulder, tread with grooves
    const sw = r - ri, half = [[ri, hw * 0.8], [ri + sw * 0.12, hw * 0.98], [ri + sw * 0.2, hw * 0.97], [ri + sw * 0.45, hw * 1.01], [ri + sw * 0.72, hw * 0.97], [r - 0.014, hw * 0.88], [r - 0.004, hw * 0.78]], tread = [];
    for (let i = 0, n = W.knob ? 3 : 4; i <= n; i++) { const y = hw * 0.62 * (1 - 2 * i / n); if (Math.abs(y) < hw * 0.63) tread.push([r, y + 0.012], [r - 0.009, y + 0.007], [r - 0.009, y - 0.007], [r, y - 0.012]); }
    const prof = [...half, ...tread, ...[...half].reverse().map(([a, y]) => [a, -y])]; lathe("w", Q.rubber, prof.map(([a, y]) => v2(a, y)).reverse(), 44);
    if (W.knob) for (let k = 0; k < 26; k++) for (const s of [-1, 1]) for (const [y, w, h] of [[0.72, 0.42, 0.05], [0.24, 0.36, 0.034]]) bag.geo("w", Q.rubber, new THREE.BoxGeometry(r * 0.13, hw * w, h).translate(0, 0, r + 0.004 - h * 0.18), 0, s * hw * y, 0, [0, (k + (s > 0 ? 0.5 : 0) + (y > 0.5 ? 0.25 : 0)) / 26 * PI * 2, 0]);
    // the rim: outer lip stepping down into a deep barrel, closed at the back; brake disc
    const RM = "rim", lip = hw * 0.93, f0 = hw * (W.dish ?? 0.62);
    lathe("w", RM, [[ri * 0.9, -hw * 0.8], [ri * 0.9, f0 - 0.02], [ri * 0.935, f0 + 0.015], [ri * 0.95, lip - 0.008], [ri * 0.975, lip], [ri * 1.012, lip - 0.004], [ri * 1.015, hw * 0.78]].map(([a, y]) => v2(a, y)).reverse(), 48);
    lathe("w", Q.well, [v2(0.01, -hw * 0.55), v2(ri * 0.9, -hw * 0.6)], 24); bag.geo("w", Q.disc, new THREE.CylinderGeometry(ri * 0.76, ri * 0.76, 0.03, 36), 0, -hw * 0.12, 0); bag.geo("w", Q.black, new THREE.CylinderGeometry(ri * 0.36, ri * 0.4, hw * 0.7, 20), 0, hw * 0.1, 0);
    // spokes: tapered bars from the hub to the rim, dished (hub deeper than the rim), bevelled top edges
    const hubY = f0 - (W.cone ?? 0.035), rimY = f0 + 0.012;
    const bar = (a0, r0, w0, y0, a1, r1, w1, y1, t = 0.032, m = RM) => {
      const A = V(Math.sin(a0) * r0, y0, Math.cos(a0) * r0), C = V(Math.sin(a1) * r1, y1, Math.cos(a1) * r1), d = C.clone().sub(A).normalize(), s = V(d.z, 0, -d.x).normalize(), P = [];
      for (let i = 0; i <= 3; i++) { const k = i / 3, c = A.clone().lerp(C, k), w = mix(w0, w1, k) / 2; c.y -= (W.bow ?? 0.012) * Math.sin(k * PI); P.push([[-1, -t], [-1, -0.007], [-0.72, 0], [0.72, 0], [1, -0.007], [1, -t]].map(([e, y]) => c.clone().addScaledVector(s, e * w).add(V(0, y, 0)))); }
      // flat facets: each strip on its own
      for (let j = 0; j < 5; j++) bag.grid(P.map(p => [p[j], p[j + 1]]), ["w", m], { flip: false });
    };
    const n = W.n, rh = ri * 0.2, re = ri * 0.93, step = PI * 2 / n;
    for (let k = 0; k < n; k++) { const a = k * step;
      if (W.kind === "y") { bar(a, rh, ri * 0.17, hubY, a, ri * 0.5, ri * 0.1, mix(hubY, rimY, 0.4)); for (const s of [-1, 1]) bar(a, ri * 0.46, ri * 0.1, mix(hubY, rimY, 0.38), a + s * step * 0.3, re, ri * 0.075, rimY); }
      else if (W.kind === "v") for (const s of [-1, 1]) bar(a + s * step * 0.1, rh, ri * 0.1, hubY, a + s * step * 0.27, re, ri * 0.09, rimY);
      else if (W.kind === "twin") for (const s of [-1, 1]) bar(a + s * step * 0.14, rh, ri * 0.075, hubY, a + s * step * 0.14, re, ri * 0.06, rimY);
      else if (W.kind === "mag") bar(a, rh, ri * 0.24, hubY, a, re, ri * 0.34, rimY, 0.045);
      else bar(a, rh, ri * (W.w ?? 0.15), hubY, a, re, ri * (W.w2 ?? W.w ?? 0.13), rimY);
      if (W.kind !== "y" && n <= 10 || k % 2 === 0) bag.geo("w", Q.satin, new THREE.CylinderGeometry(ri * 0.028, ri * 0.028, 0.03, 6), Math.sin(a + step / 2) * ri * 0.17, hubY + 0.003, Math.cos(a + step / 2) * ri * 0.17); }
    bag.geo("w", RM, new THREE.CylinderGeometry(ri * 0.235, ri * 0.26, 0.05, 28), 0, hubY - 0.022, 0); bag.geo("w", W.cap ?? Q.gloss, new THREE.CylinderGeometry(ri * 0.1, ri * 0.115, 0.03, 20), 0, hubY + 0.012, 0);
    if (W.kind === "slab") for (let k = 0; k < 16; k++) bag.geo("w", Q.satin, new THREE.CylinderGeometry(0.008, 0.008, 0.014, 6), Math.sin(k / 16 * 2 * PI) * ri * 0.96, lip + 0.002, Math.cos(k / 16 * 2 * PI) * ri * 0.96);
    const g = new THREE.Group(); bag.meshes("w", g); wheelCache.set(key, g); return g;
  }
  function wheelAt(g, o, x, z, steerable, rimMat) {
    const s = Math.sign(x), hold = steerable ? sub(g, x, o.r, z) : g, w = new THREE.Group(); if (steerable) { hold.name = "steer"; dynamic(hold); }
    w.name = "wheel"; w.position.set(steerable ? 0 : x, steerable ? 0 : o.r, steerable ? 0 : z); w.rotation.z = PI / 2; dynamic(w); hold.add(w);
    const m = wheelParts(o).clone(); if (s > 0) m.rotation.x = PI; m.traverse(q => { if (q.material === "rim") q.material = rimMat; }); w.add(m);
    const ri = o.r * (o.wheel.k ?? 0.74), c = new THREE.Mesh(CALIPER, o.wheel.cal ?? Q.caliper); c.userData.fine = true; c.position.set((steerable ? 0 : x) + s * -0.0 - s * o.tw * 0.08, (steerable ? 0 : o.r) + ri * 0.16, (steerable ? 0 : z) - ri * 0.6 * Math.sign(z)); c.scale.setScalar(ri / 0.27); c.rotation.x = 0.25 * Math.sign(z); hold.add(c);
  }
  const CALIPER = new RoundedBoxGeometry(0.085, 0.2, 0.09, 2, 0.02);
//@CABIN@
//@STYLES@
  return CARKIT_API;
})();
