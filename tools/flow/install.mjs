// The rivers' banks, current and water:   node tools/flow/install.mjs <in.html> <out.html>   (after rivers and cine; before boot and touch)
// Block FLOW; also puts in tools/cine/water.js (AQUA) and tools/rivers/build.js as they are now. After it: tools/boot/make-land.mjs and tools/gfx/make-map.mjs
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n"); let s = raw.replace(/\r/g, "");
const rd = p => readFileSync(new URL(p, import.meta.url), "utf8").replace(/\r/g, "").trimEnd() + "\n";
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 110)}`); s = s.replace(a, () => b); }, hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const block = (name, code, before) => { const A = `/* ==== ${name} START ====`, Z = `/* ==== ${name} END ==== */\n`, i = s.indexOf(A); if (i >= 0) s = s.slice(0, i) + code + s.slice(s.indexOf(Z, i) + Z.length); else once(before, code + before); };
block("FLOW", rd("./flow.js"), "/* ==== AQUA START ===="); block("AQUA", rd("../cine/water.js")); block("RIVERS BUILD", rd("../rivers/build.js"));
// ---- the banks: the bed is filled where the land is lower, and the land beside it comes up over the water ----
hook("return q.re ? bed :", "  if (q.sd < 0) return Math.min(h, q.y - 0.5 - (dp - 0.5) * rvS(0, 16, -q.sd));\n", "  if (q.sd < 0) { const bed = q.y - 0.5 - (dp - 0.5) * rvS(0, 16, -q.sd); return q.re ? bed : Math.min(h, bed); }\n");
hook("hold = q.y - 0.5", "h + Math.max(0, 2.5 - q.sd * 0.2)); return q.re && rdW", "h + Math.max(0, 2.5 - q.sd * 0.2)), hold = q.y - 0.5 + Math.min(1.5, q.sd * 0.28); if (q.re && h < hold) return Math.max(cv, h + (hold - h) * (1 - rvS(8, re, q.sd))); return q.re && rdW");
// ---- the Silver River, its lake and its pond ----
hook("FLOW.ribbon(RIVER.S", "  const ribbon = new THREE.Mesh(rg, mat); ribbon.receiveShadow = true; scene.add(ribbon);\n", "  const inIt = s => [RIVER.lake, RIVER.pond].some(W => Math.hypot(s.x - W.x, s.z - W.z) < W.r - s.w - 2);\n  for (const g of FLOW.ribbon(RIVER.S, RIVER.depth, { skip: inIt, lift: 0.03, cap: false })) { const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = \"river\"; scene.add(m); }\n");
hook("cg = FLOW.disc(W.r)", "    const cg = new THREE.CircleGeometry(W.r + 6, 72).rotateX(-Math.PI / 2), cp = cg.attributes.position, cu = cg.attributes.uv;\n    for (let k = 0; k < cp.count; k++) cu.setXY(k, (cp.getX(k) + W.x) / 14, (cp.getZ(k) + W.z) / 14);\n", "    const cg = FLOW.disc(W.r);\n");
// ---- you ----
hook("FLOW.push(dt);", "  moveCharacter(P.vel.x * dt, P.vel.z * dt);\n  pushPlayerOutOfVehicles();", "  FLOW.push(dt);\n  moveCharacter(P.vel.x * dt, P.vel.z * dt);\n  pushPlayerOutOfVehicles();");
hook("FLOW.float(p, wy, dt)", "    if (p.y < wy) { p.y = wy; P.vy = 0; P.grounded = true; }\n  }\n", "    FLOW.float(p, wy, dt);\n  } else FLOW.land();\n");
// ---- boats: carried along while you're in one, and once you have let it go ----
hook("b.loose = true", "  if (b.ship) b.taken = true; else if (b.river) stealBoat(b);\n", "  if (b.ship) b.taken = true; else if (b.river) { stealBoat(b); b.loose = true; }\n");
hook("b.loose = false", "    for (const b of RIVER_BOATS) { b.ai = !!b.ai0;", "    for (const b of RIVER_BOATS) { b.loose = false; b.ai = !!b.ai0;");
hook("const cur = b.river", "  const nx = p.x + fx * b.speed * dt, nz = p.z + fz * b.speed * dt, ahead = Math.sign(b.speed || 1) * (b.ahead ?? 3.4);\n", "  const cur = b.river && !b.ai && (driven || b.loose) ? FLOW.at(p.x, p.z) : null, cx = cur ? cur.vx * dt : 0, cz = cur ? cur.vz * dt : 0; if (cur && !driven) b.yaw += Math.sin(Math.atan2(cur.vx, cur.vz) - b.yaw) * Math.min(0.5, cur.v * 0.12) * dt;      // (the current: tools/flow)\n  let nx = p.x + fx * b.speed * dt + cx, nz = p.z + fz * b.speed * dt + cz; const ahead = Math.sign(b.speed || 1) * (b.ahead ?? 3.4); if (cur && !boatWater(nx, nz, b)) { nx -= cx; nz -= cz; }\n");
// ---- cars: yours goes into a river, floats, fills and sinks (everybody else keeps out of it) ----
hook("FLOW.open(c.x, c.z)", "    if (deepWaterAt(c.x, c.z, v.g.position.y)) pen += 0.6; ", "    if (deepWaterAt(c.x, c.z, v.g.position.y) && !(v === P.vehicle && FLOW.open(c.x, c.z))) pen += 0.6; ");
hook("FLOW.ride(v, groundPose", "\n  const gp = groundPose(v, p.x, p.z, d.yaw);\n", "\n  const gp = FLOW.ride(v, groundPose(v, p.x, p.z, d.yaw), dt);\n");
hook("FLOW.update(dt);", "  updateRiver(dt, time);", "  updateRiver(dt, time); FLOW.update(dt);");
hook("window.__game = { FLOW,", "window.__game = { ", "window.__game = { FLOW, ");
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("the rivers' water installed into", out);
