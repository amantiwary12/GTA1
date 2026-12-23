// the Great Goose Chase, going down for good in a team, the weapon wheel, your own keys, the free pistol (about a minute):
//   node hunt-only.mjs [page.html]
import { readFileSync, writeFileSync } from "node:fs";
const names = "HUNT, SPEC, KEYS, WHEEL, GOOSE, SIGN, wheelToggle, wheelStep, wheelPoint, huntPlace, huntEgg, huntAnswer, huntDo, huntCond, huntInteraction, huntOpenNow, updateHunt, questOut, questRide, milChute, Q, PL, GUNS, WPN, START, P, NET, netOn, netLeave, WANT, drivables, milUnits, RIVER_BOATS, startPlay, placePlayer, keys, terrainHeight, hurtPlayer, CHAT, townFolk, TOWNS, THREE, camera, setHour: h => (dayHour = h), playerDown, questPlace";
const html = readFileSync(new URL("../" + (process.argv[2] ?? "factory3d.html"), import.meta.url), "utf8");
writeFileSync(new URL("./hunt.generated.mjs", import.meta.url), 'import "./stubs.mjs";\n' + [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].pop()[1].replace("new THREE.WebGLRenderer(", "globalThis.__makeRenderer(") + `\nglobalThis.__T = { ${names} };\n`);
const errors = [], ce = console.error; console.error = (...a) => errors.push(a.map(x => x?.stack ?? String(x)).join(" ").slice(0, 400)); console.warn = () => {};
try { await import("./hunt.generated.mjs"); } catch (e) { console.log("LOAD FAILED", e.stack); process.exit(1); }
const T = globalThis.__T, { HUNT, SPEC, KEYS, P, PL, NET, WPN, Q } = T, frame = (n = 1) => { for (let i = 0; i < n; i++) { globalThis.__advance(1000 / 60); globalThis.__loop(); } };
let fails = 0; const ok = (c, w, x = "") => { console.log(`${c ? "PASS" : "FAIL"}  ${w}${x ? `  (${x})` : ""}`); if (!c) fails++; };
frame(3); T.WANT.peace = true; T.startPlay(); frame(5);
ok(PL.guns.pistol.own && PL.guns.pistol.ammo === 120 && !PL.guns.smg.own && T.START.guns.pistol.own, "everybody starts with a pistol, and no other gun");
// keys
const ev = (key, type = "keydown") => { const e = { key, type, stopImmediatePropagation() { this.stopped = true; }, preventDefault() {}, target: {} }; KEYS.event(e); return e; };
ok(ev("w").key === "w" && !ev("w", "keyup").stopped, "the usual keys work as they are");
KEYS.assign("f", "e"); ok(ev("e").key === "f" && ev("e", "keyup").key === "f" && ev("f").key === "e" && KEYS.label("f") === "E", "F moved to E: E acts, and what E did is now on F"); ev("f", "keyup");
KEYS.assign("shift", "capslock"); ok(ev("CapsLock").key === "shift" && ev("Shift").stopped, "Run on Caps Lock: Shift does nothing any more"); ev("CapsLock", "keyup"); ok(!KEYS.assign("f", "escape"), "Esc can't be taken"); KEYS.reset(); ok(ev("f").key === "f", "back to the default keys"); ev("f", "keyup");
// the wheel
T.wheelToggle(true); T.wheelPoint(0, -100); ok(T.WHEEL.open && T.WHEEL.sel === 1, "the wheel opens; up is the pistol"); T.wheelToggle(false, true); ok(WPN.cur === 1, "letting go picks it"); T.wheelToggle(true); T.wheelStep(1); ok(T.WHEEL.sel === 0, "scrolling skips the guns you don't have"); T.wheelPoint(100, 0); ok(T.GUNS[T.WHEEL.sel].key === "rifle", "right is the rifle"); T.wheelToggle(false, true); ok(WPN.cur === 1, "a gun you don't own can't be picked");
WPN.cur = 0;
// alone: every clue, in this game's order
ok(HUNT.track === "hunt" && T.huntOpenNow().length === 1 && T.huntOpenNow()[0] === 0, "alone: one open clue, the warm-up"); const cash = PL.cash, bad = [];
const tags = [...T.drivables.map(v => [v, "vehicle"]), ...T.milUnits.map(u => [u, "mil"]), ...T.RIVER_BOATS.map(b => [b, "boat"])], out = () => { P.vehicle = P.mil = P.boat = P.heli = P.ride = null; PL.vel.set(0, 0, 0); P.root.visible = true; };
const sit = by => { if (by === "foot" || !by) return true; if (by === "passenger") { P.ride = T.drivables[0]; return true; } for (const [o, k] of tags) { if (k === "vehicle" && !o.drive) o.drive = { speed: 0, yaw: 0 }; P[k] = o; if (T.questRide().tag.toLowerCase().includes(by)) return true; P[k] = null; } return false; };
const step = (n, f) => { for (let i = 0; i < n; i++) { globalThis.__advance(50); f?.(i); T.updateHunt(0.05, i * 0.05); } };
for (let guard = 0; guard < 45 && HUNT.G.status === "play"; guard++) {
  const c = T.huntOpenNow()[0], q = HUNT.list[c], before = Object.keys(HUNT.G.done).length;
  for (const [i, [kind, arg]] of q.parts.entries()) {
    try {
      const cd = T.huntCond(arg), key = arg.split("|")[0]; out(); WPN.cur = 0; HUNT.sent = {}; T.WANT.level = 0;
      const at = kind === "near" ? T.huntPlace("near:" + key) : key && kind !== "ask" ? T.huntPlace(key) : null; const go = (dx = 0, dz = 0) => { const p = P.root.position; p.set(at.x + dx, cd.up ? T.terrainHeight(at.x, at.z) + +cd.up + 5 : T.terrainHeight(at.x + dx, at.z + dz), at.z + dz); const o = P.vehicle ?? P.mil ?? P.boat ?? P.ride; o?.g?.position.copy(p); };
      if (kind === "ask") { T.huntAnswer(c, "nonsense"); T.huntAnswer(c, arg.split("/")[0].toLowerCase()); continue; }
      if (at && kind !== "talk" && kind !== "goose") go();
      if (cd.h) T.setHour(23); if (cd.minstars) T.WANT.level = +cd.minstars;
      if (kind === "get") { step(1); const e = HUNT.eggs.find(e => e.on && e.p === i); if (!T.questOut(e.at)) bad.push(q.t + ": egg can't be reached"); P.root.position.copy(e.at); T.huntInteraction(P.root.position).act(); }
      else if (kind === "talk") { P.root.position.copy(T.questPlace(key)); T.huntInteraction(P.root.position).act(); }
      else if (kind === "goose") { step(1, () => P.root.position.set(at.x + 5, 0, at.z)); const a = T.GOOSE.at.clone(); step(80, () => P.root.position.set(T.GOOSE.at.x + 5, T.GOOSE.at.y, T.GOOSE.at.z)); if (a.distanceTo(T.GOOSE.at) < 4) bad.push("the goose doesn't run"); P.root.position.copy(T.GOOSE.at); T.huntInteraction(P.root.position).act(); }
      else if (["drink", "bull", "slide"].includes(kind)) { Q.did = kind; step(1); }
      else if (kind === "stars") { T.WANT.level = 3; step(1); T.WANT.level = 0; }
      else if (kind === "jump") step(30, k => { P.grounded = k % 2 === 0; P.vy = 3; }), P.grounded = true, P.vy = 0;
      else if (kind === "shots") { WPN.cur = 1; PL.guns.pistol.ammo = 60; step(30, () => PL.guns.pistol.ammo--); }
      else if (kind === "swim") { P.swim = true; step(1); P.swim = false; }
      else if (kind === "chute") { P.mil = T.milChute; step(1); }
      else if (kind === "lap") step(100, k => go(Math.sin(k / 5) * 8, Math.cos(k / 5) * 8));
      else {
        const by = cd.by ?? { horn: "car", spin: "car", air: "car", tip: "dump" }[kind]; if (!sit(by)) { bad.push(`${q.t}: nothing is a "${by}"`); continue; } go(); const v = P.vehicle;
        if (kind === "horn") step(30, k => (k % 2 ? T.keys.add("h") : T.keys.delete("h"))), T.keys.delete("h"); else if (kind === "spin") { v.drive.speed = 5; step(400, k => (v.drive.yaw = k / 10)); v.drive.speed = 0; } else if (kind === "air") { v.drive.air = true; step(25); v.drive.air = false; } else if (kind === "tip") { v.dump.a = 0.9; step(1); v.dump.a = 0; }
        else { if (cd.kmh) PL.vel.set(20, 0, 0); if (cd.rev) v.drive.speed = -5; step(+(cd.hold ?? 0) * 20 + 3); if (v) v.drive.speed = 0; }
      }
    } catch (e) { bad.push(q.t + ": " + e.message); }
  }
  if (Object.keys(HUNT.G.done).length === before) { bad.push("not solved: " + q.t); out(); HUNT.sent = {}; for (const i of q.parts.keys()) T.huntDo(c, i); }
}
out(); T.WANT.level = 0; ok(!bad.length, "every clue can be solved where it says", bad.join(" | ")); ok(HUNT.G.status === "over" && HUNT.G.won && PL.cash > cash, "all 40, with the goose last", `earned $${PL.cash - cash}`);
frame(30); ok(T.SIGN.sp.visible, "the sign hangs in the sky"); T.SIGN.queue.length = 0;
// a team: shared clues, going down for good, watching, a new game
const sent = [], home = P.root.position.clone(); NET.ws = { readyState: 1, send: s => sent.push(JSON.parse(s)), close() {} };
T.netOn({ t: "welcome", id: "me", token: "t", code: "ABC234", max: 4, ff: 0.5, members: [{ id: "me", name: "Me", slot: 0, online: true }, { id: "m2", name: "Maya", char: "maya", slot: 1, online: true }], history: [] });
const G = { status: "play", won: false, round: 1, order: HUNT.list.map((_, i) => i), done: {}, parts: {} }, hunt = (o = {}) => T.netOn(JSON.parse(JSON.stringify({ t: "hunt", g: G, dead: [], alive: 2, multi: true, ...o })));
const mate = (x, z) => T.netOn({ t: "s", id: "m2", ts: performance.now(), p: [x, T.terrainHeight(x, z), z], y: 0, s: 0, c: "maya", h: 1 });
hunt(); ok(T.huntOpenNow().length === 2, "two players, two open clues"); T.placePlayer(-7.5, 33, 0); for (let i = 0; i < 20; i++) { mate(60, 500); frame(4); }
G.done[1] = { by: "Maya", slot: 1, n: 2 }; T.SIGN.t = 0; hunt({ ev: { c: 1, p: 3, n: 2, by: "Maya", slot: 1, solved: true } }); ok(T.SIGN.queue.length === 1 && T.SIGN.queue[0].a === "CLUE 2 SOLVED" && T.SIGN.queue[0].b === "by Maya", "a teammate's clue is announced with the name and number");
T.WANT.peace = false; T.hurtPlayer(9999, "crash"); for (let i = 0; i < 60; i++) { mate(60, 500); frame(4); } ok(sent.some(m => m.t === "ko"), "the server hears you're down"); hunt({ dead: ["me"], alive: 1 }); for (let i = 0; i < 20; i++) { mate(60, 500); frame(4); }
ok(SPEC.on && SPEC.id === "m2" && Math.hypot(T.camera.position.x - 60, T.camera.position.z - 500) < 25, "out for good: the camera is with your teammate", `${T.camera.position.x.toFixed(0)}, ${T.camera.position.z.toFixed(0)}`);
frame(600); ok(!!PL.dead && SPEC.on, "nobody gets up again"); const s = sent.filter(m => m.t === "s").at(-1); ok(s.d === 1 && Math.hypot(s.p[0] + 7.5, s.p[2] - 33) < 3, "your teammates still see you where you fell"); ok(!T.huntInteraction(P.root.position), "ghosts can't do clues");
T.CHAT.log.push({ text: "x" }); T.netOn({ t: "wipe" }); ok(!T.CHAT.log.length, "the messages are deleted when the game ends"); G.status = "over"; hunt({ dead: ["me", "m2"] }); frame(5); G.status = "play"; G.round = 2; G.done = {}; hunt(); frame(5); ok(!PL.dead && !SPEC.on && PL.hp === PL.max && P.root.visible && PL.guns.pistol.own, "a new game: back on your feet");
T.netLeave(); frame(5); ok(HUNT.G !== G && HUNT.G.order.length === HUNT.list.length && !HUNT.multi && !SPEC.on, "leaving the team brings your own hunt back"); Q.i = 0; HUNT.track = "story"; frame(30); ok(T.huntOpenNow().length === 0 || !T.huntInteraction(P.root.position), "the story can be played instead");
console.log(errors.length ? "ERRORS:\n" + [...new Set(errors)].slice(0, 5).join("\n") : "no errors"); console.log(fails || errors.length ? `${fails} FAILED` : "all passed"); process.exit(fails || errors.length ? 1 : 0);
