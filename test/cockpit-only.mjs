// just the aircraft: the view inside every kind, a landing, the airport planes taking off:   node cockpit-only.mjs [page.html, default factory3d.html]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, "..", process.argv[2] ?? "factory3d.html"), "utf8");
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
writeFileSync(join(here, "cockpit.generated.mjs"), code);
if (process.env.GEN_ONLY) process.exit(0);                 // (just write cockpit.generated.mjs)

const errors = [];
const origError = console.error;
console.error = (...a) => { errors.push(a.map(String).join(" ")); };
console.warn = () => {};
try {
  await import(pathToFileURL(join(here, "cockpit.generated.mjs")).href);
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

  var { cockpitCheck, landingCheck } = await import("./cockpit-check.mjs");
  cockpitCheck(T, frame, check);
// a landing, and every kind of airport plane taking off (as in run-test.mjs, without the parachute rides)
{
  landingCheck(T, frame, check); { const u = P.mil; P.mil = null; P.root.visible = true; if (u) T.resetUnit(u); }
  const A = T.AIRPORTS[0], civ = T.milUnits.filter(u => u.civil && u.type === "jet"), kinds = [...new Set(civ.map(u => u.jet))], bad = [];
  for (const k of kinds) {
    const u = civ.find(u => u.jet === k), p = u.g.position, s0 = A.toW(A.runway.x0 + 20, A.runway.z);
    p.copy(s0); u.yaw = A.rot + Math.PI / 2; u.speed = 0; u.thr = 0; u.ground = true; T.enterUnit(u);
    keys.clear(); keys.add("w"); let i = 0;
    for (; i < 60 * 40 && u.ground && P.mil === u; i++) { if (u.speed > T.JSPEC[k].vr + 3) keys.add(" "); frame(); }
    for (let j = 0; j < 240; j++) frame(); keys.clear();
    const what = u.name + " (alt " + (p.y - A.y).toFixed(0) + " m, " + u.speed.toFixed(0) + " m/s, off the ground after " + (i / 60).toFixed(0) + " s)";
    if (P.mil !== u || u.ground || p.y < A.y + 12) bad.push(what); else console.log("     " + what);
    P.mil = null; P.root.visible = true; u.downT = 0; u.dmg = 0; T.resetUnit(u); u.g.visible = true;
  }
  check(!bad.length && kinds.length === 12, kinds.length + " kinds of airport plane take off from the runway of Southgate" + (bad.length ? " -- " + bad.join("; ") : ""));
}
console.log(errors.length ? "errors: " + errors.slice(0, 5).join(" | ") : "no errors");
process.exit(fails || errors.length ? 1 : 0);
