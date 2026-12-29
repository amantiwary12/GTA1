/* ==== MATCH START ==== (made from tools/match by install.mjs: don't edit it in the page)
   The friendly deathmatch: everybody in the team against everybody. The server keeps the score and the clock (messages "dm", "rev");
   here: where you start, what you carry (pistol and SMG; the rest is bought), who can be seen, getting up again, the score.
   While DM.on nobody is on the map or has a name over them, except in the 5 seconds of a reveal (dmShows). */
const DM = { on: false, n: 0, k: {}, d: {}, spot: {}, goal: 0, end: 0, rev: 0, show: 0, save: null, entered: 0, seed: 0, beams: [], min: 15 };
const dmMate = m => DM.on && !!DM.tm && !!m && DM.tm[m.id] === DM.tm[NET.id], dmShows = m => !DM.on || performance.now() < DM.show || dmMate(m);
const DMSIDE = [["BLUE", "#4aa8ff"], ["RED", "#ff5a4a"]], dmTotal = s => Object.entries(DM.tm ?? {}).reduce((a, [id, t]) => a + (t === s ? DM.k[id] ?? 0 : 0), 0);
// team against team: each side starts together, the two sides far apart (of the match's own places)
function dmHome(s) { const L = DM.spots, a = L[0], b = L.reduce((x, y) => (Math.hypot(y.x - a.x, y.z - a.z) > Math.hypot(x.x - a.x, x.z - a.z) ? y : x)), h = s ? b : a; return [...L].sort((p, q) => Math.hypot(p.x - h.x, p.z - h.z) - Math.hypot(q.x - h.x, q.z - h.z)).slice(0, 7); }
const dmName = id => (id === NET.id ? netName() : NET.members.get(id)?.name ?? "?");
const dmClock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
// the start places of a match: the same list on every screen, on the roads round one of the world's places, at least 120 m apart
function dmSpots(seed) {
  let q = seed % 2147483646 + 1; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; rnd();
  const C = [{ x: 0, z: 60 }, ...TOWNS, ...AIRPORTS, PARL], c = C[Math.floor(rnd() * C.length)], all = [], out = [];
  for (const R of TROADS) for (const p of R.P ?? R.pts ?? []) all.push({ x: p.x, z: p.z, d: Math.hypot(p.x - c.x, p.z - c.z) + rnd() * 500 }); all.sort((a, b) => a.d - b.d);
  for (const p of all) { if (out.length >= 18) break; if (out.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 120) || desEdge(p.x, p.z) < 30 || deepWaterAt(p.x, p.z, terrainHeight(p.x, p.z)) || siteNear(p, 120)) continue; out.push(p); }
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out;
}
function dmKit(first) {
  if (first) { for (const k in PL.guns) Object.assign(PL.guns[k], { own: false, ammo: 0, mag: undefined }); PL.cash = 1500; }
  for (const [k, n] of [["pistol", 90], ["smg", 180]]) { const g = PL.guns[k]; g.own = true; g.ammo = Math.max(g.ammo, n); } PL.hp = PL.max; PL.armor = 0; selectWeapon(GUNS.findIndex(g => g.key === "smg"));
}
function dmPlace(p) { leaveAnyRide(); specStop(); PL.dead = PL.arrest = null; hideBig(); P.root.rotation.x = 0; NET.wasDead = false; clearWanted(true); placePlayer(p.x, p.z, Math.random() * 6.283); updatePlayTips(); netSendState(); }
function dmEnter() {                                          // (once you're in the game: from the menu you come in when you press Play)
  if (!P.active || DM.entered === DM.n) return; DM.entered = DM.n; DM.spots = dmSpots(DM.seed);
  DM.save ??= { cash: PL.cash, guns: Object.fromEntries(Object.entries(PL.guns).map(([k, g]) => [k, { ...g }])) }; closeShop();
  const side = DM.tm?.[NET.id], H = DM.tm ? dmHome(side) : DM.spots, p = H[(DM.spot[NET.id] ?? 0) % H.length]; dmPlace(p); dmKit(true); if (globalThis.__fpv) { DM.view = FPV.on; FPV.toggle(true); } const g = nearestGuns();
  if (DM.want && !DM.tm) feed("The team server has to be updated for team against team: this match is everybody for themselves.", "alert"); DM.want = false;
  if (DM.tm) showBig(`YOU ARE ${DMSIDE[side][0]}`, `Team against team · first side to ${DM.goal} kills`, side ? "" : "blue"); else showBig("DEATHMATCH", `Everybody for themselves · first to ${DM.goal} kills`, "blue"); setTimeout(() => { if (!PL.dead && !PL.arrest) hideBig(); }, 4000);
  feed(`⚔️ Pistol and SMG are free, the rest you buy. Nearest gun shop: ${g.name}, ${far(g.d)} (${KEYS.label("y")}).`, "ok");
}
function dmUp() {                                             // up again: the start place furthest from everybody
  const M = [...NET.members.values()].filter(m => m.online && m.cur && !m.cur.d), far0 = p => Math.min(1e9, ...M.map(m => Math.hypot(m.cur.x - p.x, m.cur.z - p.z))), S = (DM.tm ? (DM.spots ??= dmSpots(DM.seed), dmHome(DM.tm[NET.id])) : (DM.spots ??= dmSpots(DM.seed))).map(p => [p, Math.min(600, far0(p)) + Math.random() * 200]).sort((a, b) => b[1] - a[1]);
  dmPlace(S[0][0]); dmKit(false);
}
function dmNet(m) {
  const now = performance.now(), was = DM.on; Object.assign(DM, { on: !!m.on, tm: m.tm ?? null, k: m.k ?? {}, d: m.d ?? {}, spot: m.spot ?? {}, goal: +m.goal || 0, seed: +m.seed || 0, n: +m.n || 0, end: now + (+m.left || 0), rev: now + (+m.rev || 0) });
  if (DM.on && !was) { DM.entered = 0; DM.show = 0; } if (DM.on) dmEnter(); const ev = m.ev ?? {};
  if (ev.by && ev.by === NET.id && P.active) { hitMark("body", true); addCash(1500, `for getting ${dmName(ev.down)}`); }
  if (!DM.on && was) dmOver(ev); teamRender();
}
function dmOver(ev) {
  DM.show = 0; dmBeams(false); if (DM.view != null) { FPV.toggle(DM.view); DM.view = null; } const w = ev?.win ?? [], T = DM.tm && w.length ? DM.tm[w[0]] : null, me = T !== null ? T === DM.tm[NET.id] : w.length === 1 && w[0] === NET.id;
  if (DM.save) { PL.cash = DM.save.cash; for (const k in DM.save.guns) Object.assign(PL.guns[k], { mag: undefined }, DM.save.guns[k]); DM.save = null; addCash(0, ""); if (!PL.guns[GUNS[WPN.cur].key]?.own) selectWeapon(0); }
  if (P.active) { if (PL.dead) dmPlace(DM.spots?.[0] ?? SPAWN); PL.hp = PL.max; showBig(me ? "YOU WON!" : "MATCH OVER", T !== null ? `${DMSIDE[T][0]} wins ${dmTotal(T)} to ${dmTotal(1 - T)} · you: ${DM.k[NET.id] ?? 0}` : w.length === 1 ? `${escHTML(dmName(w[0]))}: ${DM.k[w[0]]} kills · you: ${DM.k[NET.id] ?? 0}` : w.length ? "A draw" : "Nobody won", me ? "blue" : ""); setTimeout(() => { if (!PL.dead && !PL.arrest) hideBig(); }, 6000); }
}
function dmReveal(m) { const now = performance.now(); DM.show = now + Math.min(15000, +m.ms || 5000); DM.rev = now + (+m.next || 0); feed("👁️ Everybody's place is shown for 5 seconds: yours too!", "alert"); sfx?.("clear"); }
function dmBeams(on) {
  let i = 0; if (on) for (const m of NET.members.values()) { if (!m.online || !m.cur || m.cur.d || Math.hypot(m.cur.x - camera.position.x, m.cur.z - camera.position.z) < 35) continue; const b = (DM.beams[i] ??= (() => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 260, 8, 1, true).translate(0, 130, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.4, depthWrite: false, fog: false, side: THREE.DoubleSide })); scene.add(o); return o; })()); b.material.color.set(netColor(m)); b.position.set(m.cur.x, m.cur.y, m.cur.z); b.visible = true; i++; }
  for (; i < DM.beams.length; i++) DM.beams[i].visible = false;
}
function updateMatch() {
  if (DM.was !== DM.on) { DM.was = DM.on; document.getElementById("playUI").classList?.toggle("match", DM.on); }
  if (DM.on && (!NET.on || !NET.code)) { DM.on = false; dmOver(null); } if (!DM.on) { if (DM.beams[0]?.visible) dmBeams(false); return; } dmEnter(); dmBeams(dmShows());
}
function dmHud(el) {                                          // the score, where the team list was
  const now = performance.now(), ids = [NET.id, ...[...NET.members.values()].filter(m => m.online).map(m => m.id)].sort((a, b) => (DM.k[b] ?? 0) - (DM.k[a] ?? 0) || (DM.d[a] ?? 0) - (DM.d[b] ?? 0));
  const h = `<div class="hd">⚔️ ${dmClock(DM.end - now)} · FIRST TO ${DM.goal}<br>${DM.tm ? `<span style="color:${DMSIDE[0][1]}">BLUE ${dmTotal(0)}</span> : <span style="color:${DMSIDE[1][1]}">${dmTotal(1)} RED</span><br>` : ""}${dmShows() ? "👁️ EVERYBODY IS SHOWN" : "👁️ SHOWN IN " + dmClock(DM.rev - now)}</div>` + ids.filter((id, i) => i < 7 || id === NET.id).slice(0, 8).map(id => `<div class="mt" style="--c:${DM.tm ? DMSIDE[DM.tm[id] ?? 0][1] : id === NET.id ? netColor({ slot: NET.slot }) : netColor(NET.members.get(id))};padding:2px 8px"><b>${ids.indexOf(id) + 1}. ${escHTML(dmName(id))}</b><span>${DM.k[id] ?? 0} / ${DM.d[id] ?? 0}</span></div>`).join("");
  if (DM.html !== h) { DM.html = h; el.innerHTML = h; }
}
{ const c = document.createElement("style"); c.textContent = "#playUI.match #questCard,#playUI.match #huntCard{display:none!important}"; document.body.append(c); }
// the buttons in the team panel
const DMUI = (() => { const d = document.createElement("div"); d.className = "tp-row"; tp$("tpNote").after?.(d); const b = document.createElement("button"); b.className = "tp-b"; b.id = "tpMatch"; d.append(b); b.onclick = () => { if (DM.on) netSend({ t: "dm", on: false }); else { netSend({ t: "dm", on: true, min: DM.min, goal: 15 }); if (NET.members.size) teamToggle(false); } }; const c = document.createElement("button"); c.className = "tp-b"; c.id = "tpTeams"; d.append(c); c.onclick = () => { DM.want = true; netSend({ t: "dm", on: true, teams: true, min: DM.min, goal: 25 }); if (NET.members.size) teamToggle(false); }; return { d, b, c }; })();
function dmPanel() { const n = 1 + [...NET.members.values()].filter(m => m.online).length; DMUI.b.textContent = DM.on ? "⚔️ Stop the deathmatch" : n < 2 ? "⚔️ Deathmatch (needs 2 players)" : `⚔️ Start a deathmatch (${n} players)`; DMUI.b.disabled = !DM.on && n < 2; DMUI.c.textContent = n < 2 ? "⚔️ Team against team (needs 2 players)" : `⚔️ Team against team (${Math.ceil(n / 2)} v ${Math.floor(n / 2)})`; DMUI.c.disabled = n < 2; DMUI.c.style.display = DM.on ? "none" : ""; }
/* ==== MATCH END ==== */
