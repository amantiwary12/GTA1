// Ships and Meridian Port:   node sea-only.mjs [page.html]      (a minute and a half; the checks are in sea-check.mjs)
import { readFileSync, writeFileSync } from "node:fs";
const t = readFileSync(new URL("./cockpit-only.mjs", import.meta.url), "utf8"), a = t.indexOf("\n  var { cockpitCheck"), b = t.lastIndexOf("console.log(errors.length ?");
const names = "SHIPS, PORT, RIVER_BOATS, SEA, P, keys, exitBoat, nearestInteraction, playAction, placePlayer, terrainHeight, groundUnder, groundPose, deckY, waterLevelAt, TROADS, OUTER, GOTO, ", G = process.env.TAG ?? "";
const code = t.slice(0, a) + "\nawait (await import(\"./sea-check.mjs\")).seaCheck(T, frame, check);\n" + t.slice(b);
writeFileSync(new URL(`./sea-run${G}.generated.mjs`, import.meta.url), code.split("cockpit.generated.mjs").join(`sea-page${G}.generated.mjs`).replace("globalThis.__T = {", "globalThis.__T = { " + names));
await import(`./sea-run${G}.generated.mjs`);
