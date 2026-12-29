// the graphics levels, the trees by distance and the land worked out as you come near it, set up as in a browser (about a minute):
//   node gfx-only.mjs [page.html, default factory3d.html]
import { readFileSync, writeFileSync } from "node:fs";
const t = readFileSync(new URL("./cockpit-only.mjs", import.meta.url), "utf8"), a = t.indexOf("\n  var { cockpitCheck"), b = t.lastIndexOf("console.log(errors.length ?");
const names = "GFX, TREELOD, HUMANS, SKY, sun, RES, hNode, camera, P, WORLD, scene, placePlayer, terrainHeight, NET,";
const code = t.slice(0, a) + "\n(await import(\"./gfx-check.mjs\")).gfxCheck(T, frame, s => { for (let i = 0; i < Math.round(s * 60); i++) frame(); }, check);\n" + t.slice(b);
writeFileSync(new URL("./gfx-run.generated.mjs", import.meta.url), code.split("cockpit.generated.mjs").join("gfx-page.generated.mjs").replace("globalThis.__T = {", "globalThis.__T = { " + names));
// hooks that tools/nature lays into other tools' blocks: gone if one of those was installed again without it
{ const page = readFileSync(new URL("../" + (process.argv[2] ?? "factory3d.html"), import.meta.url), "utf8"), lost = ["vec3 airC = fogColor", "const F = treeKit()", "HIDES.join("].filter(k => !page.includes(k)); if (lost.length) throw new Error("FAIL run tools/nature/install.mjs again, its hooks are gone: " + lost); }
globalThis.__lazy = true;
await import("./gfx-run.generated.mjs");
