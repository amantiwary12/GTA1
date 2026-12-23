// Can you walk everywhere? Floods each look with your body through its real colliders, from the front gate:   node tools/houses/reach.mjs [look...]
// It must get in, up every flight, into every room and (where there's one) out on the roof.
import fs from "node:fs"; import { createRequire } from "node:module"; import { apply } from "./install.mjs";
const THREE = createRequire(new URL("../../test/package.json", import.meta.url))("three"), page = apply(fs.readFileSync(new URL("../../factory3d.html", import.meta.url), "utf8"));
const cut = (a, b) => { const i = page.indexOf(a), j = page.indexOf(b, i); if (i < 0 || j < 0) throw new Error("no " + a); return page.slice(i, j); };
const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : k.toString().startsWith("create") ? () => ({ addColorStop() {} }) : () => undefined, set: (t, k, v) => (t[k] = v, true) });
const document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
const run = new Function("THREE", "document", `const townWinMats = [], villageHomes = [], villageShells = [], scene = new THREE.Scene(), WORLD = { hamlets: [], cull: [], signs: [], houses: [] };
${cut("/* ---- generated textures ---- */", "// UVs from world size")}\n${cut("  const tex = { plaster: VT.plaster", "  const chunks = new Map();")}
return { names: Object.keys(LOOK), make: (look, seed) => { const h = { x: 0, y: 0, z: 0, yaw: 0, ymin: -1, look, seed }; villageHomes.length = 0; begin(h, 0); CH = {}; CB = []; SH = []; HD = []; LOOK[look].b(); for (const s of SH) flushShell(s); h.sh = SH; h.doorsL = HD; begin(h, 77); LOOK[look].f(); dress(h);
  let ext = [1e9, -1e9, 1e9, -1e9]; for (const b of CB) ext = [Math.min(ext[0], b[0]), Math.max(ext[1], b[1]), Math.min(ext[2], b[4]), Math.max(ext[3], b[5])]; return { CB, SH, HD, ext, homes: villageHomes.length }; } };`)(THREE, document);
const R = 0.3, C = 0.1, want = process.argv.slice(2); let fails = 0;
for (const look of want.length ? want : run.names) for (const seed of [7, 8]) {
  const t0 = Date.now(), { CB, SH, ext } = run.make(look, seed), X0 = -20, N = 400, cell = new Map();
  CB.forEach((b, i) => { for (let x = Math.floor(b[0] - R); x <= b[1] + R; x++) for (let z = Math.floor(b[4] - R); z <= b[5] + R; z++) { const k = x * 1000 + z; cell.has(k) ? cell.get(k).push(b) : cell.set(k, [b]); } });
  const at = (x, z) => cell.get(Math.floor(x) * 1000 + Math.floor(z)) ?? [], ground = (x, z, y) => { let g = -0.12; for (const b of at(x, z)) if (x >= b[0] && x <= b[1] && z >= b[4] && z <= b[5]) { if (b[3] <= y + 0.5 && b[3] > g) g = b[3]; } return g; };
  const free = (x, z, y) => { for (const b of at(x, z)) if (b[3] > y + 0.5 && b[2] < y + 1.75) { const dx = Math.max(b[0] - x, x - b[1], 0), dz = Math.max(b[4] - z, z - b[5], 0); if (dx * dx + dz * dz < R * R) return false; } return true; };
  const seen = new Set(), Q = [], pts = [], key = (i, j, y) => (i * N + j) * 400 + Math.round((y + 1) * 4), push = (i, j, y) => { const x = X0 + i * C, z = X0 + j * C, g = ground(x, z, y); if (g < y - 0.6 || !free(x, z, g)) return; const k = key(i, j, g); if (seen.has(k)) return; seen.add(k); Q.push([i, j, g]); pts.push([x, g, z]); };
  push(200, 370, 0); for (let q = 0; q < Q.length; q++) { const [i, j, y] = Q[q]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (i + a > 0 && i + a < N && j + b > 0 && j + b < N) push(i + a, j + b, y); }
  const bad = []; for (const s of SH) for (const fl of [s.y0, ...s.mids]) { const inn = (p, m) => p[0] > s.x0 + m && p[0] < s.x1 - m && p[2] > s.z0 + m && p[2] < s.z1 - m && Math.abs(p[1] - fl) < 0.12, n = pts.filter(p => inn(p, 0.2)).length * C * C;
    let open = 0; for (let x = s.x0 + 0.5; x < s.x1 - 0.4; x += 0.2) for (let z = s.z0 + 0.5; z < s.z1 - 0.4; z += 0.2) { const g = ground(x, z, fl + 0.1); if (Math.abs(g - fl) < 0.12 && free(x, z, g)) open += 0.04; } const ok = open < 0.5 || n > open * 0.8; if (!ok) bad.push(`floor ${fl.toFixed(1)} x ${s.x0.toFixed(1)}..${s.x1.toFixed(1)} z ${s.z0.toFixed(1)}..${s.z1.toFixed(1)}: reached ${n.toFixed(1)} of ${open.toFixed(1)} m²`); }
  if (bad.length) fails++; console.log(`${bad.length ? "FAIL" : "PASS"} ${look}:${seed} highest ${pts.reduce((m, p) => Math.max(m, p[1]), -9).toFixed(1)} m, solids x ${ext[0].toFixed(1)}..${ext[1].toFixed(1)} z ${ext[2].toFixed(1)}..${ext[3].toFixed(1)}, ${CB.length} boxes, ${Date.now() - t0} ms${bad.map(b => "\n     " + b).join("")}`);
}
console.log(fails ? fails + " FAILED" : "all reachable"); process.exit(fails ? 1 : 0);
