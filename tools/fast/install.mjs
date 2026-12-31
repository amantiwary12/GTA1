// The same world for less work at the start:   node tools/fast/install.mjs <in.html> <out.html>      (safe to repeat; after rivers, flow and boot, before touch)
import { readFileSync, writeFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
const [, , inn, out] = process.argv; let s = readFileSync(inn, "utf8").replace(/\r/g, "");
const one = a => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); };
const hook = (done, a, b) => { if (s.includes(done)) return; one(a); s = s.replace(a, () => b); };
const block = readFileSync(fileURLToPath(new URL("./fast.js", import.meta.url)), "utf8").replace(/\r/g, "").trimEnd();
if (s.includes("/* ==== FAST START ====")) { const i = s.indexOf("/* ==== FAST START ===="), e = "/* ==== FAST END ==== */"; s = s.slice(0, i) + block + s.slice(s.indexOf(e, i) + e.length); }
else { const a = 'if (globalThis.__leaving) await new Promise(() => {});'; one(a); s = s.replace(a, () => block + "\n" + a); }
hook("(rounded boxes: FAST)", 'import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";', "// (rounded boxes: FAST)");
// which roads run near a spot: most have nothing to say about it
hook("function roadsAt(", "const townRoadD = (x, z) => { let d = Infinity; for (const R of TROADS) d = Math.min(d, R.at(x, z).d); return d; };",
`const ROADS_AT = { n: -1, a: null, b: null, m: new Map(), rest: [] };
function roadsAt(x, z) {                                    // (in the order of TROADS; made again whenever a road was added)
  const I = ROADS_AT, n = TROADS.length; if (I.n !== n || I.a !== TROADS[0] || I.b !== TROADS[n - 1]) { I.n = n; I.a = TROADS[0]; I.b = TROADS[n - 1]; I.m.clear(); I.rest = TROADS.filter(R => !R.cells); const all = new Set(); for (const R of TROADS) if (R.cells) for (const k of R.cells.keys()) all.add(k); if (I.rest.length) for (const k of all) I.m.set(k, TROADS.filter(R => !R.cells || R.cells.has(k))); else for (const R of TROADS) for (const k of R.cells.keys()) { const l = I.m.get(k); if (l) l.push(R); else I.m.set(k, [R]); } }
  return I.m.get(Math.floor(x / 40) * 10007 + Math.floor(z / 40)) ?? I.rest;
}
const townRoadD = (x, z) => { let d = Infinity; for (const R of roadsAt(x, z)) d = Math.min(d, R.at(x, z).d); return d; };`);
hook("cells: CELL === 40 ? grid : null", "    q.d = Math.sqrt(D2);\n    return q;\n  }\n  return { pts, box, at };", "    q.d = Math.sqrt(D2);\n    return q;\n  }\n  return { pts, box, at, cells: CELL === 40 ? grid : null };");
hook("    for (const R of roadsAt(x, z)) {\n      const q = R.at(x, z);\n      if (q.d < (R.reach ?? 115))", "    for (const R of TROADS) {\n      const q = R.at(x, z);\n      if (q.d < (R.reach ?? 115))", "    for (const R of roadsAt(x, z)) {\n      const q = R.at(x, z);\n      if (q.d < (R.reach ?? 115))");
// equal corners: the position is compared first
hook("P0 = L[0].a, KL", "n = L[0].g.length / L[0].S, idx = new Uint32Array(n); let m = 0;\n  for (let i = 0; i < n; i++) { let hit = -1;\n    for (let j = m - 1; j >= 0 && j > m - 8 && hit < 0; j--) { let same = true; for (const l of L) { const a",
"n = L[0].g.length / L[0].S, idx = new Uint32Array(n), P0 = L[0].a, KL = L[0].S === 3; let m = 0;\n  for (let i = 0; i < n; i++) { let hit = -1; const p0 = P0[i * 3], p1 = P0[i * 3 + 1], p2 = P0[i * 3 + 2];\n    for (let j = m - 1; j >= 0 && j > m - 8 && hit < 0; j--) { if (KL && (P0[j * 3] !== p0 || P0[j * 3 + 1] !== p1 || P0[j * 3 + 2] !== p2)) continue; let same = true; for (const l of L) { const a");
// normals in bytes
hook("const v = n0[i] * 127", "const b = new Int8Array(a.array.length); for (let i = 0; i < b.length; i++) b[i] = Math.round(Math.max(-1, Math.min(1, a.array[i])) * 127);", "const n0 = a.array, b = new Int8Array(n0.length); for (let i = 0; i < b.length; i++) { const v = n0[i] * 127; b[i] = v < 0 ? v - 0.5 : v + 0.5; }");
// the airports' patrol cars are all alike: one is measured
hook("HITS.get(key)", "const hit = (o, d) => { const O = new THREE.Vector3(...o)", "const hit = (o, d) => { const key = o.concat(d).join(); if (HITS.has(key)) return HITS.get(key)?.clone() ?? null; const r = hit0(o, d); HITS.set(key, r); return r?.clone() ?? null; }, hit0 = (o, d) => { const O = new THREE.Vector3(...o)");
hook("const HITS = new Map();", "function airPatrols() {\n", "function airPatrols() {\n  const HITS = new Map();\n");
// joined parts: worked out without going through objects
hook("const E = M.elements, pg", "    for (let i = 0; i < p.count; i++) { const k = a + i; v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, k * 3); if (!full) continue;",
"    const E = M.elements, pg = p.array && !p.isInterleavedBufferAttribute && !p.normalized ? p.array : null;\n    for (let i = 0; i < p.count; i++) { const k = a + i; if (pg) { const x = pg[i * 3], y = pg[i * 3 + 1], z = pg[i * 3 + 2]; P[k * 3] = E[0] * x + E[4] * y + E[8] * z + E[12]; P[k * 3 + 1] = E[1] * x + E[5] * y + E[9] * z + E[13]; P[k * 3 + 2] = E[2] * x + E[6] * y + E[10] * z + E[14]; } else v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, k * 3); if (!full) continue;");
// the gun depots' places come with the land's file (tools/boot/make-land.mjs)
hook("LANDH.depots?.length", '  put(26, 78, "Hilltop Depot", 0);', '  if (LAND_OK && LANDH.depots?.length) for (const [x, z, y, yaw, name] of LANDH.depots) build({ x, z, y, yaw, name }); else {\n  put(26, 78, "Hilltop Depot", 0);');
hook("{ s = 0; n++; } } }\n  }\n", '620)) { s = 0; n++; } } }\n', '620)) { s = 0; n++; } } }\n  }\n');
hook("window.__landOut.depots =", "// every place that sells guns: the depots and the towns' own gun shops\n", "if (LANDH.rec && window.__landOut) window.__landOut.depots = GUNSTORES.list.map(d => [d.x, d.z, d.y, d.yaw, d.name]), console.log('DEPOTS READY');\n// every place that sells guns: the depots and the towns' own gun shops\n");
hook("LANDH.depots = F.depots", "F.data = null; done(F);", "F.data = null; LANDH.depots = F.depots; done(F);");
// the menu comes up as soon as the world stands; the shaders and pictures are made ready behind it, a little at a time (WARM). Start pressed early: the game begins when they are there
hook("WARM.on ? 1150 : GFX.c.fog", "WORLD.landNear(SPAWN.x, SPAWN.z, GFX.c.fog + 350, 1e5);", "WORLD.landNear(SPAWN.x, SPAWN.z, WARM.on ? 1150 : GFX.c.fog + 350, 1e5);");
hook("if (WARM.on) WARM.war();", "  try {\n    for (const [i, a] of ARMY.entries()) {", "  if (WARM.on) WARM.war(); else try {\n    for (const [i, a] of ARMY.entries()) {");
hook("if (!WARM.on) peopleRow =", "try { warmPeople(); peopleRow =", "try { warmPeople(); if (!WARM.on) peopleRow =");
hook("const WARM = {", "// the world is built: compile every shader before the first frame", `const WARM = { on: !globalThis.process?.versions?.node, job: null, L: [],
  // the army, its missiles and the cracks in glass: whatever first shows up in the middle of a fight must have its shaders and pictures by then
  war() {
    const seen = new Set(), pics = o => o.traverse(m => { for (const t of [m.material].flat()) if (t) for (const v of Object.values(t)) if (v?.isTexture && !v.isRenderTargetTexture && !seen.has(v)) { seen.add(v); this.L.push(() => renderer.initTexture(v)); } }), shade = o => this.L.push(() => renderer.compile(o, camera, scene));
    for (const k of [0.8, 1, 1.2, 1.4, 1.8, 2]) MISSILES[k] ??= (() => { const g = new THREE.Group(); missileModel(g, k, k * 0.07); return g; })();
    const cracks = new THREE.Group(); for (const c of [...STAR_MATS, CRAZE_MAT]) cracks.add(new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), c));
    for (const o of [P.root, ...Object.values(WPN.meshes), cracks, MISSILES[1], ...ARMY.map(a => a.u.g)]) if (o) { shade(o); pics(o); }
    for (const l of Object.values(HUMANS.pools ?? {})) if (l[0]?.root) { shade(l[0].root); pics(l[0].root); }
  },
  // every program's list of settings and every picture near the start, in slices of 25 ms: read or sent only when first drawn, they would stop the page for seconds
  async all() { if (!this.on) return; for (const p of renderer.info.programs) this.L.push(() => { if (p.program) { p.getUniforms(); p.getAttributes(); } });
    while (this.L.length) { const t0 = performance.now(); while (this.L.length && performance.now() - t0 < 25) try { this.L.shift()(); } catch (e) { console.warn("warm-up:", e); } await new Promise(r => setTimeout(r, 0)); } try { this.look?.(); } catch (e) { console.warn("warm-up:", e); } await new Promise(r => setTimeout(r, 0)); },
  // the start button while the last things are made ready
  wait() { if (!this.on) return; BOOT.hold = true; BOOT.el?.classList?.add("done"); },
  go() { BOOT.hold = false; const b = document.getElementById("mStart"); if (BOOT.want) { b.textContent = this.was; startGame(); } },
  want() { const b = document.getElementById("mStart"); if (!BOOT.want) { this.was = b.textContent; BOOT.want = true; b.textContent = "Getting ready…"; } }
};
// the world is built: compile every shader before the first frame`);
hook("await WARM.all();", "BOOT.ready = true;\n", "await WARM.all();\nBOOT.ready = true;\n");
hook("WARM.wait();", "BOOT.built = performance.now();\n", "BOOT.built = performance.now(); WARM.wait();\n");
hook("if (BOOT.hold) return WARM.want();", "function startGame() {\n", "function startGame() {\n  if (BOOT.hold) return WARM.want();\n");
hook("if (WARM.on) WARM.go();", "    _bootLogged = true; BOOT.el?.classList?.add(\"done\");\n", "    _bootLogged = true; BOOT.el?.classList?.add(\"done\"); if (WARM.on) WARM.go();\n");
// the start spot's own picture: also behind the menu, once its pictures are on the graphics chip
hook("WARM.look = () => {", "  CINE.light(); CINE.render();\n  renderer.getContext?.()?.finish?.();\n", `  if (!WARM.on) { CINE.light(); CINE.render(); renderer.getContext?.()?.finish?.(); }
  else { const p = camera.position.clone(), q = camera.quaternion.clone(), sp = P.root.position.clone(), ry = P.root.rotation.y;
    const seen = new Set(); scene.traverseVisible(o => { if (!o.isMesh || !o.geometry.attributes.position) return; const e = o.matrixWorld.elements, r = o.geometry.boundingSphere; if (Math.hypot(e[12] + (r?.center.x ?? 0) - p.x, e[14] + (r?.center.z ?? 0) - p.z) > 160 + (r?.radius ?? 0)) return; for (const m of [o.material].flat()) if (m) for (const v of Object.values(m)) if (v?.isTexture && v.image && !v.isRenderTargetTexture && !seen.has(v)) { seen.add(v); WARM.L.push(() => renderer.initTexture(v)); } });
    WARM.look = () => { const a = [camera.position.clone(), camera.quaternion.clone(), camera.fov, P.root.position.clone(), P.root.rotation.y, P.root.visible]; camera.position.copy(p); camera.quaternion.copy(q); camera.fov = 60; camera.updateProjectionMatrix(); P.root.position.copy(sp); P.root.rotation.y = ry; P.root.visible = true; CINE.render();
      camera.position.copy(a[0]); camera.quaternion.copy(a[1]); camera.fov = a[2]; camera.updateProjectionMatrix(); P.root.position.copy(a[3]); P.root.rotation.y = a[4]; P.root.visible = a[5]; }; CINE.light(); }
`);
writeFileSync(out, s); console.log("fast installed");
