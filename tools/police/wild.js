/* ==== WILDCOPS START ==== (made from tools/police by install.mjs: don't edit it in the page)
   The police where no car can follow: in the hidden valley (JUNGLE), out in the dunes, up in the hills, across a river. When nobody is near you for a while,
   officers come on foot (u.wild: a pool unit without its car), set down out of your sight, and hunt you over the land itself: they keep to the valley's
   floor, go round deep water and up no cliff, look where they last saw you, and are gone once you've shaken them off. */
const WILDCOPS = (() => {
  const S = { t: 0, n: 0, said: -99 }, a = new THREE.Vector3();
  // ground an officer can stand on
  const open = (x, z, near) => { if (Math.abs(x) > WORLD_LIMIT - 20 || Math.abs(z) > WORLD_LIMIT - 20) return false; const y = terrainHeight(x, z); return Math.abs(y - near) < 26 && !deepWaterAt(x, z, y) && !lavaAt(x, z, y) && !caveHoleAt(x, z) && Math.abs(terrainHeight(x + 1.5, z) - y) < 1.5 && Math.abs(terrainHeight(x, z + 1.5) - y) < 1.5 && clearOfBuildings(x, z, 1.5) && !postsNear(x, z, []).some(o => Math.hypot(x - o.x, z - o.z) < o.r + 0.6); };
  function spot() {
    const p = playerPos(), J = JUNGLE.has(p.x, p.z); camera.getWorldDirection(a);
    for (let i = 0; i < 60; i++) { const w = Math.random() * 6.283, r = (J ? 24 : 42) + Math.random() * (J ? 45 : 40), x = p.x + Math.sin(w) * r, z = p.z + Math.cos(w) * r; if (i < 40 && ((x - camera.position.x) * a.x + (z - camera.position.z) * a.z) / r > 0.2) continue; if (J && !JUNGLE.fine(x, z)) continue; if (open(x, z, p.y)) return { x, z }; }
    return null;
  }
  // is it time for them? (called every frame of a pursuit)
  function want(dt) {
    const p = playerPos(), on = WANT.level > 0 && !P.heli && !(P.mil && !P.mil.ground) && !P.under && !PL.dead; if (!on) { S.t = 0; return false; }
    if (JUNGLE.has(p.x, p.z)) return true;
    const near = policeUnits.some(u => u.state === "chase" && Math.hypot((u.foot ? u.officer.g : u.car.g).position.x - p.x, (u.foot ? u.officer.g : u.car.g).position.z - p.z) < 75);
    S.t = near || !onFootNow() ? Math.max(0, S.t - dt * 2) : S.t + dt; return S.t > 9;
  }
  function drop(u) {
    const s = spot(); if (!s) return false; if (u.state === "chase") parkPool(u); startChase(u); u.wild = true; u.foot = true; u.car.g.visible = false; const g = u.officer.g; g.position.set(s.x, terrainHeight(s.x, s.z) + 0.04, s.z); g.rotation.x = 0; g.visible = true; u.officer.wild = true; u.farT = 0; S.n++; S.t = 4;
    if (clock.elapsedTime - S.said > 25) { S.said = clock.elapsedTime; feed("🚨 Officers are following you on foot"); }
    return true;
  }
  const off = u => { u.wild = false; u.officer.wild = false; u.foot = false; u.officer.g.visible = false; parkPool(u); };
  // one step of an officer on foot out here, instead of a straight line through everything
  function step(o, ox, oz, dt) { const p = o.g.position; if (JUNGLE.has(p.x, p.z)) { const q = JUNGLE.clip(ox, oz, p.x, p.z); if (q) { p.x = q[0]; p.z = q[1]; } } const y = terrainHeight(p.x, p.z), y0 = terrainHeight(ox, oz), l = Math.hypot(p.x - ox, p.z - oz), bad = (x, z) => { const h = terrainHeight(x, z); return deepWaterAt(x, z, h) || (h - y0) > 1.6 * l + 0.05 || postsNear(x, z, []).some(q => Math.hypot(x - q.x, z - q.z) < q.r + 0.3); };
    if (l > 1e-4 && bad(p.x, p.z)) { const a0 = Math.atan2(p.x - ox, p.z - oz); o.side ??= Math.random() < 0.5 ? 1 : -1; for (const k of [0.6, 1.1, 1.6, 2.2]) { const x = ox + Math.sin(a0 + k * o.side) * l, z = oz + Math.cos(a0 + k * o.side) * l; if (!bad(x, z)) { p.x = x; p.z = z; o.g.rotation.y = a0 + k * o.side; o.sideT = 1.5; return; } } o.side = -o.side; p.x = ox; p.z = oz; } }
  function run(u, dt) {
    const o = u.officer, p = o.g.position, pp = playerPos(), d = Math.hypot(pp.x - p.x, pp.z - p.z), seen = WANT.lostT < 1, ch = u.ch; u.car.drive.speed = 0; ch.shootT -= dt; u.foot = true; if (o.downT > 0) return officerOnFoot(u, dt);
    u.farT = d > 130 ? (u.farT ?? 0) + dt : 0; if (u.farT > 6 || P.heli || (P.mil && !P.mil.ground)) return off(u);
    if (seen && d < 54) return officerOnFoot(u, dt);
    // out of sight: to where you were last seen, then all round it
    let x = seen ? pp.x : WANT.at.x, z = seen ? pp.z : WANT.at.z; if (!seen && (ch.search || Math.hypot(x - p.x, z - p.z) < 6)) { ch.searchT -= dt; if (!ch.search || ch.searchT <= 0) { const w = Math.random() * 6.28; ch.search = { x: WANT.at.x + Math.sin(w) * 22, z: WANT.at.z + Math.cos(w) * 22 }; ch.searchT = 5; } x = ch.search.x; z = ch.search.z; } else if (seen) ch.search = null;
    for (const b of o.arms) b.rotation.x *= 0.9; runTo(o, x, z, seen ? 5.6 : 3.4, dt, u.car, 0.5);
  }
  return { S, want, drop, run, off, step };
})();
/* ==== WILDCOPS END ==== */
