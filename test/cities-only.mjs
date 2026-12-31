// just the bigger world's cities, villages and factories:   node cities-only.mjs [page.html]   (PART=roads for the roads, the GPS and the bridge, PART=doors for the rooms, PART=floors for the floors above, SHARD=0/3..2/3 a third of them)

import { readFileSync, writeFileSync } from "node:fs";
const t = readFileSync(new URL("./cockpit-only.mjs", import.meta.url), "utf8"), a = t.indexOf("\n  var { cockpitCheck"), b = t.lastIndexOf("console.log(errors.length ?");
const names = `RIVERS, TRAFFIC, BUS, FLOORS, LIFT, CITIES, OUTER, routeTo, groundUnder, THREE, WORLD, TROADS, terrainHeight, drivables, initDrive, fitToGround, enterVehicle, exitVehicle, P, PL, WANT, keys, placePlayer, townFolk, GOTO, nearestInteraction, nearestGuns, SEA, deckY, playAction, terrainHeight, MAP_HALF, setHour: h => (dayHour = h),`;
const code = t.slice(0, a) + "\n(await import(\"./cities-check.mjs\")).citiesCheck(T, frame, check);\n" + t.slice(b);
writeFileSync(new URL(`./city-run${process.env.TAG ?? ""}.generated.mjs`, import.meta.url), code.split("cockpit.generated.mjs").join(`city-page${process.env.TAG ?? ""}.generated.mjs`).replace("globalThis.__T = {", "globalThis.__T = { " + names));
await import(`./city-run${process.env.TAG ?? ""}.generated.mjs`);
