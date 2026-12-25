/* ==== GUNSTORES START ==== (made from tools/shops by install.mjs: don't edit it in the page)
   Gun shops everywhere: "Iron Sights" depots, a steel container opened up as a walk-up shop, along every road.
   GUNSTORES.list = { x, z, y, yaw, front, name }. F at the counter opens the shop; Y (or the 🔫 button) leads to the nearest one. */
var GUNSTORES = { list: [], groups: [], T: 0, told: false, btn: null };
{
  const wall = std(0x39453a), dark = std(0x23282b), wood = std(0x7a5634), floor = std(0x8d8a82), crate = std(0x59623c), glow = new THREE.MeshStandardMaterial({ color: 0xfff1cf, emissive: 0xffdf9a, emissiveIntensity: 1.6 });
  // the rack at the back: the pictures of the guns
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 384; const cx = cv.getContext("2d"), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  cx.fillStyle = "#4b4034"; cx.fillRect(0, 0, 1024, 384); cx.fillStyle = "#2d2620"; for (let i = 0; i < 26; i++) for (let j = 0; j < 10; j++) cx.fillRect(18 + i * 40, 16 + j * 40, 4, 4);
  if (typeof Image !== "undefined") Object.values(GUN_PICS).slice(0, 12).forEach((src, i) => { const im = new Image(); im.onload = () => { const w = 230, h = Math.min(105, w * im.height / im.width); cx.drawImage(im, 18 + (i % 4) * 252, 14 + Math.floor(i / 4) * 124 + (105 - h) / 2, w, h); tex.needsUpdate = true; }; im.src = src; });
  const rack = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25 });
  const build = d => {
    const g = cSolid(d.x, d.y, d.z, d.yaw, g => {
      box(g, 6.4, 1.6, 4.2, floor, 0, -1.5, 0.4);                                            // the slab, down into the slope
      for (let k = 0; k < 5; k++) box(g, 6.4, 1.2, 0.34, floor, 0, -1.27 - k * 0.17, 2.67 + k * 0.34);        // steps, where the land falls away
      box(g, 6, 2.5, 0.08, wall, 0, 0.1, -1.2); for (const s of [-1, 1]) box(g, 0.08, 2.5, 2.4, wall, s * 2.96, 0.1, 0); box(g, 6.1, 0.1, 2.5, dark, 0, 2.6, 0);
      for (let k = 0; k < 19; k++) box(g, 0.1, 2.5, 0.05, wall, -2.8 + k * 0.31, 0.1, -1.26); for (const s of [-1, 1]) for (let k = 0; k < 7; k++) box(g, 0.05, 2.5, 0.12, wall, s * 3.02, 0.1, -1.05 + k * 0.33);
      box(g, 5.84, 0.95, 0.5, wood, 0, 0.1, 0.9); box(g, 5.88, 0.06, 0.66, dark, 0, 1.05, 0.9);                    // the counter
      const a = box(g, 6.1, 0.06, 1.5, dark, 0, 2.55, 1.9); a.rotation.x = 0.16; for (const s of [-1, 1]) box(g, 0.07, 2.45, 0.07, dark, s * 2.95, 0.1, 2.45);
      box(g, 0.9, 0.5, 0.6, crate, -2.3, 0.1, 2); box(g, 0.8, 0.4, 0.55, crate, -2.3, 0.6, 2); box(g, 0.6, 0.35, 0.4, crate, 2.4, 0.1, 1.9); box(g, 5, 0.05, 0.12, glow, 0, 2.5, 0.4);
    });
    const o = new THREE.Group(); o.position.copy(g.position); o.rotation.y = d.yaw; const r = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.1), rack); r.position.set(0, 1.5, -1.14); o.add(r); sign(o, "IRON SIGHTS GUNS", 5.4, 0, 3.2, 1.0, 0, 0.8, "#20251f", "#f0a030"); scene.add(o);
    const k = makePerson(o, { shirt: 0x4a5a3a, hardHat: false }); k.g.position.set(0.6, 0.1, -0.2); g.updateMatrixWorld(true); o.updateMatrixWorld(true); NIGHT_LAMPS.push({ head: g.localToWorld(V(0, 2.5, 1.6)), out: V(Math.sin(d.yaw), 0, Math.cos(d.yaw)), r: 5, kind: "wall" });
    d.front = g.localToWorld(V(0, 0.1, 1.75)); GUNSTORES.groups.push({ d, o, g }); GUNSTORES.list.push(d);
  };
  // room for one: level, dry, off every road, nothing built or growing there
  const fits = (x, z) => {
    if (Math.max(Math.abs(x), Math.abs(z)) > WORLD_LIMIT - 200 || siteNear({ x, z }, 60) || townRoadD(x, z) < 11.5 || (z > 40 && z < 300 && Math.abs(x - roadCX(z)) < 12) || desEdge(x, z) < -60) return null; const y = terrainHeight(x, z); let lo = y, hi = y;
    for (const [a, b] of [[-3.6, -3], [3.6, -3], [-3.6, 3.4], [3.6, 3.4], [0, 4]]) { const h = terrainHeight(x + a, z + b); lo = Math.min(lo, h); hi = Math.max(hi, h); if (deepWaterAt(x + a, z + b, h) || Math.abs(groundUnder(x + a, h + 30, z + b) - h) > 0.3) return null; } if (hi - lo > 0.75 || (waterLevelAt(x, z) ?? -99) > lo - 0.5) return null;
    if (shellsNear(x - 6, z - 6, x + 6, z + 6, []).length || postsNear(x, z).some(p => Math.hypot(p.x - x, p.z - z) < p.r + 4.6)) return null; for (const v of drivables) if (Math.hypot(v.g.position.x - x, v.g.position.z - z) < 12) return null; return hi;
  };
  const put = (x0, z0, name, gap) => {
    if (GUNSTORES.list.some(d => Math.hypot(d.x - x0, d.z - z0) < gap)) return false;
    for (let r = 0; r < 130; r += 5) for (let k = 0; k < (r ? 16 : 1); k++) { const x = x0 + Math.cos(k * 0.3927) * r, z = z0 + Math.sin(k * 0.3927) * r, y = fits(x, z); if (y === null) continue; let b = null, bd = 1e9; for (let a = 0; a < 16; a++) { const D = townRoadD(x + Math.sin(a * 0.3927) * 9, z + Math.cos(a * 0.3927) * 9); if (D < bd) { bd = D; b = a * 0.3927; } } build({ x, z, y, yaw: b, name }); return true; }
    return false;
  };
  put(26, 78, "Hilltop Depot", 0); put(VILLAGE.x + 80, VILLAGE.z + 20, "Green Valley Depot", 0); TOWNS.forEach(T => put(T.x + 60, T.z + 40, T.name + " Depot", 0)); AIRPORTS.forEach((A, i) => { const p = A.toW(0, 260); put(p.x, p.z, ["Southgate", "Eastfield", "Northpoint"][i] + " Depot", 200); }); put(PARL.x - 230, PARL.z, "Parliament Depot", 200); { const p = desW(620, 0); put(p.x, p.z, "Registan Depot", 200); }
  // and along the roads, one every 800 m or so
  let n = 0; for (const R of TROADS) { const pts = R.P ?? R.pts ?? []; let s = 400; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; s += Math.hypot(b.x - a.x, b.z - a.z); if (s > 800 && put(b.x, b.z, "Roadside Depot " + (n + 1), 620)) { s = 0; n++; } } }
  addEventListener("keydown", e => { if (GAME.state === "play" && P.active && !e.repeat && !e.ctrlKey && !e.metaKey && (e.key ?? "").toLowerCase() === "y") leadToGuns(); });
  const b = GUNSTORES.btn = document.createElement("button"); b.id = "nearGuns"; b.title = "The nearest gun shop (Y): shows the way"; b.onclick = () => { b.blur?.(); leadToGuns(); }; document.getElementById("playTop").append(b);
}
// every place that sells guns: the depots and the towns' own gun shops
function gunPlaces() { return [...(typeof CITIES === "undefined" ? [] : CITIES.guns).map(g => ({ x: g.x, z: g.z, name: g.name })), ...GUNSTORES.list.map(d => ({ x: d.front.x, z: d.front.z, name: d.name })), ...townFolk.filter(k => k.kind === "guns").map(k => ({ x: k.p.g.position.x, z: k.p.g.position.z, name: k.shop }))]; }
function nearestGuns(p = playerPos()) { let b = null; for (const q of gunPlaces()) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (!b || d < b.d) b = { ...q, d }; } return b; }
function leadToGuns() { const q = nearestGuns(); if (!q) return; setWaypoint(q.x, q.z); feed(`🔫 Nearest gun shop: ${q.name}, ${far(q.d)} away.`, "ok"); }
function far(d) { return d < 1000 ? Math.round(d / 10) * 10 + " m" : (d / 1000).toFixed(1) + " km"; }
function depotInteraction(p) { for (const d of GUNSTORES.list) if (Math.hypot(d.front.x - p.x, d.front.z - p.z) < 2.4 && Math.abs(d.front.y - p.y) < 1.8) return { act: () => openShop(`Iron Sights, ${d.name}`, P.root.position), label: "Buy guns and ammo" }; return null; }
function updateDepots(dt) {
  if ((GUNSTORES.T -= dt) > 0) return; GUNSTORES.T = 0.5; const c = camera.position;
  for (const q of GUNSTORES.groups) q.o.visible = q.g.visible = Math.hypot(q.d.x - c.x, q.d.z - c.z) < 650;
  if (!P.active) { GUNSTORES.told = false; return; } const q = nearestGuns(); if (!q) return; const t = `🔫 ${far(q.d)}`; if (GUNSTORES.btn.textContent !== t) GUNSTORES.btn.textContent = t;
  if (!GUNSTORES.told) { GUNSTORES.told = true; feed(`🔫 Nearest gun shop: ${q.name}, ${far(q.d)} away. Press ${KEYS.label("y")} to be shown the way.`); }
}
/* ==== GUNSTORES END ==== */
