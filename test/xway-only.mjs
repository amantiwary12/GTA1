// just the Hillcrest Expressway checks from run-test.mjs (quick):   node xway-only.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, "..", process.env.PAGE ?? "factory3d.html"), "utf8");
let code = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].pop()[1];
code = 'import "./stubs.mjs";\n' + code.replace("new THREE.WebGLRenderer(", "globalThis.__makeRenderer(");
code += `\nglobalThis.__T = { RIDGE, tunnelTop, glassState, glassStrike, panesOf, isGlassMesh, GLASS, buildings, rayHit, terrainHeight0, PADS, CAVE, RIVER, RIVER_BOATS, enterBoat, riverQ, waterLevelAt, damageBody, repairVehicle, CORPSES, PHONE, AIRPORTS, AIRSEC, JSPEC, resetUnit, MIL_SITES, CAMP, ANNEX, HIDE, siteAt, aimOdds, losTo, inHideout, SEA, edgeD, WORLD, TROADS, deepWaterAt, scene, villagers, npcBodies, killNPC, canDriveBy, enterVehicle, exitVehicle, vehicles, heli, pboat, restoreVehicles, chaseCounts, updateChaseHUD, chaseEl, parked, towQueue, incidents, walkers, goToTown, TOWNS, milUnits, GUNS, WPN, selectWeapon, fireWeapon, moneyInteraction, startRob, ARMOURY, BASE_GRACE, toughness, HWY, addCash, townFolk, openShop, closeShop, SHOPUI, armedView, MAPX, routeTo, BARRIERS, restoreBase, milSoldiers, milTurrets, resetUnit, toggleBigMap, setWaypoint, THREE, P, keys, startPlay, villageHomes, villageDoors, homeAt, VC, camera, terrainHeight, groundUnder, shellsNear,
  heli, placeHeli, exitHeli, playAction, stepSurface, nearestInteraction, startEscape, ESC, boat, jail, JAIL, jailGates, LAKE, JR, JR_DENSE, JR_START, JR_END, jw,
  deepWaterAt, pboat, boatWater, cagePrisoners, CAGE, WORLD_LIMIT, MAP_HALF, yardPrisoners, YARD,
  BASE, MIL_ROAD, mw, milUnits, milFlights, milPatrols, milTargets, milShots, milSilos, milGate, milChute, enterUnit, launchSilo, postsNear, besideCar,
  TOWNS, TROADS, CAVE_RINGS, LAB, LABX, LAVA, VOLC, lavaAt, UG_BOX, undergroundAt, townFolk, labFolk, drivables, fireShot, clockFace,
  WANT, PL, ARMY, crime, clearWanted, hurtPlayer, rideKey, rideCandidate, enterRide, exitRide, policeUnits, fireGun, PICKUPS, onFootNow, inBaseAt, moveOK, bodyClear, wayClear, postsNear,
  CLUB, clubLocal, clubWorld, DECKS, deckY, canalAt, CANAL, LADDERS, startClimb, ladderNear, initDrive, fitToGround, enterVehicle, exitVehicle, groundPose, placePlayer, villageShells, milBeams, PARL, PARL_ROAD, drivables, mapPlaces, enterRide, exitRide, seatKey, seatCount, seatTaken, rideKey,
  RIGS, DUMPERS, toggleHitch, toggleDumpBed, PILES, TRL, RIG, TRAIL_MAX, penetration, kingpinOf, CAR_STYLES,
  GAME, GOTO, XWAY, pauseGame, resumeGame, restartGame, showMenu, menuKey, START, SPAWN, clock, getHour: () => dayHour };\n`;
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
P.alwaysRun = true;                       // (W runs: the walks below were timed at running pace; the gait checks are further down)
let fails = 0;
const check = (ok, what) => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"} ${what}`); return ok; };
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


console.log(errors.length ? "errors: " + errors.slice(0, 5).join(" | ") : "no errors");
process.exit(fails || errors.length ? 1 : 0);
