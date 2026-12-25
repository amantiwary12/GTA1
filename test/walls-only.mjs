// invisible walls, over the whole map (about a minute):   node walls-only.mjs [page.html]
// every solid post must have something you can see standing there, at the height it blocks you
import { readFileSync, writeFileSync } from "node:fs";
const t = readFileSync(new URL("./cockpit-only.mjs", import.meta.url), "utf8"), a = t.indexOf("\n  var { cockpitCheck"), b = t.lastIndexOf("console.log(errors.length ?");
const names = `POST_GRID, postsNear, villageShells, THREE, scene, terrainHeight, WORLD, TREES, MAP_HALF, vehicleBlocked, drivables, DES, desertReset, ${/tools\/desert.*monsters|DESERT MONSTERS/.test(readFileSync(new URL('../' + (process.argv[2] ?? 'factory3d.html'), import.meta.url), 'utf8')) ? 'MON,' : ''} playerPos, desEdge, SPANS, FAR, vehicleCircles, bodyPen, deepWaterAt, townRoadD, townEdge, TOWNS, rayHit, shellsNear, P, PL, WANT, keys, placePlayer, enterVehicle, exitVehicle, updateDriving, fitToGround,`;
const code = t.slice(0, a) + "\n(await import(\"./walls-check.mjs\")).wallsCheck(T, frame, check);\n(await import(\"./drive-check.mjs\")).driveCheck(T, frame, check);\n" + t.slice(b);
writeFileSync(new URL(`./walls-run${process.env.TAG ?? ""}.generated.mjs`, import.meta.url), code.split("cockpit.generated.mjs").join(`walls-page${process.env.TAG ?? ""}.generated.mjs`).replace("globalThis.__T = {", "globalThis.__T = { " + names));
await import(`./walls-run${process.env.TAG ?? ""}.generated.mjs`);
