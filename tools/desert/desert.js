/* =====================================================================
   Kaala Registan, the bone desert (the land: DES, desertLand). Local a (north-west, along its road) and b (north-east).
   - Bones: human skeletons in six poses, cattle, camels, horses and elephants, skulls (vertex-coloured, instanced), and the
     Giant: ribs you drive through, its skull beside the road.
   - A drowned-in-sand village with a well and a chhatri, a graveyard, a bus that never arrived, dead trees, red rocks.
   - The Restless (DES.dead): after dark, and by day near the graves, skeletons dig themselves out and walk at you. They
     can be shot, blown up or run over; they fall apart, and later another one gets up somewhere else.
   - Haze, sandstorms, dust devils, vultures, eyes in the dark, wind and whispers. updateDesert(dt, t) runs it all, only
     while you're near.
   ===================================================================== */
{
  let sd = 90210; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
  const BONE = [0.86, 0.8, 0.66], OLD = [0.7, 0.62, 0.48], DARK = [0.05, 0.04, 0.035], UP = V(0, 1, 0);
  const boneMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
  // ---- bones: parts collected with a colour, then merged ----
  const kit = () => {
    const L = [], add = (g, col = BONE, m = null) => {
      g = g.index ? g.toNonIndexed() : g; g.deleteAttribute("uv"); if (m) g.applyMatrix4(m);
      const p = g.attributes.position, c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const k = 0.86 + 0.14 * Math.sin(p.getX(i) * 31 + p.getY(i) * 23 + p.getZ(i) * 17); c[i * 3] = col[0] * k; c[i * 3 + 1] = col[1] * k; c[i * 3 + 2] = col[2] * k; }
      g.setAttribute("color", new THREE.BufferAttribute(c, 3)); L.push(g);
    };
    const K = { add, out: () => mergeGeometries(L),
      stick(a, b, r, col = BONE, r2 = r) { const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r2, r, l, 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); const m = a.clone().add(b).multiplyScalar(0.5); add(g.translate(m.x, m.y, m.z), col); },
      ball(p, r, col = BONE, sx = 1, sy = 1, sz = 1) { add(new THREE.SphereGeometry(r, 7, 5).scale(sx, sy, sz).translate(p.x, p.y, p.z), col); },
      limb(a, b, r) { K.stick(a, b, r * 0.75); K.ball(a, r * 1.45); K.ball(b, r * 1.45); },
      tube(pts, r, col = BONE, seg = 8, rad = 5) { add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, rad), col); },
      // a human skull at m (faces +z), a horned or long one for the animals
      skull(m, s = 1) { const T = g => add(g, BONE, m), D = g => add(g, DARK, m);
        T(new THREE.SphereGeometry(0.105 * s, 10, 8).scale(0.86, 0.95, 1.08).translate(0, 0.05 * s, -0.01 * s)); T(new THREE.BoxGeometry(0.115 * s, 0.08 * s, 0.07 * s).translate(0, -0.045 * s, 0.065 * s)); T(new THREE.BoxGeometry(0.105 * s, 0.032 * s, 0.09 * s).rotateX(0.24).translate(0, -0.12 * s, 0.055 * s));
        for (const x of [-1, 1]) { D(new THREE.SphereGeometry(0.029 * s, 7, 6).translate(x * 0.04 * s, 0.025 * s, 0.088 * s)); T(new THREE.BoxGeometry(0.02 * s, 0.09 * s, 0.03 * s).translate(x * 0.054 * s, -0.08 * s, 0.02 * s)); }
        D(new THREE.ConeGeometry(0.014 * s, 0.035 * s, 3).translate(0, -0.018 * s, 0.101 * s)); D(new THREE.BoxGeometry(0.075 * s, 0.018 * s, 0.01 * s).translate(0, -0.093 * s, 0.1 * s)); for (let k = -3; k <= 3; k++) T(new THREE.BoxGeometry(0.008 * s, 0.022 * s, 0.012 * s).translate(k * 0.0115 * s, -0.091 * s, 0.101 * s)); },
      // spine, ribs, pelvis and shoulder blades, standing up from the hips at the origin
      torso(m) { const N = kit(); for (let k = 0; k < 11; k++) N.ball(V(0, 0.03 + k * 0.048, -0.05 - 0.02 * Math.sin(k * 0.35)), 0.024, BONE, 1.2, 0.8, 1);
        for (let k = 0; k < 7; k++) { const y = 0.24 + k * 0.042, w = 0.13 + 0.03 * Math.sin((k + 1) * 0.42); for (const s of [-1, 1]) N.tube([V(0, y + 0.02, -0.06), V(s * w * 0.8, y + 0.02, -0.075), V(s * w * 1.08, y - 0.02, 0.01), V(s * w * 0.6, y - 0.05, 0.09), V(s * 0.02, y - 0.03, 0.105)], 0.0085, BONE, 7, 4); }
        N.stick(V(0, 0.22, 0.105), V(0, 0.48, 0.085), 0.016); N.stick(V(-0.18, 0.5, 0), V(0.18, 0.5, 0), 0.012);
        for (const s of [-1, 1]) { N.add(new THREE.TorusGeometry(0.075, 0.02, 4, 8).rotateY(s * 0.7).scale(1, 0.95, 0.8).translate(s * 0.07, 0.01, -0.01)); N.add(new THREE.BoxGeometry(0.09, 0.12, 0.012).rotateZ(s * 0.3).translate(s * 0.12, 0.43, -0.09)); }
        const g = N.out(); if (m) g.applyMatrix4(m); L.push(g); },
      hand(p, d) { for (let k = -2; k <= 2; k++) K.stick(p, p.clone().addScaledVector(d, 0.13).add(V(k * 0.02, 0.01 * (2 - Math.abs(k)), k * 0.012)), 0.006); } };
    return K;
  };
  const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), V(s, s, s));
  // a skeleton from where its hips, head, hands, elbows, knees and feet are
  const human = o => { const K = kit(), T = mat4(...o.hip), sh = s => V(s * 0.19, 0.49, 0).applyMatrix4(T), hp = s => V(s * 0.1, -0.01, 0).applyMatrix4(T); K.torso(T);
    K.skull(new THREE.Matrix4().multiplyMatrices(T, mat4(0, 0.68, 0.02, ...(o.head ?? [0, 0, 0])))); K.stick(V(0, 0.52, -0.04).applyMatrix4(T), V(0, 0.62, 0).applyMatrix4(T), 0.02);
    [-1, 1].forEach((s, i) => { const [ex, ey, ez, hx, hy, hz] = o.arms[i], e = V(ex, ey, ez), h = V(hx, hy, hz); K.limb(sh(s), e, 0.02); K.limb(e, h, 0.015); K.hand(h, h.clone().sub(e).normalize());
      if (o.legs) { const [kx, ky, kz, fx, fy, fz] = o.legs[i], k = V(kx, ky, kz), f = V(fx, fy, fz); K.limb(hp(s), k, 0.026); K.limb(k, f, 0.02); K.stick(f, f.clone().add(V(0, 0.02, 0.18).applyEuler(new THREE.Euler(o.foot ?? 0, 0, 0))), 0.018); } });
    return K.out(); };
  const H = -Math.PI / 2, HUMANS_G = [
    human({ hip: [0, 0.08, 0, H, 0, 0], head: [0.2, 0.5, 0], arms: [[-0.42, 0.06, -0.4, -0.6, 0.04, -0.72], [0.4, 0.06, -0.25, 0.3, 0.12, 0.05]], legs: [[-0.18, 0.1, 0.45, -0.14, 0.05, 0.9], [0.24, 0.22, 0.4, 0.2, 0.05, 0.8]], foot: -1.2 }),          // on its back
    human({ hip: [0, 0.1, 0, 1.45, 0, 0], head: [-0.9, 0.1, 0], arms: [[-0.3, 0.05, 0.75, -0.2, 0.04, 1.05], [0.42, 0.08, 0.35, 0.5, 0.04, 0.65]], legs: [[-0.12, 0.06, -0.45, -0.16, 0.05, -0.9], [0.34, 0.08, -0.2, 0.3, 0.05, -0.65]], foot: 2.6 }),   // crawled till it couldn't
    human({ hip: [0, 0.1, 0, -0.22, 0, 0.06], head: [0.55, 0.2, 0.15], arms: [[-0.34, 0.32, 0.02, -0.4, 0.05, 0.2], [0.32, 0.34, 0.05, 0.22, 0.2, 0.3]], legs: [[-0.15, 0.12, 0.46, -0.2, 0.06, 0.92], [0.16, 0.42, 0.32, 0.18, 0.05, 0.6]], foot: -0.7 }),   // sat down against something
    human({ hip: [0, -0.22, 0, 0.25, 0, 0.1], head: [-0.6, 0.2, 0], arms: [[-0.36, 0.5, 0.2, -0.42, 0.85, 0.3], [0.34, 0.12, 0.25, 0.3, 0.02, 0.52]] }),                                                                                            // half out of the sand
    human({ hip: [0, 0.42, -0.1, 0.55, 0, 0], head: [0.5, 0, 0], arms: [[-0.2, 0.55, 0.42, -0.03, 0.72, 0.52], [0.2, 0.55, 0.42, 0.03, 0.72, 0.52]], legs: [[-0.12, 0.05, 0.1, -0.12, 0.05, -0.36], [0.12, 0.05, 0.1, 0.12, 0.05, -0.36]], foot: 3 }),   // on its knees
    (() => { const K = kit(); K.limb(V(0, -0.2, 0), V(0.03, 0.42, 0.05), 0.022); for (let k = -2; k <= 2; k++) K.tube([V(0.03, 0.42, 0.05), V(0.03 + k * 0.03, 0.52, 0.06), V(0.03 + k * 0.045, 0.6, 0.11)], 0.009, BONE, 4, 4); return K.out(); })() ];   // just an arm, reaching up
  // four-legged ones, standing at their height; the dead ones are laid on their side when they're placed
  const beast = o => { const K = kit(), y = o.h, L = o.len; const spine = [V(0, y * 0.93, -L / 2), V(0, y * 1.02 + (o.hump ?? 0) * 0.4, 0), V(0, y, L / 2), V(0, y + o.neck[0] * 0.45, L / 2 + o.neck[1] * 0.6), V(0, y + o.neck[0], L / 2 + o.neck[1])], cv = new THREE.CatmullRomCurve3(spine);
    for (let k = 0; k <= 26; k++) { const p = cv.getPoint(k / 26); K.ball(p, o.r * 0.6, BONE, 0.9, 0.9, 0.8); if (k < 17) K.stick(p, p.clone().add(V(0, o.r * (o.hump && k > 5 && k < 12 ? 4.5 : 2.2), -o.r)), o.r * 0.22); }
    K.tube([V(0, y * 0.93, -L / 2), V(0, y * 0.85, -L * 0.62), V(0, y * 0.5, -L * 0.66)], o.r * 0.25);
    for (let k = 0; k < 9; k++) { const z = -L * 0.2 + k * L * 0.075, w = o.w * (0.8 + 0.25 * Math.sin(k * 0.4)); for (const s of [-1, 1]) K.tube([V(0, y, z), V(s * w, y * 0.93, z - 0.02), V(s * w * 1.05, y * 0.68, z + 0.04), V(s * w * 0.35, y * 0.52, z + 0.1)], o.r * 0.24, BONE, 7, 4); }
    for (const [z, f] of [[-L * 0.45, -1], [L * 0.42, 1]]) for (const s of [-1, 1]) { const a = V(s * o.w * 0.6, y * 0.88, z), b = V(s * o.w * 0.7, y * 0.5, z + f * -0.06 * L), c = V(s * o.w * 0.7, y * 0.24, z + 0.04 * L), d = V(s * o.w * 0.7, 0.03, z); K.limb(a, b, o.r * 0.6); K.limb(b, c, o.r * 0.48); K.limb(c, d, o.r * 0.4); K.add(new THREE.BoxGeometry(o.r * 1.6, o.r, o.r * 2).translate(d.x, 0.03, d.z + 0.02), OLD); }
    K.ball(V(0, y * 0.88, -L * 0.46), o.r * 1.6, BONE, 1.8, 0.8, 1.2);
    const h = spine[4], q = o.head, T = mat4(h.x, h.y, h.z, 0.55); const A = (g, c) => K.add(g, c, T);
    A(new THREE.SphereGeometry(q * 0.34, 8, 6).scale(0.8, 0.9, 1)); A(new THREE.CylinderGeometry(q * 0.13, q * 0.27, q * 0.85, 6).rotateX(Math.PI / 2).scale(0.85, 0.9, 1).translate(0, -q * 0.03, q * 0.55)); A(new THREE.BoxGeometry(q * 0.24, q * 0.07, q * 0.85).rotateX(0.16).translate(0, -q * 0.3, q * 0.45));
    for (const s of [-1, 1]) { A(new THREE.SphereGeometry(q * 0.1, 6, 5).translate(s * q * 0.23, q * 0.08, q * 0.16), DARK); A(new THREE.SphereGeometry(q * 0.045, 5, 4).translate(s * q * 0.06, 0, q * 0.95), DARK);
      if (o.horn) { const c = [V(s * q * 0.2, q * 0.25, -q * 0.05), V(s * q * 0.75, q * 0.35, 0), V(s * q * 0.95, q * 0.85, q * 0.15)]; K.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 7, q * 0.055, 5), OLD, T); }
      if (o.tusk) K.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * q * 0.2, -q * 0.15, q * 0.5), V(s * q * 0.32, -q * 0.55, q * 1.1), V(s * q * 0.22, -q * 0.3, q * 1.8)]), 8, q * 0.07, 6), BONE, T); }
    return K.out(); };
  const BEASTS = [beast({ h: 1.35, len: 1.7, w: 0.33, r: 0.05, neck: [0.1, 0.55], head: 0.5, horn: true }), beast({ h: 1.85, len: 1.8, w: 0.36, r: 0.055, neck: [0.65, 0.95], head: 0.5, hump: 1 }),
    beast({ h: 1.5, len: 1.7, w: 0.3, r: 0.048, neck: [0.6, 0.6], head: 0.52 }), beast({ h: 2.9, len: 3, w: 0.75, r: 0.12, neck: [0.15, 0.75], head: 0.95, tusk: true })];
  const SKULL = (() => { const K = kit(); K.skull(mat4(0, 0.1, 0, -0.15)); return K.out(); })(), HORNED = (() => { const K = kit(); const q = 0.5; K.add(new THREE.SphereGeometry(0.17, 8, 6).translate(0, 0.14, 0)); K.add(new THREE.CylinderGeometry(0.06, 0.13, 0.42, 6).rotateX(Math.PI / 2 + 0.2).translate(0, 0.09, 0.26)); for (const s of [-1, 1]) { K.ball(V(s * 0.11, 0.17, 0.09), 0.045, DARK); K.tube([V(s * 0.1, 0.24, -0.03), V(s * q * 0.8, 0.3, 0), V(s * q, 0.58, 0.08)], 0.027, OLD, 7, 5); } return K.out(); })();
  const LONGBONE = (() => { const K = kit(); K.limb(V(-0.22, 0.035, 0), V(0.22, 0.035, 0.05), 0.026); return K.out(); })();
  // dead trees: bare forked limbs
  const deadTree3 = k => { const K = kit(), W = [0.23, 0.18, 0.14], grow = (p, d, l, r, n) => { const e = p.clone().addScaledVector(d, l); K.stick(p, e, r, W, r * 0.62); if (!n) return; for (let i = 0; i < (n > 2 ? 3 : 2); i++) grow(e, d.clone().add(V(rr(-0.8, 0.8), rr(-0.15, 0.5), rr(-0.8, 0.8))).normalize(), l * rr(0.55, 0.8), r * 0.6, n - 1); }; grow(V(0, -0.3, 0), V(rr(-0.15, 0.15), 1, rr(-0.15, 0.15)).normalize(), rr(1.7, 2.4), 0.2 - k * 0.03, 4); return K.out(); };

  // ---- placing them ----
  const lists = new Map(), put = (geo, x, y, z, yaw = 0, s = 1, rx = 0, rz = 0, mat = boneMat, tint = 1) => { if (!lists.has(geo)) lists.set(geo, { mat, L: [] }); lists.get(geo).L.push([mat4(x, y, z, rx, yaw, rz, s), tint]); };
  const spot = (a, b) => { const p = desW(a, b); return { x: p.x, z: p.z, y: terrainHeight(p.x, p.z) }; }, roadD = (x, z) => townRoadD(x, z);
  const flatAt = (x, z) => Math.hypot(terrainHeight(x + 1.5, z) - terrainHeight(x - 1.5, z), terrainHeight(x, z + 1.5) - terrainHeight(x, z - 1.5)) / 3;
  const random = (R, clear) => { for (let k = 0; k < 60; k++) { const t = rnd() * 6.283, r = Math.sqrt(rnd()) * R, p = spot(Math.cos(t) * r, Math.sin(t) * r); if (roadD(p.x, p.z) > clear && desEdge(p.x, p.z) < -20) return p; } return null; };
  const layBeast = (p, k, yaw = rnd() * 6.28, sink = 0.12, s = rr(0.9, 1.15)) => { const h = [1.35, 1.85, 1.5, 2.9][k], w = [0.33, 0.36, 0.3, 0.75][k]; put(BEASTS[k], p.x, p.y + w * 0.75 - sink * h * 0.3, p.z, yaw, s, 0, 1.38, boneMat, rr(0.85, 1.05)); };
  const group = new THREE.Group(); scene.add(group); DES.group = group;
  // the dead lie everywhere, more of them near the road (they were trying to get out)
  for (let i = 0; i < 540; i++) { const p = random(800, 7); if (!p) continue; const k = Math.floor(rnd() * 6); if (flatAt(p.x, p.z) > 0.5 && k < 5) continue; put(HUMANS_G[k], p.x, p.y, p.z, rnd() * 6.28, rr(0.94, 1.06), 0, 0, boneMat, rr(0.8, 1.05)); }
  const road = SPANS.plan.find(q => q.name === "Registan Road")?.pts ?? [];
  for (let i = 30; i < road.length - 30; i += 3) { const p = road[i], [a, b] = desAB(p.x, p.z), sd = i % 2 ? 1 : -1, d = rr(7, 15); if (desEdge(p.x, p.z) > -10 || desGorge(a, b) > 0) continue; const q = spot(a, b + sd * d); if (rnd() < 0.55) put(HUMANS_G[Math.floor(rnd() * 6)], q.x, q.y, q.z, rnd() * 6.28, 1, 0, 0, boneMat, rr(0.85, 1.05)); else put(rnd() < 0.5 ? SKULL : HORNED, q.x, q.y, q.z, rnd() * 6.28, rr(1, 1.3)); }
  for (let i = 0; i < 175; i++) { const p = random(780, 9); if (p && flatAt(p.x, p.z) < 0.6) layBeast(p, [0, 0, 1, 1, 2, 3][Math.floor(rnd() * 6)]); }
  for (let i = 0; i < 95; i++) { const p = random(760, 9); if (!p) continue; for (let k = 0; k < 9; k++) { const x = p.x + rr(-1.1, 1.1), z = p.z + rr(-1.1, 1.1); put(rnd() < 0.55 ? SKULL : LONGBONE, x, terrainHeight(x, z) - 0.02 + (k > 6 ? 0.14 : 0), z, rnd() * 6.28, rr(0.9, 1.2), rr(-0.4, 0.4)); } }   // heaps of skulls
  // where they fell together: round the bus, the well, the graveyard gate and in five places beside the road
  { const mid = road.filter(p => desEdge(p.x, p.z) < -60), at = [[-172, 40, 13], [-30, 165, 24], [-6, -118, 18], ...[0.12, 0.3, 0.46, 0.7, 0.88].map((k, i) => { const q = mid[Math.floor(k * mid.length)]; if (!q) return null; const [a, b] = desAB(q.x, q.z); return [a, b + (i % 2 ? 17 : -17), 11]; }).filter(Boolean)];
    for (const [a, b, r] of at) for (let i = 0; i < 26; i++) { const t = rnd() * 6.283, d = 3 + Math.sqrt(rnd()) * r, p = spot(a + Math.cos(t) * d, b + Math.sin(t) * d), k = rnd(); if (roadD(p.x, p.z) < 6 || flatAt(p.x, p.z) > 0.6) continue;
      if (k < 0.62) put(HUMANS_G[Math.floor(rnd() * 6)], p.x, p.y, p.z, rnd() * 6.28, rr(0.94, 1.06), 0, 0, boneMat, rr(0.8, 1.05)); else if (k < 0.7) layBeast(p, rnd() < 0.5 ? 0 : 2); else put(k < 0.86 ? SKULL : LONGBONE, p.x, p.y, p.z, rnd() * 6.28, rr(1, 1.25)); } }
  // the caravan: nine camels in a line, lying where they stopped, and the people who led them
  for (let k = 0; k < 9; k++) { const p = spot(-120 + k * 7.5, -78 + 6 * Math.sin(k * 0.7)); layBeast(p, 1, Math.PI * 0.75 + rr(-0.3, 0.3) + (k % 3 ? 0 : 0.5), 0.2, 1.05); if (k % 2) { const q = spot(-117 + k * 7.5, -73); put(HUMANS_G[[1, 4, 1, 0][k >> 1]], q.x, q.y, q.z, Math.PI * 0.75, 1); } }
  // the floor of Skeleton Gorge: whole herds that went over the edge
  for (let i = 0; i < 46; i++) { const b = rr(-150, 150), p = spot(desGorgeA(b) + rr(-9, 9), b); if (rnd() < 0.55) layBeast(p, [0, 0, 1, 2, 3][Math.floor(rnd() * 5)]); else put(HUMANS_G[[0, 1, 3, 5][Math.floor(rnd() * 4)]], p.x, p.y, p.z, rnd() * 6.28); }

  // ---- the Giant: whatever it was, the road runs through its ribs ----
  if (road.length) {
    const near = (a, b) => { let k = 0, bd = Infinity; const w = desW(a, b); road.forEach((p, i) => { const d = Math.hypot(p.x - w.x, p.z - w.z); if (d < bd) { bd = d; k = i; } }); return k; };
    const i0 = near(-330, 38), K = kit(), O = road[i0], ribs = [], frame = i => { const p = road[i], a = road[i - 1], c = road[i + 1], l = Math.hypot(c.x - a.x, c.z - a.z); return { p, f: V((c.x - a.x) / l, 0, (c.z - a.z) / l), r: V(-(c.z - a.z) / l, 0, (c.x - a.x) / l) }; };
    const top = [];
    for (let k = 0; k < 11; k++) { const { p, f, r } = frame(i0 + k), s = 0.72 + 0.28 * Math.sin(0.5 + k * 0.24), Ht = 13.5 * s, W = 9.6 * (0.86 + 0.14 * s), y0 = terrainHeight(p.x, p.z), at = (x, y, z = 0) => V(p.x - O.x + r.x * x + f.x * z, y0 + y, p.z - O.z + r.z * x + f.z * z); top.push(at(0, Ht));
      for (const sd of [-1, 1]) { const broken = (k === 3 && sd > 0) || (k === 8 && sd < 0), foot = at(sd * W * 0.82, 0), gy = terrainHeight(foot.x + O.x, foot.z + O.z) - 1.2;
        const c = [at(0, Ht), at(sd * W * 0.55, Ht * 0.97, 0.3), at(sd * W * 0.98, Ht * 0.68, 0.8), at(sd * W * 1.04, Ht * 0.36, 0.9)]; if (!broken) { const e = at(sd * W * 0.82, 0, 0.2); e.y = gy; c.push(e); addPost(O.x + e.x, O.z + e.z, 0.6); }
        const R0 = kit(); R0.tube(c, 0.36, BONE, 14, 7); ribs.push(R0.out()); } }
    const { f, r } = frame(i0 + 10), e = top.at(-1), sk = V(e.x + f.x * 15 + r.x * 17, 0, e.z + f.z * 15 + r.z * 17); sk.y = terrainHeight(sk.x + O.x, sk.z + O.z) + 1.7;
    const line = new THREE.CatmullRomCurve3([...top, V(e.x + f.x * 6 + r.x * 4, e.y - 2.5, e.z + f.z * 6 + r.z * 4), V(e.x + f.x * 11 + r.x * 11, sk.y + 3.4, e.z + f.z * 11 + r.z * 11), sk.clone().add(V(0, 0.8, 0))]);
    for (let k = 0; k <= 44; k++) { const p = line.getPoint(k / 44), t = line.getTangent(k / 44), g = new THREE.CylinderGeometry(0.62, 0.62, 1.05, 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, t)); K.add(g.translate(p.x, p.y, p.z)); if (k < 38) K.stick(p, p.clone().add(V(0, 1.9, 0)), 0.3, OLD, 0.1); }
    const yaw = Math.atan2(r.x + f.x * 0.4, r.z + f.z * 0.4), M4 = mat4(sk.x, sk.y, sk.z, 0.1, yaw), A = (g, c) => K.add(g, c, M4);           // the skull: long jaws, fangs, sockets you could stand in
    A(new THREE.SphereGeometry(2.6, 14, 10).scale(0.95, 0.85, 1.1)); A(new THREE.CylinderGeometry(0.95, 2.1, 6.4, 10).rotateX(Math.PI / 2).scale(1, 0.7, 1).translate(0, -0.2, 4.4)); for (const s of [-1, 1]) A(new THREE.BoxGeometry(0.5, 0.6, 7).translate(s * 1.35, -2.0, 3.4)); A(new THREE.BoxGeometry(2.7, 0.55, 1).translate(0, -2.0, 6.8));
    for (const s of [-1, 1]) { A(new THREE.SphereGeometry(0.95, 9, 7).translate(s * 1.75, 0.55, 1.55), DARK); A(new THREE.SphereGeometry(0.35, 6, 5).translate(s * 0.5, 0.45, 7.2), DARK); for (let k = 0; k < 7; k++) { A(new THREE.ConeGeometry(0.2, k % 3 ? 0.9 : 1.5, 5).rotateX(Math.PI).translate(s * (1.6 - k * 0.1), -1.15, 2.1 + k * 0.8)); A(new THREE.ConeGeometry(0.16, 0.8, 5).translate(s * 1.35, -1.5, 2.4 + k * 0.7)); } A(new THREE.ConeGeometry(0.5, 4.2, 7).rotateX(-1.9).translate(s * 1.5, 2.2, -2.4), OLD); }
    const solid = (geo, tight) => { const m = new THREE.Mesh(geo, boneMat); m.position.set(O.x, 0, O.z); m.castShadow = m.receiveShadow = true; group.add(m); m.updateMatrixWorld(true); villageShells.push({ bbox: new THREE.Box3().setFromObject(m), meshes: [m] }); return m; };
    for (const g of ribs) solid(g); solid(K.out()); DES.giant = { x: O.x, z: O.z, i0, skull: V(sk.x + O.x, sk.y, sk.z + O.z) };
  }

  // ---- trees, rocks ----
  const TREE3 = [0, 1, 2, 3].map(deadTree3), rocks = [0, 1, 2, 3].map(k => rockGeo(k + 60, 2)), DROCK = detailMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), "cave");      // (bare rock: no moss out here)
  for (let i = 0; i < 155; i++) { const p = random(820, 10); if (!p || flatAt(p.x, p.z) > 0.7) continue; put(TREE3[i % 4], p.x, p.y, p.z, rnd() * 6.28, rr(0.8, 1.5)); addPost(p.x, p.z, 0.3); }
  const red = (p, s, sy) => { if (!lists.has(rocks[0])) for (const g of rocks) lists.set(g, { mat: DROCK, L: [], red: true }); const g = rocks[Math.floor(rnd() * 4)]; lists.get(g).L.push([new THREE.Matrix4().compose(V(p.x, p.y - s * 0.25, p.z), new THREE.Quaternion().setFromAxisAngle(UP, rnd() * 6.28), V(s, s * sy, s)), rr(0.85, 1.1)]); if (s > 0.9) addPost(p.x, p.z, s * 0.8); };
  for (let i = 0; i < 205; i++) { const p = random(850, 11); if (p) red(p, rr(0.4, 2.2), rr(0.7, 1.2)); }
  for (let i = 0; i < 34; i++) { const p = random(820, 30); if (p && Math.abs(desAB(p.x, p.z)[0] - DES.ga) > 70) for (let k = 0; k < 3; k++) { const x = p.x + k * rr(-5, 5), z = p.z + k * rr(-5, 5); red({ x, z, y: terrainHeight(x, z) }, rr(3, 5) / (1 + k * 0.5), rr(2.4, 3.6)); } }   // red stone spires

  // ---- the great dune sea (DES.sea), past the Frontier Road: its dead, its red stone, and what stands out there ----
  const far = clear => { for (let k = 0; k < 60; k++) { const t = rnd() * 6.283, r = Math.sqrt(rnd()), p = spot(DES.sea.a + Math.cos(t) * r * DES.sea.ra, Math.sin(t) * r * DES.sea.rb); if (edgeD(p.x, p.z) > 3040 && roadD(p.x, p.z) > clear && desEdge(p.x, p.z) < -25) return p; } return null; };
  for (let i = 0; i < 260; i++) { const p = far(8); if (p) put(HUMANS_G[i % 6], p.x, p.y, p.z, rnd() * 6.28, rr(0.94, 1.06), 0, 0, boneMat, rr(0.8, 1.05)); }
  for (let i = 0; i < 130; i++) { const p = far(9); if (p && flatAt(p.x, p.z) < 0.6) layBeast(p, [0, 1, 1, 2, 3][i % 5]); }
  for (let i = 0; i < 60; i++) { const p = far(9); if (p) for (let k = 0; k < 7; k++) { const x = p.x + rr(-1.1, 1.1), z = p.z + rr(-1.1, 1.1); put(k % 2 ? SKULL : LONGBONE, x, terrainHeight(x, z), z, rnd() * 6.28, rr(0.9, 1.2), rr(-0.4, 0.4)); } }
  for (let i = 0; i < 90; i++) { const p = far(10); if (p && flatAt(p.x, p.z) < 0.7) { put(TREE3[i % 4], p.x, p.y, p.z, rnd() * 6.28, rr(0.8, 1.5)); addPost(p.x, p.z, 0.3); } }
  for (let i = 0; i < 150; i++) { const p = far(11); if (p) red(p, rr(0.5, 2.4), rr(0.7, 1.2)); }
  for (let i = 0; i < 46; i++) { const p = far(34); if (p) for (let k = 0; k < 4; k++) { const x = p.x + k * rr(-6, 6), z = p.z + k * rr(-6, 6); red({ x, z, y: terrainHeight(x, z) }, rr(4, 7.5) / (1 + k * 0.45), rr(2.4, 4)); } }      // red stone towers
  // the great serpent, swimming through the dunes round the dry lake: hoops of ribs you can drive through, and its skull
  { const K = kit(), c = DES.lake, n = 84, at = t => { const w = t * 2.5 + 2.2, r = 170 + 26 * Math.sin(t * 9), p = spot(c.a + Math.cos(w) * r, c.b + Math.sin(w) * r); p.y += 9 * Math.sin(t * 15) + 5; return p; }, O = at(0.5); DES.serpent = O;
    for (let i = 0; i <= n; i++) { const t = i / n, p = at(t), q = at(t + 0.004), f = V(q.x - p.x, 0, q.z - p.z).normalize(), k = V(-f.z, 0, f.x), s = 0.7 + 1.15 * Math.sin(Math.min(1, t * 1.25 + 0.12) * 2.6), L = (x, y, z = 0) => V(p.x - O.x + k.x * x + f.x * z, p.y + y, p.z - O.z + k.z * x + f.z * z); K.ball(L(0, 0), 0.95 * s, BONE, 1.2, 0.9, 1.2); K.stick(L(0, 0), L(0, 2 * s, -0.8), 0.3 * s, OLD, 0.05); const e = at(Math.min(1.02, t + 1 / n)); K.stick(L(0, 0), V(e.x - O.x, e.y, e.z - O.z), 0.42 * s, OLD); for (const sd of [-1, 1]) K.tube([L(0, 0), L(sd * 3 * s, -0.4 * s, 0.4), L(sd * 4 * s, -3.4 * s, 1), L(sd * 2.4 * s, -6.6 * s, 1.4)], 0.24 * s, BONE, 9, 6); }
    const h = at(1.03), g0 = at(1.0), hy = Math.atan2(h.x - g0.x, h.z - g0.z), M5 = mat4(h.x - O.x, h.y + 0.4, h.z - O.z, 0.25, hy, 0, 1.7), A = (g, c2) => K.add(g, c2, M5); A(new THREE.SphereGeometry(2.4, 14, 10).scale(1, 0.7, 1.2)); A(new THREE.CylinderGeometry(0.8, 2.1, 5.6, 12).rotateX(Math.PI / 2).scale(1, 0.5, 1).translate(0, -0.1, 4)); for (const s of [-1, 1]) { A(new THREE.BoxGeometry(0.45, 0.5, 6.4).rotateX(0.24).translate(s * 1.2, -2.1, 3.2)); A(new THREE.SphereGeometry(0.75, 9, 7).translate(s * 1.5, 0.6, 1.8), DARK); for (let k = 0; k < 6; k++) A(new THREE.ConeGeometry(0.17, k === 4 ? 2.1 : 0.9, 6).rotateX(Math.PI).translate(s * (1.35 - k * 0.13), -1.0, 2.4 + k * 0.85)); A(new THREE.ConeGeometry(0.4, 3.6, 7).rotateX(-1.8).translate(s * 1.3, 1.6, -2.4), OLD); }
    const m = new THREE.Mesh(K.out(), boneMat); m.position.set(O.x, 0, O.z); m.castShadow = m.receiveShadow = true; group.add(m); for (let i = 0; i <= n; i++) { const p = at(i / n); const up = p.y - terrainHeight(p.x, p.z); if (up > 0.7 && up < 1.5) addPost(p.x, p.z, 1); } }

  // ---- the village the sand took (b +150), its well and chhatri ----
  const MUD = vtm(VT.mud, 0xffffff, { rough: 1 }), SST = vtm(VT.stone, 0xffffff, { bump: 0.5 }), WOOD = VM.rotWood, clear = std(0x0b0908, { roughness: 1 });
  MUD.color.setRGB(2.1, 1.65, 1.15); SST.color.setRGB(1.7, 1.25, 0.88);      // (sun-bleached: the shared textures are much darker)
  DES.village = spot(-30, 165);
  for (let k = 0; k < 9; k++) { const p = spot(-85 + (k % 3) * 42 + rr(-6, 6), 135 + Math.floor(k / 3) * 32 + rr(-5, 5)), w = rr(3, 4.4), d = rr(2.8, 4), Hh = rr(2.4, 3.6), sink = rr(0.2, 1.3);
    cSolid(p.x, p.y - sink, p.z, rnd() * 6.28, g => { const t = 0.35;
      box(g, w * 2, Hh, t, MUD, 0, -1, -d); box(g, t, Hh * rr(0.6, 1), d * 2, MUD, -w, -1, 0); box(g, t, Hh * rr(0.3, 0.9), d * 1.1, MUD, w, -1, -d * 0.45);
      box(g, w - 0.7, Hh, t, MUD, -w / 2 - 0.35, -1, d); box(g, w - 0.7, Hh * rr(0.4, 1), t, MUD, w / 2 + 0.35, -1, d); box(g, 1.6, 0.35, 0.5, WOOD, 0, Hh - 1.3, d);
      for (let j = 0; j < 4; j++) { const m = box(g, 0.16, 0.16, d * 2.1, WOOD, -w + 0.8 + j * w * 0.5, Hh - 1.2, 0); m.rotation.x = j % 2 ? 0.25 : 0; }
      if (k % 2) box(g, w * 1.1, 0.16, d * 1.9, MUD, -w * 0.45, Hh - 1.05, 0); });
    const q = { x: p.x + rr(-1, 1), z: p.z + rr(-1, 1) }; put(HUMANS_G[[2, 0, 4][k % 3]], q.x, terrainHeight(q.x, q.z), q.z, rnd() * 6.28); }
  { const p = DES.village; cSolid(p.x, p.y, p.z, 0.4, g => { for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, m = box(g, 0.85, 1.05, 0.4, SST, Math.cos(a) * 1.75, -0.2, Math.sin(a) * 1.75); m.rotation.y = -a + Math.PI / 2; } cyl(g, 1.55, 0.1, clear, 0, 0.12, 0, 16); for (const s of [-1, 1]) box(g, 0.2, 3.1, 0.2, WOOD, s * 2, -0.2, 0); box(g, 4.4, 0.18, 0.18, WOOD, 0, 2.8, 0); cyl(g, 0.02, 2, WOOD, 0, 0.8, 0, 4); });
    const c = spot(20, 118); cSolid(c.x, c.y - 0.3, c.z, 0.2, g => { box(g, 7, 0.9, 7, SST); box(g, 5.6, 0.35, 5.6, SST, 0, 0.9, 0); for (const x of [-2.2, 2.2]) for (const z of [-2.2, 2.2]) cyl(g, 0.24, 3, SST, x, 1.25, z, 10); box(g, 5.8, 0.4, 5.8, SST, 0, 4.25, 0); addMesh(g, new THREE.SphereGeometry(2.5, 18, 9, 0, 6.2832, 0, Math.PI / 2), SST, 0, 4.6, 0); cyl(g, 0.12, 1.1, SST, 0, 7, 0, 8); });   // the chhatri
    put(HUMANS_G[4], c.x, c.y + 0.97, c.z, 0.2 + Math.PI); }
  // ---- the graveyard (b -120): leaning stones, some graves open ----
  const deco = new THREE.Group(); scene.add(deco); DES.graves = spot(-40, -150);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { const p = spot(-72 + i * 12 + rr(-1.5, 1.5), -178 + j * 8.5 + rr(-1, 1)), yaw = 0.78 + rr(-0.2, 0.2), g = sub(deco, p.x, p.y, p.z, yaw), open = rnd() < 0.24;
    if (rnd() < 0.7) { const m = box(g, 0.75, 1.15, 0.16, SST, 0, -0.15, -1.1); m.rotation.set(rr(-0.25, 0.25), 0, rr(-0.2, 0.2)); addMesh(m, new THREE.CylinderGeometry(0.375, 0.375, 0.16, 12, 1, false, 0, Math.PI).rotateX(-Math.PI / 2).rotateZ(Math.PI / 2 - Math.PI / 2), SST, 0, 0.575, 0); }
    else { const m = box(g, 0.14, 1.5, 0.14, WOOD, 0, -0.2, -1.1); m.rotation.z = rr(-0.3, 0.3); addMesh(m, new THREE.BoxGeometry(0.8, 0.14, 0.12), WOOD, 0, 0.3, 0); }
    if (open) { box(g, 0.9, 0.05, 1.9, clear, 0, 0.0, 0.1); box(g, 0.5, 0.35, 2, MUD, 0.85, -0.08, 0.1); const q = V(0, 0, 0.1).applyAxisAngle(UP, yaw); put(HUMANS_G[3], p.x + q.x, p.y, p.z + q.z, yaw, 1); } else { const m = addMesh(g, new THREE.SphereGeometry(1, 10, 6), MUD, 0, -0.1, 0.1); m.scale.set(0.55, 0.36, 1.1); } }
  { const p = spot(-6, -118), g = sub(deco, p.x, p.y, p.z, Math.PI * 0.25); for (const s of [-1, 1]) box(g, 0.5, 3.6, 0.5, SST, s * 2.3, -0.3, 0); box(g, 5.6, 0.45, 0.5, SST, 0, 3.2, 0); sign(g, "☠  DO NOT WAIT FOR NIGHT  ☠", 4.4, 0, 2.85, 0.28, 0, 0.55, "#2b1c12", "#d8c49a"); for (const s of [-1, 1]) put(SKULL, ...(q => [p.x + q.x, p.y + 3.3, p.z + q.z])(V(s * 2.3, 0, 0).applyAxisAngle(UP, Math.PI * 0.25)), Math.PI * 0.25, 1.7); }
  // ---- the Temple of the Sand Kings, out by the dry lake: two rows of columns, half of them down, and a gate of red stone ----
  { const c = DES.lake, T = spot(c.a + 10, c.b + 10), yaw = -0.785, SR = std(0xd6a878, { roughness: 0.95 }); if (typeof REAL !== "undefined") REAL.skin(SR, "block"); DES.temple = T; const loc = (x, z) => { const q = V(x, 0, z).applyAxisAngle(UP, yaw); return [T.x + q.x, T.z + q.z]; };
    for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const [x, z] = loc(s * 9, -34 + k * 9), y = terrainHeight(x, z), up = rnd() < 0.62, Hh = up ? 11 : rr(2, 6); cSolid(x, y - 0.4, z, yaw, g => { box(g, 3, 1, 3, SR); for (let j = 0; j * 1.9 < Hh; j++) { const m = cyl(g, 1.05 - j * 0.03, 1.86, SR, 0, 1 + j * 1.9, 0, 16); m.rotation.y = j; } if (up) { box(g, 2.8, 0.5, 2.8, SR, 0, 12.3, 0); } }); if (!up) { const [u, w] = loc(s * 9 + s * 6, -31 + k * 9), v = terrainHeight(u, w); cSolid(u, v, w, yaw + rr(-0.4, 0.4), g => { for (let j = 0; j < 3; j++) { const m = cyl(g, 1, 1.9, SR, -2.2 + j * 2.15, 0.2, 0, 16); m.rotation.z = Math.PI / 2; } }); } if (up && k < 7 && k % 3 === 0) { const [u, w] = loc(s * 9, -29.5 + k * 9); cSolid(u, y + 12.4, w, yaw, g => box(g, 2.4, 1.4, 11, SR)); } }
    { const [x, z] = loc(0, 42), y = terrainHeight(x, z); cSolid(x, y - 1, z, yaw, g => { for (const s of [-1, 1]) { box(g, 6, 15, 5, SR, s * 8, 0, 0); box(g, 5, 3.4, 4.2, SR, s * 8, 15, 0); box(g, 6.6, 0.7, 5.6, SR, s * 8, 14.6, 0); } box(g, 11, 2.6, 4.4, SR, 0, 10.6, 0); box(g, 13, 0.7, 5, SR, 0, 13.2, 0); }); sign(sub(deco, x, y - 1, z, yaw), "☠  HERE LIE THE KINGS OF SAND  ☠", 8.6, 0, 11.4, 2.35, 0, 1, "#3a2214", "#e6c48c"); }
    { const [x, z] = loc(0, -40), y = terrainHeight(x, z); cSolid(x, y - 0.5, z, yaw, g => { for (let k = 0; k < 6; k++) box(g, 16 - k * 2, 0.68, 11 - k * 1.2, SR, 0, k * 0.18, 0); box(g, 3.2, 1.3, 1.6, SR, 0, 1.55, 0); }); for (const s of [-1, 1]) put(HUMANS_G[4], ...(q => [q[0], y + 1.1, q[1]])(loc(s * 2.4, -38)), yaw + Math.PI, 1.05); } }
  // ---- the bus that never arrived, by the road ----
  { const p = spot(-172, 40), RUST = VM.rust, D = clear; DES.bus = p;
    for (const [u, w] of [[1.2, 4.4], [-1.2, 4.4], [1.2, -4.4], [-1.2, -4.4]]) { const q = V(u, 0, w).applyAxisAngle(UP, -0.55); p.y = Math.min(p.y, terrainHeight(p.x + q.x, p.z + q.z)); }      // (its lowest wheel on the ground, the rest sunk in)
    cSolid(p.x, p.y - 0.25, p.z, -0.55, g => { box(g, 2.5, 0.25, 9.4, RUST, 0, 0.55, 0); for (const s of [-1, 1]) { box(g, 0.12, 0.95, 9.4, RUST, s * 1.2, 0.7, 0); for (let k = 0; k <= 6; k++) box(g, 0.12, 0.95, 0.16, RUST, s * 1.2, 1.6, -4.6 + k * 1.53); for (const z of [-3, 3]) { const w = cyl(g, 0.5, 0.3, D, s * 1.1, 0.1, z, 14); w.rotation.z = Math.PI / 2; } }
      box(g, 2.5, 0.14, 9.4, RUST, 0, 2.55, 0); box(g, 2.5, 1, 0.12, RUST, 0, 0.65, -4.7); box(g, 2.5, 0.9, 0.12, RUST, 0, 0.65, 4.7); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { box(g, 0.8, 0.12, 0.6, WOOD, s * 0.65, 1.05, -3.6 + k * 1.5); box(g, 0.8, 0.6, 0.1, WOOD, s * 0.65, 1.1, -3.9 + k * 1.5); } });
    for (let k = 0; k < 6; k++) { const q = V((k % 2 ? 1 : -1) * 0.65, 0, -3.55 + Math.floor(k * 0.8) * 1.5).applyAxisAngle(UP, -0.55); put(HUMANS_G[2], p.x + q.x, p.y + 0.86, p.z + q.z, -0.55, 0.92); } const q = spot(-163, 46); put(HUMANS_G[1], q.x, q.y, q.z, 2.2); }
  // ---- the warning signs where the road comes in, and a cage on a dead tree ----
  for (const k of [0, 1]) { let i = k ? road.length - 1 : 0; while (road[i] && desEdge(road[i].x, road[i].z) > 40) i += k ? -1 : 1; const p = road[i], q = road[i + (k ? -1 : 1)]; if (!q) continue; const l = Math.hypot(q.x - p.x, q.z - p.z), fx = (q.x - p.x) / l, fz = (q.z - p.z) / l, x = p.x - fz * 7.5, z = p.z + fx * 7.5, y = terrainHeight(x, z), g = sub(deco, x, y, z, Math.atan2(-fx, -fz));
    for (const s of [-1, 1]) box(g, 0.16, 3.6, 0.16, WOOD, s * 2.2, -0.4, 0); sign(g, "☠ KAALA REGISTAN ☠", 5.4, 0, 2.7, 0.1, 0.02, 1, "#3a2414", "#e6cf9c"); sign(g, "NO WATER · NO HELP · KEEP DRIVING", 4.8, 0.1, 1.85, 0.1, -0.03, 0.5, "#6a4a2a", "#1a0f08"); put(HORNED, x, y + 3.2, z, Math.atan2(-fx, -fz), 1.5); }
  { const p = spot(-205, -14), g = sub(deco, p.x, p.y, p.z, 0.4); box(g, 0.35, 5.2, 0.35, WOOD, 0, -0.4, 0); box(g, 2.6, 0.22, 0.22, WOOD, 1.1, 4.4, 0); addPost(p.x, p.z, 0.4); const c = V(2.1, 0, 0).applyAxisAngle(UP, 0.4); cyl(g, 0.02, 0.9, M.dark, 2.1, 3.5, 0, 4); for (const y of [1.5, 2.5, 3.5]) { const t = addMesh(g, new THREE.TorusGeometry(0.42, 0.025, 4, 14), M.dark, 2.1, y, 0); t.rotation.x = Math.PI / 2; } for (let k = 0; k < 8; k++) cyl(g, 0.018, 2, M.dark, 2.1 + Math.cos(k * 0.785) * 0.42, 1.5, Math.sin(k * 0.785) * 0.42, 4); put(HUMANS_G[2], p.x + c.x, p.y + 1.5, p.z + c.z - 0.1, 0.4, 0.8); }
  mergeStatic(deco); worldUV(deco); for (const c of [...deco.children]) c.updateMatrixWorld(true); DES.deco = deco;
  // ---- all of it as instances (split by quarter, so only what's in view is drawn) ----
  { const col = new THREE.Color(); for (const [geo, { mat, L, red }] of lists) { const Q = new Map(); for (const e of L) { const m = e[0].elements, [a, b] = desAB(m[12], m[14]), k = Math.floor((a + 1500) / 300) * 40 + Math.floor((b + 1500) / 300); (Q.get(k) ?? Q.set(k, []).get(k)).push(e); }
    for (const list of Q.values()) { const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([m, t], i) => { im.setMatrixAt(i, m); im.setColorAt(i, red ? col.setRGB(1.25 * t, 0.82 * t, 0.58 * t) : col.setRGB(t, t, t)); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); group.add(im); } }
    DES.count = [...lists.values()].reduce((n, l) => n + l.L.length, 0); }

  // ---- the Restless: jointed skeletons that get up ----
  const part = fn => { const K = kit(); fn(K); return K.out(); };
  const RIG = { torso: part(K => K.torso()), head: part(K => K.skull(mat4(0, 0.1, 0.02), 1.12)), arm: part(K => K.limb(V(0, 0, 0), V(0, -0.29, 0), 0.022)), fore: part(K => { K.limb(V(0, 0, 0), V(0, -0.27, 0), 0.017); for (let k = -2; k <= 2; k++) K.tube([V(0, -0.27, 0), V(k * 0.02, -0.36, 0.01), V(k * 0.028, -0.43, 0.05)], 0.008, BONE, 4, 4); }),
    thigh: part(K => K.limb(V(0, 0, 0), V(0, -0.43, 0), 0.028)), shin: part(K => { K.limb(V(0, 0, 0), V(0, -0.43, 0), 0.021); K.stick(V(0, -0.45, -0.03), V(0, -0.47, 0.18), 0.024); }) };
  const glow = new THREE.MeshBasicMaterial({ color: 0xff3a18 }), EYE = mergeGeometries([-1, 1].map(s => new THREE.SphereGeometry(0.013, 6, 4).translate(s * 0.045, 0.128, 0.128)));
  DES.dead = [...Array(14)].map((_, i) => { const g = new THREE.Group(), mk = (geo, p, x, y, z) => { const m = new THREE.Mesh(geo, boneMat); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
    const hip = new THREE.Group(); hip.position.y = 0.92; g.add(hip); const torso = mk(RIG.torso, hip, 0, 0, 0), head = mk(RIG.head, torso, 0, 0.56, 0), eyes = new THREE.Mesh(EYE, glow); head.add(eyes);
    const limb = (a, b, p, x, y, l) => { const u = mk(a, p, x, y, 0); return [u, mk(b, u, 0, l, 0)]; }, arms = [-1, 1].map(s => limb(RIG.arm, RIG.fore, torso, s * 0.2, 0.49, -0.29)), legs = [-1, 1].map(s => limb(RIG.thigh, RIG.shin, hip, s * 0.1, -0.02, -0.43));
    g.visible = false; scene.add(g); return { g, hip, torso, head, eyes, arms, legs, mode: "under", t: rr(0, 4), hp: 1, x: 0, z: 0, y: 0, yaw: 0, ph: rr(0, 6), sp: rr(0.85, 1.2), hitT: 0, i, skel: true }; });
  DES.tools = { kit, mat4, boneMat, RIG, glow, BONE, OLD, DARK, HUMANS_G };        // (for the monsters: monsters.js)
  // vultures, dust devils, blowing sand, eyes in the dark
  { const wing = new THREE.BufferGeometry(); wing.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.3, 0, 0, -0.35, 1.5, 0.15, -0.3, 0, 0, 0.3, 1.5, 0.15, -0.3, 1.35, 0.15, 0.15], 3)); wing.computeVertexNormals(); const vm = new THREE.MeshStandardMaterial({ color: 0x1c1613, roughness: 1, side: THREE.DoubleSide });
    DES.birds = [...Array(8)].map((_, i) => { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 7, 5).scale(0.8, 0.7, 2.2), vm), w = [1, -1].map(s => { const m = new THREE.Mesh(wing, vm); m.scale.x = s; g.add(m); return m; }); g.add(b); scene.add(g); return { g, w, r: 18 + i * 6, h: 34 + (i * 7) % 20, a: i * 1.7, sp: 0.2 + (i % 3) * 0.04 }; });
    const cv = document.createElement("canvas"); cv.width = cv.height = 128; const x = cv.getContext("2d"); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(214,176,120,${(0.05 + rnd() * 0.2).toFixed(2)})`; x.fillRect(rnd() * 128, rnd() * 128, 20 + rnd() * 50, 1 + rnd() * 3); }
    const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 2); DES.devTex = tex; const dm = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.55 });
    DES.devils = [0, 1, 2].map(i => { const g = new THREE.Group(); for (const [r0, r1, h] of [[0.7, 3.2, 17], [1.3, 4.6, 12]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 14, 5, true), dm); c.position.y = h / 2 - 0.4; g.add(c); } scene.add(g); return { g, a: i * 2.1, r: 150 + i * 70 }; });
    const N = 420, p = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) p[i] = rr(-26, 26); const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(p, 3)); DES.sand = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xe2c08c, size: 0.09, transparent: true, opacity: 0.6, depthWrite: false })); DES.sand.frustumCulled = false; scene.add(DES.sand);
    const E2 = [], at = []; for (let i = 0; i < 90; i++) { const q = random(780, 16); if (!q) continue; at.push(q); const a = rnd() * 6.28; for (const s of [-1, 1]) E2.push(q.x + Math.cos(a) * 0.09 * s, q.y + rr(0.5, 1.5), q.z + Math.sin(a) * 0.09 * s); E2[E2.length - 2] = E2[E2.length - 5]; } const eg = new THREE.BufferGeometry(); eg.setAttribute("position", new THREE.Float32BufferAttribute(E2, 3)); DES.eyeAt = at; DES.eyeY = E2.filter((_, i) => i % 6 === 1);
    DES.eyes = new THREE.Points(eg, new THREE.PointsMaterial({ color: 0x9dff6a, size: 0.13, fog: true })); scene.add(DES.eyes); eg.computeBoundingSphere(); }
  for (const o of [group, deco, ...DES.birds.map(b => b.g), ...DES.devils.map(d => d.g), DES.sand, DES.eyes]) o.visible = false;
}
Object.assign(DES, { k: 0, storm: 0, stormT: 100, snd: null, whisperT: 8, near: false, kills: 0 });
const DES_DAY = new THREE.Color(0xd8b384), DES_NIGHT = new THREE.Color(0x150d10), DES_STORM = new THREE.Color(0xa8733c), _desC = new THREE.Color();
const desNight = () => 1 - smooth(-0.12, 0.3, Math.sin(((dayHour - 6) / 12) * Math.PI));
const desGround = (x, z, y) => Math.max(terrainHeight(x, z), deckY(x, z, y));
function desertBodies(out) { if (DES.near) for (const s of DES.dead) if (s.mode === "rise" || s.mode === "walk") out.push({ o: s, kind: "skel", x: s.x, y: s.g.position.y + 1.05, z: s.z, r: 0.5 }); if (DES.near) monsterBodies(out); }
function desertHit(s, dmg) { if (s.mon) { monsterHit(s, dmg); return; } if (s.mode === "fall" || s.mode === "under") return; s.hp -= dmg > 0.2 ? 1 : 0.4; s.stun = 0.35; if (s.hp <= 0) desertFall(s); else desertSound("rattle", s.g.position, 0.6); }
function desertFall(s) { s.mode = "fall"; s.t = 0; DES.kills++; desertSound("rattle", s.g.position, 1.2); for (let i = 0; i < 5; i++) puff(V(s.x, s.g.position.y + 0.6, s.z), DES.dust, 0.35, 0.9, V((Math.random() - 0.5) * 3, 1 + Math.random() * 1.5, (Math.random() - 0.5) * 3), 2, 0.5); }
function desertReset() { for (const s of DES.dead) { s.mode = "under"; s.t = 3; s.g.visible = false; } DES.storm = 0; DES.stormT = 100; DES.kills = 0; monsterReset(); }
// wind (a loop whose loudness follows how deep in you are), whispers, bones knocking together
function desertSound(kind, at, k = 1) {
  if (!audio) return; const { ctx, master } = audio, t = ctx.currentTime, d = at ? camera.position.distanceTo(at) : 4, v = k / (1 + d * 0.12); if (v < 0.02) return;
  const hit = (when, hz, q, len, vol, type = "bandpass") => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf(ctx); f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(vol, when + Math.min(0.08, len * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, when + len); s.connect(f); f.connect(g); g.connect(master); s.start(when, Math.random() * 1.2, len + 0.05); };
  if (kind === "rattle") for (let i = 0; i < 6; i++) hit(t + i * 0.045 + Math.random() * 0.03, 900 + Math.random() * 1500, 9, 0.05, 0.5 * v);
  else for (let i = 0, w = t; i < 7; i++) { hit(w, [900, 1500, 2300, 1100][i % 4] + Math.random() * 300, 6, 0.16 + Math.random() * 0.14, 0.16 * v); w += 0.13 + Math.random() * 0.12; }
}
function desertWind() {
  if (!audio) return; const { ctx, master } = audio;
  if (!DES.snd) { if (DES.k < 0.02) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf(ctx); s.loop = true; f.type = "bandpass"; f.Q.value = 3.5; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(master); s.start(); DES.snd = { f, g }; }
  const t = ctx.currentTime; DES.snd.g.gain.setTargetAtTime(DES.k * (0.1 + 0.22 * DES.storm + 0.04 * Math.sin(t * 0.7)), t, 0.4); DES.snd.f.frequency.setTargetAtTime(330 + 150 * Math.sin(t * 0.43) + 90 * Math.sin(t * 1.13) + 260 * DES.storm, t, 0.3);
}
function updateDesert(dt, t) {
  const f = P.active ? playerPos() : controls.target, e = desEdge(f.x, f.z), cd = Math.hypot(camera.position.x - DES.x, camera.position.z - DES.z), near = cd < 1800 || desEdge(camera.position.x, camera.position.z) < 700, close = near && cd < 1250;
  const N = desNight(), high = 1 - smooth(60, 200, f.y - DES.y); DES.dust = N > 0.6 ? 0x3a3029 : N > 0.25 ? 0x7d6648 : 0xc9a878;
  DES.k += ((1 - smooth(-90, 130, e)) * high - DES.k) * Math.min(1, dt * 1.5); if (DES.k < 0.002) DES.k = 0;
  DES.group.visible = DES.deco.visible = near; DES.near = e < 60; desertWind();
  for (const o of [...DES.birds, ...DES.devils]) o.g.visible = close && N < 0.6; DES.sand.visible = DES.k > 0.1; DES.eyes.visible = close && N > 0.55;
  if (!near) { for (const s of DES.dead) s.g.visible = false; if (DES.wasNear) { DES.wasNear = false; monsterReset(); MON.pitG.visible = false; } return; }
  DES.wasNear = true;
  // the light and the haze; every few minutes a sandstorm blows through
  if (DES.k > 0) {
    DES.stormT -= dt; if (DES.stormT < -32) DES.stormT = 150 + Math.random() * 90; const want = DES.stormT < 0 && DES.stormT > -26 ? 1 : 0; if (want && !DES.warned) feed("🌪️ A sandstorm is coming in. You can hardly see the road."); DES.warned = !!want; DES.storm += (want - DES.storm) * Math.min(1, dt * 0.35);
    const k = DES.k, S = DES.storm; _desC.copy(DES_DAY).lerp(DES_STORM, S * 0.8).lerp(DES_NIGHT, N * (1 - S * 0.12));
    scene.background.lerp(_desC, k * 0.85); scene.fog.color.copy(scene.background); scene.fog.near += (30 - 22 * S - scene.fog.near) * k; scene.fog.far += (720 - 390 * N - (590 - 390 * N) * S * 0.95 + 70 * S - scene.fog.far) * k;
    sun.intensity *= 1 - k * (0.1 + 0.55 * S); hemi.intensity *= 1 - 0.18 * k * N;
    const a = DES.sand.geometry.attributes.position, c = camera.position, v = (7 + 20 * S) * dt; DES.sand.material.opacity = (0.35 + 0.45 * S) * k; DES.sand.material.color.setHex(0xe2c08c).multiplyScalar(1 - 0.75 * N);
    for (let i = 0; i < a.count; i++) { let x = a.getX(i) + v, y = a.getY(i) + Math.sin(t * 2 + i) * dt * 0.6, z = a.getZ(i) + v * 0.35; if (x > 26) x -= 52; if (z > 26) z -= 52; if (y > 26) y -= 52; a.setXYZ(i, x, y, z); } a.needsUpdate = true; DES.sand.position.copy(c);
    if (e < 0 && P.active) { firstVisit("registan", "☠️ Kaala Registan. Nothing lives here. Don't be on foot after dark."); if ((DES.whisperT -= dt) < 0) { DES.whisperT = 9 + Math.random() * 16; desertSound("whisper", null, 0.4 + N * 0.7); } }
  }
  if (close && N < 0.6) {
    const G = DES.giant ?? DES; for (const b of DES.birds) { b.a += b.sp * dt; b.g.position.set(G.x + Math.cos(b.a) * b.r, DES.y + b.h + Math.sin(t * 0.4 + b.r) * 2, G.z + Math.sin(b.a) * b.r); b.g.rotation.set(0, -b.a, 0.3); const w = 0.12 + Math.max(0, Math.sin(t * 0.5 + b.r)) * 0.4 * Math.sin(t * 7); b.w[0].rotation.z = w; b.w[1].rotation.z = -w; }
    DES.devTex.offset.set((t * 0.9) % 1, (-t * 0.25) % 1); for (const d of DES.devils) { d.a += dt * 0.035; const p = desW(-60 + Math.cos(d.a * 2.3) * d.r, Math.sin(d.a * 1.7) * d.r); d.g.position.set(p.x, terrainHeight(p.x, p.z), p.z); d.g.rotation.set(0.07 * Math.sin(t * 1.3 + d.r), -t * 3, 0.07 * Math.cos(t)); }
  }
  if (DES.eyes.visible && (DES.eyeT = (DES.eyeT ?? 0) - dt) < 0) { DES.eyeT = 0.15; const a = DES.eyes.geometry.attributes.position; DES.eyeAt.forEach((q, i) => { const show = Math.hypot(q.x - f.x, q.z - f.z) > 22 && Math.sin(t * 0.6 + i * 2.7) > -0.75; for (const j of [0, 1]) a.setY(i * 2 + j, show ? DES.eyeY[i] : -500); }); a.needsUpdate = true; }   // (they shut as you come close)
  // the Restless
  const foot = onFootNow() && !PL.dead, here = P.active && e < -15 && high > 0.5, grave = Math.hypot(f.x - DES.graves.x, f.z - DES.graves.z) < 62, many = !here ? 0 : N > 0.6 ? 14 : grave ? 6 : e < -200 ? 3 : 0, car = P.vehicle; let up = 0;
  updateMonsters(dt, t, { f, e, N, here, foot, car });
  for (const s of DES.dead) if (s.mode !== "under" && s.mode !== "fall") up++;
  for (const s of DES.dead) {
    s.t += dt; const g = s.g;
    if (s.mode === "under") { if (up >= many || s.t < 4 + s.i * 0.7) continue;                       // somewhere near you, out of the road, on ground it can stand on
      const a = Math.random() * 6.283, r = 13 + Math.random() * 17, x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r, y = terrainHeight(x, z); if (Math.abs(y - f.y) > 5 || townRoadD(x, z) < 6 || desEdge(x, z) > -10) continue;
      Object.assign(s, { mode: "rise", t: 0, hp: 1, x, z, stun: 0, yaw: Math.atan2(f.x - x, f.z - z) }); s.torso.position.set(0, 0, 0); up++; g.visible = true; g.position.y = y; desertSound("rattle", g.position.set(x, y, z), 1); }
    if (!g.visible) continue;
    const dx = f.x - s.x, dz = f.z - s.z, d = Math.hypot(dx, dz), gy = desGround(s.x, s.z, g.position.y); let bend = 0.18, sp = 0, reach = 0.35, rise = 1;
    if (s.mode === "rise") { rise = smooth(0, 2.4, s.t); bend = 0.9 * (1 - rise) + 0.18; reach = 1.5 - rise; if (Math.random() < dt * 9) puff(V(s.x, gy + 0.1, s.z), DES.dust, 0.3, 0.8, V((Math.random() - 0.5) * 1.5, 1.2, (Math.random() - 0.5) * 1.5), 2, 0.45); if (s.t > 2.5) s.mode = "walk"; }
    else if (s.mode === "walk") {
      if (!here || d > 75) { s.mode = "sink"; s.t = 0; }
      s.stun = Math.max(0, (s.stun ?? 0) - dt); sp = s.stun > 0 ? 0 : (N > 0.6 ? 2.5 : 1.5) * s.sp; reach = d < 9 ? 1.35 : 0.4;
      s.yaw += Math.atan2(Math.sin(Math.atan2(dx, dz) - s.yaw), Math.cos(Math.atan2(dx, dz) - s.yaw)) * Math.min(1, dt * 3);
      if (d < 1.25 && foot && Math.abs(f.y - gy) < 1.6) { sp = 0; s.hitT -= dt; reach = 1.4 + 0.6 * Math.sin(s.hitT * 9); if (s.hitT <= 0) { s.hitT = 1.1; hurtPlayer(11, "bones"); desertSound("rattle", g.position, 1); } } else s.hitT = Math.max(s.hitT, 0.35);
      let nx = s.x + Math.sin(s.yaw) * sp * dt, nz = s.z + Math.cos(s.yaw) * sp * dt; for (const o of DES.dead) if (o !== s && o.g.visible) { const ox = nx - o.x, oz = nz - o.z, l = Math.hypot(ox, oz); if (l < 0.8 && l > 0.01) { nx += ox / l * dt * 1.2; nz += oz / l * dt * 1.2; } }
      for (const o of postsNear(nx, nz)) { const ox = nx - o.x, oz = nz - o.z, l = Math.hypot(ox, oz) || 1, m = o.r + 0.3; if (l < m) { nx = o.x + ox / l * m; nz = o.z + oz / l * m; } }
      if (Math.abs(desGround(nx, nz, g.position.y) - gy) < 0.12 + sp * dt * 2) { s.x = nx; s.z = nz; } else sp = 0;                             // (not off the edge of the gorge)
      for (const v of car ? [car] : []) { const p = v.g.position, F = Math.sin(v.g.rotation.y), C = Math.cos(v.g.rotation.y), ax = s.x - p.x, az = s.z - p.z; if (Math.abs(ax * F + az * C) < v.len / 2 + 0.4 && Math.abs(ax * C - az * F) < 1.5 && Math.abs(v.drive?.speed ?? 0) > 3) desertFall(s); }
    } else if (s.mode === "sink") { rise = 1 - smooth(0, 2, s.t); if (s.t > 2) { s.mode = "under"; s.t = 0; g.visible = false; continue; } }
    else if (s.mode === "fall") { const k = Math.min(1, s.t / 0.5); s.torso.position.y = -0.82 * k * k; s.torso.rotation.x = 0.2 + 1.35 * k; s.head.position.set(0.25 * k, 0.56 + 0.1 * k, 0.3 * k); s.legs.forEach(([a, b], i) => { a.rotation.x = -1.4 * k; b.rotation.x = 1.4 * k + i * 0.3; a.position.y = -0.02 - 0.82 * k; }); s.eyes.visible = false; g.position.y = gy - smooth(12, 16, s.t) * 0.6; if (s.t > 16) { s.mode = "under"; s.t = -6; g.visible = false; s.head.position.set(0, 0.56, 0); s.legs.forEach(([a]) => (a.position.y = -0.02)); } continue; }
    s.eyes.visible = N > 0.3 || grave; s.ph += sp * dt * 3.1;
    g.position.set(s.x, gy - (1 - rise) * 1.75, s.z); g.rotation.y = s.yaw; const w = Math.sin(s.ph), lim = 0.5 * Math.min(1, sp);
    s.torso.rotation.set(bend + 0.05 * Math.sin(t * 2 + s.i), 0.12 * w, 0.08 * Math.sin(s.ph * 0.5 + s.i)); s.head.rotation.set(-bend * 0.7, 0.25 * Math.sin(t * 0.9 + s.i * 2), 0.18 * Math.sin(t * 1.4 + s.i));
    s.legs.forEach(([a, b], i) => { const q = i ? w : -w; a.rotation.x = q * lim - 0.08; b.rotation.x = 0.15 + Math.max(0, -Math.cos(s.ph) * (i ? 1 : -1)) * lim * 1.1; });
    s.arms.forEach(([a, b], i) => { a.rotation.set(-reach + (i ? w : -w) * 0.18, 0, (i ? 1 : -1) * 0.1); b.rotation.x = -0.35 - 0.2 * Math.sin(t * 3 + i * 2 + s.i); });
  }
}
