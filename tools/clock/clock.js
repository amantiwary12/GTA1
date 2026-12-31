/* ==== TEAMTIME START ==== (made from tools/clock by install.mjs: don't edit it in the page)
   One clock for a whole team. The team server keeps the team's shift c (ms); the hour follows from the server's own time and c, so it's the same
   on every screen: whoever pauses, plays on a slow device, joins late or has a wrong clock. The clouds, the traffic lights and the desert's
   storms follow it too. Skipping time (skipHours) asks the server, and it skips for everybody. Alone, dayHour runs on by itself as before. */
const TEAMTIME = (() => {
  const T = { c: 0, off: null, best: 1e9, at: 0, shared: false }, DAY = DAY_LENGTH * 1000, mod = (a, n) => ((a % n) + n) % n, local = () => performance.now();
  // the server's time (now) heard after a round trip of rtt ms: the quickest answer of the last two minutes counts
  T.heard = (now, rtt) => { if (!Number.isFinite(now) || now <= 0) return; if (T.off === null || rtt <= T.best || local() - T.at > 120000) { T.off = now + Math.min(rtt, 4000) / 2 - local(); T.best = rtt; T.at = local(); } };
  T.now = () => T.off === null ? Date.now() : local() + T.off;
  T.on = () => NET.on; T.sec = () => mod((T.now() + T.c) / 1000, 7200); T.hour = () => mod(T.now() + T.c, DAY) / DAY * 24;
  T.text = () => { const h = T.hour(); return `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor(h % 1 * 60)).padStart(2, "0")}`; };
  T.set = (m, quiet) => { if (!Number.isFinite(m.c)) return; T.shared = true; T.c = m.c; const d = Math.abs(mod(T.hour() - dayHour + 12, 24) - 12); if (d > 0.4 && NET.on) { dayHour = T.hour(); LIFE.reset?.(); if (!quiet) feed(m.by ? `🕐 ${m.by === NET.id ? "You" : NET.members.get(m.by)?.name ?? "A teammate"} skipped time: it's ${T.text()} for the whole team.` : `🕐 It's ${T.text()} for your team.`); } };
  T.tick = dt => NET.on ? T.hour() : (dayHour + dt * 24 / DAY_LENGTH) % 24;
  T.storm = () => { const s = T.sec() % 200; return s < 32 ? -s - 0.01 : 200 - s; };      // (the desert: a storm every 200 s)
  T.drop = () => { T.c = 0; T.off = null; T.best = 1e9; T.shared = false; };
  return T;
})();
// skip some hours: at once when you're alone; in a team the server does it for everybody. True if it happened here and now
function skipHours(h) { if (!NET.on) { dayHour = (dayHour + h) % 24; return true; } if (!TEAMTIME.shared) feed("🕐 Your team shares one clock, and this team server can't skip time yet.", "alert"); else netSend({ t: "clock", add: h }); return false; }
/* ==== TEAMTIME END ==== */
