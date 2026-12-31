// The island's rivers and the six-lane highway:   node tools/rivers/install.mjs <in.html> <out.html>   (after nature, sea and swim; before boot and touch)
// Blocks RIVERS LAND and RIVERS BUILD, and small hooks. Also puts in tools/desert's two SPANS blocks (the bridges). After it: node tools/boot/make-land.mjs and node tools/gfx/make-map.mjs
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n"); let s = raw.replace(/\r/g, "");
const rd = p => readFileSync(new URL(p, import.meta.url), "utf8").replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 110)}`); s = s.replace(a, () => b); }, hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const block = (name, code, before) => { const A = `/* ==== ${name} START ====`, Z = `/* ==== ${name} END ==== */\n`, i = s.indexOf(A); if (i >= 0) s = s.slice(0, i) + code + s.slice(s.indexOf(Z, i) + Z.length); else once(before, code + before); };
const L = JSON.parse(rd("./layout.json"));
block("RIVERS LAND", rd("./rivers.js").replace("/*LIST*/", () => JSON.stringify(L.rivers)), "function riverQ(x, z) {\n");
hook("function riverQ0(x, z) {", "function riverQ(x, z) {\n", "function riverQ(x, z) { const a = riverQ0(x, z); if (!RIVERS.on) return a; const b = RIVERS.q(x, z); return !b ? a : !a || b.sd < a.sd ? b : a; }\nfunction riverQ0(x, z) {\n");
hook("const re = q.re ?? RIVER.reach", "  if (q.sd < 0) return Math.min(h, q.y - 0.5 - (RIVER.depth - 0.5) * rvS(0, 16, -q.sd));\n", "  const re = q.re ?? RIVER.reach, dp = q.dp ?? RIVER.depth;\n  if (q.sd < 0) return Math.min(h, q.y - 0.5 - (dp - 0.5) * rvS(0, 16, -q.sd));\n");
hook("rvS(0, re, q.sd)", "rvS(0, RIVER.reach, q.sd)", "rvS(0, re, q.sd)");
hook("RIVERS.on || x > RIVER.bx0", "h = x > RIVER.bx0 && x < RIVER.bx1", "h = RIVERS.on || x > RIVER.bx0 && x < RIVER.bx1");
// a road keeps its height once it is well away from the water (a wide bank pulled the Frontier Road down 100 m from the river): rdW is how much of a road's bed the last terrainHeight0 stood on
// (where a road meets its bridge both share a point: it must not be eased away from the deck)
hook("n0 = fix.size", "fix = new Set(R.closed ? [] : [0, 1, n - 2, n - 1]);", "fix = new Set(R.closed ? [] : [0, 1, n - 2, n - 1]); R.pts.forEach((p, i) => { if (p.u || R.pts[i - 1]?.u || R.pts[i + 1]?.u) fix.add(i); }); const n0 = fix.size;");
hook("fix.size <= n0", "if (fix.size <= 4) continue;", "if (fix.size <= n0) continue;");
hook("let rdW = 0;", "function terrainHeight0(x, z) {\n", "let rdW = 0;\nfunction terrainHeight0(x, z) {\n  rdW = 0;\n");
hook("if (wr > rdW) rdW = wr;", "        if (wr > 0) h += (q.y - h) * wr;\n      }\n    }\n    for (const T of TOWNS)", "        if (wr > 0) h += (q.y - h) * wr;\n        if (wr > rdW) rdW = wr;\n      }\n    }\n    for (const T of TOWNS)");
hook("const cv = Math.min(bank", "  return Math.min(bank + (h - bank) * rvS(0, re, q.sd), h + Math.max(0, 2.5 - q.sd * 0.2));", "  const cv = Math.min(bank + (h - bank) * rvS(0, re, q.sd), h + Math.max(0, 2.5 - q.sd * 0.2)); return q.re && rdW ? cv + (h - cv) * rdW * rvS(22, 48, q.sd) : cv;");
hook("RIVERS.wide(x, z) < 22 ||", "townRoadD(x, z) < 11.5 || (z > 40", "townRoadD(x, z) < 11.5 || RIVERS.wide(x, z) < 22 || (z > 40");
hook("RIVERS.on ? RIVERS.sink(x, z, g) : g", "  return LOTS ? lotGrade(x, z, h) : h;\n}\nfunction terrainHeight0(", "  const g = LOTS ? lotGrade(x, z, h) : h; return RIVERS.on ? RIVERS.sink(x, z, g) : g;\n}\nfunction terrainHeight0(");
hook("!JUNGLE.has(x, z) && !RIVERS.q(x, z)", "townRoadD(x, z) > 60 && !JUNGLE.has(x, z);", "townRoadD(x, z) > 60 && !JUNGLE.has(x, z) && !RIVERS.q(x, z);");
hook("// (and the rivers' banks)", "    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const k = b * N1 + a; if (near[k] && near[k + 1]", `    for (const r of RIVERS.list) for (const p of r.S) { const w = p.w + 14, m = Math.ceil((w + 12) / 10), a0 = Math.round((p.x + MAP_HALF) / 10), b0 = Math.round((p.z + MAP_HALF) / 10);      // (and the rivers' banks)
      for (let a = Math.max(0, a0 - m); a <= Math.min(n, a0 + m); a++) for (let b = Math.max(0, b0 - m); b <= Math.min(n, b0 + m); b++) if (Math.hypot(a * 10 - MAP_HALF - p.x, b * 10 - MAP_HALF - p.z) < w + 12) near[b * N1 + a] = 1; }
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const k = b * N1 + a; if (near[k] && near[k + 1]`);
hook("...(RIVER.S ?? []), ...RIVERS", "...(RIVER.S ?? [])]) mark(", "...(RIVER.S ?? []), ...RIVERS.list.flatMap(r => r.S)]) mark(");
hook("(RIVERS.deck(px, pz) ?? terrainHeight(px, pz)) + lift", "vs.push(px, terrainHeight(px, pz) + lift, pz); }\n    if (i) { const j = i * 2; idx.push(j - 2", "vs.push(px, (RIVERS.deck(px, pz) ?? terrainHeight(px, pz)) + lift, pz); }\n    if (i) { const j = i * 2; idx.push(j - 2");
hook("// (three lanes each way)", "    lineStrip(P2, 0, 4.3, roadMat, 0.1);\n", `    if (R.wide) {                                                // (three lanes each way): a wall between them, white lines, lamps
      for (let k = 0; k < 8; k++) lineStrip(P2, -10.94 + k * 3.125, 1.6, roadMat, 0.13); for (const s of [-1, 1]) { lineStrip(P2, s * 12.15, 0.1, whiteMat, 0.15); lineStrip(P2, s * 0.55, 0.08, lineMat, 0.15); for (const o of [4.6, 8.3]) for (let i = 1; i < P2.length - 1; i += 2) lineStrip([P2[i], P2[i + 1]], s * o, 0.08, whiteMat, 0.15); }
      for (let i = 14; i < P2.length - 15; i++) { const [ax, az] = P2[i], [bx, bz] = P2[i + 1], l = Math.hypot(bx - ax, bz - az), y0 = terrainHeight(ax, az), y1 = terrainHeight(bx, bz), yaw = Math.atan2(bx - ax, bz - az); if (!RIVERS.gaps.some(([x, z]) => Math.hypot(ax - x, az - z) < 26)) cSolid((ax + bx) / 2, (y0 + y1) / 2, (az + bz) / 2, yaw, g => { const m = box(g, 0.6, 0.95, l + 0.15, M.concrete ?? M.dark, 0, -0.02, 0); m.rotation.x = -Math.atan2(y1 - y0, l); });
        if (i % 7 === 0) for (const s of [-1, 1]) { const fx = (bx - ax) / l, fz = (bz - az) / l; streetLamp(ax - fz * s * 13.8, az + fx * s * 13.8, fz * s, -fx * s); } }
      continue; }
    if (!R.closed) { while (P2.length > 4 && RIVERS.wide(...P2[0]) < 11.5) P2.shift(); while (P2.length > 4 && RIVERS.wide(...P2.at(-1)) < 11.5) P2.pop(); }      // (a ramp begins at the highway's edge)
    lineStrip(P2, 0, 4.3, roadMat, 0.1);
`);
hook("|| RIVERS.clear(_p.x, _p.z)", "if (q && q.sd < 2.5 && _p.y < q.y + 0.6) {", "if (q && q.sd < 2.5 && _p.y < q.y + 0.6 || RIVERS.clear(_p.x, _p.z)) {");
// (whatever was cleared away takes its own post along)
hook("goneAt.add(", "{ o.setMatrixAt(i, zero); hit = true; }\n    }\n    if (hit) o.instanceMatrix.needsUpdate = true;\n  });\n  for (const [k, l] of POST_GRID)", "{ o.setMatrixAt(i, zero); hit = true; goneAt.add(Math.round(_p.x * 2) + \",\" + Math.round(_p.z * 2)); }\n    }\n    if (hit) o.instanceMatrix.needsUpdate = true;\n  });\n  const isGone = o => { for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (goneAt.has(Math.round(o.x * 2) + a + \",\" + (Math.round(o.z * 2) + b))) return true; return false; };\n  for (const [k, l] of POST_GRID)");
// (a tree that a gorge's new slope has buried whole goes, with its trunk, which stopped you inside the rock; after the land's grid is there, since that is what you stand on)
hook("a tree buried whole", "crowdTraffic = drivables;", `crowdTraffic = drivables;
scene.traverse(o => { if (!o.isInstancedMesh || o.name !== "trees") return; const m = new THREE.Matrix4(); let hit = false;      // (a tree buried whole)
  for (let i = 0; i < o.count; i++) { const a = o.instanceMatrix.array, x = a[i * 16 + 12], y = a[i * 16 + 13], z = a[i * 16 + 14]; if (!(RIVERS.q(x, z)?.sd < 110) || terrainHeight(x, z) - y < 6) continue;
    o.setMatrixAt(i, m.makeScale(0, 0, 0)); hit = true; const near = l => l.filter(p => Math.hypot(p.x - x, p.z - z) > 0.8); for (const [k, l] of POST_GRID) if (l.some(p => Math.hypot(p.x - x, p.z - z) <= 0.8)) POST_GRID.set(k, near(l)); }
  if (hit) o.instanceMatrix.needsUpdate = true; });`);
hook("goneAt = new Set()", "zero = new THREE.Matrix4().makeScale(0, 0, 0);\n  scene.updateMatrixWorld(true);", "zero = new THREE.Matrix4().makeScale(0, 0, 0), goneAt = new Set();\n  scene.updateMatrixWorld(true);");
hook("&& !RIVERS.clear(o.x, o.z)", "return !(q && q.sd < 2.5 && terrainHeight(o.x, o.z) - 0.2 < q.y + 0.6); }));", "return !(q && q.sd < 2.5 && terrainHeight(o.x, o.z) - 0.2 < q.y + 0.6) && !RIVERS.clear(o.x, o.z); }));");
hook("RIVERS.wide(x, z) < 13.2", "  const bare = (x, z, h) => {\n", "  const bare = (x, z, h) => {\n    if (RIVERS.wide(x, z) < 13.2) return true;\n");
hook("\nWORLD.laterRoads();", "}\nawait bootStep(\"Shaping the land\", 0.1);", "}\nWORLD.laterRoads();      // (the rivers and the six-lane highway)\nawait bootStep(\"Shaping the land\", 0.1);");
hook("RIVERS, SPANS, WORLD, TROADS, ", "window.__game = { ", "window.__game = { RIVERS, SPANS, WORLD, TROADS, ");
hook("&& !isGone(o)", "&& !RIVERS.clear(o.x, o.z); }));   // (their trunks go too)", "&& !RIVERS.clear(o.x, o.z) && !isGone(o); }));   // (their trunks go too)");
block("RIVERS BUILD", rd("./build.js"), "/* SHIPS START --");
// the bridges (tools/desert): its two blocks
for (const [n, f] of [["LAYOUT", "layout"], ["BUILD", "build"]]) { const a = s.indexOf("\n", s.indexOf(`/* ==== SPANS ${n} START`)) + 1, b = s.indexOf(`/* ==== SPANS ${n} END`); if (a < 1 || b < 0) throw new Error("no SPANS " + n); s = s.slice(0, a) + rd(`../desert/spans-${f}.js`).replace("/*HIGHWAY*/[]", () => JSON.stringify(L.highway)).replace("/*RAMPS*/[]", () => JSON.stringify(L.ramps)).trimEnd() + "\n" + s.slice(b); }
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("rivers and highway installed into", out);
