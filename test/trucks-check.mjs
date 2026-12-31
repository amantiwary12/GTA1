// the trucks: every design is built and has what a drivable needs; the gearbox; the hauliers' routes, trade and nights
{
  const { TRUCKS, GEARS, FREIGHT, P, drivables, keys, enterVehicle, exitVehicle, WANT } = T, run = s => { for (let i = 0; i < s * 60; i++) frame(); };
  WANT.peace = true; const say = (name, ok, more = "") => check(!!ok, `${name}${more ? ` (${more})` : ""}`), PART = process.env.PART ?? "";      // (PART=gears or PART=freight: half of it)
  const put = (v, y, side) => { const x = y.x - y.fz * side, z = y.z + y.fx * side; v.g.position.set(x, y.y + 0.2, z); Object.assign(v.drive, { yaw: Math.atan2(y.fx, y.fz), speed: 0, lat: 0, yawRate: 0, vy: 0, air: false, y: y.y + 0.2 }); v.fwd.set(y.fx, 0, y.fz); P.root.position.set(x + 3, y.y + 0.2, z); };
  const all = drivables.filter(v => TRUCKS.DESIGNS[v.design] || v.isTrailer), missing = Object.keys(TRUCKS.DESIGNS).filter(k => !all.some(v => v.design === k));
  say("all the truck designs are on the map", !missing.length, missing.join() || `${all.length} trucks and trailers`);
  say("every truck has a door, a wheel, a gear lever, an eye and a gauge spot", all.every(v => v.isTrailer || (v.door && v.steerWheel && v.lever && v.eye && v.gaugePos)));
  const Y = FREIGHT.YARDS[0]; say("freight yards", FREIGHT.YARDS.length >= 9, FREIGHT.YARDS.map(y => y.name).join(", "));
  // the gearbox: up through the gears in order, then down again
  const go = (v, label) => {
    put(v, Y, 1.7); enterVehicle(v);
    const seen = [], dn = []; let most = 0, off = 0;
    const R = Y.R.pts, stay = () => { const p = v.g.position; let b = 0, bd = 1e9; R.forEach((q, i) => { const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (d < bd) { bd = d; b = i; } }); const a = R[b], c = R[(b + 1) % R.length], l = Math.hypot(c.x - a.x, c.z - a.z), fx = (c.x - a.x) / l, fz = (c.z - a.z) / l, o = (p.x - a.x) * -fz + (p.z - a.z) * fx - 1.7; p.x += fz * o; p.z -= fx * o; v.drive.yaw = Math.atan2(fx, fz); };      // (kept in its lane round the bends)
    keys.add("w"); for (let i = 0; i < 60 * 14; i++) { stay(); frame(); const g = v.gb.g; if (g !== seen[seen.length - 1]) seen.push(g); most = Math.max(most, v.gb.rpm); off = Math.max(off, GEARS.reach(v)); }
    keys.delete("w"); const top = v.drive.speed, up = seen.filter(g => g > 0), ordered = up.every((g, i) => !i || g === up[i - 1] + 1);
    keys.add("s"); for (let i = 0; i < 60 * 9 && v.drive.speed > 0.4; i++) { stay(); frame(); if (v.gb.g !== dn[dn.length - 1]) dn.push(v.gb.g); }
    keys.delete("s"); run(1);
    say(`${label}: up through the gears, down again, a hand on the lever`, up.length >= 3 && ordered && dn.every((g, i) => !i || g < dn[i - 1]) && v.gb.g <= 1 && off > 0.95 && most <= GEARS.boxOf(v).red * 1.08, `up ${up.join()} to ${(top * 3.6).toFixed(0)} km/h, down ${dn.join()}, ${most.toFixed(0)} rpm; at ${v.g.position.x.toFixed(0)},${v.g.position.z.toFixed(0)}, ${v.damage.toFixed(2)} damage${top < 1 ? ", near " + drivables.filter(o => o !== v && o.g.position.distanceTo(v.g.position) < 25).map(o => `${o.name} ${o.g.position.distanceTo(v.g.position).toFixed(0)} m`).join() : ""}`);
    exitVehicle(); run(2.5); put(v, Y, 30);                    // (out of the next one's way)
  };
  if (!PART || PART === "gears") { go(drivables.find(v => v.kind === "car" && !v.police && !v.ai), "a car"); go(drivables.find(v => v.design === "army"), "the army six-wheeler"); go(drivables.find(v => v.design === "trophy"), "the desert racer"); }
  if (!PART || PART === "freight") {
  // the hauliers' routes
  const H = FREIGHT.HAULS;
  say("haulage routes", FREIGHT.ROUTES.length >= 6, FREIGHT.ROUTES.map(r => `${r.name} ${(r.length / 1000).toFixed(1)} km`).join(", "));
  const sharp = [], wet = [];
  for (const r of FREIGHT.ROUTES) for (let i = 0; i < r.K; i++) {
    const a = r.curve.getTangentAt(i / r.K), b = r.curve.getTangentAt(((i + 0.4) / r.K) % 1), p = r.curve.getPointAt(i / r.K);
    if (a.x * b.x + a.z * b.z < 0) sharp.push(`${r.name} ${p.x.toFixed(0)},${p.z.toFixed(0)}`);
    if (Math.abs(p.y - (T.RIVERS.deck(p.x, p.z) ?? T.terrainHeight(p.x, p.z))) > 1.6 && !T.TROADS.some(R => /ridge|lyover/.test(R.name ?? "") && R.at(p.x, p.z).d < 12)) wet.push(`${r.name} ${p.x.toFixed(0)},${p.z.toFixed(0)}`);
  }
  say("no route turns back on itself", !sharp.length, sharp.slice(0, 8).join(" | ")); say("the routes stay on the roads", wet.length < 6, `${wet.length}: ${wet.slice(0, 8).join(" | ")}`);
  const d0 = H.map(h => h.odoM), cash = FREIGHT.FIRMS.map(f => f.cash); run(150);
  say("every haulier is driving", H.every((h, i) => h.odoM - d0[i] > 250 || h.wait > 0), H.map((h, i) => Math.round(h.odoM - d0[i])).join());
  say("loads were sold and the firms' books moved", FREIGHT.FIRMS.some(f => f.trips > 0) && FREIGHT.FIRMS.some((f, i) => f.cash !== cash[i]), FREIGHT.FIRMS.map(f => `${f.name} $${f.cash} (${f.trips})`).join(", "));
  // beside one: on the road, its trailer behind it
  const h = H.find(x => x.rig && !(x.wait > 0) && x.route.name.startsWith("ring")) ?? H[0], m0 = h.odoM; let worst = 0, gap = 0;
  for (let i = 0; i < 60 * 25; i++) {
    const p = h.g.position; if (i % 30 === 0) P.root.position.set(p.x - h.fwd.z * 40, p.y, p.z + h.fwd.x * 40);
    frame(); if (i > 90) { worst = Math.max(worst, Math.abs(p.y - T.terrainHeight(p.x, p.z))); const t = h.trailer.g.position; gap = Math.max(gap, Math.abs(Math.hypot(t.x - p.x, t.z - p.z) - 7.8)); }
  }
  say("near you a rig drives on the road with its trailer behind", !h.far && h.odoM - m0 > 100 && worst < 1.2 && gap < 0.8, `${(h.odoM - m0).toFixed(0)} m, height off ${worst.toFixed(2)}, hitch off ${gap.toFixed(2)}`);
  // after dark they sleep in the bunk, and set off again in the morning
  T.setHour(22); run(110); const zz = H.filter(x => x.sleeping);
  say("at night drivers sleep in their bunks", zz.length >= 5 && zz.every(x => !x.bunk || x.crew.position.x > 0.8), `${zz.length} of ${H.length} asleep`);
  T.setHour(6); run(40); say("in the morning they drive on", H.every(x => !x.sleeping) && zz.every(x => Math.abs(x.crew.position.x - x.eye.x) < 0.01));
  // a load of your own
  const v = drivables.find(q => q.design === "army"), J = FREIGHT.JOB; put(v, Y, Y.bay); enterVehicle(v); run(2.5); const L = J.load;
  say("stopping your lorry in a yard loads it", !!L, L && `${L.to.name}, $${L.pay}`);
  if (L) { const c0 = T.PL.cash; J.last = null; put(v, L.to, L.to.bay); run(3); say("and the yard it's for pays you", T.PL.cash - c0 === L.pay, `+$${T.PL.cash - c0}`); }
  exitVehicle(); run(2);
  }
  // the townspeople's day: in bed at night, at work by day, shopping after it, home again
  if (!PART || PART === "daily") {
    const town = T.TOWNS[0], folk = T.townFolk.filter(f => f.town === town && f.job === "walk"), count = () => folk.reduce((o, f) => ((o[f.day.st] = (o[f.day.st] ?? 0) + 1), o), {}), text = o => Object.entries(o).map(([k, n]) => `${k} ${n}`).join(", ");
    P.root.position.set(town.x, town.y + 0.2, town.z + 14); T.setHour(1); run(6); say("at night they are in bed", folk.every(f => f.day?.st === "sleep") && folk.filter(f => f.day.abed).length >= 8, `${folk.filter(f => f.day?.abed).length} of ${folk.length} lying in a bed; ${text(count())}`);
    T.setHour(6.1); let walked = 0; for (let i = 0; i < 60 * 45; i++) { frame(); walked = Math.max(walked, folk.filter(f => f.day.st === "towork" && f.day.path).length); } run(60); say("in the morning they walk to work", walked >= 4 && folk.filter(f => f.day.st === "work").length >= 8, `${walked} on the way at once; ${text(count())}`);
    T.setHour(15.4); const n0 = T.DAILY.SOLD.n; let bags = 0; const lost = new Set(); for (let i = 0; i < 60 * 165; i++) { frame(); if (i % 20 === 0) { bags = Math.max(bags, folk.filter(f => f.day.bag?.visible && f.day.st === "tohome").length); for (const f of folk) if (Math.abs(f.p.g.position.y - town.y) > 9 || Math.abs(f.p.g.position.x - town.x) > 260) lost.add(f); } }
    say("after work they shop and carry it home", T.DAILY.SOLD.n - n0 >= 7 && bags >= 1 && !lost.size && folk.filter(f => ["home", "sleep"].includes(f.day.st)).length >= 8, `${T.DAILY.SOLD.n - n0} bought something, ${bags} with bags at once; ${text(count())}`);
  }
}
