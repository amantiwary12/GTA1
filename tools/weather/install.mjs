// Puts the clouds and the rain into a page:   node tools/weather/install.mjs <in.html> <out.html>
import { readFileSync, writeFileSync } from "node:fs";
const block = readFileSync(new URL("./weather.js", import.meta.url), "utf8").replace(/\r/g, ""), [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n");
let s = raw.replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const A = "/* ==== WEATHER START ====", Z = "/* ==== WEATHER END ==== */\n", i = s.indexOf(A);
if (i >= 0) s = s.slice(0, i) + block + s.slice(s.indexOf(Z, i) + Z.length); else once("\nfunction updateDayNight(dt) {\n", "\n" + block + "function updateDayNight(dt) {\n");
hook("  WX.update(dt, time);\n", "  updateDayNight(dt);\n", "  updateDayNight(dt);\n  WX.update(dt, time);\n");
hook("WX.k * 0.2", "grip = (GRIP[v.kind] ?? 0.9) * G;", "grip = (GRIP[v.kind] ?? 0.9) * G * (1 - WX.k * 0.2);          // (wet roads in Rainwood)");
hook('icon: "🌧️"', '    { x: DES.x, z: DES.z, icon: "☠️",', '    { x: WX.at.x - 190, z: WX.at.z + 190, icon: "🌧️", name: "Rainwood (it always rains)" },\n    { x: DES.x, z: DES.z, icon: "☠️",');
hook(" WX, MON,", " MON, DES, SPANS,", " WX, MON, DES, SPANS,");
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("weather installed into", out);
