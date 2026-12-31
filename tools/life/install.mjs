// People driving in the cities, the city people's day, and the business offices you can rob:   node tools/life/install.mjs <in.html> <out.html>   (after world, before ground and touch)
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n"); let s = raw.replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 110)}`); s = s.replace(a, () => b); }, hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const block = (name, f, at, before) => { const A = `/* ==== ${name} START ====`, Z = `/* ==== ${name} END ==== */\n`, code = readFileSync(new URL("./" + f, import.meta.url), "utf8").replace(/\r/g, ""), i = s.indexOf(A); if (i >= 0) s = s.slice(0, i) + code + s.slice(s.indexOf(Z, i) + Z.length); else once(at, before ? code + at : at + code); };
block("TRAFFIC", "traffic.js", "const parked = [\n", true);      // (once SPECS is there, before drivables)
block("CITYLIFE", "life.js", "/* ==== GUNREAL END ==== */\n");
hook("!LIFE.inside(f)", "    g.visible = near && !strollHome(f);\n", "    g.visible = near && (f.life ? true : !strollHome(f)) && !LIFE.inside(f);\n");
hook("LIFE.step(f, dt, onFoot)", "    if (DAILY.step(f, dt, onFoot)) continue;", "    if (LIFE.step(f, dt, onFoot)) continue;            // (the cities' people: tools/life)\n    if (DAILY.step(f, dt, onFoot)) continue;");
hook("LIFE.interaction(p)", "  const loot = lootInteraction(p); if (loot) return loot;\n", "  const loot = lootInteraction(p); if (loot) return loot;\n  const office = LIFE.interaction(p); if (office) return office;\n");
hook("LIFE.update(dt)", "  updateWeapons(dt, time);\n", "  updateWeapons(dt, time); LIFE.update(dt);\n");
hook("  LIFE.reset();\n", "\nfunction resetWorld() {\n", "\nfunction resetWorld() {\n  LIFE.reset();\n");
hook("LIFE, TRAFFIC, CITIES, WANT, PL, WPN, ", "window.__game = { ", "window.__game = { LIFE, TRAFFIC, CITIES, WANT, PL, WPN, ");
// ---- the buses ----
block("BUSES", "bus.js", "const parked = [\n", true);
hook("if (v.seatAt) return v.seatAt[i]", "\nfunction seatOffset(v, i) {", "\nfunction seatOffset(v, i) { if (v.seatAt) return v.seatAt[i] ?? v.seatAt[1];\n ");
hook("if (v.bus && i) {", "\nfunction seatSpot(v, i) {", "\nfunction seatSpot(v, i) { if (v.bus && i) { const p = v.g.position, f = v.fwd; return { x: p.x - f.z * 2.2, z: p.z + f.x * 2.2 }; }      // (by the bus's middle door)\n ");
hook("if (v.bus) {", "  if (v) enterRide(v, rideSeat);\n", "  if (v) { enterRide(v, rideSeat); if (v.bus) { addCash(-Math.min(2, PL.cash), \"for the bus\"); feed(`🚌 Line ${v.line}. Sit back; G gets you off.`); } }\n");
hook("hardHat: !police && !v.city", "const p = makePerson(holder, { shirt, hardHat: !police });", "const p = makePerson(holder, { shirt, hardHat: !police && !v.city });");
// somebody asleep lies straight (no standing pose turned on its back)
hook("!f.knees && !f.asleep", "if (!f.knees && _nD.angleTo(down) < 0.9) continue;", "if (!f.knees && !f.asleep && _nD.angleTo(down) < 0.9) continue;");
hook("!f.reach && !f.asleep", "if (!f.reach && _nD.angleTo(down) < 1.0) continue;", "if (!f.reach && !f.asleep && _nD.angleTo(down) < 1.0) continue;");
// the cars that are really there, once a frame (a city car out of range is parked off the map: nobody needs to look out for it)
hook("const live = drivables.filter", "  const traffic = P.active && !P.vehicle && !P.ride && !P.heli && !P.boat && !P.mil ? [...drivables, playerObs] : drivables;\n", "  const live = drivables.filter(v => !v.away); crowdTraffic = live;\n  const traffic = P.active && !P.vehicle && !P.ride && !P.heli && !P.boat && !P.mil ? [...live, playerObs] : live.slice();\n");
// ---- voices ----
block("VOICES", "voice.js", "/* ==== GUNREAL END ==== */\n");
hook("VOICE.update(dt)", " LIFE.update(dt);\n", " LIFE.update(dt); VOICE.update(dt);\n");
hook("VOICE.say(\"carjack\"", "\nfunction ejectDriver(v) {\n", "\nfunction ejectDriver(v) {\n  VOICE.say(\"carjack\", v.g.position, v.g.id, 2);\n");
hook("VOICE.chase(e, dt)", "\nfunction chaseThief(e, dt, t) {\n", "\nfunction chaseThief(e, dt, t) {\n  VOICE.chase(e, dt);\n");
hook("VOICE.say(\"robbed\"", "\nfunction startRob(kind, k = null) {\n", "\nfunction startRob(kind, k = null) {\n  if (k) VOICE.say(\"robbed\", k.p.g.position, k.p.g.id, 2);\n");
hook("VOICE.witness()", "\nfunction crime(min, why, add = 0) {\n", "\nfunction crime(min, why, add = 0) {\n  VOICE.witness();\n");
// (the soldiers say it: the written notes only where the browser has no speech)
hook("if (!VOICE.spoken) feed(`⚠️ ${site.name}", "WANT.warn = 0; feed(`⚠️ ${site.name}", "WANT.warn = 0; if (!VOICE.spoken) feed(`⚠️ ${site.name}");
hook("if (!VOICE.spoken) feed(`🪖 Soldiers", "WANT.warn = 1; feed(`🪖 Soldiers", "WANT.warn = 1; if (!VOICE.spoken) feed(`🪖 Soldiers");
hook("WANT.baseT > 0 && left > 0 && !VOICE.spoken)", "WANT.baseT > 0 && left > 0) {", "WANT.baseT > 0 && left > 0 && !VOICE.spoken) {");
hook("BUS, LIFE,", "window.__game = { LIFE, ", "window.__game = { BUS, LIFE, ");
hook("LIFE, VOICE, ", "window.__game = { BUS, LIFE, ", "window.__game = { BUS, LIFE, VOICE, ");
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("the cities' life installed into", out);
