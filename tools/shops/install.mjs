// Puts the gun depots into a page:   node tools/shops/install.mjs <in.html> <out.html>
import { readFileSync, writeFileSync } from "node:fs";
const block = readFileSync(new URL("./shops.js", import.meta.url), "utf8").replace(/\r/g, ""), [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n");
let s = raw.replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const A = "/* ==== GUNSTORES START ====", Z = "/* ==== GUNSTORES END ==== */\n", i = s.indexOf(A);
if (i >= 0) s = s.slice(0, i) + block + s.slice(s.indexOf(Z, i) + Z.length); else once("/* ==== ADVENTURE END ==== */\n", "/* ==== ADVENTURE END ==== */\n" + block);
hook("  updateDepots(dt);\n", "  updateQuest(dt, time);\n", "  updateQuest(dt, time);\n  updateDepots(dt);\n");
hook("best = depotInteraction(p)", "  if (!best && Math.hypot(p.x - ARMOURY.x", "  if (!best) best = depotInteraction(p);\n  if (!best && Math.hypot(p.x - ARMOURY.x");
hook("...GUNSTORES.list.map(", "    ...townFolk.filter(k => k.kind === \"guns\"", "    ...GUNSTORES.list.map(d => ({ x: d.x, z: d.z, icon: \"🔫\", name: d.name, small: true })),\n    ...townFolk.filter(k => k.kind === \"guns\"");
hook('["y", "The way', '["j", "Clue journal"],', '["j", "Clue journal"], ["y", "The way to the nearest gun shop"],');
hook("GUNSTORES, MAGS", "window.__game = {", "window.__game = { GUNSTORES,");
s = s.replaceAll("Iron Sights Guns (Pine Ridge, Copper Creek)", "a gun shop (🔫 on the map)");
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("gun depots installed into", out);
