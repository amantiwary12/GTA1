// The body-camera view and the FPV drone:   node tools/fpv/install.mjs <in.html> <out.html>      (safe to repeat; after cine and match, before touch)
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv; let s = readFileSync(inn, "utf8").replace(/\r/g, "");
const block = readFileSync(new URL("./fpv.js", import.meta.url), "utf8").replace(/\r/g, "");
const hook = (done, a, b) => { if (s.includes(done)) return; const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const A = "/* ==== FPV START ====", Z = "/* ==== FPV END ==== */\n", i = s.indexOf(A);
if (i >= 0) s = s.slice(0, i) + block + s.slice(s.indexOf(Z, i) + Z.length); else hook(A, "/* ==== MATCH START ====", block + "/* ==== MATCH START ====");
hook("if (globalThis.__fpv?.cam(dt)) return;", "function updatePlayCamera(dt) {\n", "function updatePlayCamera(dt) {\n  if (globalThis.__fpv?.cam(dt)) return;\n");
hook("__fpv?.update(dt)", "  updateMatch();\n", "  updateMatch(); globalThis.__fpv?.update(dt);\n");
hook('key === "b" && FPV.can()', '    else if (key === "c" && CREW.air()) CREW.view();', '    else if (key === "b" && FPV.can()) FPV.launch();\n    else if (key === "c" && onFootNow()) FPV.toggle();\n    else if (key === "c" && CREW.air()) CREW.view();');
hook("FPV.state()", "    if (PL.dead) s.d = 1;\n    if (P.swim)", "    if (PL.dead) s.d = 1; { const q = FPV.state(); if (q) s.dr = q; }\n    if (P.swim)");
hook("m.dr = Array", "  m.down = !!s.d; ", "  m.dr = Array.isArray(s.dr) && s.dr.length === 4 && s.dr.every(Number.isFinite) ? s.dr : null; m.down = !!s.d; ");
hook("Drone (on foot)", '["b", "Second weapon (military machines)"]', '["b", "Drone (on foot) · second weapon (military machines)"]');
hook("Body camera (on foot)", '["c", "Cockpit view"]', '["c", "Body camera (on foot) · cockpit view"]');
hook("window.__game = { FPV,", "window.__game = { ", "window.__game = { FPV, DM, ");
hook("__fpv?.was) T.addScaledVector", "    if (RL.k > 0.01) {                                                // tipped up", "    if (globalThis.__fpv?.was) T.addScaledVector(d, hold === \"one\" ? -0.02 : 0.07).add(_gt.set(-rx * 0.03, hold === \"one\" ? 0.09 : 0.08, -rz * 0.03));      // (the body camera: up in the picture, close in)\n    if (RL.k > 0.01) {                                                // tipped up");
writeFileSync(out, s); console.log("fpv installed");
