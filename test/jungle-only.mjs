// The Lost Jungle, and the shapes joined for speed (about two minutes):   node jungle-only.mjs [page.html]      (PART=way or PART=rest: one half)
import { readFileSync, writeFileSync } from "node:fs";
const t = readFileSync(new URL("./cockpit-only.mjs", import.meta.url), "utf8"), a = t.indexOf("\n  var { cockpitCheck"), b = t.lastIndexOf("console.log(errors.length ?");
const names = "JUNGLE, LEAN, GROVE, CINE, AQUA, MAPX, THREE, scene, animals, villageHomes, terrainHeight, P, PL, WANT, keys, placePlayer, nearestInteraction, resetWorld,";
const code = t.slice(0, a) + "\n(await import(\"./jungle-check.mjs\")).jungleCheck(T, frame, check);\n" + t.slice(b);
writeFileSync(new URL(`./jungle-run${process.env.PART ?? ""}.generated.mjs`, import.meta.url), code.split("cockpit.generated.mjs").join(`jungle-page${process.env.PART ?? ""}.generated.mjs`).replace("globalThis.__T = {", "globalThis.__T = { " + names));
await import(`./jungle-run${process.env.PART ?? ""}.generated.mjs`);
