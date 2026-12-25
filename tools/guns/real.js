/* ==== GUNREAL START ==== */
/* Magazines and reloading, taking the cash people carry, and seeing people far off through the scope (made from tools/guns/real.js
   by tools/guns/install.mjs: don't edit it here).
   PL.guns[key].ammo is still every round you have for a gun; .mag is how many of them are loaded (undefined: a full one).
   MAGS: how many a magazine holds and how long a reload takes. RL is the reload going on; its picture is in reloadPose(). */
const MAGS = { pistol: { n: 15, t: 1.7 }, smg: { n: 30, t: 2.2 }, rifle: { n: 30, t: 2.4 }, shotgun: { n: 8, t: 0.55, one: true }, sniper: { n: 5, t: 2.9 }, mg: { n: 100, t: 4.2 }, rpg: { n: 1, t: 2.2 } };
const RL = { key: null, t: 0, dur: 0, wait: 0, k: 0, did: 0, drops: [], n: 0 };
const magOf = (g, s = PL.guns[g.key]) => { const M = MAGS[g.key]; if (!M) return s.ammo; return (s.mag = Math.max(0, Math.min(s.mag ?? M.n, M.n, s.ammo))); };
const canReload = () => { const g = GUNS[WPN.cur], s = PL.guns[g.key], M = MAGS[g.key]; return !!M && s.own && !RL.key && !PL.dead && !PL.arrest && magOf(g) < Math.min(M.n, s.ammo) && (armedView() || !!canDriveBy()); };
function startReload() { if (!canReload()) return false; const g = GUNS[WPN.cur], M = MAGS[g.key]; Object.assign(RL, { key: g.key, t: 0, dur: M.t, did: 0, wait: 0 }); return true; }
function stopReload() { RL.key = null; RL.t = RL.wait = 0; }
// may it fire now? (an empty one starts to reload; a shotgun stops loading to fire)
function magReady(g, s) {
  if (!MAGS[g.key] || s.ammo <= 0) return true;
  const n = magOf(g, s);
  if (RL.key) { if (MAGS[g.key].one && n > 0) stopReload(); else return false; }
  if (n > 0) return true;
  FX.clack(playerPos(), 0, 0.12); PL.gunCool = 0.25; startReload(); return false;
}
function updateReload(dt) {
  for (const g of GUNS) { const s = PL.guns[g.key]; if (!s.own) s.mag = undefined; }
  for (let i = RL.drops.length - 1; i >= 0; i--) {                    // the empties on the ground
    const d = RL.drops[i], p = d.m.position; d.t += dt;
    if (!d.on) { d.v.y -= 9.8 * dt; p.addScaledVector(d.v, dt); d.m.rotation.x += d.w * dt; if (p.y < d.y) { p.y = d.y; d.on = true; d.m.rotation.set(0, d.w, Math.PI / 2); FX.clack(p, 0, 0.05); } }
    if (d.t > 14) { scene.remove(d.m); RL.drops.splice(i, 1); }
  }
  const g = GUNS[WPN.cur], s = PL.guns[g.key], M = MAGS[g.key], ok = P.active && !PL.dead && !PL.arrest && (armedView() || !!canDriveBy());
  if (RL.key && (RL.key !== g.key || !ok)) stopReload();
  if (M && !RL.key && ok && s.own && s.ammo > 0 && magOf(g) === 0) { if ((RL.wait += dt) > 0.15 && PL.gunCool < 1) startReload(); }
  if (RL.key) {
    const a = RL.t / RL.dur, b = (RL.t += dt) / RL.dur, at = playerPos(), hit = k => a < k && b >= k;
    if (M.one) { if (hit(0.7)) FX.clack(at, 0, 0.14); } else if (g.missile) { if (hit(0.2)) FX.clack(at, 0, 0.1); if (hit(0.75)) FX.clack(at, 0, 0.22); }
    else { if (hit(0.16)) FX.clack(at, 0, 0.13); if (hit(0.7)) FX.clack(at, 0, 0.2); if (hit(0.82)) FX.clack(at, 0, 0.17); if (hit(0.92)) FX.clack(at, 0, 0.19); }
    if (b >= 1) { RL.n++; const n = magOf(g), full = Math.min(M.n, s.ammo); s.mag = M.one ? n + 1 : full; if (M.one && s.mag < full) { RL.t = 0; RL.did++; } else stopReload(); }
  }
  RL.k += ((RL.key ? 1 : 0) - RL.k) * Math.min(1, dt * 12);
  const on = RL.key && P.active; RL.el.style.display = on ? "block" : "none";
  if (on) { const f = M.one ? (magOf(g) + RL.t / RL.dur) / Math.min(M.n, s.ammo) : RL.t / RL.dur; RL.el.firstChild.textContent = M.one ? `Loading shells ${magOf(g)}/${Math.min(M.n, s.ammo)}` : "Reloading"; RL.el.lastChild.firstChild.style.width = Math.min(100, f * 100).toFixed(0) + "%"; }
}
RL.el = mkEl("div", "", view, "reloadBar"); mkEl("span", "", RL.el); mkEl("i", "", mkEl("div", "", RL.el));
mkEl("style", "", view).textContent = `#reloadBar{position:absolute;left:50%;top:57%;width:150px;transform:translateX(-50%);display:none;text-align:center;color:#fff;font:700 13px system-ui,sans-serif;text-shadow:0 1px 3px #000;pointer-events:none;z-index:7}#reloadBar div{height:5px;margin-top:4px;border-radius:3px;background:rgba(0,0,0,.5);overflow:hidden}#reloadBar i{display:block;height:100%;width:0;background:#ffd28a}#wpnHud .am small{font-size:13px;color:#aab4c0}#wpnHud .am.low{color:#ff6a5a}`;
/* ---- what it looks like: the gun is tipped up, the left hand pulls the magazine (it drops), fetches a full one from the belt,
   pushes it home and works the bolt. One mesh does both magazines: it's hidden, by the hip, between them. ---- */
const _rlA = V(0, 0, 0), _rlB = V(0, 0, 0), _rlC = V(0, 0, 0), SPARE = {};
function spareOf(m) {                                                // the part the hand carries: the gun's magazine, a pistol's (hidden in its grip), a shell, a rocket
  const u = m.userData; if (u.spare) return u.spare;
  let o = u.key === "rpg" ? u.round : u.mag, own = true;
  if (!o) {
    own = false; const shell = u.key === "shotgun";
    const G = (SPARE[u.key] ??= shell ? new THREE.CylinderGeometry(0.0105, 0.0105, 0.062, 12).rotateX(Math.PI / 2).translate(0, 0.0, 0.07) : new THREE.BoxGeometry(0.021, 0.105, 0.03).rotateX(0.3).translate(0, -0.062, -0.03));
    o = new THREE.Mesh(G, (SPARE["m" + u.key] ??= new THREE.MeshStandardMaterial(shell ? { color: 0xa81a18, roughness: 0.45 } : { color: 0x2b2e33, metalness: 0.8, roughness: 0.4 }))); o.visible = false; o.castShadow = true; m.add(o);
  }
  if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
  const c = o.geometry.boundingSphere.center.clone(); if (u.key === "rpg") c.z -= o.geometry.boundingSphere.radius * 0.6;      // (a rocket is held by its tail end)
  return (u.spare = { o, own, c });
}
function reloadRest(m) { const q = m.userData.spare; if (q?.moved) { q.moved = false; q.o.position.set(0, 0, 0); q.o.visible = q.own; } }
// after the gun is placed (foot: it's in your hands): moves the part and the left hand
function reloadPose(m, B, yaw) {
  const q = spareOf(m), g = GUNS[WPN.cur], M = MAGS[g.key], k = RL.t / RL.dur, o = q.o, u = m.userData, rocket = !!g.missile; q.moved = true;
  const fx = Math.sin(yaw), fz = Math.cos(yaw), hip = _rlA.copy(P.root.position).add(_rlB.set(fz * 0.2 + fx * 0.14, 0.98, -fx * 0.2 + fz * 0.14)); m.worldToLocal(hip).sub(q.c);      // (the pouch on your left hip, as an offset in the gun)
  const out = rocket ? _rlB.set(0, 0, 0.2) : M.one ? _rlB.set(0, -0.09, 0) : _rlB.set(0, -0.13, 0.015), s = (a, b) => smooth(a, b, k), p = o.position;
  let hold = true, show = true;
  if (M.one || rocket) { const a = rocket ? 0.1 : 0; if (k < 0.62) p.copy(hip).lerp(out, s(a + 0.15, 0.6)); else p.copy(out).multiplyScalar(1 - s(0.62, 0.78)); show = k > a + 0.05 && (rocket || k < 0.8); hold = k < 0.88; }
  else if (k < 0.3) { p.copy(out).multiplyScalar(s(0.14, 0.28)); show = q.own || k > 0.14; }
  else if (k < 0.42) { if (RL.did === 0) { RL.did = 1; dropMag(m, q); } p.copy(out).lerp(hip, s(0.3, 0.42)); show = false; }
  else if (k < 0.62) p.copy(hip).lerp(out, s(0.44, 0.62));
  else { p.copy(out).multiplyScalar(1 - s(0.62, 0.7)); show = q.own || k < 0.72; hold = k < 0.76; }
  o.visible = show;
  const rack = !M.one && !rocket && k > 0.8 ? Math.sin(Math.min(1, (k - 0.8) / 0.14) * Math.PI) : 0; if (u.act && rack > 0) u.act.position.z = -u.throw * rack;
  if (!B) return;
  m.updateMatrixWorld(true);
  const d = _rlC.set(0, 0, 1).applyQuaternion(m.quaternion).clone(), up = V(0, 1, 0).applyQuaternion(m.quaternion), r = V(-1, 0, 0).applyQuaternion(m.quaternion);
  if (hold) { const at = m.localToWorld(_rlB.copy(q.c).add(p)); armTo(B, "Left", at.clone().addScaledVector(up, -0.075).addScaledVector(r, -0.03).addScaledVector(d, -0.03), yaw); closeHand(B, "Left", V(0, 0, 0).copy(up).addScaledVector(d, 0.35), V(0, 0, 0).copy(d), "under"); }
  else if (!M.one && !rocket) { const e = u.eject, at = m.localToWorld(_rlB.set(0.02, e.y, e.z - 0.02 - (u.throw ?? 0) * rack)); armTo(B, "Left", at.clone().addScaledVector(d, -0.07).addScaledVector(r, -0.05).addScaledVector(up, 0.02), yaw); closeHand(B, "Left", V(0, 0, 0).copy(d).addScaledVector(r, 0.5), up, "grip"); }
  else holdWith(B, m, yaw);
}
function dropMag(m, q) {
  const o = new THREE.Mesh(q.o.geometry, q.o.material), G = new THREE.Group(); o.position.copy(q.c).negate(); o.castShadow = true; G.add(o); G.scale.copy(m.scale); m.updateMatrixWorld(true);
  m.localToWorld(G.position.copy(q.c).add(q.o.position)); G.quaternion.copy(m.quaternion); G.rotation.order = "YXZ"; scene.add(G); const p = P.root.position;
  RL.drops.push({ m: G, t: 0, y: p.y + 0.025, v: V((Math.random() - 0.5) * 0.5, -0.3, (Math.random() - 0.5) * 0.5), w: 2 + Math.random() * 3 }); if (RL.drops.length > 10) scene.remove(RL.drops.shift().m);
}

/* ---- what people carry: everybody has some cash on them. Shoot somebody (or run them over) and a wallet lies beside them:
   F kneels down and takes it. LOOT.m remembers each body's cash until they're up again. ---- */
const LOOT = { m: new Map(), now: null, k: 0, list: [], at: -1, taken: 0, im: null };
function cashOn(o, kind) {
  const r = (a, b) => a + Math.random() * (b - a), fat = Math.random() < 0.08 ? 3 : 1; let c;
  if (kind === "npc") c = o.job === "kid" ? 0 : cagePrisoners.includes(o) || yardPrisoners.includes(o) ? r(2, 20) : guards.includes(o) ? r(40, 160) : o.job === "keeper" ? r(120, 420) : PARL.people.includes(o) ? r(100, 500) : CLUB.people.includes(o) ? r(60, 300) : villagers.includes(o) ? r(10, 90) : r(20, 180);
  else c = kind === "cop" ? r(50, 200) : kind === "soldier" ? r(30, 150) : r(30, 160);
  return Math.round(c * (kind === "walker" || o.job === "walk" || o.job === "stroll" ? fat : 1));
}
function lootBodies() {
  if (LOOT.at === clock.elapsedTime) return LOOT.list;
  LOOT.at = clock.elapsedTime; const L = LOOT.list, pp = playerPos(); L.length = 0; if (!NPCS.length) npcBodies();
  const add = (o, kind, p, y) => { if (Math.abs(p.x - pp.x) > 60 || Math.abs(p.z - pp.z) > 60) { if (LOOT.m.has(o)) LOOT.m.get(o).f = LOOT.at; return; } let e = LOOT.m.get(o); if (!e) LOOT.m.set(o, (e = { o, cash: cashOn(o, kind) })); e.f = LOOT.at; e.x = p.x; e.z = p.z; e.y = y; if (e.cash > 0) L.push(e); };
  for (const w of walkers) if (w.down) add(w, "walker", w.g.position, w.g.position.y - 0.16);
  for (const u of policeUnits) for (const o of [u.officer, u.partner]) if (o?.downT > 0 && o.g.visible) add(o, "cop", o.g.position, o.g.position.y - 0.15);
  for (const s of milSoldiers) if (s.downT > 0 && s.p.g.visible) add(s, "soldier", s.p.g.position, s.p.g.position.y - 0.16);
  for (const r of NPCS) if (r.dead) add(r, "npc", r.dead.corpse.position, r.dead.blood.position.y - 0.035);
  for (const [o, e] of LOOT.m) if (e.f !== LOOT.at) LOOT.m.delete(o);
  return L;
}
function lootInteraction(p) {
  if (!onFootNow() || LOOT.now) return null; let best = null, bd = 1.9;
  for (const e of lootBodies()) { const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < bd && Math.abs(e.y - p.y) < 1.6) { bd = d; best = e; } }
  return best && { act: () => { LOOT.now = { e: best, t: 0, x: p.x, z: p.z }; stopReload(); }, label: "Take their cash" };
}
function updateLoot(dt) {
  const N = LOOT.now, p = P.root.position, L = P.active ? lootBodies() : [];
  if (N) {
    N.t += dt; const e = N.e; P.yaw = P.root.rotation.y = Math.atan2(e.x - p.x, e.z - p.z);
    if (!onFootNow() || PL.dead || PL.arrest || Math.hypot(p.x - N.x, p.z - N.z) > 0.7) LOOT.now = null;
    else if (N.t > 0.75 && !N.got) { N.got = true; if (e.cash > 0 && LOOT.m.has(e.o)) { addCash(e.cash, "taken from the body"); LOOT.taken += e.cash; e.cash = 0; } }
    else if (N.t > 1.25) LOOT.now = null;
  }
  LOOT.k += ((LOOT.now && LOOT.now.t < 1 ? 1 : 0) - LOOT.k) * Math.min(1, dt * 9); if (LOOT.k < 0.01) LOOT.k = 0;
  if (!LOOT.im) {                                                     // a wallet with the notes sticking out
    const t = document.createElement("canvas"); t.width = 128; t.height = 64; const x = t.getContext("2d"); x.fillStyle = "#7fa27c"; x.fillRect(0, 0, 128, 64); x.strokeStyle = "#2f5a38"; x.lineWidth = 5; x.strokeRect(6, 6, 116, 52); x.fillStyle = "#2f5a38"; x.beginPath?.(); x.arc?.(64, 32, 15, 0, 7); x.fill?.();
    const mk = (g, m) => { const im = new THREE.InstancedMesh(g, m, 24); im.count = 0; im.frustumCulled = false; im.castShadow = true; scene.add(im); return im; };
    LOOT.im = [mk(new THREE.BoxGeometry(0.15, 0.018, 0.068).translate(0, 0.012, 0.012), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(t), roughness: 0.8 })), mk(new THREE.BoxGeometry(0.12, 0.024, 0.095).translate(0, 0.012, -0.03), new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.6 }))];
  }
  const n = Math.min(24, L.length); for (let i = 0; i < n; i++) { const e = L[i]; _lM.makeRotationY(e.x * 7).setPosition(e.x + 0.62 * Math.cos(e.x * 9), e.y + 0.01, e.z + 0.62 * Math.sin(e.x * 9)); for (const im of LOOT.im) im.setMatrixAt(i, _lM); }
  for (const im of LOOT.im) { im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; }
}
const _lM = new THREE.Matrix4();
// down on one knee (before the gun is placed), then the left hand goes to the body
function kneel() {
  const B = P.bones, M = P.model; if (!M || !B) return;
  if (LOOT.y0 != null && LOOT.of) { LOOT.of.position.y = LOOT.y0; LOOT.y0 = null; }
  if (!LOOT.k || !onFootNow()) return;
  P.root.updateMatrixWorld(true);
  const k = LOOT.k, yaw = P.root.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw), w = o => o.getWorldPosition(V(0, 0, 0)), L = w(B.LeftUpLeg).distanceTo(w(B.LeftLeg)), dir = (f, u) => V(fx * f, u, fz * f);
  LOOT.of = M; LOOT.y0 = M.position.y; M.position.y -= L * 0.94 * k; P.root.updateMatrixWorld(true);
  aimBone(B.Spine, B.Head, dir(0.75 * k, 1));
  aimBone(B.LeftUpLeg, B.LeftLeg, dir(k, k - 1.001)); aimBone(B.LeftLeg, B.LeftFoot, dir(-0.05, -1)); aimBone(B.RightUpLeg, B.RightLeg, dir(0.05, -1)); aimBone(B.RightLeg, B.RightFoot, dir(-k, k - 1.08));
}
function lootHand() {
  const N = LOOT.now, B = P.bones; if (!N || !B || LOOT.k < 0.2) return; const p = P.root.position, yaw = P.root.rotation.y;
  armTo(B, "Left", V(p.x + Math.sin(yaw) * 0.5, N.e.y + 0.18 + 0.5 * (1 - LOOT.k) + Math.sin(N.t * 14) * 0.03, p.z + Math.cos(yaw) * 0.5), yaw);
}

/* ---- the scope reaches as far as the rifle does: places the scope looks at come to life (their people walk about and can be
   hit) from up to 1,400 m, not only the 250 to 320 m you see with the naked eye ---- */
const SCOPE = { on: false, far: 1400, dx: 0, dz: 1 }, scopeR = near => (SCOPE.on ? SCOPE.far : near);
function updateScope() { const g = GUNS[WPN.cur]; SCOPE.on = !!(P.active && g.scope && WPN.aimK > 0.5 && armedView()); if (SCOPE.on) { SCOPE.dx = -Math.sin(P.camYaw); SCOPE.dz = -Math.cos(P.camYaw); } }
// the mouse wheel turns the scope's zoom: 7, 13 or 22 times
const ZOOM = [9, 5, 3]; SCOPE.z = 0; const scopeZoom = d => { SCOPE.z = Math.max(0, Math.min(2, SCOPE.z - d)); };
function scopeSees(x, z, r) { if (!SCOPE.on) return false; const wx = x - camera.position.x, wz = z - camera.position.z, t = wx * SCOPE.dx + wz * SCOPE.dz; return t > -r && t < SCOPE.far + r && Math.abs(wx * SCOPE.dz - wz * SCOPE.dx) < r + Math.max(0, t) * 0.12; }
const scopeOn = f => { const e = f.g.matrixWorld?.elements, p = f.g.position; return e ? scopeSees(e[12], e[14], 3) : scopeSees(p.x, p.z, 3); };      // (the factory's walkers only have a position)
// a person is as tall as a person: a round that would pass within 45 cm of their middle, from the shins to the top of the head, hits
const TALL = new Set(["walker", "npc", "cop", "soldier", "mate"]), tallY = (b, dy) => (TALL.has(b.kind) ? Math.sign(dy) * Math.max(0, Math.abs(dy) - 0.42) : dy);
/* ---- people out for a stroll: the townspeople with a job are indoors for most of the day, so each town also has people who are
   just about: up and down the main street all day, fewer in the evening, a few at night ---- */
for (const T of TOWNS) {
  const base = townFolk.find(f => f.town === T && f.job === "walk"); if (!base) continue;
  for (let i = 0; i < 16; i++) {
    const p = makePerson(folkGroup, { shirt: [0xc0392b, 0x2e86c1, 0xf0b429, 0x27835a, 0x8e44ad, 0xe8e4da, 0x34495e, 0xd35400][i % 8], hardHat: false }), ox = ((i * 0.37) % 1 - 0.5) * 1.8, oz = ((i * 0.61) % 1 - 0.5) * 1.7;
    const path = (i % 2 ? base.path : [...base.path].reverse()).map(([x, z]) => [x + ox, z + oz]), n = path.length, wp = i % n, a = path[(wp + n - 1) % n], b = path[wp], q = (i * 0.53) % 1;
    p.g.position.set(a[0] + (b[0] - a[0]) * q, T.y + 0.13, a[1] + (b[1] - a[1]) * q); townFolk.push({ p, town: T, job: "stroll", path, wp, sp: 1.0 + ((i * 0.29) % 1) * 0.5, t: i * 1.7, i });
  }
}
const strollHome = f => f.job === "stroll" && f.i >= (dayHour >= 7 && dayHour < 19.5 ? 16 : dayHour >= 6 && dayHour < 22.5 ? 9 : 3);
function realReset() { stopReload(); for (const k in PL.guns) PL.guns[k].mag = undefined; for (const d of RL.drops) scene.remove(d.m); RL.drops.length = 0; LOOT.m.clear(); LOOT.now = null; LOOT.at = -1; }
// ---- where a round lands: the head kills at once, the body takes three or four, the legs twice as many ----
const ZONE = { head: 5, body: 1, legs: 0.45 }, PVP = { head: 6, body: 2.2, legs: 0.9 }, WOUND = 0.14;
const HITMARK = document.createElement("div"); HITMARK.id = "hitmark"; HITMARK.style.cssText = "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none;opacity:0;font:800 34px/1 system-ui,sans-serif;text-align:center;text-shadow:0 0 4px #000;transition:opacity .18s"; document.getElementById("playUI").append(HITMARK);
function hitMark(z, dead) { HITMARK.textContent = "✕"; HITMARK.style.color = z === "head" ? "#ff4030" : z === "legs" ? "#b9c4cc" : "#fff"; if (z === "head" || dead) { const l = document.createElement("div"); l.style.cssText = "font-size:13px;letter-spacing:2px;margin-top:6px"; l.textContent = z === "head" ? "HEADSHOT" : "DOWN"; HITMARK.append(l); } HITMARK.style.opacity = 1; clearTimeout(HITMARK.T); HITMARK.T = setTimeout(() => (HITMARK.style.opacity = 0), z === "head" || dead ? 700 : 160); }
// (for shotBody) which part it meets; null for things that aren't people, false when it goes past the head
const zoneAt = (b, y, side) => { if (!TALL.has(b.kind)) return null; const h = y - (b.y - 1); return h > 1.47 ? (side < 0.24 ? "head" : false) : h > 0.86 ? "body" : "legs"; };
// (for damageBody) what's left of the hit: null when they're only wounded
function woundBy(o, kind, dmg, at, src) {
  const z = src.zone; src.zone = null; if (kind === "mate") { if (src.byPlayer) hitMark(z); return dmg * PVP[z]; }
  const now = clock.elapsedTime; if (now - (o.woundT ?? -99) > 60) o.wound = 0; o.woundT = now; o.wound = (o.wound ?? 0) + dmg * ZONE[z]; const dead = o.wound >= WOUND; if (src.byPlayer) hitMark(z, dead);
  if (dead) { o.wound = 0; return dmg; } if (at) puff(at.clone(), 0x8a0c0c, 0.16, 0.4, V(0, 0.5, 0), 1.1, 0.9); if (kind === "soldier") o.fight = true; credit(src, o, kind, false); return null;
}
/* ==== GUNREAL END ==== */
