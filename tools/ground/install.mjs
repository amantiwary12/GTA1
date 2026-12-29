// The ground you see is the ground you stand on:   node tools/ground/install.mjs <in.html> <out.html>      (safe to repeat; after gfx, before touch)
// Past +-1200 the land is a 10 m grid. The cells along roads and round houses (HGRID.ex) are now split GSUB x GSUB, and both the drawn
// tiles and terrainHeight use those same small triangles (latNode). Before, they were drawn by strips laid over tiles that were let
// down 1.5 m, while you stood at the exact height: at the strips' edges cars and people floated. Check: node test/ground-only.mjs [page]
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv; let s = readFileSync(inn, "utf8"); const crlf = s.includes("\r\n"); s = s.replace(/\r/g, "");
const one = a => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); return s.indexOf(a); };
const hook = (done, a, b) => { if (s.includes(done)) return; one(a); s = s.replace(a, () => b); };
const cut = (from, to, b = "") => { if (!s.includes(from)) return; const i = one(from), j = s.indexOf(to, i); if (j < 0) throw new Error("no end: " + to); s = s.slice(0, i) + b + s.slice(j); };
// the military road reaches the depot's roundabout level with it (it came in up to 1.7 m lower, so the grass stood over the road there)
hook("[590, -3.6, 106], [650, 0, 86]", "[500, -9, 142], [590, -5, 106], [650, -1.5, 86], [690, 0, 80]", "[500, -8.4, 142], [590, -3.6, 106], [650, 0, 86], [690, 0, 80]");
// (asked for every height of the land: its numbers at hand instead of looked up in BASE each time)
hook("const _bE = [", "const baseEdge = (x, z) => Math.max(Math.abs(x - BASE.x) - BASE.hw, Math.abs(z - BASE.z) - BASE.hd);", "const _bE = [BASE.x, BASE.hw, BASE.z, BASE.hd], _bx = _bE[0], _bw = _bE[1], _bz = _bE[2], _bd = _bE[3], baseEdge = (x, z) => { const a = (x < _bx ? _bx - x : x - _bx) - _bw, b = (z < _bz ? _bz - z : z - _bz) - _bd; return a > b ? a : b; };");
hook("const GSUB = 3;", "function gridHeight(x, z) {\n", `const GSUB = 3;
// a point of the fine grid in cell (a, b) along a road or round a house: exact, but on the straight line between two nodes where the
// next cell is a plain one, so there's never a step or a gap
function latNode(a, b, i, j) {
  const H = HGRID, n = H.n, N1 = n + 1, ei = i === 0 || i === GSUB, ej = j === 0 || j === GSUB; if (ei && ej) return hNode((b + j / GSUB) * N1 + a + i / GSUB);
  const o = (H.ex[b * n + a] - 1) * (GSUB + 1) ** 2 + j * (GSUB + 1) + i, v = H.fine[o]; if (v === v) return v;
  if (ei && !H.ex[b * n + a + (i ? 1 : -1)]) { const k = b * N1 + a + (i ? 1 : 0), p = hNode(k); return (H.fine[o] = p + (hNode(k + N1) - p) * j / GSUB); }
  if (ej && !H.ex[(b + (j ? 1 : -1)) * n + a]) { const k = (b + (j ? 1 : 0)) * N1 + a, p = hNode(k); return (H.fine[o] = p + (hNode(k + 1) - p) * i / GSUB); }
  return (H.fine[o] = terrainExact((a * GSUB + i) * 10 / GSUB - MAP_HALF, (b * GSUB + j) * 10 / GSUB - MAP_HALF));
}
function gridHeight(x, z) {
`);
hook("return h3 + (h2 - h3)", "  if (HGRID.ex?.[b * n + a]) return NaN;                           // (a cell along a road: the exact height, below)\n", `  if (HGRID.ex?.[b * n + a]) {                                      // (a cell along a road or round a house: the fine grid)
    const u = Math.min(1, Math.max(0, gx - a)) * GSUB, v = Math.min(1, Math.max(0, gz - b)) * GSUB, i = Math.min(GSUB - 1, Math.floor(u)), j = Math.min(GSUB - 1, Math.floor(v)), p = u - i, q = v - j, h1 = latNode(a, b, i + 1, j), h2 = latNode(a, b, i, j + 1);
    if (p + q < 1) { const h0 = latNode(a, b, i, j); return h0 + (h1 - h0) * p + (h2 - h0) * q; }
    const h3 = latNode(a, b, i + 1, j + 1); return h3 + (h2 - h3) * (1 - p) + (h1 - h3) * (1 - q); }
`);
hook("ex = new Int32Array(n * n);", "ex = new Uint8Array(n * n);", "ex = new Int32Array(n * n); let exN = 0;                    // (ex: 0, or the cell's number + 1)");
hook("ex[b * n + a] = ++exN;", "ex[b * n + a] = 1; }\n    HGRID.ex = ex; }", "ex[b * n + a] = ++exN; }\n    HGRID.fine = new Float32Array(exN * (GSUB + 1) ** 2).fill(NaN); HGRID.ex = ex; }");
cut("  // the roads out here also get a fine strip of ground", "  let verts = 0; const LIST = [];\n");
hook("const FV = new Map(), A0", "pos.push(x, h - sink(x, z), z); col.push(...terrainColour(x, z, h)); }\n    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const k = b * N1 + a; idx.push(k, k + N1, k + 1, k + 1, k + N1, k + N1 + 1); }\n",
`pos.push(x, h, z); col.push(...terrainColour(x, z, h)); }
    const FV = new Map(), A0 = Math.round((x0 + MAP_HALF) / 10), B0 = Math.round((z0 + MAP_HALF) / 10);
    const fine = (a, b, i, j) => { const u = a * GSUB + i, v = b * GSUB + j; if (u % GSUB === 0 && v % GSUB === 0) return v / GSUB * N1 + u / GSUB; const q = v * 1000 + u; let k = FV.get(q); if (k === undefined) { const x = x0 + u * 10 / GSUB, z = z0 + v * 10 / GSUB, h = latNode(A0 + a, B0 + b, i, j); FV.set(q, k = pos.length / 3); pos.push(x, h, z); col.push(...terrainColour(x, z, h)); } return k; };
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const k = b * N1 + a; if (!HGRID.ex[(B0 + b) * HGRID.n + A0 + a]) { idx.push(k, k + N1, k + 1, k + 1, k + N1, k + N1 + 1); continue; }
      for (let j = 0; j < GSUB; j++) for (let i = 0; i < GSUB; i++) { const p = fine(a, b, i, j), q = fine(a, b, i, j + 1), r = fine(a, b, i + 1, j), t = fine(a, b, i + 1, j + 1); idx.push(p, q, r, r, q, t); } }
    const NV = pos.length / 3;
`);
hook("skirtUp(g, NV);", "skirtUp(g, N1 * N1);", "skirtUp(g, NV);");
cut("  const stripMat = detailMat(terrain.material.clone()", "  // the new roads: asphalt, white edge lines");
cut("  { const yards = new Map();\n", s.includes("  { const yards = new Map();\n") ? s.slice(s.indexOf('m.name = "houseLots"')).match(/m\.name = "houseLots"[^\n]*\n([^\n]*\n)/)[1] : "");
// the old map (inside +-1200, a 3 m and 6 m grid): cells whose flat triangles miss the real ground by over 14 cm are split 3 x 3, in
// pieces of 300 m (named terrainTile, in WORLD.cull) so only those in view are drawn
hook("const SPL = 3", "  tGeo.setIndex(new THREE.BufferAttribute(keep, 1));\n}\n", `  tGeo.setIndex(new THREE.BufferAttribute(keep, 1));
  const SPL = 3, N1 = SEG + 1, P = tGeo.attributes.position.array, NR = tGeo.attributes.normal.array, CL = tGeo.attributes.color.array, split = new Set(), at = (c, u, v) => { const i = c % SEG, j = Math.floor(c / SEG), k = j * N1 + i, h1 = P[k * 3 + 4], h2 = P[(k + N1) * 3 + 1]; if (u + v < 1) { const h0 = P[k * 3 + 1]; return h0 + (h1 - h0) * u + (h2 - h0) * v; } const h3 = P[(k + N1) * 3 + 4]; return h3 + (h2 - h3) * (1 - u) + (h1 - h3) * (1 - v); };
  // (where the land hardly bends from one corner to the next, flat triangles are near enough: only the rest is measured, which saves over a million heights at the start-up)
  const rough = new Uint8Array(N1 * N1).fill(1); for (let j = 1; j < SEG; j++) for (let i = 1; i < SEG; i++) { const k = j * N1 + i, h = 2 * P[k * 3 + 1]; rough[k] = Math.abs(P[k * 3 - 2] + P[k * 3 + 4] - h) > 0.3 || Math.abs(P[(k - N1) * 3 + 1] + P[(k + N1) * 3 + 1] - h) > 0.3 ? 1 : 0; }
  for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) { const c = j * SEG + i; if (CAVE_HOLE.has(c) || CANAL_HOLE.has(c)) continue; const x = gridCoord(i), z = gridCoord(j), w = gridCoord(i + 1) - x, d = gridCoord(j + 1) - z;
    { const k = j * N1 + i, t = P[k * 3 + 1] + P[(k + N1) * 3 + 4] - P[k * 3 + 4] - P[(k + N1) * 3 + 1]; if (!(rough[k] | rough[k + 1] | rough[k + N1] | rough[k + N1 + 1]) && t < 0.3 && t > -0.3) continue; }
    for (const [u, v] of [[0.5, 0.5], [0.5, 0], [0, 0.5], [0.25, 0.25], [0.75, 0.75]]) if (Math.abs(terrainHeight(x + u * w, z + v * d) - at(c, u, v)) > 0.14) { split.add(c); break; } }
  const np = [], nn = [], nc = [], ni = [], made = new Map(), hole = c => CAVE_HOLE.has(c) || CANAL_HOLE.has(c), nrm = new THREE.Vector3();
  const vert = (i, j, a, b) => { const U = i * SPL + a, V = j * SPL + b; if (U % SPL === 0 && V % SPL === 0) return V / SPL * N1 + U / SPL; const q = V * SEG * 8 + U; let k = made.get(q); if (k !== undefined) return k;
    const u = a / SPL, v = b / SPL, x = gridCoord(i) + (gridCoord(i + 1) - gridCoord(i)) * u, z = gridCoord(j) + (gridCoord(j + 1) - gridCoord(j)) * v, c = j * SEG + i, ei = a === 0 || a === SPL, ej = b === 0 || b === SPL;
    const far = ei ? (a ? i + 1 < SEG : i > 0) ? c + (a ? 1 : -1) : -1 : ej ? (b ? j + 1 < SEG : j > 0) ? c + (b ? SEG : -SEG) : -1 : c, plain = !split.has(far), h = plain ? at(c, u, v) : terrainHeight(x, z);
    if (plain) { const k0 = ei ? j * N1 + i + (a ? 1 : 0) : (j + (b ? 1 : 0)) * N1 + i, k1 = ei ? k0 + N1 : k0 + 1, t = ei ? v : u; nrm.set(NR[k0 * 3] + (NR[k1 * 3] - NR[k0 * 3]) * t, NR[k0 * 3 + 1] + (NR[k1 * 3 + 1] - NR[k0 * 3 + 1]) * t, NR[k0 * 3 + 2] + (NR[k1 * 3 + 2] - NR[k0 * 3 + 2]) * t).normalize(); }
    else nrm.set(h - terrainHeight(x + 1, z), 1, h - terrainHeight(x, z + 1)).normalize();
    k = N1 * N1 + np.length / 3; made.set(q, k); np.push(x, h, z); nn.push(nrm.x, nrm.y, nrm.z); nc.push(...terrainColour(x, z, h)); return k; };
  const bits = new Map();
  for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) { const c = j * SEG + i; if (hole(c)) continue; if (!split.has(c)) { const k = j * N1 + i; ni.push(k, k + N1, k + 1, k + N1, k + N1 + 1, k + 1); continue; }
    const bk = Math.floor(gridCoord(i) / 300) * 100 + Math.floor(gridCoord(j) / 300); let B = bits.get(bk); if (!B) bits.set(bk, (B = []));
    for (let b = 0; b < SPL; b++) for (let a = 0; a < SPL; a++) { const p = vert(i, j, a, b), q = vert(i, j, a, b + 1), r = vert(i, j, a + 1, b), t = vert(i, j, a + 1, b + 1); B.push(p, q, r, q, t, r); } }
  tGeo.setIndex(new THREE.BufferAttribute(new Uint32Array(ni), 1));
  for (const B of bits.values()) { const m = new Map(), p = [], n = [], c = [], id = B.map(k => { let o = m.get(k); if (o === undefined) { m.set(k, (o = p.length / 3)); const e = k - N1 * N1, [a, b, d, q] = e < 0 ? [P, NR, CL, k] : [np, nn, nc, e]; for (let w = 0; w < 3; w++) { p.push(a[q * 3 + w]); n.push(b[q * 3 + w]); c.push(d[q * 3 + w]); } } return o; });
    const g = new THREE.BufferGeometry(); for (const [k, v] of [["position", p], ["normal", n], ["color", c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); g.setIndex(id); g.computeBoundingSphere(); SPLIT_GEOS.push(g); }
  WORLD_SPLIT = split.size;
}
`);
hook("let WORLD_SPLIT", "const CAVE_HOLE = new Set();\n", "const SPLIT_GEOS = []; let WORLD_SPLIT = 0;                                               // (how many cells of the old map are drawn finely)\nconst CAVE_HOLE = new Set();\n");
hook("for (const g of SPLIT_GEOS)", "terrain.receiveShadow = true;\nscene.add(terrain);\n", "terrain.receiveShadow = true;\nscene.add(terrain);\nfor (const g of SPLIT_GEOS) { const m = new THREE.Mesh(g, terrain.material); m.receiveShadow = true; m.name = \"terrainTile\"; scene.add(m); WORLD.cull.push(m); }\n");
if (/stripMat|houseLots|roadVerge/.test(s)) console.log("left over:", [...s.matchAll(/^.*(stripMat|houseLots|roadVerge).*$/gm)].map(m => m[0].trim().slice(0, 160)));
// (an older page has the block without its shortcut)
hook("else nrm.set(h - terrainHeight(x + 1, z), 1, h - terrainHeight(x, z + 1)).normalize();", "else nrm.set(terrainHeight(x - 0.7, z) - terrainHeight(x + 0.7, z), 1.4, terrainHeight(x, z - 0.7) - terrainHeight(x, z + 0.7)).normalize();", "else nrm.set(h - terrainHeight(x + 1, z), 1, h - terrainHeight(x, z + 1)).normalize();");
hook("const rough = new Uint8Array(N1 * N1)", "  for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) { const c = j * SEG + i; if (CAVE_HOLE.has(c) || CANAL_HOLE.has(c)) continue; const x = gridCoord(i)", "  // (where the land hardly bends from one corner to the next, flat triangles are near enough: only the rest is measured, which saves over a million heights at the start-up)\n  const rough = new Uint8Array(N1 * N1).fill(1); for (let j = 1; j < SEG; j++) for (let i = 1; i < SEG; i++) { const k = j * N1 + i, h = 2 * P[k * 3 + 1]; rough[k] = Math.abs(P[k * 3 - 2] + P[k * 3 + 4] - h) > 0.3 || Math.abs(P[(k - N1) * 3 + 1] + P[(k + N1) * 3 + 1] - h) > 0.3 ? 1 : 0; }\n  for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) { const c = j * SEG + i; if (CAVE_HOLE.has(c) || CANAL_HOLE.has(c)) continue; const x = gridCoord(i)");
hook("rough[k + N1 + 1]) && t < 0.3", "    for (const [u, v] of [[0.5, 0.5], [0.5, 0], [0, 0.5], [0.25, 0.25], [0.75, 0.75]]) if", "    { const k = j * N1 + i, t = P[k * 3 + 1] + P[(k + N1) * 3 + 4] - P[k * 3 + 4] - P[(k + N1) * 3 + 1]; if (!(rough[k] | rough[k + 1] | rough[k + N1] | rough[k + N1 + 1]) && t < 0.3 && t > -0.3) continue; }\n    for (const [u, v] of [[0.5, 0.5], [0.5, 0], [0, 0.5], [0.25, 0.25], [0.75, 0.75]]) if");
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("the ground installed into", out);
