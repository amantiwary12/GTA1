// just the cities' life (traffic, people, offices):   node life-only.mjs [page.html]   (PART=cars or PART=people)

import { readFileSync, writeFileSync } from "node:fs";
const t = readFileSync(new URL("./cockpit-only.mjs", import.meta.url), "utf8"), a = t.indexOf("\n  var { cockpitCheck"), b = t.lastIndexOf("console.log(errors.length ?");
const names = `BUS, rideKey, LIFE, VOICE, clearWanted, TRAFFIC, WPN, rectOverlap, CITIES, OUTER, routeTo, groundUnder, THREE, WORLD, TROADS, terrainHeight, drivables, initDrive, fitToGround, enterVehicle, exitVehicle, P, PL, WANT, keys, placePlayer, townFolk, GOTO, nearestInteraction, nearestGuns, SEA, deckY, playAction, terrainHeight, MAP_HALF, setHour: h => (dayHour = h),`;
const code = t.slice(0, a) + "\n(await import(\"./life-check.mjs\")).lifeCheck(T, frame, check);\n" + t.slice(b);
writeFileSync(new URL(`./life-run${process.env.TAG ?? ""}.generated.mjs`, import.meta.url), code.split("cockpit.generated.mjs").join(`life-page${process.env.TAG ?? ""}.generated.mjs`).replace("globalThis.__T = {", "globalThis.__T = { " + names));
await import(`./life-run${process.env.TAG ?? ""}.generated.mjs`);
