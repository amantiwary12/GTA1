/* ---- THE GREAT GOOSE CHASE: 40 silly clues all over the world, alone or as a team; going down in a team game is for good ----
   Made from tools/hunt/clues.mjs + hunt.js and server/hunt-rules.mjs by `node tools/hunt/build.mjs`: edit those, not this copy.
   HUNT.G is the game (hunt-rules.mjs). Alone the page runs the rules itself and keeps the game in localStorage; in a team the
   server does and sends G to everybody ("hunt" messages), so all share one hunt. The story (Q) rests while HUNT is the one played. */
Object.assign(HUNT, { list: HUNT_DATA, meta: HUNT_DATA.map(c => ({ p: c.parts.length, seq: c.seq, win: c.win })), tick: 0, st: {}, places: {}, eggs: [], hints: {}, shown: {}, sent: {}, sig: "", did: null, open: false,
  key: "goose-chase", pid: null, dead: new Set(), multi: false, note: null, over: false });
const SPEC = { on: false, id: null, body: { x: 0, y: 0, z: 0 }, yaw: 0, dist: 6 };
const huntTeam = () => NET.on && !!NET.code, huntOn = () => HUNT.track === "hunt" || huntTeam();
const huntMates = () => [...NET.members.values()].filter(m => m.online && !HUNT.dead.has(m.id));          // teammates still standing
const huntWidth = () => (huntTeam() ? Math.max(1, HUNT.alive ?? 1) : 1), huntOpenNow = () => huntOpen(HUNT.G, huntWidth());
const huntPay = n => 250 + n * 25;
{ let id = netLoad(LS, "hilltop.pid"); if (!id) { id = Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 8)).join(""); netStore(LS, "hilltop.pid", id); } HUNT.pid = id; }
function huntSave() { if (!huntTeam() && HUNT.G) netStore(LS, HUNT.key, { G: HUNT.G, hints: HUNT.hints, shown: HUNT.shown }); }
function huntFresh() { HUNT.G = huntNew(HUNT.meta); Object.assign(HUNT, { st: {}, places: {}, hints: {}, shown: {}, sent: {}, over: false, sig: "" }); GOOSE.at = null; huntSave(); }
function huntReset() { if (!huntTeam()) { huntFresh(); huntDraw(); } }                                    // (a new game from the menu)
function huntTrack(k) { HUNT.track = k; netStore(LS, "hilltop.track", k); HUNT.sig = ""; questDraw(); }
// ---- where a clue is (each player finds their own egg; solving counts for everybody) ----
function huntPlace(key, slot) {
  const [k, kind, n] = key.split(":");
  if (k === "W") { const a = WORLD.houses.filter(h => h.kind === kind), h = a[+n % a.length]; return V(h.x, terrainHeight(h.x, h.z), h.z); }
  if (k === "H") { const a = WORLD.herds.filter(h => h.kind === kind), h = a[+n % a.length]; return V(h.x, terrainHeight(h.x, h.z), h.z); }
  if (k === "near") { const p = playerPos(); let b = null, bd = Infinity; for (const a of animals) if (a.kind === kind) { const q = a.g.getWorldPosition(V(0, 0, 0)), d = q.distanceTo(p); if (d < bd) { bd = d; b = q; } } return b; }
  return slot && HUNT.places[slot] ? HUNT.places[slot] : questPlace(key);
}
function huntEgg(slot, arg) { return HUNT.places[slot] ??= (() => { const p = huntPlace(arg.split("|")[0]); return questFree(p); })(); }
const huntCond = arg => Object.fromEntries(arg.split("|").slice(1).map(c => c.split("=")));
function huntMet(arg, c) {                                                      // every condition of a part (questMet knows the older ones)
  const p = playerPos(), key = arg.split("|")[0], v = P.vehicle;
  if (c.still && PL.vel.length() > 0.25) return false;
  if (c.rev && !(v && (v.drive?.speed ?? 0) * 3.6 < -c.rev)) return false;
  if (c.minstars && WANT.level < +c.minstars) return false;
  if (c.by && !questRide().tag.toLowerCase().includes(c.by)) return false;
  if (c.kmh && (P.ride ? Math.hypot(PL.vel.x, PL.vel.z) * 3.6 : questRide().kmh) < +c.kmh) return false;
  if (!key) return true;
  const at = huntPlace(key), r = +(c.r ?? 20);
  if (!at || Math.hypot(p.x - at.x, p.z - at.z) > r) return false;
  if (c.team && huntTeam() && huntMates().some(m => !m.cur || Math.hypot(m.cur.x - at.x, m.cur.z - at.z) > +c.team + 6)) return false;
  return !(c.h && !questHour(c.h)) && !(c.up && p.y - terrainHeight(p.x, p.z) < +c.up) && !(c.stars && WANT.level > +c.stars);
}
// ---- somebody did a part: alone the rules run here, in a team the server is told ----
function huntDo(c, p) {
  const k = c + ":" + p, now = performance.now();
  if (PL.dead || now - (HUNT.sent[k] ?? -1e9) < 2500) return;
  HUNT.sent[k] = now;
  if (huntTeam()) { netSend({ t: "part", c, p }); return; }
  const me = { name: netLoad(LS, "hilltop.name") || "you", slot: 0 }, n = huntNumber(HUNT.G, c), r = huntPart(HUNT.G, HUNT.meta, c, p, me, 1);
  if (!r) return;
  huntSave(); huntEvent({ c, p, n, by: me.name, slot: 0, solved: r.solved, won: r.won });
}
function huntEvent(e) {
  const q = HUNT.list[e.c]; if (!q) return;
  if (!e.solved) { feed(`🥚 ${e.by} did "${q.parts[e.p]?.[2] ?? q.t}" (clue ${e.n}).`, "ok"); sfx("tap"); }
  else {
    const left = HUNT.list.length - Object.keys(HUNT.G.done).length, pay = huntPay(e.n);
    addCash(pay, `for clue ${e.n}`); huntAnnounce(e, left);
    if (HUNT.wp === e.c) { setWaypoint(null); HUNT.wp = null; }
  }
  HUNT.sig = ""; huntDraw();
}
// the server's word on the hunt
function huntNet(m) {
  const g = m.g, was = HUNT.G, fresh = !was || was.round !== g.round || HUNT.code !== NET.code;
  if (fresh) Object.assign(HUNT, { st: {}, places: {}, hints: {}, shown: {}, sent: {}, note: null }), GOOSE.at = null;
  HUNT.code = NET.code; HUNT.G = g; HUNT.multi = !!m.multi; HUNT.alive = m.alive; HUNT.dead = new Set(m.dead ?? []);
  if (m.ev) huntEvent(m.ev);
  if (fresh && was && P.active && (SPEC.on || PL.dead || HUNT.over)) huntRevive();                        // (a new game: everybody's back on their feet)
  HUNT.over = g.status === "over"; huntOverDraw(m); HUNT.sig = ""; huntDraw();
}
function huntLeft() {                                                           // you left the team: your own hunt is back
  specStop(); HUNT.dead.clear(); HUNT.multi = HUNT.over = false; HUNT.code = ""; HUI.over.style.display = "none"; huntLoad(); if (PL.dead) huntRevive(); huntDraw();
}
function huntLoad() { try { const s = JSON.parse(netLoad(LS, HUNT.key) ?? "null"); if (s?.G?.order?.length === HUNT.list.length) { Object.assign(HUNT, { G: s.G, hints: s.hints ?? {}, shown: s.shown ?? {}, st: {}, places: {}, sent: {}, sig: "" }); return; } } catch {} huntFresh(); }
// ---- "Clue 12, solved by Maya": the banner at the top, the sign in the sky and the voice ----
const QUIPS = ["The goose is furious.", "Somewhere, a goose just swore.", "Honk honk.", "Even the pigs are impressed.", "That was almost clever.", "He never saw it coming.", "Please stop dancing."];
const SIGN = (() => {
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 320;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false })); sp.renderOrder = 50; sp.visible = false; scene.add(sp);
  const N = 140, g = new THREE.BufferGeometry(), col = new Float32Array(N * 3), cc = new THREE.Color(); for (let i = 0; i < N; i++) cc.setHSL(i / N, 0.95, 0.6).toArray(col, i * 3);
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.55, vertexColors: true, transparent: true, depthTest: false, depthWrite: false, fog: false })); pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 49; scene.add(pts);
  return { cv, tex, sp, pts, v: Array.from({ length: N }, () => V(0, 0, 0)), t: 0, off: V(0, 0, 0), queue: [] };
})();
function huntSay(text) {
  if (!SPEECH) return sfx("clear");
  try { const u = new SpeechSynthesisUtterance(text.replace(/[^\p{L}\p{N}\s.,!?']/gu, " ")), v = phoneVoice(1); if (v) { u.voice = v; u.lang = v.lang; } u.rate = 1; u.pitch = 1.1; u.volume = Math.max(0, Math.min(1, HELP.vol ?? 1)); SPEECH.resume?.(); SPEECH.speak(u); } catch {}
}
function huntAnnounce(e, left) {
  sfx("clear"); SIGN.queue.push({ a: `CLUE ${e.n} SOLVED`, b: `by ${e.by}`, c: NET_COLORS[(e.slot ?? 0) % NET_COLORS.length], q: HUNT.list[e.c].t });
  huntSay(`Clue number ${e.n}, solved by ${e.by}! ${left ? `${left} to go.` : "That was the last one!"} ${QUIPS[(e.n * 5) % QUIPS.length]}`);
}
function signShow(m) {
  const S = SIGN, x = S.cv.getContext("2d"), fit = (t, y, px, col) => { let f = px; do { x.font = `900 ${f}px system-ui,sans-serif`; f -= 6; } while (f > 30 && x.measureText?.(t)?.width > 960); x.lineWidth = 16; x.strokeText(t, 512, y); x.fillStyle = col; x.fillText(t, 512, y); };
  x.clearRect(0, 0, 1024, 320); x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.strokeStyle = "rgba(10,8,20,.85)"; fit(m.a, 90, 124, "#ffd23a"); fit(m.b, 228, 104, m.c); S.tex.needsUpdate = true;
  S.t = 7; camera.getWorldDirection(S.off); const up = Math.max(-0.2, Math.min(0.5, Math.asin(S.off.y) + 0.13)); S.off.y = 0; S.off.normalize().multiplyScalar(38); S.off.y = 38 * Math.tan(up);      // (in the air ahead of you, just under the banner)
  for (const v of S.v) v.set((Math.random() - 0.5) * 22, Math.random() * 13 + 2, (Math.random() - 0.5) * 8); S.pts.geometry.attributes.position.array.fill(0);
  HUI.top.textContent = ""; const a = HUI.el("b", HUI.top, "", `🥚 ${m.a}`), b = HUI.el("span", HUI.top, "", ` ${m.b}`); a.style.color = "#ffd23a"; b.style.color = m.c; HUI.el("small", HUI.top, "", `"${m.q}"`); HUI.top.className = "on";
}
function updateSign(dt) {
  const S = SIGN; if (S.t <= 0) { if (S.queue.length && P.active) signShow(S.queue.shift()); return; }
  S.t -= dt; const on = S.t > 0, age = 7 - S.t, k = Math.min(1, age * 3) * Math.min(1, S.t * 2); S.sp.visible = S.pts.visible = on; if (!on) { HUI.top.className = ""; return; }
  S.sp.position.copy(camera.position).add(S.off); S.sp.position.y += Math.sin(age * 2) * 0.4; const w = 31 * (1 + 0.25 * Math.max(0, 1 - age * 3)); S.sp.scale.set(w * k + 0.01, w * 0.3125 * k + 0.01, 1);
  S.pts.position.copy(S.sp.position); S.pts.material.opacity = Math.min(1, S.t * 0.5); const a = S.pts.geometry.attributes.position; S.v.forEach((v, i) => { v.y -= 7 * dt; a.setXYZ(i, a.getX(i) + v.x * dt, a.getY(i) + v.y * dt, a.getZ(i) + v.z * dt); }); a.needsUpdate = true;
}
// ---- Sir Honksalot (the last clue) and his eggs ----
const GOOSE = { at: null, yaw: 0, t: 0, rest: 0, g: null };
{
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc62e, metalness: 0.65, roughness: 0.28, emissive: 0x9a5a00, emissiveIntensity: 0.5 }), beak = std(0xff7a1a), dark = std(0x141414), g = GOOSE.g = new THREE.Group();
  const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, m = gold, up = g) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; up.add(o); return o; };
  ball(0.3, 0, 0.52, 0, 0.85, 0.85, 1.35); ball(0.12, 0, 0.62, -0.42, 1, 0.6, 1.5); const neck = GOOSE.neck = new THREE.Group(); neck.position.set(0, 0.62, 0.3); g.add(neck);
  const nk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.5, 12), gold); nk.position.y = 0.24; neck.add(nk); ball(0.11, 0, 0.52, 0.04, 1, 1, 1.15, gold, neck); const bk = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 10).rotateX(Math.PI / 2), beak); bk.position.set(0, 0.5, 0.21); neck.add(bk);
  for (const s of [-1, 1]) ball(0.018, s * 0.08, 0.56, 0.11, 1, 1, 1, dark, neck); const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 14), dark); hat.position.set(0, 0.67, 0.02); neck.add(hat); const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.015, 16), dark); brim.position.set(0, 0.62, 0.02); neck.add(brim);
  GOOSE.wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * 0.22, 0.6, 0.05); ball(0.2, s * 0.05, -0.04, -0.08, 0.3, 0.75, 1.5, gold, w); g.add(w); return w; });
  GOOSE.legs = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(s * 0.1, 0.3, 0); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6), beak); m.position.y = -0.14; const f = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.16), beak); f.position.set(0, -0.28, 0.05); l.add(m, f); g.add(l); return l; });
  g.visible = false; scene.add(g);
  HUNT.eggMat = gold; HUNT.eggGeo = new THREE.SphereGeometry(0.2, 18, 14).scale(0.8, 1.1, 0.8);
}
const honk = at => { vTone(at, "sawtooth", 430, 300, 0.16, 0.09, 1100); vTone(at, "sawtooth", 450, 280, 0.22, 0.09, 1000, 0.2); };
function updateGoose(dt, key) {
  const G = GOOSE, p = playerPos(); G.on = !!key; if (!key) { G.g.visible = false; return; }
  if (!G.at) { const h = huntPlace(key); G.home = h; G.at = V(h.x, terrainHeight(h.x, h.z), h.z); G.rest = 2; }
  const d = Math.hypot(p.x - G.at.x, p.z - G.at.z); G.g.visible = d < 400; if (!G.g.visible) return;
  G.t += dt; G.rest -= dt; let v = 0;
  if (d < 16 && G.rest < 0) {                                                  // runs from whoever is nearest, turning back toward the middle at the edge of his patch
    v = P.vehicle ? 9.5 : 5; let ax = G.at.x - p.x, az = G.at.z - p.z; const hx = G.home.x - G.at.x, hz = G.home.z - G.at.z, far = Math.hypot(hx, hz) / 70; const L = d || 1; ax = ax / L + hx / 70 * far * 1.6; az = az / L + hz / 70 * far * 1.6;
    const want = Math.atan2(ax, az) + Math.sin(G.t * 1.7) * 0.5; G.yaw = lerpAngle(G.yaw, want, Math.min(1, dt * 6));
    const nx = G.at.x + Math.sin(G.yaw) * v * dt, nz = G.at.z + Math.cos(G.yaw) * v * dt; if (postsNear(nx, nz).some(q => Math.hypot(q.x - nx, q.z - nz) < q.r + 0.4) || deepWaterAt(nx, nz, terrainHeight(nx, nz))) G.yaw += 1.2; else { G.at.x = nx; G.at.z = nz; }
    if ((G.run = (G.run ?? 0) + dt) > 5) { G.run = 0; G.rest = 1.5; honk(G.at); feed("🪿 HONK HONK! He stopped to be admired. Now!"); }
  } else if (Math.random() < dt * 0.25) honk(G.at);
  G.at.y = terrainHeight(G.at.x, G.at.z); G.g.position.copy(G.at); G.g.position.y += v ? Math.abs(Math.sin(G.t * 14)) * 0.06 : 0; G.g.rotation.y = G.yaw; G.g.rotation.z = v ? Math.sin(G.t * 14) * 0.12 : 0;
  G.legs.forEach((l, i) => (l.rotation.x = v ? Math.sin(G.t * 14 + i * Math.PI) * 0.8 : 0)); G.wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (v ? 0.7 + Math.sin(G.t * 26) * 0.6 : 0.05))); G.neck.rotation.x = v ? 0.5 : Math.sin(G.t * 1.3) * 0.12;
}
// ---- what F does for the hunt ----
function huntInteraction(p) {
  if (!P.active || PL.dead || !huntOn()) return null;
  for (const e of HUNT.eggs) if (e.on && Math.hypot(p.x - e.at.x, p.z - e.at.z) < 2.3 && Math.abs(p.y - e.at.y) < 2.4) return { act: () => { feed("🥚 A golden egg! It's still warm. Ew.", "ok"); huntDo(e.c, e.p); }, label: "Take the golden egg" };
  if (GOOSE.on && GOOSE.at && Math.hypot(p.x - GOOSE.at.x, p.z - GOOSE.at.z) < 2.2) return { act: () => { honk(GOOSE.at); huntDo(HUNT.list.length - 1, 0); }, label: "Grab Sir Honksalot!" };
  for (const c of huntOpenNow()) for (const [i, [k, arg]] of HUNT.list[c].parts.entries()) {
    if (k !== "talk" || HUNT.G.parts[c]?.[i]) continue; const at = questPlace(arg.split("|")[0]);
    if (Math.hypot(p.x - at.x, p.z - at.z) < 3.6 && Math.abs(p.y - at.y) < 2) { const cd = huntCond(arg); return { act: () => (cd.minstars && WANT.level < +cd.minstars ? feed("💬 \"You look far too innocent. Come back with two stars.\"") : (feed("💬 \"A goose? In a top hat? ... I've said too much.\"", "ok"), huntDo(c, i))), label: "Ask about the goose" }; }
  }
  return null;
}
// ---- every frame: are the open clues done? ----
function huntCheck(c, i, kind, arg, dt) {
  const S = HUNT.st[c + ":" + i] ??= { n: 0, a: null, h: 0 }, cd = huntCond(arg), p = playerPos(), need = +(cd.n ?? 1), done = () => { S.n = S.h = 0; huntDo(c, i); };
  const inside = () => huntMet(arg, cd), count = up => { if (up && inside()) { S.n++; HUNT.sig = ""; if (S.n >= need) done(); else if (need <= 10) feed(`🪿 ${S.n} of ${need}`); } };
  if (kind === "go" || kind === "near") {
    let ok; if (kind === "near") { const a = huntPlace("near:" + arg.split("|")[0]); ok = !!a && a.distanceTo(p) < +cd.r && onFootNow(); } else ok = inside();
    if (!ok) { S.h = 0; return; } if (S.h === 0 && cd.hold) feed("⏳ Something is happening. Keep it up..."); if ((S.h += dt) >= +(cd.hold ?? 0)) done();
  } else if (kind === "jump") { const air = onFootNow() && !P.grounded && P.vy > 1; count(air && !S.a); S.a = air; }
  else if (kind === "horn") { const h = !!P.vehicle && pressed("h", "pad-horn"); count(h && !S.a); S.a = h; }
  else if (kind === "shots") { const a = PL.guns[GUNS[WPN.cur].key]?.ammo ?? 0; if (S.w === WPN.cur && a < S.a) for (let k = a; k < S.a && S.n < need; k++) count(true); S.w = WPN.cur; S.a = a; }
  else if (kind === "lap" || kind === "spin") {
    const at = huntPlace(arg.split("|")[0]), a = kind === "lap" ? Math.atan2(p.x - at.x, p.z - at.z) : P.vehicle?.drive?.yaw, ok = a != null && inside() && (kind === "lap" ? Math.hypot(p.x - at.x, p.z - at.z) > 1.5 : Math.abs(P.vehicle.drive.speed) > 1);
    if (!ok) { S.a = null; if (!inside()) S.sum = 0; return; } if (S.a != null) S.sum = (S.sum ?? 0) + Math.atan2(Math.sin(a - S.a), Math.cos(a - S.a)); S.a = a;
    const n = Math.floor(Math.abs(S.sum ?? 0) / (Math.PI * 2)); if (n > S.n) { S.n = n; HUNT.sig = ""; if (n >= need) { S.sum = 0; done(); } else feed(`🌀 ${n} of ${need}`); }
  } else if (kind === "air") { const d = P.vehicle?.drive; if (d?.air && (S.h += dt) >= +cd.s) done(); else if (!d?.air) S.h = 0; }
  else if (kind === "swim") { if (P.swim && inside()) done(); }
  else if (kind === "stars") { if (inside()) done(); }
  else if (kind === "chute") { if (P.mil === milChute) done(); }
  else if (kind === "tip") { if (P.vehicle?.dump?.a > 0.6 && inside()) done(); }
  else if (HUNT.did === kind) done();                                          // (drink, bull, slide: the club says so through Q.did)
}
function updateHunt(dt, t) {
  updateSign(dt); HUNT.did = Q.did; if (!questOn() && Q.did) Q.did = null;
  const on = P.active && huntOn() && HUNT.G; HUI.card.style.display = P.active && huntOn() ? "block" : "none";
  if (huntTeam() && P.active && HUNT.dead.has(NET.id) && !SPEC.on && !PL.dead) { leaveAnyRide(); PL.dead = { t: 9, done: true }; PL.hp = 0; specStart(); }   // (you were out already, and the page was reloaded)
  if (!on || PL.dead) { for (const e of HUNT.eggs) e.on = e.g.visible = false; updateGoose(dt, null); if (on) huntDraw(); return; }
  const open = huntOpenNow(), p = playerPos(); let n = 0, goose = null;
  for (const c of open) for (const [i, [kind, arg]] of HUNT.list[c].parts.entries()) {
    if (HUNT.G.parts[c]?.[i] || (HUNT.list[c].seq && i && !HUNT.G.parts[c]?.[i - 1])) continue;
    if (kind === "get") {
      const at = huntPlace(arg.split("|")[0]), near = Math.hypot(at.x - p.x, at.z - p.z) < 260; if (!near) continue; const spot = huntEgg(c + ":" + i, arg);
      const e = HUNT.eggs[n] ??= (() => { const g = new THREE.Group(), m = new THREE.Mesh(HUNT.eggGeo, HUNT.eggMat), r = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.52, 28).rotateX(-Math.PI / 2), questProp.ring.material), b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 26, 12, 1, true).translate(0, 13, 0), new THREE.MeshBasicMaterial({ color: 0xffd04a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); r.position.y = 0.06; g.add(m, r, b); scene.add(g); return { g, m }; })();
      n++; Object.assign(e, { on: true, c, p: i, at: spot }); e.g.visible = true; e.g.position.copy(spot); e.m.position.y = 0.75 + Math.sin(t * 2) * 0.08; e.m.rotation.y = t * 1.4;
    } else if (kind === "goose") goose = arg;
    else if (kind !== "ask" && kind !== "talk") huntCheck(c, i, kind, arg, dt);
  }
  for (; n < HUNT.eggs.length; n++) HUNT.eggs[n].on = HUNT.eggs[n].g.visible = false;
  updateGoose(dt, goose); huntDraw();
}
function huntAnswer(c, s) {
  const i = HUNT.list[c].parts.findIndex(q => q[0] === "ask"), a = questNorm(s); if (i < 0 || !a) return false;
  const ok = HUNT.list[c].parts[i][1].split("/").some(v => v.replace(/ /g, "") === a.replace(/ /g, "")); if (ok) huntDo(c, i); else { feed("🪿 HONK. (That means no.)", "alert"); honk(camera.position); } return ok;
}
// ---- the card, the journal (J), the end of a game ----
const HUI = (() => {
  const css = document.createElement("style"); css.textContent = `
#huntCard{position:absolute;right:16px;top:132px;width:270px;max-height:46vh;overflow:hidden;padding:10px 13px;border-radius:10px;background:rgba(14,12,10,.78);border-left:3px solid #ffd23a;color:#eadfca;font:13px/1.4 system-ui,sans-serif;cursor:pointer;pointer-events:auto;display:none}
#huntCard b{display:block;color:#ffd23a;font-size:12.5px;margin-top:5px}#huntCard b:first-child{margin-top:0}#huntCard span{display:block;opacity:.85;font-size:12px}
#huntTop{position:fixed;left:50%;top:64px;transform:translate(-50%,-160px);opacity:0;transition:transform .45s cubic-bezier(.2,1.5,.4,1),opacity .3s;z-index:32;padding:12px 26px;border-radius:14px;background:rgba(14,12,26,.88);border:2px solid #ffd23a;color:#fff;font:800 clamp(17px,2.6vw,26px)/1.25 system-ui,sans-serif;text-align:center;pointer-events:none;max-width:92vw;box-shadow:0 10px 40px #000a}
#huntTop.on{transform:translate(-50%,0);opacity:1}#huntTop small{display:block;font-weight:500;font-size:14px;opacity:.8}
#specBar{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);display:none;align-items:center;gap:12px;z-index:31;padding:9px 14px;border-radius:12px;background:rgba(12,10,20,.86);color:#fff;font:600 15px system-ui,sans-serif;text-align:center;max-width:94vw}#specBar button{font:700 17px system-ui;padding:6px 12px;border:0;border-radius:8px;background:#ffffff22;color:#fff;cursor:pointer}#specBar small{display:block;font-weight:400;opacity:.75}
#huntOver{position:fixed;inset:0;z-index:38;display:none;align-items:center;justify-content:center;background:rgba(6,4,14,.72);color:#fff;font:16px/1.5 system-ui,sans-serif}#huntOver .box{width:min(460px,90vw);max-height:86vh;overflow:auto;padding:26px 30px;border-radius:18px;background:#171326;text-align:center;border:1px solid #ffffff2a}#huntOver h2{margin:0 0 6px;font-size:30px;color:#ffd23a}#huntOver button{font:700 16px system-ui;margin:14px 6px 0;padding:11px 20px;border:0;border-radius:10px;background:#f0a030;color:#1b1206;cursor:pointer}
#quest .part{font-size:15px}#quest .tabs button.on{background:#a5631a}
@media (max-width:720px),(max-height:520px){#huntCard{width:190px;right:10px;top:104px;font-size:11px;padding:7px 9px}#huntCard span{display:none}#huntTop{top:48px;padding:8px 14px}}`; (document.head ?? document.body).append(css);
  const el = QUI.el, mk = (id, up) => { const e = el("div", up); e.id = id; return e; };
  const card = mk("huntCard", playUI), top = mk("huntTop", document.body), spec = mk("specBar", document.body), over = mk("huntOver", document.body); card.onclick = () => questToggle(true);
  const prev = el("button", spec, "", "◀"), who = el("div", spec), next = el("button", spec, "", "▶"); prev.onclick = () => specNext(-1); next.onclick = () => specNext(1);
  return { el, card, top, spec, who, over };
})();
function huntDraw() {
  if (!HUNT.G || !huntOn()) return; const { el, card } = HUI, open = huntOpenNow(), done = Object.keys(HUNT.G.done).length, sig = `${open}|${done}|${JSON.stringify(HUNT.G.parts)}|${open.map(c => HUNT.list[c].parts.map((_, i) => HUNT.st[c + ":" + i]?.n ?? 0))}|${chaseEl.offsetHeight}|${huntWidth()}`;
  if (sig === HUNT.sig) return; const list = `${HUNT.G.round}|${open}|${done}|${Object.values(HUNT.G.parts).map(p => Object.keys(p))}`, redo = HUNT.listSig !== list; HUNT.sig = sig; HUNT.listSig = list;
  card.textContent = ""; card.style.top = `${WANT.level > 0 && chaseEl.offsetHeight ? 128 + chaseEl.offsetHeight : 132}px`; el("b", card, "", `🪿 ${done}/${HUNT.list.length} solved · J`);
  for (const c of open) { const q = HUNT.list[c], S = HUNT.st[c + ":0"], n = huntCond(q.parts[0][1]).n, got = Object.keys(HUNT.G.parts[c] ?? {}).length; el("b", card, "", `${huntNumber(HUNT.G, c)}. ${q.t}${q.parts.length > 1 ? ` (${got}/${q.parts.length})` : n ? ` (${S?.n ?? 0}/${n})` : ""}`); if (open.length < 3) el("span", card, "", q.r); }
  if (Q.open && redo) huntPage();
}
function huntTabs(pg) { if (huntTeam()) return; const r = HUI.el("div", pg, "tabs"); for (const [k, n] of [["hunt", "🪿 The Great Goose Chase"], ["story", "📜 The Heart of Ember"]]) HUI.el("button", r, HUNT.track === k ? "on" : "", n).onclick = () => huntTrack(k); }
function huntPage() {                                                          // the journal's page (in the quest book: #quest)
  const { el } = HUI, root = QUI.root, G = HUNT.G; root.textContent = ""; const pg = el("div", root, "page"), done = Object.keys(G.done).length; huntTabs(pg);
  el("h2", pg, "", "The Great Goose Chase"); el("div", pg, "by", HUNT_INTRO); el("div", pg, "by", huntTeam() ? `Team ${NET.code}: one open clue for every living player, anybody can solve any of them. Nobody gets up again: if you go down, you watch.` : "Alone you get one clue at a time. In a team (👥) you share them, and split up.");
  for (const c of huntOpenNow()) {
    const q = HUNT.list[c], cost = 50, first = q.parts.findIndex(([k, a], i) => !G.parts[c]?.[i] && k !== "ask" && a && !a.startsWith("0,0"));
    el("h3", pg, "", `Clue ${huntNumber(G, c)}: ${q.t}`); el("div", pg, "riddle", q.r);
    if (q.parts.length > 1) q.parts.forEach(([, , l], i) => { const by = G.parts[c]?.[i]; el("div", pg, "part", `${by ? "✅" : "⬜"} ${l}${by ? ` (${by.by})` : ""}`); }); if (q.win) el("div", pg, "by", `All of it within ${huntWidth() > 1 ? q.win[1] + " seconds" : q.win[0] / 60 + " minutes"}.`);
    if (PL.dead) { el("div", pg, "by", "Ghosts can't solve clues. Whisper in the chat."); continue; }
    if (q.parts[0][0] === "ask") { const i = el("input", pg); i.placeholder = "Your answer"; i.onkeydown = e => { if (e.key === "Enter") huntAnswer(c, i.value); }; el("button", pg, "", "Answer").onclick = () => huntAnswer(c, i.value); }
    const pay = (n, f) => { if (PL.cash < n) return feed("💸 You can't pay for that yet.", "alert"); addCash(-n, "for a hint"); f(); huntSave(); huntPage(); }, row = el("div", pg);
    if (HUNT.hints[c]) el("div", row, "by", `Hint: ${q.h}`); else el("button", row, "", `Buy a hint (${money(cost)})`).onclick = () => pay(cost, () => (HUNT.hints[c] = 1));
    const mark = () => { const a = q.parts[first][1].split("|")[0], w = HUNT.places[c + ":" + first] ?? huntPlace(q.parts[first][0] === "near" ? "near:" + a : a); if (w) { setWaypoint(w.x, w.z); HUNT.wp = c; } };
    if (first >= 0 && !["drink", "bull", "slide"].includes(q.parts[first][0])) el("button", row, "", HUNT.shown[c] ? "Show it on the map" : `Mark it on the map (${money(cost * 3)})`).onclick = () => (HUNT.shown[c] ? mark() : pay(cost * 3, () => { HUNT.shown[c] = 1; mark(); }));
    if (q.parts.some(a => a[1].includes("h="))) el("button", row, "", "Wait one hour").onclick = () => { dayHour = (dayHour + 1) % 24; feed(`🕐 You wait. It is ${String(Math.floor(dayHour)).padStart(2, "0")}:00.`); };
  }
  if (G.status === "over") { el("h3", pg, "", "Sir Honksalot is back in his cage. He's already planning."); if (!huntTeam()) el("button", pg, "", "Let him escape again").onclick = () => { huntFresh(); huntDraw(); huntPage(); }; }
  el("h3", pg, "", `Solved: ${done} of ${HUNT.list.length}`); const ol = el("ul", pg); Object.entries(G.done).sort((a, b) => b[1].n - a[1].n).forEach(([c, d]) => el("li", ol, "", `${d.n}. ${HUNT.list[c].t}: ${d.by}`)); el("button", pg, "", "Close (J)").onclick = () => questToggle(false);
}
function huntOverDraw(m) {
  const { el, over } = HUI, G = HUNT.G; over.style.display = HUNT.over ? "flex" : "none"; if (!HUNT.over) return; if (Q.open) questToggle(false); document.exitPointerLock?.(); keys.clear();
  over.textContent = ""; const b = el("div", over, "box"), score = {}; for (const d of Object.values(G.done)) score[d.by] = (score[d.by] ?? 0) + 1;
  el("h2", b, "", G.won ? "🪿 You caught him!" : "💀 The whole team is down"); el("div", b, "", G.won ? "Sir Honksalot surrenders. He'd like it known that he let you win." : "The goose wins this one. He's telling everybody.");
  el("div", b, "", `${Object.keys(G.done).length} of ${HUNT.list.length} clues solved`); for (const [n, k] of Object.entries(score).sort((a, b) => b[1] - a[1])) el("div", b, "", `${n}: ${k}`); el("small", b, "", "The game is over, so the team's messages have been deleted.");
  const r = el("div", b); el("button", r, "", "New game").onclick = () => netSend({ t: "again" }); el("button", r, "", "Leave the team").onclick = () => netLeave(); if (m.ev || !HUNT.said) { HUNT.said = true; huntSay(G.won ? "You caught the golden goose!" : "The whole team is down. The goose wins."); }
}
// ---- out for good: you watch your teammates (A / D or ◀ ▶ changes who) ----
const huntPerma = () => huntTeam() && HUNT.multi;
function huntRevive() {                                                        // a new game, or you left the team
  specStop(); PL.dead = PL.arrest = null; PL.hp = PL.max; PL.armor = 0; HUNT.said = false; hideBig(); clearWanted(true); P.root.rotation.x = 0; P.root.visible = true; NET.wasDead = false; if (P.active) { leaveAnyRide(); respawnPlayer(); } freePistol(); updatePlayTips();
}
function specStart() {
  const p = P.root.position; Object.assign(SPEC, { on: true, id: null, yaw: P.root.rotation.y }); SPEC.body = { x: p.x, y: p.y, z: p.z }; hideBig(); clearWanted(true); P.root.visible = false; P.root.rotation.x = 0; P.vhome = null; setRoomLighting(null); keys.clear(); HUI.spec.style.display = "flex"; promptEl.style.display = "none"; lastPrompt = ""; specNext(0); updatePlayTips();
}
function specStop() { if (!SPEC.on) return; SPEC.on = false; HUI.spec.style.display = "none"; P.root.position.set(SPEC.body.x, SPEC.body.y, SPEC.body.z); }
function specNext(d) { const a = huntMates().sort((x, y) => x.slot - y.slot); if (!a.length) { SPEC.id = null; return; } const i = a.findIndex(m => m.id === SPEC.id); SPEC.id = a[i < 0 ? 0 : (i + d + a.length) % a.length].id; }
function specTick(dt) {
  let m = NET.members.get(SPEC.id); if (!m || !m.online || HUNT.dead.has(m.id)) { specNext(0); m = NET.members.get(SPEC.id); }
  const c = m?.cur, txt = !m ? "Nobody left to watch" : c ? `Watching ${m.name}` : `${m.name} is in the menu`; if (SPEC.txt !== txt) { SPEC.txt = txt; HUI.who.textContent = txt; HUI.el("small", HUI.who, "", `👻 You're out until this game ends · ${KEYS.label("a")} / ${KEYS.label("d")} changes who you watch`); }
  if (c) {
    P.root.position.set(c.x, c.y, c.z); SPEC.dist += ((!c.r ? 6 : c.r[0] === "d" || c.r[0] === "p" ? 11 : 17) - SPEC.dist) * Math.min(1, dt * 3);
    if (c.s > 0.8 && clock.elapsedTime - P.dragAt > 1.5) { let y = c.yaw; if (c.r && c.q) { _mf.set(0, 0, 1).applyQuaternion(c.q); y = Math.atan2(_mf.x, _mf.z); } P.camYaw = lerpAngle(P.camYaw, y + Math.PI, Math.min(1, dt * 2)); P.camPitch += (0.28 - P.camPitch) * Math.min(1, dt); }
  } else P.root.position.set(SPEC.body.x, SPEC.body.y, SPEC.body.z);
  P.vel.set(0, 0, 0); P.vhome = null;
}
{ const t = netLoad(LS, "hilltop.track"); HUNT.track = t === "story" || t === "hunt" ? t : Q.i > 0 ? "story" : "hunt"; huntLoad(); questDraw(); huntDraw(); }
