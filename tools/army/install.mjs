// Five stars without the lag (hooks only):   node tools/army/install.mjs <in.html> <out.html>      (any time after police; before touch)
// What it does is measured by tools/guns/star5.mjs.
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n"); let s = raw.replace(/\r/g, "");
const hook = (done, a, b) => { if (s.includes(done)) return; const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 110)}`); s = s.replace(a, () => b); };
// 1. which walls are near: from a list per 40 m of land, looked up again twice a second, not from every building on the island
hook("function shellsRound(", "// exterior meshes of the buildings whose footprint overlaps the given rectangle\nfunction shellsNear(", `// the solid things round a place: a list per 40 m of land with 28 m to spare, made afresh every half second and whenever something is added or taken
// away (so a moving one, a lift or a ship, is never missed). A question wider than 40 m asks them all
const _sr = new Map(); let _srT = -1, _srN = -1, _srL = null;
function shellsRound(x0, z0, x1, z1) {
  if (!BOOT.ready || x1 - x0 > 40 || z1 - z0 > 40) return villageShells;
  const n = villageShells.length, now = clock.elapsedTime, last = villageShells[n - 1];
  if (n !== _srN || last !== _srL || now - _srT > 0.5 || now < _srT) { _sr.clear(); _srN = n; _srL = last; _srT = now; }
  const a = Math.floor((x0 + x1) / 80), b = Math.floor((z0 + z1) / 80), k = a * 10007 + b; let l = _sr.get(k);
  if (!l) { const X0 = a * 40 - 28, Z0 = b * 40 - 28, X1 = X0 + 96, Z1 = Z0 + 96; l = []; for (const v of villageShells) { const q = v.bbox; if (X1 >= q.min.x && X0 <= q.max.x && Z1 >= q.min.z && Z0 <= q.max.z) l.push(v); } _sr.set(k, l); }
  return l;
}
// exterior meshes of the buildings whose footprint overlaps the given rectangle
function shellsNear(`);
hook("of shellsRound(x0, z0, x1, z1)) {", "    if (b.interior?.visible) out.push(...b.interiorMeshes);\n  }\n  for (const v of villageShells) {", "    if (b.interior?.visible) out.push(...b.interiorMeshes);\n  }\n  for (const v of shellsRound(x0, z0, x1, z1)) {");
// 2. a pursuer whose way was clear a metre further than it needed doesn't test the same walls again until it has gone that metre or turned
hook("function wayStill(", "// nothing solid where the body would be after a step (a ray along the way it's moving)\n", `// (clear walls stay clear: ch.clr is where the walls were last tested, with 1.4 m to spare ahead; good for 0.9 m, a small turn and 0.3 s)
function wayStill(ch, x, z, yaw, sg) { const c = ch.clr; return !!c && c.sg === sg && clock.elapsedTime - c.t < 0.3 && clock.elapsedTime >= c.t && Math.abs(wrapA(yaw - c.yaw)) < 0.06 && Math.hypot(x - c.x, z - c.z) < 0.9; }
const wayWas = (ch, x, z, yaw, sg) => { ch.clr = { x, z, yaw, sg, t: clock.elapsedTime }; };
// nothing solid where the body would be after a step (a ray along the way it's moving)
`);
hook("bodyClear(x, y, z, yaw, len, sgn, ch = null)", "function bodyClear(x, y, z, yaw, len, sgn) {", "function bodyClear(x, y, z, yaw, len, sgn, ch = null) {");
hook("if (!ch || !wayStill(ch, x, z, yaw, sgn)) {", `  const m = shellsNear(x - L - 1, z - L - 1, x + L + 1, z + L + 1, _wsm);
  if (m.length && rayHit(x - dx * L * 0.5, y + 0.8, z - dz * L * 0.5, dx, 0, dz, L * 1.5, m)) return false;
`, `  if (!ch || !wayStill(ch, x, z, yaw, sgn)) {
    const m = shellsNear(x - L - 2.4, z - L - 2.4, x + L + 2.4, z + L + 2.4, _wsm), hit = m.length ? rayHit(x - dx * L * 0.5, y + 0.8, z - dz * L * 0.5, dx, 0, dz, L * 1.5 + 1.4, m) : null;
    if (hit && hit.distance <= L * 1.5) return false;
    if (ch && !hit) wayWas(ch, x, z, yaw, sgn);
  }
`);
hook("a.u.len ?? 6, sg, a.ch);", "return bodyClear(nx, p.y, nz, ny, a.u.len ?? 6, sg);", "return bodyClear(nx, p.y, nz, ny, a.u.len ?? 6, sg, a.ch);");
hook("high = false, ch = null) {", "function vehicleBlocked(v, nx, nz, nyaw, step, high = false) {", "function vehicleBlocked(v, nx, nz, nyaw, step, high = false, ch = null) {");
hook("ch && wayStill(ch, nx, nz, nyaw, dir) ? 0 :", `  const reach = v.len / 2 + 1;
  const m = shellsNear(Math.min(p.x, nx) - reach, Math.min(p.z, nz) - reach, Math.max(p.x, nx) + reach, Math.max(p.z, nz) + reach, _meshes);
  if (m.length) {`, `  const still = ch && wayStill(ch, nx, nz, nyaw, dir) ? 0 : 1, reach = v.len / 2 + (ch ? 2.8 : 1); let near = false;
  const m = still ? shellsNear(Math.min(p.x, nx) - reach, Math.min(p.z, nz) - reach, Math.max(p.x, nx) + reach, Math.max(p.z, nz) + reach, _meshes) : null;
  if (still && !m.length && ch) wayWas(ch, nx, nz, nyaw, dir);
  if (still && m.length) {`);
hook("(ch ? 1.4 : 0), m);", "      const rh = rayHit(ox, p.y + h, oz, fx, 0, fz, 1.2 + Math.abs(step), m);\n", "      const rh0 = rayHit(ox, p.y + h, oz, fx, 0, fz, 1.2 + Math.abs(step) + (ch ? 1.4 : 0), m); if (rh0) near = true; const rh = rh0 && rh0.distance <= 1.2 + Math.abs(step) ? rh0 : null;\n");
hook("if (ch && !near) wayWas(", "{ crash: 20 })) continue; return true; }\n    }\n  }\n", "{ crash: 20 })) continue; return true; }\n    }\n    if (ch && !near) wayWas(ch, nx, nz, nyaw, dir);\n  }\n");
hook("function carMover(car, ch = null) {", "function carMover(car) {", "function carMover(car, ch = null) {");
hook("Math.hypot(nx - p.x, nz - p.z)), false, ch),", "!vehicleBlocked(car, nx, nz, ny, sg * Math.max(0.02, Math.hypot(nx - p.x, nz - p.z))),", "!vehicleBlocked(car, nx, nz, ny, sg * Math.max(0.02, Math.hypot(nx - p.x, nz - p.z)), false, ch),");
hook("carMover(car, ch), diff", "const e = carMover(car), diff", "const e = carMover(car, ch), diff");
// 3. people and cars: how far first, then whether the car counts at all
hook("< v.len + pad && vehicleActive(v);", "const nearVehicle = (v, x, z, pad) => vehicleActive(v) && Math.abs(v.g.position.x - x) + Math.abs(v.g.position.z - z) < v.len + pad;", "const nearVehicle = (v, x, z, pad) => Math.abs(v.g.position.x - x) + Math.abs(v.g.position.z - z) < v.len + pad && vehicleActive(v);");
// 4. a blast breaks the glass round it as its wave gets there, three panes a frame at most (forty in one frame was a jolt)
hook("const paneLater = ", "// blasts break the glass round them\n", "const paneLater = (mesh, pn, dir, style, d) => { if (!pn.due) { pn.due = true; GLASS.pending.push({ mesh, pn, dir, style, t: d * 0.012 }); } };\n// blasts break the glass round them\n");
hook("paneLater(m, pn, away(c), \"shards\"", "if (c.distanceTo(at) < R) shatterPane(m, pn, away(c), \"shards\"); }", "const d = c.distanceTo(at); if (d < R) paneLater(m, pn, away(c), \"shards\", d); }");
hook("paneLater(m, pn, away(c), pn.type", "|| d < R * 0.7) shatterPane(m, pn, away(c), pn.type === \"tempered\" ? \"cubes\" : \"sheet\");", "|| d < R * 0.7) paneLater(m, pn, away(c), pn.type === \"tempered\" ? \"cubes\" : \"sheet\", d);");
hook("q.style ?? \"cubes\"", "  for (let i = GLASS.pending.length - 1; i >= 0; i--) { const q = GLASS.pending[i]; if ((q.t -= dt) <= 0) { GLASS.pending.splice(i, 1); shatterPane(q.mesh, q.pn, q.dir, \"cubes\"); } }", "  let panes = 3; for (let i = 0; i < GLASS.pending.length; i++) { const q = GLASS.pending[i]; if ((q.t -= dt) <= 0 && panes > 0) { panes--; GLASS.pending.splice(i--, 1); q.pn.due = false; shatterPane(q.mesh, q.pn, q.dir, q.style ?? \"cubes\"); } }");
hook("GLASS.pending.length > 6 ? 0.4 : 1", "const area = Math.min(6, pn.area / 2), d = dir ?? nW;", "const area = Math.min(6, pn.area / 2) * (GLASS.pending.length > 6 ? 0.4 : 1), d = dir ?? nW;");
hook("for (const q of GLASS.pending) q.pn.due = false;", "GLASS.broken.length = 0; GLASS.pending.length = 0;", "for (const q of GLASS.pending) q.pn.due = false; GLASS.broken.length = 0; GLASS.pending.length = 0;");
hook("q.pn.due = false, false));", "  GLASS.pending = GLASS.pending.filter(q => q.mesh.userData.vehicle !== v);", "  GLASS.pending = GLASS.pending.filter(q => q.mesh.userData.vehicle !== v || (q.pn.due = false, false));");
// 5. the bounds of a body with bones: from 160 of its points and a little to spare, not from all of them (60 to 90 ms in one frame when a crowd came into view)
hook("THREE.SkinnedMesh.prototype.computeBoundingSphere = ", "{\n  const O = THREE.Object3D.prototype;\n  O.updateMatrix = function () {", `{ const v = new THREE.Vector3(), b = new THREE.Box3();
  THREE.SkinnedMesh.prototype.computeBoundingSphere = function () {
    const n = this.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 160)); b.makeEmpty(); for (let i = 0; i < n; i += st) { this.getVertexPosition(i, v); b.expandByPoint(v); }
    b.getBoundingSphere(this.boundingSphere ??= new THREE.Sphere()); this.boundingSphere.radius *= 1.2;
  }; }
{
  const O = THREE.Object3D.prototype;
  O.updateMatrix = function () {`);
// 6. nothing on the screen blurs the moving picture behind it while you play (every message did, on every frame)
hook("#playUI *, #feed *, #hudDock *", "<style id=\"skin\">", "<style>#playUI, #playUI *, #feed *, #hudDock *, #playTop *, #baseWarn, #phoneEl { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }</style>\n<style id=\"skin\">");
// 7. the army and its missiles are in the warm-up frame behind the loading screen, so nothing of theirs is built or sent to the graphics chip in the middle of a fight
hook("STAR_MATS, CRAZE_MAT].forEach", "  CINE.light(); CINE.render();\n  renderer.getContext?.()?.finish?.();\n", `  const warRow = [];
  try {
    for (const [i, a] of ARMY.entries()) { const g = a.u.g, f = a.u.fine; warRow.push([g, g.visible, g.position.clone(), f, f?.visible]); g.visible = true; if (f && "visible" in f) f.visible = true; const d = 14 + i * 3, w = (i % 3 - 1) * 10; g.position.set(SPAWN.x + fx * d + fz * w, gy + (a.kind === "heli" || a.kind === "jet" ? 6 : 0), SPAWN.z + fz * d - fx * w); }
    for (const k of [0.8, 1, 1.2, 1.4, 1.8, 2]) { const m = (MISSILES[k] ??= (() => { const g = new THREE.Group(); missileModel(g, k, k * 0.07); return g; })()).clone(); m.position.set(SPAWN.x + fx * 7 + fz * (k * 3 - 4), gy + 2, SPAWN.z + fz * 7 - fx * (k * 3 - 4)); scene.add(m); warRow.push([m]); }
    [...STAR_MATS, CRAZE_MAT].forEach((c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), c); m.position.set(SPAWN.x + fx * 4 + fz * (i - 1.5), gy + 2.4, SPAWN.z + fz * 4 - fx * (i - 1.5)); scene.add(m); warRow.push([m]); });      // (the cracks in a window)
  } catch (err) { console.warn("Army warm-up:", err); }
  CINE.light(); CINE.render();
  renderer.getContext?.()?.finish?.();
  for (const [g, v, p, f, fv] of warRow) { if (!p) { scene.remove(g); continue; } g.visible = v; g.position.copy(p); if (f && "visible" in f) f.visible = fv; }
`);
// 8. a big fight: the ten nearest people are full bodies, whoever is behind them is a light one (the bases send up to 80 soldiers)
hook("WANT.level >= 4 ? Math.min(10, HUMANS.max)", ".slice(0, HUMANS.max), want = new Set(best);", ".slice(0, WANT.level >= 4 ? Math.min(10, HUMANS.max) : HUMANS.max), want = new Set(best);");
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("the army's lag fixes installed into " + out);
