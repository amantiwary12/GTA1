// Hilltop Factory: the online team server.
// One small Node process that (1) serves the game's files and (2) runs team play over a WebSocket at /ws:
// team codes, joining, the members' positions and shots relayed between them, friendly-fire hits, team chat and voices.
// The server also runs the team's hunt (hunt-rules.mjs): which clues are open, who solved what, who is out for good, and
// when the game is over; then, and when everybody has left, the team's messages are deleted for good.
// Teams and chat are kept in MongoDB when MONGO_URL is set (so a running game survives a restart);
// without it everything works in memory. Settings come from server/.env (see .env.example).
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { createReadStream, readFileSync } from "node:fs";
import { pipeline } from "node:stream";
import { promisify } from "node:util";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { MongoClient } from "mongodb";
import { huntNew, huntNumber, huntPart } from "./hunt-rules.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");                       // the game's folder
try { process.loadEnvFile(path.join(HERE, ".env")); } catch {}   // (Node 20.12+; on a host the settings are its environment)

const num = (v, d, lo, hi) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const CFG = {
  port: num(process.env.PORT, 8080, 1, 65535),
  mongo: process.env.MONGO_URL || "",
  db: process.env.MONGO_DB || "hilltop_game",
  teamMax: Math.round(num(process.env.TEAM_MAX, 15, 2, 16)),
  ff: num(process.env.FRIENDLY_FIRE, 0.5, 0, 1),               // share of normal damage a teammate's hit does
  origins: (process.env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean),
  keepDays: num(process.env.KEEP_DAYS, 1, 1, 365),
};
const PROTO = 1;
const gzip = promisify(zlib.gzip);
const HUNT = JSON.parse(readFileSync(path.join(HERE, "hunt.json"), "utf8"));       // (how many parts each clue has: made by tools/hunt/build.mjs)
const safe = v => (typeof v === "string" ? v.replace(/\/\/[^\s/@]*@/g, "//***@") : v);   // (never a password in the log)
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a.map(safe));

/* ---------------------------------------------------------------- storage (MongoDB, or memory) */
const DB = { ok: false, teams: null, msgs: null, retryAt: 0 };
async function ttlIndex(db, coll, key, ttl) {                  // (KEEP_DAYS changed since last time: the index is updated, not refused)
  try { await db.collection(coll).createIndex({ [key]: 1 }, { expireAfterSeconds: ttl }); }
  catch { await db.command({ collMod: coll, index: { keyPattern: { [key]: 1 }, expireAfterSeconds: ttl } }); }
}
async function connectDB() {
  if (!CFG.mongo || DB.ok || Date.now() < DB.retryAt) return;
  DB.retryAt = Date.now() + 120000;
  try {
    const client = new MongoClient(CFG.mongo, { serverSelectionTimeoutMS: 8000, maxPoolSize: 5 });
    await client.connect();
    const db = client.db(CFG.db);
    DB.teams = db.collection("teams"); DB.msgs = db.collection("messages");
    const ttl = CFG.keepDays * 86400;
    await Promise.all([
      ttlIndex(db, "teams", "last", ttl), ttlIndex(db, "messages", "at", ttl),
      DB.msgs.createIndex({ code: 1, at: -1 }),
    ]);
    DB.ok = true;
    client.on("close", () => { DB.ok = false; });
    log(`MongoDB connected (database "${CFG.db}"): a running game and its chat are kept until the game ends (${CFG.keepDays} day(s) at most).`);
  } catch (err) {
    DB.ok = false;
    log("MongoDB not reachable, keeping teams in memory for now:", err.message);
  }
}
async function dbTeam(code) { if (!DB.ok) return null; try { return await DB.teams.findOne({ _id: code }); } catch { return null; } }
async function dbHistory(code) {
  if (!DB.ok) return null;
  try { return (await DB.msgs.find({ code }).sort({ at: -1 }).limit(50).toArray()).reverse().map(m => ({ name: m.name, slot: m.slot, text: m.text, sys: !!m.sys, ts: +m.at })); }
  catch { return null; }
}

/* ---------------------------------------------------------------- teams */
const CODE_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";            // (no 0/O or 1/I mix-ups)
const teams = new Map();                                       // code -> { code, members: Map(id -> member), history, emptyAt }
const randCode = () => Array.from(crypto.randomBytes(6), b => CODE_ABC[b % CODE_ABC.length]).join("");
const cleanCode = s => String(s ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
const cleanName = s => String(s ?? "").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 16) || "Player";
const cleanText = s => String(s ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
const cleanKey = s => String(s ?? "").replace(/[^a-z0-9_-]/gi, "").slice(0, 24);

function memberInfo(m) { return { id: m.id, name: m.name, char: m.char, slot: m.slot, online: !!m.ws, world: m.world }; }
// (a player whose connection can't keep up misses positions, which are soon out of date anyway; far behind, they're cut off and reconnect)
function send(ws, obj) { if (!ws || ws.readyState !== 1) return; if (ws.bufferedAmount > 4e6) return ws.terminate(); ws.send(typeof obj === "string" ? obj : JSON.stringify(obj)); }
// positions are gathered for a moment and go out together: with 15 players that's one message to each instead of fourteen
function queueState(team, id, o) {
  (team.pend ??= new Map()).set(id, JSON.stringify(o)); if (team.flush) return;
  team.flush = setTimeout(() => { team.flush = null; const all = [...team.pend]; team.pend.clear(); for (const m of team.members.values()) { if (!m.ws || m.ws.bufferedAmount > 131072) continue; const a = all.filter(e => e[0] !== m.id).map(e => e[1]); if (a.length) send(m.ws, `{"t":"ss","a":[${a.join(",")}]}`); } }, 25);
}
function toTeam(team, obj, exceptId) {
  const s = JSON.stringify(obj), soon = obj.t === "s" || obj.t === "sh";
  for (const m of team.members.values()) if (m.id !== exceptId && !(soon && m.ws?.bufferedAmount > 131072)) send(m.ws, s);
}
// a team's writes go to the database one after the other, so deleting its messages can't be overtaken by one still being saved
function saveSoon(team, write) { team.saving = (team.saving ?? Promise.resolve()).then(write).catch(err => log("MongoDB:", err.message)); }
function addHistory(team, entry) {
  team.history.push(entry); if (team.history.length > 50) team.history.shift();
  if (DB.ok && !team.quiet) saveSoon(team, () => DB.msgs.insertOne({ code: team.code, name: entry.name ?? null, slot: entry.slot ?? null, text: entry.text, sys: !!entry.sys, at: new Date(entry.ts) }));
}
function sys(team, text) { const e = { sys: true, text, ts: Date.now() }; addHistory(team, e); toTeam(team, { t: "sys", text, ts: e.ts }); }
function touchTeam(team) {
  if (DB.ok) saveSoon(team, () => DB.teams.updateOne({ _id: team.code }, { $set: { last: new Date(), names: [...team.members.values()].map(m => m.name), game: JSON.stringify({ G: team.G, dead: [...team.dead], multi: team.multi, clock: team.clock }) }, $setOnInsert: { created: new Date() } }, { upsert: true }));
}
/* ---- the team's game: one hunt for everybody. Going down is for good once two players have been in it (team.dead: their
   browsers' ids, so leaving and joining again doesn't bring anybody back); when nobody is left standing the game is over ---- */
/* ---- the friendly deathmatch: everybody against everybody, for `min` minutes or until somebody has `goal` kills. You get up
   again after going down. Every 3 to 4 minutes everybody sees where everybody is, for 5 seconds. team.M is the match ---- */
const REVEAL = (process.env.REVEAL_MS ?? "180000,240000").split(",").map(Number), nextReveal = () => REVEAL[0] + Math.random() * (REVEAL[1] - REVEAL[0]);
/* ---- one clock for the team. A day lasts DAY_MS (the page's DAY_LENGTH); the hour is (now + clock) in it, so nothing has to tick here:
   team.clock is only how far the team is shifted. It starts at the hour its first player had, and anybody may skip time for everybody ---- */
const DAY_MS = 720000, dayMod = v => ((Math.round(v) % DAY_MS) + DAY_MS) % DAY_MS;
const clockAt = hour => dayMod((num(hour, 9, 0, 24) / 24) * DAY_MS - Date.now());
const online = team => [...team.members.values()].filter(m => m.ws);
function matchState(team, ev) { const M = team.M, now = Date.now(); return { t: "dm", on: !!M && !M.over, n: M?.n ?? 0, seed: M?.seed ?? 0, spot: M?.spot ?? {}, k: M?.k ?? {}, d: M?.d ?? {}, tm: M?.tm ?? null, goal: M?.goal ?? 0, left: M ? Math.max(0, M.until - now) : 0, rev: M ? Math.max(0, M.revAt - now) : 0, ev }; }
const sideOf = (M, id) => M.tm?.[id], sideKills = (M, s) => Object.keys(M.tm).reduce((a, id) => a + (M.tm[id] === s ? M.k[id] ?? 0 : 0), 0);
function matchEnter(M, m) { if (M.tm && M.tm[m.id] === undefined) { const n = [0, 0]; for (const s of Object.values(M.tm)) n[s]++; M.tm[m.id] = n[1] < n[0] ? 1 : 0; }      // (the smaller side)
  M.k[m.id] ??= 0; M.d[m.id] ??= 0; M.spot[m.id] ??= Object.keys(M.spot).length; }
function matchStart(team, me, min, goal, teams) {
  const all = online(team).sort(() => Math.random() - 0.5); if (all.length < 2) return send(me.ws, { t: "err", code: "few", msg: "A deathmatch needs at least two players in the game." });
  const M = team.M = { n: (team.M?.n ?? 0) + 1, seed: crypto.randomInt(1e9), k: {}, d: {}, spot: {}, tm: teams ? {} : null, goal, until: Date.now() + min * 60000, revAt: 0, over: false }; for (const m of all) { matchEnter(M, m); m.dmDown = false; }
  const reveal = () => { M.revAt = Date.now() + nextReveal(); M.revT = setTimeout(() => { if (team.M !== M || M.over) return; reveal(); toTeam(team, { t: "rev", ms: 5000, next: M.revAt - Date.now() }); }, M.revAt - Date.now()); }; reveal();
  M.endT = setTimeout(() => matchEnd(team, "time"), min * 60000); toTeam(team, matchState(team, { start: true, by: me.name })); sys(team, `⚔️ ${me.name} started a deathmatch: ${teams ? "team against team" : "everybody for themselves"}.`);
}
function matchEnd(team, why) {
  const M = team.M; if (!M || M.over) return; M.over = true; clearTimeout(M.revT); clearTimeout(M.endT);
  if (M.tm) { const a = sideKills(M, 0), b = sideKills(M, 1), w = a === b ? -1 : a > b ? 0 : 1; toTeam(team, matchState(team, { end: why, win: w < 0 ? [] : Object.keys(M.tm).filter(id => M.tm[id] === w) })); if (team.members.size) sys(team, w < 0 ? "⚔️ The deathmatch is over: a draw." : `🏆 ${w ? "Red" : "Blue"} won the deathmatch, ${Math.max(a, b)} to ${Math.min(a, b)}.`); return; }
  const top = Math.max(0, ...Object.values(M.k)), win = top ? Object.keys(M.k).filter(id => M.k[id] === top && team.members.has(id)) : [];
  toTeam(team, matchState(team, { end: why, win })); if (team.members.size) sys(team, win.length === 1 ? `🏆 ${team.members.get(win[0]).name} won the deathmatch with ${top} kill${top > 1 ? "s" : ""}.` : "⚔️ The deathmatch is over: nobody won.");
}
const matchOn = team => !!team.M && !team.M.over;
const standing = team => [...team.members.values()].filter(m => !team.dead.has(m.pid));
function huntState(team, ev) { return { t: "hunt", g: team.G, dead: [...team.members.values()].filter(m => team.dead.has(m.pid)).map(m => m.id), alive: standing(team).filter(m => m.ws).length || 1, multi: team.multi, ev }; }
function wipeMessages(team) {                                  // a game's messages end with it: here, in the database and on every screen
  team.history.length = 0; toTeam(team, { t: "wipe" });
  if (DB.ok) saveSoon(team, () => DB.msgs.deleteMany({ code: team.code }));
}
function endGame(team, won) { team.G.status = "over"; team.G.won = won; team.quiet = true; wipeMessages(team); log(`${team.code}: the game is over (${won ? "won" : "everybody is down"}).`); }
function checkFallen(team) {
  if (team.G.status !== "play" || !team.multi || !team.members.size || standing(team).length) return false;
  endGame(team, false); return true;
}
function closeTeam(team) {                                     // everybody has left: nothing of the team is kept
  if (team.members.size || teams.get(team.code) !== team) return;
  teams.delete(team.code); team.history.length = 0;
  if (DB.ok) { saveSoon(team, () => DB.msgs.deleteMany({ code: team.code })); saveSoon(team, () => DB.teams.deleteOne({ _id: team.code })); }
  log(`${team.code}: everybody left, the team and its messages are deleted.`);
}
const blankTeam = code => ({ code, members: new Map(), history: [], emptyAt: Date.now(), G: huntNew(HUNT), dead: new Set(), multi: false, quiet: false, clock: clockAt(9) });
async function openTeam(code) {                                // a team that's live here, or one saved earlier
  let team = teams.get(code);
  if (team) return team;
  const saved = await dbTeam(code);
  if (!saved) return null;
  if (teams.get(code)) return teams.get(code);                 // (made meanwhile)
  team = blankTeam(code);
  try { const g = JSON.parse(saved.game ?? "null"); if (Number.isFinite(g?.clock)) team.clock = dayMod(g.clock); if (g?.G?.order?.length === HUNT.length) { team.G = g.G; team.dead = new Set(g.dead); team.multi = !!g.multi; team.quiet = g.G.status === "over"; } } catch {}
  team.history = (await dbHistory(code)) ?? [];
  if (teams.get(code)) return teams.get(code);
  teams.set(code, team);
  return team;
}
async function newTeam() {
  if (teams.size >= 2000) return null;                         // (nobody can fill the memory with teams)
  for (let i = 0; i < 20; i++) {
    const code = randCode();
    if (teams.has(code) || (await dbTeam(code))) continue;
    const team = blankTeam(code);
    teams.set(code, team);
    if (DB.ok) await DB.teams.insertOne({ _id: code, created: new Date(), last: new Date(), names: [] }).catch(err => log("MongoDB:", err.message));
    return team;
  }
  return null;
}
const freeSlot = team => { const used = new Set([...team.members.values()].map(m => m.slot)); for (let s = 0; s < CFG.teamMax; s++) if (!used.has(s)) return s; return -1; };

function seat(ws, team, msg, again) {                          // put this connection into the team (a new member, or back in their slot)
  if (ws.readyState !== 1) return;                             // (gone while the database was being asked: they'd stay in the team for ever)
  let m = again;
  if (m) { if (m.ws && m.ws !== ws) { send(m.ws, { t: "err", code: "moved", msg: "You joined from another window." }); m.ws.team = null; m.ws.close(4000); } clearTimeout(m.dropT); }
  else {
    const slot = freeSlot(team);
    if (slot < 0) return send(ws, { t: "err", code: "full", msg: `Team ${team.code} is full (${CFG.teamMax} players).` });
    m = { id: crypto.randomBytes(5).toString("hex"), token: crypto.randomBytes(16).toString("hex"), slot, char: "", name: "", world: "" };
    team.members.set(m.id, m);
  }
  let pid = m.pid ?? (cleanKey(msg.pid) || m.id);
  if (!m.pid && !team.dead.has(pid) && [...team.members.values()].some(x => x !== m && x.pid === pid)) pid = m.id;   // (two windows of one browser are two players: one going down must not take the other along)
  Object.assign(m, { ws, pid, name: cleanName(msg.name), char: cleanKey(msg.char), world: String(msg.world ?? "").slice(0, 40) });
  ws.team = team; ws.member = m; team.emptyAt = 0;
  send(ws, { t: "welcome", proto: PROTO, id: m.id, token: m.token, code: team.code, max: CFG.teamMax, ff: CFG.ff, now: Date.now(), clock: team.clock,
    members: [...team.members.values()].map(memberInfo), history: team.history.slice(-50) });
  toTeam(team, { t: again ? "on" : "join", m: memberInfo(m) }, m.id);
  if (team.members.size > 1) team.multi = true;
  toTeam(team, huntState(team));
  if (matchOn(team)) { matchEnter(team.M, m); toTeam(team, matchState(team)); }
  if (!again) sys(team, `${m.name} joined the team.`);
  touchTeam(team);
  log(`${m.name} ${again ? "is back in" : "joined"} ${team.code} (${team.members.size}/${CFG.teamMax})`);
}
// somebody went down: everybody is told at once; for good, once there have been two of you
function goDown(team, me, byId) {
  if (matchOn(team)) {
    if (me.dmDown) return; me.dmDown = true; const M = team.M, from = byId && String(byId) !== me.id && team.members.get(String(byId)), who = from && !(M.tm && sideOf(M, from.id) === sideOf(M, me.id)) ? from : null; matchEnter(M, me); M.d[me.id]++; if (who) { matchEnter(M, who); M.k[who.id]++; }
    toTeam(team, { t: "down", id: me.id, by: who ? who.id : null }, me.id); toTeam(team, matchState(team, { down: me.id, by: who ? who.id : null })); if (who && (M.tm ? sideKills(M, sideOf(M, who.id)) : M.k[who.id]) >= M.goal) matchEnd(team, "goal"); return;
  }
  if (team.dead.has(me.pid)) return;
  const by = byId && team.members.get(String(byId)), how = by ? `💀 ${me.name} was knocked out by ${by.name}` : `💀 ${me.name} is down`;
  toTeam(team, { t: "down", id: me.id, by: by ? by.id : null }, me.id);
  if (!team.multi || team.G.status !== "play") { if (!me.ws || take(me.ws.chat)) sys(team, how + "."); return; }
  team.dead.add(me.pid);
  sys(team, how + " and is out until the next game.");
  checkFallen(team); toTeam(team, huntState(team)); touchTeam(team);
}
function leave(ws, quit) {                                     // quit: left on purpose; otherwise the slot is kept 45 s for a reconnect
  const team = ws.team, m = ws.member;
  if (!team || !m) return;
  ws.team = null; ws.member = null;
  if (m.ws !== ws) return;
  m.ws = null;
  const drop = () => {
    if (team.members.get(m.id) !== m || m.ws) return;
    team.members.delete(m.id);
    toTeam(team, { t: "left", id: m.id });
    sys(team, `${m.name} left the team.`);
    if (!team.members.size) { team.emptyAt = Date.now(); if (quit) return closeTeam(team); }
    if (matchOn(team) && team.members.size < 2) matchEnd(team, "left");
    checkFallen(team); toTeam(team, huntState(team));
    touchTeam(team);
  };
  if (quit) drop();
  else { toTeam(team, { t: "off", id: m.id }); toTeam(team, huntState(team)); m.dropT = setTimeout(drop, 45000); }
}
setInterval(() => {                                            // a team whose players all lost their connection waits 10 minutes for them
  const now = Date.now();
  for (const t of [...teams.values()]) if (!t.members.size && t.emptyAt && now - t.emptyAt > 600000) closeTeam(t);
}, 60000).unref();

/* ---------------------------------------------------------------- messages */
// token buckets: per connection (everything), chat, hits; per address: create/join attempts
function bucket(rate, cap) { return { rate, cap, n: cap, at: Date.now() }; }
function take(b, n = 1) { const now = Date.now(); b.n = Math.min(b.cap, b.n + (now - b.at) / 1000 * b.rate); b.at = now; if (b.n < n) return false; b.n -= n; return true; }
const joinTries = new Map();                                   // address -> bucket
const allTries = bucket(8, 80);                                // (and for everybody together: nobody can guess codes from many addresses)
setInterval(() => { for (const [k, b] of joinTries) if (take(b, 0) && b.n >= b.cap) joinTries.delete(k); }, 300000).unref();

// what a player sends about themselves goes to the others only in the shape the game sends it: numbers in range, nothing else
const fin = (v, lo, hi) => (typeof v === "number" && v >= lo && v <= hi ? v : null);
const nums = (a, n, lim) => (Array.isArray(a) && a.length === n && a.every(v => fin(v, -lim, lim) !== null) ? a : null);
function cleanState(m) {
  const p = nums(m.p, 3, 20000), ts = fin(m.ts, 0, 1e13);
  if (!p || ts === null) return null;
  const o = { t: "s", ts, p, y: fin(m.y, -1e4, 1e4) ?? 0, s: fin(m.s, -500, 500) ?? 0, h: fin(m.h, 0, 1) ?? 1 };
  const c = cleanKey(m.c), q = nums(m.q, 4, 1.01), r = m.r;
  if (c) o.c = c;
  if (q && Math.hypot(...q) > 0.5) o.q = q;
  if (Array.isArray(r) && /^[dphmb]$/.test(r[0])) o.r = [r[0], ...r.slice(1, 3).filter(v => Number.isInteger(v) && v >= -1 && v < 5000)];
  for (const k of ["l", "d", "sw"]) if (m[k]) o[k] = 1;
  const dr = nums(m.dr, 4, 20000); if (dr) o.dr = dr;                 // (the drone they're flying)
  return o;
}
function cleanShots(m) {
  if (!Array.isArray(m.a)) return null;
  const a = [];
  for (const z of m.a.slice(0, 24)) {
    const f = nums(z?.f, 3, 20000), v = nums(z?.v, 3, 3000);
    if (f && v) a.push({ f, v, b: fin(z.b, 0, 20) ?? 0, l: fin(z.l, 0, 60) ?? 1.5, g: fin(z.g, -100, 100) ?? 0, m: z.m ? 1 : 0, bo: z.bo ? 1 : 0, sc: fin(z.sc, 0, 5) ?? 0, mx: fin(z.mx, 0, 3000) ?? 0 });
  }
  return a.length ? { t: "sh", a } : null;
}

async function onMessage(ws, raw) {
  if (!take(ws.rl)) return;
  let msg; try { msg = JSON.parse(raw); } catch { return; }
  if (!msg || typeof msg !== "object" || typeof msg.t !== "string") return;
  const team = ws.team, me = ws.member;
  switch (msg.t) {
    case "create": case "join": {
      const tries = joinTries.get(ws.ip) ?? joinTries.set(ws.ip, bucket(0.5, 20)).get(ws.ip);
      if (!take(tries) || !take(allTries)) return send(ws, { t: "err", code: "rate", msg: "Too many tries. Wait a minute and try again." });
      if (ws.busy) return; ws.busy = true;
      try {
        await connectDB();
        if (team) leave(ws, true);
        if (msg.t === "create") {
          const t = await newTeam();
          if (!t) return send(ws, { t: "err", code: "busy", msg: "Couldn't make a team code. Try again." });
          t.clock = clockAt(msg.hour); return seat(ws, t, msg);
        }
        const code = cleanCode(msg.code);
        if (code.length !== 6) return send(ws, { t: "err", code: "nocode", msg: "A team code has 6 letters and numbers." });
        const t = await openTeam(code);
        if (!t) return send(ws, { t: "err", code: "nocode", msg: `There's no team ${code}. Check the code with whoever made it.` });
        const again = msg.token && [...t.members.values()].find(m => m.token === String(msg.token));
        return seat(ws, t, msg, again);
      } finally { ws.busy = false; }
    }
    case "leave": if (team) { leave(ws, true); send(ws, { t: "bye" }); } return;
    case "ping": return send(ws, { t: "pong", c: msg.c, now: Date.now() });
  }
  if (!team || !me) return;
  switch (msg.t) {
    case "s": case "sh": {                                     // your state / your shots: checked, then passed on with who sent them
      const o = msg.t === "s" ? cleanState(msg) : cleanShots(msg);
      if (!o) return;
      o.id = me.id; if (o.c) me.char = o.c;
      if (msg.t === "s") {                                     // (lying there for 2 s without having said so: the message was lost, so it counts now)
        if (!o.d) { me.downT = 0; me.dmDown = false; }
        else if (!me.downT) me.downT = Date.now();
        else if (Date.now() - me.downT > 2000 && (matchOn(team) ? !me.dmDown : team.multi && team.G.status === "play")) goDown(team, me, null);
      }
      return o.t === "s" ? queueState(team, me.id, o) : toTeam(team, o, me.id);
    }
    case "chat": {
      const text = cleanText(msg.text);
      if (!text) return;
      if (!take(ws.chat)) return send(ws, { t: "err", code: "slow", msg: "Slow down a little before sending more messages." });
      const e = { name: me.name, slot: me.slot, text, ts: Date.now() };
      addHistory(team, e);
      return toTeam(team, { t: "chat", id: me.id, ...e });
    }
    case "hit": {                                              // friendly fire: a teammate's round or blast reached somebody
      const to = team.members.get(String(msg.to)), dmg = Number(msg.dmg);
      if (!to || to === me || !to.ws || !(dmg > 0) || !take(ws.hits)) return;
      if (matchOn(team) && team.M.tm && sideOf(team.M, to.id) === sideOf(team.M, me.id)) return;      // (your own side can't be hurt)
      return send(to.ws, { t: "hurt", from: me.id, dmg: Math.min(dmg, 3) * (matchOn(team) ? 1 : CFG.ff), k: msg.k === "ride" ? "ride" : msg.k === "run" ? "run" : "foot", boom: Math.min(10, Number(msg.boom) || 0) });
    }
    case "dm": {                                               // start or stop a deathmatch
      if (!take(ws.chat)) return;
      if (msg.on) { if (!matchOn(team)) matchStart(team, me, Math.round(num(msg.min, 15, 5, 60)), Math.round(num(msg.goal, 15, 1, 50)), msg.teams === true); }
      else if (matchOn(team)) matchEnd(team, "stopped");
      return;
    }
    case "clock": {                                            // somebody waits or sleeps: later for the whole team
      const add = num(msg.add, 0, 0, 12); if (!add || !take(ws.chat)) return;
      team.clock = dayMod(team.clock + add / 24 * DAY_MS); touchTeam(team);
      return toTeam(team, { t: "clock", c: team.clock, now: Date.now(), by: me.id });
    }
    case "ko": return goDown(team, me, msg.by);                // you went down (by a teammate, or otherwise)
    case "part": {                                             // somebody did (part of) a clue
      if (matchOn(team) || team.dead.has(me.pid) || !Number.isInteger(msg.c)) return;
      const n = huntNumber(team.G, msg.c), r = huntPart(team.G, HUNT, msg.c, msg.p, me, standing(team).filter(m => m.ws).length || 1);
      if (!r) return;
      if (r.solved) sys(team, `🥚 Clue ${n} solved by ${me.name}.`);
      if (r.won) endGame(team, true);
      toTeam(team, huntState(team, { c: msg.c, p: r.part, n, by: me.name, slot: me.slot, solved: r.solved, won: r.won })); return touchTeam(team);
    }
    case "again": {                                            // after the end: a new game, everybody on their feet, the clues in a new order
      if (team.G.status !== "over") return;
      wipeMessages(team); Object.assign(team, { G: huntNew(HUNT, team.G.round + 1), dead: new Set(), quiet: false, multi: team.members.size > 1 });
      for (const m of team.members.values()) m.downT = 0;
      sys(team, `${me.name} started a new game. Sir Honksalot has escaped again!`); toTeam(team, huntState(team)); return touchTeam(team);
    }
  }
}

// a player's voice: 40 ms of sound at a time as a binary message (see tools/voice/talk.js), passed on to the team as it is, never kept.
// Only its first bytes are ours: the kind (1), and whose it is (the slot, put in here so nobody can speak as somebody else)
const VOICE_MAX = 512;
function onVoice(ws, data) {
  const team = ws.team, me = ws.member;
  if (!team || !me || !Buffer.isBuffer(data) || data.length < 8 || data.length > VOICE_MAX || data[0] !== 1 || !take(ws.voice)) return;
  const out = Buffer.from(data); out[1] = (data[1] & 1) | (me.slot << 4);
  for (const m of team.members.values()) if (m !== me && m.ws?.readyState === 1 && m.ws.bufferedAmount < 65536) m.ws.send(out);      // (late words are worth nothing: a slow line misses some)
}

/* ---------------------------------------------------------------- the game's files */
// only the game itself is served: the page, its assets and the licence; never this folder, the tests or the tools
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json", ".glb": "model/gltf-binary", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".txt": "text/plain; charset=utf-8", ".css": "text/css; charset=utf-8", ".ico": "image/x-icon", ".svg": "image/svg+xml" };
const ZIP = new Set([".html", ".js", ".mjs", ".json", ".txt", ".css", ".svg"]);   // (.glb models are mostly packed images already)
const zipped = new Map();                                      // path -> { mtime, gz }
function allowedPath(rel) {
  if (rel === "factory3d.html" || rel === "index.html" || rel === "favicon.ico") return true;
  return rel.startsWith("assets/") && !rel.split("/").some(p => p.startsWith("."));
}
async function serveFile(req, res) {
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, ""); } catch { res.writeHead(400).end(); return; }
  if (rel === "" || rel === "play") rel = "factory3d.html";
  if (/[\\:\0]/.test(rel)) { res.writeHead(404, { "content-type": "text/plain" }).end("Not found"); return; }   // (on Windows "\" is a folder separator too: assets/x\..\..\server\... would get out of assets)
  rel = path.posix.normalize(rel);
  const file = path.resolve(ROOT, rel), ext = path.extname(file).toLowerCase();
  if (!allowedPath(rel) || (rel.includes("/") && !file.startsWith(path.join(ROOT, "assets") + path.sep)) || !TYPES[ext]) { res.writeHead(404, { "content-type": "text/plain" }).end("Not found"); return; }
  let st; try { st = await stat(file); if (!st.isFile()) throw 0; } catch { res.writeHead(404, { "content-type": "text/plain" }).end("Not found"); return; }
  const etag = `"${st.size.toString(36)}-${st.mtimeMs.toString(36)}"`;
  const head = { "content-type": TYPES[ext], etag, "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "x-frame-options": "SAMEORIGIN", "content-security-policy": "object-src 'none'; base-uri 'none'; frame-ancestors 'self'",
    "cache-control": ext === ".html" ? "no-cache" : "public, max-age=86400" };
  if (req.headers["if-none-match"] === etag) { res.writeHead(304, head).end(); return; }
  if (st.size > 4e6) {                                         // (big files go out in pieces: they never sit in memory whole)
    head["content-length"] = st.size; res.writeHead(200, head);
    if (req.method === "HEAD") return void res.end();
    return void pipeline(createReadStream(file), res, () => {});
  }
  const gz = ZIP.has(ext) && /\bgzip\b/.test(req.headers["accept-encoding"] ?? "");
  let body;
  if (gz) {
    let z = zipped.get(file);
    if (!z || z.mtime !== st.mtimeMs) { z = { mtime: st.mtimeMs, gz: readFile(file).then(b => gzip(b, { level: 6 })) }; zipped.set(file, z); z.gz.catch(() => zipped.delete(file)); }   // (packed once, off the main thread, however many ask at the same time)
    body = await z.gz; head["content-encoding"] = "gzip"; head.vary = "accept-encoding";
  } else body = await readFile(file);
  head["content-length"] = body.length;
  res.writeHead(200, head);
  res.end(req.method === "HEAD" ? undefined : body);
}

const server = http.createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405).end(); return; }
  if (req.url === "/health" || req.url === "/mp/health") {
    let players = 0; for (const t of teams.values()) for (const m of t.members.values()) if (m.ws) players++;
    res.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "no-store" });
    res.end(JSON.stringify({ ok: true, proto: PROTO, teams: teams.size, players, db: DB.ok, max: CFG.teamMax }));
    return;
  }
  serveFile(req, res).catch(err => { log("Serving:", err.message); if (!res.headersSent) res.writeHead(500).end(); });
});

/* ---------------------------------------------------------------- the WebSocket */
const wss = new WebSocketServer({ noServer: true, maxPayload: 8 * 1024, perMessageDeflate: false });
// who is calling: behind the host's proxy (Render) the address is in its headers; run on your own PC those could be made up, so they're ignored
const PROXY = !!process.env.RENDER || process.env.TRUST_PROXY === "1";
const clientIp = req => String((PROXY && (req.headers["cf-connecting-ip"] ?? req.headers["x-forwarded-for"])) || req.socket.remoteAddress || "").split(",")[0].trim();
server.on("upgrade", (req, socket, head) => {
  let url; try { url = new URL(req.url, "http://x"); } catch { socket.destroy(); return; }
  const origin = req.headers.origin ?? "";
  let own = false; try { own = new URL(origin).host === req.headers.host; } catch {}      // (the page this server served itself is always welcome)
  const ip = clientIp(req), many = [...wss.clients].filter(c => c.ip === ip).length >= 24;
  if (url.pathname !== "/ws" || many || (CFG.origins.length && !own && !CFG.origins.includes(origin))) { socket.write("HTTP/1.1 403 Forbidden\r\n\r\n"); socket.destroy(); return; }
  wss.handleUpgrade(req, socket, head, ws => wss.emit("connection", ws, req));
});
wss.on("connection", (ws, req) => {
  ws.ip = clientIp(req);
  ws.rl = bucket(60, 120); ws.chat = bucket(1.2, 5); ws.hits = bucket(25, 40); ws.voice = bucket(28, 40);
  ws.alive = true;
  ws.on("pong", () => { ws.alive = true; });
  ws.on("message", (data, binary) => { if (binary) onVoice(ws, data); else onMessage(ws, data.toString()).catch(err => log("Message:", err.message)); });
  ws.on("close", () => leave(ws, false));
  ws.on("error", () => {});
  send(ws, { t: "hi", proto: PROTO, max: CFG.teamMax, ff: CFG.ff, voice: 1, now: Date.now() });
});
setInterval(() => {                                            // drop connections that stopped answering
  for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); }
}, 20000).unref();

connectDB();
server.listen(CFG.port, () => {
  log(`Hilltop Factory server on http://localhost:${CFG.port}/  (team play at /ws, up to ${CFG.teamMax} per team, friendly fire ${Math.round(CFG.ff * 100)}%)`);
  if (!CFG.mongo) log("No MONGO_URL set: teams and chat live in memory only.");
});
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => { log("Shutting down."); wss.clients.forEach(ws => ws.close(1001)); server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 2000).unref(); });
