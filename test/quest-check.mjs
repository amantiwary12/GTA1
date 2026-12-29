// plays the whole adventure: every clue can be solved, in order, with what is really in the world (used by quest-only.mjs)
export async function questCheck(T, frame, check) {
  const { P, Q, BEAST, BUNK, LAB, LAIR, PL, GUNS, WANT } = T, bad = [], n = Q.list.length, peace = WANT.peace;
  const run = s => { for (let i = 0; i < s * 60; i++) frame(); };
  const tick = () => { Q.pickT = 0; T.updateQuest(0.01, 0); };
  const leave = () => { P.vehicle = P.mil = P.boat = P.heli = null; P.root.visible = true; };
  WANT.peace = true; T.HUNT.track = "story";                              // (the Goose Chase rests while the story is played)
  check(n >= 100 && n <= 150, `${n} clues in a chain`);
  check(!GUNS.some(g => g.key !== "none" && (!(g.price > 0) || !(g.ammoPrice > 0))), "every gun and all ammunition cost money");
  check(Q.i === 0 && PL.cash === 500 && !GUNS.some(g => !["none", "pistol"].includes(g.key) && PL.guns[g.key].own), "a new game starts at clue 1 with $500 and no gun but the pistol");
  const rides = [...T.drivables.map(v => [v, "vehicle"]), ...T.milUnits.map(u => [u, "mil"]), ...T.RIVER_BOATS.map(b => [b, "boat"])];
  const tagOf = ([o, k]) => { if (k === "vehicle" && !o.drive) o.drive = { speed: 0 }; P[k] = o; const s = T.questRide().tag.toLowerCase(); P[k] = null; return s; };
  const topOf = ([o]) => (o.jet ? T.JSPEC[o.jet].max : o.spec?.max ?? T.SPECS[o.kind]?.max ?? 99) * 3.6;

  const uv = () => [P.root.position.x - LAB.x, P.root.position.z - LAB.z];
  const north = s => { T.keys.clear(); P.camYaw = 0; T.keys.add("w"); run(s); T.keys.clear(); run(0.2); };                 // really walk, with the W key
  const aimAt = (x, y, z) => { for (let k = 0; k < 3; k++) { frame(); const c = T.camera.position, dx = x - c.x, dy = y - c.y, dz = z - c.z; P.camYaw = Math.atan2(-dx, -dz); P.camPitch = -Math.asin(dy / Math.hypot(dx, dy, dz)); } };
  P.root.position.copy(BUNK.w(2.5, -11.5)); run(0.3); north(4); check(uv()[1] < -16, `from the start of the game the last door in the lab opens for you (v ${uv()[1].toFixed(1)})`);
  P.root.position.copy(BUNK.w(2.5, -22)); run(0.5); check(Q.i === 0 && BUNK.glass.visible && BUNK.caseK < 0.01, "at clue 1 the diamond waits in its glass case at the end of Bunker Zero");
  P.root.position.copy(BUNK.w(2.5, -47.6)); check(!/Heart of Ember/.test(T.nearestInteraction()?.label ?? ""), "... and you can't take it yet");
  // the Guardian lives in the crystal cavern (in cave distance s and sideways lat: LAIR.at)
  const H = LAIR.home, dH = () => Math.hypot(BEAST.pos.x - H.x, BEAST.pos.z - H.z), dP = () => Math.hypot(P.root.position.x - BEAST.pos.x, P.root.position.z - BEAST.pos.z), cave = (s, lat) => P.root.position.copy(LAIR.at(s, lat));
  T.beastHome(); cave(100, 0); for (let k = 0; k < 600 && !BEAST.g?.visible; k++) { frame(); cave(100, 0); } check(BEAST.g?.visible && !BEAST.awake && !BEAST.dead && dH() < 0.1, `at clue 1 the Guardian sleeps at the far end of the crystal cavern (${BEAST.mode})`);
  P.root.position.copy(BUNK.w(2.5, -30)); run(0.3); const inBunker = BEAST.g?.visible; T.placePlayer(H.x, H.z + 3, 0); run(0.3); const up = P.root.position.y - H.y;
  check(!inBunker && !BEAST.g?.visible && up > 10, `it isn't in Bunker Zero any more, and you can't see it from the land ${up.toFixed(0)} m above its cavern`);
  { // it has no eyes: it hears you. Walking up is quiet; running and gunfire are not
    const toward = () => { const p = P.root.position; P.camYaw = Math.atan2(-(H.x - p.x), -(H.z - p.z)); }, ar = P.alwaysRun; let k = 0, d6 = null;
    T.beastHome(); P.alwaysRun = false; cave(122, 1.5); run(0.5); T.keys.clear(); T.keys.add("w");
    for (; k < 60 * 15 && !BEAST.awake; k++) { toward(); frame(); if (d6 === null && dP() < 6) d6 = !BEAST.awake; } T.keys.clear(); const dw = dP();
    check(d6 === true && BEAST.awake && dw < 5, `walking up to it, it sleeps on until you're ${dw.toFixed(1)} m away`);
    T.beastHome(); P.alwaysRun = true; cave(121, 0); run(0.3); T.keys.add("w"); for (k = 0; k < 30 && !BEAST.awake; k++) { toward(); frame(); } T.keys.clear(); const dr = dP();
    check(BEAST.awake && dr > 12, `running, it hears you from ${dr.toFixed(0)} m`);
    T.beastHome(); cave(104, -2); run(1); const still = !BEAST.awake; PL.guns.rifle.own = true; PL.guns.rifle.ammo = Math.max(PL.guns.rifle.ammo, 30); T.selectWeapon(3); T.WPN.trigger = true; for (k = 0; k < 20 && !BEAST.awake; k++) frame(); T.WPN.trigger = false; const ds = dP();
    check(still && BEAST.awake && ds > 25, `standing still you don't wake it; a shot does, from ${ds.toFixed(0)} m`);
    BEAST.pos.copy(LAIR.at(118, 0)); BEAST.mode = "stalk"; let walked = false; cave(166, 0); for (k = 0; k < 60 * 35 && BEAST.awake; k++) { frame(); walked ||= BEAST.mode === "home"; }
    check(walked && !BEAST.awake && dH() < 1 && BEAST.hp === BEAST.max, `run out of its cavern and it walks back to its post and sleeps (${(k / 60).toFixed(0)} s)`);
    P.alwaysRun = ar; T.selectWeapon(0); T.beastHome();
  }
  { const f = T.drivables.find(v => v.kind === "forklift"), i = Q.i, c = Q.list[6], at = T.questPlace(c.arg.split("|")[0]); Q.i = 6; const b = T.besideCar(f); P.root.position.set(b.x, T.terrainHeight(b.x, b.z), b.z); run(0.3); T.playAction(); run(4); const still = Q.i === 6 && P.vehicle === f;      // clue 7, really driven
    let k = 0; T.keys.clear(); T.keys.add("s"); for (; k < 600 && f.g.position.x > 9.5; k++) frame(); T.keys.clear(); run(0.6); at.set(17, 0, -7);      // (back out, then in between the two trucks at the dock)
    for (; k < 2400 && Q.i === 6; k++) { const p = f.g.position, y = f.g.rotation.y, w = Math.atan2(at.x - p.x, at.z - p.z), e = Math.atan2(Math.sin(w - y), Math.cos(w - y)); T.keys.clear(); T.keys.add("w"); if (e > 0.08) T.keys.add("a"); if (e < -0.08) T.keys.add("d"); frame(); } T.keys.clear();
    check(still && Q.i === 7, `clue 7: getting in the forklift isn't enough, driving it to the dock is (${(k / 60).toFixed(1)} s)`); run(1); if (P.vehicle) T.exitVehicle(); run(3); leave(); Q.i = i; PL.cash = 500; P.root.position.copy(BUNK.w(2.5, -11.5)); }

  { // crystals: take them, sell them, they grow back
    const G = T.GEMS, r0 = T.CAVE_RINGS.reduce((b, r) => (Math.abs(r.s - 60) < Math.abs(b.s - 60) ? r : b)); P.root.position.set(r0.x, r0.y, r0.z); run(1); const n0 = G.list?.length, c0 = PL.cash, wp = T.WPN.cur; T.WPN.cur = 0; let got = 0, walk = 0; const far = [];
    for (const g of G.list ?? []) { const q = T.CAVE_RINGS.reduce((b, r) => (Math.hypot(r.x - g.x, r.z - g.z) < Math.hypot(b.x - g.x, b.z - g.z) ? r : b)); P.root.position.set(q.x, q.y, q.z); run(0.1); T.keys.clear(); P.camYaw = Math.atan2(-(g.x - q.x), -(g.z - q.z)); T.keys.add("w"); for (let k = 0; k < 240; k++) { frame(); const p = P.root.position; if (Math.hypot(p.x - g.x, p.z - g.z) < 1.5) { walk++; break; } if (k === 239) far.push([g.x, g.z, p.x, p.y, p.z, q.x, q.y, q.z].map(v => +v.toFixed(2))); } T.keys.clear(); const it = T.nearestInteraction(); if (/^Take the .* crystal/.test(it?.label)) { it.act(); got++; } }
    check(n0 === 26 && walk === n0 && got === n0, `crystals: ${n0} grow in the caves, you can walk to ${walk} and take ${got} with F (${G.bag.join("/")}, worth $${T.gemWorth()})${far.length ? " not reached: " + JSON.stringify(far) : ""}`); run(0.2); check(!T.nearestInteraction()?.label?.includes("crystal"), "... and a taken one is gone");
    const keeper = kind => T.townFolk.find(f => f.job === "keeper" && f.kind === kind), sellAt = kind => { const k = keeper(kind), q = k.p.g.position; P.root.position.set(q.x, q.y, q.z + 1.2); run(0.3); P.root.position.set(q.x, q.y, q.z + 1.2); return T.nearestInteraction(); }, bag = [...G.bag], w = T.gemWorth();
    PL.guns.pistol.own = true; PL.guns.pistol.ammo = 9; sellAt("hardware"); T.WPN.cur = 1; const rob = T.nearestInteraction(); T.WPN.cur = 0; PL.guns.pistol.own = false; PL.guns.pistol.ammo = 0; check(/Rob/.test(rob?.label), "with a gun out, F still robs the shopkeeper");
    const a = sellAt("hardware"); a?.act?.(); const m1 = PL.cash - c0; G.bag = bag; const b = sellAt("assay"); b?.act?.(); const m2 = PL.cash - c0 - m1; check(/^Sell 26 crystals/.test(a?.label) && m1 === w && m2 === Math.round(w * 1.5) && G.bag.every(v => !v), `you sell them: $${m1} at the hardware store, $${m2} at the Assay Office`);
    for (const g of G.list) g.t = 0.5; run(1); check(G.list.every(g => !(g.t > 0)), "they grow back once you're away"); T.questLoad({ i: 0, cash: 500, guns: {}, gems: [1, 0, 2, 0], gone: [[3, 50]] }); check(G.bag[2] === 2 && G.list[3].t === 50 && !G.list[4].t, "the save keeps your crystals and what you took"); T.questReset(); check(G.bag.every(v => !v) && !G.list[3].t, "a restart clears both"); PL.cash = 500; T.WPN.cur = wp; P.root.position.copy(BUNK.w(2.5, -11.5)); run(0.3); }

  async function fight(name) {
    const at = (s, lat) => P.root.position.copy(LAIR.at(s, lat)), nearHome = () => P.root.position.set(H.x + Math.sin(LAIR.yaw) * 3, H.y, H.z + Math.cos(LAIR.yaw) * 3), bk = (u, v) => P.root.position.copy(BUNK.w(u, v)), spots = [[92, -2], [140, 1.5], [116, -4.5], [100, 3.5], [130, -3]];
    bk(2.5, -11.5); run(4); await new Promise(res => setTimeout(res, 50)); check(!T.villageShells.includes(BUNK.shell) && BUNK.caseK > 0.9, "the password opens the glass case round the diamond"); T.keys.clear(); P.camYaw = 0; T.keys.add("w"); for (let k = 0; k < 360; k++) frame(); T.keys.clear(); check(uv()[1] < -21 && !BEAST.g?.visible, `you walk through the door, down the passage and into the hall, where nothing waits now (v ${uv()[1].toFixed(1)})`);
    T.beastHome(); let roared = false; nearHome(); for (let k = 0; k < 40; k++) { frame(); roared ||= BEAST.mode === "roar"; } check(BEAST.awake && roared && BEAST.tris > 15000, `back in the crystal cavern the Guardian wakes up and roars (${BEAST.tris} triangles, ${BEAST.mode})`);
    { const w = LAIR.where(BEAST.pos.x, BEAST.pos.z), y = BEAST.g.position.y - w.y; check(Math.abs(y) < 0.3, `it stands on the cavern floor (${y.toFixed(2)} m off)`); }
    WANT.peace = false; PL.hp = PL.max; PL.armor = 0; run(6); check(PL.hp < PL.max, `it hunts you down and hurts you (health ${PL.hp.toFixed(0)})`); WANT.peace = true;
    at(107.6, 4); run(0.3); BEAST.pos.copy(LAIR.at(116.6, 3.6)); BEAST.mode = "stalk"; BEAST.cd = 99; let got = 0; for (let k = 0; k < 600 && !got; k++) { at(107.6, 4); frame(); if (BEAST.mode === "swipe") got = k + 1; } check(got, `hiding behind a big crystal doesn't stop it (${(got / 60).toFixed(1)} s)`);
    BEAST.cd = 3; let stun = false, out = 0;
    for (let k = 0; k < 60 * 45; k++) {
      if (k % 240 === 0) at(...spots[(k / 240) % 5]);
      frame(); stun ||= BEAST.mode === "stun"; const w = LAIR.where(BEAST.pos.x, BEAST.pos.z);
      if (w.s < LAIR.s0 || w.s > LAIR.s1 || Math.abs(w.lat) > LAIR.room(w) + 0.05) out++;
    }
    check(stun && !out, `dodging makes it run into the rock, and it stays in its cavern (${out} frames outside)`);
    { // Voss's crate, once per fight
      T.selectWeapon(3); PL.guns.rifle.ammo = 10; PL.hp = 60; const cr = LAIR.crate; P.root.position.set(cr.x, cr.y, cr.z); frame(); const it = T.nearestInteraction(); it?.act?.(); const again = T.nearestInteraction();
      check(/crate/.test(it?.label) && PL.hp === PL.max && PL.armor === 100 && PL.guns.rifle.ammo > 10 && !/crate/.test(again?.label ?? ""), `Voss's crate at the near end of the cavern fills you up once (health ${PL.hp}, ${PL.guns.rifle.ammo} rounds)`);
      const hit = m => { BEAST.mode = m; const h = BEAST.hp; T.damageBody(BEAST, "beast", 0.1, BEAST.pos); return h - BEAST.hp; }, a = hit("stalk"), b = hit("stun"); check(Math.abs(a - 0.1) < 1e-6 && Math.abs(b - 0.2) < 1e-6, "dazed, it takes double damage");
      const pace = hp => { BEAST.hp = hp; BEAST.raged = hp < BEAST.max * 0.45; BEAST.mode = "stalk"; BEAST.cd = 99; BEAST.pos.copy(LAIR.at(141, 0)); at(121, 0); run(0.5); const d = dP(); run(1); return d - dP(); }, p1 = pace(BEAST.max), p2 = pace(BEAST.max * 0.35); check(p1 > 3 && p2 > p1 * 1.2, `badly hurt, it comes faster (${p1.toFixed(1)} -> ${p2.toFixed(1)} m/s)`);
      // going down: you wake up outside, it's back at its post, unhurt, and the clue is still open
      const clue = Q.i; WANT.peace = false; PL.hp = 25; PL.armor = 0; at(133, 0); let k = 0; while (!PL.dead && k++ < 1200) frame(); const died = !!PL.dead; run(3.5); await new Promise(res => setTimeout(res, 320)); run(1); WANT.peace = true;
      const q = P.root.position; check(died && !PL.dead && PL.hp > 100 && Math.hypot(q.x - H.x, q.z - H.z) > 60, `it can kill you; you wake up at a clinic (${q.x.toFixed(0)}, ${q.z.toFixed(0)}, health ${PL.hp.toFixed(0)})`);
      check(Q.i === clue && !BEAST.awake && !BEAST.dead && BEAST.hp === BEAST.max && !LAIR.used && dH() < 0.1, "... it's asleep at its post again, at full health, and you keep your clue");
      nearHome(); run(1); check(BEAST.awake, "... and it wakes when you come back");
      // a rocket
      PL.guns.rpg.own = true; PL.guns.rpg.ammo = 5; T.selectWeapon(6); if (T.GUNS[T.WPN.cur].key !== "rpg") T.selectWeapon(T.GUNS.findIndex(g => g.key === "rpg")); BEAST.mode = "stun"; BEAST.t = -20; BEAST.pos.copy(LAIR.at(128, 0)); at(110, 0); run(0.2); const h = BEAST.hp; T.WPN.aim = true; for (let n = 0; n < 25; n++) aimAt(BEAST.pos.x, BEAST.floor + 1.6, BEAST.pos.z); T.WPN.trigger = true; aimAt(BEAST.pos.x, BEAST.floor + 1.6, BEAST.pos.z); T.WPN.trigger = false; for (let n = 0; n < 40; n++) frame(); T.WPN.aim = false;
      check(BEAST.hp < h - 0.3, `a rocket hurts it (health ${h.toFixed(1)} -> ${BEAST.hp.toFixed(1)}, dazed)`); T.beastHome(); nearHome(); run(3);
    }
    // the real thing: a rifle, the mouse and the crosshair
    T.selectWeapon(3); const a0 = PL.guns.rifle.ammo = 700; T.WPN.aim = T.WPN.trigger = true; let f = 0; const h0 = BEAST.hp;
    while (!BEAST.dead && f < 60 * 150) { if (f % 240 === 0) at(...spots[(f / 240) % 5]); aimAt(BEAST.pos.x, BEAST.floor + 1.6, BEAST.pos.z); f += 3;
      const c = P.root.position, dx = BEAST.pos.x - c.x, dz = BEAST.pos.z - c.z, d = Math.hypot(dx, dz), m = T.shellsNear(Math.min(c.x, BEAST.pos.x) - 1, Math.min(c.z, BEAST.pos.z) - 1, Math.max(c.x, BEAST.pos.x) + 1, Math.max(c.z, BEAST.pos.z) + 1, []); T.WPN.trigger = !(m.length && T.rayHit(c.x, c.y + 1.5, c.z, dx / d, 0, dz / d, d - 0.5, m)); }      // (nobody shoots into the rock)
    T.WPN.aim = T.WPN.trigger = false; check(BEAST.dead, `you shoot it dead with the rifle: ${a0 - PL.guns.rifle.ammo} rounds, ${(f / 60).toFixed(0)} s (health ${h0.toFixed(1)} -> ${BEAST.hp.toFixed(1)})`);
    check(BEAST.back > 170 && BEAST.back <= 180, `it will be back in three minutes (${BEAST.back.toFixed(0)} s)`); run(3.5); const b0 = BEAST.pos.clone(); BEAST.back = 0.5; run(1); const rising = BEAST.mode === "rise" && !BEAST.dead && BEAST.pos.distanceTo(b0) < 0.1; run(3.5); check(rising && BEAST.awake && BEAST.hp === BEAST.max && BEAST.fall === 0, `then it gets up where it fell, with full health, and comes for you (${BEAST.mode})`);
    T.damageBody(BEAST, "beast", 99, BEAST.pos); run(0.5); BEAST.back = 0.5; P.root.position.set(0, 0, 30); run(1); check(!BEAST.dead && !BEAST.awake && BEAST.mode === "sleep" && dH() < 0.1, "if you've left by then, it's asleep at its post again"); bk(2.5, -47.6);
  }

  const restart = () => { // a reload after the kill, before the diamond; then a restart
    const m = Q.list.findIndex(c => c.arg === "monster"); T.beastHome(); T.questLoad({ i: m + 1, cash: PL.cash, guns: {}, back: 80 }); check(BEAST.dead && BEAST.back === 80 && Q.i === m + 1 && !Q.won, "after a reload it stays dead for the rest of its three minutes");
    BEAST.pos.copy(LAIR.at(120, 0)); T.questReset(); check(Q.i === 0 && !BEAST.dead && !Q.won && dH() < 0.1, "a restart begins at clue 1 again, with the Guardian alive at its post");
  };
  if (process.env.FIGHT) { Q.i = Q.list.findIndex(c => c.arg === "monster"); PL.guns.rifle.own = true; await fight("the fight"); check(Q.list[Q.i].t !== "The Guardian", "killing it solves the clue"); restart(); for (const b of bad) console.log("     " + b); WANT.peace = peace; return; }      // (FIGHT=1: just the Guardian)
  for (let i = 0; i < n; i++) {
    const c = Q.list[i], name = `${i + 1} ${c.t}`, key = c.arg.split("|")[0];
    if (Q.i !== i) { bad.push(`${name}: the chain stopped at ${Q.i + 1}`); break; }
    try {
      if (c.kind === "ask") { if (T.questAnswer("wrong answer") || !T.questAnswer(" " + c.arg.split("/")[0].toLowerCase())) bad.push(name + ": the answer isn't taken"); }
      else if (c.kind === "get" || c.kind === "talk") {
        let at = T.questPlace(key); P.root.position.set(at.x, T.terrainHeight(at.x, at.z), at.z);
        if (c.kind === "get") { for (let k = 0; k < 4 && !Q.at; k++) tick(); at = Q.at; if (Math.abs(at.x) > 3400 || Math.abs(at.z) > 3400 || T.deepWaterAt(at.x, at.z, at.y) || (at.y > -20 && at.y < 10.01 && !T.questOut(at))) bad.push(`${name}: out of reach (${key} at ${at.x.toFixed(0)}, ${at.y.toFixed(1)}, ${at.z.toFixed(0)})`); }
        if (c.kind === "get" && Math.abs(T.groundUnder(at.x, at.y + 1.5, at.z) - at.y) > 0.6 && key !== "p:diamond") bad.push(`${name}: hangs in the air or is buried (${(T.groundUnder(at.x, at.y + 1.5, at.z) - at.y).toFixed(2)} m)`);
        P.root.position.copy(at); const it = T.nearestInteraction(); if (it?.act && /^(Take|Ask)/.test(it.label)) it.act(); else bad.push(`${name}: F does something else there (${it?.label})`);      // (what the F key itself would do)
      }
      else if (c.kind === "shoot") {
        const at = T.questPlace(key); P.root.position.set(at.x + 5, T.terrainHeight(at.x + 5, at.z), at.z); tick(); const b = []; T.questBodies(b);
        if (b[0]?.kind !== "mark") bad.push(name + ": no mark to shoot"); else { T.damageBody(b[0].o, "mark", 0.05, at); tick(); }
      }
      else if (c.kind === "do") {
        if (c.arg.startsWith("swim")) {
          const s = c.arg.slice(5), j = s.lastIndexOf(":"), q = T.questPlace(s.slice(0, j)), R = +s.slice(j + 1); let w = null;
          for (let r = 0; r < R && !w; r += 6) for (let a = 0; a < 24 && !w; a++) { const x = q.x + Math.cos(a / 3.82) * r, z = q.z + Math.sin(a / 3.82) * r, l = T.waterLevelAt(x, z); if (l != null && T.deepWaterAt(x, z, l)) w = [x, l - 1, z]; }
          if (!w) bad.push(name + ": no water to swim in"); else { P.root.position.set(...w); P.swim = true; tick(); P.swim = false; }
        }
        else if (c.arg === "owngun") { PL.guns.rifle.own = true; PL.guns.rifle.ammo = 120; tick(); }
        else if (c.arg === "monster") await fight(name);
        else { Q.did = c.arg; tick(); }
      }
      else {
        const R0 = +(/r=(\d+)/.exec(c.arg)?.[1] ?? 20), cs = Object.fromEntries(c.arg.split("|").slice(1).map(v => v.split("="))), at = T.questPlace(key), who = cs.by && cs.by !== "foot" ? rides.filter(r => tagOf(r).includes(cs.by)) : null;
        if (who && !who.length) bad.push(`${name}: nothing to ride matches "${cs.by}"`);
        if (cs.kmh && who?.length && Math.max(...who.map(topOf)) < cs.kmh * 1.04) bad.push(`${name}: needs ${cs.kmh} km/h but the fastest does ${Math.max(...who.map(topOf)).toFixed(0)}`);
        if (who?.length && R0 < 200 && who.every(([o]) => { const h = o.home0 ?? o.home ?? o.g.position; return Math.hypot(h.x - at.x, h.z - at.z) < R0; })) bad.push(`${name}: what you must drive there already stands there`);
        if (cs.h) { const [a, b] = cs.h.split("-").map(Number); T.setDayHour((a + ((b - a + 24) % 24) / 2) % 24); }
        if ("unarmed" in cs) T.WPN.cur = 0;
        const lx = cs.p ? 1700 : at.x, y = at.y < -20 ? at.y : T.terrainHeight(lx, at.z) + (cs.up ? +cs.up + 1 : 0), fast = cs.kmh ? cs.kmh / 3.6 + 1 : 0;
        for (let k = 0; k < 80 && Q.i === i; k++) {
          if (who?.length) { const [o, kk] = who[0]; P[kk] = o; o.g.position.set(lx, y, at.z); if (fast) { if (o.drive) o.drive.speed = fast; o.speed = fast; } }
          if (fast) PL.vel.set(fast, 0, 0); P.root.position.set(lx, y, at.z); tick();
        }
        if (!who && at.y > -20 && !cs.up) { const q = T.questFree(at), R = +(cs.r ?? 20), d = Math.hypot(q.x - at.x, q.z - at.z); if (d > R) console.log(`     look: ${name}: open ground is ${d.toFixed(0)} m away, the clue needs ${R} m (${key})`); }
        leave(); if (Q.i === i) bad.push(`${name}: being there doesn't solve it`);
      }
    } catch (e) { bad.push(`${name}: ${e.message}`); leave(); }
    if (Q.i === i) { bad.push(`${name}: not solved`); Q.i++; Q.at = Q.house = null; Q.did = null; Q.hold = 0; }      // (go on, to find everything that is wrong)
  }
  for (const b of bad) console.log("     " + b);
  check(!bad.length && Q.won && Q.i === n, `all ${n} clues can be solved one after the other, and the diamond is yours (${bad.length} problems)`);
  check(PL.cash > 1000000, `the clues and the diamond pay ($${PL.cash})`);
  restart(); WANT.peace = peace; leave(); PL.hp = PL.max;
}
