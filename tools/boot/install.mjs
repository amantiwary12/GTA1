// A quicker start:   node tools/boot/install.mjs <in.html> <out.html>      (safe to repeat; after nature, before touch)
// After changing the land, the roads or the towns: node tools/boot/make-land.mjs (without it the game still works, but loads 20 s slower)
import { readFileSync, writeFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
const [, , inn, out] = process.argv; let s = readFileSync(inn, "utf8").replace(/\r/g, "");
const one = a => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); };
const hook = (done, a, b) => { if (s.includes(done)) return; one(a); s = s.replace(a, () => b); };
const block = readFileSync(fileURLToPath(new URL("./boot.js", import.meta.url)), "utf8").replace(/\r/g, "").trimEnd();
if (s.includes("/* BOOTFAST START")) { const i = s.indexOf("/* BOOTFAST START"), e = "/* BOOTFAST END */"; s = s.slice(0, i) + block + s.slice(s.indexOf(e, i) + e.length); }
else { const a = "const GOTO = {};\nasync function bootStep("; one(a); s = s.replace(a, () => block + "\n" + a); }
hook("LANDH.F = await LANDH.file", "{\n  const pos = tGeo.attributes.position, colors = [];\n  for (let i = 0; i < pos.count; i++) {\n    const x = gridCoord(i % (SEG + 1)), z = gridCoord(Math.floor(i / (SEG + 1))), h = terrainHeight(x, z);",
`LANDH.F = await LANDH.file; const LAND_H = new Int32Array((SEG + 1) ** 2), LAND_OK = landTake(LAND_H, SEG + 1, gridCoord);
{
  const pos = tGeo.attributes.position, colors = [];
  for (let i = 0; i < pos.count; i++) {
    const W = SEG + 1, x = gridCoord(i % W), z = gridCoord(Math.floor(i / W)); let h = LAND_OK ? LAND_H[i] / LANDH.Q : terrainHeight(x, z);
    if (LANDH.rec) { const v = LAND_H[i] = Math.round(h * LANDH.Q); h = v / LANDH.Q; LANDH.put(v - (i % W ? LAND_H[i - 1] : 0) - (i >= W ? LAND_H[i - W] - (i % W ? LAND_H[i - W - 1] : 0) : 0)); }`);
// which cells are drawn finely: a bit a cell, in runs
hook("if (LAND_OK) { let c = 0, on = 0;", "  for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) { const c = j * SEG + i; if (CAVE_HOLE.has(c) || CANAL_HOLE.has(c)) continue; const x = gridCoord(i),",
`  if (LAND_OK) { let c = 0, on = 0; while (c < SEG * SEG) { const n = LANDH.get(); if (on) for (let k = 0; k < n; k++) split.add(c + k); c += n; on = 1 - on; } }
  else for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) { const c = j * SEG + i; if (CAVE_HOLE.has(c) || CANAL_HOLE.has(c)) continue; const x = gridCoord(i),`);
hook("if (LANDH.rec) { let on = false", "  const np = [], nn = [], nc = [], ni = [], made = new Map(),",
"  if (LANDH.rec) { let on = false, n = 0; for (let c = 0; c < SEG * SEG; c++) { if (split.has(c) !== on) { LANDH.put(n); n = 0; on = !on; } n++; } LANDH.put(n); }\n  const np = [], nn = [], nc = [], ni = [], made = new Map(),");
hook("fineAt(x, z, at(c, u, v))", "plain = !split.has(far), h = plain ? at(c, u, v) : terrainHeight(x, z);", "plain = !split.has(far), hq = plain ? null : fineAt(x, z, at(c, u, v)), h = plain ? at(c, u, v) : hq[0];");
hook("nrm.set(h - hq[1], 1, h - hq[2])", "nrm.set(h - terrainHeight(x + 1, z), 1, h - terrainHeight(x, z + 1))", "nrm.set(h - hq[1], 1, h - hq[2])");
hook("const _f3 = [0, 0, 0], fineAt", "  const vert = (i, j, a, b) => { const U = i * SPL + a,",
`  // a fine corner's height and those a metre to the side (for its slope), from the file or measured
  const _f3 = [0, 0, 0], fineAt = (x, z, g) => { const Q = LANDH.Q, b = Math.round(g * Q);
    if (LAND_OK) { const h = LANDH.get(1) + b; _f3[0] = h / Q; _f3[1] = h / Q + LANDH.get(2) / LANDH.S; _f3[2] = h / Q + LANDH.get(2) / LANDH.S; return _f3; }
    _f3[0] = terrainHeight(x, z); _f3[1] = terrainHeight(x + 1, z); _f3[2] = terrainHeight(x, z + 1);
    if (LANDH.rec) { const h = Math.round(_f3[0] * Q), p = Math.round((_f3[1] - _f3[0]) * LANDH.S), q = Math.round((_f3[2] - _f3[0]) * LANDH.S); LANDH.put(h - b, 1); LANDH.put(p, 2); LANDH.put(q, 2); _f3[0] = h / Q; _f3[1] = h / Q + p / LANDH.S; _f3[2] = h / Q + q / LANDH.S; }
    return _f3; };
  const vert = (i, j, a, b) => { const U = i * SPL + a,`);
hook("window.__landOut = ", "  WORLD_SPLIT = split.size;\n", "  WORLD_SPLIT = split.size;\n  if (LANDH.rec) { window.__landOut = { key: landKey(), n: LAND_H.length, at: [LANDH.out[0].length, LANDH.out[0].length + LANDH.out[1].length], bytes: Uint8Array.from(LANDH.out.flat()) }; console.info(\"LAND READY\"); } LANDH.F = LANDH.b = null; LANDH.out = null;\n");
// the shaders
hook("earlyShaders();", "view.appendChild(renderer.domElement);\n", "view.appendChild(renderer.domElement);\nearlyShaders();\n");
hook("renderer.compileAsync(onceEach(scene), camera, scene)", "const job = renderer.compileAsync(scene, camera);", "const job = renderer.compileAsync(onceEach(scene), camera, scene);");
hook("earlyPrograms(); await bootStep(\"Building the new cities\"", 'await bootStep("Building the new cities"', 'earlyPrograms(); await bootStep("Building the new cities"');
hook("earlyPrograms(); await bootStep(\"Vehicles", 'await bootStep("Vehicles, people and the police"', 'earlyPrograms(); await bootStep("Vehicles, people and the police"');
hook("earlyPrograms();\nfunction warmPeople", "function warmPeople() {", "earlyPrograms();\nfunction warmPeople() {");
hook("lampCheck();", "const job = renderer.compileAsync(onceEach", "lampCheck(); const job = renderer.compileAsync(onceEach");
hook("Building the whole 11 km world: under a minute", "Building the whole 4.8 km world: about 15\u201330 s, longest the first time", "Building the whole 11 km world: under a minute, longest the first time");
writeFileSync(out, s); console.log("boot installed");
