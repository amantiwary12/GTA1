  /* ---- helicopters and the tiltrotor (all face +z, +x is their left) ---- */
  Object.assign(A, {
    tint: mat(0x121c23, null, { roughness: 0.04, metalness: 0.75, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }, 0, 1.3),
    hawk: air(0x66665a, 0.6, 0.12), putty: air(0x79736a, 0.5, 0.15), night: air(0x34393f, 0.5, 0.25), matte: air(0x222426, 0.62, 0.2), lume: new THREE.MeshStandardMaterial({ color: 0x9fefff, emissive: 0x38c8ff, emissiveIntensity: 1.3 }),
    blade: mat(0x2c2f32, null, { roughness: 0.6, metalness: 0.2 }, 0, 0.5), bladeG: mat(0x8f979c, null, { roughness: 0.4, metalness: 0.5 }, 0, 0.7),
    blur: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, map: (() => { const [c, x] = canvas(256); const g = x.createRadialGradient(128, 128, 8, 128, 128, 127); g.addColorStop(0, "rgba(30,32,34,0.5)"); g.addColorStop(0.5, "rgba(34,36,38,0.34)"); g.addColorStop(0.93, "rgba(40,42,44,0.28)"); g.addColorStop(0.95, "rgba(190,160,60,0.34)"); g.addColorStop(0.99, "rgba(60,60,60,0.2)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return ctex(c, true, false); })() }),
  });
  for (const t of ["SAR 5", "COAST GUARD", "X-7", "318", "640"]) { word(t); word(t, WH); }
  const tyre = (g, x, y, z, r, w) => { const t = addMesh(g, cached("tyreP", () => new THREE.LatheGeometry([[0.5, -0.42], [0.84, -0.5], [0.97, -0.36], [1, -0.12], [1, 0.12], [0.97, 0.36], [0.84, 0.5], [0.5, 0.42]].map(p => new THREE.Vector2(...p)), 20).rotateZ(-PI / 2)), A.rub, x, y, z); t.scale.set(w, r, r); xc(g, r * 0.56, w * 0.72, A.lgrey, x, y, z, 14); xc(g, r * 0.2, w * 1.02, A.steel, x, y, z, 8); };
  // a glazed cockpit of flat panes: facet sections [z, [[x, y] lower, ..., upper]] with its frames
  function glasshouse(g, secs, m, r = 0.022, fr = A.dark) {
    facet(g, secs.map(([z, o]) => [z, sym(o)]), m);
    for (const s of [-1, 1]) for (const [i, [z, o]] of secs.entries()) { const p = o.map(([x, y]) => V(s * x, y, z)); for (let j = 0; j < p.length - 1; j++) rod(g, p[j], p[j + 1], r, fr, 5); if (s > 0) rod(g, p.at(-1), p.at(-1).clone().setX(-p.at(-1).x), r, fr, 5); if (i) { const q = secs[i - 1]; for (let j = 0; j < o.length; j++) rod(g, V(s * q[1][j][0], q[1][j][1], q[0]), p[j], r, fr, 5); } }
  }
  const lidOf = (u, b, y = 0, z = 0) => { const h = u.lid = dynamic(sub(b, 0, y, z)); return sub(h, 0, -y, -z); };   // the glass (hidden from inside; jets' canopies hinge at y, z)
  // an engine pod open at the front, with its compressor face and a dark tailpipe
  function can(g, x, y, z, r, L, m, { lip = A.steel, out = 0, blades = 11 } = {}) {
    const t = sub(g, x, y, z, out); zl(t, [[r * 0.55, -L * 0.42], [r * 0.62, -L / 2], [r * 0.9, -L * 0.3], [r, -L * 0.05], [r, L * 0.3], [r * 0.95, L * 0.46]], m, 0, 0, 0, 20); zl(t, [[r * 0.95, L * 0.46], [r * 0.9, L / 2], [r * 0.82, L / 2 + 0.01], [r * 0.76, L * 0.46], [r * 0.74, L * 0.3]], lip, 0, 0, 0, 20);
    zc(t, r * 0.75, r * 0.75, 0.02, A.dark, 0, 0, L * 0.32, 16); zl(t, [[r * 0.26, 0], [r * 0.2, r * 0.25], [0, r * 0.45]], A.steel, 0, 0, L * 0.32, 10); for (let i = 0; i < blades; i++) { const a = sub(t, 0, 0, L * 0.33 + 0.01); a.rotation.z = i / blades * PI * 2; const q = box(a, r * 0.12, r * 0.48, 0.015, A.steel, 0, r * 0.22, 0); q.rotation.y = 0.5; }
    zc(t, r * 0.56, r * 0.56, 0.02, A.dark, 0, 0, -L * 0.44, 14); return t;
  }
  const discOf = (u, r, R, ax) => { const d = dynamic(sub(r)), c = new THREE.CircleGeometry(R, 36); ax === "x" ? c.rotateY(PI / 2) : ax === "z" ? 0 : c.rotateX(-PI / 2); c.userData.metric = true; addMesh(d, c, A.blur, 0, 0.02, 0); d.visible = false; (u.discs ??= []).push(d); };
  // a main rotor: mast, hub, dampers, pitch links, and aerofoil blades that droop a little
  function rotor(u, g, x, y, z, R, n, speed, { ch = 0.46, m = A.blade, droop = 0.022, tip = A.yellow, hub = 1, mast = 0.5, swept = 0.4 } = {}) {
    const r = dynamic(sub(g, x, y, z)), h = hub; cyl(r, 0.13 * h, mast, A.steel, 0, -mast, 0, 12); cyl(r, 0.27 * h, 0.07 * h, A.gun, 0, -0.26 * h, 0, 16); cyl(r, 0.3 * h, 0.16 * h, A.gun, 0, -0.07 * h, 0, 16); ball(r, 0.2 * h, A.steel, 0, 0.1 * h, 0, 1, 0.55, 1, 12);
    for (let k = 0; k < n; k++) {
      const a = sub(r, 0, 0, 0, k * PI * 2 / n), yy = t => -R * droop * t * t * 1.6; xc(a, 0.085 * h, 0.5 * h, A.steel, 0.42 * h, 0, 0, 10); rb(a, 0.36 * h, 0.15 * h, 0.27 * h, A.gun, 0.68 * h, -0.075 * h, 0, 0.03); rod(a, V(0.22 * h, -0.22 * h, 0.2 * h), V(0.6 * h, 0.0, 0.2 * h), 0.02 * h, A.steel, 5); for (const e of [-0.07, 0.07]) cyl(a, 0.022 * h, 0.2 * h, A.lgrey, 0.72 * h, -0.1 * h, e * h, 6);
      foil(a, [[0.8 * h, 0, ch * 0.22, ch * 0.45, ch * 0.18], [R * 0.2, yy(0.2), ch * 0.42, ch, ch * 0.13], [R * 0.55, yy(0.55), ch * 0.42, ch, ch * 0.11], [R * 0.93, yy(0.93), ch * 0.42, ch, ch * 0.09], [R, yy(1), ch * (0.42 - swept), ch * 0.6, ch * 0.05]], m, { n: 3, tip: false });
      if (tip) box(a, R * 0.03, ch * 0.105, ch * 1.01, tip, R * 0.9, yy(0.9) - ch * 0.05, -ch * 0.08);
    }
    discOf(u, r, R); milSpin.push({ o: r, s: speed, unit: u }); return r;
  }
  function tailRotor(u, g, x, y, z, R, n, { ch = 0.2, m = A.blade, speed = 40, cant = 0 } = {}) {
    const q = cant ? sub(g, x, y, z) : g; if (cant) q.rotation.z = cant; const r = dynamic(cant ? sub(q) : sub(g, x, y, z)); xc(r, 0.085, 0.26, A.steel, -Math.sign(x || 1) * 0.06, 0, 0, 10); xc(r, 0.14, 0.07, A.gun, 0, 0, 0, 12);
    for (let k = 0; k < n; k++) { const a = sub(r); a.rotation.x = k * PI * 2 / n; rb(a, 0.035, R - 0.12, ch, m, 0, 0.12, 0, 0.012); box(a, 0.04, R * 0.08, ch * 1.01, A.yellow, 0, R * 0.82, 0); }
    discOf(u, r, R, "x"); milSpin.push({ o: r, s: speed, axis: "x", unit: u }); return r;
  }
  const pylon = (g, x, y0, y1, z, L, m) => rb(g, 0.1, y1 - y0, L, m, x, y0, z, 0.03);
  const rack4 = (g, x, y, z, L = 1.65, r = 0.085, m = A.night) => { for (const dx of [-0.17, 0.17]) for (const dy of [-0.17, 0.17]) msl(g, L, r, x + dx, y + dy, z, m, A.lens); rb(g, 0.1, 0.5, L * 0.6, A.steel, x, y - 0.25, z, 0.02); rb(g, 0.42, 0.07, L * 0.5, A.steel, x, y - 0.035, z, 0.02); };
  const eoBall = (g, x, y, z, r = 0.22, m = A.night) => { cyl(g, r * 0.7, r * 0.7, A.steel, x, y + r * 0.4, z, 12); ball(g, r, m, x, y, z, 1, 1, 1, 16); for (const [dx, dy, k] of [[-0.35, 0.1, 0.42], [0.38, 0.18, 0.28], [0.3, -0.35, 0.2]]) zc(g, r * k, r * k, 0.05, A.lens, x + dx * r, y + dy * r, z + r * 0.82, 12); };
  const navs = (g, x, y, z) => { ball(g, 0.05, A.navR, x, y, z, 1, 1, 1.4, 6); ball(g, 0.05, A.navG, -x, y, z, 1, 1, 1.4, 6); };
  const cutter = (g, x, y, z, s = 1) => rod(g, V(x, y, z), V(x, y + 0.3 * s, z + 0.3), 0.02, A.gun, 4);     // wire cutters
  const heliHS = (max, climb, turn) => ({ max, climb, turn });

  // the two-seat tank hunter: stepped flat-pane cockpit, sight drum in the nose, chin gun, radar dome on the mast
  const makeAttackHeli = (u0, v0, yaw = PI / 2) => kit("attack", u0, v0, yaw, "heli", "Attack helicopter", { len: 14, wid: 6, r: 3.5, camDist: 20, camH: 2.5, weapon: "gun", alt: "rockets", eye: V(0, 2.28, 2.55), rig: "heli", hs: heliHS(65, 12, 1.4) }, (u, b) => {
    const p = A.hawk, K = skin([[-8.3, 0.13, 2.0, 2.36], [-6.4, 0.24, 1.8, 2.42], [-3.4, 0.42, 1.36, 2.5, 2.6, 2.6], [-1.8, 0.62, 0.95, 2.62, 3, 3], [0, 0.66, 0.85, 2.5, 3.2, 3], [1.6, 0.62, 0.8, 2.22, 3.2, 3], [3.0, 0.55, 0.82, 1.88, 3.2, 3], [4.2, 0.42, 0.92, 1.62, 3, 3], [4.85, 0.26, 1.05, 1.48, 3, 3]]); loft(b, K, p);
    for (const s of [-1, 1]) { const c = sub(b, s * 0.62, 0, 0); loft(c, skin([[-1.5, 0.05, 1.0, 1.4], [-0.6, 0.24, 0.86, 1.55, 4, 4], [2.4, 0.26, 0.86, 1.5, 4, 4], [3.3, 0.2, 0.92, 1.4, 4, 4], [3.9, 0.04, 1.05, 1.25]]), p, { seg: 18, k: 3 }); tag(b, "hatch", 0.55, s * 0.892, 1.2, 1.6, 0, s * PI / 2, 0, 0.4); tag(b, "grille", 0.5, s * 0.892, 1.2, 0.6, 0, s * PI / 2, 0, 0.35); }
    const gl = lidOf(u, b); glasshouse(gl, [[3.95, [[0.3, 1.66], [0.29, 1.72], [0.2, 1.78]]], [3.1, [[0.52, 1.82], [0.5, 2.2], [0.3, 2.45]]], [2.05, [[0.57, 2.0], [0.54, 2.42], [0.32, 2.66]]], [1.85, [[0.58, 2.1], [0.55, 2.68], [0.33, 2.94]]], [0.6, [[0.62, 2.3], [0.57, 2.82], [0.35, 3.08]]], [-0.1, [[0.6, 2.45], [0.5, 2.8], [0.3, 2.92]]]], A.tint);
    for (const [y, z] of [[1.5, 2.55], [2.0, 1.2]]) { rb(b, 0.5, 0.8, 0.12, A.dark, 0, y, z - 0.28, 0.05); crewman(u.crewG, 0, y, z, { helmet: A.suit }); }
    loft(b, skin([[-3.6, 0.1, 2.35, 2.6], [-2.2, 0.5, 2.2, 3.05, 3, 3], [-0.6, 0.62, 2.2, 3.28, 3, 3], [0.15, 0.5, 2.3, 3.12, 3, 3]]), p, { seg: 22 });
    for (const s of [-1, 1]) {
      can(b, s * 1.02, 2.62, -0.95, 0.4, 2.1, p, { out: -s * 0.04 }); rb(b, 0.5, 0.34, 0.9, A.night, s * 1.2, 2.5, -2.15, 0.08).rotation.y = -s * 0.5; rb(b, 0.5, 0.3, 1.2, p, s * 0.7, 2.45, -0.95, 0.06);
      pylon(b, s * 1.5, 1.45, 1.72, -0.05, 0.9, p); podG(b, s * 1.5, 1.24, -0.05, 0.23, 1.75, A.hawk); pylon(b, s * 2.3, 1.45, 1.68, -0.1, 0.8, p); rack4(b, s * 2.3, 1.22, -0.1);
      rod(b, V(s * 0.6, 1.05, 1.0), V(s * 1.08, 0.46, 1.4), 0.075, p, 10); rod(b, V(s * 0.75, 1.0, 1.9), V(s * 1.02, 0.5, 1.45), 0.04, A.steel, 8); tyre(b, s * 1.16, 0.42, 1.4, 0.42, 0.24);
      mark(b, K, s, -4.3, 4, 1.15, "ARMY#16181a"); mark(b, K, s, -6.0, 6, 0.42, "733#16181a"); mark(b, K, s, 2.3, 18, 0.34, "warn"); mark(b, K, s, -2.5, 2, 0.5, "hatch"); rb(u.fine, 0.05, 0.05, 0.7, A.steel, s * 0.72, 1.62, 0.9, 0.02);
    }
    foils(b, [[0.6, 1.78, 0.4, 1.25, 0.2], [2.6, 1.66, 0.15, 0.85, 0.13]], p); navs(b, 2.66, 1.66, -0.2);
    foil(b, [[0, 2.15, -6.6, 1.75, 0.24], [0, 2.7, -7.3, 1.35, 0.2], [0, 3.95, -8.2, 0.85, 0.14]], p, { v: true }); foils(b, [[0.1, 2.05, -7.6, 0.85, 0.11], [1.65, 2.05, -7.75, 0.62, 0.07]], p); tailRotor(u, b, 0.34, 3.45, -8.5, 1.3, 4, { ch: 0.22 });
    rod(b, V(0, 2.0, -7.7), V(0, 0.28, -8.35), 0.05, A.steel, 8); tyre(b, 0, 0.21, -8.4, 0.21, 0.13);
    xc(b, 0.2, 0.62, p, 0, 1.08, 4.98, 18); rb(b, 0.34, 0.26, 0.3, p, 0, 0.95, 4.85, 0.05); for (const [x, r] of [[0.2, 0.13], [-0.2, 0.1]]) zc(b, r, r, 0.05, A.lens, x, 1.1, 5.18, 14); xc(b, 0.1, 0.3, A.night, 0, 1.56, 4.72, 12); zc(b, 0.07, 0.07, 0.04, A.lens, 0, 1.57, 4.82, 10);
    rb(b, 0.3, 0.26, 0.5, A.steel, 0, 0.62, 2.75, 0.04); rb(b, 0.15, 0.2, 0.8, A.gun, 0, 0.5, 3.05, 0.03); zl(b, [[0.06, 0], [0.06, 0.4], [0.035, 0.42], [0.032, 1.35], [0.055, 1.37], [0.055, 1.6], [0.02, 1.6]], A.gun, 0, 0.6, 3.4, 10); tube(u.fine, [V(0.1, 0.62, 2.9), V(0.36, 0.7, 2.7), V(0.4, 0.95, 2.3)], 0.05, A.steel, 6, 4);
    cyl(b, 0.2, 0.55, p, 0, 3.15, -0.5, 14); rotor(u, b, 0, 3.92, -0.5, 6.2, 4, 28, { ch: 0.5, m: A.bladeG, mast: 0.7 }); ball(b, 0.62, A.lgrey, 0, 4.42, -0.5, 1, 0.5, 1, 20); cyl(b, 0.1, 0.4, A.steel, 0, 4.02, -0.5, 10);
    antenna(b, 0, 2.4, -3.8, 0.7); cutter(u.fine, 0, 1.6, 4.3, 0.7); for (const z of [-2.9, -4.9]) rb(u.fine, 0.03, 0.16, 0.24, A.dark, 0, 2.5, z, 0.01);
    u.muzzle = [b, V(0, 0.6, 5.2)]; u.hard = [V(-1.5, 1.2, 1), V(1.5, 1.2, 1)];
  });

  // the heavy gunship: a long armoured nose with a lance of a cannon, great round intakes and cyan running lights
  const makeGunship = (u0, v0, yaw = PI / 2) => kit("gunship", u0, v0, yaw, "heli", "Heavy gunship", { len: 17, wid: 7, r: 4.2, camDist: 24, camH: 3, weapon: "gun", alt: "missile", eye: V(0, 2.75, 3.0), rig: "heli", hs: heliHS(72, 13, 1.25) }, (u, b) => {
    const p = A.blue, K = skin([[-10.3, 0.12, 2.62, 3.02], [-7, 0.26, 2.36, 3.0], [-3.9, 0.55, 1.75, 3.05, 3, 3], [-1.6, 0.9, 1.15, 3.15, 3.4, 3], [0.6, 0.98, 1.0, 2.95, 3.6, 3], [2.5, 0.86, 1.0, 2.45, 3.4, 3], [4.2, 0.66, 1.1, 2.02, 3.4, 3], [5.6, 0.42, 1.26, 1.74, 3.4, 3], [6.3, 0.2, 1.38, 1.62, 3, 3]]); loft(b, K, p, { seg: 32 });
    const gl = lidOf(u, b); glasshouse(gl, [[4.7, [[0.3, 1.88], [0.28, 1.95], [0.18, 2.02]]], [3.7, [[0.6, 2.08], [0.56, 2.45], [0.32, 2.72]]], [2.5, [[0.72, 2.34], [0.66, 2.84], [0.38, 3.12]]], [1.3, [[0.76, 2.6], [0.68, 3.1], [0.4, 3.38]]], [0.1, [[0.74, 2.8], [0.62, 3.14], [0.36, 3.36]]], [-0.6, [[0.6, 2.95], [0.5, 3.1], [0.3, 3.2]]]], A.tint, 0.032, p);
    for (const [y, z] of [[1.95, 3.0], [2.4, 1.5]]) { rb(b, 0.55, 0.85, 0.12, A.dark, 0, y, z - 0.28, 0.05); crewman(u.crewG, 0, y, z, { helmet: A.night }); }
    loft(b, skin([[-5.2, 0.08, 2.8, 3.05], [-3, 0.6, 2.6, 3.55, 3, 3], [-0.8, 0.72, 2.7, 3.75, 3, 3], [-0.1, 0.5, 2.8, 3.5, 3, 3]]), p, { seg: 24 });
    for (const s of [-1, 1]) {
      can(b, s * 1.22, 2.92, -0.75, 0.62, 2.7, p, { out: -s * 0.05, blades: 15 }); rb(b, 0.6, 0.5, 1.5, p, s * 0.8, 2.6, -0.9, 0.1); zl(b, [[0.2, -0.9], [0.34, -0.5], [0.38, 0.3], [0.34, 0.5]], A.night, s * 1.42, 2.85, -2.35, 16);
      patch(b, K, mir(s, [[5.5, 8], [3.3, 10], [3.3, 16], [5.5, 16]]), A.lume); patch(b, K, mir(s, [[-0.6, -12], [-2.4, -6], [-2.4, 0], [-0.6, -5]]), A.lume); patch(b, K, mir(s, [[-6.2, 6], [-7.6, 6], [-7.6, 20], [-6.2, 20]]), A.lume);
      for (const [za, zb] of [[5.2, 2.2], [1.8, -0.5]]) seam(b, K, [[za, s > 0 ? -22 : 202], [zb, s > 0 ? -20 : 200]], 0.018, A.dark); patch(b, K, mir(s, [[3.4, -60], [0.2, -62], [0.2, -30], [3.4, -30]]), A.night, { off: 0.03 });
      for (const [x, y] of [[1.9, 1.5], [2.85, 1.42]]) { pylon(b, s * x, y, y + 0.42, -0.2, 1.1, p); } rb(b, 0.56, 0.5, 2.0, A.night, s * 1.9, 1.1, -0.15, 0.1); for (const dx of [-0.13, 0.13]) for (const dy of [0.14, 0.36]) zc(b, 0.085, 0.085, 0.04, A.dark, s * 1.9 + dx, 1.1 + dy, 0.86, 12); for (const d of [-0.16, 0.16]) msl(b, 2.1, 0.1, s * 2.85 + d, 1.28, -0.1, A.lgrey);
      rb(b, 0.5, 0.6, 1.5, p, s * 0.8, 0.82, 1.6, 0.16); rod(b, V(s * 1.0, 1.0, 1.7), V(s * 1.3, 0.5, 1.85), 0.08, A.steel, 10); tyre(b, s * 1.38, 0.44, 1.85, 0.44, 0.28);
      mark(b, K, s, -4.9, 8, 0.8, "X-7" + WH); mark(b, K, s, 0.4, -8, 0.5, "hatch"); mark(b, K, s, -3.2, 0, 0.55, "lowvis");
    }
    foils(b, [[0.7, 2.12, 0.6, 1.9, 0.28], [2.3, 1.95, 0.1, 1.4, 0.2], [3.45, 1.78, -0.3, 0.95, 0.13]], p); for (const s of [-1, 1]) { zl(b, [[0.02, -0.9], [0.12, -0.5], [0.13, 0.5], [0.02, 1.0]], A.night, s * 3.5, 1.78, -0.7, 10); } navs(b, 3.62, 1.78, -0.4);
    foil(b, [[0, 2.7, -8.2, 2.1, 0.3], [0, 4.0, -9.6, 1.4, 0.2], [0, 5.0, -10.5, 0.8, 0.14]], p, { v: true }); foil(b, [[0, 2.6, -8.9, 1.2, 0.2], [0, 1.7, -9.7, 0.7, 0.12]], p, { v: true }); foils(b, [[0.15, 2.85, -8.4, 1.1, 0.15], [1.9, 3.0, -9.1, 0.65, 0.09]], p); tailRotor(u, b, 0.36, 4.1, -10.3, 1.45, 5, { ch: 0.24, m: A.bladeG });
    zl(b, [[0.15, 0], [0.15, 0.5], [0.11, 0.55], [0.1, 1.25], [0.07, 1.3], [0.065, 2.2], [0.1, 2.24], [0.1, 2.55], [0.04, 2.55]], A.gun, 0, 1.49, 6.15, 14); for (const k of [0.7, 0.9, 1.1]) zc(b, 0.125, 0.125, 0.03, A.steel, 0, 1.49, 6.15 + k, 12);
    eoBall(b, 0, 0.98, 4.3, 0.26); rod(b, V(0, 2.55, -9.2), V(0, 0.3, -9.0), 0.06, A.steel, 8); tyre(b, 0, 0.22, -9.0, 0.22, 0.14);
    cyl(b, 0.24, 0.6, p, 0, 3.6, -0.5, 14); rotor(u, b, 0, 4.45, -0.5, 7.2, 5, 26, { ch: 0.64, m: A.bladeG, hub: 1.15, mast: 0.8, swept: 0.1, tip: null }); antenna(b, 0, 2.95, -5.4, 0.7);
    u.muzzle = [b, V(0, 1.49, 8.9)]; u.hard = [V(-2.85, 1.25, 1), V(2.85, 1.25, 1)];
  });

  // the tandem-rotor heavy lifter (night: the special-forces one, dark grey with a refuelling probe)
  const makeChinook = (u0, v0, yaw = PI / 2, night = false) => kit("chinook" + night, u0, v0, yaw, "heli", night ? "Special-forces transport helicopter" : "Heavy transport helicopter", { len: 16, wid: 6, r: 4.5, camDist: 28, camH: 3.5, alt: "para", eye: V(0.52, 2.72, 6.75), rig: "deck", hs: heliHS(50, 9, 0.9) }, (u, b) => {
    const p = night ? A.night : A.olive, K = skin([[-7.2, 0.95, 2.1, 3.5, 4, 4], [-5.6, 1.45, 1.1, 3.62, 4.5, 5], [-3, 1.5, 0.75, 3.52, 4.6, 6], [4.4, 1.5, 0.75, 3.5, 4.6, 6], [6.0, 1.44, 0.8, 3.42, 4, 4.8], [7.3, 1.22, 0.95, 2.98, 3.2, 3.6], [8.2, 0.82, 1.2, 2.3, 2.7, 2.7], [8.65, 0.3, 1.5, 1.95]]); loft(b, K, p, { seg: 36 });
    loft(b, skin([[3.2, 0.2, 3.3, 3.6], [4.3, 0.66, 3.2, 4.25, 3, 3], [5.6, 0.7, 3.2, 4.45, 3, 3], [6.7, 0.5, 3.0, 4.0, 3, 3], [7.3, 0.2, 2.9, 3.1]]), p, { seg: 22 });
    loft(b, skin([[-8.3, 0.22, 3.6, 5.2, 3, 3], [-7.4, 0.6, 3.1, 5.95, 3.2, 3], [-6.0, 0.78, 3.0, 6.05, 3.4, 3], [-4.6, 0.62, 3.1, 5.2, 3, 3], [-3.4, 0.22, 3.3, 3.75]]), p, { seg: 26 });
    tag(b, "hatch", 1.9, 0, 2.4, -7.22, 0, PI, 0, 1.0); patch(b, K, [[-7.1, -120], [-4.6, -120], [-4.6, -60], [-7.1, -60]], A.dgrey, { off: 0.02 });
    for (const s of [-1, 1]) {
      const c = sub(b, s * 1.5, 0, 0); loft(c, skin([[-5.9, 0.08, 0.8, 1.3], [-5.0, 0.44, 0.56, 1.55, 4, 4], [4.2, 0.44, 0.56, 1.55, 4, 4], [5.3, 0.1, 0.8, 1.3]]), p, { seg: 18, k: 3 }); for (const z of [-3.4, -1.2, 1.0, 3.0]) tag(b, "hatch", 0.9, s * 1.948, 1.05, z, 0, s * PI / 2, 0, 0.6);
      can(b, s * 1.5, 3.72, -6.1, 0.5, 2.3, night ? A.matte : A.dgrey, { lip: A.gun }); ball(b, 0.46, A.dark, s * 1.5, 3.72, -4.95, 1, 1, 0.9, 14); ball(b, 0.47, A.steel, s * 1.5, 3.72, -4.94, 1, 1, 0.9, 10).material = A.gun; rb(b, 0.7, 0.4, 1.2, p, s * 1.05, 3.5, -6.0, 0.1);
      for (let z = -3.2; z <= 3.3; z += 1.6) { const w = addMesh(b, new THREE.CircleGeometry(0.26, 18).rotateY(s * PI / 2), A.glass, s * 1.512, 2.55, z); w.castShadow = false; addMesh(b, new THREE.TorusGeometry(0.28, 0.03, 6, 20).rotateY(PI / 2), A.dark, s * 1.505, 2.55, z); }
      win(b, K, mir(s, [[7.72, 46], [6.75, 46], [6.95, 84], [7.6, 86]]), { m: A.glass, r: 0.025 }); win(b, K, mir(s, [[7.55, 8], [6.4, 8], [6.4, 38], [7.4, 40]]), { r: 0.025 }); win(b, K, mir(s, [[8.3, -34], [7.6, -34], [7.5, -4], [8.2, 0]]), { r: 0.02 });
      rb(b, 0.06, 1.5, 0.85, A.dark, s * 1.49, 1.35, 5.2, 0.02); if (s < 0) { tag(b, "door", 0.8, s * 1.526, 2.1, 5.2, 0, s * PI / 2, 0, 1.5); } else { rb(b, 0.1, 0.5, 0.5, A.gun, 1.55, 2.0, 5.2, 0.03); hmg(b, 1.75, 2.1, 5.2).rotation.y = 0.9; }
      mark(b, K, s, -0.4, -24, 1.7, "ARMY" + (night ? "#16181a" : WH)); mark(b, K, s, 5.9, -12, 0.55, "lowvis"); mark(b, K, s, -5.2, 10, 0.8, "187" + (night ? "#16181a" : WH));
      for (const e of [-0.2, 0.2]) tyre(b, s * 1.52 + e, 0.42, 4.1, 0.42, 0.22); rod(b, V(s * 1.5, 1.1, 4.1), V(s * 1.52, 0.42, 4.1), 0.09, A.steel, 8); tyre(b, s * 1.62, 0.42, -4.6, 0.42, 0.26); rod(b, V(s * 1.5, 1.1, -4.4), V(s * 1.6, 0.42, -4.6), 0.08, A.steel, 8);
      crewman(u.crewG, s * 0.52, 1.9, 6.6, { helmet: A.dgrey }); tube(u.fine, [V(s * 0.9, 3.55, -2.8), V(s * 0.9, 3.62, 0), V(s * 0.9, 3.55, 3)], 0.03, A.steel, 5, 4);
    }
    navs(b, 1.97, 1.2, 3.6); if (night) { zc(b, 0.075, 0.1, 6, A.dgrey, -1.25, 1.35, 8.4, 10); zl(b, [[0.1, 0], [0.16, 0.3], [0.16, 0.5], [0.05, 0.75]], A.steel, -1.25, 1.35, 11.4, 12); eoBall(b, 0.2, 1.1, 8.3, 0.26); ball(b, 0.35, A.matte, -0.6, 1.6, 8.15, 1, 1, 0.9, 14); } else eoBall(b, 0, 1.05, 7.9, 0.2);
    cyl(b, 0.28, 0.5, A.steel, 0, 4.35, 5.4, 14); cyl(b, 0.28, 0.5, A.steel, 0, 5.9, -6.5, 14); rotor(u, b, 0, 5.1, 5.4, 7.4, 3, 22, { ch: 0.74, hub: 1.35, m: night ? A.blade : A.bladeG, droop: 0.04 }); rotor(u, b, 0, 6.65, -6.5, 7.4, 3, -22, { ch: 0.74, hub: 1.35, m: night ? A.blade : A.bladeG, droop: 0.04 });
    antenna(b, 0.6, 3.5, 1.5, 0.8); rb(u.fine, 0.5, 0.12, 0.6, p, 0, 3.5, 0.5, 0.05); cutter(u.fine, 0, 3.1, 7.2);
  });

  // the light scout gunship: slim and bronze, with its tail rotor shrouded in the fin
  const makeLightAttack = (u0, v0, yaw = PI / 2) => kit("lightattack", u0, v0, yaw, "heli", "Light attack helicopter", { len: 13, wid: 5, r: 3.3, camDist: 18, camH: 2.4, weapon: "gun", alt: "missile", eye: V(0, 2.2, 2.2), rig: "heli", hs: heliHS(70, 13, 1.6) }, (u, b) => {
    const p = A.bronze, K = skin([[-7.2, 0.14, 2.0, 2.5], [-4.6, 0.22, 1.75, 2.38], [-2.4, 0.5, 1.2, 2.5, 3, 3], [-0.6, 0.68, 0.85, 2.45, 3, 3], [1.2, 0.66, 0.8, 2.15, 3, 3], [2.8, 0.54, 0.85, 1.78, 3, 3], [4.0, 0.36, 0.98, 1.52, 2.6, 2.6], [4.6, 0.14, 1.12, 1.36]]); loft(b, K, p, { seg: 30 });
    const gl = lidOf(u, b); glasshouse(gl, [[3.75, [[0.26, 1.58], [0.25, 1.64], [0.16, 1.7]]], [2.75, [[0.5, 1.78], [0.47, 2.14], [0.28, 2.42]]], [1.6, [[0.6, 1.98], [0.55, 2.5], [0.33, 2.8]]], [0.4, [[0.62, 2.2], [0.55, 2.7], [0.34, 2.98]]], [-0.3, [[0.56, 2.4], [0.48, 2.7], [0.3, 2.85]]]], A.tint, 0.03, p);
    for (const [y, z] of [[1.42, 2.2], [1.92, 0.85]]) { rb(b, 0.5, 0.8, 0.12, A.dark, 0, y, z - 0.28, 0.05); crewman(u.crewG, 0, y, z, { helmet: A.dgrey }); }
    loft(b, skin([[-4, 0.08, 2.3, 2.5], [-2.3, 0.55, 2.2, 3.0, 3, 3], [-0.7, 0.7, 2.3, 3.2, 3, 3], [-0.1, 0.5, 2.3, 3.0, 3, 3]]), p, { seg: 22 });
    for (const s of [-1, 1]) {
      can(b, s * 0.78, 2.8, -0.9, 0.32, 1.7, p); tube(b, [V(s * 0.6, 2.95, -2.1), V(s * 0.75, 3.05, -2.6), V(s * 0.95, 3.15, -2.95)], 0.16, A.gun, 10, 4);
      pylon(b, s * 1.35, 1.42, 1.68, -0.1, 0.8, p); podG(b, s * 1.35, 1.2, -0.1, 0.2, 1.6, A.night); pylon(b, s * 2.05, 1.42, 1.64, -0.1, 0.7, p); for (const [dx, dy] of [[-0.14, 0], [0.14, 0], [0, -0.2]]) msl(b, 1.7, 0.075, s * 2.05 + dx, 1.32 + dy, -0.1, A.lgrey);
      rod(b, V(s * 0.55, 1.0, 1.1), V(s * 1.0, 0.42, 1.35), 0.07, p, 10); tyre(b, s * 1.08, 0.37, 1.35, 0.37, 0.22); mark(b, K, s, -3.7, 2, 0.7, "021" + WH); mark(b, K, s, 0.3, 0, 0.5, "hatch"); patch(b, K, mir(s, [[1.6, -48], [0.1, -50], [0.1, -22], [1.6, -22]]), A.night, { off: 0.025 });
      foil(b, [[s * 1.35, 2.1, -6.4, 0.75, 0.08], [s * 1.5, 2.85, -6.85, 0.5, 0.05]], p, { v: true });
    }
    foils(b, [[0.55, 1.74, 0.35, 1.1, 0.18], [2.3, 1.62, 0.1, 0.75, 0.11]], p); navs(b, 2.36, 1.62, -0.2); foils(b, [[0.1, 2.25, -6.3, 0.8, 0.1], [1.4, 2.25, -6.4, 0.65, 0.07]], p);
    addMesh(b, new THREE.TorusGeometry(0.86, 0.2, 12, 32).scale(1, 1, 0.8).rotateY(PI / 2), p, 0, 2.5, -8.0); rb(b, 0.3, 0.5, 0.7, p, 0, 2.05, -7.2, 0.1); foil(b, [[0, 3.2, -7.2, 1.5, 0.26], [0, 4.5, -8.6, 0.75, 0.14]], p, { v: true }); rb(b, 0.12, 0.5, 0.5, p, 0, 1.15, -8.2, 0.05); for (const a of [0.5, 2.6, 4.7]) rod(b, V(-0.08, 2.5, -8.0), V(-0.08, 2.5 + Math.cos(a) * 0.74, -8.0 + Math.sin(a) * 0.74), 0.03, A.steel, 5);
    { const r = dynamic(sub(b, 0, 2.5, -8.0)); xc(r, 0.16, 0.24, A.steel, 0, 0, 0, 14); for (let k = 0; k < 11; k++) { const a = sub(r); a.rotation.x = k / 11 * PI * 2; const q = rb(a, 0.03, 0.54, 0.12, A.blade, 0, 0.14, 0, 0.01); q.rotation.y = 0.5; } discOf(u, r, 0.7, "x"); milSpin.push({ o: r, s: 44, axis: "x", unit: u }); }
    rod(b, V(0, 1.9, -6.6), V(0, 0.28, -7.1), 0.045, A.steel, 8); tyre(b, 0, 0.18, -7.1, 0.18, 0.12); eoBall(b, 0, 1.05, 4.62, 0.27, A.matte); rb(b, 0.22, 0.24, 0.5, A.steel, 0, 0.62, 2.9, 0.04); zc(b, 0.035, 0.035, 1.3, A.gun, 0, 0.72, 3.7, 8);
    cyl(b, 0.2, 0.5, p, 0, 3.05, -0.6, 14); rotor(u, b, 0, 3.78, -0.6, 5.9, 4, 30, { ch: 0.48, mast: 0.6, tip: null }); antenna(b, 0, 2.4, -3.4, 0.6); u.muzzle = [b, V(0, 0.72, 4.5)]; u.hard = [V(-2.05, 1.25, 1), V(2.05, 1.25, 1)];
  });

  // the little egg-shaped one the special forces ride on: open doors, skids, side benches and gun pods
  const makeLittleBird = (u0, v0, yaw = PI / 2) => kit("littlebird", u0, v0, yaw, "heli", "Light scout helicopter", { len: 9.5, wid: 4, r: 2.6, camDist: 13, camH: 2, weapon: "gun", alt: "rockets", eye: V(0.36, 1.88, 1.0), rig: "heli", hs: heliHS(62, 12, 1.8) }, (u, b) => {
    const p = A.matte, S = [[-2.3, 0.2, 1.4, 1.95], [-1.3, 0.62, 1.0, 2.36, 2.4, 2.6], [-0.3, 0.82, 0.74, 2.52, 2.5, 3], [0.8, 0.84, 0.7, 2.46, 2.4, 2.9], [1.7, 0.68, 0.8, 2.16, 2.2, 2.4], [2.25, 0.4, 1.0, 1.78], [2.5, 0.1, 1.25, 1.5]], K = skin(S), pt = (q, m, o = {}) => patch(b, K, q, m, { off: 0, n: 10, k: 12, ...o });
    loft(b, skin(S.slice(0, 3)), p, { seg: 28 }); pt([[-0.3, 52], [1.35, 62], [1.35, 118], [-0.3, 128]], p); pt([[-0.3, -158], [1.5, -158], [1.5, -22], [-0.3, -22]], p, { k: 18 }); for (const s of [-1, 1]) pt(mir(s, [[1.35, 62], [1.0, 62], [1.1, -22], [1.5, -22]]), p);
    const gl = lidOf(u, b); for (const s of [-1, 1]) { patch(gl, K, mir(s, [[2.5, 88], [1.35, 88], [1.45, 4], [2.5, 4]]), A.tint, { off: 0, n: 9, k: 10 }); patch(gl, K, mir(s, [[2.5, 0], [1.5, 0], [1.5, -88], [2.5, -88]]), A.tint, { off: 0, n: 8, k: 10 }); } for (const a of [90, 2, 178]) seam(b, K, [[1.35, a], [1.9, a], [2.48, a]], 0.03, p); seam(b, K, [[1.4, -60], [1.45, 0], [1.4, 45], [1.35, 90], [1.4, 135], [1.45, 180], [1.4, 240]], 0.035, p);
    box(b, 1.5, 0.05, 2.6, A.dark, 0, 0.84, 0.5); rb(b, 1.4, 1.35, 0.06, A.dark, 0, 0.9, -0.28, 0.02); rb(b, 0.62, 0.5, 0.2, A.gun, 0, 1.28, 1.72, 0.05).rotation.x = -0.3; tag(b, "mesh", 0.5, 0, 1.56, 1.6, -0.5, PI, 0, 0.3); rod(b, V(0, 0.86, 1.75), V(0, 1.3, 1.72), 0.08, A.gun, 8);
    for (const s of [-1, 1]) { rb(b, 0.5, 0.1, 0.5, A.cloth, s * 0.36, 1.05, 0.3, 0.04); rb(b, 0.48, 0.75, 0.1, A.cloth, s * 0.36, 1.1, 0.02, 0.04); crewman(u.crewG, s * 0.36, 1.08, 0.28, { helmet: A.matte, vis: A.rub, s: 0.94 }); rod(b, V(s * 0.36, 0.86, 0.95), V(s * 0.36, 1.35, 0.85), 0.018, A.gun, 5); }
    for (const s of [-1, 1]) {
      tube(b, [V(s * 0.95, 0.5, 2.15), V(s * 0.98, 0.14, 1.85), V(s * 0.98, 0.07, 1.4), V(s * 0.98, 0.07, -1.4), V(s * 0.98, 0.1, -1.7)], 0.05, A.gun, 8, 4); for (const z of [1.0, -0.7]) { rod(b, V(s * 0.5, 0.8, z * 0.8), V(s * 0.98, 0.1, z), 0.045, p, 8); rb(b, 0.14, 0.3, 0.2, p, s * 0.8, 0.28, z * 0.94, 0.04); }
      rb(b, 0.34, 0.05, 2.0, A.gun, s * 1.12, 0.68, 0.25, 0.02); for (const z of [-0.5, 0.95]) rod(b, V(s * 0.7, 0.78, z), V(s * 1.12, 0.7, z), 0.03, A.steel, 6); podG(b, s * 1.55, 0.85, 0.3, 0.18, 1.4, A.night); zl(b, [[0.04, -0.6], [0.14, -0.5], [0.15, 0.5], [0.08, 0.62]], A.gun, s * 1.2, 1.02, 0.4, 12); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; zc(b, 0.014, 0.014, 0.7, A.steel, s * 1.2 + Math.cos(a) * 0.05, 1.02 + Math.sin(a) * 0.05, 1.25, 5); } rod(b, V(s * 0.7, 0.95, 0.3), V(s * 1.6, 0.98, 0.3), 0.05, p, 8);
      mark(b, K, s, -1.2, 5, 0.5, "640" + WH);
    }
    const T = skin([[-6.4, 0.09, 1.72, 1.94], [-4, 0.14, 1.62, 1.94], [-2.1, 0.26, 1.46, 2.0]]); loft(b, T, p, { seg: 16 }); foil(b, [[0, 1.8, -5.6, 0.9, 0.12], [0, 3.15, -6.55, 0.6, 0.08]], p, { v: true }); foil(b, [[0, 1.8, -5.9, 0.6, 0.1], [0, 1.1, -6.4, 0.4, 0.06]], p, { v: true }); foils(b, [[0.02, 3.15, -6.5, 0.55, 0.07], [0.95, 3.15, -6.6, 0.42, 0.05]], p); for (const s of [-1, 1]) foil(b, [[s * 0.97, 2.98, -6.55, 0.5, 0.04], [s * 0.97, 3.4, -6.65, 0.4, 0.03]], p, { v: true }); tailRotor(u, b, 0.2, 1.86, -6.5, 0.8, 4, { ch: 0.12 });
    loft(b, skin([[-2.1, 0.1, 2.2, 2.35], [-1.2, 0.36, 2.3, 2.72, 3, 3], [0.1, 0.36, 2.35, 2.82, 3, 3], [0.6, 0.2, 2.4, 2.65]]), p, { seg: 18 }); tag(b, "mesh", 0.4, 0, 2.62, 0.5, -0.9, 0, 0, 0.3); zc(b, 0.14, 0.12, 0.5, A.gun, 0, 1.7, -2.45, 12); rotor(u, b, 0, 3.1, -0.3, 4.2, 6, 36, { ch: 0.26, hub: 0.7, mast: 0.5, tip: null }); eoBall(b, 0, 0.72, 2.35, 0.17, A.matte); antenna(b, 0.15, 2.5, -1.0, 0.5); navs(b, 1.0, 0.16, -1.5);
    u.muzzle = [b, V(1.2, 1.02, 1.9)]; u.hard = [V(-1.55, 0.85, 0.9), V(1.55, 0.85, 0.9)];
  });

  // the medium utility helicopter (rescue: red nose, orange band, winch and probe; otherwise grey with long-range tanks)
  const makeUtility = (u0, v0, yaw = PI / 2, rescue = false) => kit("utility" + rescue, u0, v0, yaw, "heli", rescue ? "Rescue helicopter" : "Utility helicopter", { len: 15.5, wid: 6, r: 4, camDist: 22, camH: 2.8, alt: "para", weapon: rescue ? undefined : "mg", eye: V(0.48, 2.2, 3.75), rig: "deck", hs: heliHS(64, 11, 1.2) }, (u, b) => {
    const p = rescue ? A.lgrey : A.dgrey, K = skin([[-8.5, 0.16, 2.3, 2.85], [-5.4, 0.42, 1.75, 2.7, 3, 3], [-3.0, 0.98, 1.02, 2.72, 3.6, 4], [-0.8, 1.14, 0.72, 2.75, 4.4, 5.5], [2.6, 1.14, 0.7, 2.7, 4.4, 5.5], [3.7, 1.05, 0.74, 2.6, 3.6, 4.4], [4.85, 0.9, 0.84, 2.08, 3, 3.6], [5.5, 0.7, 0.94, 1.74, 2.8, 3], [5.95, 0.3, 1.1, 1.5]]); loft(b, K, p, { seg: 36 });
    if (rescue) { const z1 = (a, b0, m) => { for (const s of [-1, 1]) patch(b, K, mir(s, [[a, -90], [b0, -90], [b0, 90], [a, 90]]), m, { n: 8, k: 16, off: 0.008 }); }; z1(5.93, 4.75, A.red); z1(1.0, -1.1, A.orange); z1(-1.1, -8.4, A.white); }
    loft(b, skin([[-4.4, 0.15, 2.55, 2.85], [-2.6, 0.75, 2.5, 3.3, 3.4, 3], [0.4, 0.82, 2.5, 3.5, 3.4, 3], [1.8, 0.6, 2.5, 3.24, 3, 3], [2.5, 0.2, 2.6, 2.78]]), p, { seg: 24 });
    for (const s of [-1, 1]) {
      can(b, s * 1.0, 3.1, -0.65, 0.36, 2.0, p); tube(b, [V(s * 1.0, 3.08, -1.5), V(s * 1.08, 3.08, -2.0), V(s * 1.35, 3.05, -2.35)], 0.23, A.gun, 12, 4);
      win(b, K, mir(s, [[5.02, 42], [4.1, 48], [3.85, 80], [4.72, 86]]), { r: 0.03 }); win(b, K, mir(s, [[4.75, 6], [3.2, 6], [3.2, 33], [4.2, 36]]), { r: 0.025 }); win(b, K, mir(s, [[5.5, -46], [4.6, -46], [4.6, -14], [5.3, -12]]), { r: 0.02 }); for (const z of [1.95, 0.85]) win(b, K, mir(s, [[z, 8], [z - 0.85, 8], [z - 0.85, 31], [z, 31]]), { r: 0.02 }); win(b, K, mir(s, [[2.85, 10], [2.25, 10], [2.25, 30], [2.85, 30]]), { r: 0.02 });
      tag(b, "door", 0.85, s * 1.135, 1.7, 3.0, 0, s * PI / 2, 0, 1.7); for (const y of [0.98, 2.45]) rb(b, 0.04, 0.05, 2.6, A.steel, s * 1.155, y, 0.1, 0.01); mark(b, K, s, 0.9, -22, 1.5, rescue ? "RESCUE#16181a" : "ARMY#16181a"); mark(b, K, s, -5.2, 5, 1.0, rescue ? "SAR 5#16181a" : "318#16181a"); if (rescue) mark(b, K, s, -3.1, -6, 0.6, "ringR"); else mark(b, K, s, -3.0, 4, 0.8, "lowvis");
      rod(b, V(s * 1.05, 1.0, 2.5), V(s * 1.42, 0.46, 2.95), 0.09, p, 10); rod(b, V(s * 1.12, 1.9, 2.9), V(s * 1.42, 0.5, 2.95), 0.06, A.steel, 8); tyre(b, s * 1.52, 0.43, 2.95, 0.43, 0.26); crewman(u.crewG, s * 0.48, 1.4, 3.65, { helmet: rescue ? A.white : A.dgrey });
      if (!rescue) { foil(b, [[s * 0.8, 2.75, 0.9, 1.0, 0.16], [s * 3.1, 2.45, 0.7, 0.8, 0.12]], p); rod(b, V(s * 1.1, 1.4, 0.4), V(s * 2.2, 2.5, 0.3), 0.05, p, 8); for (const x of [2.9]) { pylon(b, s * x, 2.05, 2.5, 0.3, 0.8, p); tank(b, s * x, 1.72, 0.3, 0.36, 3.4, A.grey); } const h = hmg(b, s * 1.35, 1.75, 2.5); h.rotation.y = s * 1.1; }
    }
    navs(b, rescue ? 1.18 : 3.16, rescue ? 1.2 : 2.45, 0.3); foil(b, [[0, 2.4, -7.2, 2.0, 0.3], [0, 4.45, -8.9, 1.0, 0.17]], rescue ? A.white : p, { v: true }); foils(b, [[0.1, 2.4, -7.5, 1.15, 0.14], [2.1, 2.4, -7.7, 0.85, 0.09]], rescue ? A.white : p); tailRotor(u, b, 0.4, 4.35, -9.25, 1.65, 4, { ch: 0.24, cant: -0.3 });
    rod(b, V(0, 1.95, -6.0), V(0, 0.3, -6.6), 0.06, A.steel, 8); tyre(b, 0, 0.27, -6.6, 0.27, 0.17); zc(b, 0.05, 0.07, 3.6, p, -0.95, 1.2, 6.6, 10); zl(b, [[0.07, 0], [0.11, 0.2], [0.11, 0.35], [0.03, 0.55]], A.steel, -0.95, 1.2, 8.4, 10);
    if (rescue) { rb(b, 0.5, 0.26, 0.3, A.steel, 1.3, 2.75, 1.5, 0.05); rod(b, V(1.0, 2.9, 1.5), V(1.65, 2.95, 1.5), 0.05, A.steel, 8); rod(b, V(1.6, 2.9, 1.5), V(1.6, 2.2, 1.5), 0.008, A.gun, 4); eoBall(b, 0, 0.92, 5.8, 0.26); } else { eoBall(b, 0, 0.9, 5.75, 0.28); ball(b, 0.3, A.matte, 0, 1.36, 5.85, 1, 0.85, 1, 14); }
    cyl(b, 0.24, 0.55, p, 0, 3.35, -0.2, 14); rotor(u, b, 0, 4.12, -0.2, 6.9, 4, 27, { ch: 0.54, mast: 0.6, hub: 1.1, tip: rescue ? A.red : A.yellow }); antenna(b, 0.3, 2.7, -3.4, 0.7); cutter(u.fine, 0, 2.6, 3.9); cutter(u.fine, 0, 0.55, 4.4); tube(u.fine, [V(0.25, 2.75, -3.6), V(0.3, 2.95, -5), V(0.14, 2.95, -7)], 0.015, A.steel, 4, 5);
    u.muzzle = [b, V(1.5, 1.8, 3.4)];
  });

  // the armed patrol helicopter: tall cabin windows, skids, a chin gun and end plates on its tail
  const makePatrolHeli = (u0, v0, yaw = PI / 2) => kit("patrolheli", u0, v0, yaw, "heli", "Armed patrol helicopter", { len: 14, wid: 5, r: 3.6, camDist: 20, camH: 2.6, weapon: "gun", alt: "rockets", eye: V(0.42, 2.25, 3.35), rig: "deck", hs: heliHS(66, 12, 1.4) }, (u, b) => {
    const p = A.putty, K = skin([[-8.0, 0.14, 2.45, 2.85], [-5.0, 0.28, 2.2, 2.85], [-2.9, 0.6, 1.7, 2.9, 3, 3], [-1.6, 0.94, 1.0, 2.9, 3.4, 4], [0.5, 1.02, 0.85, 2.86, 3.6, 4.6], [2.6, 0.98, 0.84, 2.74, 3.4, 4.2], [3.7, 0.82, 0.92, 2.3, 3, 3.4], [4.7, 0.5, 1.08, 1.72, 2.6, 2.8], [5.3, 0.14, 1.26, 1.46]]); loft(b, K, p, { seg: 34 });
    loft(b, skin([[-3.9, 0.12, 2.75, 2.95], [-2.2, 0.66, 2.7, 3.35, 3.2, 3], [0.2, 0.72, 2.7, 3.48, 3.2, 3], [1.4, 0.4, 2.7, 3.15, 3, 3], [1.9, 0.12, 2.75, 2.85]]), p, { seg: 22 });
    for (const s of [-1, 1]) {
      can(b, s * 0.78, 3.12, -0.7, 0.32, 1.8, p); tube(b, [V(s * 0.75, 3.12, -1.5), V(s * 0.85, 3.16, -2.0), V(s * 1.1, 3.22, -2.35)], 0.19, A.gun, 12, 4);
      win(b, K, mir(s, [[4.3, 40], [3.35, 42], [2.9, 80], [3.75, 86]]), { r: 0.028 }); win(b, K, mir(s, [[4.1, 2], [2.75, -4], [2.75, 33], [3.4, 36]]), { r: 0.025 }); win(b, K, mir(s, [[4.75, -42], [3.9, -44], [3.9, -14], [4.6, -12]]), { r: 0.02 }); win(b, K, mir(s, [[2.25, 2], [1.0, 2], [1.0, 33], [2.25, 33]]), { r: 0.025 }); win(b, K, mir(s, [[0.6, 4], [-0.5, 4], [-0.5, 32], [0.6, 32]]), { r: 0.025 });
      rb(b, 0.04, 0.05, 2.9, A.steel, s * 1.03, 1.02, 0.2, 0.01); tag(b, "door", 0.8, s * 0.97, 1.7, 2.9, 0, s * PI / 2, 0, 1.6); mark(b, K, s, -1.6, 5, 0.75, "tri"); mark(b, K, s, -4.6, 0, 0.8, "19#16181a");
      tube(b, [V(s * 1.18, 0.5, 2.9), V(s * 1.22, 0.16, 2.5), V(s * 1.22, 0.08, 2.0), V(s * 1.22, 0.08, -1.6), V(s * 1.22, 0.12, -1.9)], 0.06, A.gun, 8, 4); for (const z of [1.6, -0.9]) tube(b, [V(s * 0.3, 0.86, z), V(s * 0.85, 0.72, z), V(s * 1.22, 0.1, z)], 0.055, A.gun, 8, 4);
      rod(b, V(s * 0.9, 1.35, 0.6), V(s * 1.6, 1.3, 0.6), 0.06, p, 8); podG(b, s * 1.55, 1.02, 0.6, 0.2, 1.6, A.dgrey); rb(b, 0.12, 0.3, 0.7, p, s * 1.55, 1.1, 0.6, 0.03); crewman(u.crewG, s * 0.42, 1.45, 3.15, { helmet: A.white });
      foil(b, [[s * 1.35, 2.15, -6.9, 1.0, 0.09], [s * 1.35, 3.45, -7.4, 0.7, 0.06]], p, { v: true }); patch(b, K, mir(s, [[0.9, -62], [-1.2, -62], [-1.2, -34], [0.9, -34]]), A.dgrey, { off: 0.03 });
    }
    foils(b, [[0.1, 2.65, -6.8, 0.85, 0.11], [1.35, 2.65, -6.9, 0.75, 0.08]], p); foil(b, [[0, 2.6, -6.8, 1.6, 0.24], [0, 4.2, -8.2, 0.85, 0.14]], p, { v: true }); tailRotor(u, b, 0.3, 3.9, -8.3, 1.25, 4, { ch: 0.2 }); navs(b, 1.4, 3.0, -7.1);
    eoBall(b, 0, 1.0, 5.2, 0.24); cyl(b, 0.2, 0.2, A.steel, 0, 0.72, 4.2, 14); rb(b, 0.16, 0.18, 0.5, A.gun, 0, 0.6, 4.3, 0.03); zl(b, [[0.045, 0], [0.04, 0.9], [0.06, 0.92], [0.06, 1.1], [0.02, 1.1]], A.gun, 0, 0.69, 4.5, 10);
    cyl(b, 0.22, 0.5, p, 0, 3.35, -0.3, 14); rotor(u, b, 0, 4.1, -0.3, 6.4, 4, 28, { ch: 0.5, mast: 0.6 }); antenna(b, 0, 2.85, -3.6, 0.7); rod(b, V(0.35, 1.5, 5.0), V(0.35, 1.5, 5.9), 0.014, A.steel, 5); cutter(u.fine, 0, 2.5, 3.5);
    u.muzzle = [b, V(0, 0.69, 5.8)]; u.hard = [V(-1.55, 1.0, 1.2), V(1.55, 1.0, 1.2)];
  });

  // the tiltrotor: its engines swing from upright (hover) to forward (cruise) with speed; see dressMil (u.nac)
  const makeTiltrotor = (u0, v0, yaw = PI / 2) => kit("tiltrotor", u0, v0, yaw, "heli", "Tiltrotor", { len: 14.5, wid: 17, r: 5, camDist: 25, camH: 3, eye: V(0.42, 2.1, 4.7), rig: "deck", hs: heliHS(95, 12, 0.95) }, (u, b) => {
    const p = A.white, K = skin([[-7.6, 0.16, 2.6, 3.1], [-5, 0.66, 1.65, 3.05], [-2.4, 1.0, 0.95, 2.98, 2.3, 2.5], [2.8, 1.0, 0.92, 2.92, 2.3, 2.5], [4.4, 0.86, 0.98, 2.68, 2.2, 2.4], [5.9, 0.5, 1.1, 1.92], [7.2, 0.06, 1.3, 1.44]]); loft(b, K, p, { seg: 32 }); loft(b, skin([[-3.4, 0.1, 2.8, 2.95], [-1.6, 0.8, 2.6, 3.4, 3, 3], [1.2, 0.8, 2.6, 3.4, 3, 3], [2.4, 0.1, 2.75, 2.9]]), p, { seg: 22 });
    foils(b, [[0.6, 3.15, 1.1, 1.95, 0.38], [5.3, 3.3, 0.85, 1.7, 0.32]], p, { tip: false }); foil(b, [[0, 2.9, -5.1, 2.6, 0.36], [0, 5.2, -7.1, 1.6, 0.22]], p, { v: true }); foils(b, [[0.05, 5.25, -6.9, 1.5, 0.17], [2.6, 5.25, -7.3, 1.0, 0.1]], p); rb(b, 0.4, 0.2, 1.7, p, 0, 5.16, -7.7, 0.09);
    for (const s of [-1, 1]) {
      win(b, K, mir(s, [[5.25, 40], [4.3, 44], [3.95, 80], [4.85, 86]]), { r: 0.02 }); win(b, K, mir(s, [[4.75, 12], [3.7, 8], [3.7, 34], [4.35, 37]]), { r: 0.018 }); for (let z = 2.4; z > -2; z -= 1.05) win(b, K, mir(s, [[z, 12], [z - 0.5, 12], [z - 0.5, 33], [z, 33]]), { r: 0.014 });
      patch(b, K, mir(s, [[5.6, -14], [-5.6, -10], [-5.6, -2], [5.6, -6]]), A.navy, { n: 24, k: 2 }); mark(b, K, s, -5.0, 22, 1.1, "LAB-01#16181a"); if (s > 0) tag(b, "door", 0.75, 1.01, 1.85, 3.05, 0, PI / 2, 0, 1.5);
      const n = dynamic(sub(b, s * 5.75, 3.3, 0.1)); (u.nac ??= []).push(n); const q = sub(n); q.rotation.x = -PI / 2; loft(q, skin([[-1.7, 0.3, -0.34, 0.34], [-0.9, 0.46, -0.6, 0.5], [0.2, 0.5, -0.66, 0.54], [1.1, 0.42, -0.48, 0.46], [1.6, 0.26, -0.28, 0.28]]), p, { seg: 22 }); zc(q, 0.24, 0.24, 0.03, A.dark, 0, 0, -1.72, 14); rb(q, 0.5, 0.14, 0.24, A.dark, 0, -0.72, 0.85, 0.06); zl(q, [[0.28, 0], [0.24, 0.2], [0.12, 0.42], [0, 0.5]], p, 0, 0, 1.75, 16); ball(q, 0.05, s > 0 ? A.navR : A.navG, s * 0.5, 0, 0, 1, 1, 1.4, 6); rotor(u, n, 0, 1.85, 0, 3.7, 3, s * 30, { ch: 0.5, hub: 0.85, mast: 0.3, droop: 0, tip: A.white, swept: 0.1 });
      rod(b, V(s * 0.7, 1.2, -0.6), V(s * 1.1, 0.42, -0.7), 0.07, A.steel, 8); tyre(b, s * 1.18, 0.36, -0.7, 0.36, 0.22); crewman(u.crewG, s * 0.42, 1.28, 4.55, { helmet: A.white });
    }
    rod(b, V(0, 1.1, 4.5), V(0, 0.35, 4.7), 0.06, A.steel, 8); for (const e of [-0.12, 0.12]) tyre(b, e, 0.28, 4.7, 0.28, 0.14); rod(b, V(0.12, 1.4, 6.8), V(0.12, 1.4, 7.7), 0.014, A.steel, 5);
  });
