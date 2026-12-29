/* ==== CITYLIFE START ==== (made from tools/life/life.js by tools/life/install.mjs: don't edit it here)
   The cities' people have a day of their own: asleep at home, off to work in the morning along the pavements, a shop or a café after
   work, home, bed. (dayHour is the clock; LIFE.sync puts everybody where the clock says when you arrive.) And the business offices: a
   manager, a safe, desks to go through, a silent alarm, the police. */
const LIFE = (() => {
  const cities = new Map(), wrapH = h => ((h % 24) + 24) % 24, day = f => f.life, rndOf = f => f.i * 0.618 + (f.t0 ?? 0), frac = x => x - Math.floor(x);
  // ---- the streets of a city as a graph, and the pavement beside them ----
  function graph(O) {
    const N = [], id = new Map(), node = (x, z) => { const k = Math.round(x) + "," + Math.round(z); let i = id.get(k); if (i === undefined) { i = N.length; id.set(k, i); N.push({ x, z, e: [] }); } return i; };
    for (const L of CITIES.lines) { if (L.sky || !L.some(p => Math.abs(p[0] - O.x) < O.hx + 40 && Math.abs(p[1] - O.z) < O.hz + 40)) continue; for (let i = 1; i < L.length; i++) { const a = node(...L[i - 1]), b = node(...L[i]); if (a !== b) { N[a].e.push(b); N[b].e.push(a); } } }
    return N;
  }
  const onto = (N, x, z) => { let best = null, bd = 1e9; N.forEach((n, a) => { for (const b of n.e) if (b > a) { const m = N[b], dx = m.x - n.x, dz = m.z - n.z, l2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - n.x) * dx + (z - n.z) * dz) / l2)), px = n.x + dx * t, pz = n.z + dz * t, d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; best = { a, b, x: px, z: pz }; } } }); return best; };
  function walkWay(C, A, B) {
    const N = C.N, p = onto(N, A.a[0], A.a[2]), q = onto(N, B.a[0], B.a[2]), door = D => [D.a[0], D.a[2]]; if (!p || !q) return [door(A), door(B)];
    let mid = []; if (!(p.a === q.a && p.b === q.b)) { const dist = N.map(() => 1e9), from = N.map(() => -1), open = new Set(), H = (a, b) => Math.hypot(a.x - b.x, a.z - b.z); for (const s of [p.a, p.b]) { dist[s] = H(N[s], p); open.add(s); }
      while (open.size) { let u = -1; for (const o of open) if (u < 0 || dist[o] < dist[u]) u = o; open.delete(u); if (u === q.a && dist[q.b] <= dist[u] || u === q.b && dist[q.a] <= dist[u]) break; for (const v of N[u].e) { const d = dist[u] + H(N[u], N[v]); if (d < dist[v]) { dist[v] = d; from[v] = u; open.add(v); } } }
      let e = dist[q.a] + H(N[q.a], q) < dist[q.b] + H(N[q.b], q) ? q.a : q.b; if (dist[e] < 1e9) for (; e >= 0; e = from[e]) mid.unshift([N[e].x, N[e].z]); }
    const P = [[p.x, p.z], ...mid, [q.x, q.z]].filter((r, i, L) => !i || Math.hypot(r[0] - L[i - 1][0], r[1] - L[i - 1][1]) > 0.5); if (P.length < 2) return [door(A), door(B)];
    const d0 = [P[1][0] - P[0][0], P[1][1] - P[0][1]], side = (A.a[0] - p.x) * -d0[1] + (A.a[2] - p.z) * d0[0] > 0 ? 1 : -1, off = 7.4 * side, out = [];
    for (let i = 0; i < P.length; i++) { const u = i ? [P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]] : null, v = i < P.length - 1 ? [P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]] : null, n = w => { const l = Math.hypot(...w) || 1; return [-w[1] / l, w[0] / l]; }, a = n(u ?? v), b = n(v ?? u), dot = a[0] * b[0] + a[1] * b[1], k = off / Math.max(0.35, 1 + dot); out.push([P[i][0] + (a[0] + b[0]) * k, P[i][1] + (a[1] + b[1]) * k]); }
    return [door(A), ...out, door(B)];
  }
  // ---- who lives where ----
  function setup(O) {
    const D = CITIES.doors.filter(d => d.o === O.key), C = { O, D, N: graph(O), beds: new Map(), seats: new Map(), folk: [], visit: 1 }; cities.set(O.key, C); const homes = D.filter(d => d.kind === "home" || d.kind === "lobby"), jobs = D.filter(d => d.kind !== "home"), fun = D.filter(d => d.kind === "shop" || d.kind === "cafe"); if (!homes.length || !jobs.length) return C;
    const by = (L, x, z, r, k) => { const s = L.map(d => ({ d, q: Math.hypot(d.a[0] - x, d.a[2] - z) })).sort((a, b) => a.q - b.q), n = Math.max(1, s.filter(o => o.q < r).length); return s[Math.floor(frac(k) * n)].d; };
    const slots = []; for (let k = 0; k < 7; k++) for (const d of jobs) if (d.desks?.length > k) slots.push(d);      // (the offices get their people first)
    let n = 0; for (const f of townFolk) { if (f.town !== O || f.job !== "stroll" || f.boss || f.guest || n++ % 10 >= 7) continue; const g = f.p.g.position, r = frac(n * 0.618), H = by(homes, g.x, g.z, 90, r), q = n % 5 < 3 ? slots.findIndex(d => Math.hypot(d.a[0] - H.a[0], d.a[2] - H.a[2]) < 150) : -1, J = (q >= 0 ? slots.splice(q, 1)[0] : null) ?? by(jobs.filter(d => d !== H), H.a[0], H.a[2], 85, r * 7.3), S = by((fun.length ? fun : jobs).filter(d => d !== J), J.a[0], J.a[2], 80, r * 3.7);
      f.life = { n, H, J, S, rise: 5.8 + r * 1.6, off: 16.2 + frac(r * 5) * 2, eve: 19.3 + frac(r * 9) * 1.4, bed: 21.6 + frac(r * 3) * 1.6, st: null, sp: 1.55 + frac(r * 11) * 0.5 };
      if (H.bed && !C.beds.has(H)) { C.beds.set(H, f); f.life.bedAt = H.bed; } if (J.desks) { const k = C.seats.get(J) ?? 0; if (k < Math.min(8, J.desks.length)) { C.seats.set(J, k + 1); const m = J.desks.length, st = m > 24 ? 5 : m > 8 ? 3 : 1; f.life.desk = J.desks[(m - 1 - k * st % m + m) % m]; } } C.folk.push(f); }
    return C;
  }
  const want = L => { const h = dayHour; return h < L.rise || h >= L.bed ? "sleep" : h < L.off ? "work" : h < L.eve ? "shop" : "home"; }, place = (L, st) => st === "work" ? L.J : st === "shop" ? L.S : L.H;
  const sit = (p, on) => { if (on && !p.sat) { seatPerson(p); legsTo(p, 0.5); unseen(p.g); p.sat = [p.knees, p.shoulders, p.elbows]; } [p.knees, p.shoulders, p.elbows] = on ? p.sat : []; };      // (the stand-in itself is never drawn)
  const lying = f => { const L = f.life, g = f.p.g; if (f.p.knees) sit(f.p, false); if (!L.lies) return; L.lies = false; f.p.asleep = false; g.rotation.set(0, 0, 0); };
  function settle(f, st) {      // in the place: in bed, at the desk, or out of sight upstairs
    const L = f.life, g = f.p.g, D = place(L, st); lying(f); L.st = st; L.path = null; L.hid = true; g.position.set(...D.mid);
    if (st === "sleep" && L.bedAt) { L.hid = false; L.lies = true; g.position.set(...L.bedAt); g.rotation.order = "YXZ"; g.rotation.set(-Math.PI / 2, D.r, 0); f.p.asleep = true; for (const k of [...(f.p.legs ?? []), ...(f.p.arms ?? [])]) k.rotation.x = 0; }
    else if (st === "work" && L.desk) { L.hid = false; sit(f.p, true); g.position.set(L.desk[0], L.desk[1] - 0.34, L.desk[2]); g.rotation.set(0, D.r + Math.PI, 0); } }
  function step(f, dt, onFoot) {
    const O = f.town; if (!O.hx) return false; const C = cities.get(O.key) ?? setup(O); if (f.boss) return boss(f, dt); if (f.guest) return guest(f, dt); const L = f.life; if (!L) return false; const g = f.p.g;
    if (L.seen !== C.visit) { L.seen = C.visit; const w = want(L); settle(f, w); const h = dayHour, late = w === "work" ? h - L.rise : w === "shop" ? h - L.off : w === "home" ? h - L.eve : 9; if (late < 2.2 && late >= 0) { go(C, f, w, w === "work" ? "sleep" : w === "shop" ? "work" : "shop"); let left = late / 24 * DAY_LENGTH * L.sp; while (L.path && left > 0) { const [x, z] = L.path[L.i], d = Math.hypot(x - g.position.x, z - g.position.z); if (d > left) { g.position.x += (x - g.position.x) * left / d; g.position.z += (z - g.position.z) * left / d; break; } left -= d; g.position.x = x; g.position.z = z; if (++L.i >= L.path.length) settle(f, w); } } }
    if (f.scared > 0) { f.scared -= dt; if (!L.path) { for (const a of f.p.shoulders ?? f.p.arms) a.rotation.set(-2.9, 0, 0); for (const e of f.p.elbows ?? []) e.rotation.set(0, 0, 0); return true; } }
    if (!L.path) { const w = want(L); if (w !== L.st) { if (place(L, w) === place(L, L.st)) settle(f, w); else if ((C.busy = (C.busy ?? 0) - 1) < 0) { C.busy = 2; go(C, f, w, L.st); } } if (L.st === "work" && L.desk) { for (const k of [0, 1]) { const s = f.p.shoulders?.[k], e = f.p.elbows?.[k]; if (s) { s.rotation.set(-1.03, 0, 0); e.rotation.set(-0.5 + Math.sin(f.t * 9 + k * 2) * 0.05, 0, 0); } }      // (typing)
      } return true; }
    const [tx, tz] = L.path[L.i], dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz); let sp = L.sp * (f.scared > 0 ? 2.4 : 1); if (onFoot && Math.hypot(P.root.position.x - g.position.x, P.root.position.z - g.position.z) < 1.1) sp = 0;
    if (d < 0.5) { if (++L.i >= L.path.length) { settle(f, L.to); return true; } } else { const k = Math.min(1, sp * dt / d); g.position.x += dx * k; g.position.z += dz * k; g.rotation.set(0, Math.atan2(dx, dz), 0); }
    clearOfVehicles(g.position, dx / (d || 1), dz / (d || 1), 0.3); const e = onto2(C, g.position); g.position.y = O.y + (e < 5.4 ? 0.05 : 0.15); walkPose(f.p, f.t, sp); return true;
  }
  const onto2 = (C, p) => { let m = 99; for (const G of CITIES.grids ?? []) if (G.key === C.O.key) { for (const u of G.us) m = Math.min(m, Math.abs(p.x - u)); for (const v of G.vs) m = Math.min(m, Math.abs(p.z - v)); } return m; };
  function go(C, f, w, was) { const L = f.life, A = place(L, was), B = place(L, w); lying(f); L.path = walkWay(C, A, B); let len = 0; for (let i = 1; i < L.path.length; i++) len += Math.hypot(L.path[i][0] - L.path[i - 1][0], L.path[i][1] - L.path[i - 1][1]); L.sp = Math.max(1.5, Math.min(2.9, len / 62)); L.i = 1;      // (an hour is 30 s: a long way is walked briskly)
    L.to = w; L.hid = false; f.p.g.position.set(A.a[0], C.O.y + 0.15, A.a[2]); f.p.g.rotation.set(0, 0, 0); }
  const inside = f => (f.life && f.life.hid) || (f.boss && !open()) || (f.guest && !f.seat);
  // guests in the cafés near you (a few people who take the tables of whichever café you come by)
  const GUESTS = Array.from({ length: 12 }, (_, i) => { const p = makePerson(folkGroup, { shirt: [0x8a4b3b, 0x3b5f8a, 0x6a7a3f, 0xb09a5a, 0x5a3f6a, 0xd8d2c4][i % 6], hardHat: false }); p.g.visible = false; const f = { p, town: OUTER[0], job: "stroll", guest: true, seat: null, path: [[0, 0]], wp: 0, sp: 0, t: i * 1.7, i: 0 }; townFolk.push(f); return f; }), CAFES = CITIES.doors.filter(d => d.seats?.length); let guestT = 0;
  function guest(f, dt) { const s = f.p.shoulders, e = f.p.elbows, k = f.t % 9; if (!s) return true; if (f.scared > 0) f.scared -= dt; const up = f.scared > 0 ? 1 : Math.max(0, Math.min(1, k < 4 ? (k - 2.6) * 2.5 : (5.2 - k) * 2.5)); s[0].rotation.set(f.scared > 0 ? -2.9 : -1.03, 0, 0); e[0].rotation.set(f.scared > 0 ? 0 : -0.4, 0, 0); s[1].rotation.set(f.scared > 0 ? -2.9 : -1.03 - up * 0.1, 0, 0); e[1].rotation.set(f.scared > 0 ? 0 : -0.4 - up * 1.5, 0, 0); return true; }      // (a sip now and then)
  function guests(p) {
    const h = dayHour, want = [], up = FLOORS.cur; if (up) { const n = up.K.name === "Offices" || up.K.name === "Meeting rooms" ? (h > 8 && h < 19 ? 9 : 1) : up.K.name === "Flats" || up.K.name === "Upstairs" ? 1 : 8, S = up.seats; for (let i = 0; i < Math.min(n, S.length); i++) want.push({ d: { o: OUTER[0].key }, s: S[Math.floor(i * S.length / Math.min(n, S.length))] }); } else if (h >= 7.5 && h < 22.5) { const C = CAFES.map(d => ({ d, q: Math.hypot(d.mid[0] - p.x, d.mid[2] - p.z) })).filter(o => o.q < 70).sort((a, b) => a.q - b.q).slice(0, 3); for (const { d } of C) { const S = d.seats, n = Math.min(4, Math.ceil(S.length / 2)), a = Math.round(Math.abs(d.a[0] * 7 + d.a[2] * 3)); for (let i = 0; i < n; i++) want.push({ d, s: S[(a + i * (S.length > 8 ? 5 : 1)) % S.length] }); } }
    const L = [...new Map(want.map(w => [w.s, w])).values()]; for (const f of GUESTS) if (f.seat && !L.some(w => w.s === f.seat)) { f.seat = null; f.p.g.visible = false; }
    for (const w of L) if (!GUESTS.some(f => f.seat === w.s)) { const f = GUESTS.find(f => !f.seat && !f.dead); if (!f) break; f.seat = w.s; f.town = OUTER.find(o => o.key === w.d.o); sit(f.p, true); f.p.g.position.set(w.s[0], w.s[1] - 0.4, w.s[2]); f.p.g.rotation.set(0, w.s[3], 0); }
  }
  // ---- the business offices ----
  const open = () => dayHour >= 7.5 && dayHour < 19, OFFICES = CITIES.doors.filter(d => d.safe).map((D, i) => ({ D, i, phase: 0, cool: 0, alarm: -1, bell: 0, searched: new Set(), near: 99 }));
  for (const F of OFFICES) { const O = OUTER.find(o => o.key === F.D.o), p = makePerson(folkGroup, { shirt: [0x2b2f3a, 0x39424f, 0x4a3b34][F.i % 3], hardHat: false }); p.g.position.set(...F.D.boss); p.g.rotation.y = F.D.r; p.g.visible = false; F.boss = { p, town: O, job: "stroll", boss: F, path: [[F.D.boss[0], F.D.boss[2]]], wp: 0, sp: 0, t: F.i, i: 0 }; townFolk.push(F.boss); CITIES.icons.push([F.D.b[0], F.D.b[2], "💼", "Business office"]); }
  function boss(f, dt) { const F = f.boss, g = f.p.g; const at = F.phase >= 1 ? [F.D.safe[0] - Math.cos(F.D.r) * 1.0, F.D.safe[1], F.D.safe[2] + Math.sin(F.D.r) * 1.0] : F.D.boss, dx = at[0] - g.position.x, dz = at[2] - g.position.z, d = Math.hypot(dx, dz); if (d > 0.1) { const k = Math.min(1, 1.4 * dt / d); g.position.x += dx * k; g.position.z += dz * k; } g.position.y = F.D.boss[1]; g.rotation.y = F.phase === 1 ? F.D.r + Math.PI : F.D.r; for (const a of f.p.arms) a.rotation.x = F.phase === 1 ? -1.2 : F.phase === 2 || f.scared > 0 ? -2.9 : -0.25 + Math.sin(f.t * 0.8) * 0.06; return true; }
  const J = { F: null, what: null, t: 0, dur: 1, at: null, sound: 0 }, near = (q, p, r) => Math.hypot(q[0] - p.x, q[2] - p.z) < r && Math.abs(q[1] - p.y) < 1.6, stop = () => { J.F = J.what = null; robEl.style.display = "none"; };
  const start = (F, what, dur, text) => { Object.assign(J, { F, what, dur, t: 0, at: P.root.position.clone() }); if (text) feed(text, "alert"); };
  const staff = (F, s) => { const C = cities.get(F.D.o); F.boss.scared = s; for (const f of C?.folk ?? []) if (f.life.st === "work" && f.life.J === F.D) f.scared = s; }, bossUp = F => open() && !F.boss.dead && F.boss.p.g.visible;
  const ring = (F, s) => { if (F.alarm < 0 && F.bell <= 0) F.alarm = s; };
  function interaction(p) {
    if (!onFootNow() || J.F) return null; for (const F of OFFICES) { if (F.near > 34) continue; const D = F.D, gun = armed();
      if (F.phase === 0 && F.cool <= 0 && gun && bossUp(F)) { const b = F.boss.p.g.position; if (Math.hypot(b.x - p.x, b.z - p.z) < 5) return { label: "Rob the office", act: () => { F.phase = 1; F.t = 0; staff(F, 90); VOICE.say("office", F.boss.p.g.position, F.boss.p.g.id, 2); ring(F, 9 + Math.random() * 9); start(F, "code", 5, "💼 \"Hands up! Open the safe!\" Stay close while the manager puts in the code…"); } }; }
      if (near(D.safe, p, 1.9)) { if (F.cool > 0) return { label: "The safe (emptied)", act: () => feed("🔒 The safe is empty. They bring new money in about ten minutes.") };
        if (F.phase === 2) return { label: "Empty the safe", act: () => start(F, "safe", 6, "💼 The safe is open. Fill the bag!") };
        if (bossUp(F) && !gun) return { label: "The safe (the manager is watching)", act: () => feed("💼 \"Can I help you? That's private.\" You need a gun in your hand, or come back at night.") };
        return { label: "Crack the safe", act: () => { ring(F, bossUp(F) ? 6 : 13); staff(F, 60); start(F, "crack", 20, "🔧 No code: you have to drill the lock. The motion alarm will go off soon…"); } }; }
      if (F.phase > 0 || !open()) { const k = D.desks.findIndex((q, i) => i < 6 && !F.searched.has(i) && near(q, p, 1.15)); if (k >= 0) return { label: "Search the desk", act: () => { if (!open()) ring(F, 13); start(F, "desk" + k, 1.8); } }; } }
    return null;
  }
  function update(dt) {
    if ((guestT -= dt) <= 0) { guestT = 0.8; guests(P.active ? P.root.position : camera.position); }
    if (CITIES.sig) CITIES.sig.value = (CITIES.sig.value + dt) % 260;      // (the traffic lights' clock)
    const p = P.active ? P.root.position : camera.position; for (const C of cities.values()) { if (C.O.near && !C.was) C.visit = (C.visit ?? 0) + 1; C.was = C.O.near; }
    for (const F of OFFICES) { F.near = Math.hypot(F.D.mid[0] - p.x, F.D.mid[2] - p.z); if (F.cool > 0 && (F.cool -= dt) <= 0) { F.searched.clear(); F.phase = 0; }
      if (F.alarm >= 0 && (F.alarm -= dt) < 0) { F.alarm = -1; F.bell = 45; if (F.near < 120) { feed("🚨 The office alarm! The police are on their way.", "alert"); crime(2, "robbing an office"); } }
      if (F.bell > 0) { F.bell -= dt; if ((F.snd = (F.snd ?? 0) - dt) <= 0) { F.snd = 0.28; vTone({ x: F.D.b[0], y: F.D.b[1] + 3, z: F.D.b[2] }, "square", 1480, 1420, 0.16, 0.16, 1500); } }
      if (F.phase > 0 && F.cool <= 0 && F.near > 45 && J.F !== F) { F.phase = 0; staff(F, 0); } }
    const F = J.F; if (!F) return; if (!onFootNow() || PL.hp <= 0 || P.root.position.distanceTo(J.at) > 2.6) { if (J.what === "code") F.phase = 0; stop(); feed("🏃 You moved away before it was done.", "alert"); return; }
    if (J.what === "code" && !bossUp(F)) { stop(); feed("💼 Nobody left who knows the code. You'll have to drill the safe.", "alert"); return; }
    J.t += dt; const safe = J.what === "safe", crack = J.what === "crack", code = J.what === "code"; robEl.style.display = "block"; robEl.innerHTML = `${code ? "💼 The manager opens the safe" : safe ? "💰 Emptying the safe" : crack ? "🔧 Drilling the safe" : "🗄️ Searching the desk"}<div><i style="width:${Math.min(100, J.t / J.dur * 100).toFixed(0)}%"></i></div>`;
    if ((crack || code) && (J.sound -= dt) <= 0) { J.sound = crack ? 0.12 : 0.45; vTone(P.root.position, crack ? "sawtooth" : "sine", crack ? 210 : 1250, crack ? 190 : 1250, crack ? 0.13 : 0.08, crack ? 0.1 : 0.12, crack ? 700 : 1250); }
    if (J.t < J.dur) return; const what = J.what; stop();
    if (what === "code" || what === "crack") { F.phase = 2; feed("💼 The safe is open! Take the money.", "ok"); }
    else if (what === "safe") { F.cool = 600; F.phase = 2; const big = F.D.o === "meridian" || F.D.o === "downtown"; addCash(Math.round((big ? 5200 : 3000) / 10 + Math.random() * (big ? 620 : 380)) * 10, "from the office safe"); ring(F, 1.5); crime(F.bell > 0 ? 3 : 2, "robbing an office"); feed("🏃 Get out before the police arrive!", "alert"); }
    else { F.searched.add(+what.slice(4)); const n = Math.random(); if (n < 0.2) feed("🗄️ Only paper and a cold coffee."); else addCash(20 + Math.floor(n * 23) * 10, n > 0.75 ? "for a laptop from the desk" : "from the desk drawer"); }
  }
  const reset = () => { stop(); for (const F of OFFICES) { F.phase = 0; F.cool = 0; F.alarm = -1; F.bell = 0; F.searched.clear(); F.boss.scared = 0; } for (const C of cities.values()) C.visit = (C.visit ?? 0) + 1; };
  return { GUESTS, CAFES, step, inside, interaction, update, reset, OFFICES, cities, setup, J, walkWay, want };
})();
/* ==== CITYLIFE END ==== */
