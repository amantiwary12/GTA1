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
const html = readFileSync(join(here, "..", "factory3d.html"), "utf8");
let code = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].pop()[1];
code = 'import "./stubs.mjs";\n' + code.replace("new THREE.WebGLRenderer(", "globalThis.__makeRenderer(");
// hand the test what it needs from inside the module
code += `\nglobalThis.__T = { RIDGE, tunnelTop, glassState, glassStrike, panesOf, isGlassMesh, GLASS, buildings, rayHit, terrainHeight0, PADS, CAVE, RIVER, RIVER_BOATS, enterBoat, riverQ, waterLevelAt, damageBody, repairVehicle, CORPSES, PHONE, AIRPORTS, AIRSEC, JSPEC, resetUnit, MIL_SITES, CAMP, ANNEX, HIDE, siteAt, aimOdds, losTo, inHideout, SEA, edgeD, WORLD, TROADS, deepWaterAt, scene, villagers, npcBodies, killNPC, canDriveBy, enterVehicle, exitVehicle, vehicles, heli, pboat, restoreVehicles, chaseCounts, updateChaseHUD, chaseEl, parked, towQueue, incidents, walkers, goToTown, TOWNS, milUnits, GUNS, WPN, selectWeapon, fireWeapon, moneyInteraction, startRob, ARMOURY, BASE_GRACE, toughness, HWY, addCash, townFolk, openShop, closeShop, SHOPUI, armedView, MAPX, routeTo, BARRIERS, restoreBase, milSoldiers, milTurrets, resetUnit, toggleBigMap, setWaypoint, THREE, P, keys, startPlay, villageHomes, villageDoors, homeAt, VC, camera, terrainHeight, groundUnder, shellsNear,
  heli, placeHeli, exitHeli, playAction, nearestInteraction, startEscape, ESC, boat, jail, JAIL, jailGates, LAKE, JR, JR_DENSE, JR_START, JR_END, jw,
  deepWaterAt, pboat, boatWater, cagePrisoners, CAGE, WORLD_LIMIT, MAP_HALF, yardPrisoners, YARD,
  BASE, MIL_ROAD, mw, milUnits, milFlights, milPatrols, milTargets, milShots, milSilos, milGate, milChute, enterUnit, launchSilo, postsNear, besideCar,
  TOWNS, TROADS, CAVE_RINGS, LAB, LABX, LAVA, VOLC, lavaAt, UG_BOX, undergroundAt, townFolk, labFolk, drivables, fireShot, clockFace,
  WANT, PL, ARMY, crime, clearWanted, hurtPlayer, rideKey, rideCandidate, enterRide, exitRide, policeUnits, fireGun, PICKUPS, onFootNow, inBaseAt, moveOK, bodyClear, wayClear, postsNear,
  CLUB, clubLocal, clubWorld, DECKS, deckY, canalAt, CANAL, LADDERS, startClimb, ladderNear, initDrive, fitToGround, enterVehicle, exitVehicle, groundPose, placePlayer, villageShells, milBeams, PARL, PARL_ROAD, drivables, mapPlaces, enterRide, exitRide, seatKey, seatCount, seatTaken, rideKey };\n`;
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

const { P, keys } = T, V3 = (x, y, z) => new T.THREE.Vector3(x, y, z);
// walk from `from` toward `to` (world xz) for `secs`; returns where the player ended up
function walk(from, to, secs) {
  P.root.position.set(from.x, T.groundUnder(from.x, T.terrainHeight(from.x, from.z) + 3, from.z), from.z);
  P.vel.set(0, 0, 0); P.vy = 0; P.grounded = true;
  const dx = to.x - from.x, dz = to.z - from.z;
  P.camYaw = Math.atan2(-dx, -dz); P.dragAt = 1e9;         // camera behind: "W" walks toward the target
  keys.clear(); keys.add("w");
  for (let i = 0; i < secs * 60; i++) {
    const p = P.root.position, rx = to.x - p.x, rz = to.z - p.z;
    if (Math.hypot(rx, rz) < 0.3) break;
    P.camYaw = Math.atan2(-rx, -rz); P.dragAt = 1e9;
    frame();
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
  const capMesh = h.cap.children.find(m => m.isMesh), roofShown = !!capMesh && capMesh.visible && capMesh.layers.isEnabled(0);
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
const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"} ${what}`); return ok; };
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

console.error = origError;
if (errors.length) { console.log(`\n${errors.length} console errors, first:`); console.log(errors[0]); }
console.log(fails ? `\n${fails} check(s) failed` : "\nall checks passed");
process.exit(fails || errors.length ? 1 : 0);
