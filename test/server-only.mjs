// the team server on its own (in memory, port 8123):   node server-only.mjs
// a shared hunt, a part done twice, out for good (also after leaving and joining again), everybody down = game over, messages deleted, a new game
import { spawn } from "node:child_process"; import http from "node:http"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url"; import { readFileSync } from "node:fs";
const root = fileURLToPath(new URL("..", import.meta.url)), WS = createRequire(new URL("../server/server.mjs", import.meta.url))("ws"), meta = JSON.parse(readFileSync(root + "server/hunt.json", "utf8"));
const srv = spawn(process.execPath, [root + "server/server.mjs"], { env: { ...process.env, PORT: "8123", TRUST_PROXY: "1", TEAM_MAX: "15", REVEAL_MS: "200,300", MONGO_URL: "", ALLOWED_ORIGINS: "https://ok.example" }, stdio: ["ignore", "pipe", "inherit"] });
await new Promise(r => srv.stdout.on("data", d => /server on/.test(d) && r()));
const wait = ms => new Promise(r => setTimeout(r, ms)); let fails = 0; const ok = (c, w, x = "") => { console.log(`${c ? "PASS" : "FAIL"}  ${w}${x ? `  (${x})` : ""}`); if (!c) fails++; };
const join = async (o, origin = "https://ok.example", ip = "10.0.0.1") => { const ws = new WS("ws://localhost:8123/ws", { origin, headers: { "x-forwarded-for": ip } }), c = { ws, got: [], send: m => ws.send(JSON.stringify(m)), last: t => c.got.filter(m => m.t === t).at(-1), all: t => c.got.filter(m => m.t === t) }; ws.on("message", (d, bin) => (bin ? (c.voice ??= []).push(d) : c.got.push(JSON.parse(d)))); await new Promise((r, j) => { ws.on("open", r); ws.on("error", j); }); c.send(o); await wait(150); return c; };
try {
  ok(await join({ t: "create" }, "https://evil.example").then(() => false, () => true), "a page from another site can't connect");
  ok(await join({ t: "ping" }, "http://localhost:8123").then(() => true, () => false), "the page the server serves itself can");
  const a = await join({ t: "create", name: "Ana", pid: "p-ana" }), code = a.last("welcome").code, G = () => a.last("hunt").g;
  ok(G().order.length === meta.length && G().order[0] === 0 && G().order.at(-1) === meta.length - 1, "a team has a hunt: the warm-up first, the finale last");
  a.send({ t: "ko" }); await wait(60); ok(!a.last("hunt").dead.length, "alone in a team, going down is not the end");
  const b = await join({ t: "join", code, name: "Bo", pid: "p-bo" }); ok(a.last("hunt").alive === 2 && a.last("hunt").multi, "two players: two open clues");
  a.send({ t: "chat", text: "hello" }); b.send({ t: "part", c: G().order[5], p: 0 }); await wait(60); ok(!Object.keys(G().done).length, "a clue that isn't open can't be solved");
  a.send({ t: "part", c: 0, p: 0 }); await wait(60); const e = b.last("hunt").ev; ok(e?.solved && e.by === "Ana" && e.n === 1, "a solved clue reaches everybody, with who and which", JSON.stringify(e));
  a.send({ t: "part", c: 0, p: 0 }); await wait(60); ok(Object.keys(G().done).length === 1, "and counts once");
  b.send({ t: "ko" }); await wait(60); ok(a.last("hunt").dead.length === 1 && G().status === "play", "Bo is out, Ana plays on");
  b.send({ t: "part", c: G().order[1], p: 0 }); await wait(60); ok(!G().parts[G().order[1]] && !G().done[G().order[1]], "somebody who's out can't solve clues");
  b.send({ t: "leave" }); await wait(60); const b2 = await join({ t: "join", code, name: "Bo again", pid: "p-bo" }); ok(b2.last("hunt").dead.includes(b2.last("welcome").id), "leaving and joining again brings nobody back"); ok(b2.last("welcome").history.some(m => m.text === "hello"), "the messages are there while the game runs");
  a.send({ t: "ko", by: "nobody" }); await wait(60); ok(G().status === "over" && !G().won && !!b2.last("wipe"), "everybody down: the game is over and the messages are wiped");
  const c = await join({ t: "join", code, name: "Cy", pid: "p-cy" }); ok(!c.last("welcome").history.some(m => m.text === "hello"), "the old messages are gone from the server");
  a.send({ t: "again" }); await wait(60); ok(G().status === "play" && G().round === 2 && !a.last("hunt").dead.length && !Object.keys(G().done).length, "a new game: everybody's up, the clues start again");
  for (let i = 0; i < 400 && G().status === "play"; i++) { const H = G(), cl = H.order.find(q => !H.done[q]); for (let p = 0; p < meta[cl].p; p++) a.send({ t: "part", c: cl, p }); await wait(45); }
  ok(G().status === "over" && G().won, "all 40 solved wins the game", `${Object.keys(G().done).length}`);
  for (const x of [a, b2, c]) x.send({ t: "leave" }); await wait(120); const d = await join({ t: "join", code, name: "Di" }); ok(d.last("err")?.code === "nocode", "everybody left: the team is gone");
  // voices: passed on to the team only, with the speaker's own slot, and only so much of it
  { const v = await join({ t: "create", name: "Vi" }, undefined, "10.0.0.7"), cv = v.last("welcome").code, w = await join({ t: "join", code: cv, name: "Wu" }, undefined, "10.0.0.7"), x = await join({ t: "create", name: "Xi" }, undefined, "10.0.0.7"), f = Buffer.alloc(326, 7); f[0] = 1; f[1] = 0xF1;
    ok(v.last("hi").voice === 1, "the server says it carries voices"); w.ws.send(f); await wait(60);
    ok(v.voice?.length === 1 && v.voice[0].length === 326 && v.voice[0][1] === (1 | w.last("welcome").members.find(m => m.id === w.last("welcome").id).slot << 4) && v.voice[0][9] === 7, "a voice reaches the team, marked with who really speaks", v.voice?.[0]?.[1]);
    ok(!w.voice && !x.voice, "not the speaker themselves, and no other team"); w.ws.send(Buffer.alloc(2000, 1)); w.ws.send(Buffer.from([9, 0, 0, 0, 0, 0, 0, 0, 0])); w.ws.send(Buffer.from([1])); await wait(60); ok(v.voice.length === 1, "nothing that isn't a voice is passed on");
    for (let i = 0; i < 300; i++) w.ws.send(f); await wait(100); ok(v.voice.length < 60, "and nobody can flood the team with it", v.voice.length); for (const q of [v, w, x]) q.send({ t: "leave" }); await wait(60); }
  const r = await fetch("http://localhost:8123/server/.env"), r2 = await fetch("http://localhost:8123/assets/..%2fserver%2f.env"), r3 = await fetch("http://localhost:8123/server/server.mjs"); ok([r, r2, r3].every(x => x.status === 404), "the settings and the server's code are never served");
  // security: nothing outside the game is served, and what a player sends reaches the others only checked
  const raw = p => new Promise(r => http.get({ port: 8123, path: p }, q => { q.resume(); r(q.statusCode); }));
  const out = await Promise.all(["/assets/x%5C..%5C..%5Cserver%5Cserver.mjs", "/assets/x%5C..%5C..%5Cserver%5Cpackage.json", "/assets/%00.png", "/server/hunt.json", "/CLAUDE.md"].map(raw)); ok(out.every(c => c === 404) && (await raw("/factory3d.html")) === 200, "no way out of the assets folder, with backslashes either", out.join());
  const x = await join({ t: "create", name: "Xi", pid: "x" }), y = await join({ t: "join", code: x.last("welcome").code, name: "Yo", pid: "y" });
  y.send({ t: "s", ts: 1, p: ["x", null, 3] }); y.send({ t: "s", ts: 1, p: [1, 2, 3], r: ["d", "constructor"], evil: 1 }); y.send({ t: "sh", a: [{ f: [0, 0, 0], v: [1, 0, 0], b: 1e9 }, null, { f: 1 }] }); await wait(80);
  const st = x.got.flatMap(m => (m.t === "ss" ? m.a : [])), sh = x.last("sh"); ok(st.length === 1 && st[0].p[2] === 3 && st[0].r.length === 1 && !("evil" in st[0]) && sh.a.length === 1 && sh.a[0].b === 0, "made-up positions, vehicles and blasts don't reach the team", JSON.stringify(st));
  // going down: everybody hears it at once; a lost message is made up for; two windows of one browser are two players
  const u = await join({ t: "create", name: "Uma", pid: "same" }), v = await join({ t: "join", code: u.last("welcome").code, name: "Vic", pid: "same" }), uid = u.last("welcome").id, vid = v.last("welcome").id;
  u.send({ t: "hit", to: vid, dmg: 1, k: "foot" }); await wait(60); ok(v.last("hurt")?.from === uid, "a hit reaches who was hit");
  v.send({ t: "ko", by: uid }); await wait(60); ok(u.last("down")?.id === vid && u.last("down").by === uid, "a knockout reaches the team at once, with who did it", JSON.stringify(u.last("down")));
  ok(u.last("hunt").dead.join() === vid && u.last("hunt").g.status === "play", "two windows of one browser: only the one who was hit is out", JSON.stringify(u.last("hunt").dead));
  const w = await join({ t: "join", code: u.last("welcome").code, name: "Wes", pid: "w" }), wid = w.last("welcome").id, lie = () => w.send({ t: "s", ts: Date.now() % 1e6, p: [1, 2, 3], h: 0, d: 1 });
  lie(); await wait(300); lie(); await wait(60); ok(!u.last("hunt").dead.includes(wid), "lying down for a moment isn't out yet"); await wait(2000); lie(); await wait(60);
  ok(u.last("hunt").dead.includes(wid) && u.last("down").id === wid, "down without having said so (the message was lost): out after 2 s");
  // fifteen players and the deathmatch
  { const A = await join({ t: "create", name: "P0", pid: "q0" }, undefined, "10.0.0.2"), cd = A.last("welcome").code, L = [A]; for (let i = 1; i < 15; i++) L.push(await join({ t: "join", code: cd, name: "P" + i, pid: "q" + i }, undefined, "10.0.0.2")); const id = L.map(x => x.last("welcome")?.id);
    ok(id.every(Boolean) && new Set(A.last("welcome") && L[14].last("welcome").members.map(m => m.slot)).size === 15, "15 players fit in a team"); const over = await join({ t: "join", code: cd, name: "P15", pid: "q15" }, undefined, "10.0.0.2"); ok(over.last("err")?.code === "full", "the sixteenth doesn't");
    const n0 = L[0].got.length, t0 = Date.now(); for (let k = 0; k < 15; k++) { L.forEach((x, i) => x.send({ t: "s", ts: t0 + k * 66, p: [i, 0, k], h: 1 })); await wait(66); } await wait(80); const g = L[0].got.slice(n0).filter(m => m.t === "ss"), st = g.flatMap(m => m.a); ok(st.length >= 14 * 12 && g.length <= 50 && !st.some(s => s.id === id[0]), `a second of everybody moving: ${st.length} positions in ${g.length} messages`);
    A.send({ t: "dm", on: true, min: 5, goal: 2 }); await wait(80); const m = L[7].last("dm"); ok(m?.on && Object.keys(m.spot).length === 15 && new Set(Object.values(m.spot)).size === 15 && m.goal === 2, "the match starts for everybody, each at a place of their own");
    await wait(350); ok(L[3].last("rev")?.ms === 5000 && L[3].last("rev").next > 0, "everybody is shown for 5 s, again and again");
    A.send({ t: "hit", to: id[1], dmg: 1 }); await wait(50); ok(L[1].last("hurt").dmg === 1, "hits count in full"); L[1].send({ t: "ko", by: id[0] }); L[1].send({ t: "ko", by: id[0] }); await wait(60); ok(L[5].last("dm").k[id[0]] === 1 && L[5].last("dm").d[id[1]] === 1 && !L[1].last("hunt").dead.length, "a kill counts once, and nobody is out");
    L[1].send({ t: "s", ts: Date.now(), p: [1, 0, 1], h: 1 }); await wait(30); L[1].send({ t: "ko", by: id[0] }); await wait(60); const e = L[9].last("dm"); ok(!e.on && e.ev?.win?.[0] === id[0] && e.k[id[0]] === 2, "the second kill reaches the goal: the match is over");
    // team against team
    await wait(300); A.send({ t: "dm", on: true, teams: true, min: 5, goal: 2 }); await wait(120); const q = L[7].last("dm"), sd = Object.values(q.tm ?? {}); ok(q.on && sd.length === 15 && Math.abs(sd.filter(x => x).length * 2 - 15) === 1, "team against team: 8 against 7", sd.join(""));
    const of = i => q.tm[id[i]], mate = id.findIndex((x, i) => i > 0 && of(i) === of(0)), foe = id.findIndex((x, i) => of(i) !== of(0)), foe2 = id.findIndex((x, i) => i !== foe && of(i) !== of(0)); L[mate].got.length = 0; A.send({ t: "hit", to: id[mate], dmg: 1 }); A.send({ t: "hit", to: id[foe], dmg: 1 }); await wait(60);
    ok(!L[mate].last("hurt") && L[foe].last("hurt")?.dmg === 1, "your own side can't be hurt, the other can"); L[mate].send({ t: "ko", by: id[0] }); await wait(60); ok(L[3].last("dm").k[id[0]] === 0 && L[3].last("dm").on, "no kill for one of your own");
    L[foe].send({ t: "ko", by: id[0] }); await wait(40); L[foe2].send({ t: "ko", by: id[mate] }); await wait(80); const z = L[9].last("dm"); ok(!z.on && z.ev?.win?.length === sd.filter(x => x === of(0)).length && z.ev.win.includes(id[mate]), "the side's kills together reach the goal: the whole side wins");
    A.got.length = 0; L[mate].send({ t: "s", ts: Date.now(), p: [1, 0, 1], h: 1, dr: [1, 2, 3, 0.5], x: "no" }); await wait(80); const dst = A.got.filter(m => m.t === "ss" || m.t === "s").flatMap(m => m.a ?? [m]).find(m => m.dr); ok(dst?.dr?.join() === "1,2,3,0.5" && dst.x === undefined, "a drone's place is passed on"); L.forEach(x => x.send({ t: "leave" }));
  }
} catch (e) { ok(false, "ran through", e.stack); }
srv.kill(); console.log(fails ? `${fails} FAILED` : "all passed"); process.exit(fails ? 1 : 0);
