// The Maplewood Bus Stand: its six buses and their lines over the whole map:   node tools/buses/install.mjs <in.html> <out.html>   (after life and trucks, before touch; the stand's ground and roof are in tools/world/cities.js)
import { readFileSync, writeFileSync } from "node:fs"; import { busCode } from "./code.mjs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n"); let s = raw.replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 110)}`); s = s.replace(a, () => b); }, hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const block = (name, f, at) => { const A = `/* ==== ${name} START ====`, Z = `/* ==== ${name} END ==== */\n`, code = busCode(f), i = s.indexOf(A); if (i >= 0) s = s.slice(0, i) + code + s.slice(s.indexOf(Z, i) + Z.length); else once(at, at + code); };
hook("txt, env, paintMat, wheelAt, cv, ctex };", "const API = { make, dress, X, LIT, Kit, PROTO, DESIGNS, txt };", "const API = { make, dress, X, LIT, Kit, PROTO, DESIGNS, txt, env, paintMat, wheelAt, cv, ctex };");
hook("paved, G, at, RING, FRONT };", "tour, path, nearest, paved, G };", "tour, path, nearest, paved, G, at, RING, FRONT };");
block("COACHES", "coaches.js", "/* ==== BUSES END ==== */\n"); block("BUSSTAND", "stand.js", "/* ==== COACHES END ==== */\n"); block("BUSJOB", "job.js", "/* ==== BUSSTAND END ==== */\n");
hook("if (v.doorsAt && i) {", "\nfunction seatSpot(v, i) {", "\nfunction seatSpot(v, i) { if (v.doorsAt && i) { const p = v.g.position, f = v.fwd, z = v.doorsAt[i % v.doorsAt.length]; return { x: p.x - f.z * 2.2 + f.x * z, z: p.z + f.x * 2.2 + f.z * z }; }      // (a bus of the stand: at one of its doors)\n ");
hook("BUSSTAND.update(dt)", " FREIGHT.update(dt);", " FREIGHT.update(dt); BUSSTAND.update(dt);");
hook("  BUSSTAND.reset();\n", "\nfunction resetWorld() {\n", "\nfunction resetWorld() {\n  BUSSTAND.reset();\n");
hook("of BUSSTAND.buses) out.push", "  for (const u of policeUnits) {\n    const c = u.car, p = c.g.position;\n    if (c !== P.vehicle && c !== P.ride && c.g.visible && !corner(p)", "  for (const b of BUSSTAND.buses) out.push({ x: b.g.position.x, z: b.g.position.z, kind: \"dot\", r: 3.6, col: b.col });      // (the bus stand's buses)\n  for (const u of policeUnits) {\n    const c = u.car, p = c.g.position;\n    if (c !== P.vehicle && c !== P.ride && c.g.visible && !corner(p)");
hook('cab("busstand")', "() => cab(o.key)]),      // (cab(\"meridian\") and the rest)\n", "() => cab(o.key)]),      // (cab(\"meridian\") and the rest)\n    [\"Take me to the bus stand ($40)\", () => cab(\"busstand\")],\n");
hook("window.__game = { BUSSTAND,", "window.__game = { ", "window.__game = { BUSSTAND, COACH, ");
hook("(A.big && i === 3 ? 15 : 0)", "i * (A.big ? 20 : 15) + 2.5,", "i * (A.big ? 20 : 15) + 2.5 + (A.big && i === 3 ? 15 : 0),");      // (this one stood in the car park's entrance, where line 17 comes in)
// the buses' mirrors show what is behind them (B.wing and B.rear in coaches.js and inside.js: x, y, z, width, height)
hook("for (const [x, y, z, w, h] of v.glasses", "  if (v.mirrors || !v.eye || !MIRROR_SIZE[v.kind]) return;\n", "  if (v.mirrors || !v.eye || !MIRROR_SIZE[v.kind]) return;\n  if (v.glasses) { v.mirrors = []; for (const [x, y, z, w, h] of v.glasses) v.mirrors.push(makeMirror(v.g, V(x, y, z), v.eye, V(x > 1 ? 0.06 : 0, -0.05, -1), w, h)); return; }\n");
// (looking further back than this from a driver's seat shows your own shoulders without the head)
hook("lookMax", "      P.lookYaw = Math.max(-2.4, Math.min(2.4, P.lookYaw + (e.clientX - lookFrom[0]) * 0.005));\n", "      const lookMax = P.vehicle ? 1.85 : 2.4; P.lookYaw = Math.max(-lookMax, Math.min(lookMax, P.lookYaw + (e.clientX - lookFrom[0]) * 0.005));\n");
// (a bus leaves itself room to swing out round a parked car)
hook("this.bus && RUDE.left(hit.o)", "      room = Math.max(0, hit.d - gap); target = Math.min(target, room * 1.1);\n", "      room = Math.max(0, hit.d - (this.bus && RUDE.left(hit.o) && this.laneTarget === 0 && !this.laneOff ? 7.5 : gap)); target = Math.min(target, room * 1.1);\n");
hook("P.vehicle ? 1.85 : 2.4, P.lookYaw - e.movementX", "P.lookYaw = Math.max(-2.4, Math.min(2.4, P.lookYaw - e.movementX", "P.lookYaw = Math.max(P.vehicle ? -1.85 : -2.4, Math.min(P.vehicle ? 1.85 : 2.4, P.lookYaw - e.movementX");
// ---- driving a line (job.js): its hooks, and nothing that isn't a number may stay in the game ----
hook("BUSJOB.update(dt)", "BUSSTAND.update(dt);", "BUSSTAND.update(dt); BUSJOB.update(dt);");
hook("...BUSSTAND.relief(),", "\nconst parked = [\n", "\nconst parked = [\n  ...BUSSTAND.relief(),\n");
hook("  BUSJOB.line(ctx, w);", "\nfunction strokeRoute(ctx, w) {\n", "\nfunction strokeRoute(ctx, w) {\n  BUSJOB.line(ctx, w);\n");
hook("BUSJOB.names(ctx, toS, s);", "  mapNames(ctx, toS, S, s, toS(pp.x, pp.z)); MATES.taken.length = 0;\n", "  mapNames(ctx, toS, S, s, toS(pp.x, pp.z)); MATES.taken.length = 0; BUSJOB.names(ctx, toS, s);\n");
hook("if (BUSJOB.seatView()) return;", "\nfunction toggleCockpit(on = !P.cockpit) {\n", "\nfunction toggleCockpit(on = !P.cockpit) {\n  if (BUSJOB.seatView()) return;\n");
hook("if (BUSJOB.cam()) return;", "  camera.up.set(0, 1, 0);\n  if (armedView())", "  if (BUSJOB.cam()) return;\n  camera.up.set(0, 1, 0);\n  if (armedView())");
hook("window.__game = { RUDE, VOICE,", "window.__game = { ", "window.__game = { RUDE, VOICE, ");
hook("window.__game = { BUSJOB,", "window.__game = { ", "window.__game = { BUSJOB, ");
hook("(anything a model leaves out)", "  v.spec = specOf(v);\n", "  v.spec = specOf(v); { const S = SPECS[v.kind] ?? SPECS.car; for (const k in S) v.spec[k] ??= S[k]; }      // (anything a model leaves out)\n");
hook("saneDrive(P.vehicle)", "\nfunction updateDriving(dt) {\n", `
// A speed or place that isn't a number spreads into the camera, the light and the weather and leaves one flat colour on the screen: so
// what you drive goes back to its last good spot at once, and whatever eases towards a value (saneWorld) starts afresh
const _sane = { v: null, x: 0, y: 0, z: 0, yaw: 0 };
function saneDrive(v) {
  const d = v.drive, p = v.g.position; if (Number.isFinite(p.x + p.y + p.z + d.yaw + d.speed + d.lat + d.y + d.vy + d.yawRate + d.pitch + d.roll + d.sy + d.syV + d.steer + d.dive + d.lean) && Math.abs(d.vy) < 400 && Math.abs(d.speed) < 400) { Object.assign(_sane, { v, x: p.x, y: p.y, z: p.z, yaw: d.yaw }); return; }
  const s = _sane.v === v ? _sane : { x: _safeAt.x, y: _safeAt.y, z: _safeAt.z, yaw: 0 }; for (const k in d) if (typeof d[k] === "number") d[k] = 0; p.set(s.x, s.y, s.z); d.yaw = s.yaw; d.y = d.gy = s.y; d.air = false; v.fwd.set(Math.sin(s.yaw), 0, Math.cos(s.yaw)); if (!Number.isFinite(v.odoM)) v.odoM = 0; if (!Number.isFinite(P.trip)) P.trip = 0; if (!Number.isFinite(v.damage)) v.damage = 0; for (const w of v.wheels) if (!Number.isFinite(w.rotation.x)) w.rotation.x = 0; for (const w of v.steer ?? []) if (!Number.isFinite(w.rotation.y)) w.rotation.y = 0; v.gb = null; fitToGround(v);
}
function saneWorld() {
  const c = camera.position; if (!Number.isFinite(c.x + c.y + c.z + camera.quaternion.x + camera.quaternion.w)) { const p = playerPos(), q = Number.isFinite(p.x + p.y + p.z) ? p : _safeAt; camera.quaternion.set(0, 0, 0, 1); c.set(q.x, q.y + 4, q.z + 8); camera.up.set(0, 1, 0); }
  for (const k of ["camYaw", "camPitch", "lookYaw", "lookPitch", "yaw", "trip"]) if (Number.isNaN(P[k])) P[k] = 0; if (!Number.isFinite(WX.k)) { WX.k = 0; WX.wetSet = null; } if (!Number.isFinite(ugK)) ugK = 0; if (!Number.isFinite(sun.position.x + sun.target.position.x)) { sun.target.position.set(0, 0, 0); sun.position.set(60, 90, 40); } if (!Number.isFinite(PL.hp)) PL.hp = PL.max;
}
function updateDriving(dt) { driveStep(dt); if (P.vehicle) saneDrive(P.vehicle); }
function driveStep(dt) {
`);
hook("max: 24, rev: 4, brake: 9,", "accel: 3.2, max: 24, brake: 9,", "accel: 3.2, max: 24, rev: 4, brake: 9,");      // (the city buses: tools/life/bus.js has it too)
hook("any( isnan( c ) ) || any( isinf( c ) )", "vec4 c = textureLod( tC, u, 0.0 ); float m = 1.0 - c.a, l =", "vec4 c = textureLod( tC, u, 0.0 ); if ( any( isnan( c ) ) || any( isinf( c ) ) ) return vec3( 0.0 ); float m = 1.0 - c.a, l =");      // (one broken pixel would spread over the whole picture: tools/cine/cine.js has it too)
hook("  saneWorld();", "\nfunction updatePlay(dt) {\n", "\nfunction updatePlay(dt) {\n  saneWorld();\n");
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("the bus stand installed into", out);
