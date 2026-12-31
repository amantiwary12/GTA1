// One clock for a whole team:   node tools/clock/install.mjs <in.html> <out.html>   (any time; again after weather, hunt, quest, world or life)
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n"); let s = raw.replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 110)}`); s = s.replace(a, () => b); }, hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
{ const code = readFileSync(new URL("./clock.js", import.meta.url), "utf8").replace(/\r/g, "").trimEnd() + "\n", A = "/* ==== TEAMTIME START ====", Z = "/* ==== TEAMTIME END ==== */\n", i = s.indexOf(A); if (i >= 0) s = s.slice(0, i) + code + s.slice(s.indexOf(Z, i) + Z.length); else once("\nfunction updateDayNight(dt) {\n", "\n" + code + "function updateDayNight(dt) {\n"); }
hook("dayHour = TEAMTIME.tick(dt);", "  dayHour = (dayHour + (dt * 24) / DAY_LENGTH) % 24;\n", "  dayHour = TEAMTIME.tick(dt);\n");
// the clouds, the traffic lights, the sandstorms
hook("TEAMTIME.on() ? SKY.u.uWind", "  SKY.u.uWind.value.addScaledVector(WX.wind, dt); SKY.u.uCov.value = 0.5 + 0.07 * Math.sin(t * 0.004);", "  TEAMTIME.on() ? SKY.u.uWind.value.copy(WX.wind).multiplyScalar(TEAMTIME.sec()) : SKY.u.uWind.value.addScaledVector(WX.wind, dt); SKY.u.uCov.value = 0.5 + 0.07 * Math.sin((TEAMTIME.on() ? TEAMTIME.sec() : t) * 0.004);");
hook("CITIES.sig.value = TEAMTIME.on()", "CITIES.sig.value = (CITIES.sig.value + dt) % 260;", "CITIES.sig.value = TEAMTIME.on() ? TEAMTIME.sec() % 260 : (CITIES.sig.value + dt) % 260;");
hook("DES.stormT = TEAMTIME.storm()", "DES.stormT = 150 + Math.random() * 90; const want =", "DES.stormT = 150 + Math.random() * 90; if (TEAMTIME.on()) DES.stormT = TEAMTIME.storm(); const want =");
// skipping time (the sources have it too: floors.js, quest.js, hunt.js)
if (s.includes("fadeThrough(() => { dayHour = (dayHour + 8) % 24;")) once("fadeThrough(() => { dayHour = (dayHour + 8) % 24;", "fadeThrough(() => { skipHours(8);");
s = s.split("onclick = () => { dayHour = (dayHour + 1) % 24; feed(").join("onclick = () => { if (skipHours(1)) feed(");
// what the server says
hook("case \"clock\": return TEAMTIME", "    case \"hi\": NET.voice", "    case \"clock\": return TEAMTIME.heard(m.now, 60), TEAMTIME.set(m);\n    case \"hi\": TEAMTIME.heard(m.now, 60); NET.voice");
hook("TEAMTIME.heard(m.now, NET.rtt)", "    case \"pong\": NET.rtt = performance.now() - (m.c ?? 0); return;", "    case \"pong\": NET.rtt = performance.now() - (m.c ?? 0); TEAMTIME.heard(m.now, NET.rtt); return;");
hook("TEAMTIME.heard(m.now, 60); TEAMTIME.set(", "      netStatus(\"online\", \"Connected\");\n      if (PL.dead) netDown();", "      TEAMTIME.heard(m.now, 60); TEAMTIME.set({ c: m.clock }, again); netStatus(\"online\", \"Connected\");\n      if (PL.dead) netDown();");
hook("TEAMTIME.heard(m.ts, 120)", "    case \"chat\": case \"sys\": return chatAdd(m);", "    case \"chat\": case \"sys\": if (!TEAMTIME.shared) TEAMTIME.heard(m.ts, 120); return chatAdd(m);      // (a server without the clock: its messages tell its time)");
hook("{ hour: dayHour }", "pid: HUNT.pid });\n}\nfunction netRequest", "pid: HUNT.pid, ...(r.t === \"create\" ? { hour: dayHour } : null) });\n}\nfunction netRequest");
hook("TEAMTIME.drop();", "\nfunction netReset() {", "\nfunction netReset() { TEAMTIME.drop();");
hook("window.__game = { TEAMTIME,", "window.__game = { ", "window.__game = { TEAMTIME, ");
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("the team clock installed into", out);
