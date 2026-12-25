// just the ground: does what you see lie where you stand?   node ground-only.mjs [page.html]

import { readFileSync, writeFileSync } from "node:fs";
const t = readFileSync(new URL("./cockpit-only.mjs", import.meta.url), "utf8"), a = t.indexOf("\n  var { cockpitCheck"), b = t.lastIndexOf("console.log(errors.length ?");
const names = `setHour: h => (dayHour = h), TROADS, LOTS, deckY, terrain, get split() { return typeof WORLD_SPLIT > \"t\" ? 0 : WORLD_SPLIT; }, damageBody, desW, initDrive, desertReset, warBodies, POST_GRID, postsNear, villageShells, THREE, scene, terrainHeight, WORLD, TREES, MAP_HALF, vehicleBlocked, drivables, DES, ${/tools\/desert.*monsters|DESERT MONSTERS/.test(readFileSync(new URL('../' + (process.argv[2] ?? 'factory3d.html'), import.meta.url), 'utf8')) ? 'MON,' : ''} playerPos, desEdge, SPANS, FAR, vehicleCircles, bodyPen, deepWaterAt, townRoadD, townEdge, TOWNS, rayHit, shellsNear, P, PL, WANT, keys, placePlayer, enterVehicle, exitVehicle, updateDriving, fitToGround,`;
const code = t.slice(0, a) + "\n(await import(\"./ground-check.mjs\")).groundCheck(T, check);\n" + t.slice(b);
writeFileSync(new URL(`./gnd-run${process.env.TAG ?? ""}.generated.mjs`, import.meta.url), code.split("cockpit.generated.mjs").join(`gnd-page${process.env.TAG ?? ""}.generated.mjs`).replace("globalThis.__T = {", "globalThis.__T = { " + names));
await import(`./gnd-run${process.env.TAG ?? ""}.generated.mjs`);
