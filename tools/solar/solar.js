/* ==== SOLAR START ==== (made from tools/solar/solar.js by tools/solar/install.mjs: don't edit it here)
   The solar panels. SOLAR.face is one module: 60 cut-corner cells with their silver fingers and busbars on a white
   backsheet, behind a sheet of glass. The array on the site (SOLAR.array) has fixed racks, single panels on chrome
   posts, two big sun-following tables and a solar flower that opens at sunrise; the houses' roofs use MATS.pv. */
const SOLAR = (() => {
  const W = 1.04, L = 1.72, D = 0.04;                              // one module: across, up the slope, thick
  const cv = document.createElement("canvas"); cv.width = 768; cv.height = 1280;
  { const c = cv.getContext("2d"), rnd = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(77), F = 16, n = 6, m = 10, gx = (768 - 2 * F - 12) / n, gy = (1280 - 2 * F - 12) / m;
    c.fillStyle = "#c3c8cc"; c.fillRect(0, 0, 768, 1280); c.fillStyle = "#8d9398"; c.fillRect(F - 3, F - 3, 768 - 2 * F + 6, 1280 - 2 * F + 6);     // the frame's lip and the shadow under it
    c.fillStyle = "#dfe5ec"; c.fillRect(F, F, 768 - 2 * F, 1280 - 2 * F);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const x = F + 6 + i * gx + 2, y = F + 6 + j * gy + 2, w = gx - 4, h = gy - 4, k = 17, t = rnd() * 0.16 - 0.08;
      c.save(); c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + w - k, y); c.lineTo(x + w, y + k); c.lineTo(x + w, y + h - k); c.lineTo(x + w - k, y + h); c.lineTo(x + k, y + h); c.lineTo(x, y + h - k); c.lineTo(x, y + k); c.closePath(); c.clip();
      const g = c.createLinearGradient(x, y, x + w, y + h), q = v => Math.round(v * (1 + t)); g.addColorStop(0, `rgb(${q(17)},${q(32)},${q(124)})`); g.addColorStop(0.5, `rgb(${q(8)},${q(17)},${q(90)})`); g.addColorStop(1, `rgb(${q(14)},${q(27)},${q(112)})`);
      c.fillStyle = g; c.fillRect(x, y, w, h);
      c.fillStyle = "rgba(150,170,225,0.09)"; for (let f = 3; f < h; f += 5) c.fillRect(x, y + f, w, 1);                  // the fine fingers
      c.restore();
    }
    for (let i = 0; i < n; i++) for (const b of [0.2, 0.5, 0.8]) { const x = F + 6 + (i + b) * gx; c.fillStyle = "#c9d2e4"; c.fillRect(x - 1.5, F + 8, 3, 1280 - 2 * F - 16); }     // the busbars
  }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const face = new THREE.MeshPhysicalMaterial({ map, metalness: 0, roughness: 0.42, specularIntensity: 0.3, clearcoat: 1, clearcoatRoughness: 0.035, envMap: ENV, envMapIntensity: 0.8 }); face.userData.pv = 0.8;
  //SITE
  const metal = (c, r, k = 0.8) => std(c, { metalness: 0.85, roughness: r, envMap: ENV, envMapIntensity: k });
  const alu = metal(0xc9ced3, 0.35), galv = metal(0xa9aba6, 0.5, 0.6), zinc = metal(0xb5a87e, 0.45, 0.6), chrome = metal(0xe2e7ec, 0.12, 1.1), back = std(0xe9ecee, { roughness: 0.6 }), dark = std(0x23262b, { roughness: 0.6 }), white = std(0xeef1f3, { roughness: 0.35, envMap: ENV, envMapIntensity: 0.4 });
  const sGeo = new THREE.PlaneGeometry(W - 0.012, L - 0.012).rotateX(-Math.PI / 2);
  // one module lying flat, glass up, its top edge towards -z
  const module = (g, x, y, z) => {
    addMesh(g, sGeo, face, x, y + D - 0.004, z); box(g, W - 0.03, 0.006, L - 0.03, back, x, y + D - 0.014, z);
    for (const s of [-1, 1]) { box(g, 0.022, D, L, alu, x + s * (W / 2 - 0.011), y, z); box(g, W - 0.044, D, 0.022, alu, x, y, z + s * (L / 2 - 0.011)); }
    box(g, 0.14, 0.025, 0.1, dark, x, y, z - L / 2 + 0.2);         // the junction box and its two leads
    for (const s of [-1, 1]) box(g, 0.012, 0.012, 0.5, dark, x + s * 0.05, y - 0.004, z - L / 2 + 0.45);
  };
  const heads = [], S = { W, L, D, face, map, heads, mats: [face], kw: 0, kwh: 0, petals: null, open: 1, tone: null };
  const CAP = 15.2;                                                // kW, everything facing a high sun
  const head = (g, x, y, z) => { const yaw = dynamic(new THREE.Group()); yaw.position.set(x, y, z); g.add(yaw); const tilt = new THREE.Group(); yaw.add(tilt); const h = { yaw, tilt, y: 0.4, t: 0.6 }; yaw.rotation.y = h.y; tilt.rotation.x = h.t; heads.push(h); return h; };
  // four modules on a steel rack: ground rails, triangle legs, sloping beams, purlins with their ends showing
  const rack = (g, cx, cz) => {
    const a = 0.52, w = 4 * (W + 0.025), hy = 0.34 + Math.sin(a) * L / 2, sl = sub(g, cx, hy, cz); sl.rotation.x = a;
    for (let i = 0; i < 4; i++) module(sl, (i - 1.5) * (W + 0.025), 0, 0);
    for (const z of [-0.52, 0.52]) box(sl, w + 0.36, 0.06, 0.06, alu, 0, -0.065, z);
    for (let i = 0; i <= 4; i++) for (const z of [-0.52, 0.52]) box(sl, 0.05, 0.02, 0.07, dark, (i - 2) * (W + 0.025), D - 0.012, z);     // clamps
    for (const s of [-1, 1]) {
      const x = cx + s * w * 0.36, dz = Math.cos(a) * L / 2, zb = cz - dz + 0.08, zf = cz + dz - 0.08;
      box(sl, 0.07, 0.09, L + 0.1, zinc, s * w * 0.36, -0.155, 0);
      box(g, 0.09, 0.09, L + 0.7, galv, x, 0.06, cz);
      strut(g, V(x, 0.12, zb), V(x, hy + Math.sin(a) * L / 2 - 0.2, zb), 0.035, galv); strut(g, V(x, 0.12, zf), V(x, hy - Math.sin(a) * L / 2 - 0.05, zf), 0.035, galv);
      strut(g, V(x, 0.14, zf - 0.25), V(x, hy + Math.sin(a) * L / 2 - 0.35, zb), 0.022, galv);
    }
    for (const z of [cz - 0.7, cz + 0.72]) box(g, w + 0.3, 0.09, 0.09, zinc, cx, 0.15, z);
    for (let i = 0; i < 4; i++) box(g, W, 0.02, 1.3, dark, cx + (i - 1.5) * (W + 0.025), 0.06, cz);                       // ballast sheets under them
    box(g, 0.3, 0.4, 0.14, white, cx + w / 2 - 0.5, 0.42, cz - 0.78); strut(g, V(cx + w / 2 - 0.5, 0.06, cz - 0.78), V(cx + w / 2 - 0.5, 0.45, cz - 0.78), 0.025, dark);
  };
  // one panel on a chrome post with a bolted foot; it turns to face the sun
  const post = (g, x, z) => {
    cyl(g, 0.36, 0.05, dark, x, 0.06, z, 28); addMesh(g, new THREE.CylinderGeometry(0.2, 0.34, 0.12, 28), chrome, x, 0.17, z); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; cyl(g, 0.022, 0.05, alu, x + Math.cos(a) * 0.31, 0.1, z + Math.sin(a) * 0.31, 6); }
    cyl(g, 0.15, 0.5, chrome, x, 0.2, z, 24); cyl(g, 0.165, 0.05, dark, x, 0.68, z, 24); cyl(g, 0.075, 0.95, chrome, x, 0.7, z, 18);
    const h = head(g, x, 1.68, z), t = h.tilt; cyl(h.yaw, 0.1, 0.12, dark, 0, -0.1, 0, 16);
    module(t, 0, 0.1, 0); box(t, W * 0.9, 0.05, 0.06, galv, 0, 0.05, -0.4); box(t, W * 0.9, 0.05, 0.06, galv, 0, 0.05, 0.4); box(t, 0.08, 0.06, 1.0, galv, 0, 0.0, 0); mergeStatic(t);
  };
  // ten modules on one mast
  const table = (g, x, z) => {
    cyl(g, 0.8, 0.28, std(0xb7b2a8, { roughness: 0.95 }), x, 0.03, z, 24); addMesh(g, new THREE.CylinderGeometry(0.17, 0.25, 2.95, 20), galv, x, 1.78, z); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; cyl(g, 0.03, 0.1, dark, x + Math.cos(a) * 0.38, 0.31, z + Math.sin(a) * 0.38, 6); } cyl(g, 0.46, 0.04, galv, x, 0.31, z, 24);
    box(g, 0.34, 0.5, 0.18, white, x, 1.2, z + 0.27);
    const h = head(g, x, 3.35, z), t = h.tilt; cyl(h.yaw, 0.3, 0.2, dark, 0, -0.16, 0, 24); box(h.yaw, 0.5, 0.3, 0.34, galv, 0, 0, 0);
    const tube = addMesh(t, new THREE.CylinderGeometry(0.09, 0.09, 5.3, 16), galv, 0, 0.18, 0); tube.rotation.z = Math.PI / 2;
    for (const u of [-2.4, -1.2, 0, 1.2, 2.4]) box(t, 0.07, 0.09, 3.3, zinc, u, 0.27, 0); for (const w of [-1.35, -0.45, 0.45, 1.35]) box(t, 5.4, 0.05, 0.05, alu, 0, 0.36, w);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) module(t, (i - 2) * (W + 0.025), 0.41, s * (L / 2 + 0.015));
    mergeStatic(t);
  };
  // the solar flower: twelve petals that fan out at sunrise and fold down along the stem at night
  const flower = (g, x, z) => {
    addMesh(g, new THREE.CylinderGeometry(0.3, 0.62, 0.5, 28), white, x, 0.31, z); addMesh(g, new THREE.CylinderGeometry(0.13, 0.28, 1.9, 24), white, x, 1.5, z); cyl(g, 0.66, 0.03, dark, x, 0.05, z, 28);
    const h = head(g, x, 2.5, z), t = h.tilt; h.flower = true; addMesh(h.yaw, new THREE.SphereGeometry(0.2, 20, 14), chrome, 0, 0, 0); cyl(t, 0.3, 0.2, white, 0, 0.12, 0, 28); cyl(t, 0.2, 0.02, chrome, 0, 0.5, 0, 24); cyl(t, 0.1, 0.24, dark, 0, 0.28, 0, 16); mergeStatic(t);
    const r0 = 0.24, r1 = 2.0, w0 = 0.07, w1 = 0.515, P = [[-w0, r0], [w0, r0], [w1, r1 - 0.1], [w1 - 0.1, r1], [-w1 + 0.1, r1], [-w1, r1 - 0.1]], petal = (y, up, e) => { const p = [], u = [], n = []; for (let i = 1; i < 5; i++) for (const k of up ? [0, i + 1, i] : [0, i, i + 1]) { const [a, b] = P[k], c = Math.sign(a) * (Math.abs(a) - e), d = b + (k < 2 ? e : -e); p.push(c, y, d); u.push(0.5 + c / 1.2, 0.05 + d * 0.44); n.push(0, up ? 1 : -1, 0); } const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); q.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); q.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2)); return q; };
    S.petals = [[petal(0.008, true, 0.02), face], [petal(0.004, true, 0), alu], [petal(-0.006, false, 0), white]].map(([q, m]) => { const im = new THREE.InstancedMesh(q, m, 12); im.castShadow = im.receiveShadow = true; im.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.4, 0), 2.2); t.add(im); return im; });
    fan(1);
  };
  const _m = new THREE.Matrix4(), fan = k => { S.open = k; for (let i = 0; i < 12; i++) { _m.makeRotationY(i * Math.PI / 6 * k).setPosition(0, 0.33 + i * (0.011 - 0.0095 * k ** 8), 0); for (const im of S.petals) im.setMatrixAt(i, _m); } for (const im of S.petals) im.instanceMatrix.needsUpdate = true; };
  const scr = document.createElement("canvas"); scr.width = 256; scr.height = 160; const sc = scr.getContext("2d"), stex = new THREE.CanvasTexture(scr); stex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: stex, emissiveIntensity: 1, roughness: 0.3 });
  const sunK = h => { const e = Math.sin((h - 6) / 12 * Math.PI); return e <= 0 ? 0 : Math.min(1, e * 2.2) * (0.75 + 0.25 * e); };        // the sun-followers give nearly full power all day
  const draw = () => {
    const on = S.kw > 0.05; sc.fillStyle = "#061018"; sc.fillRect(0, 0, 256, 160); sc.textAlign = "left"; sc.fillStyle = on ? "#7dffb0" : "#ffb45a"; sc.font = "bold 15px Arial"; sc.fillText(on ? "● GENERATING" : "● NIGHT: PARKED", 12, 24);
    sc.fillStyle = "#ffffff"; sc.font = "bold 40px Arial"; sc.fillText(S.kw.toFixed(1) + " kW", 12, 68); sc.fillStyle = "#9fc4d8"; sc.font = "14px Arial"; sc.fillText("today " + S.kwh.toFixed(0) + " kWh", 12, 90);
    for (let i = 0; i < 48; i++) { const h = i / 2, k = sunK(h) * 46; sc.fillStyle = h <= dayHour ? "#ffcf4a" : "#24404f"; sc.fillRect(12 + i * 4.8, 150 - k, 3.6, k + 1); } stex.needsUpdate = true; };
  S.array = g => {
    dynamic(box(g, 21.4, 0.06, 14.6, std(0x9c968a, { roughness: 1 }), 0, 0, -0.5)).castShadow = false;       // (kept out of the merge: it would stripe itself with shadow)
    for (const s of [-1, 1]) { box(g, 21.6, 0.12, 0.14, back, 0, 0, -0.5 + s * 7.3); box(g, 0.14, 0.12, 14.6, back, s * 10.75, 0, -0.5); }
    for (const x of [-6, 0, 6]) rack(g, x, 5.2); for (const x of [-8, -4, 0, 4, 8]) post(g, x, 1.5); for (const x of [-5.6, 5.6]) table(g, x, -4.1); flower(g, 0, -4.4);
    for (const z of [3.4, -0.6]) box(g, 18.6, 0.09, 0.2, galv, -0.9, 0.06, z); box(g, 0.2, 0.09, 4.2, galv, -10.2, 0.06, 1.4);      // cable trays
    for (const z of [0.2, -1.3]) { box(g, 0.75, 1.9, 1.2, white, -10.2, 0.06, z); box(g, 0.8, 0.06, 1.26, dark, -10.2, 1.96, z); for (let i = 0; i < 7; i++) box(g, 0.02, 0.03, 0.8, dark, -9.82, 0.3 + i * 0.07, z); }
    const s = addMesh(g, new THREE.PlaneGeometry(0.72, 0.45), screen, -9.815, 1.5, 0.2); s.rotation.y = Math.PI / 2; sign(g, "INVERTER", 1.0, -9.815, 1.45, -1.3, Math.PI / 2, 0.28);
  };
  let stepT = 0, scrT = 0, ty = 0, tt = 0; const C = V(-18, 0, 44), dir = V(0, 1, 0);
  const near = (a, b, m) => a + Math.max(-m, Math.min(m, b - a));
  S.update = dt => {
    const day = dayHour > 5.8 && dayHour < 18.2, light = smooth(-0.12, 0.3, Math.sin((dayHour - 6) / 12 * Math.PI));
    if (!S.own) { S.own = true; const b = buildings.find(b => b.type === "solar"); for (const m of b?.mats ?? []) if (m.userData.pv) S.mats.push(m); }
    for (const m of S.mats) m.envMapIntensity = m.userData.pv * (0.05 + 0.95 * light);
    S.kw = near(S.kw, CAP * sunK(dayHour), dt * 6); if (dayHour < 0.1) S.kwh = 0; S.kwh += S.kw * dt * 24 / DAY_LENGTH;
    const d = camera.position.distanceTo(C), far = d > 320;
    if ((stepT -= dt) <= 0) { stepT = 0.8; dir.copy(sun.position).sub(sun.target.position).normalize(); ty = Math.atan2(dir.x, dir.z); tt = Math.min(1.2, Math.acos(Math.max(-1, Math.min(1, dir.y)))); }        // (trackers move in small steps)
    if (far && stepT < 0.8) { if (S.tone) S.tone.g.gain.value = 0; return; }
    let busy = 0; const m = far ? 9 : dt * 0.3;
    const open = near(S.open, day ? 1 : 0, far ? 1 : dt * 0.22); if (S.petals && open !== S.open) { fan(open); busy = 1; }
    for (const h of heads) {
      const y = day ? ty : 0, t = day ? tt : h.flower ? 1.45 : 0.06; if (Math.abs(y - h.y) + Math.abs(t - h.t) > 0.08) busy = 1;
      h.y = near(h.y, y, m); h.t = near(h.t, t, m); h.yaw.rotation.y = h.y; h.tilt.rotation.x = h.t;
    }
    if (d < 45 && (scrT -= dt) <= 0) { scrT = 1; draw(); }
    // the inverter's hum, and the drives' whirr while they turn a long way
    if (audio && !S.tone && d < 40 && audio.ctx.createOscillator) { const o = audio.ctx.createOscillator(), g = audio.ctx.createGain(); o.type = "triangle"; g.gain.value = 0; o.connect(g); g.connect(audio.master); o.start(); S.tone = { o, g }; }
    if (S.tone) { S.tone.o.frequency.value = busy ? 210 : 100; S.tone.g.gain.value = P.active ? (busy ? 0.03 : 0.018 * S.kw / CAP) / (1 + d * d * 0.02) : 0; }
  };
  return S;
})();
/* ==== SOLAR END ==== */
