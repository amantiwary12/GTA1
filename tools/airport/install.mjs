// The airports at work (terminal halls, passengers, flights):   node tools/airport/install.mjs <in.html> <out.html>      (after tools/crew, before touch; safe to repeat)
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n"); let s = raw.replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 110)}`); s = s.replace(a, () => b); }, hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const code = readFileSync(new URL("./airlife.js", import.meta.url), "utf8").replace(/\r/g, ""), cutAt = code.indexOf("const AIR_DOORS"), cutTo = code.indexOf("const AIRLIFE = "), top = code.slice(cutAt, cutTo), body = code.slice(0, cutAt) + code.slice(cutTo);
{ const A = "/* ==== AIRLIFE START ====", Z = "/* ==== AIRLIFE END ==== */\n", i = s.indexOf(A), at = 'AIRPORTS.forEach((A, i) => { GOTO["air" + i] = () => goAirport(A); });\n'; if (i >= 0) s = s.slice(0, i) + body + s.slice(s.indexOf(Z) + Z.length); else once(at, at + body); }
hook(top.trim(), "const AIR_TITLES = {", top + "const AIR_TITLES = {");
hook("airTerminal(A, ad, as);", "    box(as, 320, 13, 38, MM.conc, -90, 0, 94); box(as, 316, 9, 0.3, MM.canopy, -90, 2, 74.9); box(as, 316, 7, 0.3, MM.canopy, -90, 3, 113.1);\n", "    airTerminal(A, ad, as);\n");
hook("if (i % 2) continue;                 // (the airliners' gates", "    for (const [i, gx] of gates.entries()) {\n", "    for (const [i, gx] of gates.entries()) {\n      if (i % 2) continue;                 // (the airliners' gates: tools/airport)\n");
hook("i % 2 ? null : park(k", "(A.gateKinds).forEach((k, i) => park(k,", "(A.gateKinds).forEach((k, i) => i % 2 ? null : park(k,");
hook("if (f.life) continue;", "  for (const f of milFlights) {\n    const u = f.u, g = u.g;\n", "  for (const f of milFlights) {\n    if (f.life) continue;                                          // (the airliners: AIRLIFE)\n    const u = f.u, g = u.g;\n");
hook("AIRLIFE.update(dt);", "function updateAirports(dt, t) {\n", "function updateAirports(dt, t) {\n  AIRLIFE.update(dt);\n");
hook("AIRLIFE.interaction(p)", "  const mi = cityInteraction(p) ??", "  const mi = AIRLIFE.interaction(p) ?? cityInteraction(p) ??");
hook("...PARL.people, ...AIRLIFE.folk);", "...PARL.people);", "...PARL.people, ...AIRLIFE.folk);");
// real cars in the airport car parks, in place of blocks
s = s.replace("if (Math.random() < 0.45) box(ad, 1.8, 1.3, 4.2,", "if (Math.random() < 0) box(ad, 1.8, 1.3, 4.2,");
hook("the airport car parks", "  ...FREIGHT.trailers(),\n", `  ...AIRPORTS.flatMap(A => Array.from({ length: A.big ? 9 : 5 }, (_, i) => { const w = A.toW((A.big ? -160 : -150) + i * (A.big ? 20 : 15) + 2.5, (A.big ? 133 : 106) + (i % 2 ? 1 : -1) * (A.big ? 12 : 8)); return parkVehicle(makeTownCar(["city", "minivan", "grand", "sedan", "muscle"][i % 5], [0xd8dade, 0x27415f, 0x7c1f1f, 0x2b2d31, 0x9aa0a4][(i * 2) % 5]), w.x, w.z, A.rot + (i % 2 ? Math.PI : 0)); })),      // the airport car parks\n  ...FREIGHT.trailers(),\n`);
const dbg = s.match(/window\.__game = \{ (AIRLIFE, )?/)?.[0].replace("AIRLIFE, ", "") ?? ""; hook("{ AIRLIFE, ", dbg, dbg.replace("{ ", "{ AIRLIFE, "));
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("the airports installed into", out);
