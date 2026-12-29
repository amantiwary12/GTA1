// The airports at work (terminal halls, passengers, flights):   node tools/airport/install.mjs <in.html> <out.html>      (after tools/crew, before touch; safe to repeat)
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n"); let s = raw.replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 110)}`); s = s.replace(a, () => b); }, hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const code = readFileSync(new URL("./airlife.js", import.meta.url), "utf8").replace(/\r/g, ""), cutAt = code.indexOf("const AIR_DOORS"), cutTo = code.indexOf("const AIRLIFE = "), top = code.slice(cutAt, cutTo), body = code.slice(0, cutAt) + code.slice(cutTo);
{ const A = "/* ==== AIRLIFE START ====", Z = "/* ==== AIRLIFE END ==== */\n", i = s.indexOf(A), at = 'AIRPORTS.forEach((A, i) => { GOTO["air" + i] = () => goAirport(A); });\n'; if (i >= 0) s = s.slice(0, i) + body + s.slice(s.indexOf(Z) + Z.length); else once(at, at + body); }
// the outer half (airfield.js): the pads reach out to z -385 (A.hb), at the height they had
const field = readFileSync(new URL("./airfield.js", import.meta.url), "utf8").replace(/\r/g, ""); { const A = "/* ==== AIRFIELD START ====", Z = "/* ==== AIRFIELD END ==== */\n", i = s.indexOf(A); if (i >= 0) s = s.slice(0, i) + field + s.slice(s.indexOf(Z, i) + Z.length); else once("function buildAirport(A) {\n", field + "function buildAirport(A) {\n"); }
hook("A.hb = A.big ? 385", "  A.y ??= landLevel(A.x - ex, A.x + ex, A.z - ez, A.z + ez);\n", "  A.y ??= landLevel(A.x - ex, A.x + ex, A.z - ez, A.z + ez); A.hb = A.big ? 385 : A.hz;\n");
// (levelled between the passes and the lookout roads: roads follow the shape of the land; the passes must stay where they are,
// and the lookout road beside Eastfield must go round the airfield)
{ const a = "  // spurs up to lookouts on high ground near the middle of some passes\n";
  hook("the airports' outer halves", a, a + `  for (const A of AIRPORTS) if (A.big) { const across = Math.abs(Math.sin(A.rot)) > 0.5, sx = across ? -Math.sin(A.rot) : 0, sz = across ? 0 : -Math.cos(A.rot), h = A.hx, a = A.hz - 10, b = A.hb; PADS.push({ key: A.key + "2", x0: A.x + (across ? Math.min(sx * a, sx * b) : -h), x1: A.x + (across ? Math.max(sx * a, sx * b) : h), z0: A.z + (across ? -h : Math.min(sz * a, sz * b)), z1: A.z + (across ? h : Math.max(sz * a, sz * b)), blend: 110, y: A.y }); }      // (the airports' outer halves)\n`); }
hook("-l.z - A.hb", "Math.max(0, Math.abs(l.z) - A.hz))", "Math.max(0, l.z < 0 ? -l.z - A.hb : l.z - A.hz))");
hook("if (big) airField(A, park);", "  // planes in the air round it: an airliner on a wide circuit", "  if (big) airField(A, park);\n  // planes in the air round it: an airliner on a wide circuit");
hook("airPatrols();\n/* ==== HUNT START", "/* ==== HUNT START", "airPatrols();\n/* ==== HUNT START");
hook("tk.wheels ?? []", "  p.y = terrainHeight(p.x, p.z); tk.g.rotation.y = tk.yaw;", "  p.y = terrainHeight(p.x, p.z); tk.g.rotation.y = tk.yaw; for (const w of tk.wheels ?? []) w.rotation.x += tk.speed * dt / tk.wheelR;");
hook(top.trim(), "const AIR_TITLES = {", top + "const AIR_TITLES = {");
hook("airTerminal(A, ad, as);", "    box(as, 320, 13, 38, MM.conc, -90, 0, 94); box(as, 316, 9, 0.3, MM.canopy, -90, 2, 74.9); box(as, 316, 7, 0.3, MM.canopy, -90, 3, 113.1);\n", "    airTerminal(A, ad, as);\n");
hook("if (i % 2) continue;                 // (the airliners' gates", "    for (const [i, gx] of gates.entries()) {\n", "    for (const [i, gx] of gates.entries()) {\n      if (i % 2) continue;                 // (the airliners' gates: tools/airport)\n");
hook("i % 2 ? null : park(k", "(A.gateKinds).forEach((k, i) => park(k,", "(A.gateKinds).forEach((k, i) => i % 2 ? null : park(k,");
hook("if (f.life) continue;", "  for (const f of milFlights) {\n    const u = f.u, g = u.g;\n", "  for (const f of milFlights) {\n    if (f.life) continue;                                          // (the airliners: AIRLIFE)\n    const u = f.u, g = u.g;\n");
hook("AIRLIFE.update(dt);", "function updateAirports(dt, t) {\n", "function updateAirports(dt, t) {\n  AIRLIFE.update(dt);\n"); hook("of FIELD.near)", "  AIRLIFE.update(dt);\n", "  AIRLIFE.update(dt); for (const g of FIELD.near) g.visible = Math.hypot(g.position.x - camera.position.x, g.position.z - camera.position.z) < 620;\n");
hook("AIRLIFE.interaction(p)", "  const mi = cityInteraction(p) ??", "  const mi = AIRLIFE.interaction(p) ?? cityInteraction(p) ??");
hook("...PARL.people, ...AIRLIFE.folk);", "...PARL.people);", "...PARL.people, ...AIRLIFE.folk);");
// real cars in the airport car parks, in place of blocks
s = s.replace("if (Math.random() < 0.45) box(ad, 1.8, 1.3, 4.2,", "if (Math.random() < 0) box(ad, 1.8, 1.3, 4.2,");
hook("the airport car parks", "  ...FREIGHT.trailers(),\n", `  ...AIRPORTS.flatMap(A => Array.from({ length: A.big ? 9 : 5 }, (_, i) => { const w = A.toW((A.big ? -160 : -150) + i * (A.big ? 20 : 15) + 2.5, (A.big ? 133 : 106) + (i % 2 ? 1 : -1) * (A.big ? 12 : 8)); return parkVehicle(makeTownCar(["city", "minivan", "grand", "sedan", "muscle"][i % 5], [0xd8dade, 0x27415f, 0x7c1f1f, 0x2b2d31, 0x9aa0a4][(i * 2) % 5]), w.x, w.z, A.rot + (i % 2 ? Math.PI : 0)); })),      // the airport car parks\n  ...FREIGHT.trailers(),\n`);
const dbg = s.match(/window\.__game = \{ (AIRLIFE, )?/)?.[0].replace("AIRLIFE, ", "") ?? ""; hook("{ AIRLIFE, ", dbg, dbg.replace("{ ", "{ AIRLIFE, "));
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("the airports installed into", out);
