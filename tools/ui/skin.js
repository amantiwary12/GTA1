/* ==== SKIN START ==== */
/* ---- the small things of the game's look (tools/ui/skin.js; the look itself is skin.css, in the head): buttons click, your cash
   jumps when it grows, and the picture's edge glows red when you're nearly down ---- */
if (!globalThis.process?.versions?.node) {
  document.addEventListener("click", e => { if (audio && e.target.closest?.("#menu button,#teamPanel button,.uiWin button,#gunShop button,#playTop button,#hudDock button")) sfx?.("tap"); }, true);
  // no lessons while you play (the Guide has them): messages that only say which key or button does what aren't shown
  // (answers to something you tried stay: "Land first", "You've arrived"...)
  globalThis.__quiet = (t, kind) => kind !== "alert" && !/^(🎙|🏃|🚶|👥|📋|💬|⚔)|Land first|arrived|Climb above/u.test(t) && (/\b(press|hold|tap|click|hands off|throttle|steers?|the stick)\b|gun shop:/iu.test(t) || /\b[A-Z] (gets|changes|takes|looks|for|to)\b|\([A-Z]( or [A-Z])?\)/u.test(t));
  // what F and G do here: the key and an icon; words only where the icon alone can't say it
  const PI = [[/^(gate|flight|fly to)\b/i, "✈️", 1], [/\blift\b|elevator|\bfloor\b/i, "🛗", 1], [/ladder|climb/i, "🪜"], [/machine gun/i, "🔫"], [/\brob|vault|armoury|\bsafe\b|cash/i, "💰", 1], [/slide/i, "🎢", 1], [/\bbull\b/i, "🐂", 1], [/ride|passenger|seat/i, "💺"], [/close/i, "✕", 1], [/get (in|on|out|off)|drive|hop off|steal|throw|pull|board|fly|let go|enter/i, "⎆"], [/drink/i, "🍸", 1], [/sell|crystal|diamond/i, "💎", 1], [/shop|buy|ticket|guns/i, "🛒", 1], [/search|look/i, "🔍", 1], [/note|clue|read|take/i, "📜", 1], [/talk|ask|speak/i, "💬", 1]];
  let near = null; const actHTML = globalThis.__act = (w, i = 0) => { const words = w.replace(/&nbsp;/g, " ").trim(), q = i === 0 && near?.v ? [0, "⎆"] : PI.find(p => p[0].test(words)); return `${q ? `<span class="pi">${q[1]}</span>` : ""}${!q || q[2] ? `<span>${words}</span>` : ""}`; };      // (the phone's buttons use it too)
  globalThis.__prompt = (t, it) => { near = it; const L = [...t.matchAll(/<kbd>(.*?)<\/kbd>(.*?)(?=(?:\s|&nbsp;)*<kbd>|$)/gs)]; return L.length ? L.map(([, k, w], i) => `<span class="pr" title="${w.replace(/&nbsp;/g, " ").trim().replace(/<[^>]*>|"/g, "")}"><kbd>${k}</kbd>${actHTML(w, i)}</span>`).join("") : t; };
  { const top = document.querySelectorAll("#playTop button"); for (const [i, t, n] of [[0, "⏸", "Pause"], [1, "🗺️", "Map"]]) if (top[i]) { top[i].textContent = t; top[i].title = n; top[i].setAttribute("aria-label", n); } }
  const c = document.getElementById("cash"), ui = document.getElementById("playUI"); let was = null, low = false;
  setInterval(() => { if (GAME.state !== "play") return; const n = PL.cash, l = !PL.dead && PL.hp < PL.max * 0.25; if (was !== null && n > was && c) { c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop"); } was = n; if (l !== low) ui.classList.toggle("hurt", low = l); }, 200);
}
// the dial for whatever isn't a car you drive (updateSpeedo): boats, helicopters, planes, tanks, and what you ride in; aircraft show height and heading
const RD = { d: { drive: {}, gb: null }, at: null, x: 0, z: 0, t: 0, v: 0 };
function rideDial() {
  const u = P.boat || P.heli || P.mil || P.ride; if (!u?.g || u === milChute || (P.ride && P.cockpit)) return RD.at = null;
  const d = RD.d, p = u.g.position, now = clock.elapsedTime; let sp = P.boat ? u.speed : P.heli ? Math.hypot(u.vel.x, u.vel.z) : P.mil ? u.speed : 0;
  if (P.ride) { if (RD.at !== u) Object.assign(RD, { at: u, x: p.x, z: p.z, t: now, v: 0 }); else if (now - RD.t > 0.25) { const w = Math.hypot(p.x - RD.x, p.z - RD.z) / (now - RD.t); RD.v += ((w < 200 ? w : 0) - RD.v) * 0.6; Object.assign(RD, { x: p.x, z: p.z, t: now }); } sp = RD.v; } else RD.at = u;      // (a passenger's speed is how fast the ground goes by)
  const air = u === heli || u.type === "jet" || u.type === "heli", yaw = u.g.rotation.y * 180 / Math.PI, f = u.jet && JSPEC[u.jet];
  d.name = u.name ?? "ride"; d.drive.speed = sp ?? 0; d.damage = Math.min(1, u.dmg ?? u.damage ?? 0); d.lightsOn = !!u.lightsOn; d.max = f ? Math.ceil(f.max * 3.6 * 1.1 / 40) * 40 : air ? 320 : P.ride ? 200 : 120;
  d.gear = P.ride ? "" : f ? `${Math.round((u.thr ?? 0) * 100)}%` : ""; d.rev = f ? u.thr ?? 0 : u === heli ? Math.min(1, u.rpm ?? 0) : u.type === "heli" ? Math.min(1, u.lift ?? 0) : Math.min(1, Math.abs(d.drive.speed) * 3.6 / d.max);
  d.rows = [air ? ["ALT", `${Math.max(0, Math.round(p.y - terrainHeight(p.x, p.z)))} m`] : ["SPEED", `${Math.round(Math.abs(d.drive.speed) * 3.6)} km/h`], ["HEADING", `${String(Math.round(((180 - yaw) % 360 + 360) % 360) % 360).padStart(3, "0")}°`]];
  if (f && !u.ground && u.speed < f.stall) d.rows[1] = ["⚠ STALL", "!!!"]; else if ((u === heli && u.rpm < 0.82) || (u.type === "heli" && u.lift < 0.75)) d.rows[1] = ["ROTOR", "starting"]; else if (!air && P.mil && u.weapon) d.rows[0] = ["GUN", u.cool > 0.3 ? "loading" : "ready"];
  return d;
}
/* ==== SKIN END ==== */
