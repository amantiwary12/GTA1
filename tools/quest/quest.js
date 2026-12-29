/* ---- THE HEART OF EMBER: the clue adventure, Bunker Zero, the Guardian and the diamond ----
   Made from tools/quest/clues.mjs + quest.js by `node tools/quest/build.mjs`: edit those, not this copy. */
const Q = { list: QUEST_DATA.flatMap((c, k) => c.clues.map((q, j) => ({ t: q[0], riddle: q[1], kind: q[2], arg: q[3], hint: q[5], ch: k, last: j === c.clues.length - 1 }))), i: 0, hold: 0, hinted: false, shown: false, did: null, item: null, at: null, pickT: 0, open: false, cardT: 0, won: false, saveT: 0 };
const questOn = () => P.active && !(HUNT.G && huntOn()) && Q.i < Q.list.length, questPay = i => 100 + Math.round(i * 25 / 50) * 50;
// ---- where things are ----
const questNearest = a => { const p = playerPos(); return a.reduce((b, h) => (Math.hypot(h.x - p.x, h.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? h : b)); };
const BUNK = { u0: -13, u1: 18, v0: -52, v1: -20, H: 8.4, du: 2.5, w: (u, v, y = 0) => V(LAB.x + u, LAB.y + y, LAB.z + v), tank: [-10.4, -47], pillars: [[-6, -28], [11, -28], [-6, -36], [11, -36], [-6, -44], [11, -44]] };
// the Guardian's lair: the crystal cavern, in cave distance s (and lat, sideways); it sleeps at the far end, on the way to the lab
const LAIR = { s0: 78, s1: 156, used: false, crate: null, rings: CAVE_RINGS.filter(r => r.s > 70 && r.s < 164), at: (s, lat, up = 0) => onRing(caveAt(s), lat, up) };
LAIR.where = (x, z) => { let b = LAIR.rings[0], e = Infinity; for (const r of LAIR.rings) { const d = (x - r.x) ** 2 + (z - r.z) ** 2; if (d < e) { e = d; b = r; } } const [lx, lz] = ringRight(b); return { r: b, s: b.s, lat: (x - b.x) * lx + (z - b.z) * lz, y: b.y }; };
LAIR.room = w => Math.max(0.3, w.r.W * 0.575 - 1.1);                     // how far off the middle it can stand (the floor is flat out to 0.575 W)
LAIR.home = LAIR.at(137, 2.2); { const r = caveAt(137); LAIR.yaw = Math.atan2(-r.tx, -r.tz); }      // facing back down the cavern, the way you come in
const QSPOT = {
  well: () => V(VC.x - 4.8, 0, VC.z + (VC.z > 345 ? -5 : 5)), banyan: () => V(VC.x + 7.5, 0, VC.z + 7.5), pond: () => V(VC.x - 26, 0, VC.z - 28), field: () => V(VC.x - 34, 0, VC.z + 13),
  checkpoint: () => JR_DENSE[JR_CHECK], causeway: () => JR_DENSE.reduce((b, p) => (Math.abs(Math.hypot(p.x - LAKE.x, p.z - LAKE.z) - 125) < Math.abs(Math.hypot(b.x - LAKE.x, b.z - LAKE.z) - 125) ? p : b)),
  jailgate: () => jw(0, JAIL.RW + 9), cages: () => jw(0, CAGE.z), yard: () => jw(YARD.x, YARD.z), jail: () => jw(0, 0), clock: () => V(TOWNS[0].x, 0, TOWNS[0].z - 38),
  canal: () => V((CANAL.x0 + CANAL.x1) / 2, 0, Math.max(CANAL.z0 + 4, Math.min(CANAL.z1 - 4, playerPos().z))), flyover: () => V(TOWNS[0].x + 74, 0, Math.max(TOWNS[0].z - 60, Math.min(TOWNS[0].z + 60, playerPos().z))),
  carpark: () => { const d = DECKS.filter(d => !d.seg && Math.hypot(d.x0 - TOWNS[0].x, d.z0 - TOWNS[0].z) < 330).sort((a, b) => b.y - a.y)[0]; return V((d.x0 + d.x1) / 2, d.y, (d.z0 + d.z1) / 2); },
  club: () => V(CLUB.x, 0, CLUB.z), cleaner: () => { const p = clubWorld(20, 0, 24); return V(p.x, 0, p.z); }, tunnel: () => { const t = RIDGE.P.filter(p => p.tun); return t[t.length >> 1] ?? RIDGE.P[0]; },
  parlpool: () => parlW(-70, 0, 0), rotunda: () => parlW(0, 0, 0), senate: () => (PARL.ch === -1 ? playerPos() : parlW(0, 0, -52)), assembly: () => (PARL.ch === 1 ? playerPos() : parlW(0, 0, 52)), lift: () => parlW(PARL.lift.u, 0, PARL.lift.v), skygarden: () => parlW(42, PARL.ROOF, 21),
  warbird: () => milUnits.find(u => u.name === "Shark-mouth warbird").home, lavafoot: () => LAVA.foot, crystals: () => { const r = CAVE_RINGS.reduce((b, r) => (Math.abs(r.s - 117) < Math.abs(b.s - 117) ? r : b)); return V(r.x, r.y, r.z); }, lab: () => V(LAB.x, LAB.y, LAB.z), diamond: () => BUNK.w(2.5, -49.6, 1.1),
};
function questPlace(key) {
  const m = /\+(-?[\d.]+),(-?[\d.]+)$/.exec(key), k = m ? key.slice(0, m.index) : key; let p;
  if (k.startsWith("p:")) p = QSPOT[k.slice(2)]();
  else if (k.startsWith("s:")) p = SITE.find(b => b.name === k.slice(2));
  else if (k.startsWith("m:")) { if (!MAPX.places?.length) mapPlaces(); p = MAPX.places.find(a => a.name === k.slice(2)); }
  else if (k.startsWith("v:")) { const h = villageHomes.find(h => h.name === k.slice(2)); p = h.g.getWorldPosition(V(0, 0, 0)); }
  else if (k.startsWith("w:")) p = Q.house ??= questNearest(WORLD.houses.filter(h => h.kind === k.slice(2)));
  else if (/^t\d:/.test(k)) { const T = TOWNS[+k[1]], job = k.slice(3); p = job ? townFolk.find(f => f.town === T && f.kind === job).p.g.position : T; }
  else { const [x, z] = k.split(",").map(Number); p = V(x, 0, z); }
  return V(p.x + (m ? +m[1] : 0), p.y ?? 0, p.z + (m ? +m[2] : 0));
}
// can you walk 45 m away from a spot? Then you can also walk to it (2 m steps: no wall, deep water or cliff; searched outward first)
function questOut(a) {
  const seen = new Set(["0,0"]), open = [[0, 0, a.y]];
  for (let n = 0; open.length && n < 900; n++) {
    let b = 0; for (let i = 1; i < open.length; i++) if (Math.hypot(open[i][0], open[i][1]) > Math.hypot(open[b][0], open[b][1])) b = i;
    const [i, j, y] = open.splice(b, 1)[0], x = a.x + i * 2, z = a.z + j * 2; if (Math.hypot(i, j) * 2 > 45) return true;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = (i + di) + "," + (j + dj); if (seen.has(k)) continue; const X = x + di * 2, Z = z + dj * 2, Y = groundUnder(X, y + 1.5, Z); if (Math.abs(Y - y) > 1.6 || deepWaterAt(X, Z, Y)) continue;
      const m = shellsNear(Math.min(x, X) - 1, Math.min(z, Z) - 1, Math.max(x, X) + 1, Math.max(z, Z) + 1, []); if (m.length && rayHit(x, y + 1, z, di, 0, dj, 2.2, m)) continue;
      seen.add(k); open.push([i + di, j + dj, Y]);
    }
  }
  return false;
}
// the first clear patch of open ground round a place (under the sky, dry, not in a wall, and you can walk there)
function questFree(p) {
  for (let r = 0; r < 60; r += 2) for (let k = 0; k < (r ? 12 : 1); k++) {
    const x = p.x + Math.cos(k * 0.5236) * r, z = p.z + Math.sin(k * 0.5236) * r, y = terrainHeight(x, z);
    if (deepWaterAt(x, z, y) || Math.abs(groundUnder(x, y + 39, z) - y) > 0.35 || Math.abs(terrainHeight(x + 1, z) - y) > 0.5 || Math.abs(terrainHeight(x, z + 1) - y) > 0.5) continue;
    const m = shellsNear(x - 2, z - 2, x + 2, z + 2, []); if (m.length && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => rayHit(x, y + 0.9, z, a, 0, b, 1.1, m))) continue;
    const at = V(x, y, z); if (questOut(at)) return at;
  }
  return V(p.x, terrainHeight(p.x, p.z), p.z);
}
// ---- the hidden thing and the shooting mark ----
const questProp = (() => {
  const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xf2d9a0, roughness: 0.6, emissive: 0xffa030, emissiveIntensity: 0.35 }), halo = new THREE.MeshBasicMaterial({ color: 0xffb84a, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
  const note = new THREE.Group(); note.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.24), gold)); const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 14), new THREE.MeshStandardMaterial({ color: 0x9c1414, roughness: 0.4 })); seal.position.y = 0.015; note.add(seal); note.rotation.x = 0.9; note.position.y = 0.7;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.4, 28).rotateX(-Math.PI / 2), halo); ring.position.y = 0.06; g.add(note, ring);
  const mark = new THREE.Group(); [[0.6, 0xd02020], [0.44, 0xf4f4f4], [0.28, 0xd02020], [0.12, 0xf4f4f4]].forEach(([r, c], i) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.06, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 })); d.position.set(0, 1.5, i * 0.02); mark.add(d); }); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8), M.wood ?? gold); post.position.set(0, 0.75, -0.05); mark.add(post);
  g.visible = mark.visible = false; scene.add(g, mark); return { g, note, ring, mark };
})();
// ---- the rules: is the open clue solved? ----
function questRide() {
  const u = P.mil, v = P.vehicle;
  if (u) return { tag: `${u.name} ${u.type === "jet" ? "plane" : u.type}`, kmh: Math.abs(u.speed || 0) * 3.6 };
  if (P.heli) return { tag: "helicopter heli", kmh: PL.vel.length() * 3.6 };
  if (P.boat) return { tag: `boat ${P.boat.name ?? ""} ${P.boat.kind ?? ""}`, kmh: PL.vel.length() * 3.6 };
  if (v) return { tag: `${v.name} ${v.kind === "bike" ? "bike" : "car"} ${v.kind} ${v.rig ? "big rig" : ""} ${v.home0 && PARL.cars.some(c => Math.hypot(v.home0.x - c[2], v.home0.z - c[3]) < 1.5) ? "motorcade" : ""}`, kmh: Math.abs(v.drive?.speed ?? 0) * 3.6 };
  return { tag: P.ride ? "passenger" : "foot", kmh: PL.vel.length() * 3.6 };
}
const questHour = s => { const [a, b] = s.split("-").map(Number); return a < b ? dayHour >= a && dayHour <= b : dayHour >= a || dayHour <= b; };
function questMet(arg) {                                                        // every condition of a "go" clue
  const [key, ...cs] = arg.split("|"), p = playerPos(), at = questPlace(key), ride = questRide(); let r = 20;
  for (const c of cs) { const [k, v] = c.split("="); if (k === "r") r = +v;
    else if (k === "by" ? !ride.tag.toLowerCase().includes(v) : k === "kmh" ? ride.kmh < +v : k === "h" ? !questHour(v) : k === "up" ? p.y - terrainHeight(p.x, p.z) < +v : k === "stars" ? WANT.level > +v : k === "unarmed" ? WPN.cur !== 0 : k === "p" ? Math.hypot(p.x, p.z) < 1350 || Math.hypot(p.x, p.z) > 2300 : false) return false; }
  return Math.hypot(p.x - at.x, p.z - at.z) < r && (at.y > -20 || p.y < at.y + 6);
}
const questNorm = s => s.toUpperCase().replace(/[^A-Z0-9.:,/ $-]/g, "").replace(/\s+/g, " ").trim();
function questAnswer(s) {
  const c = Q.list[Q.i]; if (!questOn() || c.kind !== "ask") return false;
  const a = questNorm(s), ok = c.arg.split("/").some(v => v === a || v.replace(/ /g, "") === a.replace(/ /g, "")); if (ok) questSolve(); else { feed("📜 That is not the answer.", "alert"); sfx("tap"); } return ok;
}
function questSolve() {
  const c = Q.list[Q.i], pay = questPay(Q.i), C = QUEST_DATA[c.ch]; if (!c) return;
  addCash(pay, `for solving "${c.t}"`); Q.i++; Object.assign(Q, { hold: 0, hinted: false, shown: false, did: null, at: null, house: null, cardT: 26 }); if (MAPX.wp && Q.wp) { setWaypoint(null); Q.wp = false; }
  if (c.last && C.letter) showQuestBig(`THE LETTER ${C.letter}`, `Number ${C.at} of 12. Chapter "${C.name}" is solved.`);
  if (Q.i >= Q.list.length) { Q.won = true; addCash(1000000, "the Heart of Ember"); showQuestBig("THE HEART OF EMBER", "You followed every clue, and it is yours.", 12); }
  questSave(); questDraw();
}
let questBigT = 0; function showQuestBig(a, b, s = 6) { showBig(a, b, "gold"); questBigT = s; }
function questInteraction(p) {                                                  // what F does for the open clue
  if (!P.active) return null; const goose = huntInteraction(p); if (goose) return goose; const c = (questOn() && Q.list[Q.i]) || { arg: "" };
  if (c.kind === "get" && Q.at && Math.hypot(p.x - Q.at.x, p.z - Q.at.z) < 2.1 && Math.abs(p.y - Q.at.y) < 2.2) { const n = c.arg.split("|")[1]; return { act: () => { feed(`🔎 You found ${n}.`, "ok"); questSolve(); }, label: `Take ${n}` }; }
  if (c.kind === "talk") { const at = questPlace(c.arg); if (Math.hypot(p.x - at.x, p.z - at.z) < 3.6 && Math.abs(p.y - at.y) < 2) return { act: () => { feed("💬 \"Voss? ... Yes. I remember. Read this.\"", "ok"); questSolve(); }, label: "Ask about Dr. Voss" }; }
  if (c.arg.includes("by=forklift") && Math.hypot(p.x - 31.5, p.z + 1) < 3.4) return { act: () => feed("🔑 This one has no key. The one in front of Warehouse A does."), label: "Try the forklift on the dock" };
  const cr = LAIR.crate; if (cr && BEAST.awake && !BEAST.dead && !LAIR.used && Math.hypot(p.x - cr.x, p.z - cr.z) < 2.2 && Math.abs(p.y - cr.y) < 2.5) return { act: () => { LAIR.used = true; PL.hp = PL.max; PL.armor = 100; const g = PL.guns[GUNS[WPN.cur].key]; if (g?.own && WPN.cur) g.ammo += GUNS[WPN.cur].pack; feed("📦 Voss left a crate: health, armour and ammunition.", "ok"); }, label: "Open Voss's crate" };
  return gemInteraction(p);
}
// ---- save and restart ----
function questSave() { try { localStorage.setItem("heart-of-ember", JSON.stringify({ i: Q.i, cash: PL.cash, guns: PL.guns, back: BEAST.dead ? BEAST.back : 0, gems: GEMS.bag, gone: GEMS.list ? GEMS.list.flatMap((g, i) => (g.t > 0 ? [[i, Math.round(g.t)]] : [])) : GEMS.pre })); } catch {} }
function questReset() { Object.assign(Q, { i: 0, hold: 0, hinted: false, shown: false, did: null, at: null, house: null, won: false, cardT: 26 }); GEMS.bag.fill(0); GEMS.pre = []; if (GEMS.list) { for (const g of GEMS.list) g.t = 0; GEMS.place(); } beastHome(); try { localStorage.removeItem("heart-of-ember"); } catch {} questDraw(); }
// ---- the journal (J) and the card on the right ----
const QUI = (() => {
  const css = document.createElement("style"); css.textContent = `
#questCard{position:absolute;right:16px;top:132px;width:270px;padding:10px 13px;border-radius:10px;background:rgba(14,12,10,.78);border-left:3px solid #f0a030;color:#eadfca;font:13px/1.45 Georgia,serif;cursor:pointer;pointer-events:auto}
#questCard b{display:block;color:#ffcf7a;font:600 12.5px system-ui,sans-serif;margin-bottom:3px}#questCard.small span{display:none}#questCard em{display:block;margin-top:4px;color:#a9ecff;font:600 12.5px system-ui,sans-serif}
#quest{position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.45)}
#quest .page{width:min(720px,92vw);max-height:84vh;overflow:auto;padding:26px 32px;border-radius:8px;background:linear-gradient(160deg,#efe0bd,#d9c294);color:#2f2417;font:17px/1.6 Georgia,serif;box-shadow:0 20px 70px rgba(0,0,0,.6)}
#quest h2{margin:0;font-size:25px}#quest h3{margin:16px 0 4px;font-size:19px}#quest .by{opacity:.7;font-size:14px}#quest .riddle{font-size:19px;font-style:italic;margin:6px 0 14px}
#quest input{font:18px Georgia,serif;padding:8px 12px;width:60%;border:1px solid #8a7248;border-radius:5px;background:#fff8e6;color:#2f2417}#quest button{font:600 14px system-ui,sans-serif;margin:4px 8px 4px 0;padding:9px 14px;border:0;border-radius:6px;background:#5b3d18;color:#ffe9c2;cursor:pointer}
#quest .lt{display:inline-block;width:37px;height:46px;margin:3px;text-align:center;border:1px solid #8a7248;border-radius:4px;font:700 20px/27px Georgia,serif;background:rgba(255,255,255,.35)}#quest .lt i{display:block;font:11px/12px system-ui,sans-serif;opacity:.75}#quest ol{margin:4px 0 0;padding-left:26px;font-size:14px;opacity:.85}
#beastBar{position:absolute;left:50%;top:84px;width:420px;max-width:60vw;transform:translateX(-50%);display:none;color:#ffd9c9;font:700 13px system-ui,sans-serif;text-align:center;letter-spacing:2px}#beastBar div{height:11px;margin-top:5px;border-radius:6px;background:#b3201a;box-shadow:0 0 14px #ff4a2a}`; (document.head ?? document.body).append(css);
  const el = (tag, up, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; up?.append(e); return e; };
  const card = el("div"); card.id = "questCard"; playUI.append(card); const root = el("div"); root.id = "quest"; document.body.append(root); const bar = el("div"); bar.id = "beastBar"; el("span", bar, "", "THE GUARDIAN"); const fill = el("div", bar); playUI.append(bar);
  card.onclick = () => questToggle(true); root.onclick = e => { if (e.target === root) questToggle(false); }; for (const k of ["keydown", "keyup"]) root.addEventListener?.(k, e => { e.stopPropagation(); if (k === "keydown" && (e.key === "Escape" || (e.key.toLowerCase() === "j" && e.target.tagName !== "INPUT"))) questToggle(false); });
  return { el, card, root, bar, fill };
})();
function questToggle(on = !Q.open) { Q.open = on; QUI.root.style.display = on ? "flex" : "none"; if (on) { keys.clear(); WPN.trigger = false; document.exitPointerLock?.(); Q.cardT = 0; } questDraw(); }
function questDraw() {
  const { el, card, root } = QUI, c = Q.list[Q.i], n = Q.list.length; card.textContent = ""; card.className = Q.cardT > 0 ? "" : "small"; card.style.display = !(HUNT.G && huntOn()) && (c || gemCount()) ? "block" : "none";
  if (c) { el("b", card, "", `📜 ${Q.i + 1}/${n} ${c.t} · J`); el("span", card, "", c.riddle); } if (gemCount()) el("em", card, "", `💎 ${gemCount()} crystal${gemCount() > 1 ? "s" : ""}, worth ${money(gemWorth())}`);
  if (!Q.open) return; if (HUNT.G && huntOn()) return huntPage(); root.textContent = ""; const pg = el("div", root, "page"), C = QUEST_DATA[c ? c.ch : QUEST_DATA.length - 1]; if (HUNT.G) huntTabs(pg);
  el("h2", pg, "", c ? `Chapter ${c.ch + 1}: ${C.name}` : "The Heart of Ember is yours"); el("div", pg, "by", C.intro);
  if (c) {
    el("h3", pg, "", `Clue ${Q.i + 1} of ${n}: ${c.t}`); el("div", pg, "riddle", c.riddle);
    if (c.kind === "ask") { const i = el("input", pg); i.placeholder = "Your answer"; i.onkeydown = e => { if (e.key === "Enter") questAnswer(i.value); }; el("button", pg, "", "Answer").onclick = () => questAnswer(i.value); setTimeout(() => i.focus?.(), 60); }
    const cost = 50 + Math.round(Q.i / 5) * 10, buy = (k, price) => { if (PL.cash < price) return feed("💸 You can't pay for that yet.", "alert"); addCash(-price, "for a hint"); Q[k] = true; if (k === "shown") { const p = Q.at ?? questPlace(c.arg.split("|")[0]); setWaypoint(p.x, p.z); Q.wp = true; } questDraw(); };
    const row = el("div", pg); if (Q.hinted) el("div", row, "by", `Hint: ${c.hint}`); else el("button", row, "", `Buy a hint (${money(cost)})`).onclick = () => buy("hinted", cost);
    if ((c.kind === "get" || c.kind === "talk" || c.kind === "go" || c.kind === "shoot") && !/^0,0/.test(c.arg) && c.ch < 12) { if (!Q.shown) el("button", row, "", `Mark it on the map (${money(cost * 4)})`).onclick = () => buy("shown", cost * 4); else el("div", row, "by", "It is marked on your map."); }
    el("button", row, "", "Wait one hour").onclick = () => { dayHour = (dayHour + 1) % 24; feed(`🕐 You wait. It is ${String(Math.floor(dayHour)).padStart(2, "0")}:00.`); };
  }
  el("h3", pg, "", "The letters"); const lt = el("div", pg); QUEST_DATA.forEach((k, j) => { if (!k.letter) return; const got = Q.i >= n || (c && c.ch > j), d = el("span", lt, "lt", got ? k.letter : "·"); el("i", d, "", got ? k.at : "?"); });
  el("h3", pg, "", "Crystals"); el("div", pg, "by", gemCount() ? `You carry ${GEMS.kinds.map(([n], k) => (GEMS.bag[k] ? `${GEMS.bag[k]} ${n}` : "")).filter(Boolean).join(", ")}: ${money(gemWorth())}, or ${money(gemWorth(1.5))} at the Assay Office in Copper Creek. Other buyers are marked 💎 on the map. Put your gun away first.` : "Loose crystals grow in the Crystal Caves, west of the village. Hardware and general stores buy them.");
  el("h3", pg, "", `Solved: ${Q.i}`); const ol = el("ol", pg); Q.list.slice(Math.max(0, Q.i - 12), Q.i).reverse().forEach(k => el("li", ol, "", k.t)); el("button", pg, "", "Close (J)").onclick = () => questToggle(false);
}
addEventListener("keydown", e => { if (e.key?.toLowerCase() !== "j" || e.repeat || e.ctrlKey || e.metaKey || GAME.state !== "play" || !P.active) return; questToggle(); });
// ---- Bunker Zero: a hidden door in the north wall of Facility 7, a passage and a hall ----
{
  const g = new THREE.Group(), B = BUNK, conc = vtm(VT.concrete, 0xa3a39c), floor = vtm(VT.concrete, 0x6f7276, { rough: 0.6 }), steel = new THREE.MeshStandardMaterial({ color: 0x39424a, roughness: 0.45, metalness: 0.75 }), red = new THREE.MeshBasicMaterial({ color: 0xc42a16 }), tube = new THREE.MeshBasicMaterial({ color: 0xe6f2ff }), slime = new THREE.MeshStandardMaterial({ color: 0x1c5a3c, emissive: 0x2cff9a, emissiveIntensity: 0.55, roughness: 0.2 }), rust = new THREE.MeshStandardMaterial({ color: 0x6d3c22, roughness: 0.9, metalness: 0.2 });
  g.position.set(LAB.x, LAB.y, LAB.z); scene.add(g); const w = B.u1 - B.u0, d = B.v1 - B.v0, cu = (B.u0 + B.u1) / 2, cv = (B.v0 + B.v1) / 2, du = B.du;
  box(g, 4, 0.4, 5.2, floor, du, -0.4, -17.9); box(g, 4, 0.4, 5.2, conc, du, 3.4, -17.9); for (const s of [-1, 1]) box(g, 0.5, 3.4, 5.2, conc, du + s * 1.85, 0, -17.9);
  box(g, w + 1, 0.4, d + 1, floor, cu, -0.4, cv); box(g, w + 1, 0.5, d + 1, conc, cu, B.H, cv); holedWall(g, B.u0, B.u1, B.v1, 0.6, 0, B.H, [[du - 1.6, du + 1.6, 0, 3.4]], conc); box(g, w + 1, B.H, 0.6, conc, cu, 0, B.v0); for (const u of [B.u0, B.u1]) box(g, 0.6, B.H, d, conc, u, 0, cv);
  for (const [u, v] of B.pillars) { box(g, 1.7, B.H, 1.7, conc, u, 0, v); box(g, 1.9, 0.5, 1.9, steel, u, 0, v); box(g, 1.74, 0.1, 1.74, red, u, 3, v); }
  for (const u of [B.u0 + 0.8, B.u1 - 0.8]) for (let v = -24; v > -50; v -= 6) { cyl(g, 0.16, B.H, rust, u, 0, v, 10); box(g, 0.5, 1.6, 1.2, steel, u, 0, v - 3); }
  for (let i = 0; i < 4; i++) box(g, w, 0.35, 0.35, steel, cu, B.H - 0.6, B.v1 - 4 - i * 8); box(g, 2.4, 0.25, 2.4, steel, du, 0, -49.6); cyl(g, 0.55, 0.9, conc, du, 0.2, -49.6, 8);
  for (const [u, v] of [[-8, -33], [13, -33], [du, -24], [du, -42]]) { box(g, 2.6, 0.16, 0.5, steel, u, 7.1, v); box(g, 2.4, 0.06, 0.32, tube, u, 7.04, v); for (const s of [-1, 1]) cyl(g, 0.03, B.H - 7.2, steel, u + s, 7.2, v, 6); }
  { const [u, v] = B.tank; cyl(g, 1.5, 0.5, steel, u, 0, v, 24); cyl(g, 1.25, 0.06, slime, u, 0.5, v, 24); cyl(g, 1.5, 0.6, steel, u, 4.2, v, 24); cyl(g, 0.3, B.H - 4.8, rust, u, 4.8, v, 10);      // the tank it broke out of
    for (let i = 0; i < 11; i++) { const a = i * 0.571 + 1.3; if (i === 3 || i === 4 || i === 5) continue; const h = 0.5 + ((i * 37) % 11) * 0.16, m = new THREE.Mesh(new THREE.BoxGeometry(0.62, h, 0.04), M.glass); m.position.set(u + Math.cos(a) * 1.36, 0.5 + h / 2, v + Math.sin(a) * 1.36); m.rotation.y = Math.PI / 2 - a; g.add(m); }
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.5 - i * 0.035, 12).rotateX(-Math.PI / 2), slime); m.position.set(u + 1.9 + i * 0.55, 0.012 + i * 0.0005, v + 0.5 + Math.sin(i * 1.7) * 0.35); m.scale.set(1, 1, 0.6); g.add(m); } }
  mergeStatic(g); worldUV(g); g.updateMatrixWorld(true); villageShells.push({ bbox: new THREE.Box3().setFromObject(g).expandByScalar(0.5), meshes: g.children.filter(m => m.isMesh) });
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.05, 0.5), steel); door.position.copy(B.w(du, -15.05, 1.52)); scene.add(door); door.updateMatrixWorld(true); B.door = door; B.shell = { bbox: new THREE.Box3().setFromObject(door).expandByScalar(0.3), meshes: [door] }; villageShells.push(B.shell); B.k = 0;
  B.lamps = Array.from({ length: 12 }, (_, i) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0x301008 })); l.position.copy(B.w(du - 0.9 + (i % 6) * 0.36, -14.6, 3.45 - Math.floor(i / 6) * 0.2 + 0.2)); scene.add(l); return l; });
  ugLight(B.w(-8, -33, 6.6), 0xd4e4ff, 95, 26); ugLight(B.w(13, -33, 6.6), 0xd4e4ff, 95, 26); ugLight(B.w(du, -45.5, 4.6), 0xff7a40, 42, 24);      // three only: underground you get the nearest three
  // the diamond: a cut stone that burns from inside
  const ring = (n, r, y, o) => Array.from({ length: n }, (_, i) => V(Math.cos((i + o) / n * Math.PI * 2) * r, y, Math.sin((i + o) / n * Math.PI * 2) * r)), pts = [...ring(8, 0.17, 0.16, 0), ...ring(8, 0.255, 0.095, 0.5), ...ring(16, 0.31, 0.02, 0), ...ring(8, 0.15, -0.17, 0.5), V(0, -0.36, 0)], tri = [], n = V(0, 0, 0), e1 = V(0, 0, 0), e2 = V(0, 0, 0);
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) { n.crossVectors(e1.subVectors(pts[j], pts[i]), e2.subVectors(pts[k], pts[i])); if (n.length() < 1e-6) continue; n.normalize(); const d = n.dot(pts[i]); let up = 0, dn = 0; for (const p of pts) { const h = n.dot(p) - d; if (h > 1e-5) up++; else if (h < -1e-5) dn++; } if (up && dn) continue; for (const p of up ? [pts[i], pts[k], pts[j]] : [pts[i], pts[j], pts[k]]) tri.push(p.x, p.y, p.z); }
  const cut = new THREE.BufferGeometry(); cut.setAttribute("position", new THREE.Float32BufferAttribute(tri, 3)); cut.computeVertexNormals();
  B.gemMat = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, vertexShader: "varying vec3 vN, vW, vL; void main() { vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vL = position; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float uT; varying vec3 vN, vW, vL;
float hs(vec3 p) { return fract(sin(dot(floor(p), vec3(12.99, 78.23, 37.72))) * 43758.5); }
void main() { vec3 N = normalize(vN), E = normalize(vW - cameraPosition), R = reflect(E, N), I = refract(E, N, 0.42); float f = pow(1.0 - abs(dot(E, N)), 3.0);
  vec3 q = I * 2.6 + vL * 9.0; float a = hs(q + 3.0), b = hs(q.zxy * 1.7 + 11.0), fire = pow(a, 3.0);                    // the facets on the far side, seen through the stone
  vec3 c = mix(vec3(0.16, 0.0, 0.01), vec3(0.95, 0.07, 0.02), a); c = mix(c, vec3(1.0, 0.5, 0.1), fire * 0.8); c += vec3(1.0, 0.75, 0.45) * pow(b, 9.0) * 1.5;
  c += vec3(1.0, 0.92, 0.85) * (pow(max(0.0, sin(R.x * 9.0 + R.y * 13.0 + R.z * 7.0 + uT * 0.4)), 14.0) * 1.3 + f * 0.5); gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const gem = new THREE.Group(); gem.add(new THREE.Mesh(cut, B.gemMat)); { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,120,60,.55)"); gr.addColorStop(0.4, "rgba(255,60,20,.16)"); gr.addColorStop(1, "rgba(255,40,10,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); h.scale.setScalar(1.9); gem.add(h); } gem.position.copy(B.w(du, -49.6, 1.55)); scene.add(gem); B.gem = gem;
  { const c = new THREE.Group(), gl = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 1.12, 28, 1, true).translate(0, 0.56, 0), new THREE.MeshStandardMaterial({ color: 0x9fd4e8, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false })), top = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.07, 28), steel); top.position.y = 1.14; c.add(gl, top);      // the case: it slides down into the pedestal
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.12, 0.035), steel); b.position.set(Math.cos(i * Math.PI / 2 + 0.78) * 0.48, 0.56, Math.sin(i * Math.PI / 2 + 0.78) * 0.48); c.add(b); } c.position.copy(B.w(du, -49.6, 1.1)); scene.add(c); B.glass = c; B.caseK = 0; }
}
// ---- Voss's crate, at the near end of the cavern: it opens once a fight (questInteraction) ----
{
  const r = caveAt(LAIR.s0 + 12), lat = [-3.2, -2.8, -2.4, 3.2, 2.8, 2.4].find(l => { const q = onRing(r, l); return !postsNear(q.x, q.z).some(o => Math.hypot(o.x - q.x, o.z - q.z) < o.r + 1.2); }) ?? -2.4, c = onRing(r, lat), g = new THREE.Group();
  const rust = new THREE.MeshStandardMaterial({ color: 0x6d3c22, roughness: 0.9, metalness: 0.2 }), band = new THREE.MeshStandardMaterial({ color: 0x39424a, roughness: 0.45, metalness: 0.75 });
  box(g, 1.5, 0.8, 0.9, rust, 0, 0, 0); for (const x of [-0.52, 0.52]) box(g, 0.08, 0.82, 0.94, band, x, 0, 0); box(g, 1.56, 0.06, 0.96, band, 0, 0.8, 0);
  g.position.set(c.x, groundUnder(c.x, c.y + 1.5, c.z), c.z); g.rotation.y = Math.atan2(r.tx, r.tz) + 0.3; scene.add(g); LAIR.crate = g.position;
}
// ---- the Guardian: one smooth body grown round its bones (no eyes, long arms, claws, legs that bend backwards) ----
const BEAST = { again: 180, back: 0, max: 12, hp: 12, awake: false, dead: false, mode: "sleep", t: 0, cd: 3, yaw: LAIR.yaw, step: 0, stun: 0, pos: LAIR.home.clone(), floor: LAIR.home.y, dir: V(0, 0, 1) };
function* growBeast() {                                                         // (a generator: built a few ms per frame, see updateBeast)
  const BN = { hips: [null, 0, 1.15, 0], spine: ["hips", 0, 1.33, 0.02], chest: ["spine", 0, 1.6, 0.05], neck: ["chest", 0, 1.92, 0.08], head: ["neck", 0, 2.06, 0.16] }, S = [];
  for (const [n, s] of [["L", 1], ["R", -1]]) Object.assign(BN, { ["arm" + n]: ["chest", s * 0.34, 1.82, 0.02], ["fore" + n]: ["arm" + n, s * 0.49, 1.44, -0.01], ["hand" + n]: ["fore" + n, s * 0.61, 1.0, 0.15], ["thigh" + n]: ["hips", s * 0.15, 1.1, 0.02], ["shin" + n]: ["thigh" + n, s * 0.23, 0.73, 0.18], ["meta" + n]: ["shin" + n, s * 0.25, 0.42, -0.13], ["foot" + n]: ["meta" + n, s * 0.26, 0.09, -0.02] });
  const add = (b, a, c, r0, r1) => S.push({ b, a, c, r0, r1 }), two = (b, a, c, r0, r1) => { for (const [n, s] of [["L", 1], ["R", -1]]) add(b + n, [a[0] * s, a[1], a[2]], [c[0] * s, c[1], c[2]], r0, r1); }, both = (b, a, c, r0, r1) => { for (const s of [1, -1]) add(b, [a[0] * s, a[1], a[2]], [c[0] * s, c[1], c[2]], r0, r1); };
  // starved: a deep cage of ribs over hardly any belly, a ridge of vertebrae, long cords in the arms; the head is a long eyeless skull
  const fine = (b, a, c, r0, r1, k = 0.018) => { add(b, a, c, r0, r1); S[S.length - 1].k = k; }, fineB = (b, a, c, r0, r1, k) => { for (const s of [1, -1]) fine(b, [a[0] * s, a[1], a[2]], [c[0] * s, c[1], c[2]], r0, r1, k); };
  add("hips", [0, 1.13, 0], [0, 1.2, -0.01], 0.13, 0.11); both("hips", [0.05, 1.24, 0.02], [0.17, 1.17, 0.03], 0.045, 0.05); add("spine", [0, 1.24, -0.02], [0, 1.45, -0.01], 0.085, 0.1); add("chest", [0, 1.5, 0.03], [0, 1.74, 0.05], 0.15, 0.185); both("chest", [0.06, 1.76, 0.13], [0.2, 1.8, 0.08], 0.05, 0.06); both("chest", [0.2, 1.74, -0.08], [0.11, 1.46, -0.08], 0.075, 0.04); both("chest", [0.03, 1.95, -0.03], [0.27, 1.88, -0.03], 0.075, 0.085);
  for (let i = 0; i < 7; i++) { const y = 1.79 - i * 0.062, w = [0.15, 0.19, 0.21, 0.215, 0.205, 0.18, 0.14][i], d = 0.02 * i, P = [[0.02, y + 0.05, -0.17], [w * 0.8, y + 0.02, -0.12], [w * 1.02, y - 0.03, 0.02], [w * 0.82, y - 0.075, 0.15 - d * 0.3], [0.035 + d * 0.5, y - 0.07 - d * 0.3, 0.215 - d * 0.55]]; for (let q = 0; q < 4; q++) fineB("chest", P[q], P[q + 1], 0.0195, q === 3 ? 0.015 : 0.0195, 0.014); }
  for (let i = 0; i < 13; i++) { const u = i / 12, y = 1.16 + u * 0.82, z = -0.12 - Math.sin(u * 3.1) * 0.085 + (u > 0.85 ? (u - 0.85) * 0.5 : 0), b = y < 1.25 ? "hips" : y < 1.52 ? "spine" : y < 1.9 ? "chest" : "neck"; fine(b, [0, y, z + 0.03], [0, y - 0.012, z - 0.028], 0.03, 0.014, 0.016); }
  add("neck", [0, 1.88, 0.02], [0, 2.05, 0.13], 0.075, 0.065); fineB("neck", [0.05, 1.86, 0.1], [0.045, 2.06, 0.17], 0.017, 0.014, 0.02); fineB("neck", [0.09, 1.9, 0.0], [0.06, 2.08, 0.1], 0.02, 0.016, 0.02);
  add("head", [0, 2.16, 0.02], [0, 2.17, 0.2], 0.1, 0.095); add("head", [0, 2.21, -0.16], [0, 2.18, 0.05], 0.05, 0.09); add("head", [0, 2.145, 0.24], [0, 2.115, 0.43], 0.078, 0.05); fineB("head", [0.075, 2.17, 0.12], [0.05, 2.14, 0.36], 0.026, 0.018, 0.02); fineB("head", [0.055, 2.225, 0.14], [0.03, 2.25, -0.18], 0.016, 0.012, 0.014); fineB("head", [0.02, 2.145, 0.47], [0.012, 2.135, 0.485], 0.012, 0.012, 0.012);
  two("arm", [0.31, 1.85, -0.01], [0.38, 1.79, 0], 0.095, 0.09); two("arm", [0.38, 1.78, 0.01], [0.48, 1.46, -0.02], 0.062, 0.046); two("arm", [0.4, 1.7, 0.05], [0.46, 1.55, 0.03], 0.046, 0.03); two("arm", [0.43, 1.7, -0.05], [0.485, 1.48, -0.05], 0.04, 0.034); two("fore", [0.49, 1.45, -0.02], [0.6, 1.02, 0.14], 0.05, 0.031); two("fore", [0.52, 1.4, 0.01], [0.565, 1.2, 0.07], 0.048, 0.028); two("fore", [0.5, 1.4, -0.03], [0.6, 1.08, 0.1], 0.03, 0.018); two("hand", [0.61, 1.0, 0.15], [0.63, 0.89, 0.2], 0.04, 0.05);
  const tips = []; for (const [d, f] of [[-0.05, 0.02], [-0.015, 0.055], [0.022, 0.05], [0.056, 0.025]]) { two("hand", [0.63 + d * 0.8, 0.87, 0.2 + f * 0.4], [0.635 + d * 1.3, 0.76, 0.23 + f], 0.021, 0.019); two("hand", [0.635 + d * 1.3, 0.76, 0.23 + f], [0.63 + d * 1.6, 0.64, 0.2 + f], 0.019, 0.012); tips.push(["hand", 0.63 + d * 1.6, 0.635, 0.2 + f, 0, -1, -0.45, 0.17]); } two("hand", [0.6, 0.93, 0.2], [0.545, 0.83, 0.27], 0.024, 0.015); tips.push(["hand", 0.543, 0.825, 0.272, -0.4, -1, 0.1, 0.13]);
  two("thigh", [0.13, 1.1, 0.01], [0.23, 0.74, 0.17], 0.095, 0.062); two("thigh", [0.17, 1.02, 0.06], [0.225, 0.82, 0.17], 0.066, 0.052); two("thigh", [0.14, 1.06, -0.08], [0.2, 0.84, 0.05], 0.072, 0.04); two("shin", [0.23, 0.73, 0.17], [0.25, 0.43, -0.12], 0.062, 0.036); two("shin", [0.235, 0.67, 0.06], [0.245, 0.52, -0.08], 0.052, 0.032); two("meta", [0.25, 0.42, -0.13], [0.26, 0.1, -0.03], 0.052, 0.05); two("foot", [0.26, 0.075, -0.03], [0.27, 0.055, 0.12], 0.058, 0.052);
  for (const d of [-0.055, 0.005, 0.06]) { two("foot", [0.27 + d * 0.7, 0.05, 0.1], [0.275 + d * 1.4, 0.04, 0.27 - Math.abs(d) * 0.5], 0.038, 0.026); tips.push(["foot", 0.275 + d * 1.4, 0.045, 0.285 - Math.abs(d) * 0.5, 0, -0.35, 1, 0.1]); }
  const dist = (s, x, y, z) => { const ax = s.c[0] - s.a[0], ay = s.c[1] - s.a[1], az = s.c[2] - s.a[2], px = x - s.a[0], py = y - s.a[1], pz = z - s.a[2], h = Math.max(0, Math.min(1, (px * ax + py * ay + pz * az) / (ax * ax + ay * ay + az * az))); return Math.hypot(px - ax * h, py - ay * h, pz - az * h) - s.r0 - (s.r1 - s.r0) * h; };
  // the skin: a smooth union of those limbs, sampled on a grid and turned into one surface (surface nets)
  const e = 0.0155, O = [-0.8, -0.02, -0.4], N = [104, 151, 62], F = new Float32Array(N[0] * N[1] * N[2]).fill(1), id = (i, j, k) => i + N[0] * (j + N[1] * k), R3 = [0, 1, 2];
  for (const s of S) { const K = s.k ?? 0.04, m = Math.max(s.r0, s.r1) + 0.06, lo = R3.map(a => Math.max(0, Math.floor((Math.min(s.a[a], s.c[a]) - m - O[a]) / e))), hi = R3.map(a => Math.min(N[a] - 1, Math.ceil((Math.max(s.a[a], s.c[a]) + m - O[a]) / e)));
    for (let k = lo[2]; k <= hi[2]; k++, yield) for (let j = lo[1]; j <= hi[1]; j++) for (let i = lo[0]; i <= hi[0]; i++) { const d = dist(s, O[0] + i * e, O[1] + j * e, O[2] + k * e), q = id(i, j, k), f = F[q], h = Math.max(K - Math.abs(f - d), 0) / K; F[q] = Math.min(f, d) - h * h * K * 0.25; } }
  const at = new Map(), pos = [], idx = []; for (let k = 0; k < N[2] - 1; k++, yield) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) { let n = 0, sx = 0, sy = 0, sz = 0; const v = []; for (let c = 0; c < 8; c++) v.push(F[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]); if (v.every(a => a < 0) || v.every(a => a >= 0)) continue;
    for (let c = 0; c < 8; c++) for (const b of [1, 2, 4]) if (!(c & b) && (v[c] < 0) !== (v[c | b] < 0)) { const t = v[c] / (v[c] - v[c | b]); sx += (c & 1) + (b === 1 ? t : 0); sy += (c >> 1 & 1) + (b === 2 ? t : 0); sz += (c >> 2) + (b === 4 ? t : 0); n++; } at.set(id(i, j, k), pos.length / 3); pos.push(O[0] + (i + sx / n) * e, O[1] + (j + sy / n) * e, O[2] + (k + sz / n) * e); }
  for (const q of at.keys()) { const i = q % N[0], j = Math.floor(q / N[0]) % N[1], k = Math.floor(q / N[0] / N[1]); for (const [a, b, c, u, w] of [[1, 0, 0, N[0], N[0] * N[1]], [0, 1, 0, N[0] * N[1], 1], [0, 0, 1, 1, N[0]]]) { const f0 = F[q] < 0, f1 = F[id(i + a, j + b, k + c)] < 0; if (f0 === f1) continue; const A = at.get(q), B = at.get(q - u), C = at.get(q - u - w), D = at.get(q - w); if (B == null || C == null || D == null) continue; f0 ? idx.push(A, B, C, A, C, D) : idx.push(A, C, B, A, D, C); } }
  const geo = new THREE.BufferGeometry(), nv = pos.length / 3, names = Object.keys(BN), col = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const nr = geo.attributes.normal, A = new THREE.Color(0x4d4650), Bc = new THREE.Color(0xd2c0ae), cc = new THREE.Color();
  yield; const ss = (a, b, q) => { const k = Math.max(0, Math.min(1, (q - a) / (b - a))); return k * k * (3 - 2 * k); };      // (a soft step)
  for (let v = 0; v < nv; v++) { if (v % 100 === 0) yield; const [x, y, z] = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], w = {}; for (const s of S) { const d = dist(s, x, y, z); if (d < 0.11) w[s.b] = Math.max(w[s.b] ?? 0, Math.exp(-Math.max(0, d + 0.02) / 0.02)); } const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((a, t) => a + t[1], 0) || 1; top.forEach(([b, q], i) => { si[v * 4 + i] = names.indexOf(b); sw[v * 4 + i] = q / sum; }); if (!top.length) sw[v * 4] = 1;
    let bone = 0; for (const s of S) if (s.k) { const d = dist(s, x, y, z); if (d < 0.012) bone = Math.max(bone, 1 - Math.max(0, d) / 0.012); } const pale = ss(1.0, 1.7, y) * (1 - ss(0.3, 0.6, Math.abs(x))), n = 0.5 + 0.5 * Math.sin(x * 41 + y * 23) * Math.sin(y * 37 - z * 29); cc.copy(A).lerp(Bc, Math.min(1, 0.12 + pale * 0.3 + bone * 0.62 + n * 0.1)); col.set([cc.r, cc.g, cc.b], v * 3); uv[v * 2] = (x + z * 0.8) * 3; uv[v * 2 + 1] = y * 3; }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); geo.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
  // its skin: wet, creased and blotched, thin enough to show the veins, and what runs in them glows like the crystals it lives on (red when it's badly hurt)
  const U = { uV: { value: 0.5 }, uC: { value: new THREE.Color(0x35c8ff) }, uD: { value: 0 } }, hide = (o, key) => { const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.4, metalness: 0 }, o)); m.name = "beast"; m.customProgramCacheKey = () => "beast"; m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vR;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvR = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vR; uniform float uV, uD; uniform vec3 uC; float bH, bV, bW;
float bh(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float bn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
  return mix(mix(mix(bh(i), bh(i + e.yxx), f.x), mix(bh(i + e.xyx), bh(i + e.yyx), f.x), f.y), mix(mix(bh(i + e.xxy), bh(i + e.yxy), f.x), mix(bh(i + e.xyy), bh(i + e.yyy), f.x), f.y), f.z); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
{ vec3 p = vR + 0.02 * vec3(bn(vR * 24.0), bn(vR * 24.0 + 9.0), bn(vR * 24.0 + 17.0)); float n1 = bn(p * 9.0), n2 = bn(p * 31.0), n3 = bn(vR * vec3(160.0, 90.0, 160.0)), n4 = bn(vR * 420.0), near1 = 1.0 - smoothstep(0.001, 0.006, length(fwidth(vR)));
  float cr = 1.0 - smoothstep(0.0, 0.09, abs(bn(p * vec3(22.0, 60.0, 22.0)) - 0.5)), v1 = 1.0 - smoothstep(0.0, 0.018, abs(bn(p * 7.0 + 3.0) - 0.5)), v2 = 1.0 - smoothstep(0.0, 0.028, abs(bn(p * 17.0 + 21.0) - 0.5));
  bV = max(v1, v2 * 0.55) * smoothstep(0.38, 0.62, bn(p * 3.3 + 40.0)); bW = smoothstep(0.35, 0.75, n1);
  diffuseColor.rgb *= 0.55 + 0.6 * n1 + 0.25 * (n2 - 0.5); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.25, 0.62, 0.6), smoothstep(0.5, 0.8, n2) * 0.6); diffuseColor.rgb *= 1.0 - 0.45 * cr * near1; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.035, 0.07), bV * 0.6);
  bH = (n2 * 0.004 - cr * 0.0035 + (n3 * 0.0012 + n4 * 0.0005) * near1 + bV * 0.0025); }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(0.62 - 0.36 * bW + 0.12 * bn(vR * 90.0), 0.16, 0.9);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection; normal = normalize(abs(det) * normal - sign(det) * (dFdx(bH) * r1 + dFdy(bH) * r2)); }`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
{ float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0), run = 0.55 + 0.45 * sin(vR.y * 16.0 + vR.x * 9.0 - uD * 5.0); totalEmissiveRadiance += uC * (bV * bV * run * uV * 0.42 + rim * 0.035 * (0.4 + uV)) + vec3(0.10, 0.024, 0.02) * rim * 0.7; }`); }; return m; };
  const mat = hide({ vertexColors: true }), mesh = new THREE.SkinnedMesh(geo, mat), bones = {}; mesh.castShadow = true; mesh.frustumCulled = false;
  for (const [n, [up, a, b, c]] of Object.entries(BN)) { const o = (bones[n] = new THREE.Bone()), u = up && BN[up]; o.position.set(a - (u ? u[1] : 0), b - (u ? u[2] : 0), c - (u ? u[3] : 0)); up ? bones[up].add(o) : mesh.add(o); }
  // the jaws: the lower one comes apart in two halves, all full of needles; a throat that burns, a long tongue; claws and spurs of bone
  const claw = new THREE.MeshStandardMaterial({ color: 0x2a211c, roughness: 0.22 }), tooth = new THREE.MeshStandardMaterial({ color: 0xcfc09a, roughness: 0.2 }), gum = new THREE.MeshStandardMaterial({ color: 0x5a1016, roughness: 0.18 }), skin = hide({ color: 0x6b5c5a }), fire = new THREE.MeshStandardMaterial({ color: 0x200804, emissive: 0xff5a1c, emissiveIntensity: 0.4, roughness: 0.5 }), jaw = new THREE.Group(), put = (o, m, b, x, y, z) => { m.position.set(x, y, z); m.castShadow = true; o.add(m); return m; }, H = BN.head, tapered = (l, r) => { const g = new THREE.ConeGeometry(r, l, 7, 5).translate(0, l / 2, 0), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getY(i) / l; a.setZ(i, a.getZ(i) - u * u * l * 0.3); } g.computeVertexNormals(); return g; };
  jaw.position.set(0, 0.03, 0.06); bones.head.add(jaw); const half = [1, -1].map(s => { const h = new THREE.Group(); h.position.set(s * 0.05, 0, 0); jaw.add(h); const c = new THREE.CatmullRomCurve3([V(s * 0.012, 0.02, -0.03), V(s * 0.02, -0.045, 0.05), V(s * 0.008, -0.055, 0.17), V(-s * 0.042, -0.04, 0.29)]); put(h, new THREE.Mesh(new THREE.TubeGeometry(c, 12, 0.021, 8), skin), 0, 0, 0, 0).scale.set(1, 1.15, 1); put(h, new THREE.Mesh(new THREE.TubeGeometry(c, 12, 0.014, 6), gum), 0, -s * 0.006, 0.014, 0);
    for (let i = 0; i < 11; i++) { const u = 0.3 + i * 0.07, q = c.getPoint(u), l = 0.034 + 0.05 * ((i * 7) % 5) / 5 + (i === 9 ? 0.03 : 0), m = put(h, new THREE.Mesh(tapered(l, 0.0062), tooth), 0, q.x - s * 0.004, q.y + 0.018, q.z); m.rotation.set(0.1, 0, s * (0.12 + (i % 3) * 0.1)); } return h; });
  for (let i = 0; i < 19; i++) { const a = (i / 18 - 0.5) * 2, u = 1 - Math.abs(a), s = Math.sign(a) || 1, l = 0.04 + 0.055 * ((i * 11) % 7) / 7 + (Math.abs(i - 9) === 2 ? 0.04 : 0), m = put(bones.head, new THREE.Mesh(tapered(l, 0.0068).rotateX(Math.PI), tooth), 0, s * (0.062 - 0.045 * u * u), 0.032 - 0.02 * u, 0.1 + 0.2 * Math.sqrt(u)); m.rotation.z = -s * 0.12; }
  put(bones.head, new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10).scale(1.0, 0.75, 1.9), fire), 0, 0, 0.025, 0.08); const tongue = []; { let o = jaw; for (let i = 0; i < 7; i++) { const g = new THREE.Group(); g.position.set(0, i ? 0 : -0.012, i ? 0.052 : 0.02); o.add(g); put(g, new THREE.Mesh(new THREE.CapsuleGeometry(0.019 - i * 0.0021, 0.05, 4, 8).rotateX(Math.PI / 2).scale(1.25, 0.6, 1), gum), 0, 0, 0, 0.025); tongue.push(g); o = g; } }
  const crystals = []; for (const [b, x, y, z, dx, dy, dz, s, l, n] of [["chest", 0.05, 1.84, -0.15, 0.1, 0.75, -0.7, 0.3, 0.42, 0], ["chest", -0.09, 1.78, -0.16, -0.35, 0.6, -0.8, 0.26, 0.34, 1], ["chest", 0.13, 1.72, -0.15, 0.5, 0.35, -0.9, 0.22, 0.27, 2], ["chest", -0.02, 1.68, -0.18, 0, 0.3, -1, 0.28, 0.32, 3], ["chest", -0.15, 1.65, -0.14, -0.5, 0.2, -0.8, 0.16, 0.2, 4], ["spine", 0.03, 1.45, -0.14, 0.1, 0.25, -1, 0.18, 0.2, 0], ["armL", 0.33, 1.9, -0.03, 0.5, 0.9, -0.3, 0.2, 0.27, 1], ["armL", 0.39, 1.86, 0.0, 0.95, 0.5, 0, 0.13, 0.17, 2], ["armR", -0.34, 1.9, -0.04, -0.6, 0.8, -0.4, 0.17, 0.21, 3], ["neck", 0, 2.0, -0.02, 0, 0.7, -0.8, 0.14, 0.16, 4], ["foreR", -0.5, 1.42, -0.06, -0.4, 0.5, -0.9, 0.12, 0.2, 0]]) { const m = new THREE.Mesh(CRYS.shapes[n], CRYS.mats[n === 1 || n === 3 ? 1 : 0]), q = BN[b]; m.quaternion.setFromUnitVectors(V(0, 1, 0), V(dx, dy, dz).normalize()); m.scale.set(s, l, s); m.userData.s0 = m.scale.clone(); put(bones[b], m, 0, x - q[1], y - q[2], z - q[3]); crystals.push(m); }
  for (const [n, s] of [["L", 1], ["R", -1]]) { const spur = (b, x, y, z, dx, dy, dz, l) => { const m = new THREE.Mesh(tapered(l, l * 0.14), claw), q = BN[b + n]; m.quaternion.setFromUnitVectors(V(0, 1, 0), V(dx * s, dy, dz).normalize()); put(bones[b + n], m, 0, x * s - q[1], y - q[2], z - q[3]); }; spur("fore", 0.49, 1.45, -0.05, 0.25, 0.5, -1, 0.2); spur("fore", 0.53, 1.32, -0.02, 0.3, 0.35, -1, 0.12); spur("shin", 0.23, 0.75, 0.2, 0, 0.6, 1, 0.12); spur("meta", 0.25, 0.42, -0.16, 0, 0.5, -1, 0.14); }
  for (const [b, a, y, z, dx, dy, dz, l] of tips) for (const [n, s] of [["L", 1], ["R", -1]]) { const m = new THREE.Mesh(tapered(l, 0.0155), claw), q = BN[b + n]; m.quaternion.setFromUnitVectors(V(0, 1, 0), V(dx * s, dy, dz).normalize()); put(bones[b + n], m, 0, a * s - q[1], y - q[2], z - q[3]); }
  mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(names.map(n => bones[n]))); const g = new THREE.Group(); g.add(mesh); g.scale.setScalar(1.42); scene.add(g); g.visible = false; yield; Object.assign(BEAST, { g, b: bones, jaw, half, tongue, crystals, fire, U, mat, tris: idx.length / 3, ready: false }); const ok = () => (BEAST.ready = true); Promise.resolve(renderer.compileAsync?.(g, camera, scene)).then(ok, ok);
}
const _bc = new THREE.Color();
function poseBeast(dt) {
  const B = BEAST, b = B.b, m = B.mode, t = B.t, k = Math.min(1, dt * 11), walk = m === "stalk" || m === "home" ? 1 : m === "charge" ? 1.5 : 0, s = Math.sin(B.step), c = Math.cos(B.step), breathe = Math.sin(performance.now() / 600) * 0.03, set = (n, x, y = 0, z = 0) => { const r = b[n].rotation; r.x += (x - r.x) * k; r.y += (y - r.y) * k; r.z += (z - r.z) * k; };
  const roar = m === "roar" ? 1 : 0, swipe = m === "swipe" ? Math.sin(Math.min(1, t / 0.55) * Math.PI) : 0, dead = B.dead ? 1 : 0, stun = m === "stun" ? 1 : 0, sleep = m === "sleep" ? 1 : 0, rage = !dead && B.awake && B.hp < B.max * 0.45 ? 1 : 0, now = performance.now() / 1000;
  const four = (B.four = (B.four ?? 0) + ((m === "charge" ? 1 : 0) - (B.four ?? 0)) * Math.min(1, dt * 7)), shake = roar * Math.sin(now * 47) * 0.07;      // (it charges on all fours)
  if ((B.tick = (B.tick ?? 1) - dt) < 0) { B.tick = 0.25 + Math.random() * (rage ? 0.7 : 1.9); B.tw = [(Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * 0.5]; } const tw = B.awake && !dead && !swipe && !roar ? B.tw ?? [0, 0, 0] : [0, 0, 0];      // (its head snaps round after sounds)
  set("spine", 0.24 + breathe + walk * 0.16 * (1 - four) - roar * 0.3 + stun * 0.35 + sleep * 0.5 + four * 0.72, s * 0.08 * walk, tw[2] * 0.3); set("chest", 0.2 + breathe * 1.5 - roar * 0.24 + swipe * 0.35 + sleep * 0.4 + four * (0.28 + c * 0.16), -s * 0.12 * walk + swipe * 0.5 + shake); set("neck", -0.12 + roar * 0.12 + sleep * 0.4 + stun * 0.4 - four * 0.62, shake * 2); set("head", -0.2 + roar * 0.05 - walk * 0.1 + dead * 0.4 - four * 0.35, Math.sin(now / 0.9) * 0.14 * (1 - walk * 0.5) + tw[1] + shake * 3, tw[0]);
  const open = roar ? 1 : m === "charge" || swipe ? 0.62 : dead ? 0.5 : 0.1 + breathe * 1.6 + (rage ? 0.16 : 0); B.jaw.rotation.x += (open * 0.95 - B.jaw.rotation.x) * k; B.half.forEach((h, i) => { h.rotation.y = (i ? -1 : 1) * Math.max(0, B.jaw.rotation.x - 0.12) * 0.75; }); B.tongue.forEach((g, i) => { const o = B.jaw.rotation.x; g.rotation.set((i ? 0.16 : -0.5 * o) + Math.sin(now * 5 - i * 0.7) * 0.12 * o - 0.06 * i * roar, Math.sin(now * 3.7 - i * 0.6) * (0.06 + 0.3 * o), 0); g.scale.setScalar(i ? 1 : 0.55 + 0.7 * o); });
  B.U.uD.value = now * (rage ? 2.2 : sleep ? 0.35 : 1); B.U.uV.value += ((dead ? 0.02 : sleep ? 0.22 + breathe * 3 : roar || stun ? 1.5 : rage ? 1.25 : 0.65) - B.U.uV.value) * Math.min(1, dt * 4); B.U.uC.value.lerp(_bc.setHex(rage ? 0xff3a1a : 0x35c8ff), Math.min(1, dt * 2)); B.fire.emissiveIntensity = (dead ? 0.05 : 0.5 + 3 * open + rage) * (0.85 + 0.15 * Math.sin(now * 23)); const grown = rage ? 1.55 : 1; for (const q of B.crystals) { const w = q.scale.y / q.userData.s0.y; q.scale.copy(q.userData.s0).multiplyScalar(w + (grown - w) * Math.min(1, dt * 3)); }
  for (const [n, d] of [["L", 1], ["R", -1]]) { const q = d * s, l = d * c, sw = d < 0 ? swipe : 0; set("arm" + n, q * 0.55 * walk * (1 - four) - sw * 2.1 - roar * 0.35 - 0.35 - four * (1.0 + s * 0.75 + d * 0.12), 0, d * (0.1 + roar * 0.6 + dead * 0.5)); set("fore" + n, -0.35 - walk * 0.25 * (1 - four) - sw * 0.5 - roar * 0.5 + four * 0.2); set("hand" + n, 0.1 + sw * 0.5 - roar * 0.4); set("thigh" + n, -q * 0.6 * walk * (1 - four) - sleep * 0.8 - dead * 0.3 - four * (0.55 - s * 0.75)); set("shin" + n, Math.max(0, l) * 0.75 * walk * (1 - four) + sleep * 1.2 + four * (0.75 + c * 0.3)); set("meta" + n, -Math.max(0, l) * 0.5 * walk * (1 - four) - sleep * 0.5 - four * 0.35); set("foot" + n, q * 0.3 * walk); }
  B.floor += (LAIR.where(B.pos.x, B.pos.z).y - B.floor) * Math.min(1, dt * 6);          // (the cave floor slopes)
  B.g.position.copy(B.pos); B.g.position.y = B.floor - sleep * 0.42 * Math.min(1, t) - Math.abs(s) * 0.03 * walk - four * (0.2 - Math.max(0, c) * 0.12); B.g.rotation.set(0, B.yaw, 0); if (B.dead || m === "rise") { B.fall = B.dead ? Math.min(1, (B.fall ?? 0) + dt * 1.5) : Math.max(0, B.fall - dt * 0.5); B.g.rotation.set(-1.5 * B.fall ** 2, B.yaw, 0, "YXZ"); B.g.position.y = B.floor + 0.25 * B.fall; } else B.fall = 0;
}
function beastGrowl(f, l, v = 0.3) {                                             // its voice: detuned saws over a sub, a rasp of breath, a throat flutter, distortion and a cave echo
  const a = audio?.ctx; if (!a?.createOscillator || !P.active) return;
  v *= 0.65;                                                                       // (distorted, it's dense: this keeps a roar under full scale)
  try {
    const n = a.currentTime, dest = audio.master ?? a.destination, body = a.createGain(), trem = a.createGain(), dist = a.createWaveShaper(), tone = a.createBiquadFilter(), out = a.createGain();
    if (!BEAST.curve) { BEAST.curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) BEAST.curve[i] = Math.tanh((i / 511.5 - 1) * 6); }
    dist.curve = BEAST.curve; dist.oversample = "2x";
    const src = [["sawtooth", 1], ["sawtooth", 1.017], ["sawtooth", 0.987], ["square", 0.5], ["sine", 0.25]].map(([t, m]) => { const o = a.createOscillator(); o.type = t; o.frequency.setValueAtTime(f * m, n); o.frequency.exponentialRampToValueAtTime(Math.max(18, f * m * 0.45), n + l); o.connect(body); return o; });
    const len = Math.ceil(a.sampleRate * (l + 0.1)), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const ns = a.createBufferSource(), nf = a.createBiquadFilter(), ng = a.createGain(); ns.buffer = buf; nf.type = "bandpass"; nf.frequency.setValueAtTime(f * 5, n); nf.frequency.exponentialRampToValueAtTime(f * 2, n + l); nf.Q.value = 1.4; ng.gain.value = 1.1; ns.connect(nf); nf.connect(ng); ng.connect(body);
    const lfo = a.createOscillator(), depth = a.createGain(); lfo.type = "sine"; lfo.frequency.setValueAtTime(24 + Math.random() * 12, n); lfo.frequency.linearRampToValueAtTime(14 + Math.random() * 6, n + l); depth.gain.value = 0.5; trem.gain.value = 0.55; lfo.connect(depth); depth.connect(trem.gain); src.push(lfo);
    body.gain.value = 0.7; body.connect(trem); trem.connect(dist); dist.connect(tone);
    tone.type = "lowpass"; tone.Q.value = 5; tone.frequency.setValueAtTime(Math.min(6000, f * 14), n); tone.frequency.exponentialRampToValueAtTime(Math.max(60, f * 3), n + l); tone.connect(out);
    out.gain.setValueAtTime(0.0001, n); out.gain.exponentialRampToValueAtTime(v, n + Math.min(0.12, l * 0.15)); out.gain.setValueAtTime(v, n + l * 0.55); out.gain.exponentialRampToValueAtTime(0.0001, n + l); out.connect(dest);
    if (v > 0.1) { const dl = a.createDelay(1), fb = a.createGain(), wet = a.createGain(); dl.delayTime.value = 0.21; fb.gain.value = 0.36; wet.gain.value = 0.5; out.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(dest); setTimeout(() => { try { fb.disconnect(); wet.disconnect(); } catch {} }, (l + 2) * 1000); }      // (it booms round the cave; loud calls only)
    for (const o of src) { o.start(n); o.stop(n + l + 0.05); } ns.start(n); ns.stop(n + l + 0.05);
  } catch {}
}
// badly hurt, it shakes splinters off its back at you: they fly in an arc and burst where they land
const SHARD = { list: [], im: null };
function throwShards(p, d) { const B = BEAST; for (let i = 0; i < 7; i++) { const T = 0.45 + d / 26, a = B.yaw + Math.PI, x = B.pos.x + Math.sin(a) * 0.3, y = B.floor + 2.5, z = B.pos.z + Math.cos(a) * 0.3, off = i ? 1.7 : 0, gx = p.x + (Math.random() - 0.5) * 2 * off, gz = p.z + (Math.random() - 0.5) * 2 * off; SHARD.list.push({ p: V(x, y, z), v: V((gx - x) / T, (p.y + 0.9 - y) / T + 4.9 * T, (gz - z) / T), t: T + 0.12 }); } clunk(B.pos, 0.8); }
function shardStep(dt) {
  const L = SHARD.list; if (!L.length && !(SHARD.im?.count > 0)) return; const im = SHARD.im ??= (() => { const m = new THREE.InstancedMesh(CRYS.shapes[2], CRYS.mats[0], 16); m.frustumCulled = false; scene.add(m); return m; })(), q = P.root.position, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = V(0, 1, 0);
  for (let i = L.length - 1; i >= 0; i--) { const s = L[i]; s.t -= dt; s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); const hit = Math.hypot(s.p.x - q.x, s.p.z - q.z) < 0.6 && s.p.y > q.y && s.p.y < q.y + 1.9; if (hit) hurtPlayer(13, "beast"); if (hit || s.t <= 0) { FX.impact?.(s.p.clone(), s.v.clone().normalize().negate(), "stone"); L.splice(i, 1); } }
  im.count = Math.min(16, L.length); for (let i = 0; i < im.count; i++) im.setMatrixAt(i, M.compose(L[i].p, Q.setFromUnitVectors(up, V(0, 0, 0).copy(L[i].v).normalize()), V(0.22, 0.42, 0.22))); im.instanceMatrix.needsUpdate = true;
}
function beastHome() { Object.assign(BEAST, { hp: BEAST.max, dead: false, awake: false, mode: "sleep", t: 0, away: 0, fall: 0, yaw: LAIR.yaw, cd: 3, floor: LAIR.home.y }); BEAST.pos.copy(LAIR.home); LAIR.used = false; }      // asleep at its post, unhurt
function beastWake(msg) { Object.assign(BEAST, { awake: true, mode: "roar", t: 0, cd: 3, away: 0 }); beastGrowl(120, 2.2, 0.4); beastGrowl(52, 2.8, 0.3); feed(msg, "alert"); }      // (a roar with a deep layer under it)
function beastHurt(dmg) { const B = BEAST; if (B.dead) return; if (!B.awake) beastWake("👁️ You woke it up."); B.hp -= dmg * (B.mode === "stun" ? 2 : 1); B.mat.emissive?.setHex(0x3a0a05); B.red = 0.12; if (B.hp <= 0) { B.dead = true; B.mode = "dead"; B.t = 0; B.back = B.again; beastGrowl(90, 2.6, 0.4); feed("🩸 The Guardian falls. Be quick: it gets up again in 3 minutes.", "ok"); } }
function questBodies(out) { const B = BEAST; if (!B.dead && B.g?.visible) out.push({ o: B, kind: "beast", x: B.pos.x, y: B.floor + (B.awake ? 1.65 : 1.2), z: B.pos.z, r: 1.25 }); if (questProp.mark.visible) { const m = questProp.mark.position; out.push({ o: questProp, kind: "mark", x: m.x, y: m.y + 1.5, z: m.z, r: 0.7 }); } }      // (the Guardian asleep too: a hit wakes it)
function updateBeast(dt) {
  const B = BEAST, p = P.root.position, H = LAIR.home, me = P.active && onFootNow() && P.under ? LAIR.where(p.x, p.z) : null, near = P.active && P.under && Math.hypot(p.x - H.x, p.z - H.z) < 95;
  const inside = !!me && me.s > LAIR.s0 && me.s < LAIR.s1 && Math.abs(p.y - me.y) < 4.5 && Math.abs(me.lat) < me.r.W + 1;          // (in its cavern, on foot)
  if (B.dead && P.active && (B.back -= dt) <= 0) { if (near && B.g) { Object.assign(B, { hp: B.max, dead: false, awake: true, mode: "rise", t: 0, away: 0, cd: 3 }); LAIR.used = false; beastGrowl(60, 2.4, 0.35); feed("🩸 The Guardian is getting up again.", "alert"); } else beastHome(); }
  if (!B.g) { if (!(P.active && P.under)) return; B.job ??= growBeast(); const t0 = performance.now(); while (performance.now() - t0 < 5) if (B.job.next().done) { B.job = null; break; } if (!B.g) return; }      // (grown as soon as you're underground)
  if (!B.ready && (B.wait = (B.wait ?? 0) + dt) > 3) B.ready = true;                 // (its shaders are ready, or have had long enough)
  B.g.visible = near && B.ready; QUI.bar.style.display = B.awake && !B.dead && inside ? "block" : "none"; if (!near && B.awake && !B.dead) beastHome(); if (!B.g.visible) { B.hinted = false; return; }
  B.t += dt; if (B.red > 0 && (B.red -= dt) <= 0) B.mat.emissive?.setHex(0);
  if (B.dead) return poseBeast(dt);
  const dx = p.x - B.pos.x, dz = p.z - B.pos.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz), rage = B.hp < B.max * 0.45; shardStep(dt); QUI.fill.style.width = `${Math.max(0, B.hp / B.max) * 100}%`;
  const set = m => { B.mode = m; B.t = 0; };
  if (!rage) B.raged = false; else if (!B.raged && B.awake && B.mode !== "stun" && B.mode !== "rise") { B.raged = true; set("roar"); FX.shake = Math.max(FX.shake, 1.6); beastGrowl(200, 2.4, 0.45); beastGrowl(44, 3, 0.4); feed("🩸 Its veins turn red and the crystals tear further out of its back.", "alert"); }
  const room = (x, z) => { const w = LAIR.where(x, z); if (w.s < LAIR.s0 || w.s > LAIR.s1) return 1; return Math.abs(w.lat) > LAIR.room(w) || postsNear(x, z).some(o => o.r >= 0.8 && Math.hypot(o.x - x, o.z - z) < o.r + 0.9) ? 2 : 0; };      // 0 free, 1 the end of its cavern, 2 rock (the wall, a stone column, a big crystal; it tramples stalagmites)
  const go = (sp, dir) => { const st = sp * dt; let why = 0; for (const a of B.mode === "charge" ? [0] : [0, 0.7, -0.7, 1.4, -1.4]) { const r = room(B.pos.x + Math.sin(dir + a) * st, B.pos.z + Math.cos(dir + a) * st); if (!a) why = r; if (!r) { B.pos.x += Math.sin(dir + a) * st; B.pos.z += Math.cos(dir + a) * st; break; } } B.step += st * 2.1; return why; };      // (round what's in the way, unless it's charging)
  // it has no eyes: it hears you. Walking is quiet; running, shooting and being shot are not
  const loud = Math.hypot(P.vel.x, P.vel.z) > 3.2, shot = PL.gunCool > (B.cool0 ?? 0) + 1e-3; B.cool0 = PL.gunCool;
  if (!B.awake) {
    if (inside && !PL.dead) {
      if (d < 4.5 || (loud && d < 20) || (shot && d < 50)) { beastWake(d < 4.5 ? "👁️ It has no eyes, but it has heard you." : shot ? "👁️ The shot rings round the cavern. Something big gets up." : "👁️ Your running feet echo round the cavern. Something big gets up."); return poseBeast(dt); }
      if (!B.hinted) { B.hinted = true; feed("🤫 Something big is breathing at the far end of the cavern. Walk, don't run.", "alert"); }
      if ((B.snore = (B.snore ?? 0) - dt) <= 0 && d < 40) { B.snore = 4.5; beastGrowl(48, 1.8, 0.012 + 0.05 * (1 - d / 40)); }
    }
    B.mode = "sleep"; B.yaw = lerpAngle(B.yaw, LAIR.yaw, Math.min(1, dt * 2)); return poseBeast(dt);
  }
  if (PL.dead) { if ((B.away = (B.away ?? 0) + dt) > 4) beastHome(); else if (B.mode !== "roar") set("roar"); return poseBeast(dt); }      // (it roars over you, then goes back to its post)
  if (!inside) {                                                                       // you've left its cavern: it walks back to its post and sleeps there, unhurt
    const hx = H.x - B.pos.x, hz = H.z - B.pos.z;
    if ((B.away = (B.away ?? 0) + dt) > 30) beastHome();
    else if (Math.hypot(hx, hz) < 0.8) { const y = B.yaw; beastHome(); B.yaw = y; }
    else if (B.mode !== "rise" || B.fall <= 0) { if (B.mode !== "home") set("home"); B.yaw = lerpAngle(B.yaw, Math.atan2(hx, hz), Math.min(1, dt * 4)); go(2.6, B.yaw); }
    return poseBeast(dt);
  }
  B.away = 0; if (B.mode === "home") set("roar");
  if (B.mode === "rise") { if (B.fall <= 0) { set("roar"); beastGrowl(120, 2.2, 0.4); } }
  else if (B.mode === "roar") { B.yaw = lerpAngle(B.yaw, to, Math.min(1, dt * 4)); if (B.t > 1.7) set("stalk"); }
  else if (B.mode === "stalk") { B.yaw = lerpAngle(B.yaw, to, Math.min(1, dt * 5)); if (d > 1.7) go(rage ? 4.7 : 3.5, B.yaw); B.cd -= dt; if (d < 2.3) { set("swipe"); B.hitDone = false; beastGrowl(170, 0.5, 0.25); } else if (B.cd <= 0 && d > 6 && rage && !B.threw) { B.threw = true; B.cd = 1.6; set("shards"); beastGrowl(230, 0.8, 0.3); } else if (B.cd <= 0 && d > 5) { B.threw = false; B.cd = rage ? 3.4 : 5.5; B.run = to; set("charge"); beastGrowl(140, 1.1, 0.35); } }
  else if (B.mode === "swipe") { if (!B.hitDone && B.t > 0.28) { B.hitDone = true; if (d < 2.7) { hurtPlayer(rage ? 46 : 34, "beast"); clunk(p, 1); } } if (B.t > (rage ? 0.6 : 0.85)) set("stalk"); }
  else if (B.mode === "charge") { B.yaw = B.run; const why = go(rage ? 12 : 10, B.run); if (d < 1.9) { hurtPlayer(62, "beast"); clunk(p, 1.4); set("stalk"); } else if (why === 2) { set("stun"); clunk(B.pos, 1.6); feed("💥 It ran into the rock. Now!"); } else if (why || B.t > 2.4) set("stalk"); }
  else if (B.mode === "stun" && B.t > 2.2) set("roar");
  else if (B.mode === "shards") { B.yaw = lerpAngle(B.yaw, to, Math.min(1, dt * 6)); if (B.t > 0.55 && !B.flung) { B.flung = true; throwShards(p, d); } if (B.t > 1.1) { B.flung = false; set("stalk"); } }
  poseBeast(dt);
}
// ---- loose crystals in the caves: take them with F, sell them to a shopkeeper; they grow back ----
const GEMS = { kinds: [["cyan", 60, 0x8ff6ff], ["violet", 140, 0xd09cff], ["pink", 220, 0xff8fd0], ["green", 90, 0xa8ff98]], bag: [0, 0, 0, 0], list: null, back: 600, pre: [], buyers: { hardware: 1, general: 1, trading: 1, assay: 1.5 } };
const gemCount = () => GEMS.bag.reduce((a, n) => a + n, 0), gemWorth = (f = 1) => Math.round(GEMS.bag.reduce((a, n, k) => a + n * GEMS.kinds[k][1], 0) * f);
function growGems() {                                                           // where they stand: beside the path, from the mine down to the grotto (rarer ones deeper)
  const want = [0, 0, 3, 0, 0, 3, 0, 3, 1, 0, 3, 1, 0, 2, 0, 3, 1, 3, 1, 0, 2, 3, 1, 0, 1, 2], list = [], pool = onRing(caveAt(UG_SPOTS.pool[0]), UG_SPOTS.pool[1]);
  want.forEach((k, i) => { const r = caveAt(34 + i * 8.3); for (const sd of [i % 2 ? 1 : -1, i % 2 ? -1 : 1]) for (let f = 0.74; f > 0.2; f -= 0.12) {
    const q = onRing(r, sd * r.W * f), y = groundUnder(q.x, r.y + 1.2, q.z), d = r.W * f, m = shellsNear(q.x - r.W - 1, q.z - r.W - 1, q.x + r.W + 1, q.z + r.W + 1, []), dx = (q.x - r.x) / d, dz = (q.z - r.z) / d;
    if (Math.abs(y - r.y) > 0.5 || Math.hypot(q.x - pool.x, q.z - pool.z) < 3.4 || postsNear(q.x, q.z).some(p => Math.hypot(p.x - q.x, p.z - q.z) < p.r + 0.5) || rayHit(r.x, r.y + 0.9, r.z, dx, 0, dz, d + 0.35, m)) continue;
    list.push({ k, x: q.x, y, z: q.z, t: 0, a: i * 2.4 }); return; } });
  for (const [i, t] of GEMS.pre) if (list[i]) list[i].t = t; GEMS.pre = [];
  const at = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0);
  const bunch = [[0, 0, 0, 1, 0.42], [0.14, 0.05, 0.55, 0.72, 0.36], [-0.13, 0.06, -0.5, 0.6, 0.34], [0.02, -0.14, 0.2, 0.5, 0.3]].map(([x, z, lean, h, w]) => new THREE.Matrix4().makeTranslation(x, -0.02, z).multiply(new THREE.Matrix4().makeRotationX(z * 3)).multiply(new THREE.Matrix4().makeRotationZ(-lean * 0.7)).scale(V(w, h * 0.62, w))), one = new THREE.Matrix4();
  GEMS.ims = GEMS.kinds.map((_, k) => bunch.map((b, j) => { const im = new THREE.InstancedMesh(CRYS.shapes[(k + j) % 5], CRYS.mats[k], Math.max(1, list.filter(g => g.k === k).length)); im.frustumCulled = false; scene.add(im); return im; }));
  const cv = document.createElement("canvas"); cv.width = cv.height = 64; const x = cv.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,.8)"); gr.addColorStop(0.25, "rgba(255,255,255,.25)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const pg = new THREE.BufferGeometry(), col = new THREE.Color(); pg.setAttribute("position", new THREE.Float32BufferAttribute(list.flatMap(g => [g.x, g.y + 0.4, g.z]), 3)); pg.setAttribute("color", new THREE.Float32BufferAttribute(list.flatMap(g => col.setHex(GEMS.kinds[g.k][2]).toArray()), 3));
  GEMS.glow = new THREE.Points(pg, new THREE.PointsMaterial({ size: 1.5, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); GEMS.glow.frustumCulled = false; scene.add(GEMS.glow);
  GEMS.place = () => { const n = [0, 0, 0, 0]; list.forEach((g, i) => { const on = !(g.t > 0); at.compose(V(g.x, g.y, g.z), q.setFromAxisAngle(up, g.a), V(1, 1, 1).multiplyScalar(on ? 1 : 0)); GEMS.ims[g.k].forEach((im, j) => { im.setMatrixAt(n[g.k], one.multiplyMatrices(at, bunch[j])); im.instanceMatrix.needsUpdate = true; }); n[g.k]++; pg.attributes.position.setY(i, on ? g.y + 0.4 : -999); }); pg.attributes.position.needsUpdate = true; };
  GEMS.list = list; GEMS.place();
}
function updateGems(dt, t) {
  if (P.active && P.under && !GEMS.list) growGems(); if (!GEMS.list) { for (const g of GEMS.pre) g[1] -= dt; return; }
  for (const i of GEMS.ims) for (const m of i) m.visible = !!P.under; GEMS.glow.visible = !!P.under; GEMS.glow.material.opacity = 0.55 + 0.3 * Math.sin(t * 2.2);
  if (!P.active) return; const p = P.root.position; let again = false; for (const g of GEMS.list) if (g.t > 0 && ((g.t -= dt) > 0 || Math.hypot(g.x - p.x, g.z - p.z) < 18 ? (g.t = Math.max(g.t, 0.01), false) : true)) { g.t = 0; again = true; } if (again) GEMS.place();
  if (!GEMS.icons && MAPX.places?.length) { GEMS.icons = true; for (const f of townFolk) if (f.job === "keeper" && GEMS.buyers[f.kind] && f.kind !== "assay") MAPX.places.push({ x: f.p.g.position.x, z: f.p.g.position.z, icon: "💎", name: `Buys crystals: ${f.shop}, ${f.town.name}`, small: true }); }
}
function gemInteraction(p) {
  if (!onFootNow()) return null;
  const g = P.under && GEMS.list?.find(g => !(g.t > 0) && Math.hypot(g.x - p.x, g.z - p.z) < 1.7 && Math.abs(g.y - p.y) < 1.6);
  if (g) { const [name, price] = GEMS.kinds[g.k]; return { act: () => { g.t = GEMS.back; GEMS.bag[g.k]++; GEMS.place(); sfx("tap"); feed(`💎 A ${name} crystal, worth $${price}. You carry ${gemCount()}.`, "ok"); if (!GEMS.told) { GEMS.told = true; feed("💎 Sell crystals at a hardware or general store (💎 on the map). The Assay Office in Copper Creek pays the most."); } questSave(); questDraw(); }, label: `Take the ${name} crystal ($${price})` }; }
  if (!gemCount() || armed()) return null; let best = null, bd = 2.6;
  for (const k of townFolk) { const f = GEMS.buyers[k.kind]; if (!f || k.job !== "keeper" || !k.p.g.visible) continue; const q = k.p.g.position, d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd && Math.abs(q.y - p.y) < 2) { bd = d; best = f; } }
  return best && { act: () => { const n = gemCount(), pay = gemWorth(best); GEMS.bag.fill(0); addCash(pay, `for ${n} crystal${n > 1 ? "s" : ""}`); questSave(); questDraw(); }, label: `Sell ${gemCount()} crystal${gemCount() > 1 ? "s" : ""} (${money(gemWorth(best))})` };
}
// ---- every frame ----
function updateQuest(dt, t) {
  if (questBigT > 0 && (questBigT -= dt) <= 0 && !PL.dead && !PL.arrest) hideBig();
  const c = Q.list[Q.i], A = questProp, B = BUNK; updateBeast(dt); updateGems(dt, t); const solved = Q.i > Q.list.findIndex(q => q.arg?.startsWith("HEART OF EMBER")), pd = P.root.position, dd = B.door.position, openDoor = P.active && Math.hypot(pd.x - dd.x, pd.z - dd.z) < 5.5 && pd.y < LAB.y + 5;
  B.caseK += ((solved ? 1 : 0) - B.caseK) * Math.min(1, dt * 1.2); B.glass.position.y = LAB.y + 1.1 - B.caseK * 1.25; B.glass.visible = B.caseK < 0.98;
  if (openDoor !== !villageShells.includes(B.shell)) { if (openDoor) villageShells.splice(villageShells.indexOf(B.shell), 1); else villageShells.push(B.shell); } B.k += ((openDoor ? 1 : 0) - B.k) * Math.min(1, dt * 3); B.door.position.y = LAB.y + 1.52 + B.k * 3.0;
  B.lamps.forEach((l, i) => l.material.color.setHex(i < (c ? c.ch : 12) ? 0xffb040 : 0x301008)); B.gem.visible = !Q.won; B.gem.rotation.y = t * 0.6; B.gemMat.uniforms.uT.value = t; B.gem.position.y = LAB.y + 1.6 + Math.sin(t * 1.4) * 0.05;
  { const p = playerPos(); if (P.active && p.y < LAB.y + 9 && p.z < LAB.z - 15.5 && p.x > LAB.x + B.u0 && p.x < LAB.x + B.u1) { hemi.intensity = 0.5; scene.fog.near = 40; scene.fog.far = 160; } }
  if (Q.cardT > 0 && (Q.cardT -= dt) <= 0) QUI.card.className = "small";
  if (!questOn()) { A.g.visible = A.mark.visible = false; return; }
  if ((Q.saveT += dt) > 20) { Q.saveT = 0; questSave(); }
  if (c.kind === "get" || c.kind === "shoot") { if (!Q.at) { const k = c.arg.split("|")[0], p = questPlace(k); Q.at = p.y > 10 || p.y < -20 ? p.clone() : questFree(p); A.mark.rotation.y = t; } }
  const pp = playerPos(), shown = Q.at && Math.hypot(pp.x - Q.at.x, pp.z - Q.at.z) < 90; A.g.visible = !!shown && c.kind === "get" && Q.i < Q.list.length - 1; A.mark.visible = !!shown && c.kind === "shoot";
  if (A.g.visible) { A.g.position.copy(Q.at); A.note.rotation.y = t * 1.3; A.note.position.y = 0.75 + Math.sin(t * 2) * 0.07; A.ring.scale.setScalar(1 + 0.2 * Math.sin(t * 3)); } if (A.mark.visible) A.mark.position.copy(Q.at);
  if ((Q.pickT -= dt) > 0) return; Q.pickT = 0.2; { const h = WANT.level > 0 && chaseEl.offsetHeight; QUI.card.style.top = `${h ? 128 + h : 132}px`; } if (PL.dead || PL.arrest) return;
  if (c.kind === "go") { if (questMet(c.arg)) { const h = +(/hold=(\d+)/.exec(c.arg)?.[1] ?? 0); if ((Q.hold += 0.2) >= h) questSolve(); else if (Math.abs(Q.hold - 0.2) < 0.01) feed("⏳ Something is happening. Stay here..."); } else Q.hold = 0; }
  else if (c.kind === "shoot") { if (Q.did === "mark") questSolve(); }
  else if (c.kind === "do") { const [k, , , r] = c.arg.split(":"); if (k === "swim") { const s = c.arg.slice(5), j = s.lastIndexOf(":"), q = questPlace(s.slice(0, j)); if (P.swim && Math.hypot(pp.x - q.x, pp.z - q.z) < +s.slice(j + 1)) questSolve(); } else if (k === "owngun" ? GUNS.some(g => g.key !== "none" && g.key !== "pistol" && PL.guns[g.key]?.own) : k === "monster" ? BEAST.dead && BEAST.t > 2.5 : Q.did === k) questSolve(); else if (Q.did && k !== Q.did) Q.did = null; }
}
// carry on from the last visit
function questLoad(s) {
  if (!(s?.i >= 0)) return; Q.i = Math.min(s.i, Q.list.length); Q.won = Q.i >= Q.list.length; PL.cash = s.cash ?? PL.cash; for (const k in s.guns ?? {}) if (PL.guns[k]) Object.assign(PL.guns[k], s.guns[k]); freePistol();
  if (s.gems) GEMS.bag = GEMS.bag.map((_, k) => s.gems[k] || 0); if (s.gone) { GEMS.pre = s.gone; if (GEMS.list) { for (const g of GEMS.list) g.t = 0; for (const [i, t] of s.gone) if (GEMS.list[i]) GEMS.list[i].t = t; GEMS.pre = []; GEMS.place(); } }
  if (s.back > 0) Object.assign(BEAST, { dead: true, mode: "dead", t: 3, fall: 1, hp: 0, back: Math.min(s.back, BEAST.again) });      // (killed less than three minutes before)
}
try { questLoad(JSON.parse(localStorage.getItem("heart-of-ember") ?? "null")); } catch {}
Q.cardT = 26; questDraw();
