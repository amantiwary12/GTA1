// magazines and reloading, taking the cash off a body, people seen and hit through the scope from far off (tools/guns/real.js)
// used by run-test.mjs ("magazines and reloading")
export function realCheck(T, frame, run, check) {
  const { WPN, PL, RL, SCOPE, MAGS, GUNS, P } = T, idx = k => GUNS.findIndex(g => g.key === k), G0 = JSON.parse(JSON.stringify(PL.guns)), peace = T.WANT.peace; T.WANT.peace = true;
  if (P.vehicle) T.exitVehicle(); run(2);
  const own = (k, a) => { const s = PL.guns[k]; s.own = true; s.ammo = a; s.mag = undefined; T.selectWeapon(idx(k)); run(0.3); return s; };
  T.placePlayer(1, 262, Math.PI); run(1); WPN.aim = WPN.trigger = false;
  const s = own("pistol", 40); let shots = 0;
  for (let i = 0; i < 20 && !RL.key; i++) { PL.gunCool = 0; const a = s.ammo; T.fireWeapon(); if (s.ammo < a) shots++; if (s.mag === 0) run(0.4); }
  const during = s.ammo; PL.gunCool = 0; T.fireWeapon(); const held = s.ammo === during && !!RL.key; run(0.6); const drop = RL.drops.length; run(1.6);
  check(shots === 15 && held && drop === 1 && s.mag === 15 && s.ammo === 25, `the pistol holds 15: after ${shots} shots it can't fire until it's reloaded (magazines on the ground: ${drop}, now ${s.mag} loaded, ${s.ammo} in all)`);
  s.ammo = 4; run(0.1); check(s.mag === 4 && !T.startReload(), "with 4 rounds left there are 4 loaded and nothing to reload with");
  const r = own("rifle", 100); PL.guns.smg.own = true; PL.guns.smg.ammo = 60; r.mag = 12; T.startReload(); run(1.2); T.selectWeapon(idx("smg")); run(0.3);
  check(r.mag === 12 && !RL.key, "changing weapon half way leaves the rifle as it was");
  T.selectWeapon(idx("rifle")); T.startReload(); run(MAGS.rifle.t + 0.2); check(r.mag === 30 && r.ammo === 100, `R fills a half-empty rifle (${r.mag} loaded, still ${r.ammo} in all)`);
  const g = own("shotgun", 30); g.mag = 0; run(1.7); const some = g.mag; PL.gunCool = 0; T.fireWeapon();
  check(some >= 2 && some < 8 && g.ammo === 29 && g.mag === some - 1, `the shotgun takes one shell at a time (${some} after a moment) and can fire before it's full`);
  const bad = []; for (const k of ["smg", "sniper", "rpg"]) { const q = own(k, 40); PL.gunCool = 0; q.mag = 0; run(MAGS[k].t + 0.7); if (q.mag !== MAGS[k].n) bad.push(k + " " + q.mag); }
  check(!bad.length, `the SMG, sniper rifle and launcher reload by themselves when empty ${bad}`);
  // cash
  const TW = T.TOWNS[0], f = T.townFolk.filter(f => f.town === TW && f.job === "stroll"); T.placePlayer(TW.x + 20, TW.z + 7.6, 0); run(1);
  const v = f[2]; v.p.g.position.set(P.root.position.x + 1.2, TW.y + 0.13, P.root.position.z); T.killNPC(v); run(0.3);
  const c0 = PL.cash, it = T.nearestInteraction(), y0 = P.model?.position.y; it?.act?.(); run(0.7); const low = P.model ? y0 - P.model.position.y : 1; run(1.5); const again = T.nearestInteraction();
  check(/cash/.test(it?.label) && PL.cash > c0 && !/cash/.test(again?.label ?? "") && (!P.bones || low > 0.2) && Math.abs((P.model?.position.y ?? 0) - (y0 ?? 0)) < 0.02, `you kneel by the body (${low.toFixed(2)} m down) and take $${PL.cash - c0}, once`);
  const w = T.walkers.find(w => !w.down); T.placePlayer(w.g.position.x + 1, w.g.position.z, 0); T.hitPerson(w, "walker", {}); run(0.2); const c1 = PL.cash; T.nearestInteraction()?.act?.(); run(1.6);
  check(PL.cash > c1, `a worker at the factory carries some too ($${PL.cash - c1})`);
  // the scope
  own("sniper", 60); let hit = null, seen = 0, out = 0, naked = 0;
  const TT = T.TOWNS, TH = T.terrainHeight, spots = []; for (const t of TT) for (let D = 340; D <= 900; D += 40) for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, x = t.x + Math.cos(a) * D, z = t.z + Math.sin(a) * D, y = TH(x, z) + 1.6; let n = 0; for (let u = -90; u <= 90; u += 30) { const X = t.x + u, Z = t.z + 7, Y = t.y + 1.5; let ok = true; for (let k = 0.02; k < 0.99 && ok; k += 0.02) ok = TH(x + (X - x) * k, z + (Z - z) * k) < y + (Y - y) * k; if (ok) n++; } if (n > 3) spots.push([n, D, x, z, t]); }
  spots.sort((a, b) => b[0] - a[0] || b[1] - a[1]); console.log(`  ${spots.length} spots look over a town's main street: ${spots.slice(0, 4).map(s => [s[4].name, s[1] + ' m', s[2].toFixed(0), s[3].toFixed(0)].join(' ')).join('; ')}`);
  for (const [, D, x, z, TW] of spots.filter((s, i) => i % Math.ceil(spots.length / 10) === 0)) {
    if (hit) break; const f = T.townFolk.filter(f => f.town === TW && f.job === "stroll");
    WPN.aim = false; T.placePlayer(x, z, 0); run(0.2); naked = Math.max(naked, T.npcBodies().filter(b => b.o.town === TW).length);
    const aimAt = q => { const p = P.root.position, dx = q.x - p.x, dz = q.z - p.z, dy = q.y + 1.55 - p.y - 1.6; P.camYaw = Math.atan2(-dx, -dz); P.camPitch = -Math.atan2(dy, Math.hypot(dx, dz)); };
    aimAt({ x: TW.x, y: TW.y, z: TW.z }); WPN.aim = true; run(0.4); out = Math.max(out, f.filter(q => q.p.g.visible).length); seen = Math.max(seen, T.npcBodies().filter(b => b.o.town === TW).length);
    for (const q of f) {
      if (q.dead || !q.p.g.visible) continue; const sp = q.sp; q.sp = 0; for (let k = 0; k < 3; k++) { aimAt(q.p.g.position); frame(); } T.crosshairPoint();
      if (WPN.under?.o === q) { PL.gunCool = 0; PL.guns.sniper.mag = 5; T.fireWeapon(); run(1.4); if (q.dead) { hit = [q, D]; break; } } q.sp = sp;
    }
  }
  check(naked === 0 && out >= 14 && seen >= 14, `through the scope a town from far off has its people out (${out} strolling, ${seen} you can hit; ${naked} without it)`);
  check(!!hit, `and a round to the head from ${hit?.[1]} m brings one down`);
  run(0.3); const w0 = WPN.cur, f0 = T.camera.fov; T.cycleWeapon(-1); run(0.2); const f1 = T.camera.fov; T.cycleWeapon(1); check(SCOPE.on && f0 === 9 && f1 === 5 && WPN.cur === w0, `the wheel zooms the scope (${f0} to ${f1} degrees) and keeps the rifle`);
  WPN.aim = false; run(0.5); check(!SCOPE.on, "lowering the rifle ends it");
  for (const k in G0) Object.assign(PL.guns[k], G0[k], { mag: undefined }); T.selectWeapon(0); T.WANT.peace = peace; T.placePlayer(0, 20, 0); run(0.5);
  // where a round lands: the head at once, the body in three or four, the legs twice as many
  { const w = T.walkers.filter(w => !w.down), src = z => ({ byPlayer: false, zone: z }), take = (z, pow) => { const o = w.pop(); o.wound = 0; let n = 0; while (!o.down && n < 40) { T.damageBody(o, "walker", pow, o.g.position.clone(), new T.THREE.Vector3(0, 0, 1), src(z)); n++; } return n; };
    const h = take("head", 0.05), b = take("body", 0.05), l = take("legs", 0.05), s1 = take("body", 0.04); check(h === 1 && b === 3 && l > b && s1 === 4, `pistol: head ${h}, body ${b}, legs ${l} rounds; SMG body ${s1}`); check(T.zoneAt({ kind: "npc", y: 1 }, 1.62, 0.05) === "head" && T.zoneAt({ kind: "npc", y: 1 }, 1.62, 0.4) === false && T.zoneAt({ kind: "npc", y: 1 }, 1.2, 0.3) === "body" && T.zoneAt({ kind: "npc", y: 1 }, 0.4, 0.1) === "legs" && T.zoneAt({ kind: "car", y: 1 }, 1, 0) === null, "a round past the ear misses; cars have no head"); }
}
