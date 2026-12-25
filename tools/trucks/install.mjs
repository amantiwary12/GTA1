// Puts the trucks, the gearbox, the world's hauliers and the towns' daily life into a page:
//   node tools/trucks/install.mjs <in.html> <out.html>
// Works on a page that has them already (the blocks are replaced) and on one that doesn't (the hooks go in too).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { trucksCode } from "./build.mjs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n"); let s = raw.replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 110)}`); s = s.replace(a, () => b); };
const part = f => { const u = new URL("./" + f, import.meta.url); return existsSync(u) ? readFileSync(u, "utf8").replace(/\r/g, "").replace(/\n*$/, "\n") : null; };
// a block between its START and END lines: replaced if it's there, otherwise put before `at`
function block(name, code, at) {
  const A = `/* ==== ${name} START ====`, Z = `/* ==== ${name} END ==== */\n`, i = s.indexOf(A);
  if (i >= 0) s = s.slice(0, i) + code + s.slice(s.indexOf(Z, i) + Z.length); else once(at, code + at);
}
// a small change elsewhere: made once
const hook = (a, b) => { if (!s.includes(b)) once(a, b); };
// ---- the trucks (they take the place of the old cab, truck, rig, trailer and dump truck)
if (!s.includes("/* ==== TRUCKS START ====")) {
  const a = s.indexOf("// the truck cab: a curved lower body"), b = s.indexOf("// set the bed, tailgate and ram for the bed's tip angle"); if (a < 0 || b < a) throw new Error("no old trucks");
  s = s.slice(0, a) + s.slice(b);
}
block("TRUCKS", trucksCode(), "// set the bed, tailgate and ram for the bed's tip angle");
hook("parkVehicle(makeDumpTruck(0xf5b301), 12.5, 42.5, 0)", "parkVehicle(makeDumpTruck(0xf2efe6), 12.5, 42.5, 0)");
{ const m = s.match(/\n( *)CARKIT\.dress\(([^,]+), ([^;]+)\);/); if (!m) throw new Error("no CARKIT.dress"); if (!s.includes("TRUCKS.dress(")) s = s.replace(m[0], () => m[0] + ` TRUCKS.dress(${m[3]});`); }
hook('  ...parkRig(0xc8141e, 0xf4f4f2, "Ridgeline Freight", -1, 235.4, 0),\n', '  ...parkRig(0xc8141e, 0xf4f4f2, "Ridgeline Freight", -1, 235.4, 0),\n');
hook('  parkVehicle(makeSportsCar(0x8e24aa, "Purple race car"), -220, -834, Math.PI / 2),\n', '  parkVehicle(makeSportsCar(0x8e24aa, "Purple race car"), -220, -834, Math.PI / 2),\n  parkVehicle(makeTrophy(), -232, -834, Math.PI / 2),\n  parkVehicle(makeArmySix(), -207, -834, Math.PI / 2),\n');
for (const f of ["gears", "freight", "daily"]) { const u = new URL(`./${f}-hooks.mjs`, import.meta.url); if (existsSync(u)) (await import(u)).default({ s: () => s, set: v => { s = v; }, once, hook, block, part }); }
hook("window.__game = { ", "window.__game = { TRUCKS, GEARS, FREIGHT, DAILY, enterVehicle, exitVehicle, pauseGame, resumeGame, toggleCockpit, TOWNS, drivables, townFolk, WORLD, ");
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("trucks installed into", out);
