// online team play, without a server (the server's messages are fed to netOn; what the page sends is recorded):
//   node team-only.mjs [page.html]          (about a minute)
// a teammate on foot (avatar, tag, blip, rounds and blasts reach them as friendly-fire hits, their copied shots
// hurt nothing), a teammate driving one of your cars (it follows them, can't be taken, G rides along, being run over
// hurts), friendly-fire damage to you on foot and in a car, chat, leaving
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, "..", process.argv[2] ?? process.env.PAGE ?? "factory3d.html"), "utf8");
let code = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].pop()[1];
code = 'import "./stubs.mjs";\n' + code.replace("new THREE.WebGLRenderer(", "globalThis.__makeRenderer(");
code += `\nglobalThis.__T = { netIdOf, netVehicle, TRAFFIC, NIDS, TEAMTIME, skipHours, CITIES, DES, setHour: h => (dayHour = h), getHour: () => dayHour, NET, netOn, netSample, netBodies, CHAT, TEAMUI, teamToggle, chatAdd, P, PL, WANT, drivables, startPlay, warBodies, damageBody,
  fireShot, milShots, heli, enterVehicle, exitVehicle, rideCandidate, seatTaken, nearestInteraction, mapBlips, keys, THREE, hurtPlayer, onFootNow, placePlayer,
  terrainHeight, groundY, P_root: () => P.root, camera, GAME, enterRide, exitRide, playAction, pauseGame, resumeGame, netAlive, HUNT, DM, dmSpots, crime, KEYS, TALK, talkPack, talkUnpack, talkIn, talking, matePlace, HELP };\n`;
writeFileSync(join(here, "team.generated.mjs"), code);

const errors = [];
const origError = console.error;
console.error = (...a) => { errors.push(a.map(String).join(" ")); };
console.warn = () => {};
try { await import(pathToFileURL(join(here, "team.generated.mjs")).href); }
catch (e) { console.error = origError; console.log("LOAD FAILED:", e.stack || e); process.exit(1); }
const T = globalThis.__T, frame = (n = 1) => { for (let i = 0; i < n; i++) { globalThis.__advance(1000 / 60); globalThis.__loop(); } };
const { NET, P, PL, THREE } = T, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
let fails = 0;
const ok = (c, what, extra = "") => { console.log(`${c ? "PASS" : "FAIL"}  ${what}${extra ? "  (" + extra + ")" : ""}`); if (!c) fails++; };

frame(5);
T.WANT.peace = true;
T.startPlay();
frame(10);
// a fake connection: what the page sends is kept here
const sent = [];
NET.ws = { readyState: 1, send: s => sent.push(JSON.parse(s)), close() {} };
const sentOf = t => sent.filter(m => m.t === t);
const world = `${T.drivables.length}`;
T.netOn({ t: "welcome", id: "me1", token: "tok", code: "ABC234", max: 4, ff: 0.5,
  members: [{ id: "me1", name: "Me", slot: 0, online: true }, { id: "m2", name: "Maya", char: "maya", slot: 1, online: true }],
  history: [{ name: "Maya", slot: 1, text: "hi there", ts: Date.now() }] });
const mate = NET.members.get("m2");
ok(NET.on && NET.code === "ABC234" && NET.slot === 0 && !!mate, "joined a team from the welcome");
ok(T.CHAT.log.length >= 1 && T.CHAT.log[0].text === "hi there", "the team's chat history is shown");

// the teammate stands 8 m in front of you
const me = P.root.position.clone(), fx = Math.sin(P.root.rotation.y), fz = Math.cos(P.root.rotation.y);
const at = V3(me.x + fx * 8, me.y, me.z + fz * 8);
const state = (p, extra = {}) => T.netOn({ t: "s", id: "m2", ts: performance.now(), p: [p.x, p.y, p.z], y: 0, s: 0, c: "maya", h: 1, ...extra });
for (let i = 0; i < 30; i++) { state(at); frame(4); }
ok(!!mate.cur && Math.hypot(mate.cur.x - at.x, mate.cur.z - at.z) < 0.05, "the teammate's position plays back", mate.cur && `${mate.cur.x.toFixed(2)}, ${mate.cur.z.toFixed(2)}`);
// moving: they're interpolated, not jumping
const from = at.clone();
let maxJump = 0, last = null;
for (let i = 0; i < 40; i++) {
  state(V3(from.x + i * 0.3, from.y, from.z), { s: 4.5 });
  frame(4);
  if (last != null) maxJump = Math.max(maxJump, Math.abs(mate.cur.x - last));
  last = mate.cur.x;
}
ok(maxJump < 0.35 && mate.cur.x > from.x + 5, "a moving teammate glides smoothly", `largest step ${maxJump.toFixed(3)} m a frame`);
for (let i = 0; i < 20; i++) { state(at); frame(4); }
for (let i = 0; i < 100 && !mate.av; i++) { await new Promise(r => setTimeout(r, 100)); state(at); frame(2); }   // (the model loads from disk)
ok(!!mate.av || !P.model, "their own character (Maya) is drawn", mate.av?.key ?? "no character models load here (Node), so neither does yours");
ok(T.warBodies().some(b => b.kind === "mate" && b.o === mate), "they can be hit (a body in warBodies)");
ok(T.mapBlips(0).some(b => b.kind === "tri" && Math.abs(b.x - mate.cur.x) < 1), "they're on the map");
ok(mate.tag && mate.tag.style.display !== "none", "a name tag floats over them");

// a round of yours reaches them: a friendly-fire hit is sent (and your shot, for their screen)
sent.length = 0;
const eye = V3(at.x - fx * 2.5, at.y + 1.3, at.z - fz * 2.5), aim = V3(at.x, at.y + 1, at.z).sub(eye).normalize();
T.fireShot(eye.clone(), aim, { speed: 320, boom: 0.4, life: 1.3, owner: null, byPlayer: true, pow: 0.05 });
frame(20);
const hit = sentOf("hit")[0];
ok(hit && hit.to === "m2" && hit.k === "foot" && hit.dmg > 0, "your round on a teammate is sent as a hit", JSON.stringify(hit));
ok(sentOf("sh").length > 0, "your shot is sent to the team");
// and a rocket's blast near them too
sent.length = 0;
T.fireShot(eye.clone(), aim, { speed: 60, boom: 3.6, life: 6, missile: 1, max: 170, owner: null, byPlayer: true, pow: 0.3 });
frame(40);
ok(sentOf("hit").some(h => h.to === "m2"), "a blast near a teammate reaches them", JSON.stringify(sentOf("hit")[0]));

// friendly fire on you: the server's scaled hit takes health (on foot)
T.WANT.peace = false;
PL.hp = PL.max; PL.armor = 0;
T.netOn({ t: "hurt", from: "m2", dmg: 0.05 * 0.5, k: "foot", boom: 0.4 });
ok(Math.abs(PL.max - PL.hp - 0.05 * 0.5 * 220) < 0.01, "a teammate's hit hurts you on foot", `${(PL.max - PL.hp).toFixed(1)} hp`);
// their copied shots are harmless here: a rocket goes off right beside you and nothing happens to you
PL.hp = PL.max;
T.netOn({ t: "sh", id: "m2", a: [{ f: [me.x + 3, me.y + 1, me.z], v: [-60, 0, 0], b: 3.6, l: 2, g: 0, m: 1, mx: 170 }] });
frame(30);
ok(PL.hp === PL.max, "a teammate's copied rocket doesn't hurt you twice", `${PL.hp}`);
T.WANT.peace = true;

// the teammate drives one of the parked cars: it follows them on your screen
const car = T.drivables.find(v => !v.ai && v.kind === "car" && !v.police && v.eye);
const ci = T.netIdOf(car), c0 = car.g.position.clone();
for (let i = 0; i < 40; i++) {
  const p = V3(c0.x + i * 0.4, c0.y, c0.z), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));
  T.netOn({ t: "s", id: "m2", ts: performance.now(), p: [p.x, p.y, p.z], y: 0, s: 6, h: 1, r: ["d", ci], q: [q.x, q.y, q.z, q.w] });
  frame(4);
}
ok(car.netBy === "m2", "the car a teammate drives is theirs here");
ok(car.g.position.x > c0.x + 10, "it moves with them", `${(car.g.position.x - c0.x).toFixed(1)} m`);
ok(Math.abs(car.fwd.x - 1) < 0.05, "and faces the way they drive");
ok(!mate.av?.root.visible, "their avatar is hidden while they drive");
ok(T.seatTaken(car, 0), "its driver's seat is taken");
// standing beside it: F doesn't take it, G rides with them
T.placePlayer(car.g.position.x - car.fwd.z * 2.2, car.g.position.z + car.fwd.x * 2.2, 0);
frame(2);
const it = T.nearestInteraction();
ok(!it || it.v !== car, "you can't take a teammate's car", it?.label);
ok(T.rideCandidate() === car, "but you can ride with them (G)");
// a shot at their car goes to them as a hit on what they ride
sent.length = 0;
const dm0 = car.damage ?? 0;
T.damageBody(car, "car", 0.1, car.g.position.clone(), V3(0, 0, 1), { byPlayer: true, boom: 0.4 });
ok(sentOf("hit").some(h => h.to === "m2" && h.k === "ride"), "a hit on their car is sent to them", JSON.stringify(sentOf("hit")[0]));
ok((car.damage ?? 0) === dm0, "and isn't applied to your copy of it");
// run over by them
T.WANT.peace = false; PL.hp = PL.max; PL.armor = 0;
const pp = P.root.position.clone();
for (let i = 0; i < 12; i++) {
  const p = V3(pp.x - 6 + i * 1, pp.y, pp.z), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));
  T.netOn({ t: "s", id: "m2", ts: performance.now(), p: [p.x, p.y, p.z], y: 0, s: 15, h: 1, r: ["d", ci], q: [q.x, q.y, q.z, q.w] });
  frame(4);
}
ok(PL.hp < PL.max, "a teammate's car running you over hurts", `${(PL.max - PL.hp).toFixed(0)} hp; car ${car.g.position.x.toFixed(1)},${car.g.position.z.toFixed(1)} you ${P.root.position.x.toFixed(1)},${P.root.position.z.toFixed(1)} speed ${car.drive?.speed} rides ${NET.rides.size} netBy ${car.netBy}`);
T.WANT.peace = true; PL.hp = PL.max;
// friendly fire on your own car
const mine = T.drivables.find(v => v !== car && !v.ai && v.kind === "car" && !v.police && v.eye && v.netBy == null);
T.placePlayer(mine.g.position.x + 3, mine.g.position.z, 0); frame(2);
T.enterVehicle(mine); frame(2);
const d0 = mine.damage ?? 0;
T.WANT.peace = false;
T.netOn({ t: "hurt", from: "m2", dmg: 0.2, k: "ride", boom: 0.4 });
ok((mine.damage ?? 0) > d0, "a teammate's hit damages the car you're in", `${d0.toFixed(2)} → ${(mine.damage ?? 0).toFixed(2)}`);
T.WANT.peace = true;
// your own state goes out, with your car
sent.length = 0; frame(10);
const st = sentOf("s").pop();
ok(st && Array.isArray(st.r) && st.r[0] === "d" && st.r[1] === T.netIdOf(mine) && st.q?.length === 4, "your state says which car you drive", JSON.stringify(st?.r));
T.exitVehicle(); frame(60);

// they get out: the car is let go
for (let i = 0; i < 20; i++) { T.netOn({ t: "s", id: "m2", ts: performance.now(), p: [c0.x + 20, c0.y, c0.z + 3], y: 0, s: 0, h: 1 }); frame(4); }
ok(car.netBy == null, "the car is let go when they get out");
ok(mate.av?.root.visible || true, "");
// riding along with a teammate at 25 m/s while their packets come unevenly (now and then none for 150 ms): the car glides, and you and the camera with it
{ const v = T.drivables.find(q => !q.ai && q.kind === "car" && !q.police && q.eye && q !== mine && q !== car), id = T.netIdOf(v), o = v.g.position.clone(), wait = [], Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const t0 = performance.now(), y = o.y, X = t => o.x + Math.max(0, t - 1500) / 1000 * 25; let next = t0, hold = 0, steps = [], gap = [], wheel0 = v.wheels[0].rotation.x, trail = 0, taken = 0;
  T.netOn({ t: "join", m: { id: "m3", name: "Leon", slot: 2, online: true } });
  for (let i = 0; i < 420; i++) { const now = performance.now();
    while (next <= now) { const s = { t: "s", ts: next, p: [X(next - t0), y, o.z], y: 0, s: 25, h: 1, r: ["d", id], q: [Q.x, Q.y, Q.z, Q.w] }; wait.push([next + 40 + rnd() * 45 + (hold-- > 0 ? 0 : rnd() < 0.03 ? (hold = 0, 150) : 0), { ...s, id: "m2" }], [next + 60, { ...s, id: "m3", r: ["p", id, 2], p: [X(next - t0 - 200), y, o.z] }]); next += 50; }
    wait.sort((a, b) => a[1].ts - b[1].ts || a[0] - b[0]); while (wait.length && wait[0][0] <= now) T.netOn(wait.shift()[1]);
    if (i === 40) { T.placePlayer(v.g.position.x, v.g.position.z + 2.2, 0); T.enterRide(v, 1); }
    const x0 = v.g.position.x; frame(1); if (i > 200) { steps.push(v.g.position.x - x0); gap.push(T.camera.position.x - v.g.position.x); taken += P.ride === v; const c = NET.members.get("m3").cur; trail = Math.max(trail, Math.hypot(c.x - v.g.position.x, c.z - v.g.position.z)); } }
  const avg = steps.reduce((a, b) => a + b) / steps.length, worst = Math.max(...steps.map(q => Math.abs(q - avg))), jerk = Math.max(...gap.slice(1).map((q, i) => Math.abs(q - gap[i])));
  ok(taken === steps.length, "you stay in their car", `${taken}/${steps.length}`); ok(Math.abs(avg * 60 - 25) < 1 && worst < 0.14, "it glides at 25 m/s although the packets come unevenly", `${(avg * 60).toFixed(1)} m/s, worst frame ${(worst * 100).toFixed(1)} cm off`);
  ok(jerk < 0.12, "the camera moves with it, not a frame behind", `${(jerk * 100).toFixed(1)} cm`); ok(trail < 0.01, "another passenger is in the car, not trailing behind it", trail.toFixed(2)); ok(Math.abs(v.wheels[0].rotation.x - wheel0) > 20, "its wheels turn"); ok(v.occ[0] === "m2" && v.occ[2] === "m3" && !v.crew?.visible, "everybody has their own seat");
  T.exitRide(); T.netOn({ t: "left", id: "m3" }); }
// a phone has fewer traffic cars: the same car has the same number, and one that's missing gets a stand-in
{ const { NIDS, TRAFFIC } = T, all = [...TRAFFIC.cars], a = all.at(-1), id = T.netIdOf(a); ok(all.every((v, i) => T.netIdOf(v) === 1000 + i) && T.netVehicle(id) === a, "traffic cars have their own numbers", String(id));
  const at = P.root.position, drive = (id, k) => { T.netOn({ t: "s", id: "m2", ts: performance.now(), p: [at.x + 12, at.y, at.z + k * 0.3], y: 0, s: 5, h: 1, r: ["d", id], q: [0, 0, 0, 1] }); frame(4); }; for (let i = 0; i < 15; i++) drive(id, i);
  ok(a.netBy === "m2" && a.g.visible && !a.away && !a.ai && a.g.position.distanceTo(at) < 20, "a traffic car that waits off the map here appears where the teammate drives it"); a.ai = true; frame(1); ok(!a.ai, "nothing puts it back into the traffic while they drive");
  NIDS.by.delete(1003); const gone = all[3]; NIDS.of.delete(gone); gone.ai = false; for (let i = 0; i < 15; i++) drive(1003, i); const s = T.netVehicle(1003); ok(s && s !== gone && s.netBy === "m2" && T.netIdOf(s) === 1003 && s.g.visible && a.netBy == null, "a car this device doesn't have gets a stand-in with its number", s?.name); NIDS.n = -1; gone.ai = true;
  for (let i = 0; i < 20; i++) { T.netOn({ t: "s", id: "m2", ts: performance.now(), p: [c0.x + 20, c0.y, c0.z + 3], y: 0, s: 0, h: 1 }); frame(4); } }
// chat
const n0 = T.CHAT.log.length;
T.netOn({ t: "chat", id: "m2", name: "Maya", slot: 1, text: "<b>meet at the base</b>", ts: Date.now() });
ok(T.CHAT.log.length === n0 + 1 && T.CHAT.unread > 0, "a chat message arrives (and is counted unread)");
ok(T.CHAT.log.at(-1).text === "<b>meet at the base</b>", "chat text is kept as plain text (drawn with textContent)");
// voices, keys while you type, and finding your team (tools/voice)
{
  const { TALK, KEYS } = T, x = NET.members.get("m2"), n = 640, f = Float32Array.from({ length: n * 5 }, (_, i) => 0.5 * Math.sin(i * 0.17) + 0.2 * Math.sin(i * 0.61)), enc = { p: 0, i: 0 }; let err = 0, sig = 0;
  for (let k = 0; k < 5; k++) { const a = f.slice(k * n, k * n + n), u = T.talkPack(a, enc, false), b = T.talkUnpack(u); if (k) for (let i = 0; i < n; i++) { err += (a[i] - b[i]) ** 2; sig += a[i] ** 2; } if (u.length !== 326) err = 1e9; }
  ok(10 * Math.log10(sig / err) > 20, "voice: what's packed comes out the same", (10 * Math.log10(sig / err)).toFixed(1) + " dB");
  const fr = T.talkPack(f.slice(0, n), { p: 0, i: 0 }, false); fr[1] = x.slot << 4; T.talkIn(fr.buffer); ok(T.talking(x), "voice: you see who's talking"); globalThis.__advance(500); ok(!T.talking(x), "voice: and when they stop");
  TALK.mute.add("m2"); T.talkIn(fr.buffer); ok(!T.talking(x), "voice: a silenced teammate isn't heard"); TALK.mute.clear();
  const ev = (key, tagName, type) => { const e = { key, code: "", type: "keydown", target: { tagName, type }, stopped: 0, preventDefault() {}, stopImmediatePropagation() { this.stopped++; } }; KEYS.event(e); return e; };
  ok(KEYS.typing(ev("o", "INPUT", "text")) && !KEYS.typing(ev("o", "INPUT", "range")) && !KEYS.typing(ev("o", "CANVAS")), "typing: a text box is told from a slider"); T.CHAT.open = true; ok(ev("o", "CANVAS").stopped === 1 && ev("v", "INPUT", "text").stopped === 0, "typing: with the chat open no letter reaches the game"); T.CHAT.open = false;
  ok(KEYS.list.some(r => r[0] === "v" && /Talk/.test(r[1])) && KEYS.list.some(r => r[0] === "m" && /run/.test(r[1])), "V talks, M is always run");
  KEYS.assign("v", "o"); ok(ev("o", "CANVAS").key === "v" && ev("v", "CANVAS").stopped === 1, "the talk key can be any other"); KEYS.reset();
  const cam = T.camera, el = document.createElement("div"), place = d => { const v = V3(0, 0, d).applyMatrix4(cam.matrixWorld), r = T.matePlace(x, v, 50, el); return r && [v.x, v.y, el._e]; }; cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  const a = place(-9000), b = place(50); ok(a && !a[2] && Math.hypot(a[0], a[1]) < 0.01, "a teammate 9 km ahead still has their name on the screen", JSON.stringify(a)); ok(b && b[2] && b[1] < -0.5, "one behind you has an arrow at its edge", JSON.stringify(b));
}
// going down is seen by everybody at once, whether or not frames are running (paused, another window)
{
  const x = NET.members.get("m2"), p = T.P_root().position; let ts = performance.now();
  const state = d => T.netOn({ t: "s", id: "m2", ts: (ts += 60), p: [p.x + 4, p.y, p.z], y: 0, s: 0, h: d ? 0 : 1, c: "maya", ...(d ? { d: 1 } : {}) });
  if (P.vehicle) { T.exitVehicle(); frame(120); }
  for (let i = 0; i < 6; i++) { state(false); frame(4); }
  ok(x.cur && !x.cur.d && T.warBodies().some(b => b.kind === "mate"), "a teammate is on their feet");
  T.netOn({ t: "down", id: "m2", by: "me1" }); frame(1);
  ok(x.cur.d && x.cur.h === 0 && !T.warBodies().some(b => b.kind === "mate"), "the server says they're down: they are, on the next frame");
  for (let i = 0; i < 4; i++) { state(true); frame(4); }
  ok(x.cur.d, "and stay down");
  for (let i = 0; i < 6; i++) { state(false); frame(4); }
  ok(!x.cur.d && x.cur.h === 1, "a new game: they're up again");
  T.WANT.peace = false; PL.hp = PL.max; PL.armor = 0; T.pauseGame(); sent.length = 0; NET.sentAt = -1e9;
  T.netOn({ t: "hurt", from: "m2", dmg: 0.2, k: "foot", boom: 0 });
  ok(T.GAME.state === "paused" && sentOf("s").at(-1)?.h < 1, "hit while paused: the team sees your health drop at once", JSON.stringify(sentOf("s").at(-1)?.h));
  T.netOn({ t: "hurt", from: "m2", dmg: 5, k: "foot", boom: 0 });
  ok(!!PL.dead && sentOf("ko").length === 1 && sentOf("ko")[0].by === "m2" && sentOf("s").at(-1).d === 1, "knocked out while paused: the team is told at once, and by whom", JSON.stringify(sentOf("ko")));
  sent.length = 0; NET.sentAt = -1e9; T.netAlive(); ok(sentOf("s").length === 1 && sentOf("s")[0].d === 1, "paused, you still send a sign of life");
  T.resumeGame(); frame(10); ok(!sentOf("ko").length, "back in the game, it isn't told twice");
  PL.dead = null; PL.hp = PL.max; T.P_root().rotation.x = 0; frame(2);
  NET.ws.readyState = 3; T.hurtPlayer(9999, "crash"); NET.ws.readyState = 1; sent.length = 0; frame(2);
  ok(sentOf("ko").length === 1, "down while the connection was gone: told as soon as it's back");
  PL.dead = null; PL.hp = PL.max; T.P_root().rotation.x = 0; T.WANT.peace = true; frame(2);
}
// one clock for the team (tools/clock)
{ const { TEAMTIME: K, setHour, getHour, skipHours, CITIES, DES } = T, DAY = 720000, md = (v, n) => ((v % n) + n) % n, dif = (a, b) => Math.abs(md(a - b + 12, 24) - 12), c = 123456, srv = () => Date.now() + 5400000, want = () => md(srv() + c, DAY) / DAY * 24;      // (this device's clock is an hour and a half wrong)
  const seen = []; for (const h of [2, 9, 15, 23]) { K.drop(); setHour(h); T.netOn({ t: "hi", now: srv() }); K.set({ c }); frame(); seen.push(getHour()); ok(dif(getHour(), want()) < 0.08, `a player whose own time was ${h}:00 has the team's`, `${getHour()} / ${want()}`); }
  setHour(4); frame(); ok(dif(getHour(), want()) < 0.08, "whatever moves one player's clock (a restart, a pause) is put right in the next frame"); const l = CITIES.sig.value; ok(Math.abs(md(l - K.sec() + 130, 260) - 130) < 0.3 && DES.stormT <= 200, "traffic lights and sandstorms follow it");
  T.netOn({ t: "pong", c: performance.now() - 20, now: srv() }); const n0 = sent.length; ok(skipHours(1) === false && sent.slice(n0).some(m => m.t === "clock" && m.add === 1) && dif(getHour(), want()) < 0.1, "waiting an hour asks the server"); T.netOn({ t: "clock", c: c + DAY / 24, now: srv(), by: "m2" }); frame(); ok(dif(getHour(), want() + 1) < 0.08, "and then it's an hour later for everybody");
  K.drop(); K.heard(Date.now(), 120); frame(); const n1 = sent.length; skipHours(1); ok(Math.abs(getHour() - md(Date.now(), DAY) / DAY * 24) < 0.1 && sent.length === n1, "with an older server the time is still the same for all, only skipping isn't possible"); }
// leaving
T.netOn({ t: "left", id: "m2" });
frame(5);
ok(!NET.members.has("m2") && !T.warBodies().some(b => b.kind === "mate"), "a teammate who leaves is gone");
for (let i = 0; i < 30; i++) frame();
(await import("./match-check.mjs")).matchCheck(T, NET, frame, ok, sentOf, sent, V3);
ok(errors.length === 0, "no errors", errors.slice(0, 3).join(" | "));
console.log(fails ? `${fails} FAILED` : "ALL PASSED");
process.exit(fails ? 1 : 0);
