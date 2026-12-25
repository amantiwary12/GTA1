// Puts the solar panels into a page:   node tools/solar/install.mjs <in.html> <out.html>   (then tools/houses/install.mjs, for the ones on the roofs)
// Works on a page that has them already (the block is replaced) and on one that doesn't (the hooks go in too).
import { readFileSync, writeFileSync } from "node:fs";
const block = readFileSync(new URL("./solar.js", import.meta.url), "utf8").replace(/\r/g, ""), [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n");
let s = raw.replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const A = "/* ==== SOLAR START ====", Z = "/* ==== SOLAR END ==== */\n", i = s.indexOf(A);
if (i >= 0) s = s.slice(0, i) + block + s.slice(s.indexOf(Z, i) + Z.length); else {
  once("\nconst builders = {", "\n" + block + "const builders = {");
  const a = s.indexOf("  solar(g, col) {\n"), b = s.indexOf("\n  },\n", a); if (a < 0) throw new Error("no solar builder");
  s = s.slice(0, a) + "  solar(g) { SOLAR.array(g); },\n" + s.slice(b + 6);
  once("  updateDayNight(dt);\n", "  updateDayNight(dt);\n  SOLAR.update(dt);\n");
  once('info: { Capacity: "120 kW", Panels: 12, Staff: 0 }, desc: "Ground-mounted PV array with inverter."', 'info: { Capacity: "15 kW", Panels: 37, Staff: 0 }, desc: "Fixed racks, sun-following panels and a solar flower, with inverters."');
}
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("solar panels installed into", out);
