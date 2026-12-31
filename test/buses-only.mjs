// just the bus stand and its buses' lines over the map:   node buses-only.mjs [page.html]   (PART=lines, PART=stand, PART=air or PART=job)
import { readFileSync, writeFileSync } from "node:fs";
const t = readFileSync(new URL("./cockpit-only.mjs", import.meta.url), "utf8"), a = t.indexOf("\n  var { cockpitCheck"), b = t.lastIndexOf("console.log(errors.length ?"), tag = process.env.PART ?? "";
const names = "RUDE, VOICE, FLOW, scene, terrainHeight0, riverQ, RIVER, edgeD, RIVER_BOATS, enterBoat, updateBoatBody, BUSSTAND, BUS, BUSJOB, WX, COACH, TROADS, groundPose, RIVERS, TRAFFIC, playerPos, WILDCOPS, JUNGLE, DES, GAME, clearWanted, policeUnits, WORLD, PADS, TOWNS, SPANS, GUNSTORES, VOLC, JR, MIL_ROAD, SEA, FAR, villageShells, AIRPORTS, PARL, FAR, OUTER, HGRID, CITIES, rideKey, FREIGHT, groundUnder, terrainHeight, deckY, deepWaterAt, waterLevelAt, drivables, enterVehicle, exitVehicle, P, PL, WANT, keys, placePlayer, rectOverlap, vHalfW, camera, setHour: h => (dayHour = h),";
const code = t.slice(0, a) + "\n(await import(process.env.CHECK ?? \"./buses-check.mjs\")).busesCheck(T, frame, check);\n" + t.slice(b);
writeFileSync(new URL(`./buses-run${tag}.generated.mjs`, import.meta.url), code.split("cockpit.generated.mjs").join(`buses-page${tag}.generated.mjs`).replace("globalThis.__T = {", "globalThis.__T = { " + names));
await import(`./buses-run${tag}.generated.mjs`);
