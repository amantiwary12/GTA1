/* ==== RIVERS BUILD START ==== (made from tools/rivers by install.mjs: don't edit it in the page)
   The water of the eight rivers (ribbons of 300 m that AQUA works on, the current in aFlow), stones and reeds along the banks, and boats to take. */
{
  const seed = (() => { let s = 90210; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), reeds = [], rocks = [];
  for (const r of RIVERS.list) { const S = [], src = r.S;
    for (let i = 0; i < src.length - 1; i++) for (const t of [0, 0.5]) { const a = src[i], b = src[i + 1]; S.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, w: a.w + (b.w - a.w) * t, y: a.y + (b.y - a.y) * t }); }
    const end = S.findIndex(s => edgeD(s.x, s.z) > SEA.c0 - 40), N = end > 0 ? end : S.length, dirOf = i => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [(b.x - a.x) / l, (b.z - a.z) / l, (a.y - b.y) / l]; };
    { let e = src.findIndex(s => edgeD(s.x, s.z) > SEA.c0 - 40); if (e < 0) e = src.length; for (const g of FLOW.ribbon(src, 0, { end: Math.min(src.length, e + 1) })) { const m = new THREE.Mesh(g, RV.mat); m.receiveShadow = true; m.name = "river"; scene.add(m); } }      // (the surface and its current: tools/flow)
    for (let i = 2; i < N; i++) { const s = S[i], [dx, dz, drop] = dirOf(i); for (const sd of [-1, 1]) { const k = drop > 0.03 ? 3 : 1; for (let j = 0; j < k; j++) if (seed() < 0.55) { const o = (s.w + 0.5 - seed() * (drop > 0.03 ? s.w * 1.2 : 2.5)) * sd, a = (seed() - 0.5) * 12; rocks.push([s.x - dz * o + dx * a, s.y - 0.35, s.z + dx * o + dz * a, 0.35 + seed() ** 2 * 1.5, seed() * 6.28]); }
      if (drop < 0.02 && seed() < 0.6) for (let j = 0; j < 5; j++) { const o = (s.w + 0.8 + seed() * 1.6) * sd, a = (seed() - 0.5) * 9; reeds.push([s.x - dz * o + dx * a, s.z + dx * o + dz * a, 0.8 + seed() * 0.8, seed() * 6.28]); } } } }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), inst = (geo, mat, list, set, far) => { const by = new Map(); for (const q of list) { const k = Math.floor(q[0] / 600) * 1000 + Math.floor(q[q.length === 4 ? 1 : 2] / 600); if (!by.has(k)) by.set(k, []); by.get(k).push(q); }
    for (const l of by.values()) { const im = new THREE.InstancedMesh(geo, mat, l.length); l.forEach((q, i) => im.setMatrixAt(i, set(q))); im.castShadow = false; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); im.name = "riverside"; WORLD.cull.push(im); } };
  inst(ROCK_LO[0], ROCK_MAT, rocks, ([x, y, z, s, a]) => M4.compose(V(x, y, z), Q.setFromEuler(E3.set(0, a, 0)), V(s, s * 0.8, s)), 260);
  const blade = []; for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.05 + i * 0.03, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.8 + (i % 3) * 0.25, w = 0.022, lx = Math.cos(a) * 0.22, lz = Math.sin(a) * 0.22; blade.push(x - w, 0, z, x + w, 0, z, x + lx, h, z + lz, x, 0, z - w, x, 0, z + w, x + lx, h, z + lz); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(blade, 3)); bg.computeVertexNormals();
  inst(bg, new THREE.MeshStandardMaterial({ color: 0x6d7f3c, roughness: 0.95, side: THREE.DoubleSide }), reeds, ([x, z, s, a]) => M4.compose(V(x, terrainHeight(x, z) - 0.05, z), Q.setFromEuler(E3.set(0, a, 0)), V(s, s, s)), 160);
  // boats lying at the bank, nobody aboard
  const kinds = ["speedboat", "rowboat", "jetski", "fishing"]; RIVERS.list.forEach((r, n) => [0.45, 0.78].forEach((f, m) => { const i = Math.round(r.S.length * f), s = r.S[i], b2 = r.S[i + 1], l = Math.hypot(b2.x - s.x, b2.z - s.z), dx = (b2.x - s.x) / l, dz = (b2.z - s.z) / l, b = makeRiverBoat(kinds[(n + m * 2) % 4]), o = (s.w - 6.5) * (m ? 1 : -1), x = s.x - dz * o, z = s.z + dx * o, yaw = Math.atan2(dx, dz);
    b.g.position.set(x, s.y, z); b.yaw = yaw; b.g.rotation.set(0, yaw, 0, "YXZ"); b.home = { x, z, yaw }; RIVER_BOATS.push(b); }));
}
/* ==== RIVERS BUILD END ==== */
