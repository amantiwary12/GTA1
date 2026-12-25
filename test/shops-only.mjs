// just the gun shops everywhere (about a minute):   node shops-only.mjs [page.html, default factory3d.html]
import { readFileSync, writeFileSync } from "node:fs";
const N = process.env.SHARD?.[0] ?? "";               // (SHARD=0/2 and 1/2 side by side: each walks up to half of the shops)
const t = readFileSync(new URL("./cockpit-only.mjs", import.meta.url), "utf8"), a = t.indexOf("\n  var { cockpitCheck"), b = t.lastIndexOf("console.log(errors.length ?");
const names = "P, PL, WANT, GUNSTORES, SHOPUI, townRoadD, nearestGuns, leadToGuns, MAPX, TROADS, nearestInteraction, placePlayer, keys, ";
const code = t.slice(0, a) + "\n(await import(\"./shops-check.mjs\")).shopsCheck(T, frame, s => { for (let i = 0; i < Math.round(s * 60); i++) frame(); }, check);\n" + t.slice(b);
writeFileSync(new URL(`./shops-run${N}.generated.mjs`, import.meta.url), code.split("cockpit.generated.mjs").join(`shops-page${N}.generated.mjs`).replace("globalThis.__T = {", "globalThis.__T = { " + names));
await import(`./shops-run${N}.generated.mjs`);
