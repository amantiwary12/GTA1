  /* ---- parts the styles are dressed with ---- */
  const mx = p => V(-p.x, p.y, p.z), both = fn => { fn(1); fn(-1); };
  const TORUS = new THREE.TorusGeometry(1, 0.13, 8, 28), LENS = new THREE.SphereGeometry(1, 20, 8, 0, PI * 2, 0, 1.1).rotateX(PI / 2).translate(0, 0, -0.45), DISC = new THREE.CircleGeometry(1, 24);
  function shutLines(c) {
    const { o, B, K, D } = c, U = z => B.sAtZ(z) / B.LEN, T = z => 0.5 + B.station(Math.round(U(z) * B.LEN * 1e5) / 1e5).t1 / 2, vy = y => B.vy(y), yb = z => B.bot(z) + (B.sh(z) - B.bot(z)) * 0.07 + 0.012;
    const { df, dr } = D, w = 0.0065; K.line("uv", [[U(df), T(df)], [U(df), vy(yb(df))], [U(dr), vy(yb(dr))], [U(dr), T(dr)]], w, undefined, 0.008);
    if (o.doors4) { const [z1, zt] = o.doors4; K.line("uv", [[U(dr), vy(yb(dr))], [U(z1), vy(yb(z1))], [U(z1), vy(o.r + 0.1)], [U(zt), vy(o.belt - 0.12)], [U(zt), T(zt)]], w, undefined, 0.012); }
    if (o.hood) K.line("t", o.hood, w); if (o.boot) K.line("t", o.boot, w); if (o.bootR) K.line("r", o.bootR, w);
    if (o.fuel) K.line("s", [[o.fuel[0] - 0.075, o.fuel[1] - 0.075], [o.fuel[0] + 0.075, o.fuel[1] - 0.075], [o.fuel[0] + 0.075, o.fuel[1] + 0.075], [o.fuel[0] - 0.075, o.fuel[1] + 0.075]], 0.004, undefined, 0.06, true);
    // bumper joints
    for (const z of [o.L / 2 - 0.42, -o.L / 2 + 0.4]) if (!o.oneBumper) { const y = B.sh(z) - 0.13, wz = z > 0 ? o.wf + (o.arF ?? o.ar) : o.wr - (o.arR ?? o.ar); K.line("s", [[wz, o.r + 0.08], [z, y - 0.03], [z + Math.sign(z) * 0.05, y + 0.02]], 0.004); }
  }
  // handle: a slim bar over a dark cup, on every door
  function handles(c, mat = Q.PAINT2) { const { o, B, K, D } = c, H = z => { const y = o.handleY ?? mix(B.bot(z), B.sh(z), 0.8); K.fill("s", [[z - 0.02, y - 0.035], [z + 0.14, y - 0.035], [z + 0.14, y + 0.03], [z - 0.02, y + 0.03]], "#202226", 0.03); K.ribbon("s", [[z - 0.03, y + 0.004], [z + 0.17, y + 0.012]], 0.026, 0.02, mat, { zone: s => s > 0 && z > D.dr ? "door" : "g", h: 0.018 }); }; H(D.dr + 0.05); if (o.doors4) H(o.doors4[1] + 0.06); }
  function lamp(c, view, pts, { r = 0.03, depth = 0.08, mat = Q.bowl, frame = null, proj = [], drl = [], dw = 0.014, doff = -0.012, blades = 0 } = {}) {
    const { K, B, bag } = c, q = K.cut(view, pts, { r, depth, mat, frame });
    for (const [a, y, rad, deep = 0.04] of proj) { const [u, v] = B.find(view, a, y), p = B.at3(u, v, -deep), n = B.N(u, v); n.set(n.x * 0.35, n.y * 0.25, Math.max(0.5, n.z)).normalize();
      both(s => { const P = s > 0 ? p : mx(p), M = s > 0 ? n : mx(n); bag.face("g", Q.gloss, DISC, P.clone().addScaledVector(M, -0.012), M, rad * 1.5); bag.face("g", Q.chrome, TORUS, P, M, rad * 1.1); bag.face("g", Q.HEAD, LENS, P, M, rad); }); c.head ??= p.clone(); }
    for (const d of drl) K.ribbon(view, d, dw, doff, Q.drl, { r: 0.02, h: 0.012 });
    K.patch(view, pts, Q.glassLens, () => 0.001, { raw: q, rings: 3 }); return q;
  }
  function tail(c, view, pts, { r = 0.02, lines = [], w = 0.022, base = Q.redlens } = {}) { const { K } = c, [p] = [pts]; K.fill(view, p, "#0a0a0b", r); K.patch(view, p, base, k => 0.004 + 0.006 * Math.min(1, k * 4), { r }); for (const l of lines) K.ribbon(view, l, w, 0.014, Q.TAIL, { r: 0.02 }); }
  function plate(c, z, y) { const { B, bag } = c, s = Math.sign(z), p = B.F(...B.find(z > 0 ? "f" : "r", 0, y)); bag.rbox("g", Q.black, 0.54, 0.135, 0.02, 0, y, p.z + s * 0.012, 0.006); bag.geo("g", Q.PLATE, new THREE.PlaneGeometry(0.5, 0.11), 0, y, p.z + s * 0.024, [0, s > 0 ? 0 : PI, 0]);  }
  // door mirrors: a rounded shell on a slim arm; the driver's one rides on the door (the glass itself is put in by fitMirrors)
  function mirrors(c, mat = Q.PAINT2) {
    const { o, B, bag, D } = c, z = D.df - 0.17, x = B.xB(z) + 0.19, y = o.belt + 0.03, g = new THREE.SphereGeometry(1, 20, 14), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = sp(p.getX(i), 0.6), b = sp(p.getY(i), 0.7), d = p.getZ(i); p.setXYZ(i, a * 0.125 * (1 - 0.18 * Math.max(0, d)), b * 0.078, d > 0 ? d * 0.105 : d * 0.02); } g.computeVertexNormals();
    both(s => { const zn = s > 0 ? "door" : "g"; bag.geo(zn, mat, g, s * x, y + 0.055, z + 0.012, [0, s * 0.08, 0]); bag.rod(zn, Q.gloss, V(s * (x - 0.05), y + 0.02, z + 0.04), V(s * (B.xB(z) - 0.03), y - 0.045, z + 0.06), 0.022, 8, 0.03); if (s < 0) bag.geo("g", Q.mirror, new THREE.PlaneGeometry(0.2, 0.115), s * x, y + 0.055, z - 0.012, [0, PI, 0]); });
    c.wing = V(x - (o.W / 2 + 0.015), y - 0.0, z - 0.012 - D.df);
  }
  function wipers(c) { const { G, bag } = c, P = G.P, ln = (a, b) => bag.tube("near", Q.black, [P[a[0]][a[1]], P[mix(a[0], b[0], 0.5) | 0][Math.round(mix(a[1], b[1], 0.5))], P[b[0]][b[1]]].map((p, i) => V(a[2] * p.x, p.y + 0.012, p.z + 0.012)), 0.007, 10, 5); ln([1, 1, 1], [6, 3, 1]); ln([4, 1, -1], [1, 3, 1]); }
  function pipes(c, list, r = 0.045, m = Q.chrome) { const { bag, o } = c, z = -o.L / 2 - 0.02; for (const [x, y, dz = 0] of list) both(s => { bag.geo("g", m, new THREE.LatheGeometry([[r * 0.8, -0.12], [r * 0.82, 0.05], [r, 0.056], [r, -0.12]].map(p => new THREE.Vector2(...p)).reverse(), 24), s * x, y, z + dz, [-PI / 2, 0, 0]); bag.geo("g", Q.well, new THREE.CircleGeometry(r * 0.82, 20), s * x, y, z + dz + 0.03, [0, PI, 0]); }); }
  // an aerofoil across the car: section in (z, y), curved up at the middle by `arch`
  function foil(bag, mat, y, z, w, chord, { arch = 0, tilt = 0.12, th = 0.03, sweep = 0 } = {}) { const P = []; for (let i = 0; i <= 14; i++) { const t = i / 7 - 1, r = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * PI * 2, cz = Math.cos(a) * 0.5, th2 = Math.sin(a) * th * (0.6 + 0.4 * Math.cos(a + 0.4)), zz = cz * chord; r.push(V(t * w / 2, y + arch * (1 - t * t) + th2 * 0.6 - zz * tilt, z + zz - sweep * t * t)); } P.push(r); } bag.grid(P, ["g", mat], { wrap: true }); }
  function splitter(c, { y, out = 0.06, x1 = 0.85, th = 0.018, mat = Q.carbon } = {}) { const { B, o, bag } = c, P = []; for (let i = -22; i <= 22; i++) { const u = i / 22 * B.sAtZ(o.wf + (o.arF ?? o.ar) + 0.02) / B.LEN, p = B.F(u, B.vy(y + 0.03)), n = B.N(u, B.vy(y + 0.03)); n.y = 0; n.normalize(); const q = p.clone().addScaledVector(n, out * (x1 ? 1 : 1)); P.push([V(p.x - n.x * 0.12, y + th, p.z - n.z * 0.12), V(q.x, y + th, q.z), V(q.x + n.x * 0.006, y + th / 2, q.z + n.z * 0.006), V(q.x, y, q.z), V(p.x - n.x * 0.12, y, p.z - n.z * 0.12)]); } for (let k = 0; k < 4; k++) bag.grid(P.map(r => [r[k], r[k + 1]]), ["g", mat], { flip: true, uv: (i, j) => [i * 0.6, j * 0.6] }); }
  function skirt(c, { y, out = 0.05, mat = Q.carbon, h = 0.05 } = {}) { const { o, B, bag } = c, z0 = o.wf - (o.arF ?? o.ar) - 0.03, z1 = o.wr + (o.arR ?? o.ar) + 0.03, P = []; for (let i = 0; i <= 12; i++) { const z = mix(z0, z1, i / 12), x = B.side(B.station(B.sAtZ(z)), y + h).x, e = out * (0.7 + 0.5 * i / 12); P.push([V(x - 0.03, y + h, z), V(x + 0.01, y + h, z), V(x + e, y + h * 0.45, z), V(x + e, y + h * 0.15, z), V(x - 0.05, y - 0.01, z)]); } bag.grid(P, ["g", mat], { flip: true, uv: (i, j) => [i, j * 0.5] }); bag.grid(P.map(r => r.map(mx)), ["g", mat], { uv: (i, j) => [i, j * 0.5] }); }
  function diffuser(c, { y0, y1, w = 0.62, n = 5, mat = Q.carbon } = {}) { const { o, bag } = c, b = -o.L / 2; bag.geo("g", mat, new THREE.BoxGeometry(w * 2, 0.02, 0.42), 0, mix(y0, y1, 0.5), b + 0.16, [0.42, 0, 0]); for (let k = 0; k < n; k++) bag.rbox("g", mat, 0.018, y1 - y0 + 0.05, 0.36, mix(-w, w, k / (n - 1)), mix(y0, y1, 0.42), b + 0.14, 0.006); }
  const rim = (color, rough = 0.28, metal = 0.9) => S(color, rough, metal, 0.9);
  const RIMS = { silver: rim(0xc4c8cd, 0.2), bronze: rim(0x8a6636, 0.3), black: rim(0x17181b, 0.3, 0.6), gun: rim(0x5a5f66, 0.28), white: rim(0xeeeeea, 0.3, 0.2), chrome: Q.chrome, gold: rim(0xb98b34, 0.25) };
//@LOOKS@

  /* ---- putting a car together ---- */
  const PROTO = new Map(), CARS = [];
  function build(key, police) {
    const st = LOOKS[key], o = shape(st), bag = new Bag(), B = Body(o), K = Skin(B, bag), D = panels(o, B, bag), G = glasshouse(o, B, bag, D), c = { o, B, K, bag, D, G, police };
    shutLines(c); st.dress(c); mirrors(c, o.mirrorM); handles(c, o.handleM); wipers(c); if (police) policeKit(c);
    const g = new THREE.Group(), near = dynamic(sub(g)), door = dynamic(sub(g, o.W / 2 + 0.015, 0, D.df)), dn = sub(door), at = door.position.clone(); near.name = "near"; door.name = "door"; dn.name = "near";
    const cab = cabin(c, g);
    bag.meshes("g", g); bag.meshes("pol", g); bag.meshes("glass", g); bag.meshes("near", near, null, false); bag.meshes("door", door, at); bag.meshes("doorglass", door, at); bag.meshes("doornear", dn, at, false);
    // the windows as seen from afar (no inside then): dark, opaque copies
    for (const p of [g, door]) for (const m of [...p.children]) if (m.material === Q.glass) { const q = new THREE.Mesh(m.geometry, Q.farGlass); q.name = "far"; q.visible = false; p.add(q); }
    for (const z of [o.wr, o.wf]) both(s => wheelAt(g, z > 0 && o.twF ? { ...o, tw: o.twF } : o, s * ((z > 0 ? B.hw(z) * 0.995 : B.hw(z)) - (z > 0 && o.twF ? o.twF : o.tw) / 2 - (o.wheelIn ?? 0.012)), z, z > 0, typeof o.rim === "string" ? RIMS[o.rim] : o.rim));
    const map = ctex(K.cv);
    return { g, o, map, wing: c.wing, head: c.head ?? V(o.W * 0.36, o.noseY - 0.1, o.L / 2 - 0.1), cab, wsAt: y => mix(o.cowlZ, o.roofFZ, cl((y - o.belt) / (o.roofY - o.belt))) };
  }
  function make(key, col, { name, kind = "car", police = 0 } = {}) {
    const id = key + (police ? "+p" : ""); let p = PROTO.get(id); if (!p) PROTO.set(id, p = build(key, police));
    const { o } = p, st = LOOKS[key], glowM = (c, e, k) => env(new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: k, roughness: 0.12, metalness: 0.1 }), 0.8);
    const paint = paintMat(col, p.map, o.paint), own = new Map([[Q.PAINT, paint], [Q.PAINT2, paintMat(st.roof ?? col, null, o.paint)], [Q.HEAD, glowM(0xe9f1f8, 0xfff1d8, 0.25)], [Q.TAIL, glowM(0xb5121a, 0xff1206, 0.35)], [Q.PLATE, plates[plateN++ % plates.length]]]);
    if (police) { own.set(Q.RED, glowM(0xff2020, 0xff2020, 0.3)); own.set(Q.BLUE, glowM(0x2a5bff, 0x2a5bff, 0.3)); }
    const g = p.g.clone(true), R = { wheels: [], steer: [], near: [], far: [], close: [], fine: [], door: null, sw: null };
    g.traverse(m => { if (m.isMesh) { m.material = own.get(m.material) ?? m.material; if (m.material === Q.glass) R.close.push(m); if (m.userData.fine) R.fine.push(m); }
      if (m.name === "wheel") R.wheels.push(m); else if (m.name === "steer") R.steer.push(m); else if (m.name === "near") R.near.push(m); else if (m.name === "far") R.far.push(m); else if (m.name === "door") R.door = m; else if (m.name === "sw") R.sw = m; });
    R.door.userData.wing = p.wing.clone();
    const h = p.head, v = { g, wheels: R.wheels, steer: R.steer, door: R.door, steerWheel: R.sw, headMat: own.get(Q.HEAD), tailMat: own.get(Q.TAIL), headPos: [V(-h.x, h.y, h.z + 0.06), V(h.x, h.y, h.z + 0.06)], len: o.L + 0.14, wheelR: o.r,
      eye: V(o.seatX, o.eyeY, o.seatZ), wsAt: p.wsAt, floorY: p.cab.floorY, gaugePos: p.cab.gauge?.clone(), gaugeW: p.cab.gaugeW, kind, name: name ?? st.name, lod: { ...R, d: -1 }, ...(police ? { police, redMat: own.get(Q.RED), blueMat: own.get(Q.BLUE) } : {}) };
    CARS.push(v); return v;
  }
  // detail by distance (the inside, the see-through glass, brake calipers), and reflections that dim with the daylight
  const show = (v, near) => { v.lod.d = near; for (const l of [v.lod.near, v.lod.fine, v.lod.close]) for (const m of l) m.visible = !!near; for (const m of v.lod.far) m.visible = !near; };
  let day = -1, tick = 0;
  function dress(cam, light) {
    if (Math.abs(light - day) > 0.004) { day = light; for (const m of LIT) m.envMapIntensity = m.userData.ek * (0.07 + 0.93 * light); }
    if (tick++ % 6) return;
    for (const v of CARS) { const p = v.g.position, near = (p.x - cam.x) ** 2 + (p.y - cam.y) ** 2 + (p.z - cam.z) ** 2 < (v.lod.d === 1 ? 2500 : 2000) ? 1 : 0; if (near === v.lod.d) continue;
      if (near || !v.glassGone) show(v, near); }
  }
  const CARKIT_API = { make, dress, Q, ENV, CARS, PROTO, RIMS, LOOKS, screen: drawScreen, wake: v => { if (v.lod && !v.lod.d) show(v, 1); } };
