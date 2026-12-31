// Headless test of factory3d.html: loads the page's script in Node (with stubs.mjs standing in for the browser),
// runs frames, and checks the village: can the player walk in through every home's door, and up the stairs?
//   cd test && node run-test.mjs
// (then the prison, the helicopter, the military base, the caves, the lab, the volcano and the towns, weapons,
// Maplewood's east district (flyover, car park, canal, flats) and the Velvet Vault club (its four ways in, the slide,
// the bull, a drink), the map (GPS routes), money and weapons (the armoury, a hold-up, the gun shop, the mouse, missiles
// against a tank, the ring highway), breakable barriers, the base putting its machines back, and last the wanted level: arrest, pursuit, the army, trespassing, a fall, the passenger seat)
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, "..", process.env.PAGE ?? "factory3d.html"), "utf8");
let code = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].pop()[1];
code = 'import "./stubs.mjs";\n' + code.replace("new THREE.WebGLRenderer(", "globalThis.__makeRenderer(");
// hand the test what it needs from inside the module
code += `\nglobalThis.__T = { VIEWCUT, cycleWeapon, zoneAt, camera, MAGS, RL, SCOPE, startReload, hitPerson, killNPC, walkers, npcBodies, crosshairPoint, nearestInteraction, placePlayer, boom, ARMS, FX, GUN_PICS, lookOf, changeLook, wheelToggle, WHEEL, SOLAR, sun, DES, SPANS, desW, desEdge, desertReset, heliFloor, NET, netOn, netMember, netSample, netDrive, updateNet, netHitBody, netHurt, netShots, netReset, netBodies, chatAdd, CHAT, TEAMUI, teamToggle, HUMANS, HUMAN_FIGS, NPC_MODELS, humanModel, RIDGE, tunnelTop, glassState, glassStrike, panesOf, isGlassMesh, GLASS, buildings, rayHit, terrainHeight0, PADS, CAVE, RIVER, RIVER_BOATS, enterBoat, riverQ, waterLevelAt, damageBody, repairVehicle, CORPSES, PHONE, AIRPORTS, AIRSEC, JSPEC, resetUnit, MIL_SITES, CAMP, ANNEX, HIDE, siteAt, aimOdds, losTo, inHideout, SEA, edgeD, WORLD, TROADS, deepWaterAt, scene, villagers, npcBodies, killNPC, canDriveBy, enterVehicle, exitVehicle, vehicles, heli, pboat, restoreVehicles, chaseCounts, updateChaseHUD, chaseEl, parked, towQueue, incidents, walkers, goToTown, TOWNS, milUnits, GUNS, WPN, selectWeapon, fireWeapon, moneyInteraction, startRob, ARMOURY, BASE_GRACE, toughness, HWY, addCash, townFolk, openShop, closeShop, SHOPUI, armedView, MAPX, routeTo, BARRIERS, restoreBase, milSoldiers, milTurrets, resetUnit, toggleBigMap, setWaypoint, THREE, P, keys, startPlay, villageHomes, villageDoors, homeAt, VC, camera, terrainHeight, groundUnder, shellsNear,
  heli, placeHeli, exitHeli, playAction, stepSurface, nearestInteraction, startEscape, ESC, boat, jail, JAIL, jailGates, LAKE, JR, JR_DENSE, JR_START, JR_END, jw,
  deepWaterAt, pboat, boatWater, cagePrisoners, CAGE, WORLD_LIMIT, MAP_HALF, yardPrisoners, YARD,
  BASE, MIL_ROAD, mw, milUnits, milFlights, milPatrols, milTargets, milShots, milSilos, milGate, milChute, enterUnit, launchSilo, postsNear, besideCar,
  TOWNS, TROADS, CAVE_RINGS, LAB, LABX, LAVA, VOLC, lavaAt, UG_BOX, undergroundAt, townFolk, labFolk, drivables, fireShot, clockFace,
  WANT, PL, ARMY, crime, clearWanted, hurtPlayer, rideKey, rideCandidate, enterRide, exitRide, policeUnits, fireGun, PICKUPS, onFootNow, inBaseAt, moveOK, bodyClear, wayClear, postsNear,
  CLUB, clubLocal, clubWorld, DECKS, deckY, canalAt, CANAL, LADDERS, startClimb, ladderNear, initDrive, fitToGround, enterVehicle, exitVehicle, groundPose, placePlayer, villageShells, milBeams, PARL, PARL_ROAD, drivables, mapPlaces, enterRide, exitRide, seatKey, seatCount, seatTaken, rideKey,
  RIGS, DUMPERS, toggleHitch, toggleDumpBed, PILES, TRL, RIG, TRAIL_MAX, penetration, kingpinOf, CAR_STYLES,
  HUNT, Q, BEAST, BUNK, LAIR, SPECS, questPlace, questMet, questRide, questAnswer, questInteraction, questBodies, questReset, questOut, questFree, questLoad, beastHome, GEMS, gemWorth, updateQuest, setDayHour: h => (dayHour = h),
  GAME, GOTO, XWAY, pauseGame, resumeGame, restartGame, showMenu, menuKey, START, SPAWN, clock, getHour: () => dayHour, setHour: h => (dayHour = h) };\n`;
writeFileSync(join(here, "page.generated.mjs"), code);
if (process.env.GEN_ONLY) process.exit(0);                 // (just write page.generated.mjs)

const errors = [];
const origError = console.error;
console.error = (...a) => { errors.push(a.map(String).join(" ")); };
console.warn = () => {};
try {
  await import(pathToFileURL(join(here, "page.generated.mjs")).href);
} catch (e) {
  console.error = origError;
  console.log("LOAD FAILED:", e.stack || e);
  process.exit(1);
}
const T = globalThis.__T, frame = () => { globalThis.__advance(1000 / 60); globalThis.__loop(); };
console.log(`loaded: ${T.villageHomes.length} village homes, ${T.villageDoors.length} doors`);
for (let i = 0; i < 5; i++) frame();
T.WANT.peace = true;          // no crime, enemy fire or damage to you until the wanted-level checks at the end
T.startPlay();
for (let i = 0; i < 5; i++) frame();

for (const k of ["pistol", "rpg"]) Object.assign(T.PL.guns[k], { own: true, ammo: k === "rpg" ? 10 : 90 });      // (a new game starts without a gun; these checks bring their own)
const { P, keys } = T, V3 = (x, y, z) => new T.THREE.Vector3(x, y, z);
P.alwaysRun = true;                       // (W runs: the walks below were timed at running pace; the gait checks are further down)
// walk from `from` toward `to` (world xz) for `secs`; returns where the player ended up
function walk(from, to, secs, each) {           // (each: called after every frame)
  P.root.position.set(from.x, T.groundUnder(from.x, T.terrainHeight(from.x, from.z) + 3, from.z), from.z);
  P.vel.set(0, 0, 0); P.vy = 0; P.grounded = true;
  const dx = to.x - from.x, dz = to.z - from.z;
  P.camYaw = Math.atan2(-dx, -dz); P.dragAt = 1e9;         // camera behind: "W" walks toward the target
  keys.clear(); keys.add("w");
  for (let i = 0; i < secs * 60; i++) {
    const p = P.root.position, rx = to.x - p.x, rz = to.z - p.z;
    if (Math.hypot(rx, rz) < 0.3) break;
    P.camYaw = Math.atan2(-rx, -rz); P.dragAt = 1e9;
    frame(); each?.();
  }
  keys.clear();
  for (let i = 0; i < 10; i++) frame();
  return P.root.position.clone();
}
let fails = 0;
for (const h of T.villageHomes) {
  if (h.world) continue;                                  // (the wider world's houses: no cap group, insides streamed)
  const door = T.villageDoors.find(d => d.home === h);
  const F = h.F ?? 0;
  // the doorway: the door's hinge is at one side; aim at the middle of the opening from outside to inside
  const outside = h.g.localToWorld(V3(door ? h.g.worldToLocal(door.world.clone()).x + 0.5 : 0, F, (h.round ?? h.hz) + 4));
  const inside = h.g.localToWorld(V3(door ? h.g.worldToLocal(door.world.clone()).x + 0.5 : 0, F, (h.round ? 0 : h.hz - 1.2)));
  const end = walk(outside, inside, 8);
  const at = T.homeAt(end);
  // inside, the roof stays on (visible), and the camera stays in the house, under the ceiling
  const capMesh = h.cap.children.find(m => m.isMesh && m.visible && m.name !== "shade"), roofShown = h.cap.visible && !!capMesh && capMesh.layers.isEnabled(0);      // (parts joined into one mesh by LEAN.fuse stay, unseen, for the collisions)
  // turn the camera all the way round you: whenever it's inside the house it must stay below the ceiling
  // (looking back out through the doorway, it may sit outside: that's fine)
  const ceil = h.F + h.H1, inFoot = c => h.round ? Math.hypot(c.x, c.z) < h.round : Math.abs(c.x) < h.hx + 0.2 && Math.abs(c.z) < h.hz + 0.2;
  let camIn = true, cam = null;
  for (let k = 0; k < 16 && at?.h === h; k++) {
    P.camYaw = k / 16 * Math.PI * 2; P.camPitch = 0.6; P.dragAt = 1e9;
    for (let i = 0; i < 6; i++) frame();
    const c = h.g.worldToLocal(T.camera.position.clone());
    if (inFoot(c) && c.y > ceil - 0.05) { camIn = false; cam = c; }
    cam ??= c;
  }
  const ok = at?.h === h && roofShown && camIn;
  if (!ok) fails++;
  const loc = h.g.worldToLocal(end.clone());
  console.log(`${ok ? "PASS" : "FAIL"} walk into ${h.name} at (${h.g.position.x.toFixed(1)}, ${h.g.position.z.toFixed(1)}): ended at local (${loc.x.toFixed(2)}, ${loc.y.toFixed(2)}, ${loc.z.toFixed(2)}), camera local (${cam.x.toFixed(2)}, ${cam.y.toFixed(2)}, ${cam.z.toFixed(2)})${ok ? "" : at?.h !== h ? "  <- blocked" : !roofShown ? "  <- roof hidden" : "  <- camera outside / above the ceiling"}`);
  // stairs: from the foot of the flight to the top floor
  if (ok && h.upper && h.stairsFrom) {
    const a = h.g.localToWorld(V3(...h.stairsFrom)), b = h.g.localToWorld(V3(...h.stairsTo));
    const e2 = walk(a, b, 10), at2 = T.homeAt(e2), up = at2?.h === h && at2.floor === 1;
    if (!up) fails++;
    const l2 = h.g.worldToLocal(e2.clone());
    console.log(`${up ? "PASS" : "FAIL"}   stairs up in ${h.name}: ended at local (${l2.x.toFixed(2)}, ${l2.y.toFixed(2)}, ${l2.z.toFixed(2)}) floor ${at2?.floor}`);
  }
}

const T0 = Date.now();
/* ---- the bigger map, the prison road, the lake and the prison ---- */
const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"} ${what}`); return ok; };
// on foot: W walks, Shift runs, V (alwaysRun) swaps them; every stride is a footstep, sounding of what's underfoot
{
  const gait = (ks, secs = 2) => {
    P.root.position.set(-7.5, T.groundUnder(-7.5, 3, 33), 33); P.vel.set(0, 0, 0); P.vy = 0; P.grounded = true;
    P.camYaw = Math.PI; P.dragAt = 1e9; keys.clear(); for (const k of ks) keys.add(k);
    for (let i = 0; i < 30; i++) frame();
    const s0 = P.steps ?? 0; let v = 0;
    for (let i = 0; i < secs * 60; i++) { frame(); v += Math.hypot(P.vel.x, P.vel.z) / (secs * 60); }
    keys.clear(); for (let i = 0; i < 20; i++) frame();
    return { v, steps: (P.steps ?? 0) - s0 };
  };
  P.alwaysRun = false; const w = gait(["w"]), r = gait(["w", "shift"]);
  P.alwaysRun = true; const ar = gait(["w"]), aw = gait(["w", "shift"]);
  console.log(`  gait: walk ${w.v.toFixed(2)} m/s (${w.steps} steps in 2 s), run ${r.v.toFixed(2)} m/s (${r.steps} steps); always-run W ${ar.v.toFixed(2)}, Shift ${aw.v.toFixed(2)}`);
  check(w.v > 1.4 && w.v < 2.1 && r.v > 4.8 && ar.v > 4.8 && aw.v < 2.1, "W walks, Shift runs, V swaps them");
  check(w.steps >= 2 && r.steps > w.steps, "footsteps while walking, faster ones running");
  const surf = [[-7.5, 0, 33, "stone"], [T.LAKE.x + T.LAKE.r - 3, T.LAKE.water - 0.3, T.LAKE.z, "water"]].map(([x, y, z, want]) => [T.stepSurface(V3(x, y, z)), want]);
  console.log(`  footstep sounds: ${surf.map(([g, w]) => `${g} (want ${w})`).join(", ")}`);
  check(surf.every(([g, w]) => g === w), "the footstep sound follows the ground");
  P.alwaysRun = true;                     // (the walks below were timed at running pace)
}
check(T.MAP_HALF >= 1200 && T.WORLD_LIMIT > 1100, `map is ±${T.MAP_HALF} m (you can go to ±${T.WORLD_LIMIT} m)`);
{
  // the road surface follows its profile (no steps), its grade stays drivable, and the causeway stays dry
  let worstStep = 0, worstGrade = 0, wetCauseway = 0;
  const D = T.JR_DENSE;
  for (let i = T.JR_START; i < T.JR_END; i++) {
    const a = D[i], b = D[i + 1], ha = T.terrainHeight(a.x, a.z), hb = T.terrainHeight(b.x, b.z);
    worstStep = Math.max(worstStep, Math.abs(hb - ha));
    worstGrade = Math.max(worstGrade, Math.abs(hb - ha) / Math.hypot(b.x - a.x, b.z - a.z));
    if (a.lr < T.LAKE.r && ha < T.LAKE.water + 1) wetCauseway++;
  }
  check(worstGrade < 0.16, `prison road grade at most ${(worstGrade * 100).toFixed(1)}% (${(D.length * 2 / 1000).toFixed(2)} km long)`);
  check(wetCauseway === 0, `causeway stays above the water all the way to the island`);
  const deep = T.terrainHeight(T.LAKE.x + 120 * Math.cos(2), T.LAKE.z + 120 * Math.sin(2));
  check(deep < T.LAKE.water - 5 && T.terrainHeight(T.JAIL.x, T.JAIL.z) > T.LAKE.water + 2, `the island stands out of a deep lake (lake bed ${deep.toFixed(1)} m, water ${T.LAKE.water} m)`);
}
const local = p => T.jail.worldToLocal(p.clone());
{
  // walk up the causeway, through both gates (they open for you), into the compound
  const from = T.jw(0, 80), to = T.jw(0, 30);
  const gmax = T.jailGates.map(() => 0);           // (how far each gate opened on the way through: the outer one shuts behind you)
  const end = walk(from, to, 25, () => T.jailGates.forEach((g, i) => (gmax[i] = Math.max(gmax[i], g.t)))), l = local(end);
  check(l.z < 40 && gmax.every(t => t > 0.5), `walk through the sally port into the prison: ended at local z ${l.z.toFixed(1)}, gates opened ${gmax.map(t => t.toFixed(2)).join(", ")}`);
  // the cages are solid: you can't walk into one
  const e2 = local(walk(T.jw(-6, -8), T.jw(-6, -27), 8));
  check(e2.z > T.CAGE.z + 6, `cage bars stop you (ended at local z ${e2.z.toFixed(2)}, the bars are at ${T.CAGE.z + 6})`);
  // the walls are solid from the inside
  const e3 = local(walk(T.jw(0, 20), T.jw(-62, -20), 14));
  check(Math.hypot(e3.x, e3.z) < T.JAIL.RW - 1, `perimeter fence and wall stop you (ended ${Math.hypot(e3.x, e3.z).toFixed(1)} m from the centre)`);
  // from the island's rocks you can't wade into the lake
  // walk off the island's rocks into the lake: you swim, at the surface, and can swim back out
  const s0 = T.jw(64, -4), e4 = walk(s0, T.jw(110, -4), 14);
  check(P.swim && Math.abs(e4.y - T.LAKE.water) < 1.4 && Math.hypot(e4.x - s0.x, e4.z - s0.z) > 20, `you swim in the lake (at ${(e4.y - T.LAKE.water).toFixed(2)} m from the surface, ${Math.hypot(e4.x - s0.x, e4.z - s0.z).toFixed(0)} m out)`);
  const e5 = walk(e4, s0, 30);
  check(!P.swim && e5.y > T.LAKE.water, `and swim back out onto the rocks (height ${(e5.y - T.LAKE.water).toFixed(2)} m above the water)`);
  // the speedboat at the jetty: walk down the jetty, F, drive off, steer, it stops at the shore, F to get out
  const B = T.pboat, bp = B.g.position;
  walk(T.jw(-1, -64), T.jw(-1, -82), 10);
  const bi = T.nearestInteraction();
  check(bi?.boat === B, `"Drive the speedboat" is offered on the jetty (${bi?.label})`);
  T.playAction();
  check(P.boat === B, `F puts you at the wheel`);
  const b0 = bp.clone(); keys.clear(); keys.add("w"); keys.add("shift");
  for (let i = 0; i < 60 * 6; i++) frame();
  check(bp.distanceTo(b0) > 60 && T.boatWater(bp.x, bp.z), `W drives it out across the lake (${bp.distanceTo(b0).toFixed(0)} m in 6 s, ${(Math.abs(B.speed) * 3.6).toFixed(0)} km/h)`);
  const yb = B.yaw; keys.add("a");
  for (let i = 0; i < 60 * 3; i++) frame();
  check(Math.abs(B.yaw - yb) > 1, `A steers it (${((B.yaw - yb) * 57.3).toFixed(0)}°)`);
  keys.delete("a");
  for (let i = 0; i < 60 * 25; i++) frame();
  check(T.boatWater(bp.x, bp.z), `it never runs up onto land (${T.terrainHeight(bp.x, bp.z).toFixed(1)} m bed under it)`);
  keys.clear(); for (let i = 0; i < 60 * 4; i++) frame();
  T.playAction();
  check(!P.boat && P.root.visible, `F gets you out (${P.swim ? "into the water" : "onto land"})`);
}
{
  // the helicopter: walk up, F, spin up, lift off, fly, turn, come down and land, get out
  const H = T.heli, hp = H.g.position;
  P.root.position.set(hp.x + Math.cos(H.yaw) * 4.5, hp.y, hp.z - Math.sin(H.yaw) * 4.5); P.vel.set(0, 0, 0);
  for (let i = 0; i < 5; i++) frame();
  const it = T.nearestInteraction();
  check(it?.heli === H, `"Fly the helicopter" is offered beside it (${it?.label})`);
  T.playAction();
  check(P.heli === H && !P.root.visible, `F puts you in the pilot's seat`);
  const y0 = hp.y;
  keys.clear(); keys.add(" ");
  for (let i = 0; i < 60 * 9; i++) frame();
  check(hp.y - y0 > 25, `rotor spins up, Space lifts off and climbs (${(hp.y - y0).toFixed(1)} m up, rotor ${(H.rpm * 100).toFixed(0)}%)`);
  keys.clear(); keys.add("w");
  const x0 = hp.x, z0 = hp.z;
  for (let i = 0; i < 60 * 8; i++) frame();
  const flown = Math.hypot(hp.x - x0, hp.z - z0), sp = Math.hypot(H.vel.x, H.vel.z) * 3.6;
  check(flown > 110 && sp > 110 && H.pitch > 0.08, `W flies it forward (${flown.toFixed(0)} m in 8 s, ${sp.toFixed(0)} km/h, nose down ${(H.pitch * 57.3).toFixed(1)}°)`);
  const yaw0 = H.yaw; keys.clear(); keys.add("a");
  for (let i = 0; i < 60 * 2; i++) frame();
  check(H.yaw - yaw0 > 1, `A turns it (${((H.yaw - yaw0) * 57.3).toFixed(0)}° in 2 s, banked ${(H.roll * 57.3).toFixed(1)}°)`);
  keys.clear(); for (let i = 0; i < 60 * 14; i++) frame();
  check(Math.hypot(H.vel.x, H.vel.z) < 8 && Math.abs(H.roll) < 0.1, `hands off, the autopilot levels it and slows it down (${(Math.hypot(H.vel.x, H.vel.z) * 3.6).toFixed(0)} km/h)`);
  { const c = T.jw(0, 100); T.placeHeli(c.x, c.z, H.yaw, 120); keys.add("z"); for (let i = 0; i < 150; i++) frame(); const l = H.vel.x * Math.cos(H.yaw) - H.vel.z * Math.sin(H.yaw); check(l > 3 && H.roll < -0.05, `Z slides it to the left (${l.toFixed(1)} m/s, tilted ${(H.roll * 57.3).toFixed(0)}°)`); keys.clear();
    T.placeHeli(c.x, c.z, H.yaw, 120); keys.add("shift"); let v = false, y = 0; for (let i = 0; i < 60 * 6; i++) { frame(); v ||= H.vrs; y = Math.min(y, H.vy); } check(v && y < -10, `straight down fast, it sinks into its own downwash (${y.toFixed(1)} m/s)`); keys.clear(); }
  // over to the island's shore road and land on the causeway
  const c = T.jw(0, 100); T.placeHeli(c.x, c.z, H.yaw, 30);
  keys.clear(); keys.add("shift");
  for (let i = 0; i < 60 * 10 && !H.landed; i++) frame();
  keys.clear();
  for (let i = 0; i < 30; i++) frame();
  check(H.landed && Math.abs(hp.y - T.terrainHeight(hp.x, hp.z)) < 0.5, `Shift brings it down and it lands (on the causeway, ${(hp.y - T.terrainHeight(hp.x, hp.z)).toFixed(2)} m off the road)`);
  T.playAction();
  check(!P.heli && P.root.visible, `F gets you out once landed`);
  // it can't fly through the prison wall
  T.playAction(); keys.clear(); keys.add(" ");
  for (let i = 0; i < 60 * 3; i++) frame();
  const w0 = T.jw(0, 72); T.placeHeli(w0.x, w0.z, T.JAIL.rot + Math.PI, 3);
  keys.clear(); keys.add("w");
  for (let i = 0; i < 60 * 5; i++) frame();
  keys.clear();
  const lz = local(hp).z;
  check(lz > T.JAIL.AW + 1, `it can't fly through the wall (stopped at local z ${lz.toFixed(1)}, wall at ${T.JAIL.AW.toFixed(1)})`);
  T.placeHeli(c.x, c.z, H.yaw, 0);
  for (let i = 0; i < 10; i++) frame();
  T.playAction();
  check(!P.heli, `and out again`);
}
{
  // a prison break: over the fences and the wall, into the lake, the patrol boat catches him and he's brought back
  const at = T.jw(0, 90); P.root.position.set(at.x, T.terrainHeight(at.x, at.z), at.z);
  for (let i = 0; i < 5; i++) frame();
  for (let i = 0; i < 60 * 220 && T.ESC.state !== "none"; i++) frame();   // (let a break the game started by itself finish first)
  check(T.startEscape(true), `a prison break starts`);
  const q = T.ESC.q, seen = new Set();
  let steps = 0;
  for (; steps < 60 * 220 && T.ESC.state !== "none"; steps++) { frame(); seen.add(T.ESC.state + (T.ESC.alarm ? "+alarm" : "")); }
  const states = [...seen].join(" → ");
  check(seen.has("run+alarm") && seen.has("swim+alarm") && seen.has("caught+alarm") && T.ESC.state === "none", `escape: ${states} (${(steps / 60).toFixed(0)} s)`);
  for (let i = 0; i < 5; i++) frame();
  const lq = local(q.p.g.position);
  check(!q.esc && Math.abs(lq.x - T.YARD.x) < T.YARD.hw && Math.abs(lq.z - T.YARD.z) < T.YARD.hd, `the escapee is back in the yard (local ${lq.x.toFixed(1)}, ${lq.z.toFixed(1)})`);
}

// the solar array: the followers face the sun, the flower opens by day and folds at night, the panels stop you, roofs carry them
{
  const S = T.SOLAR, hour0 = T.getHour(), run = (h, secs) => { for (let i = 0; i < secs * 60; i++) { T.setHour(h); frame(); } }, off = () => { const d = T.sun.position.clone().sub(T.sun.target.position).normalize(); return Math.max(...S.heads.map(h => new T.THREE.Vector3(0, 1, 0).transformDirection(h.tilt.matrixWorld).angleTo(d))); };
  T.placePlayer(-6, 58, 0); run(9, 14); const am = off(), kw = S.kw, open = S.open; run(15, 14); const pm = off(); run(0, 14); const shut = S.open, night = S.kw;
  check(am < 0.25 && pm < 0.25, "the solar followers face the sun, morning and afternoon" + ": " + `off by ${am.toFixed(2)} and ${pm.toFixed(2)} rad`);
  check(open === 1 && shut === 0, "the solar flower opens by day and folds at night" + ": " + `${open} then ${shut}`);
  check(kw > 8 && night < 0.05, "the panels give power by day, none at night" + ": " + `${kw.toFixed(1)} kW, ${night.toFixed(1)} kW`);
  T.setHour(12); const p = walk(V3(-18, 0, 54), V3(-18, 0, 44), 4); check(p.z > 49.5 && p.z < 53, "you can't walk through a rack of panels" + ": " + `stopped at z ${p.z.toFixed(1)}`);
  const roofs = []; T.P.root.parent.traverse(o => { if (o.isMesh && o.name === "worldHouses" && o.material.userData.pv) roofs.push(o); }); const n = roofs.reduce((a, m) => a + m.geometry.attributes.position.count / 6, 0);
  check(n > 1000, "houses carry panels on their roofs" + ": " + `${n} panels`); T.setHour(hour0);
}

// Fort Sentinel, the military base: every machine, driving, flying, weapons
{
  const B = T.BASE, hold = (ks, secs) => { keys.clear(); for (const k of ks) keys.add(k); for (let i = 0; i < secs * 60; i++) frame(); keys.clear(); };
  if (P.heli) T.exitHeli(true);
  let flat = true; for (let u = -150; u <= 150; u += 10) for (let v = -440; v <= 440; v += 10) if (Math.abs(T.terrainHeight(B.x + u, B.z + v)) > 0.05) flat = false;
  check(flat, "the base is a flat plateau");
  const pts = T.MIL_ROAD.pts; let grade = 0, gap = 0;
  for (let i = 3; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; grade = Math.max(grade, Math.abs(b.y - a.y) / Math.hypot(b.x - a.x, b.z - a.z)); gap = Math.max(gap, Math.abs(T.terrainHeight(b.x, b.z) - b.y)); }
  check(grade < 0.09 && gap < 1.2, "military road: grade " + (grade * 100).toFixed(1) + "%, terrain within " + gap.toFixed(2) + " m of it");
  const place = u => { P.root.position.set(u.g.position.x + Math.cos(u.yaw) * (Math.min(u.wid, 4) / 2 + 1), u.g.position.y + 0.05, u.g.position.z - Math.sin(u.yaw) * (Math.min(u.wid, 4) / 2 + 1)); };
  const reach = [];
  for (const u of T.milUnits) { place(u); P.vel.set(0, 0, 0); const it = T.nearestInteraction(); if (!it?.mil) reach.push(u.name); }
  check(!reach.length, T.milUnits.length + " war machines, each can be boarded" + (reach.length ? " (not: " + reach.join(", ") + ")" : ""));
  const stuck = [], names = new Set();
  for (const u of T.milUnits) {
    if (names.has(u.name)) continue; names.add(u.name);
    T.enterUnit(u); const from = u.g.position.clone();
    if (u.type === "ground") { hold(["w"], 2.5); if (u.g.position.distanceTo(from) < 4) stuck.push(u.name + " moved " + u.g.position.distanceTo(from).toFixed(1)); }
    else if (u.type === "heli") { hold([" "], 7); if (u.g.position.y < 8) stuck.push(u.name + " alt " + u.g.position.y.toFixed(1)); hold(["w"], 2); }
    if (u.weapon) { let own = 0; const push = T.milShots.push; T.milShots.push = function (...a) { own += a.filter(q => q.owner === u).length; return push.apply(this, a); };   // (its own shots, counted as they leave: they may hit something at once)
      u.cool = 0; hold(["x"], 0.15); delete T.milShots.push; if (!["scan", "salvo", "ballistic"].includes(u.weapon) && !own) stuck.push(u.name + " didn't fire"); hold([], 1.5); }
    if (u.type !== "jet") { if (u.type === "heli") hold(["shift"], 14); hold([" "].filter(() => u.type === "ground"), 2); T.playAction(); if (P.mil) { stuck.push(u.name + " can't get out (alt " + u.g.position.y.toFixed(1) + ")"); P.mil = null; } }
    else T.playAction();
    for (let i = 0; i < 30; i++) frame();
  }
  check(!stuck.length, names.size + " kinds: drive / lift off / fire / get out" + (stuck.length ? " -- " + stuck.join("; ") : ""));
  { // officers on foot walk to beside whatever you ride (besideCar); a machine has no `fwd`, and that used to throw every frame (frozen screen)
    const bad = [];
    for (const u of T.milUnits.filter(u => u.type === "ground")) {
      let s; try { s = T.besideCar(u); } catch (e) { bad.push(u.name + " threw"); continue; }
      const p = u.g.position, f = { x: Math.sin(u.yaw), z: Math.cos(u.yaw) }, side = Math.abs((s.x - p.x) * f.z - (s.z - p.z) * f.x);
      if (!Number.isFinite(s.x + s.z) || side < u.wid / 2 + 0.3) bad.push(u.name + " side " + side.toFixed(1));
    }
    check(!bad.length, "officers find a spot beside a war machine" + (bad.length ? " -- " + bad.join("; ") : ""));
  }
  // every jet takes off from the runway
  const bad = [];
  for (const u of T.milUnits.filter(u => u.type === "jet" && !u.civil)) {
    const p = u.g.position; p.set(B.x + 85, 0, B.z + 400); u.yaw = Math.PI; u.speed = 0; u.thr = 0; u.ground = true; T.enterUnit(u);
    keys.clear(); keys.add("w"); let i = 0;
    for (; i < 60 * 30 && u.ground && P.mil === u; i++) { if (u.speed > 46) keys.add(" "); frame(); }
    const roll = B.z + 400 - p.z;
    keys.add(" "); for (let k = 0; k < 90; k++) frame(); keys.delete(" "); for (let k = 0; k < 240; k++) frame(); keys.clear();
    if (P.mil !== u || u.ground || p.y < 15) bad.push(u.name + " alt " + p.y.toFixed(0) + " roll " + roll.toFixed(0)); else console.log("     " + u.name + ": ground roll " + roll.toFixed(0) + " m, now at " + p.y.toFixed(0) + " m");
    if (P.mil === u) T.playAction();                  // eject
    for (let k = 0; k < 60 * 60 && P.mil === T.milChute; k++) { keys.add("shift"); frame(); }
    keys.clear(); if (P.mil) { bad.push(u.name + " parachute never landed"); P.mil = null; }
  }
  check(!bad.length, "jets take off; eject and parachute down" + (bad.length ? " -- " + bad.join("; ") : ""));
  // a landing: down the glide path onto the runway
  (await import("./cockpit-check.mjs")).landingCheck(T, frame, check); if (P.mil) T.playAction();
  // the AI aircraft fly their circuits: they leave the ground, never go under it, never into a hill
  { const low = T.milFlights.map(() => 0), high = T.milFlights.map(() => 0), under = []; P.root.position.set(B.x - 57, 0, B.z - 75);
    for (let k = 0; k < 60 * 300; k++) { frame(); if (k % 15) continue; T.milFlights.forEach((f, i) => { const p = f.u.g.position, a = p.y - T.terrainHeight(p.x, p.z); high[i] = Math.max(high[i], a); if (a < 1.5) low[i]++; if (a < -0.3) under[i] = a; if (a > 1.5 && a < 8 && Math.hypot(p.x - B.x - 85, 0) > 40) under[i] = "low off the runway at " + (p.x - B.x).toFixed(0) + "," + (p.z - B.z).toFixed(0); }); }
    const circ = T.milFlights.filter(f => !f.orbit).length;
    check(!under.some(Boolean) && high.every(h => h > 20), "AI aircraft fly clear of the ground (" + T.milFlights.length + " of them)" + under.filter(Boolean).join("; "));
    check(low.slice(0, circ).every(n => n > 0), "the circuit planes also taxi and run on the runway"); }
  // silo launch and the ballistic launcher
  { T.launchSilo(); for (let k = 0; k < 60 * 7; k++) frame(); check(T.milShots.some(s => s.boom === 22), "a silo missile launches"); for (let k = 0; k < 60 * 35; k++) frame(); check(!T.milShots.some(s => s.boom === 22), "and comes down");
    const u = T.milUnits.find(u => u.weapon === "ballistic"); u.cool = 0; T.enterUnit(u); hold(["x"], 5); check(T.milShots.some(s => s.boom === 16), "the ballistic launcher raises and fires"); T.playAction(); if (P.mil) P.mil = null; }
  // the fence stops you; the gate lets you through
  { const end = walk(V3(B.x - 175, 0, B.z - 40), V3(B.x - 120, 0, B.z - 40), 14); check(end.x < B.x - 149, "the perimeter fence stops you (u " + (end.x - B.x).toFixed(1) + ")");
    const e2 = walk(V3(B.x - 172, 0, B.z + 80), V3(B.x - 120, 0, B.z + 80), 16); check(e2.x > B.x - 132 && T.milGate.t > 0.5, "you walk in through the gate (u " + (e2.x - B.x).toFixed(1) + ")"); }
  // drive in from the valley road
  { const u = T.milUnits.find(u => u.name.startsWith("Armoured")); T.enterUnit(u); u.g.position.set(pts[4].x, 0, pts[4].z); let i = 5;
    for (let k = 0; k < 60 * 120 && i < pts.length; k++) { const p = u.g.position, q = pts[i]; if (Math.hypot(q.x - p.x, q.z - p.z) < 7) { i++; continue; }
      const d = Math.atan2(q.x - p.x, q.z - p.z) - u.yaw, e = Math.atan2(Math.sin(d), Math.cos(d)); if (k === 0) u.yaw += e; keys.clear(); if (u.speed < 16) keys.add("w"); if (e > 0.03) keys.add("a"); if (e < -0.03) keys.add("d"); frame(); }
    keys.clear(); check(i >= pts.length, "drive the whole military road to the gate (point " + i + "/" + pts.length + ")"); hold([" "], 3); T.playAction(); if (P.mil) P.mil = null; }
}

// the new places: walk the Crystal Caves down into the secret lab, fall into Mount Ember's lava, visit the towns
{
  const wait = ms => new Promise(r => setTimeout(r, ms));          // fadeThrough runs its move after a real 260 ms
  const walkOn = (to, secs) => {                                    // like walk(), but from where you stand (underground)
    keys.clear(); keys.add("w");
    for (let i = 0; i < secs * 60; i++) { const p = P.root.position, rx = to.x - p.x, rz = to.z - p.z; if (Math.hypot(rx, rz) < 0.6) break; P.camYaw = Math.atan2(-rx, -rz); P.dragAt = 1e9; frame(); }
    keys.clear(); for (let i = 0; i < 5; i++) frame(); return P.root.position.clone();
  };
  const R = T.CAVE_RINGS, R0 = R[0];
  walk(V3(R0.x - R0.tx * 5, 0, R0.z - R0.tz * 5), V3(R[3].x, 0, R[3].z), 6);
  let stuck = null;
  for (let i = 6; i < R.length && !stuck; i += 5) { const e = walkOn(R[i], 8); if (Math.hypot(e.x - R[i].x, e.z - R[i].z) > 1.5) stuck = `ring ${i} (${e.x.toFixed(1)}, ${e.y.toFixed(1)}, ${e.z.toFixed(1)})`; }
  check(!stuck && P.under, "walk the Crystal Caves from the mouth to the end" + (stuck ? ": stuck at " + stuck : ""));
  const e = walkOn(V3(T.LAB.x - 15, 0, T.LAB.z), 10), c = T.camera.position;
  check(e.x > T.LAB.x - T.LAB.hu + 1 && T.LABX.vault.t > 0.9, `through the vault door into the secret lab (u ${(e.x - T.LAB.x).toFixed(1)}, door ${T.LABX.vault.t.toFixed(2)})`);
  check(c.y > T.LAB.y && c.y < T.LAB.y + 6, `the camera stays inside the lab (y ${(c.y - T.LAB.y).toFixed(1)} above the floor)`);
  const L = T.LAVA, f = L.flow[30];
  check(T.lavaAt(L.cx, L.cz, L.level - 5) && T.lavaAt(f.x, f.z, f.y - 0.5) && !T.lavaAt(L.foot.x, L.foot.z, T.terrainHeight(L.foot.x, L.foot.z)), "lava in the crater and the river, none at the foot");
  P.root.position.set(f.x, T.terrainHeight(f.x, f.z), f.z); P.vel.set(0, 0, 0);
  for (let i = 0; i < 30; i++) frame(); await wait(320); for (let i = 0; i < 30; i++) frame();
  check(Math.hypot(P.root.position.x - L.foot.x, P.root.position.z - L.foot.z) < 3, "falling into the lava puts you back at the foot of the volcano");
  for (let i = 0; i < T.TOWNS.length; i++) {
    const Tn = T.TOWNS[i]; T.GOTO["town" + i](); await wait(320); for (let k = 0; k < 10; k++) frame();
    const p = P.root.position; check(Math.abs(p.x - Tn.x) < Tn.hw && Math.abs(p.y - Tn.y) < 0.5, `the ${Tn.name} button takes you to the town`);
    const e2 = walkOn(V3(Tn.x, 0, Tn.z + 7.8), 60); check(Math.hypot(e2.x - Tn.x, e2.z - Tn.z - 7.8) < 1, `walk along ${Tn.name}'s main street sidewalk to the middle of town`);
  }
}

// weapons hurt what they hit; anything you ride into the lava goes back to where it started; the town clock is real
{
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const car = T.drivables.find(v => v.home0 && !v.police && v.name !== "Tow truck" && v.kind !== "forklift"), c = car.g.position;
  let shells = 0; for (; shells < 4 && (car.damage ?? 0) < 0.9; shells++) { T.fireShot(V3(c.x - 30, c.y + 1.2, c.z), V3(1, 0, 0), { speed: 170, boom: 3.5 }); for (let i = 0; i < 40; i++) frame(); }
  check((car.damage ?? 0) >= 0.9, `${shells} tank shells wreck a parked car (damage ${(car.damage ?? 0).toFixed(2)})`); T.repairVehicle(car);
  const H = T.heli, home = H.home.clone(); T.placeHeli(home.x + 60, home.z, 0, 40); for (let i = 0; i < 3; i++) frame();
  let rockets = 0; for (; rockets < 4 && H.g.position.distanceTo(home) >= 1; rockets++) { const hp = H.g.position.clone(); T.fireShot(V3(hp.x - 40, hp.y + 1.6, hp.z), V3(1, 0, 0), { speed: 120, boom: 5, missile: 3 }); for (let i = 0; i < 40; i++) frame(); }
  check(H.g.position.distanceTo(home) < 1, `${rockets} missiles bring the helicopter down (a new one waits on the pad)`);
  const u = T.milUnits.find(u => u.type === "ground" && u.home && u !== P.mil), up = u.g.position.clone();
  let hits = 0; for (; hits < 10 && !(u.downT > 0); hits++) { T.fireShot(V3(up.x - 25, up.y + 1.6, up.z), V3(1, 0, 0), { speed: 170, boom: 3.5 }); for (let i = 0; i < 20; i++) frame(); }
  check(u.downT > 0 && !u.g.visible, `${hits} shells destroy the ${u.name}`);
  P.root.position.set(up.x + 45, 0, up.z + 10); for (let i = 0; i < 60 * 21; i++) frame();          // (it only comes back while you're near)
  check(!(u.downT > 0) && u.g.visible !== false, `and it's back at its place later`);
  P.root.position.set(H.g.position.x + 3, H.g.position.y, H.g.position.z); P.vel.set(0, 0, 0); for (let i = 0; i < 3; i++) frame();
  T.playAction(); for (let i = 0; i < 30; i++) frame();
  const f = T.LAVA.flow[40]; T.placeHeli(f.x, f.z, 0, 0); for (let i = 0; i < 10; i++) frame(); await wait(320); for (let i = 0; i < 10; i++) frame();
  check(P.heli && H.g.position.distanceTo(home) < 1, "flying the helicopter into the lava puts it (and you) back on its pad");
  if (P.heli) T.exitHeli(true);
  const d = new Date(), now = Math.floor(Date.now() / 1000);
  T.clockFace.last = -1; P.root.position.set(T.TOWNS[0].x, T.TOWNS[0].y, T.TOWNS[0].z + 7.8); for (let i = 0; i < 3; i++) frame();
  check(Math.abs(T.clockFace.last - now) <= 2, `the town hall clock shows the real time (${d.toTimeString().slice(0, 8)})`);
}

// the bigger towns: Maplewood's east district (flyover, car park, canal, flats) and the Velvet Vault club
{
  const { CLUB } = T, M = T.TOWNS[0], run = s => { for (let i = 0; i < s * 60; i++) frame(); };
  const L = p => T.clubLocal(p, V3(0, 0, 0)), W = (x, y, z) => T.clubWorld(x, y, z, V3(0, 0, 0)), f = v => `(${v.x.toFixed(1)}, ${v.y.toFixed(2)}, ${v.z.toFixed(1)})`;
  if (P.heli) T.exitHeli(true);
  if (P.vehicle) { T.exitVehicle(); run(2); }
  const walkAt = (from, to, secs, onGround = true) => {
    P.root.position.copy(from); if (onGround) P.root.position.y = T.groundUnder(from.x, from.y + 1, from.z);
    P.vel.set(0, 0, 0); P.vy = 0; P.grounded = true; keys.clear(); keys.add("w");
    for (let i = 0; i < secs * 60; i++) { const p = P.root.position, rx = to.x - p.x, rz = to.z - p.z; if (Math.hypot(rx, rz) < 0.3) break; P.camYaw = Math.atan2(-rx, -rz); P.dragAt = 1e9; frame(); }
    keys.clear(); run(0.2); return L(P.root.position.clone());
  };
  const inClub = q => Math.abs(q.x) < 27.6 && Math.abs(q.z) < 21.6 && q.y < 1;
  let e = walkAt(W(20, 0, 25), W(20, 0, 9), 16);
  check(inClub(e) && e.z < 13, `walk into the Velvet Vault through the dry cleaner's sliding panel (ended at local ${f(e)})`);
  e = walkAt(W(-31, 0, 12), W(-23, 0, 12), 10); check(inClub(e), `... through the alley door (${f(e)})`);
  e = walkAt(W(-10.2, 0, -25), W(-10.2, 0, -18), 10); check(inClub(e), `... through the back fire exit (${f(e)})`);
  const lad = T.LADDERS.find(l => l.building === "the Velvet Vault");
  P.root.position.copy(lad.stand); run(0.2); T.playAction(); keys.add("w");
  for (let i = 0; i < 60 * 20 && P.climb; i++) frame(); keys.clear(); run(0.5);
  check(!P.climb && L(P.root.position).y > 10.2, `up the fire-escape ladder onto the roof terrace (${f(L(P.root.position))})`);
  e = walkAt(W(6, 10.45, -20.8), W(-13, 5, -20.8), 20, false);
  check(Math.abs(e.y - 5) < 0.3 && e.x < -11, `down the roof-hatch stairs to the VIP floor (${f(e)})`);
  P.root.position.copy(W(17, 5.05, -13.4)); run(0.3);
  const s0 = T.nearestInteraction()?.label; T.playAction(); run(4); e = L(P.root.position);
  check(s0 === "Ride the spiral slide" && !P.stunt && e.x > 18 && e.x < 25 && e.z > -9 && e.z < -2 && e.y < 0.5, `F rides the spiral slide into the ball pit (${f(e)})`);
  P.root.position.copy(W(-20, 0.06, 16.5)); run(0.3);
  const b0 = T.nearestInteraction()?.label; T.playAction(); run(1); const onBull = !!P.stunt && L(P.root.position).y > 1; run(11); e = L(P.root.position);
  check(b0 === "Ride the mechanical bull" && onBull && !P.stunt && Math.hypot(e.x + 22, e.z - 16.5) < 3 && e.y < 0.5, `F rides the mechanical bull until it throws you off (${f(e)})`);
  P.root.position.copy(W(15, 0.06, -14.6)); run(0.3); const t0 = CLUB.tipsy; T.playAction(); run(0.2);
  check(CLUB.inside && CLUB.tipsy > t0 && CLUB.k > 0.9, `a drink at the bar (the room is dark, the lights are the club's: ${CLUB.k.toFixed(2)})`);
  // vehicles on the decks
  const car = T.drivables.find(v => v.kind === "car" && !v.police && !v.ai && !v.towing && !v.impounded && (v.damage ?? 0) < 0.3) ?? T.drivables[0];
  const put = (u, v, y, yaw = 0) => { car.g.position.set(M.x + u, y, M.z + v); T.initDrive(car, yaw); T.fitToGround(car); return car.g.position.y - M.y; };
  const hs = [put(74, 0, M.y), put(74, 0, M.y + 7.1), put(102, 30, M.y + 10.3), put(161, 3, M.y)];
  check(Math.abs(hs[0] - 0.2) < 0.05 && Math.abs(hs[1] - 7.15) < 0.05 && Math.abs(hs[2] - 10.35) < 0.05 && Math.abs(hs[3] - 0.2) < 0.05,
    `vehicles sit under or on the flyover, on the car park's roof and on the canal bridge (${hs.map(h => h.toFixed(2)).join(", ")})`);
  check(T.deepWaterAt(M.x + 161, M.z + 40, M.y) && !T.deepWaterAt(M.x + 161, M.z + 3, M.y + 0.2), "the canal is deep water; its bridge isn't");
  put(74, 98, M.y + 0.2, Math.PI); T.enterVehicle(car); run(0.5);
  let maxY = -99; keys.clear();
  for (let i = 0; i < 60 * 14; i++) {
    if (car.drive.speed > 12) keys.delete("w"); else keys.add("w");
    const p = car.g.position, yaw = Math.atan2(M.x + 74 - p.x, M.z - 120 - p.z); car.drive.yaw += Math.atan2(Math.sin(yaw - car.drive.yaw), Math.cos(yaw - car.drive.yaw)) * 0.1;
    frame(); maxY = Math.max(maxY, p.y - M.y);
  }
  keys.clear();
  check(maxY > 7 && car.g.position.z - M.z < -40, `drive up the flyover, over the main street and down the far ramp (top ${maxY.toFixed(2)} m, now at v ${(car.g.position.z - M.z).toFixed(0)})`);
  T.exitVehicle(); run(2.5);
  const a = walkAt(V3(M.x + 105.4, M.y, M.z - 13), V3(M.x + 105.1, M.y, M.z - 31), 14);
  check(Math.abs(P.root.position.y - M.y - 3.4) < 0.3, `up the first flight of the Maple Heights stair tower (${(P.root.position.y - M.y).toFixed(2)} m)`);
}

// the Hillcrest Expressway: its flyover over the Outer Ring Highway (on it and under it, a drive over, the parapet, standing on it, the GPS)
{
  const run = s => { for (let i = 0; i < s * 60; i++) frame(); }, X = T.XWAY;
  check(X.on, "the Hillcrest Expressway is laid out, with its flyover over the Outer Ring Highway");
  if (X.on) {
    if (P.vehicle) { T.exitVehicle(); run(2.5); }
    const car = T.drivables.find(v => v.kind === "car" && !v.police && !v.ai && !v.towing && !v.impounded && (v.damage ?? 0) < 0.3) ?? T.drivables[0];
    const yaw = Math.atan2(X.nx, X.nz), sOf = p => (p.x - X.C.x) * X.nx + (p.z - X.C.z) * X.nz, latOf = p => (p.x - X.C.x) * X.nz - (p.z - X.C.z) * X.nx;
    const put = (s, lx, y, yw = yaw) => { const p = X.at(s); car.g.position.set(p.x + X.nz * lx, y, p.z - X.nx * lx); T.initDrive(car, yw); T.fitToGround(car); return car.g.position.y; };
    const on = put(0, -3.5, X.yAt(0) + 0.5), under = put(0, -3.5, X.yR + 0.3, yaw + Math.PI / 2);
    check(Math.abs(on - X.yAt(0) - 0.12) < 0.1 && Math.abs(under - X.yR) < 0.6 && X.piers.length >= 2,
      `a car sits on the flyover (${(on - X.yR).toFixed(2)} m over the ring) or under it on the ring (${(under - X.yR).toFixed(2)}); ${X.piers.length} piers, ${(X.s2 - X.s1).toFixed(0)} m long, grade ${(X.g * 100).toFixed(1)}%`);
    put(X.s1 - 60, -3.5, X.yAt(X.s1) + 1); T.enterVehicle(car); run(0.5);
    let overY = null, sNow = 0; keys.clear();
    for (let i = 0; i < 60 * 30; i++) {
      if (car.drive.speed > 14) keys.delete("w"); else keys.add("w");
      const p = car.g.position, t = X.at(X.s2 + 80), tx = t.x - X.nz * 3.5, tz = t.z + X.nx * 3.5, yw = Math.atan2(tx - p.x, tz - p.z);
      car.drive.yaw += Math.atan2(Math.sin(yw - car.drive.yaw), Math.cos(yw - car.drive.yaw)) * 0.1;
      frame();
      sNow = sOf(p);
      if (overY == null && sNow > 0) overY = p.y;
      if (sNow > X.s2 + 25) break;
    }
    keys.clear();
    check(overY != null && overY - X.yR > 7 && sNow > X.s2 + 20,
      `drive up the Hillcrest Expressway, over the Outer Ring Highway on the flyover and off the far end (${((overY ?? X.yR) - X.yR).toFixed(1)} m over the ring, now ${sNow.toFixed(0)} m along)`);
    T.exitVehicle(); run(2.5);
    put(0, -2, X.yAt(0) + 0.5, Math.atan2(-X.nz, X.nx)); T.enterVehicle(car); run(0.5); keys.add("w"); run(3); keys.clear();
    const lat = latOf(car.g.position);
    check(lat > -8.3 && car.g.position.y > X.yR + 7, `the parapet keeps a car on the flyover (${lat.toFixed(2)} m across, ${(car.g.position.y - X.yR).toFixed(1)} m up)`);
    T.exitVehicle(); run(2.5);
    const q = X.at(-10); P.root.position.set(q.x, X.yAt(-10) + 0.6, q.z); P.vel.set(0, 0, 0); P.vy = 0; run(1);
    check(Math.abs(P.root.position.y - X.yAt(-10) - 0.12) < 0.25, `you can stand on the flyover's deck (${(P.root.position.y - X.yAt(-10)).toFixed(2)} m over it)`);
    const N = X.roads[0].pts[2], S = X.roads[2].pts.at(-1), r = T.routeTo(N.x, N.z, S.x, S.z);
    check(r.some(([x, z]) => Math.hypot(x - X.C.x, z - X.C.z) < 20), `the GPS takes the flyover from the Maplewood link to Granite Pass (${r.length} points)`);
  }
}

// the map (GPS over the roads), breakable barriers, and the base putting its machines back
{
  const run = s => { for (let i = 0; i < s * 60; i++) frame(); }, X = T.MAPX, B = T.BASE, M = T.TOWNS[0];
  if (P.vehicle) { T.exitVehicle(); run(2.5); }
  run(0.2);
  check(X.ready && X.places.length > 10, `the map is drawn from above at startup, with ${X.places?.length} places marked`);
  const plen = r => r.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) : 0), 0);
  for (const [name, x, z] of [["Maplewood's east side", M.x + 150, M.z], ["Pine Ridge", T.TOWNS[1].x, T.TOWNS[1].z], ["Copper Creek", T.TOWNS[2].x, T.TOWNS[2].z],
    ["the Fort Sentinel gate", B.x - 160, B.z + 80], ["the village", 10, 345]]) {
    const r = T.routeTo(0, 30, x, z), L = plen(r), D = Math.hypot(x, z - 30);
    check(r.length > 8 && L < D * 2.6 && L > D * 0.99, `GPS route from the factory to ${name}: ${r.length} points, ${L.toFixed(0)} m by road (${D.toFixed(0)} m as the crow flies)`);
  }
  T.placePlayer(0, 30, 0); run(0.3);                        // (on the road network: far off-road the route is a straight line)
  T.setWaypoint(M.x + 150, M.z); run(1.3);
  check(X.wp && X.route?.length > 8, `a waypoint gives a purple route on the minimap (${X.route?.length} points)`);
  T.toggleBigMap(true); run(0.2); const open = X.big; T.toggleBigMap(false); T.setWaypoint(null);
  check(open && !X.big && !X.wp, "M opens and closes the full map; the waypoint clears");
  // drive slowly into the Fort Sentinel gate: the arm snaps off and you drive through
  const car = T.drivables.find(v => v.kind === "car" && !v.police && !v.ai && !v.towing && !v.impounded && (v.damage ?? 0) < 0.3) ?? T.drivables[0];
  T.milGate.wait = -60;                                      // (the sentry doesn't lift it for you this time)
  car.g.position.set(B.x - 178, 0, B.z + 80); T.initDrive(car, Math.PI / 2); T.fitToGround(car);
  T.enterVehicle(car); run(0.6);
  const hp0 = T.PL.hp, arm = T.BARRIERS[0];
  for (let i = 0; i < 60 * 8 && car.g.position.x < B.x - 150; i++) {
    if (car.drive.speed > 4) keys.delete("w"); else keys.add("w");
    const p = car.g.position, yaw = Math.atan2(B.x - p.x, B.z + 80 - p.z); car.drive.yaw += Math.atan2(Math.sin(yaw - car.drive.yaw), Math.cos(yaw - car.drive.yaw)) * 0.1;
    frame();
  }
  keys.clear();
  check(arm.broken > 0 && !arm.pivot.visible && car.g.position.x > B.x - 152 && T.PL.hp >= hp0,
    `driving into the gate barrier at ${car.drive.speed.toFixed(1)} m/s snaps it off and you carry on through (now ${(car.g.position.x - B.x).toFixed(0)} m from the base centre)`);
  T.exitVehicle(); run(2.5); T.milGate.wait = 0;
  // go down, and the base has its machines back
  const u = T.milUnits.find(u => u.home && u.type === "ground");
  u.g.position.x += 60; u.dmg = 0.6;
  const n = T.restoreBase();
  check(n >= 1 && Math.hypot(u.g.position.x - u.home.x, u.g.position.z - u.home.z) < 0.5 && !u.dmg && !arm.broken && arm.pivot.visible,
    `after you go down the base takes back a moved, damaged ${u.name} and mends the gate (${n} put back)`);
}

// money, weapons (the mouse aims and fires), the armoury, a hold-up, the gun shop, tougher machines, the Outer Ring Highway
{
  const run = s => { for (let i = 0; i < s * 60; i++) frame(); }, PL = T.PL;
  if (P.vehicle) { T.exitVehicle(); run(2.5); }
  if (P.heli) T.exitHeli(true);
  run(0.2);
  let worst = 0;
  for (const R of T.HWY) for (let i = 0; i < R.pts.length; i += 5) { const p = R.pts[i]; worst = Math.max(worst, Math.abs(T.terrainHeight(p.x, p.z) - p.y)); }
  check(T.HWY.length >= 6 && worst < 0.4, `the Outer Ring Highway, its three links and the expressway lie on their road beds (${T.HWY.length} roads, worst ${worst.toFixed(2)} m)`);
  const far = T.routeTo(-T.HWY[0].pts[0].x, 0, T.HWY[0].pts[0].x, T.HWY[0].pts[0].z);
  check(far.length > 20, `GPS finds the ring highway (${far.length} points)`);
  check(T.GUNS.length === 9 && PL.guns.pistol.own && PL.guns.rpg.own && PL.guns.rpg.ammo > 0 && PL.cash > 0, `9 weapon slots and ${PL.cash} dollars to start`);
  // the armoury
  const A = T.ARMOURY; P.root.position.set(A.x, T.terrainHeight(A.x, A.z), A.z); run(0.3);
  let it = T.moneyInteraction(P.root.position);
  check(it?.label === "Break into the armoury", `F at the armoury door: ${it?.label}`);
  const c0 = PL.cash; it?.act(); run(9);
  check(PL.cash - c0 >= 8000 && T.GUNS.every(g => PL.guns[g.key].own) && PL.armor === 100, `armoury robbed: +$${PL.cash - c0}, every weapon, full armour`);
  // aiming with the camera and firing with the left button: the rifle drops a walker 15 m away
  const aimAt = (x, y, z) => { for (let k = 0; k < 6; k++) { frame(); const c = T.camera.position, dx = x - c.x, dy = y - c.y, dz = z - c.z; P.camYaw = Math.atan2(-dx, -dz); P.camPitch = -Math.asin(dy / Math.hypot(dx, dy, dz)); } };
  T.selectWeapon(3);
  // fire from 15 m east of them, or the first direction round from there with no vehicle or wall in the line of fire (the next walker if there is none)
  const wallTo = (x, z, q) => { const y = T.terrainHeight(x, z) + 1.4, dx = q.x - x, dy = q.y + 1 - y, dz = q.z - z, d = Math.hypot(dx, dy, dz), m = T.shellsNear(Math.min(x, q.x) - 3, Math.min(z, q.z) - 3, Math.max(x, q.x) + 3, Math.max(z, q.z) + 3, []);
    return m.length > 0 && [-1.2, 0, 1.2].some(o => T.rayHit(x - dz / d * o, y, z + dx / d * o, dx / d, dy / d, dz / d, d - 0.5, m)); };
  let w = null, wp = null, fa = 0;
  for (const c of T.walkers.filter(w => !w.down)) { if (w) break; wp = c.g.position;
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8, ex = Math.cos(a) * 15, ez = Math.sin(a) * 15;
    if (T.drivables.every(v => { const q = v.g.position, t = Math.max(0, Math.min(1, ((q.x - wp.x) * ex + (q.z - wp.z) * ez) / 225)); return Math.hypot(q.x - wp.x - ex * t, q.z - wp.z - ez * t) > 4; }) && !wallTo(wp.x + ex, wp.z + ez, wp)) { fa = a; w = c; break; }
  } }
  if (!w) { w = T.walkers.find(w => !w.down); wp = w.g.position; }
  P.root.position.set(wp.x + Math.cos(fa) * 15, T.terrainHeight(wp.x + Math.cos(fa) * 15, wp.z + Math.sin(fa) * 15), wp.z + Math.sin(fa) * 15); run(0.2);
  check(T.armedView(), "with a gun out on foot, the over-the-shoulder aim camera is used");
  T.WPN.aim = true; T.WPN.trigger = true;
  for (let k = 0; k < 60 && !w.down; k++) aimAt(wp.x, wp.y + 1, wp.z);
  T.WPN.trigger = false; T.WPN.aim = false;
  check(w.down, "the left mouse button fires the rifle where the crosshair is: the walker goes down");
  // the missile launcher locks on; a tank takes several missiles
  const tank = T.milUnits.find(u => /tank/i.test(u.name)), tp = tank.g.position;
  check(T.toughness(tank, "mil") <= 0.1 && T.toughness({ kind: "car" }, "car") <= 0.26 && T.toughness({ kind: "truck" }, "car") < T.toughness({ kind: "sports" }, "car"), "vehicles are tough: a tank takes a tenth of a hit, a car about a quarter, a truck less than a sports car");
  tank.dmg = 0; P.root.position.set(tp.x - 60, T.terrainHeight(tp.x - 60, tp.z), tp.z); run(0.2);
  T.selectWeapon(6); T.WPN.aim = true;
  let shots = 0, locked = false;
  for (let n = 0; n < 12 && !(tank.downT > 0); n++) {
    for (let k = 0; k < 12; k++) aimAt(tp.x, tp.y + 1.5, tp.z);
    locked ||= T.WPN.lockT > 0.7;
    T.fireWeapon(); shots++; run(2.5);
  }
  T.WPN.aim = false;
  check(locked && shots >= 2 && tank.downT > 0, `the missile launcher locks on; the tank survives the first missile and goes down after ${shots}`);
  T.restoreBase();
  // a hold-up in a shop, then the gun shop
  const k = T.townFolk.find(k => k.job === "keeper" && k.kind === "general"), kg = k.p.g;
  T.goToTown(T.TOWNS.indexOf(k.town)); run(0.5);
  P.root.position.set(kg.position.x + Math.sin(kg.rotation.y) * 1.6, kg.position.y, kg.position.z + Math.cos(kg.rotation.y) * 1.6); T.selectWeapon(1); run(0.3);
  it = T.moneyInteraction(P.root.position);
  const c1 = PL.cash; it?.act(); run(4);
  check(it?.label === "Rob the till" && PL.cash - c1 >= 250 && k.handsT > 0, `a gun out at a shop counter: "${it?.label}", +$${PL.cash - c1}, hands up`);
  const gk = T.townFolk.find(k => k.kind === "guns"), gg = gk.p.g;
  P.root.position.set(gg.position.x + Math.sin(gg.rotation.y) * 1.6, gg.position.y, gg.position.z + Math.cos(gg.rotation.y) * 1.6); run(0.3);
  it = T.moneyInteraction(P.root.position); it?.act(); run(0.1);
  check(/Buy guns/.test(it?.label ?? "") && T.SHOPUI.open, `Iron Sights Guns: "${it?.label}" opens the shop`);
  T.closeShop();
  T.selectWeapon(0); run(0.2);
  check(!T.armedView(), "putting the gun away gives the normal camera back");
}

// the sea round the map; anyone can be shot (a villager); the gun in your hands; firing from a car
{
  const run = s => { for (let i = 0; i < s * 60; i++) frame(); }, PL = T.PL, S = T.SEA;
  if (P.vehicle) { T.exitVehicle(); run(2.5); }
  check(T.terrainHeight(S.c1 + 60, 0) < S.y - 10 && T.terrainHeight(-300, -S.c1 - 70) < S.y - 10 && T.terrainHeight(1500, 0) > S.y + 30 && !!T.scene.getObjectByName("ocean"),
    "past the snowy edge range the land drops into an ocean that runs to the horizon");
  check(T.deepWaterAt(S.c1 + 40, 0, S.y) && !T.deepWaterAt(2900, 0, T.terrainHeight(2900, 0)), "the sea stops you (the land doesn't)");
  { // the wider world: houses of many kinds, petrol stations on the roads, the drawn far land is the ground you stand on,
    // and a car driven at a house stops at its wall
    const W = T.WORLD, kinds = new Set(W.houses.map(h => h.kind)), gas = W.houses.filter(h => h.kind === "gas");
    check(W.houses.length >= 400 && kinds.size >= 14 && gas.length >= 25, `the wider world has houses of many kinds and petrol stations (${W.houses.length} houses, ${kinds.size} kinds, ${gas.length} stations)`);
    const flush = gas.filter(h => { const x = h.x + Math.sin(h.yaw) * 19.6, z = h.z + Math.cos(h.yaw) * 19.6; return Math.abs(h.y + 0.12 - T.terrainHeight(x, z)) < 1.05; });
    check(flush.length === gas.length, `every petrol station's forecourt meets its road (${flush.length}/${gas.length})`);
    const tiles = T.scene.children.filter(o => o.name === "terrainTile" || o.name === "houseLots"); let bad = 0, n = 0, sd = 11;
    for (let k = 0; k < 400 && n < 120; k++) { sd = (sd * 16807) % 2147483647; const x = (sd / 2147483647 - 0.5) * 6000; sd = (sd * 16807) % 2147483647; const z = (sd / 2147483647 - 0.5) * 6000;
      if (Math.max(Math.abs(x), Math.abs(z)) < 1300 || T.TROADS.some(R => R.at(x, z).d < 40)) continue; const g = T.terrainHeight(x, z); if (g < S.y) continue;
      const hit = T.rayHit(x, g + 50, z, 0, -1, 0, 200, tiles); n++; if (!hit || Math.abs(hit.point.y - g) > 0.05) bad++; }
    check(n > 60 && !bad, `the far land you see is the ground you stand on (${bad} of ${n} spots differ)`);
    const h = W.houses.find(q => q.kind === "suburb"), car = T.parked.find(v => v.home0 && !v.police && v.kind === "car");
    const fx = Math.sin(h.yaw), fz = Math.cos(h.yaw), sx = h.x + fx * (h.r + 14), sz = h.z + fz * (h.r + 14);
    P.root.position.set(sx + 3, T.terrainHeight(sx + 3, sz), sz); T.enterVehicle(car); run(0.7);
    car.g.position.set(sx, T.terrainHeight(sx, sz), sz); car.drive.yaw = Math.atan2(-fx, -fz); car.g.rotation.y = car.drive.yaw; car.drive.speed = 0; car.drive.y = car.g.position.y;
    T.keys.clear(); T.keys.add("w"); run(5); T.keys.clear();
    const dd = Math.hypot(car.g.position.x - h.x, car.g.position.z - h.z);
    check(dd > 5, `a car driven at one of the new houses stops at its wall (${dd.toFixed(1)} m from its middle)`);
    T.exitVehicle(); run(2.5); car.g.position.set(car.home0.x, T.terrainHeight(car.home0.x, car.home0.z), car.home0.z); car.drive.yaw = car.home0.yaw; car.g.rotation.y = car.home0.yaw; car.drive.y = car.g.position.y; T.repairVehicle(car);
  }
  const aimAt = (x, y, z) => { for (let k = 0; k < 4; k++) { frame(); const c = T.camera.position, dx = x - c.x, dy = y - c.y, dz = z - c.z; P.camYaw = Math.atan2(-dx, -dz); P.camPitch = -Math.asin(dy / Math.hypot(dx, dy, dz)); } };
  const vg = T.villagers[0], vp = vg.p.g.getWorldPosition(V3(0, 0, 0));
  P.root.position.set(vp.x + 10, T.terrainHeight(vp.x + 10, vp.z), vp.z); T.selectWeapon(3); run(0.5);
  check(T.WPN.meshes["rifle" + T.lookOf("rifle")]?.visible && T.WPN.muzzle && T.WPN.muzzle.distanceTo(P.root.position) < 2.2, "the rifle is in your hands (its muzzle in front of you)");
  T.WPN.aim = true; T.WPN.trigger = true;
  for (let k = 0; k < 60 && !vg.dead; k++) { const q = vg.p.g.getWorldPosition(V3(0, 0, 0)); aimAt(q.x, q.y + 1, q.z); }
  T.WPN.trigger = false; T.WPN.aim = false;
  check(!!vg.dead && !vg.p.g.visible && !!vg.dead.corpse.parent, "a villager can be shot: they fall and lie there");
  const car = T.parked.find(v => v.home0 && !v.police && !v.impounded);
  P.root.position.set(car.g.position.x + 3, T.terrainHeight(car.g.position.x + 3, car.g.position.z), car.g.position.z);
  T.enterVehicle(car); run(0.6);
  T.selectWeapon(1); const a0 = PL.guns.pistol.ammo, d0 = car.damage ?? 0;
  check(T.canDriveBy(), "in the driver's seat with a pistol out");
  T.WPN.trigger = true; run(1.2); T.WPN.trigger = false; run(0.5);
  check(PL.guns.pistol.ammo < a0 && (car.damage ?? 0) === d0, `you can fire from the driver's seat (${a0 - PL.guns.pistol.ammo} shots) without hitting your own car`);
  T.selectWeapon(0); T.exitVehicle(); run(2.5);
}

// health, the wanted level and pursuits; the passenger seat
{
  const wait = ms => new Promise(r => setTimeout(r, ms)), run = s => { for (let i = 0; i < s * 60; i++) frame(); };
  const { WANT, PL } = T;
  if (P.heli) T.exitHeli(true);
  T.WANT.peace = false; PL.hp = PL.max;
  P.root.position.set(-7.5, 0, 33); P.vel.set(0, 0, 0); run(0.3);
  T.crime(1, "test");
  check(WANT.level === 1, "a crime gives you a star");
  for (let i = 0; i < 60 * 45 && !PL.arrest; i++) frame();
  check(!!PL.arrest, "at one star a police car comes for you and the officer arrests you");
  run(3.5); await wait(320); run(0.2);
  check(!WANT.level && Math.hypot(P.root.position.x - 6, P.root.position.z + 50) < 1, "you're released at the Police Office and the star is gone");
  const M = T.TOWNS[0]; P.root.position.set(M.x, M.y, M.z + 7.8); run(0.5);
  T.crime(3, "test");
  let shot = false;
  for (let i = 0; i < 60 * 30 && !shot; i++) { frame(); shot = PL.hp < PL.max || !!PL.dead; }
  check(shot && T.policeUnits.some(u => u.pool && u.state === "chase"), "at three stars more police cars turn up out of sight and shoot at you");
  T.updateChaseHUD(1); const cc = T.chaseCounts();
  check(cc.cars >= 2 && T.chaseEl.style.display === "block" && T.chaseEl.innerHTML.includes(`<b>${cc.cars}</b> police cars`), `the pursuit panel shows how many are after you (${cc.cars} police cars, ${cc.foot} on foot)`);
  const wreck = T.parked.find(v => v.home0 && !v.police && !v.impounded), moved = T.parked.find(v => v.home0 && !v.police && v !== wreck);
  wreck.damage = 0.95; moved.g.position.x += 25; moved.damage = 0.3;
  if (!PL.dead) T.hurtPlayer(500, "test");
  run(3.5); await wait(320); run(0.2);
  check(PL.max === 250 && PL.hp === PL.max && !PL.dead && !WANT.level, "knocked out (with 250 health): you're patched up at the nearest clinic and the stars are gone");
  const atHome = v => Math.hypot(v.g.position.x - v.home0.x, v.g.position.z - v.home0.z) < 0.5 && !v.damage;
  check(atHome(wreck) && atHome(moved) && !T.towQueue.includes(wreck) && !T.incidents.some(i => i.subject === wreck)
    && T.policeUnits.every(u => u.state !== "chase" && u.state !== "wrecked" && u.state !== "return" && u.state !== "leave"),
    `after you go down, the wrecked ${wreck.name} and the moved ${moved.name} are back in their bays repaired, and every patrol car is home`);
  T.updateChaseHUD(1); check(T.chaseEl.style.display === "none", "no stars: the pursuit panel is gone");
  T.crime(5, "test"); run(9);
  check(!T.ARMY.some(a => a.active), "the army doesn't turn up the moment you get five stars");
  for (let i = 0; i < 60 * 24; i++) { PL.hp = PL.max; PL.armor = 100; frame(); }
  check(T.ARMY.some(a => a.active && a.kind === "heli") && T.ARMY.filter(a => a.active && a.kind !== "heli" && a.kind !== "jet").length >= 3, "a while later five stars bring in the army: attack helicopters, jeeps, an APC, tanks");
  T.clearWanted(); run(1);
  check(!WANT.level && T.policeUnits.every(u => u.state !== "chase") && T.ARMY.every(a => !a.active || a.leave), "losing them sends the police and the army back");
  if (PL.dead) { console.log("     (a tank shell knocked you out at five stars: one direct hit can; waiting to be patched up)"); run(3.5); await wait(320); run(0.2); }
  T.clearWanted(true); PL.hp = PL.max;
  const B = T.BASE; P.root.position.set(B.x - 20, T.terrainHeight(B.x - 20, B.z), B.z); run(8); check(WANT.level < 4 && WANT.inBase, `8 s inside Fort Sentinel: still only a warning (the countdown runs ${T.BASE_GRACE} s)`); run(T.BASE_GRACE - 6.5);
  check(WANT.level >= 4, "trespassing on Fort Sentinel: four stars");
  check(T.milSoldiers.some(s => s.fight) && T.milFlights.some(f => f.hunt), "the whole base turns on you: the soldiers fight and the watch helicopter comes hunting");
  P.root.position.set(M.x, M.y, M.z + 7.8); T.clearWanted(true); PL.hp = PL.max; run(0.5);
  P.root.position.y += 30; P.vy = 0; run(3);
  check(PL.hp < PL.max, `a long fall hurts (health ${PL.hp.toFixed(0)})`);
  PL.hp = PL.max;
  const car = T.drivables.find(v => v.home0 && !v.police && v.kind === "car" && !v.impounded && (v.damage ?? 0) < 0.9), s = car.g.position, f = car.fwd;
  P.root.position.set(s.x - f.z * 1.9, s.y, s.z + f.x * 1.9); run(0.3);
  T.rideKey(); run(0.5);
  check(P.ride === car && !P.root.visible, "G sits you in the passenger seat");
  T.rideKey(); run(0.2);
  check(!P.ride && P.root.visible, "and G gets you out again");
  T.WANT.peace = true; T.clearWanted(true);
}

// more bases (the East Annex, Camp Ironclad), the new machines, free guns, the hideout and its door, fairer aim
{
  const run = s => { for (let i = 0; i < s * 60; i++) frame(); }, H = T.HIDE;
  if (P.vehicle) { T.exitVehicle(); run(2.5); }
  if (P.heli) T.exitHeli(true);
  check(T.MIL_SITES.length === 3 && T.siteAt(T.CAMP.W(0, 0)) === T.CAMP && T.siteAt(T.ANNEX.W(0, 0)) === T.ANNEX && T.inBaseAt(T.CAMP.W(-50, 50)), "three base areas: Fort Sentinel, its East Annex and Camp Ironclad");
  const names = new Set(T.milUnits.map(u => u.name));
  check(["Heavy battle tank", "Assault IFV (8x8)", "Anti-aircraft gun tank", "Heavy gunship", "Interceptor jet", "Ground-attack jet"].every(n => names.has(n)), `the new war machines are there (${T.milUnits.length} machines in all)`);
  check(Math.abs(T.terrainHeight(T.CAMP.x, T.CAMP.z)) < 0.05 && Math.abs(T.terrainHeight(H.x, H.z - 396)) < 0.05 && T.TROADS.some(R => R.name === "Hideout track"), "the camp and the hideout's airstrip are level; a track leads there");
  check(T.GUNS.every(g => g.key === "none" || (g.price > 0 && g.ammoPrice > 0)) && T.START.guns.pistol.own && !T.GUNS.some(g => T.START.guns[g.key]?.own && !["none", "pistol"].includes(g.key)), "guns and ammo cost money, and apart from the pistol you start without any");
  T.placePlayer(H.x + 30, H.z + 30, 0); run(3);
  check(H.t === 0, "inside, far from the door, it stays shut");
  T.placePlayer(H.x, H.face - 12, 0); run(0.3);
  for (let i = 0; i < 60 * 6 && H.t < 1; i++) frame();
  check(H.t === 1 && !H.shell.meshes.length, "the hideout's rock door slides open as you come up to it");
  T.placePlayer(H.x + 20, H.z + 30, 0); run(9);
  check(H.inside && H.t === 0 && H.hidden, "far inside, the door shuts behind you and you're hidden");
  T.WANT.peace = false; T.crime(2, "test"); run(0.5);
  check(!T.losTo(V3(H.x, 5, H.face - 60)), "nobody outside can see you in there");
  for (let i = 0; i < 60 * 20 && T.WANT.level; i++) frame();
  check(!T.WANT.level, "they lose you fast while you lie low in your hideout");
  T.WANT.peace = true; T.clearWanted(true);
  const sp = T.milSoldiers[0].p.g.position.clone(); P.root.position.set(sp.x + 60, T.terrainHeight(sp.x + 60, sp.z), sp.z); run(0.2);
  const p0 = T.aimOdds(V3(sp.x, sp.y + 1.4, sp.z), {}, { acc: 0.5 });
  check(p0 < 0.15, `a soldier's first shot from 60 m hits only ${(p0 * 100).toFixed(0)}% of the time`);
  // Camp Ironclad is defended as well as Fort Sentinel
  const inS = (p, k) => k.includes(T.siteAt(p)?.key), nSold = k => T.milSoldiers.filter(s => inS(s.home ?? s.p.g.position, k)).length;
  const campSams = T.milUnits.filter(u => u.weapon === "sam" && inS(u.g.position, ["camp"]));
  const campT = T.milTurrets.filter(t => inS(t.t.position, ["camp"])).length, fortT = T.milTurrets.filter(t => inS(t.t.position, ["fort", "annex"])).length;
  const campP = T.milPatrols.filter(p => inS(p.u.g.position, ["camp"])).length, campB = T.milBeams.filter(b => b.cx === T.CAMP.x).length;
  check(campSams.length >= 2 && campT >= fortT && campP >= 4 && campB >= 10 && nSold(["camp"]) >= 0.9 * nSold(["fort"]),
    `Camp Ironclad is as well defended as Fort Sentinel: ${nSold(["camp"])} soldiers (fort ${nSold(["fort"])}, annex ${nSold(["annex"])}), ${campT} turrets (fort and annex ${fortT}), ${campSams.length} SAMs, ${campP} patrols, ${campB} searchlights`);
  // stealing a gunship there: 4 stars and the alarm; its SAMs still fire at it 700 m out
  const u = T.milUnits.find(u => u.type === "heli" && inS(u.g.position, ["camp"])), cs = campSams[0];
  T.WANT.peace = false; T.clearWanted(true);
  T.placePlayer(u.g.position.x + 6, u.g.position.z, 0); run(0.2);
  T.enterUnit(u); run(0.2);
  const theft = T.WANT.theft && T.WANT.level >= 4;
  const tz = cs.g.position.z - 700; u.g.position.set(cs.g.position.x, T.terrainHeight(cs.g.position.x, tz) + 160, tz); u.ground = false;
  let hit = null, ti = 0;
  for (; ti < 60 * 6 && !hit; ti++) { frame(); hit = T.milShots.find(s => s.target === u && campSams.includes(s.owner)); }
  check(theft && hit, `stealing a gunship from Camp Ironclad is 4★ with the alarm, and a camp SAM fires at it 700 m out${hit ? ` (after ${(ti / 60).toFixed(1)} s)` : " -- no SAM missile"}`);
  for (const sh of T.milShots) sh.m.parent?.remove(sh.m);
  T.milShots.length = 0;
  T.WANT.peace = true; T.clearWanted(true);
  u.dmg = 0; u.downT = 0; T.resetUnit(u); u.g.visible = true; run(0.2);
  if (P.mil) T.playAction(); run(1);
  if (P.mil) { P.mil = null; P.root.visible = true; }
  T.placePlayer(u.g.position.x + 12, u.g.position.z, 0); run(0.5);
}

// the airports: every kind of plane takes off; taking one brings only airport security
{
  const run = s => { for (let i = 0; i < s * 60; i++) frame(); }, wait = ms => new Promise(r => setTimeout(r, ms));
  if (P.vehicle) { T.exitVehicle(); run(2.5); }
  check(T.AIRPORTS.length === 3 && T.AIRPORTS.every(A => Math.abs(T.terrainHeight(A.x, A.z) - A.y) < 0.1 && T.TROADS.some(R => R.name === `${A.short} airport road`)), "three airports on level ground, each with a road in");
  const civ = T.milUnits.filter(u => u.civil && u.type === "jet"), kinds = [...new Set(civ.map(u => u.jet))];
  check(kinds.length === 12, `${civ.length} parked planes of ${kinds.length} kinds (jumbos, airliners, freighters, regional and business jets, turboprops, light aircraft, and the display line)`);
  { const names = new Set(T.milUnits.map(u => u.name)), want = ["Attack helicopter", "Heavy gunship", "Heavy transport helicopter", "Special-forces transport helicopter", "Light attack helicopter", "Light scout helicopter", "Utility helicopter", "Rescue helicopter", "Armed patrol helicopter", "Tiltrotor", "Light attack turboprop", "Shark-mouth warbird", "Vintage biplane", "Trimotor floatplane", "Teardrop flying laboratory"], miss = want.filter(n => !names.has(n)); check(!miss.length, "every aircraft from the pictures is in the game" + (miss.length ? " (missing: " + miss.join(", ") + ")" : "")); }
  (await import("./cockpit-check.mjs")).cockpitCheck(T, frame, check);
  const A = T.AIRPORTS[0], bad = [];
  for (const k of kinds) {
    const u = civ.find(u => u.jet === k), p = u.g.position, s0 = A.toW(A.runway.x0 + 20, A.runway.z);
    p.copy(s0); u.yaw = A.rot + Math.PI / 2; u.speed = 0; u.thr = 0; u.ground = true; T.enterUnit(u);
    keys.clear(); keys.add("w");
    for (let i = 0; i < 60 * 40 && u.ground && P.mil === u; i++) { if (u.speed > T.JSPEC[k].vr + 3) keys.add(" "); frame(); }
    for (let i = 0; i < 240; i++) frame(); keys.clear();
    if (P.mil !== u || u.ground || p.y < A.y + 12) bad.push(`${u.name} (alt ${(p.y - A.y).toFixed(0)} m, ${u.speed.toFixed(0)} m/s)`);
    if (P.mil === u) T.playAction();
    for (let i = 0; i < 60 * 60 && P.mil === T.milChute; i++) { keys.add("shift"); frame(); }
    keys.clear(); if (P.mil) P.mil = null;
    u.downT = 0; u.dmg = 0; T.resetUnit(u); u.g.visible = true;
  }
  check(!bad.length, "every kind of plane takes off from Southgate's runway" + (bad.length ? " -- " + bad.join("; ") : ""));
  T.WANT.peace = false; T.clearWanted(true);
  const st = civ.find(u => u.airport === A && u.jet === "airliner"), sp = st.g.position;
  T.placePlayer(sp.x + 6, sp.z, 0); run(0.3);
  T.enterUnit(st); run(0.3);
  check(T.AIRSEC.on === A && T.WANT.level === 0, "taking a plane brings airport security, not the police");
  let i = 0; for (; i < 60 * 60 && T.AIRSEC.on; i++) frame();
  run(1); await wait(400); run(1);
  check(!T.AIRSEC.on && !P.mil && T.WANT.level === 0 && Math.hypot(sp.x - st.home.x, sp.z - st.home.z) < 1, `security reach the plane, pull you out and fine you (${(i / 60).toFixed(0)} s); the plane goes back`);
  T.WANT.peace = true; T.clearWanted(true);
}

// the Grand Parliament: level grounds and an avenue in, walking in through the bronze doors, the Senate, the grand
// staircase up to the gallery, the glass lift to the roof, the walls, and a car stopped by the pool rim and the fence
{
  const run = s => { for (let i = 0; i < s * 60; i++) frame(); };
  if (P.vehicle) { T.exitVehicle(); run(2.5); }
  if (P.mil) { T.playAction(); run(1); P.mil = null; }
  const A = T.PARL, L = p => ({ u: p.x - A.x, y: p.y - A.y, v: p.z - A.z });
  let flat = true; for (let u = -170; u <= 166; u += 12) for (let v = -126; v <= 126; v += 12) if (Math.abs(T.terrainHeight(A.x + u, A.z + v) - A.y) > 0.05) flat = false;
  const rt = T.routeTo(A.x - 430, A.z - 350, A.x - 150, A.z);
  check(flat && T.TROADS.includes(T.PARL_ROAD) && rt.length > 5 && A.people.length >= 16 && A.doors.length === 18,
    `the Grand Parliament stands on level grounds, Parliament Avenue leads in (GPS from Maplewood: ${rt.length} points); ${A.people.length} people, ${A.doors.length} bronze doors`);
  // go: walk from where you are toward parliament-local (u, v); `watch` runs each frame
  const go = (u, v, secs, watch) => {
    keys.clear(); keys.add("w");
    for (let i = 0; i < secs * 60; i++) { const p = P.root.position, rx = A.x + u - p.x, rz = A.z + v - p.z; if (Math.hypot(rx, rz) < 0.4) break; P.camYaw = Math.atan2(-rx, -rz); P.dragAt = 1e9; frame(); watch?.(); }
    keys.clear(); run(0.3); return L(P.root.position);
  };
  T.placePlayer(A.x - 80, A.z, Math.PI / 2); run(0.5);
  const door = A.doors.find(d => d.world.x < A.x - 50 && Math.abs(d.world.z - A.z - 3) < 0.1);
  let opened = 0, l = go(-10, 0, 25, () => { opened = Math.max(opened, door.t); });
  check(l.u > -11 && Math.abs(l.y - A.FL) < 0.3 && opened > 0.9 && A.inside,
    `you walk up the steps, through the bronze doors (they swing open: ${opened.toFixed(2)}) and the Hall of Flags into the rotunda (u ${l.u.toFixed(1)}, y ${l.y.toFixed(2)})`);
  T.placePlayer(A.x + 2, A.z - 12, Math.PI); run(0.3);
  l = go(2, -48, 15);
  check(l.v < -46 && Math.abs(l.y - A.FL) < 0.3 && A.ch === -1, `on into the crimson Senate, where the Speaker calls for order (v ${l.v.toFixed(1)})`);
  T.placePlayer(A.x + 26, A.z, Math.PI / 2); run(0.3);
  const l1 = go(43, 0, 12); go(43, 13, 8); const l2 = go(26.6, 13, 12); go(26.6, 0, 8); const l3 = go(21, 0, 6);
  check(Math.abs(l1.y - A.FL - 4.5) < 0.3 && Math.abs(l2.y - A.G) < 0.3 && Math.abs(l3.y - A.G) < 0.3 && l3.u < 22,
    `up the imperial staircase (landing y ${l1.y.toFixed(2)}, top y ${l2.y.toFixed(2)}) to the rotunda's gallery (u ${l3.u.toFixed(1)}, y ${l3.y.toFixed(2)})`);
  A.lift.t = 0; T.placePlayer(A.x + 50, A.z + 21, -Math.PI / 2); run(0.2);
  const y0 = L(P.root.position).y; run(16);
  const y1 = L(P.root.position).y, out = go(44, 21, 4);
  check(Math.abs(y0 - A.FL) < 0.3 && Math.abs(y1 - A.ROOF) < 0.4 && Math.abs(out.y - A.ROOF) < 0.3 && out.u < 45,
    `the glass lift carries you up (y ${y0.toFixed(2)} -> ${y1.toFixed(2)}) and you step out onto the roof (u ${out.u.toFixed(1)}, y ${out.y.toFixed(2)})`);
  T.placePlayer(A.x - 40, A.z - 20, -Math.PI / 2); run(0.3);
  l = go(-60, -20, 5);
  check(l.u > -50.3, `the palace's walls stop you (u ${l.u.toFixed(2)})`);
  // a motorcade car: the reflecting pool's rim stops it, and so does the fence
  const car = T.drivables.find(v => Math.hypot(v.g.position.x - A.x + 78, v.g.position.z - A.z + 30) < 3);
  const drive = (u, v, yaw) => { T.placePlayer(A.x + u + 3, A.z + v, 0); run(0.3); car.g.position.set(A.x + u, 0, A.z + v); T.initDrive(car, yaw); T.fitToGround(car); T.enterVehicle(car); run(1.5);
    keys.clear(); keys.add("w"); run(5); keys.clear(); run(1); const r = L(car.g.position); T.exitVehicle(); run(2.5); return r; };
  const h0 = car.g.position.clone(), yaw0 = car.drive?.yaw ?? car.g.rotation.y;
  const c1 = car && drive(-125, -30, 0), c2 = car && drive(100, 100, 0);
  check(car && c1.v < -7 && c2.v < 128, `a car is stopped by the reflecting pool's rim (v ${c1?.v.toFixed(1)}) and by the fence (v ${c2?.v.toFixed(1)})`);
  car.g.position.copy(h0); T.initDrive(car, yaw0); T.fitToGround(car);
  // the luxury line: every new model is there and drives; a Grand SUV seats four, one by one (N moves you, G gets you out)
  const lux = ["Grand Luxury SUV", "Ultra-Luxury Saloon", "Wedge Supercar", "Grand Tourer", "Family Minivan", "Stretch Limousine"].map(n => T.drivables.find(v => v.name === n));
  const moved = lux.map((v, i) => { if (!v) return 0; const h0 = v.g.position.clone(), y0 = v.drive?.yaw ?? 0; v.g.position.set(A.x + 100, 0, A.z - 100 + i * 15); T.initDrive(v, Math.PI / 2); T.fitToGround(v);
    const p0 = v.g.position.clone(); T.placePlayer(p0.x, p0.z + 4, 0); run(0.2); T.enterVehicle(v); run(1.5);
    keys.clear(); keys.add("w"); run(2); keys.clear(); run(0.5); const d = v.g.position.distanceTo(p0); T.exitVehicle(); run(2.5); v.g.position.copy(h0); T.initDrive(v, y0); T.fitToGround(v); return d; });
  check(lux.every(Boolean) && moved.every(d => d > 4) && moved[2] > moved[3] && moved[3] > moved[1] && moved[1] > moved[0] && moved[0] > moved[5], `six luxury models stand at the Parliament and pull away like the real thing: supercar, GT, saloon, SUV, minivan, limousine (${moved.map(d => d.toFixed(0)).join(", ")} m in 2 s)`);
  const suv = lux[0], seats = [];
  T.placePlayer(suv.g.position.x + 3, suv.g.position.z, 0); run(0.2);
  T.enterRide(suv, 1); run(0.3); seats.push(P.seat);
  for (let k = 0; k < 2; k++) { T.seatKey(); run(0.3); seats.push(P.seat); }
  T.seatKey(); run(0.3); seats.push(P.seat);
  T.rideKey(); run(0.5);
  check(T.seatCount(suv) === 4 && seats.join() === "1,2,3,1" && !P.ride && P.root.visible, `a Grand SUV seats four: you move through its passenger seats (${seats.join(" -> ")}) and get out (G)`);
}

// motorbikes; the phone brings you a ride
{
  const run = s => { for (let i = 0; i < s * 60; i++) frame(); }, wait = ms => new Promise(r => setTimeout(r, ms));
  if (P.vehicle) { T.exitVehicle(); run(2.5); }
  if (P.mil) { T.playAction(); run(1); P.mil = null; }
  const bikes = T.drivables.filter(v => v.kind === "bike");
  check(bikes.length >= 8, `${bikes.length} motorbikes parked round the map`);
  const b = bikes.find(v => /Roadster/.test(v.name)) ?? bikes[0], b0 = b.g.position.clone();
  T.placePlayer(b0.x + 2, b0.z, 0); run(0.3); T.enterVehicle(b); run(1.5);
  keys.clear(); keys.add("w"); run(3); keys.clear(); run(1);
  check(P.vehicle === b && b.g.position.distanceTo(b0) > 8, `you can ride a motorbike (${b.g.position.distanceTo(b0).toFixed(0)} m in 3 s)`);
  T.exitVehicle(); run(2.5);
  const A = T.AIRPORTS[0], spot = A.toW(-150, 20); T.placePlayer(spot.x, spot.z, 0); run(0.5);
  T.PHONE.call(0, 3); await wait(6300); run(0.5);
  check(T.drivables.some(v => v.kind === "bike" && v.g.position.distanceTo(P.root.position) < 22), "the phone: Mo's Motors brings you a motorbike");
  T.PHONE.call(1, 0); await wait(3300); run(1);
  check(!!T.heli.ferry && T.heli.g.position.distanceTo(P.root.position) > 60 && T.nearestInteraction()?.heli !== T.heli, `the phone: Skyway's pilot flies the helicopter in (${T.heli.g.position.distanceTo(P.root.position).toFixed(0)} m out)`);
  for (let i = 0; i < 60 * 30 && T.heli.ferry; i++) frame();
  check(T.heli.landed && !T.heli.ferry && !T.heli.pilot.g.visible && Math.abs(T.heli.g.position.y - T.terrainHeight(T.heli.g.position.x, T.heli.g.position.z)) < 0.6, "he sets it down, gets out and leaves it to you");
  check(T.heli.g.position.distanceTo(P.root.position) < 40, "the phone: Skyway Charters lands the helicopter beside you");
}
// the helicopter on water, on slopes and against a hillside; coming out of a turn
{
  const h = T.heli, run = s => { for (let i = 0; i < s * 60; i++) frame(); };
  T.placeHeli(h.home.x, h.home.z, h.homeYaw ?? h.yaw, 0); T.placePlayer(h.g.position.x - 3, h.g.position.z, 0); run(0.2); T.playAction(); run(1); h.rpm = h.n1 = 1;
  const put = (x, z, up, yaw) => { keys.clear(); T.placeHeli(x, z, yaw, up); h.rpm = h.n1 = 1; };
  const R = T.RIVER.lake; put(R.x, R.z, 14, 0); keys.add("shift"); run(9); keys.clear();
  check(P.heli === h && h.landed && Math.abs(h.g.position.y - T.waterLevelAt(R.x, R.z)) < 0.4, `it floats on Silver Lake (${(h.g.position.y - T.waterLevelAt(R.x, R.z)).toFixed(2)} m)`);
  T.playAction(); run(0.2); check(P.heli === h, "and you can't step out into deep water");
  let s0 = null; for (let x = -500; x < 500 && !s0; x += 20) for (let z = 700; z < 1300 && !s0; z += 20) { const g = T.terrainHeight(x, z), k = (T.terrainHeight(x, z + 3) - T.terrainHeight(x, z - 3)) / 6; if (k > 0.22 && k < 0.3 && [15, 30, 45].every(d => T.terrainHeight(x, z + d) > T.terrainHeight(x, z + d - 15) + 2) && !T.villageShells.some(q => q.bbox.distanceToPoint(V3(x, g, z)) < 60)) s0 = { x, z, k }; }
  put(s0.x, s0.z, 6, 0); keys.add("shift"); run(6); keys.clear(); run(1); const nose = V3(0, 0, 1.5).applyMatrix4((h.g.updateMatrixWorld(true), h.g.matrixWorld)), tail = V3(0, 0, -1.5).applyMatrix4(h.g.matrixWorld);
  check(h.landed && Math.abs((nose.y - tail.y) / 3 - s0.k) < 0.1, `on a slope it leans with the ground (${((nose.y - tail.y) / 3).toFixed(2)} for ${s0.k.toFixed(2)})`);
  put(s0.x, s0.z - 25, 3, 0); h.vel.set(0, 0, 18); h.landed = false; keys.add("w"); let slow = 99, stuck = 0; for (let i = 0; i < 150; i++) { frame(); slow = Math.min(slow, h.vel.length()); if (h.landed) stuck++; } keys.clear();
  check(!stuck && slow > 9, `brushing a hillside it climbs on over it (slowest ${slow.toFixed(0)} m/s, ${stuck} frames "landed")`);
  put(s0.x, s0.z, 120, 0); h.vel.set(0, 0, 34); keys.add("w"); keys.add("a"); run(3); const bank = h.roll; keys.delete("a"); run(1.6);
  check(bank < -0.4 && Math.abs(h.roll) < 0.2, `it rolls level soon after a turn (${bank.toFixed(2)} to ${h.roll.toFixed(2)} in 1.6 s)`);
  keys.clear(); T.exitHeli(true); T.placeHeli(h.home.x, h.home.z, h.homeYaw ?? h.yaw, 0); run(0.5);
}
// the bone desert and the new bridges: a drive over every one, the skeletons that get up at night
{
  const run = s => { for (let i = 0; i < s * 60; i++) frame(); };
  const car = T.drivables.find(v => v.kind === "car" && !v.police && !v.ai && !v.towing && !v.impounded && !v.trailer);
  check(T.SPANS.length >= 11 && ["Skeleton Gorge Bridge", "Silver River Bridge", "Northpoint Flyover", "Copper Flyover", "Pinecrest Flyover", "Crossway Flyover"].every(t => T.SPANS.some(s => s.title === t)), `${T.SPANS.length} new bridges and flyovers`);
  const traffic = process.env.QUICK ? [] : T.drivables.filter(v => v !== car && v.ai).map(v => { const o = [v, v.g.position.clone(), v.g.visible]; v.update = () => {}; v.g.visible = false; v.g.position.set(-5500, 0, -5500); return o; });      // (the road alone)
  for (const S of process.env.QUICK ? [] : T.SPANS.filter(S => !process.env.ONLY || S.title.includes(process.env.ONLY))) {      // (ONLY=Eagle: just those)
    // (the road it belongs to; a river's bridge knows its own, S.on. You keep to the right-hand lane, with a whole car)
    const on = S.on ?? T.SPANS.plan.find(q => S.road === q.name), all = on.pts, N = all.length, from = all.indexOf(S.pts[0]), mid = [], lane = S.hw > 10 ? 6 : S.hw > 5 ? 3.5 : 2;
    for (let j = from - 5; j < from + S.pts.length + 5; j++) if (on.closed || (j >= 0 && j < N)) mid.push(all[(j + N) % N]);
    const plan = mid.map((p, j) => { const u = mid[Math.max(0, j - 1)], v = mid[Math.min(mid.length - 1, j + 1)], l = Math.hypot(v.x - u.x, v.z - u.z) || 1; return { x: p.x - (v.z - u.z) / l * lane, y: p.y, z: p.z + (v.x - u.x) / l * lane }; }), i0 = 0, i1 = plan.length - 1, a = plan[0], b = plan[1];
    if (P.vehicle) { T.exitVehicle(); run(2); }
    T.repairVehicle(car); car.g.position.set(a.x, a.y + 0.6, a.z); T.initDrive(car, Math.atan2(b.x - a.x, b.z - a.z)); T.fitToGround(car); T.enterVehicle(car); car.drive.speed = 12; keys.clear();
    let i = i0, off = 0, jolt = 0, last = null, n = 0; const d0 = car.damage ?? 0;
    const len = plan.reduce((m, p, j) => m + (j ? Math.hypot(p.x - plan[j - 1].x, p.z - plan[j - 1].z) : 0), 0);
    for (; n < 60 * (30 + len / 12) && i < i1 - 1; n++) {
      const p = car.g.position; while (i < i1 - 1 && Math.hypot(plan[i].x - p.x, plan[i].z - p.z) < 9) i++;
      if (car.drive.speed > 17) keys.delete("w"); else keys.add("w");
      const yw = Math.atan2(plan[i].x - p.x, plan[i].z - p.z), e = Math.atan2(Math.sin(yw - car.drive.yaw), Math.cos(yw - car.drive.yaw)); keys[e > 0.03 ? "add" : "delete"]("a"); keys[e < -0.03 ? "add" : "delete"]("d");
      frame(); let k = i0, bd = 1e9; for (let j = i0; j <= i1; j++) { const d = Math.hypot(plan[j].x - p.x, plan[j].z - p.z); if (d < bd) { bd = d; k = j; } } const c = plan[k], side = j => { const o = plan[j]; if (!o) return 9; const dx = o.x - c.x, dz = o.z - c.z, f = Math.max(0, Math.min(1, ((p.x - c.x) * dx + (p.z - c.z) * dz) / (dx * dx + dz * dz || 1))); return Math.abs(p.y - c.y - (o.y - c.y) * f); }; off = Math.max(off, Math.min(side(k - 1), side(k + 1))); if (last != null) jolt = Math.max(jolt, Math.abs(p.y - last)); last = p.y; if ((car.damage ?? 0) > d0 + 0.01) break;
    }
    keys.clear(); const by = T.drivables.filter(v => v !== car && v.g.visible && !v.away).map(v => [v.g.position.distanceTo(car.g.position), v.name ?? v.kind]).sort((u, v) => u[0] - v[0])[0];
    check(i >= i1 - 1 && off < 0.9 && jolt < 0.12 && (car.damage ?? 0) <= d0 + 0.01, `drove the ${S.title}${S.on ? ` (${S.road.trim()})` : ""} in ${(n / 60).toFixed(0)} s (height within ${off.toFixed(2)} m of the road, biggest jolt ${jolt.toFixed(2)})${i < i1 - 1 ? `: hit something or stuck at (${car.g.position.x.toFixed(1)}, ${car.g.position.y.toFixed(1)}, ${car.g.position.z.toFixed(1)}), ${car.drive.speed.toFixed(1)} m/s, damage ${(car.damage ?? 0).toFixed(2)} from ${d0.toFixed(2)}, nearest vehicle ${by?.[1]} ${by?.[0].toFixed(1)} m` : ""}`);
  }
  for (const [v, p, vis] of traffic) { delete v.update; v.g.position.copy(p); v.g.visible = vis; }
  if (P.vehicle) { T.exitVehicle(); run(2); }
  const D = T.DES, w = T.desW(-60, -40); T.placePlayer(w.x, w.z, 0); T.setHour?.(23); const hp0 = T.PL.hp; run(12); const up = D.dead.filter(s => s.g.visible);
  check(D.count > 600 && up.length >= 3, `${D.count} sets of bones; after dark ${up.length} skeletons dig themselves out round you`);
  if (up.length) { T.WANT.peace = false; let hurt = false; for (let i = 0; i < 60 * 25 && !hurt; i++) { frame(); hurt = T.PL.hp < hp0 - 5; } T.WANT.peace = true; check(hurt, "they reach you and claw at you"); const s = D.dead.find(q => q.mode === "walk"); if (s) { for (let i = 0; i < 6; i++) T.damageBody(s, "skel", 0.5, V3(s.x, s.g.position.y + 1, s.z), V3(0, 0, 1), { byPlayer: true }); check(s.mode === "fall", "shot, one falls apart"); } }
  T.desertReset(); check(D.dead.every(s => !s.g.visible), "a restart puts the skeletons back under the sand"); T.setHour?.(11);
}

// the ridge tunnel: driving over the hill above it keeps you on the hill (you don't drop into the bore)
{
  const run = s => { for (let i = 0; i < s * 60; i++) frame(); };
  if (P.vehicle) { T.exitVehicle(); run(2.5); }
  const [a, b] = T.RIDGE.tunnel, q = T.RIDGE.P[(a + b) >> 1], top = T.tunnelTop(q.x, q.z);
  const car = T.drivables.find(v => v.kind === "car" && !v.police && v !== P.vehicle);
  T.placePlayer(q.x + 3, q.z, 0); run(0.3);
  car.g.position.set(q.x, top + 0.3, q.z); if (car.drive) car.drive.y = top + 0.3;
  T.enterVehicle(car); run(2); keys.clear(); keys.add("w"); run(2); keys.clear(); run(1);
  const p = car.g.position, top2 = T.tunnelTop(p.x, p.z) ?? T.terrainHeight(p.x, p.z);
  check(top != null && p.y > top2 - 2, `driving on the hill over the ridge tunnel keeps you on top (car ${p.y.toFixed(1)} m, hill ${top2.toFixed(1)} m, bore ${q.y.toFixed(1)} m)`);
  T.exitVehicle(); run(2.5);
}

// the river: a channel, swimming in it, stealing a boat (the pilot goes overboard) and driving it
{
  const run = s => { for (let i = 0; i < s * 60; i++) frame(); };
  if (P.vehicle) { T.exitVehicle(); run(2.5); }
  if (P.heli) { T.exitHeli?.(); run(1); }
  const mi = Math.floor(T.RIVER.S.length / 2), s = T.RIVER.S[mi], s1 = T.RIVER.S[mi + 1], tl = Math.hypot(s1.x - s.x, s1.z - s.z), nx = -(s1.z - s.z) / tl, nz = (s1.x - s.x) / tl;
  check(T.terrainHeight(s.x, s.z) < s.y - 3 && T.terrainHeight(s.x + nx * (s.w + 40), s.z + nz * (s.w + 40)) > s.y && T.terrainHeight(s.x - nx * (s.w + 40), s.z - nz * (s.w + 40)) > s.y, `the river runs in a channel (water ${s.y.toFixed(1)} m, bed ${T.terrainHeight(s.x, s.z).toFixed(1)} m)`);
  T.placePlayer(s.x, s.z, 0); run(2);
  check(P.swim && Math.abs(P.root.position.y - (s.y - 1.3)) < 1.3, `you swim in the river (at ${P.root.position.y.toFixed(1)} m, water ${s.y.toFixed(1)} m)`);
  const open = x => { const q = T.riverQ(x.g.position.x, x.g.position.z); return q && q.s === -1 && q.sd < -40; };   // out in the lake, room to drive
  const b = T.RIVER_BOATS.find(x => x.ai && x.kind === "speedboat" && open(x)) ?? T.RIVER_BOATS.find(x => x.ai && open(x)) ?? T.RIVER_BOATS.find(x => x.ai), p0 = b.g.position.clone();
  T.placePlayer(p0.x + 1, p0.z, 0); run(0.2); T.enterBoat(b); keys.clear(); keys.add("w"); run(3); keys.clear(); run(0.5);
  check(P.boat === b && !b.ai && b.g.position.distanceTo(p0) > 10, `you steal the ${b.name.toLowerCase()} and drive it ${b.g.position.distanceTo(p0).toFixed(0)} m (${T.RIVER_BOATS.length} boats on the river)`);
  T.playAction(); run(1.5);
  check(!P.boat, "you get out of the boat");
}

// the guns (tools/guns): every look builds sound, the kick, the cases, the marks and the blast come and go, looks change and are kept
{
  const { ARMS, FX, WPN, GUNS, PL, P } = T; let bad = [];
  for (const k in ARMS.LOOKS) ARMS.LOOKS[k].forEach((_, i) => {
    const g = ARMS.make(k, i), u = g.userData; let n = 0, nan = 0;
    g.traverse(o => { if (o.isMesh) for (const a of ["position", "normal", "aK"]) { const q = o.geometry.attributes[a]; if (a === "position") n += q.count / 3; for (let j = 0; j < q.array.length; j++) if (!Number.isFinite(q.array[j])) nan++; } });
    if (nan || n < 1500 || n > 20000 || !T.GUN_PICS[k + i] || !(u.muz.z > 0)) bad.push(`${k}${i} (${nan} bad numbers, ${Math.round(n)} triangles)`);
  });
  check(!bad.length, `all ${Object.values(ARMS.LOOKS).flat().length} gun looks build and have a picture ${bad.join(", ")}`);
  T.WANT.peace = true; T.placePlayer(1, 262, Math.PI); T.selectWeapon(3); Object.assign(PL.guns.rifle, { own: true, ammo: 200 }); T.selectWeapon(3); FX.clear();
  for (let i = 0; i < 20; i++) frame();
  PL.gunCool = 0; T.fireWeapon(); const kick = WPN.kz, v0 = WPN.kv; frame(); frame();
  check(kick > 0.01 && v0 > 0 && FX.live.length > 5 && FX.cases.length === 1, `a shot kicks, flashes and throws out its case (kick ${kick.toFixed(3)}, ${FX.live.length} particles, ${FX.cases.length} case)`);
  for (let i = 0; i < 240; i++) frame();
  check(WPN.kz < 0.001 && FX.live.length < 5 && FX.mesh.geometry.instanceCount < 10, `then all is still (kick ${WPN.kz.toFixed(4)}, ${FX.live.length} particles)`);
  const m = WPN.meshes["rifle" + T.lookOf("rifle")], h = P.bones && P.bones.RightHand.getWorldPosition(m.position.clone()).distanceTo(m.position);
  check(!P.bones || (m.visible && h < 0.16), `the hand is on the grip (${h?.toFixed(3)} m)`);
  T.boom(P.root.position.clone().add({ x: 25, y: 0, z: 0 }), 3.6, false); frame(); const n = FX.live.length; for (let i = 0; i < 420; i++) frame();
  check(n > 60 && FX.live.length < 5 && FX.shake < 0.01, `a blast goes up (${n} particles) and clears`);
  const a = T.lookOf("rifle"); T.changeLook("rifle"); frame(); const b = T.lookOf("rifle"), vis = Object.entries(WPN.meshes).filter(([, x]) => x.visible).map(([k]) => k); T.changeLook("rifle", -1);
  check(b !== a && vis.length === 1 && vis[0] === "rifle" + b && T.lookOf("rifle") === a, `the next look is the one in your hands (${vis})`);
  T.selectWeapon(0); frame();
}
// magazines and reloading, the cash on bodies, people far off through the scope (real-check.mjs)
(await import("./real-check.mjs")).realCheck(T, frame, s => { for (let i = 0; i < Math.round(s * 60); i++) frame(); }, check);

// glass: one shot bursts a side window (tempered: little cubes) and only cracks the windscreen (laminated); a repair
// puts it back. Building glass cracks at the first hit, breaks out at the second, and then you can shoot through.
{
  const run = s => { for (let i = 0; i < s * 60; i++) frame(); };
  const car = T.drivables.find(v => v.name === "Site car" && v !== P.vehicle); car.g.updateMatrixWorld(true);
  const m = car.g.matrixWorld, W = (x, y, z) => V3(x, y, z).applyMatrix4(m), D = (x, y, z) => V3(x, y, z).transformDirection(m);
  T.damageBody(car, "car", 0.01, W(-0.6, 1.2, -0.3), D(1, 0, 0), { boom: 0.4 }); run(0.6);
  const s1 = T.glassState(car), bits = T.GLASS.cubes.count;
  T.damageBody(car, "car", 0.01, W(0, 1.15, 0.45), D(0, 0, -1), { boom: 0.4 }); run(0.2);
  const s2 = T.glassState(car);
  check(s1.gone >= 1 && s1.gone < s1.total && bits > 20 && s2.gone === s1.gone && s2.cracked >= 1, `a shot bursts a side window into ${bits} bits (${s1.gone} of ${s1.total} panes gone); the windscreen only cracks (${s2.cracked} cracked)`);
  T.repairVehicle(car); const s3 = T.glassState(car);
  check(!car.glassGone && s3.gone === 0 && s3.cracked === 0, "a repair puts the glass back");
  const gm = T.buildings.flatMap(b => b.shellMeshes).find(T.isGlassMesh);
  if (gm) {
    const pn = T.panesOf(gm).list.reduce((a, b) => (b.area > a.area ? b : a)); gm.updateWorldMatrix(true, false);
    const c = gm.localToWorld(pn.c.clone()), n = pn.n.clone().transformDirection(gm.matrixWorld);
    T.glassStrike(gm, pn.tris[0], c, n, {}); const cracked = !pn.gone && pn.over.length === 1;
    T.glassStrike(gm, pn.tris[0], c, n, {}); run(1);
    check(cracked && pn.gone && !T.rayHit(c.x - n.x, c.y - n.y, c.z - n.z, n.x, n.y, n.z, 2, [gm]), "building glass cracks at the first hit, breaks out at the second, and then you can shoot through");
  } else check(false, "a building glass pane to test");
}

// the big trucks: the 18-wheeler (driving, the trailer following and swinging round a bend, unhitching, backing under
// its nose and hitching again, the trailer stopping at a car behind it), the dump truck tipping its gravel, the
// ultra-luxury saloon at the site, and putting it all back
{
  const run = s => { for (let i = 0; i < s * 60; i++) frame(); }, peace0 = T.WANT.peace;
  if (P.vehicle) { T.exitVehicle(); run(2.5); }
  if (P.mil) { T.playAction(); run(1); P.mil = null; }
  T.WANT.peace = true; T.clearWanted(true);
  const rigs = T.RIGS.filter(r => !r.haul), dumps = T.DUMPERS.filter(d => !d.haul), rig = rigs[0], trl = rig?.trailer, dump = dumps[0];      // (yours, not the freight firms')
  check(rigs.length === 1 && trl?.hooked && dumps.length === 1, "one big rig with its trailer hitched, and one dump truck");
  const saloon = T.drivables.find(v => v.name === "Ultra-Luxury Saloon" && Math.hypot(v.g.position.x + 10, v.g.position.z - 53) < 1);
  check(!!saloon, "an ultra-luxury saloon parked at the site");
  const pinGap = () => { const [kx, kz] = T.kingpinOf(rig), tp = trl.g.position; return Math.hypot(tp.x + trl.fwd.x * T.TRL.kp - kx, tp.z + trl.fwd.z * T.TRL.kp - kz); };
  const groundGap = () => trl.g.position.y - T.terrainHeight(trl.g.position.x, trl.g.position.z);
  check(pinGap() < 0.05 && Math.abs(groundGap()) < 0.6, `the trailer sits on the fifth wheel (gap ${pinGap().toFixed(2)} m, ${groundGap().toFixed(2)} m off the ground)`);
  console.log("    rig at", rig.g.position.x.toFixed(1), rig.g.position.z.toFixed(1), "trailer at", trl.g.position.x.toFixed(1), trl.g.position.z.toFixed(1), "pen", T.penetration(rig, rig.g.position.x, rig.g.position.z, rig.drive.yaw).toFixed(3));
  // drive it: forward down the lay-by, then a long left-hand bend
  T.placePlayer(rig.g.position.x + 2.5, rig.g.position.z + 1.5, 0); run(0.3);
  T.enterVehicle(rig); run(1.6);
  check(P.vehicle === rig, "you can get into the big rig");
  const r0 = rig.g.position.clone();
  keys.clear(); keys.add("w"); run(4);
  check(rig.g.position.distanceTo(r0) > 8 && pinGap() < 0.05, `it drives (${rig.g.position.distanceTo(r0).toFixed(1)} m) and the trailer follows (gap ${pinGap().toFixed(2)} m)`);
  let maxFold = 0;
  keys.add("a"); for (let i = 0; i < 240; i++) { frame(); maxFold = Math.max(maxFold, Math.abs(Math.atan2(Math.sin(rig.drive.yaw - trl.drive.yaw), Math.cos(rig.drive.yaw - trl.drive.yaw)))); }
  keys.clear(); keys.add("s"); run(2.5); keys.clear(); run(1.5);
  check(maxFold > 0.08 && maxFold <= T.TRAIL_MAX + 1e-6, `the trailer swings round on the bend (folded up to ${maxFold.toFixed(2)} rad)`);
  console.log("    rig speed", rig.drive.speed.toFixed(2), "at", rig.g.position.x.toFixed(1), rig.g.position.z.toFixed(1), "trailer speed", trl.drive.speed.toFixed(2));
  // back in the open lay-by (the trailer follows the jump straight behind): unhitch, pull away, line up again and hitch
  rig.g.position.set(-1, rig.g.position.y, 235.4); T.initDrive(rig, 0); T.fitToGround(rig); run(0.3);
  check(pinGap() < 0.05 && Math.abs(trl.drive.yaw) < 0.01, `a jump puts the trailer straight behind the rig (gap ${pinGap().toFixed(2)} m)`);
  T.toggleHitch(rig); run(0.2);
  check(!trl.hooked, "R unhitches the trailer");
  const t0 = trl.g.position.clone(), rs = rig.g.position.clone();
  keys.add("w"); run(2.5); keys.clear(); keys.add("s"); run(1.2); keys.clear(); run(1.5);
  check(trl.g.position.distanceTo(t0) < 0.01 && rig.g.position.distanceTo(rs) > 3, `the unhitched trailer stays put while the rig drives off (rig moved ${rig.g.position.distanceTo(rs).toFixed(1)} m)`);
  // backing straight under it stops just past the kingpin
  const ty0 = trl.drive.yaw;
  rig.g.position.set(t0.x + Math.sin(ty0) * (T.TRL.kp + 6), rig.g.position.y, t0.z + Math.cos(ty0) * (T.TRL.kp + 6)); T.initDrive(rig, ty0); T.fitToGround(rig); run(0.2);
  keys.add("s"); run(5); keys.clear(); run(1);
  { const [px, pz] = T.kingpinOf(rig), al = (px - t0.x) * trl.fwd.x + (pz - t0.z) * trl.fwd.z;
    check(al > T.TRL.kp - 1.0 && al < T.TRL.kp + 1.2, `reversing straight back slides the fifth wheel under its nose and stops there (kingpin ${(al - T.TRL.kp).toFixed(2)} m from the trailer's)`); }
  const ty = trl.drive.yaw, kx = t0.x + Math.sin(ty) * T.TRL.kp, kz = t0.z + Math.cos(ty) * T.TRL.kp;
  rig.g.position.set(kx - Math.sin(ty) * (T.RIG.kz - 0.5), rig.g.position.y, kz - Math.cos(ty) * (T.RIG.kz - 0.5)); T.initDrive(rig, ty); T.fitToGround(rig); run(0.2);
  T.toggleHitch(rig); run(0.3);
  check(trl.hooked && pinGap() < 0.05, `R hitches it again with the fifth wheel under its nose (gap ${pinGap().toFixed(2)} m)`);
  // the trailer counts in collisions: a car parked across its path stops the rig backing into it
  const car = T.parked.find(v => v.kind === "car" && !v.police && v !== saloon);
  const back = trl.g.position.clone().addScaledVector(trl.fwd, -T.TRL.L / 2 - 2.2);
  const cp = car.g.position.clone(), cy = car.drive.yaw;
  car.g.position.set(back.x, car.g.position.y, back.z); T.initDrive(car, trl.drive.yaw + Math.PI / 2); T.fitToGround(car); run(0.1);
  keys.add("s"); run(3.5); keys.clear(); run(0.5);
  const carDist = car.g.position.distanceTo(trl.g.position.clone().addScaledVector(trl.fwd, -T.TRL.L / 2));
  check(carDist > 0.6, `backing up, the trailer stops at a car behind it (${carDist.toFixed(2)} m from its tail to the car's middle)`);
  car.g.position.copy(cp); T.initDrive(car, cy); T.fitToGround(car);
  T.exitVehicle(); run(2.5);
  check(!P.vehicle, "you get out of the rig");
  // the dump truck: tip the bed, the gravel slides out, lower it again
  T.placePlayer(dump.g.position.x + 2.5, dump.g.position.z + 1.5, 0); run(0.3);
  T.enterVehicle(dump); run(1.6);
  check(P.vehicle === dump, "you can get into the dump truck");
  T.toggleDumpBed(dump); run(4.5);
  check(dump.dump.a > 0.9 && !dump.dump.load.visible && T.PILES.length === 1, `R tips the bed (${dump.dump.a.toFixed(2)} rad) and the gravel slides out into a heap`);
  const pile = T.PILES[0].position, behind = (pile.x - dump.g.position.x) * dump.fwd.x + (pile.z - dump.g.position.z) * dump.fwd.z;
  check(behind < -4.5, `the heap is behind the truck (${behind.toFixed(1)} m)`);
  T.toggleDumpBed(dump); run(5);
  check(dump.dump.a === 0 && dump.dump.load.visible, "R lowers it, and it's loaded again");
  T.exitVehicle(); run(2.5);
  // going down puts them back: the rig in its lay-by with the trailer hitched
  T.toggleHitch(rig);
  T.restoreVehicles(); run(0.5);
  check(Math.hypot(rig.g.position.x + 1, rig.g.position.z - 235.4) < 0.5 && trl.hooked && pinGap() < 0.05, "restoring puts the rig back in its lay-by, trailer hitched");
  T.WANT.peace = peace0;
}

{ // the game menu: Pause holds everything still, Continue (Esc) picks up where it stopped, Restart starts a new game
  const wait = ms => new Promise(r => setTimeout(r, ms)), run = s => { for (let i = 0; i < s * 60; i++) frame(); };
  const peace0 = T.WANT.peace;
  if (!P.active) T.startPlay();
  run(0.2);
  check(T.GAME.state === "play", `the game is running (${T.GAME.state})`);
  // things a restart must undo: a car moved and dented, money, a hurt player, a gun, stars
  const car = T.parked.find(v => v.home0 && !v.big && !v.police && v !== P.vehicle);
  car.g.position.x += 25; car.damage = 0.3;
  T.PL.cash += 4321; T.PL.hp = 40; T.PL.guns.smg.own = true; T.PL.guns.smg.ammo = 99; T.WANT.level = 2;
  T.pauseGame();
  const p0 = P.root.position.clone(), t0 = T.clock.elapsedTime, h0 = T.getHour(), v0 = T.vehicles.map(v => v.g.position.clone());
  T.keys.add("w");
  run(2);                                                    // two seconds of frames while paused
  const still = T.vehicles.every((v, i) => v.g.position.distanceTo(v0[i]) === 0);
  check(T.GAME.state === "paused" && T.GAME.menu === "paused" && P.root.position.distanceTo(p0) === 0 && T.getHour() === h0 && still,
    "paused: the menu is up, nothing moves and the clock stands still");
  T.keys.clear();
  T.menuKey({ key: "Escape", repeat: false, preventDefault() {} });
  frame();
  check(T.GAME.state === "play" && T.GAME.menu === null && T.clock.elapsedTime - t0 < 0.1,
    `Esc continues, and the paused time never happened (${(T.clock.elapsedTime - t0).toFixed(3)} s on the clock)`);
  run(1);
  check(T.getHour() > h0, "after Continue the world runs again");
  T.pauseGame(); T.showMenu("confirm");
  T.menuKey({ key: "Escape", repeat: false, preventDefault() {} });
  check(T.GAME.state === "paused" && T.GAME.menu === "paused", "Esc backs out of the restart question to the pause menu");
  T.restartGame(); await wait(320); run(0.5);
  const s = T.SPAWN, pp = P.root.position;
  check(T.GAME.state === "play" && P.active && Math.hypot(pp.x - s.x, pp.z - s.z) < 1.5, `Restart starts a new game at the start spot (you're at ${pp.x.toFixed(1)}, ${pp.z.toFixed(1)})`);
  check(T.PL.cash === T.START.cash && T.PL.hp === T.PL.max && !T.PL.guns.smg.own && T.PL.guns.pistol.ammo === T.START.guns.pistol.ammo && !T.WANT.level,
    `... with the starting money ($${T.PL.cash}), full health, the guns you started with and no stars`);
  check(Math.hypot(car.g.position.x - car.home0.x, car.g.position.z - car.home0.z) < 1 && !(car.damage > 0), "... and the moved, dented car back in its bay, repaired");
  check(Math.abs(T.getHour() - T.START.hour) < 0.05, `... at ${T.START.hour}:00 in the morning`);
  T.WANT.peace = peace0;
}

// the adventure: all the clues one after the other, Bunker Zero, the Guardian and the diamond (quest-check.mjs; quest-only.mjs runs just this)
{ T.questReset(); T.PL.cash = 500; for (const k in T.PL.guns) if (k !== "none") Object.assign(T.PL.guns[k], { own: false, ammo: 0 }); await (await import("./quest-check.mjs")).questCheck(T, frame, check); }

{ // the simple figures are only puppets: whatever has happened since the start, no camera may ever draw a part of one
  frame();
  let parts = 0, drawn = 0; for (const f of T.HUMAN_FIGS) f.g.traverse(o => { if (o.isMesh) { parts++; if (o.layers.mask) drawn++; } });
  check(parts > 2000 && !drawn, `no simple figure is ever drawn, realistic people stand in for all of them (${T.HUMAN_FIGS.length} figures, ${parts} parts, ${drawn} drawable)`);
  const kinds = new Set(T.HUMAN_FIGS.map(f => f.kind)), cars = T.policeUnits.filter(u => u.car.crew2);
  check([...kinds].every(k => T.NPC_MODELS[k]) && cars.length && cars.every(u => T.HUMAN_FIGS.filter(f => { for (let o = f.g; o; o = o.parent) if (o === u.car.g) return true; return false; }).length >= 2),
    `every kind of person has a realistic model (${[...kinds].join(", ")}), and both officers in a patrol car are people`);
}

{ // the matrix shortcut (updateMatrix only rebuilds what changed): after all of the above, every world matrix still matches
  T.VIEWCUT.on = false; frame(); frame();      // (far vehicles are skipped while drawing: not in these frames)
  const M = new T.THREE.Matrix4(); let bad = 0, n = 0;
  const off = o => { for (let q = o; q; q = q.parent) if (!q.visible && q.children.length) return true; return false; };      // (a hidden group catches up when it is shown)
  T.scene.traverse(o => { if (!o.matrixAutoUpdate || off(o)) return; n++; M.compose(o.position, o.quaternion, o.scale); if (o.parent) M.premultiply(o.parent.matrixWorld);
    for (let i = 0; i < 16; i++) if (Math.abs(M.elements[i] - o.matrixWorld.elements[i]) > 1e-6) { bad++; break; } });
  check(!bad, `every world matrix matches its object's position, rotation, scale and parent (${n} objects, ${bad} stale)`);
}

console.error = origError;
if (errors.length) { console.log(`\n${errors.length} console errors, first:`); console.log(errors[0]); }
console.log(fails ? `\n${fails} check(s) failed` : "\nall checks passed");
process.exit(fails || errors.length ? 1 : 0);
