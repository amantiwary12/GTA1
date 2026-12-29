// The body-camera view, the drone and team against team:   node fpv-only.mjs [page.html]      (about a minute; the checks are in fpv-check.mjs)
import { readFileSync, writeFileSync } from "node:fs";
const t = readFileSync(new URL("./cockpit-only.mjs", import.meta.url), "utf8"), a = t.indexOf("\n  var { cockpitCheck"), b = t.lastIndexOf("console.log(errors.length ?");
const names = "FPV, DM, dmNet, dmShows, dmHome, NET, netOn, netState, PL, WPN, GUNS, selectWeapon, giveGun, P, keys, camera, playAction, placePlayer, terrainHeight, parked, milShots, clock, ", G = process.env.TAG ?? "";
const code = t.slice(0, a) + "\nawait (await import(\"./fpv-check.mjs\")).fpvCheck(T, frame, check);\n" + t.slice(b);
writeFileSync(new URL(`./fpv-run${G}.generated.mjs`, import.meta.url), code.split("cockpit.generated.mjs").join(`fpv-page${G}.generated.mjs`).replace("globalThis.__T = {", "globalThis.__T = { " + names));
await import(`./fpv-run${G}.generated.mjs`);
