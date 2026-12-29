// Makes the world bigger: the outer country, its roads, cities, villages and factories:   node tools/world/install.mjs <in.html> <out.html>
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n");
let s = raw.replace(/\r/g, "");
const file = n => readFileSync(new URL("./" + n, import.meta.url), "utf8").replace(/\r/g, "").replace("/*FLOORS*/", () => file("floors.js"));
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const block = (name, f, anchor, before) => { const A = `/* ==== ${name} START ====`, Z = `/* ==== ${name} END ==== */\n`, code = file(f), i = s.indexOf(A); if (i >= 0) { const a = s.lastIndexOf("\n", i) + 1; s = s.slice(0, a) + code + s.slice(s.indexOf(Z, i) + Z.length); } else once(anchor, before ? code + anchor : anchor + code); };
// node install.mjs <in> <out> cities: only the CITIES block (the other blocks carry later installers' hooks: the port's level pad sits just before OUTER LAND)
if (process.argv[4] === "cities") { const A = "/* ==== CITIES START ====", Z = "/* ==== CITIES END ==== */\n", i = s.indexOf(A), j = s.indexOf(Z); if (i < 0 || j < i) throw new Error("no CITIES block"); s = s.slice(0, i) + file("cities.js").slice(file("cities.js").indexOf(A) < 0 ? 0 : file("cities.js").indexOf(A)) + s.slice(j + Z.length); writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("the cities installed into " + out); process.exit(); }
// ---- 11.2 km across instead of 7.2: the sea moves out; what was scattered over the old land (CORE) stays where it was ----
hook("CORE = 3600;", "const MAP_HALF = 3600;", "const MAP_HALF = 5600, CORE = 3600;              // (CORE: the land as it was before the outer country; what's scattered there by chance keeps its places)");
hook("c0: 5350", "const SEA = { y: -6, bed: -55, c0: 3350, c1: 3500, water: 3305 };", "const SEA = { y: -6, bed: -55, c0: 5350, c1: 5500, water: 5305 };");
hook("> CORE - 80 || edgeD(x, z) > 3235", "> MAP_HALF - 80 || edgeD(x, z) > SEA.water - 70) return false;\n    if (Math.hypot(x, z) < 560", "> (WORLD.wide ? MAP_HALF - 80 : CORE - 80) || edgeD(x, z) > (WORLD.wide ? SEA.water - 70 : 3235)) return false;      // (> CORE - 80 || edgeD(x, z) > 3235 until the outer country's turn)\n    if (Math.hypot(x, z) < 560");
if (s.includes("(MAP_HALF - 200)")) s = s.replaceAll("(MAP_HALF - 200)", "(CORE - 200)").replaceAll("(MAP_HALF - 300)", "(CORE - 300)");
if (s.includes("edgeD(x, z) > SEA.water - 90")) s = s.replaceAll("edgeD(x, z) > SEA.water - 90", "edgeD(x, z) > 3215");
hook("edgeD(x, z) > 3235 || WORLD.blocked", "edgeD(x, z) > SEA.water - 70 || WORLD.blocked(x, z)", "edgeD(x, z) > 3235 || WORLD.blocked(x, z)");
// (a page that has the list already gets today's list)
{ const a = s.indexOf("// the four new places out past the edge range (built from tools/world)"), b = s.indexOf("const padEdge = (x, z) =>"); if (a > 0 && b > a) s = s.slice(0, a) + s.slice(b); }
hook("const OUTER = [", "const padEdge = (x, z) =>", `// the four new places out past the edge range (built from tools/world): each a level pad; gate: where its road comes in
const OUTER = [
  { key: "meridian", name: "Meridian City", x: 4600, z: 560, hx: 480, hz: 480, gate: { x: 4122, z: 560 } },
  { key: "ironvale", name: "Ironvale Works", x: 2900, z: -4500, hx: 420, hz: 340, gate: { x: 2900, z: -4162 } },
  // (Rosehill and Downtown are parts of Maplewood: join = they stand at the old town's own height, city = their streets run straight into its streets)
  { key: "rosehill", by: "maple", join: "maple", city: true, name: "Rosehill, Maplewood", x: 462, z: 945, hx: 360, hz: 320, px: [30, 822], gate: { x: 132, z: 815 } },
  { key: "downtown", by: "maple", join: "maple", city: true, name: "Downtown Maplewood", x: -160, z: 1110, hx: 172, hz: 146, px: [-345, 45], gate: { x: 0, z: 1110 } },
  { key: "palm", name: "Palm Harbour", x: -4480, z: -2700, hx: 320, hz: 360, gate: { x: -4162, z: -2700 } },
  // new districts beside the three old towns (by: the town)
  { key: "mapleside", by: "maple", join: "maple", name: "Mapleside", x: -470, z: 1010, hx: 130, hz: 130, gate: { x: -342, z: 1000 } },
  { key: "pinegate", by: "pine", name: "Pinegate", x: -890, z: -470, hx: 130, hz: 130, gate: { x: -900, z: -342 } },
  { key: "coppermill", by: "copper", name: "Coppermill", x: 950, z: -700, hx: 130, hz: 130, gate: { x: 940, z: -828 } },
];
for (const O of OUTER) { O.y = Math.max(O.by ? -9 : 4, landLevel(O.x - O.hx, O.x + O.hx, O.z - O.hz, O.z + O.hz)); PADS.push({ key: O.key, x0: O.px ? O.px[0] : O.x - O.hx, x1: O.px ? O.px[1] : O.x + O.hx, z0: O.z - O.hz, z1: O.z + O.hz, blend: O.by ? 60 : 200, y: O.y }); }
PADS.push({ key: "bay", x0: 5165, x1: 5450, z0: 490, z1: 630, blend: 82, y: Math.max(-3, OUTER[0].y - 12) });      // (low ground under Meridian's bay bridge)
const padEdge = (x, z) =>`);
hook("O.join === T.key", "    T.y = Math.round((s / n) * 2) / 2;", "    T.y = Math.round((s / n) * 2) / 2; for (const O of OUTER) if (O.join === T.key) { O.y = T.y; PADS.find(p => p.key === O.key).y = T.y; }      // (one city, one level)");
block("OUTER LAND", "layout.js", "  // the roads go in before the ring (the ring, last, wins where they meet it)", true);
hook("(b.outer === true) - (a.outer === true)", "WORLD.roads.sort((a, b) => (a === FRONT) - (b === FRONT));", "WORLD.roads.sort((a, b) => (b.outer === true) - (a.outer === true) || (a === FRONT) - (b === FRONT));");
hook("for (const R of WORLD.roads) if (!R.outer) along(", "  for (const R of WORLD.roads) along(R, R.name.includes(\"Lookout\")", "  for (const R of WORLD.roads) if (!R.outer) along(R, R.name.includes(\"Lookout\")");
hook("2280 : 2 * CORE * 0.95", "2280 : SIZE * 0.95", "2280 : 2 * CORE * 0.95");
// the height grid's nodes in the open outer country: every other one worked out, the ones between laid on the same triangles
hook("if (h[k] === h[k]) continue;", "    HGRID = { n, h };\n", `    for (let b = 0; b < N1; b++) for (let a = 0; a < N1; a++) { const k = b * N1 + a; if (h[k] === h[k]) continue; h[k] = b % 2 ? (a % 2 ? (h[k - N1 + 1] + h[k + N1 - 1]) / 2 : (h[k - N1] + h[k + N1]) / 2) : (h[k - 1] + h[k + 1]) / 2; }
    HGRID = { n, h };
`);
hook("(a % 2 || b % 2) && plain(x, z) ? NaN", "SEA.bed : terrainHeight(x, z); }", "SEA.bed : (a % 2 || b % 2) && plain(x, z) ? NaN : terrainHeight(x, z); }");
hook("const plain = (x, z) =>", "  { const n = MAP_HALF * 2 / 10, N1 = n + 1, h = new Float32Array(N1 * N1);\n", "  { const n = MAP_HALF * 2 / 10, N1 = n + 1, h = new Float32Array(N1 * N1);\n    const plain = (x, z) => { const E = edgeD(x, z); return E > 3440 && E < SEA.c1 && padEdge(x, z) > 20 && townRoadD(x, z) > 60; };      // (nothing out here but open land)\n");
// the nearest-road lookup, asked millions of times while the world is built: squared distances, one root at the end
if (!s.includes("let D2 = Infinity;")) {
  const i = s.indexOf("function roadQuery(pts"), j = s.indexOf("  return { pts, box, at };", i), f = s.slice(i, j), g = f.replace("    q.d = Infinity;\n", "    q.d = Infinity; let D2 = Infinity;\n").replace("d = Math.hypot(x - a.x - ex * t, z - a.z - ez * t);", "px = x - a.x - ex * t, pz = z - a.z - ez * t, d = px * px + pz * pz;").replace("if (d < q.d) { q.d = d;", "if (d < D2) { D2 = d;").replace("    }\n    return q;\n  }\n", "    }\n    q.d = Math.sqrt(D2);\n    return q;\n  }\n");
  if ((g.match(/D2/g) ?? []).length !== 4 || !g.includes("px * px")) throw new Error("the road lookup has changed"); s = s.slice(0, i) + g + s.slice(j);
}
hook("WORLD.wide = true;", "    WORLD.herds.push({ x, z, r: 45, kind, n: kind === \"bear\" ? 1 : kind === \"wolf\" ? 3 : 2 + Math.floor(rnd() * 4), wild: true }); n++;\n  }\n", `    WORLD.herds.push({ x, z, r: 45, kind, n: kind === "bear" ? 1 : kind === "wolf" ? 3 : 2 + Math.floor(rnd() * 4), wild: true }); n++;
  }
  // the outer country: homes, farms, diners and petrol stations along its roads, and herds between them
  WORLD.wide = true;
  for (const R of WORLD.roads) if (R.outer && R.pts.length > 40) along(R, R.closed ? 120 : 90, ["suburb", "farm", "ranch", "cabin", "stone", "villa", "gas", "suburb", "diner", "motel", "store", "farm", "mansion", "trailer"], [18, 36], 90);
  for (let k = 0, n = 0; k < 900 && n < 26; k++) { const x = (rnd() - 0.5) * 2 * 5000, z = (rnd() - 0.5) * 2 * 5000, E = edgeD(x, z); if (E < 3480 || E > 5050 || !WORLD.landFree(x, z, 30) || townRoadD(x, z) < 60 || WORLD.near(x, z, 40)) continue; WORLD.herds.push({ x, z, r: 45, kind: pick(["deer", "horse", "deer", "boar", "goat"]), n: 3, wild: true }); n++; }
`);
// ---- the cities, and what the rest of the page knows about them ----
block("CITIES", "cities.js", 'await bootStep("Building the Grand Parliament", 0.465);', true);
hook("updateCities(dt, time);", "  updateDesert(dt, time);", "  updateCities(dt, time);\n  updateDesert(dt, time);");
hook("cityInteraction(p) ??", "  const mi = moneyInteraction(p);", "  const mi = cityInteraction(p) ?? moneyInteraction(p);      // (cityInteraction(p) ??: the towers' lifts)");
hook("...CITIES.parking.map(", "  ...TOWNS.flatMap(T => T.parking.map(", "  ...CITIES.parking.map(([kind, col, x, z, yaw]) => parkVehicle(kind === \"pickup\" ? makePickup(col) : makeTownCar(kind, col), x, z, yaw)),\n  ...TOWNS.flatMap(T => T.parking.map(");
hook("for (const L of CITIES.lines) poly(L);", "  for (const T of TOWNS) {\n    const E = T.ext, u0", "  for (const L of CITIES.lines) poly(L);\n  for (const T of TOWNS) {\n    const E = T.ext, u0");
hook("...CITIES.icons.map(", "    { x: PARL.x - 30, z: PARL.z, icon:", "    ...CITIES.icons.map(([x, z, icon, name, big]) => ({ x, z, icon, name, small: !big })),\n    { x: PARL.x - 30, z: PARL.z, icon:");
hook('cab("meridian")', '    ["Take me to Kaala Registan ($40)", () => cab("registan")],', '    ["Take me to Kaala Registan ($40)", () => cab("registan")],\n    ...OUTER.filter(o => !o.by).map(o => [`Take me to ${o.name} ($40)`, () => cab(o.key)]),      // (cab("meridian") and the rest)');
// (openings in the pavement round Maplewood's east district where the streets to Rosehill, Downtown and the south come in)
hook("[190 + 12.4, 205.6]", "    flat(66, 205.6, ...outer, TM.side, 0.13);", "    for (const [a, b] of s < 0 ? [[66, 205.6]] : [[66, 101.6], [114.4, 189.6], [190 + 12.4, 205.6]]) flat(a, b, ...outer, TM.side, 0.13);");
hook("[-107.6, -104.4]", "flat(202, 205.6, -107.6, 107.6, TM.side, 0.13);", "for (const [a, b] of [[-107.6, -104.4], [-91.6, -6.6], [6.6, 91.6], [104.4, 107.6]]) flat(202, 205.6, a, b, TM.side, 0.13);");
s = s.replace("OUTER.filter(o => !o.by).map", "OUTER.filter(o => !o.by || o.city).map");      // (the cab also goes to the parts of Maplewood)
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("the bigger world installed into", out);
