/* ==== FLOW START ==== (made from tools/flow by install.mjs: don't edit it in the page)
   The rivers' current, one for everything. FLOW.at(x, z) is how the water moves there, in m/s: Manning's formula from the river's fall, depth and
   width, quickest in the middle, slow at the banks. The picture (aFlow, aRun: tools/cine/water.js), swimmers, boats, cars and whatever floats
   all use it. FLOW.push: wading and swimming. FLOW.float: you go under and bob up. FLOW.ride: a car wades, floats, fills up and sinks. */
const FLOW = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), out = { vx: 0, vz: 0, v: 0, y: 0, sd: 0 };
  // speed (v), white water (f) and way so far (d) at every sample of a river
  function prep(S, depth) {
    if (S.flow) return S; const n = S.length; let d = 0; for (let i = 0; i < n; i++) { const s = S[i]; if (i) d += Math.hypot(s.x - S[i - 1].x, s.z - S[i - 1].z); s.d = d; s.bed = s.dp ?? depth; const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; s.dx = (b.x - a.x) / l; s.dz = (b.z - a.z) / l; }
    const raw = S.map((s, i) => { const a = S[Math.max(0, i - 2)], b = S[Math.min(n - 1, i + 2)], g = Math.max(0.00035, (a.y - b.y) / Math.max(1, b.d - a.d)); return clamp(Math.pow(s.bed * 0.6, 0.667) * Math.sqrt(g) / 0.036, 0.5, 4.6); });
    S.forEach((s, i) => { s.v = (raw[Math.max(0, i - 1)] + raw[i] * 2 + raw[Math.min(n - 1, i + 1)]) / 4 * Math.min(1, 0.15 + s.d / 90); const b = S[Math.min(n - 1, i + 1)], g = i < n - 1 ? (s.y - b.y) / Math.max(1, b.d - s.d) : 0; s.f = clamp(g * 9 + (s.v - 2.2) * 0.16, 0, 0.62); }); S.flow = true; return S;
  }
  const across = r => 1.22 * Math.pow(Math.max(0, 1 - r * r), 0.6);      // (r: 0 in the middle, 1 at the shore)
  const bedAt = (s, o) => o > s.w ? 0.5 - (o - s.w) * 0.28 : 0.5 + (s.bed - 0.5) * rvS(0, 16, s.w - o);
  function at(x, z) {
    out.vx = out.vz = out.v = 0; const q = riverQ(x, z); out.q = q; if (!q) return out; out.y = q.y; out.sd = q.sd; if (q.sd >= 0) return out;
    const S = q.riv ? prep(q.riv.S) : prep(RIVER.S, RIVER.depth), k = q.riv ? q.at : q.s; if (k < 0) return out; const i = Math.min(S.length - 2, Math.floor(k)), t = k - i, a = S[i], b = S[i + 1], w = a.w + (b.w - a.w) * t, v = (a.v + (b.v - a.v) * t) * across(clamp(1 + q.sd / w, 0, 1)), dx = a.dx + (b.dx - a.dx) * t, dz = a.dz + (b.dz - a.dz) * t, l = Math.hypot(dx, dz) || 1;
    out.vx = dx / l * v; out.vz = dz / l * v; out.v = v; return out;
  }
  /* ---- the surface: a strip of 300 m at a time, a row every 4 m, eleven across, closest where it gets shallow ---- */
  function ribbon(S0, depth, { step = HANDHELD ? 8 : 4, end = S0.length, skip = null, lift = 0.02, cap = true } = {}) {
    const S = prep(S0, depth), res = []; let pos, fl, run, idx, rows = 0;
    const begin = () => { pos = []; fl = []; run = []; idx = []; rows = 0; }, done = () => { if (rows > 1) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); const n = new Float32Array(pos.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute("normal", new THREE.BufferAttribute(n, 3)); g.setAttribute("aFlow", new THREE.Float32BufferAttribute(fl, 4)); g.setAttribute("aRun", new THREE.Float32BufferAttribute(run, 3)); g.setIndex(idx); res.push(g); } begin(); };
    const row = (x, z, y, w, bed, v, f, dx, dz, d, back = 0) => { const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const c = [w * 0.5, Math.max(w - 5, w * 0.62), Math.max(w - 1.8, w * 0.8), w + 0.6, w + 4], O = [...c.slice().reverse().map(o => -o), 0, ...c], s = { w, bed };
      for (const o0 of O) { const o = back ? o0 * Math.sqrt(Math.max(0, 1 - (back / (w + 4)) ** 2)) : o0, r = back ? Math.hypot(o, back) : Math.abs(o), sp = Math.max(0.04, v * across(clamp(r / w, 0, 1))); pos.push(x - dz * o - dx * back, y + lift, z + dx * o - dz * back); fl.push(dx * sp, dz * sp, f, Math.max(-0.6, bedAt(s, r))); run.push(o, d - back, 1); }
      if (rows++) { const p = (rows - 2) * 11; for (let k = 0; k < 10; k++) idx.push(p + k, p + k + 1, p + k + 11, p + k + 1, p + k + 12, p + k + 11); } };
    begin(); if (cap) { const s = S[0]; for (const b of [1, 0.97, 0.88, 0.72, 0.5, 0.25]) row(s.x, s.z, s.y, s.w, s.bed, s.v, 0, s.dx, s.dz, 0, b * (s.w + 4)); }
    for (let i = 0; i < end - 1; i++) { const a = S[i], b = S[i + 1], l = b.d - a.d, m = Math.max(1, Math.round(l / step)); if (skip?.(a) && skip(b)) { done(); continue; }
      const put = t => { const L = k => a[k] + (b[k] - a[k]) * t; row(L("x"), L("z"), L("y"), L("w"), L("bed"), L("v"), L("f"), L("dx"), L("dz"), L("d")); }; for (let j = 0; j < m; j++) put(j / m); if (i === end - 2) put(1); else if (rows > 300 / step) { put(1); done(); } }
    done(); return res;
  }
  // a pond or a lake: rings, so that it knows its depth (AQUA.flowOf measures it) and thins out at the shore
  function disc(r) { const R = [0, r * 0.45, r * 0.75, r - 14, r - 7, r - 3, r, r + 3, r + 6], N = 96, p = [], n = [], u = [], I = []; for (const [j, q] of R.entries()) for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; p.push(Math.cos(a) * q, 0, -Math.sin(a) * q); n.push(0, 1, 0); u.push(0, 0, 0.4); if (j) { const c = (j - 1) * N, e = (i + 1) % N; I.push(c + i, c + N + i, c + e, c + e, c + N + i, c + N + e); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setAttribute("aRun", new THREE.Float32BufferAttribute(u, 3)); g.setIndex(I); return g; }
  /* ---- you ---- */
  const splash = (x, y, z, n) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = 0.6 + Math.random() * 2.2; puff(V(x + Math.cos(a) * 0.3, y + 0.05, z + Math.sin(a) * 0.3), 0xeef6f8, 0.05 + Math.random() * 0.09, 0.35 + Math.random() * 0.35, V(Math.cos(a) * s, 1.4 + Math.random() * 2.6, Math.sin(a) * s), 1.6, 0.7); } };
  function push(dt) {      // the current takes you along, more the deeper you stand in it, and wading is slow
    const p = P.root.position, f = at(p.x, p.z); if (!f.q || f.sd >= 0) return; const dep = f.y - p.y; if (dep < 0.2 && !P.swim) return; const k = P.swim ? 1 : clamp((dep - 0.45) / 0.9, 0, 0.75); if (!P.swim) { const c = Math.exp(-dt * 11 * Math.min(1.1, dep)); P.vel.x *= c; P.vel.z *= c; }
    const hs = Math.hypot(P.vel.x - f.vx * k, P.vel.z - f.vz * k); if ((ringT -= dt * (0.4 + hs)) < 0) { ringT = 0.75; ring(p.x, f.y, p.z, P.swim ? 0.9 : 0.5); } if (k > 0) moveCharacter(f.vx * k * dt, f.vz * k * dt);
  }
  let ringT = 0, dip = 0, dipV = 0, wet = false;
  function float(p, wy, dt) {      // the water carries you: a spring, so a jump from a bridge takes you under first
    if (!wet) { dip = 0; dipV = 0; } if (p.y < wy - dip) { if (!wet || P.vy < -3) { const v = Math.min(16, Math.max(0, -P.vy)); if (v > 3) { dipV = v * 0.55; const y = waterLevelAt(p.x, p.z) ?? wy; splash(p.x, y, p.z, Math.min(40, 8 + v * 2.4)); ring(p.x, y, p.z, 1.2 + v * 0.12); sfx?.("splash", p); } } wet = true; P.vy = 0; P.grounded = true; }
    if (!wet) return; dipV += (-9 * dip - 3.6 * dipV) * dt; dip = clamp(dip + dipV * dt, -0.12, 3); if (P.grounded || p.y < wy - dip) { p.y = Math.max(wy - dip, terrainHeight(p.x, p.z) + 0.02); P.vy = 0; P.grounded = true; }
  }
  /* ---- a car in the river ---- */
  const open = (x, z) => { const q = riverQ(x, z); return !!q && q.sd < 0 && !JUNGLE.has(x, z); }, DRAUGHT = { truck: 1.35, van: 0.95, pickup: 0.95, forklift: 9, bike: 9 }, sinking = new Set();
  function ride(v, gp, dt) {
    const p = v.g.position, d = v.drive, f = at(p.x, p.z), dep = f.q && f.sd < 0 ? f.y - gp.y : 0; if (dep < 0.25 || d.y > f.y + 0.6) { if (v.flood) v.flood = Math.max(0, v.flood - dt * 0.15); return gp; }
    const base = DRAUGHT[v.kind] ?? (v.big || v.bus ? 1.35 : 0.8), deep = Math.min(dep, f.y - Math.min(d.y, f.y)), sp = Math.abs(d.speed); if (sp > 3 && (d.spl = (d.spl ?? 0) - dt) < 0) { d.spl = 0.09; const w = v.spec.halfW; for (const s of [-1, 1]) splash(p.x + v.fwd.x * v.len * 0.4 + v.fwd.z * s * w, f.y, p.z + v.fwd.z * v.len * 0.4 - v.fwd.x * s * w, 3); }
    const c = Math.exp(-dt * Math.min(2.4, deep * (0.7 + sp * 0.09))); d.speed *= c; d.lat *= c; if (dep < base) { const k = clamp((dep - 0.5) * 0.5, 0, 0.25); p.x += f.vx * k * dt; p.z += f.vz * k * dt; return gp; }
    v.flood = Math.min(1.2, (v.flood ?? 0) + dt / (base > 5 ? 2 : 11)); if (!v.wetSaid) { v.wetSaid = true; feed("🌊 The water is over the bonnet: the engine has died. Get out before it sinks!", "alert"); ring(p.x, f.y, p.z, 3); }
    const y = f.y - base - Math.max(0, v.flood - 0.35) * 6; if (y <= gp.y) { if (v.flood >= 1 || f.y - gp.y > 1.9 && v.flood > 0.8) v.sunk = true; return gp; } if (v.flood >= 1) v.sunk = true; p.x += f.vx * dt; p.z += f.vz * dt; d.yaw += f.v * 0.05 * dt; const t = clock.elapsedTime; d.vy = Math.max(d.vy, -4); return { ...gp, y: y + Math.sin(t * 1.7) * 0.04, pitch: -0.04 - 0.28 * v.flood + Math.sin(t * 1.3) * 0.02, roll: Math.sin(t * 1.1) * 0.035 };
  }
  /* ---- what floats: leaves, sticks, a few logs, and rings on the water ---- */
  const NL = HANDHELD ? 26 : 64, NR = 28, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), A = V(), B = V(), items = [], rings = []; let leaves = null, logs = null, ringM = null, rn = 0, live = false;
  function make() {
    const lg = new THREE.PlaneGeometry(0.2, 0.12).rotateX(-Math.PI / 2), bg = new THREE.CylinderGeometry(0.13, 0.17, 3.2, 8).rotateX(Math.PI / 2); leaves = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), NL); logs = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ color: 0x5a4532, roughness: 0.95 }), 7);
    const C = new THREE.Color(); for (let i = 0; i < NL; i++) leaves.setColorAt(i, C.set([0x9a7a2c, 0x6f7a2e, 0xa8562a, 0x55652c][i % 4])); for (let i = 0; i < NL + 7; i++) items.push({ log: i >= NL, x: 1e9, z: 0, a: i, s: 0.7 + (i * 0.37 % 1) * 0.8, e: (i * 0.61 % 1) * 6.28 });
    const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 30, 64, 64, 63); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.55, "rgba(255,255,255,.12)"); g.addColorStop(0.78, "rgba(255,255,255,.75)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    ringM = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), NR); for (let i = 0; i < NR; i++) { rings.push({ t: 9 }); ringM.setColorAt(i, C.set(0)); ringM.setMatrixAt(i, M.makeScale(0, 0, 0)); }
    for (const m of [leaves, logs, ringM]) { m.frustumCulled = false; m.castShadow = false; m.userData.noMirror = true; m.userData.dynamic = true; m.name = "afloat"; scene.add(m); }
  }
  function ring(x, y, z, s) { if (!ringM) return; Object.assign(rings[rn++ % NR], { x, y, z, s, t: 0 }); }
  function update(dt) {
    if (!ringM) return; const c = camera.position, v = P.vehicle; if (v?.sunk) { v.sunk = false; const p = v.g.position, y = waterLevelAt(p.x, p.z); v.drive.air = false; exitVehicle(); P.alight = null; P.root.visible = true; P.root.position.set(p.x + 1.5, y - 1, p.z + 1.5); feed("🌊 It has gone down. Swim for the bank!", "alert"); sinking.add(v); }
    if (v !== FLOW.last) { const o = FLOW.last; FLOW.last = v; if (o?.flood > 0.02) sinking.add(o); if (v) sinking.delete(v); if (v) v.wetSaid = false; }
    for (const o of sinking) { const p = o.g.position, f = at(p.x, p.z), g = terrainHeight(p.x, p.z); if (!f.q || f.sd >= 0 || p.y <= g + 0.03 || o === P.vehicle) { if (o !== P.vehicle) { p.y = Math.max(g, p.y); o.flood = 0; fitToGround(o); } sinking.delete(o); continue; } p.y = Math.max(g, p.y - 0.7 * dt); p.x += f.vx * 0.6 * dt; p.z += f.vz * 0.6 * dt; }
    const near = riverQ(c.x, c.z), on = !P.under && (!!near || !!FLOW.nearT && clock.elapsedTime < FLOW.nearT) && c.y < (near?.y ?? 0) + 90; if (near) FLOW.nearT = clock.elapsedTime + 6; if (on !== live) { live = on; leaves.visible = logs.visible = on; } const C = FLOW.col ??= new THREE.Color();
    if (on) { for (const [i, o] of items.entries()) { let f = at(o.x, o.z); if (!f.q || f.sd > (o.log ? -2.4 : -0.5) || Math.hypot(o.x - c.x, o.z - c.z) > 75) { for (let k = 0; k < 2; k++) { const a = Math.random() * 6.283, r = 8 + Math.random() * 62; o.x = c.x + Math.cos(a) * r; o.z = c.z + Math.sin(a) * r; f = at(o.x, o.z); if (f.q && f.sd < -2.6 && !JUNGLE.has(o.x, o.z)) break; o.x = 1e9; } if (o.x > 1e8) { (o.log ? logs : leaves).setMatrixAt(o.log ? i - NL : i, M.makeScale(0, 0, 0)); continue; } }
        o.e += dt * 0.5; const ed = 0.16 * f.v; o.x += (f.vx * 0.96 + Math.sin(o.e * 2.1 + i) * ed) * dt; o.z += (f.vz * 0.96 + Math.cos(o.e * 1.7 + i * 2) * ed) * dt; o.a += (o.log ? 0.06 : 0.5) * Math.sin(o.e + i) * dt; Q.setFromEuler(E.set(o.log ? Math.sin(o.e * 2) * 0.03 : 0, o.a, 0)); (o.log ? logs : leaves).setMatrixAt(o.log ? i - NL : i, M.compose(A.set(o.x, f.y + (o.log ? -0.02 : 0.045) + Math.sin(o.e * 3 + i) * 0.015, o.z), Q, B.setScalar(o.s))); }
      leaves.instanceMatrix.needsUpdate = logs.instanceMatrix.needsUpdate = true; }
    let any = false; for (const [i, r] of rings.entries()) { if (r.t > 2.6) continue; any = true; r.t += dt; const f = at(r.x, r.z); r.x += f.vx * dt; r.z += f.vz * dt; const k = r.t / 2.6, s = r.t > 2.6 ? 0 : r.s * (0.35 + k * 2.4); ringM.setMatrixAt(i, M.makeScale(s, 1, s).setPosition(r.x, r.y + 0.06, r.z)); ringM.setColorAt(i, C.setScalar(0.34 * (1 - k) * Math.min(1, hemi.intensity))); } if (any) { ringM.instanceMatrix.needsUpdate = true; ringM.instanceColor.needsUpdate = true; }
  }
  return { at, prep, ribbon, disc, push, float, ride, open, make, ring, update, items, sinking, get dip() { return dip; }, land: () => { wet = false; } };
})();
/* ==== FLOW END ==== */
