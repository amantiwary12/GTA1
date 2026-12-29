// The Lost Jungle (secret: on no map) and the plants, wood and moss it's made of:   node tools/jungle/install.mjs <in.html> <out.html>      (after cine)
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n");
let s = raw.replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const block = (name, f, at, before) => { const A = `/* ==== ${name} START ====`, Z = `/* ==== ${name} END ==== */\n`, code = readFileSync(new URL("./" + f, import.meta.url), "utf8").replace(/\r/g, ""), i = s.indexOf(A); if (i >= 0) s = s.slice(0, i) + code + s.slice(s.indexOf(Z, i) + Z.length); else once(at, before ? code + at : at + code); };
block("JUNGLE LAND", "land.js", "// the level lots under the wider world's houses (set once they're laid out)", true);
block("WILD", "wild.js", "/* ==== LEAN END ==== */\n");
block("JUNGLE", "jungle.js", "/* ==== WILD END ==== */\n");
block("GROVE", "world.js", "/* ==== JUNGLE END ==== */\n");
// ---- the land: height, water, colour, the finer cells ----
hook("if (JUNGLE.has(x, z)) return JUNGLE.h(", "function terrainExact(x, z) {\n", "function terrainExact(x, z) {\n  if (JUNGLE.has(x, z)) return JUNGLE.h(x, z, baseHeight(x, z));\n");
hook("const j = JUNGLE.water(x, z); if (j && j.sd < 5) return j.y;", "function waterLevelAt(x, z) {\n", "function waterLevelAt(x, z) {\n  const j = JUNGLE.water(x, z); if (j && j.sd < 5) return j.y;\n");
hook("if (JUNGLE.has(x, z)) { const q = JUNGLE.water(x, z); return", "function deepWaterAt(x, z, y) {\n", "function deepWaterAt(x, z, y) {\n  if (JUNGLE.has(x, z)) { const q = JUNGLE.water(x, z); return !!q && q.sd < 0 && terrainHeight(x, z) < q.y - 1.1 && groundUnder(x, y + 1, z) < q.y - 1.1; }\n");
hook("{ const q = JUNGLE.water(x, z); if (q && q.sd < 0 && g < q.y - 0.3)", "  { const q = riverQ(x, z); if (q && q.sd < 0 && g < q.y - 0.3) g = q.y + 0.2; }\n", "  { const q = riverQ(x, z); if (q && q.sd < 0 && g < q.y - 0.3) g = q.y + 0.2; }\n  { const q = JUNGLE.water(x, z); if (q && q.sd < 0 && g < q.y - 0.3) g = q.y + 0.2; }\n");
hook("q = riverQ(x, z) ?? JUNGLE.water(x, z);", "th = terrainHeight(x, z), q = riverQ(x, z);\n", "th = terrainHeight(x, z), q = riverQ(x, z) ?? JUNGLE.water(x, z);\n");
hook("if (JUNGLE.has(x, z)) JUNGLE.colour(c, x, z);", "    const n = Math.sin(x * 1.7) * Math.cos(z * 1.3) * 0.03;\n    return [c.r + n, c.g + n, c.b + n];", "    if (JUNGLE.has(x, z)) JUNGLE.colour(c, x, z);\n    const n = Math.sin(x * 1.7) * Math.cos(z * 1.3) * 0.03;\n    return [c.r + n, c.g + n, c.b + n];");
hook("townRoadD(x, z) > 60 && !JUNGLE.has(x, z);", "padEdge(x, z) > 20 && townRoadD(x, z) > 60; };", "padEdge(x, z) > 20 && townRoadD(x, z) > 60 && !JUNGLE.has(x, z); };");
hook("if (JUNGLE.fine(", "    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const k = b * N1 + a; if (near[k]", "    for (let a = Math.floor((JUNGLE.x - JUNGLE.R + MAP_HALF) / 10); a <= (JUNGLE.x + JUNGLE.R + MAP_HALF) / 10; a++) for (let b = Math.floor((JUNGLE.z - JUNGLE.R + MAP_HALF) / 10); b <= (JUNGLE.z + JUNGLE.R + MAP_HALF) / 10; b++) if (JUNGLE.fine(a * 10 - MAP_HALF, b * 10 - MAP_HALF)) near[b * N1 + a] = 1;\n    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const k = b * N1 + a; if (near[k]");
// ---- what grows and stands there: only its own trees and posts ----
hook("if (JUNGLE.has(x, z) && !JUNGLE.planting) return; if (built)", "colour = null, g = null) { if (built)", "colour = null, g = null) { if (JUNGLE.has(x, z) && !JUNGLE.planting) return; if (built)");
hook("JUNGLE.plant(); TREES.build();", "  TREES.build();\n", "  JUNGLE.plant(); TREES.build();\n");
{ const m = s.match(/function addPost\(([^)]*)\) \{\n?/); if (!m) throw new Error("addPost"); hook("if (!JUNGLE.planting && JUNGLE.has(x, z)) return;", m[0], m[0] + "  if (!JUNGLE.planting && JUNGLE.has(x, z)) return;\n"); }
hook("if (JUNGLE.has(x, z)) { const q = JUNGLE.water(x, z); if (q && q.sd < 0.6)", "  const bare = (x, z, h) => {\n", "  const bare = (x, z, h) => {\n    if (JUNGLE.has(x, z)) { const q = JUNGLE.water(x, z); if (q && q.sd < 0.6) return true; if ((x - JUNGLE.x) ** 2 + (z - JUNGLE.z) ** 2 < 25600 && JUNGLE.offWalk(x, z) < 1.4) return true; }\n");
// ---- the rest of the world: where the trees are, what's bare, start and every frame ----
hook("(TREES.by ??= new Map())", "        const ck = Math.floor(p.x / 1200) * 100 + Math.floor(p.z / 1200); if (!chunks.has(ck))", "        { const gk = Math.floor(p.x / 40) * 10007 + Math.floor(p.z / 40), B = (this.by ??= new Map()); (B.get(gk) ?? B.set(gk, []).get(gk)).push(p.x, p.y, p.z, t.kind, t.sc); }   // (TREES.by ??= new Map())\n        const ck = Math.floor(p.x / 1200) * 100 + Math.floor(p.z / 1200); if (!chunks.has(ck))");
hook("return { kinds, bare, update() {", "  return { kinds, update() {\n    const cp = camera.position, on = !P.under", "  return { kinds, bare, update() {\n    const cp = camera.position, on = !P.under");
hook("GROVE.start();", "LEAN.start(); AQUA.start();\n", "LEAN.start(); AQUA.start(); GROVE.start();\n");
// ---- you: cliffs stop you and cars; F takes the idol ----
hook("const q = JUNGLE.clip(", "  let [nx, nz] = fenceClip(p.x, p.z, p.x + mx, p.z + mz, PLAYER_R);\n", "  let [nx, nz] = fenceClip(p.x, p.z, p.x + mx, p.z + mz, PLAYER_R);\n  { const q = JUNGLE.clip(p.x, p.z, nx, nz); if (q) [nx, nz] = q; }\n");
hook("pen += JUNGLE.wall(", "  for (const c of vehicleCircles(v, x, z, Math.sin(yaw), Math.cos(yaw))) {\n    for (const o of postsNear(c.x, c.z, _posts))", "  for (const c of vehicleCircles(v, x, z, Math.sin(yaw), Math.cos(yaw))) {\n    pen += JUNGLE.wall(c.x, c.z, v.g.position.y);\n    for (const o of postsNear(c.x, c.z, _posts))");
hook("const wild = JUNGLE.act(p);", "  const quest = questInteraction(p); if (quest) return quest;", "  const wild = JUNGLE.act(p); if (wild) return wild;\n  const quest = questInteraction(p); if (quest) return quest;");
hook("  JUNGLE.reset();\n", "  LIFE.reset();\n  FREIGHT.reset();", "  LIFE.reset();\n  JUNGLE.reset();\n  FREIGHT.reset();");
hook("50 : 24) * (L.k ?? 1)", "(L.kind === \"street\" ? 50 : 24) * n", "(L.kind === \"street\" ? 50 : 24) * (L.k ?? 1) * n");
// ---- the tall grass: feathery heads of small upswept spikelets (they were three flat diamonds) ----
hook("(spikelets", `      for (const ra of [a, a + 1.05, a + 2.1]) {
        const ux = Math.cos(ra) * 0.045, uz = Math.sin(ra) * 0.045;
        const p0 = vert(x, bot, z, c, 0.25), p1 = vert(x + ux, (top + bot) / 2, z + uz, c, 0.25), p2 = vert(x, top, z, c, 0.25), p3 = vert(x - ux, (top + bot) / 2, z - uz, c, 0.25);
        I.push(p0, p1, p2, p0, p2, p3);
      }
`, `      for (let q = 0; q < 17; q++) {                                                               // (spikelets round the stalk, shorter towards the tip)
        const f = q / 16, y = bot + (top - bot) * f * 0.94, sa = a + q * 2.4, L = 0.115 * (1 - f * 0.55), dx = Math.cos(sa), dz = Math.sin(sa), w = 0.0085, k = 0.62 + 0.3 * ((q * 7) % 5) / 5, c0 = [c[0] * k * 0.8, c[1] * k * 0.74, c[2] * k * 0.6], c1 = [c[0] * k * 1.12, c[1] * k * 1.06, c[2] * k * 0.92];
        I.push(vert(x - dz * w, y, z + dx * w, c0, 0.25), vert(x + dz * w, y, z - dx * w, c0, 0.25), vert(x + dx * L * 0.62, y + L, z + dz * L * 0.62, c1, 0.25));
      }
      { const px = Math.cos(a) * 0.004, pz = Math.sin(a) * 0.004, s0 = [0.5, 0.45, 0.27]; I.push(vert(x - px, bot - 0.06, z - pz, s0, 0.25), vert(x + px, bot - 0.06, z + pz, s0, 0.25), vert(x, top + 0.05, z, s0, 0.25)); }
`);
hook("GROVE.update(dt, time);", "  updateDesert(dt, time);\n", "  updateDesert(dt, time);\n  JUNGLE.update(dt, time); GROVE.update(dt, time);\n");
hook("window.__game = { JUNGLE, WILD, GROVE,", "window.__game = {", "window.__game = { JUNGLE, WILD, GROVE,");
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("jungle installed into", out);
