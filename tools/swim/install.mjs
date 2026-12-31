// Swimming (the block SWIM):   node tools/swim/install.mjs <in.html> <out.html>   (after nature and guns, before touch)
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n"); let s = raw.replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 110)}`); s = s.replace(a, () => b); }, hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const A = "/* ==== SWIM START ====", Z = "/* ==== SWIM END ==== */\n", code = readFileSync(new URL("./swim.js", import.meta.url), "utf8").replace(/\r/g, ""), i = s.indexOf(A);
if (i >= 0) s = s.slice(0, i) + code + s.slice(s.indexOf(Z, i) + Z.length); else once("\nfunction aimBone(bone, child, dir) {", "\n" + code + "function aimBone(bone, child, dir) {");
hook("SWIM.pose(dt, hs);", "P.mixer.update(dt); SENSES.feet(dt);", "P.mixer.update(dt); if (P.swim) SWIM.pose(dt, hs); else SENSES.feet(dt);");
hook("- 1.1 + P.swimT * 0.78", "- 1.3 + P.swimT * 1.05", "- 1.1 + P.swimT * 0.78");      // (upright: the chin over the water; swimming: only the back and shoulders out of it)
hook("SWIM, P, ", "window.__game = { ", "window.__game = { SWIM, P, ");
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("swimming installed into", out);
