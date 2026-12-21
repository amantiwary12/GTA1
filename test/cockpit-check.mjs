// the view inside every kind of aircraft (used by run-test.mjs and cockpit-only.mjs):
// its cockpit hangs at the pilot's eye, the aircraft's own skin is out of the way (an open cockpit keeps its wings), and all of it goes back afterwards
export function cockpitCheck(T, frame, check) {
  const { P } = T, run = s => { for (let i = 0; i < s * 60; i++) frame(); }, bad = [], seen = new Map();
  const count = u => { let skin = 0, rig = 0, at = null; u.g.traverse(q => { if (!q.isMesh) return; if (q.layers.mask & 1) skin++; if (q.layers.mask === 128) { rig++; let a = q; while (a.parent !== u.g) a = a.parent; at = a; } }); return { skin, rig, at }; };
  for (const u of T.milUnits) {
    if (u.type === "ground" || seen.has(u.name)) continue;
    if (!u.rig) { seen.set(u.name, "none"); bad.push(u.name + " has no cockpit"); continue; }
    seen.set(u.name, u.rig);
    T.enterUnit(u); P.cockpit = false; run(0.1); const out = count(u);
    P.cockpit = true; run(0.2); const inn = count(u);
    if (!inn.rig) bad.push(u.name + ": no cockpit showed");
    else if (inn.at.position.distanceTo(u.eye) > 0.01) bad.push(u.name + ": the cockpit isn't at the pilot's eye");
    if (u.rig === "prop" ? inn.skin === 0 : inn.skin > 0) bad.push(`${u.name}: ${inn.skin} of its own parts in view from inside`);
    P.cockpit = false; run(0.1); const back = count(u);
    if (back.rig || back.skin !== out.skin) bad.push(`${u.name}: outside again, ${back.skin} of ${out.skin} parts are back, ${back.rig} cockpit parts left`);
    P.mil = null; P.root.visible = true; T.resetUnit(u); run(0.05);
  }
  const n = k => [...seen.values()].filter(v => v === k).length;
  check(!bad.length && seen.size >= 29, `the view inside ${seen.size} kinds of aircraft: ${n("fighter")} fighter cockpits, ${n("heli")} helicopter, ${n("deck")} flight decks, ${n("prop")} propeller, ${n("cam")} drone camera` + (bad.length ? " -- " + bad.join("; ") : ""));
}

// a landing at Fort Sentinel, flown with the keys a player uses: down a 6 degree approach, level off near the ground, then S to brake
export function landingCheck(T, frame, check) {
  const { P, keys } = T, B = T.BASE, u = T.milUnits.find(u => u.type === "jet"), p = u.g.position; T.enterUnit(u);
  p.set(B.x + 85, 45, B.z + 700); u.yaw = Math.PI; u.ground = false; u.speed = 60; u.thr = 0.1; u.pitch = -0.08; u.roll = 0;
  for (let k = 0; k < 60 * 40 && P.mil === u && !(u.ground && u.speed < 1); k++) {
    keys.clear(); const want = p.y > 6 ? -0.11 : -0.03;
    if (u.ground) keys.add("s"); else { if (u.pitch < want - 0.01) keys.add(" "); else if (u.pitch > want + 0.01) keys.add("shift"); if (u.speed < 46) keys.add("w"); else if (u.speed > 52) keys.add("s"); }
    frame();
  }
  keys.clear(); check(P.mil === u && u.ground && u.speed < 1, "a jet lands and stops on the runway (z " + (p.z - B.z).toFixed(0) + ", " + u.speed.toFixed(0) + " m/s)");
}
