// just the magazines and reloading, the cash on bodies and the scope's reach (about a minute):   node real-only.mjs [page.html, default factory3d.html]
import { readFileSync, writeFileSync } from "node:fs";
const t = readFileSync(new URL("./cockpit-only.mjs", import.meta.url), "utf8"), a = t.indexOf("\n  var { cockpitCheck"), b = t.lastIndexOf("console.log(errors.length ?");
const names = "P, PL, WPN, GUNS, WANT, MAGS, RL, SCOPE, TOWNS, townFolk, walkers, startReload, fireWeapon, selectWeapon, hitPerson, killNPC, npcBodies, crosshairPoint, nearestInteraction, placePlayer, terrainHeight, exitVehicle, cycleWeapon, zoneAt, damageBody, camera,";
const code = t.slice(0, a) + "\n(await import(\"./real-check.mjs\")).realCheck(T, frame, s => { for (let i = 0; i < Math.round(s * 60); i++) frame(); }, check);\n" + t.slice(b);
writeFileSync(new URL("./real-run.generated.mjs", import.meta.url), code.split("cockpit.generated.mjs").join("real-page.generated.mjs").replace("globalThis.__T = {", "globalThis.__T = { " + names));
await import("./real-run.generated.mjs");
