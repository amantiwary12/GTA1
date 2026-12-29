// Ships you can steer and Meridian Port:   node tools/sea/install.mjs <in.html> <out.html>      (safe to repeat; after nature, before boot and touch)
// It adds a level pad (PORT) and a road, so run tools/boot/make-land.mjs and tools/gfx/make-map.mjs afterwards. Check: node test/sea-only.mjs [page]
import { readFileSync, writeFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
const [, , inn, out] = process.argv; let s = readFileSync(inn, "utf8").replace(/\r/g, "");
const one = a => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); };
const hook = (done, a, b) => { if (s.includes(done)) return; one(a); s = s.replace(a, () => b); };
const file = f => readFileSync(fileURLToPath(new URL(f, import.meta.url)), "utf8").replace(/\r/g, "").trimEnd(), block = (tag, text, at) => { const b = `/* ${tag} START`, e = `/* ${tag} END */`; if (s.includes(b)) { const i = s.indexOf(b); s = s.slice(0, i) + text + s.slice(s.indexOf(e, i) + e.length); } else at(text); };
// the pad (q: the quay's line, p1/pz0/pz1: the pier) and the road from the city's outer ring
hook("const PORT = {", "const padEdge = (x, z) =>", `const PORT = { x0: 5160, x1: 5305, z0: 700, z1: 1205, q: 5430, p1: 5548, pz0: 1190, pz1: 1212, y: SEA.y + 2.6, on: false };
PADS.push({ key: "port", x0: PORT.x0, x1: PORT.q - 4, z0: PORT.z0, z1: PORT.pz1, blend: 70, y: PORT.y - 0.15 });
const padEdge = (x, z) =>`);
hook("PORT.road = (", "const PARL_ROAD = (() => {", `PORT.road = (() => {
  const O = OUTER[0], c = new THREE.CatmullRomCurve3([[O.x + 419, O.z + 178], [O.x + 462, O.z + 196], [O.x + 520, O.z + 250], [PORT.x0 + 12, PORT.z0 + 226], [PORT.x0 + 60, PORT.z0 + 227]].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal"), P = c.getSpacedPoints(Math.ceil(c.getLength() / 6));
  const e = O.x + O.hx - 6, pts = P.map(p => ({ x: p.x, z: p.z, y: O.y + (PORT.y - O.y) * Math.max(0, Math.min(1, (p.x - e) / (PORT.x0 + 4 - e))) }));
  const k = TROADS.findIndex(R => R.hwy); TROADS.splice(k < 0 ? TROADS.length : k, 0, Object.assign(roadQuery(pts, 40, 60), { name: "Port road", own: true, flat: 8, bl: 20, reach: 45 })); return pts;
})();
const PARL_ROAD = (() => {`);
// the basin in front of the quay is dredged, so that the biggest ship floats alongside
hook("(the port's basin)", "  if (x < -1000 && z < -980) h = desertLand(x, z, h);", `  if (x > PORT.q - 4 && z > PORT.z0 - 160 && z < PORT.pz1 + 190) { const b = PORT.y - 0.15 - Math.min(20, (x - PORT.q + 4) * 5); if (h > b) h += (b - h) * (1 - smooth(0, 90, Math.max(PORT.z0 - 70 - z, z - PORT.pz1 - 100))); }   // (the port's basin)
  if (x < -1000 && z < -980) h = desertLand(x, z, h);`);
// the ships take the place of the two old ones on the lake
if (!s.includes("/* SHIPS START")) { const i = s.indexOf("/* ---- ships: a container ship and a ferry circling the lake ---- */"), j = s.indexOf("/* ---- wildlife ---- */", i); if (i < 0 || j < 0) throw new Error("the lake's ships"); s = s.slice(0, i) + "/* SHIPS START */\n/* SHIPS END */\n/* PORT START */\n/* PORT END */\n" + s.slice(j); }
block("SHIPS", file("./ships.js")); block("PORT", file("./port.js"));
// steering, water, stepping off
hook("if (b?.ship) return SHIPS.water", "function boatWater(x, z, b) {\n", "function boatWater(x, z, b) {\n  if (b?.ship) return SHIPS.water(x, z, b);\n");
hook("if (b.ship) return SHIPS.move", "function updateBoatBody(b, dt, driven) {\n", "function updateBoatBody(b, dt, driven) {\n  if (b.ship) return SHIPS.move(b, dt, driven);\n");
hook("const at = SHIPS.ashore(b)", "  const x = spot ? spot[0] : p.x + lx * 2, z = spot ? spot[2] : p.z + lz * 2;\n  P.root.position.set(x, spot ? spot[1] : wl - 1.3, z);", "  if (b.ship) { const at = SHIPS.ashore(b); spot = at; }\n  const off = b.ship ? b.W / 2 + 2 : 2, x = spot ? spot[0] : p.x + lx * off, z = spot ? spot[2] : p.z + lz * off;\n  P.root.position.set(x, spot ? spot[1] : wl - 1.3, z);");
hook("if (b.ship) b.taken = true;", "  if (b.river) stealBoat(b);\n", "  if (b.ship) b.taken = true; else if (b.river) stealBoat(b);\n");
hook("(b.camLen ?? 11)", "    dist = 11 * P.carZoom;\n", "    dist = (b.camLen ?? 11) * P.carZoom; if (b.ship) _tgt.y += b.camLen * 0.16;\n");
hook("SHIPS.update(dt);", "  // ships go round the lake\n", "  SHIPS.update(dt);\n  // ships go round the lake\n");
hook("if (P.boat === b || b.ship) continue;", "  for (const b of RIVER_BOATS) {\n    if (P.boat === b) continue;\n", "  for (const b of RIVER_BOATS) {\n    if (P.boat === b || b.ship) continue;\n");
hook("for (const s of [...RV.ships, ...SHIPS.lake]) for (const b", "  for (const s of RV.ships) for (const b of RIVER_BOATS) {\n", "  for (const s of [...RV.ships, ...SHIPS.lake]) for (const b of RIVER_BOATS) if (!b.ship) {\n");
hook("for (const b of SHIPS.fleet) { b.taken = false;", "    RV.reset = false;\n", "    RV.reset = false; for (const b of SHIPS.fleet) { b.taken = false; b.wi = b.wi0 ?? 0; }\n");
hook('"Take me to Meridian Port ($40)"', '    ["Take me to Kaala Registan ($40)"', '    ["Take me to Meridian Port ($40)", () => cab("port")],\n    ["Take me to Kaala Registan ($40)"');
hook('icon: "🛳️", name: "Meridian Port"', "    ...AIRPORTS.map(A => ({ x: A.x, z: A.z, icon: \"✈️\", name: A.name })),\n", "    ...AIRPORTS.map(A => ({ x: A.x, z: A.z, icon: \"✈️\", name: A.name })),\n    { x: PORT.q - 40, z: PORT.z0 + 240, icon: \"🛳️\", name: \"Meridian Port\" },\n");
// the quay and the pier stand in the sea: no waves there, no deep water; ships go out as far as SHIPS.water lets them
hook("const onQuay = ", "function updateSeaEdge(dt) {\n  if (!P.active || PL.dead) return;\n", "const onQuay = (x, z) => PORT.on && z > PORT.z0 - 1 && z < PORT.pz1 + 1 && x > PORT.x0 && (x < PORT.q + 1 || (x < PORT.p1 + 1 && z > PORT.pz0 - 1));\nfunction updateSeaEdge(dt) {\n  if (!P.active || PL.dead || P.boat?.ship) return; { const q = playerPos(); if (q.y > SEA.y + 1 && onQuay(q.x, q.z)) return; }\n");
hook("(y > SEA.y + 1 && onQuay(x, z))", "  if (edgeD(x, z) > SEA.c0 - 60 && terrainHeight(x, z) < SEA.y - 0.8) return true;          // the sea\n", "  if (edgeD(x, z) > SEA.c0 - 60 && terrainHeight(x, z) < SEA.y - 0.8) return !(y > SEA.y + 1 && onQuay(x, z));          // the sea\n");
if (!s.includes("SHIPS, PORT, RIVER_BOATS")) { one("window.__game = { RIVER_BOATS,"); s = s.replace("window.__game = { RIVER_BOATS,", "window.__game = { SHIPS, PORT, RIVER_BOATS,"); }
hook("function streetLamp(x, z, dx, dz, y = ", "function streetLamp(x, z, dx, dz) {\n  const y = terrainHeight(x, z);\n", "function streetLamp(x, z, dx, dz, y = terrainHeight(x, z)) {\n");
writeFileSync(out, s); console.log("sea installed");
