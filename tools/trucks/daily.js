/* ==== DAILY START ==== (made from tools/trucks/daily.js by tools/trucks/install.mjs: don't edit it here)
   The townspeople's day. Everybody has a home, a job in one shop and a shop they like. They sleep in their beds until about
   half past six, walk to work, work until the afternoon, buy something on the way back (it's in the bag they carry), are home
   for the evening and go to bed at nine. They only move while you're near the town; when you arrive they are where the clock
   says they should be. Shopkeepers stay behind their counters. */
const DAILY = (() => {
  const BAGS = [0xc79a5b, 0xe9e2d0, 0x9c5a2e], GOODS = { grocery: "groceries", bakery: "bread", books: "a book", hardware: "tools", general: "supplies", clothes: "clothes", diner: "a takeaway", saloon: "a pie", guns: null, bank: null, assay: null, sheriff: null }, NO = new Set(["guns", "bank", "assay", "sheriff"]);
  const loc = (h, x, z) => { const c = Math.cos(h.yaw), s = Math.sin(h.yaw); return [h.x + x * c + z * s, h.z - x * s + z * c]; };
  const homes = new Map(), shops = new Map();
  function setup(T) {
    if (homes.has(T)) return; const near = h => Math.abs(h.x - T.x) < 240 && Math.abs(h.z - T.z) < 200;
    homes.set(T, WORLD.townHomes.filter(h => h.kind === "town" && h.town === T.key)); const keep = townFolk.filter(f => f.town === T && f.job === "keeper");
    shops.set(T, WORLD.townHomes.filter(h => h.kind === "shop" && near(h)).map(h => { let k = null, bd = 9; for (const f of keep) { const p = f.p.g.position, d = Math.hypot(p.x - h.x, p.z - h.z); if (d < bd) { bd = d; k = f; } } return { h, kind: k?.kind, name: k?.shop ?? "the shop", s: Math.sign(h.z - T.z), y: k ? k.p.g.position.y : h.y + 0.15 }; }));
    let i = 0; for (const f of townFolk) if (f.town === T && f.job === "walk") {
      const H = homes.get(T), S = shops.get(T); if (!H.length || S.length < 2) continue; const home = H[i % H.length], by = [...S].sort((a, b) => Math.abs(a.h.x - home.x) - Math.abs(b.h.x - home.x)), work = by[i % Math.min(8, by.length)], buy = by.filter(q => q !== work && !NO.has(q.kind)); f.day = { home, work, shop: buy[(i * 3 + 1) % Math.min(6, buy.length)] ?? work, side: Math.floor(i / H.length) % 2 ? 1 : -1, slot: i % 2 ? 1 : -1, late: (i * 0.37) % 1, st: null, n: 0 }; i++;
    }
  }
  const doorOf = h => { const d = h.doorsL?.find(q => q.f === "f" && (q.s?.y0 ?? 0) < 1); return d ? [(d.a + d.b) / 2, d.s.z1] : [0, 4]; };
  // the way between two front doors: out to the pavement, along it, over the road where the streets meet, and in
  function way(T, a, b) {
    const spot = q => { if (q.h) { const i = loc(q.h, 0, 4.0), o = loc(q.h, 0, 5.4); return { in: i, out: o, st: [o[0], T.z + q.s * 7.7], shop: true, s: q.s }; } const [x, z] = doorOf(q), i = loc(q, x, z - 0.6), o = loc(q, x, z + 1.6), s = Math.sign(q.x - T.x) || 1; return { in: i, out: o, st: [T.x + s * 7.5, o[1]], shop: false, s: Math.sign(q.z - T.z) || 1, u: s }; };
    const A = spot(a), B = spot(b), P = [A.in, A.out, A.st]; let side = A.s, x = A.st[0]; const cross = u => { if (side !== B.s) { P.push([u, T.z + side * 7.7], [u, T.z + B.s * 7.7]); side = B.s; } };
    if (!A.shop) { P.push([x, T.z + A.s * 7.7]); cross(x); } else { const u = T.x + (B.shop ? (Math.sign(x - T.x) || 1) * 7.5 : B.u * 7.5); cross(u); } if (!B.shop) P.push([B.st[0], T.z + B.s * 7.7]); P.push(B.st, B.out, B.in); return P;
  }
  const inside = (q, f) => q.h ? [...loc(q.h, 0.85 * f.day.slot, q === f.day.work ? 1.9 : 2.5), q.y] : (() => { const [x, z] = doorOf(q); return [...loc(q, x + 0.35 * f.day.slot, z - 1.5), q.y + 0.05]; })();
  function bag(f, on) { const d = f.day; if (on && !d.bag) { const g = d.bag = dynamic(new THREE.Group()); const m = box(g, 0.24, 0.3, 0.14, std(BAGS[d.slot > 0 ? 0 : 1], { roughness: 0.95 }), 0, 0, 0); m.castShadow = true; box(g, 0.012, 0.13, 0.05, std(0x4a3a28), 0, 0.3, 0); g.position.set(0.34, 0.42, 0.06); f.p.g.add(g); } if (d.bag) d.bag.visible = !!on; }
  function lie(f) {      // in bed (the beds are known once the house has been furnished, as you come near)
    const d = f.day, B = d.home.beds?.length ? d.home.beds[(f.day.side > 0 ? 1 : 0) % d.home.beds.length] : null, g = f.p.g; if (!B) return false; const a = B.d * Math.PI / 2, two = (B.w ?? 0.8) > 0.65 ? 0.36 * d.slot : 0, lx = two, lz = 0.82, [x, z] = loc(d.home, B.x + lx * Math.cos(a) + lz * Math.sin(a), B.z - lx * Math.sin(a) + lz * Math.cos(a)); g.rotation.order = "YXZ"; layDown(f.p); f.p.down = false; g.rotation.set(-Math.PI / 2, d.home.yaw + a, 0); g.position.set(x, d.home.y + B.y + 0.62, z); d.abed = true; return true; }
  function up(f) { const d = f.day; if (d.abed) { d.abed = false; f.p.g.rotation.set(0, 0, 0); } }
  function put(f, q, st) { up(f); const [x, z, y] = inside(q, f); f.p.g.position.set(x, y, z); f.day.st = st; f.day.t = 0; f.day.path = null; }
  function go(f, a, b, st) { const d = f.day; up(f); d.path = way(f.town, a, b); d.i = 0; d.to = b; d.st = st; }
  const hours = d => ({ rise: 6.2 + d.late * 0.9, off: 15.6 + d.late * 1.2, bed: 20.8 + d.late * 0.7 });
  // where the clock says they are
  function sync(f) { const d = f.day, H = hours(d), h = dayHour; bag(f, false); if (h < H.rise || h >= H.bed) { put(f, d.home, "sleep"); lie(f); } else if (h < H.off && h > H.rise + 1.5) put(f, d.work, "work"); else if (h >= H.off && h < H.off + 1.2) put(f, d.work, "work"); else if (h >= H.off) { put(f, d.home, "home"); } else { put(f, d.home, "home"); d.t = 9; } d.sold = h >= H.off + 1.2; }
  let lastH = null;
  function step(f, dt, onFoot) {
    if (!f.day) { if (!WORLD.townHomes) return false; setup(f.town); if (!f.day) return false; } const d = f.day, g = f.p.g, H = hours(d), now = performance.now?.() ?? 0, h = dayHour; if (d.st == null || Math.abs(wrapH(h - (d.h ?? h))) > 0.4) sync(f); d.h = h; d.t = (d.t ?? 0) + dt; const night = h < H.rise || h >= H.bed;
    if (d.path) {
      const q = d.path[d.i], dx = q[0] - g.position.x, dz = q[1] - g.position.z, l = Math.hypot(dx, dz); let sp = f.sp * (night ? 1.6 : 1.25); if (onFoot && Math.hypot(P.root.position.x - g.position.x, P.root.position.z - g.position.z) < 1.1) sp = 0; d.stuck = sp && l > 0.5 && Math.hypot(g.position.x - (d.px ?? 1e9), g.position.z - (d.pz ?? 1e9)) < 0.2 * sp * dt ? (d.stuck ?? 0) + dt : 0; d.px = g.position.x; d.pz = g.position.z;
      if (l < 0.45 || d.stuck > 4) { d.i++; d.stuck = 0; } else { const s = Math.min(l, sp * dt); g.position.x += dx / l * s; g.position.z += dz / l * s; g.rotation.set(0, Math.atan2(dx, dz), 0); }
      const n = d.path.length, inn = d.i === 0 || d.i >= n - 1, y = inn ? (d.i === 0 ? d.y0 ?? g.position.y : d.to.h ? d.to.y : d.to.y + 0.05) : f.town.y + (Math.abs(g.position.z - f.town.z) > 6 ? 0.13 : 0.06); g.position.y += (y - g.position.y) * Math.min(1, dt * 7); if (!inn) clearOfVehicles(g.position, dx / (l || 1), dz / (l || 1), 0.3); walkPose(f.p, f.t, sp);
      if (d.i >= n) { d.path = null; const [x, z, yy] = inside(d.to, f); g.position.set(x, yy, z); d.t = 0; d.y0 = yy; if (d.to === d.home) { d.st = "home"; } else d.st = d.st === "toshop" ? "shop" : "work"; }
      return true;
    }
    if (d.st !== "sleep") walkPose(f.p, f.t, 0);
    if (d.st === "sleep") { if (!d.abed) lie(f); if (!night) { put(f, d.home, "home"); d.t = 5; d.sold = false; bag(f, false); } }
    else if (d.st === "home") { if (night) { if (d.t > 4) { put(f, d.home, "sleep"); lie(f); bag(f, false); } } else if (d.t > 8 && h < H.off - 2) { d.y0 = g.position.y; bag(f, false); d.sold = false; go(f, d.home, d.work, "towork"); } else if (d.t > 6) bag(f, false); }
    else if (d.st === "work") { const w = d.work.h; g.rotation.set(0, w.yaw + (d.slot > 0 ? -2.2 : 2.2), 0); f.p.arms[0].rotation.x = -0.8 + Math.sin(f.t * 1.9) * 0.35; f.p.arms[1].rotation.x = -0.7 + Math.sin(f.t * 1.5 + 1) * 0.3; if (h >= H.off || h < H.rise) { d.y0 = g.position.y; if (d.shop !== d.work && !d.sold && !night) go(f, d.work, d.shop, "toshop"); else go(f, d.work, d.home, "tohome"); } }
    else if (d.st === "shop") { const w = d.shop.h; g.rotation.set(0, w.yaw + Math.PI, 0); if (d.t > 4) f.p.arms[1].rotation.x = -1.2; if (d.t > 9) { f.p.arms[1].rotation.x = 0; d.sold = true; d.n++; SOLD.n++; bag(f, true); d.y0 = g.position.y; const what = GOODS[d.shop.kind] ?? "something for supper"; if (P.active && Math.hypot(P.root.position.x - g.position.x, P.root.position.z - g.position.z) < 9) feed(`🛍️ Somebody bought ${what} at ${d.shop.name}.`); go(f, d.shop, d.home, "tohome"); } }
    return true;
  }
  const wrapH = x => { x = ((x + 12) % 24 + 24) % 24 - 12; return x; }, SOLD = { n: 0 };
  // is one of them at this door? (it swings open for them too)
  const atDoor = (x, z) => townFolk.some(f => f.day?.path && f.p.g.visible && Math.abs(f.p.g.position.x - x) < 1.5 && Math.abs(f.p.g.position.z - z) < 1.5);
  return { step, atDoor, SOLD, way, hours };
})();
/* ==== DAILY END ==== */
