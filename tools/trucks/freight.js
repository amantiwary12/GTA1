/* ==== FREIGHT START ==== (made from tools/trucks/freight.js by tools/trucks/install.mjs: don't edit it here)
   Haulage over the whole world. Five firms run lorries round the Outer Ring Highway, the Frontier Road, the passes and the
   towns. Each buys a load at one freight yard and sells it where it pays better, paying for fuel and the driver. After dark a
   driver pulls into the next yard with room and sleeps in the bunk until dawn. The yards are lay-bys on both sides of the
   road; stop your own lorry, van or pickup in one to take a load, and again at the yard it's for to be paid.
   Near you a haulier is an ordinary Vehicle (traffic rules, hijacking, police); far from you it only counts its way along. */
const FREIGHT = (() => {
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), NEAR = 520, rnd = (() => { let s = 4242; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), RING = HWY[0], FRONT = TROADS.find(R => R.closed && R.world);
  const GOODS = [["steel", 5200], ["grain", 2100], ["timber", 2800], ["fuel", 6400], ["vegetables", 2300], ["furniture", 4300], ["machine parts", 7200], ["cement", 1900]];
  /* ---- the road network the lorries plan on (its own small graph: every road, towns' main streets and the prison road's start) ---- */
  const G = [], ends = []; let line = 0;
  const link = (a, b) => { const w = Math.hypot(G[a].x - G[b].x, G[a].z - G[b].z); G[a].adj.push([b, w]); G[b].adj.push([a, w]); };
  const poly = (pts, o = {}) => { const id = ++line; let f = -1, p = -1; for (let i = 0; i < pts.length; i++) { const q = pts[i]; if (p >= 0 && i < pts.length - 1 && Math.hypot(q.x - G[p].x, q.z - G[p].z) < 12) continue; G.push({ x: q.x, y: q.y, z: q.z, line: id, adj: [], ...o }); const n = G.length - 1; if (p >= 0) link(p, n); else f = n; p = n; } if (o.closed) link(p, f); else ends.push(f, p); return [f, p]; };
  for (const R of TROADS) if (!R.name?.endsWith("cutting") && !R.name?.includes("Track")) poly(R.pts, { hwy: !!R.hwy, closed: !!R.closed }); poly(JR);
  for (const T of TOWNS) { const E = T.ext, a = Math.min(-T.hw, E && E.u0 < 0 ? E.street : -T.hw), b = Math.max(T.hw, E && E.u0 > 0 ? E.street : T.hw), s = []; for (let u = a; u <= b; u += 12) s.push({ x: T.x + u, y: T.y, z: T.z }); poly(s, { town: true }); }
  { const M = TOWNS[0], av = (a, b, c, d) => { const o = [], n = Math.ceil(Math.hypot(c - a, d - b) / 13); for (let i = 0; i <= n; i++) o.push({ x: M.x + a + (c - a) * i / n, y: M.y, z: M.z + b + (d - b) * i / n }); poly(o, { town: true }); }; av(66, -98, 196, -98); av(66, 98, 196, 98); av(196, -98, 196, 98); av(74, -98, 74, 98); }      // (Maplewood's avenues lead to its highway link)
  for (const e of ends) { const best = new Map(); G.forEach((n, i) => { if (n.line === G[e].line) return; const d = Math.hypot(n.x - G[e].x, n.z - G[e].z); if (d < 32 && Math.abs((n.y ?? 0) - (G[e].y ?? 0)) < 5 && d < (best.get(n.line)?.d ?? 99)) best.set(n.line, { i, d }); }); for (const { i } of best.values()) link(e, i); }
  const nearest = (x, z, ok = () => true) => { let b = -1, bd = Infinity; G.forEach((n, i) => { const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd && ok(n)) { bd = d; b = i; } }); return b; };
  function path(a, b, ban) {      // shortest way from a to b that keeps off the nodes in `ban` (so it never turns round on the road)
    const D = new Float64Array(G.length).fill(Infinity), from = new Int32Array(G.length).fill(-1), H = [[0, a]]; D[a] = 0;
    const push = x => { let i = H.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, pop = () => { const r = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[i][0] <= H[c][0]) break; [H[c], H[i]] = [H[i], H[c]]; i = c; } } return r; };
    while (H.length) { const [d, i] = pop(); if (i === b) break; if (d > D[i]) continue; for (const [j, w] of G[i].adj) if ((!ban.has(j) || j === b) && d + w < D[j]) { D[j] = d + w; from[j] = i; push([d + w, j]); } }
    if (D[b] === Infinity) return null; const o = [b]; while (o[0] !== a) o.unshift(from[o[0]]); return o;
  }
  function tour(ws) {
    const N = ws.map(w => nearest(w[0], w[1], w[2])); let all = [N[0]];
    for (let k = 1; k <= N.length; k++) { const last = k === N.length, ban = new Set(all.slice(-14, -1)); if (last) all.slice(1, 14).forEach(i => ban.add(i)); const p = path(all[all.length - 1], N[k % N.length], ban); if (!p) return null; all.push(...p.slice(1)); }
    all.pop(); return all.map(i => G[i]);
  }
  // a closed line of road points -> the right-hand lane along it, corners eased, with a speed for every stretch
  function routeOf(name, P) {
    const unkink = P => { for (let k = 0, hit = true; hit && k < 60; k++) { hit = false; for (let i = 0; i < P.length; i++) { const n = P.length, a = P[(i + n - 1) % n], p = P[i], b = P[(i + 1) % n], x = p.x - a.x, z = p.z - a.z, X = b.x - p.x, Z = b.z - p.z; if (x * X + z * Z < 0.05 * Math.hypot(x, z) * Math.hypot(X, Z)) { P = P.filter((_, j) => j !== i); hit = true; i--; } } } return P; }; P = unkink(P);      // (a join that steps back a little: drop the kink)
    const n = P.length, keep = P.filter((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], c = Math.cos(wrap(Math.atan2(b.x - p.x, b.z - p.z) - Math.atan2(p.x - a.x, p.z - a.z))); return !(c < 0.8 && Math.hypot(b.x - p.x, b.z - p.z) < 9); }), m = keep.length, off = keep.map(p => p.hwy ? 5.1 : 2.1), sm = off.map((_, i) => { let s = 0; for (let k = -3; k <= 3; k++) s += off[(i + k + m) % m]; return s / 7; });
    const L = unkink(keep.map((p, i) => { const a = keep[(i + m - 1) % m], b = keep[(i + 1) % m], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return new THREE.Vector3(p.x - (b.z - a.z) / l * sm[i], p.y ?? terrainHeight(p.x, p.z), p.z + (b.x - a.x) / l * sm[i]); }));
    const curve = new THREE.CatmullRomCurve3(L, true, "centripetal"); curve.arcLengthDivisions = L.length * 4; const length = curve.getLength(), K = Math.ceil(length / 12), T = [...Array(K)].map((_, i) => curve.getTangentAt(i / K)), sp = new Float32Array(K);
    for (let i = 0; i < K; i++) { const c = Math.hypot(T[i].x, T[i].z), d = T[(i + 1) % K], a = Math.acos(Math.min(1, (T[i].x * d.x + T[i].z * d.z) / (c * Math.hypot(d.x, d.z) || 1))) / 12; sp[i] = Math.max(3.2, Math.min(24, Math.sqrt(1.7 / Math.max(a, 1e-4)))); }
    for (let k = 0; k < 2; k++) for (let i = K - 1; i >= 0; i--) sp[i] = Math.min(sp[i], Math.sqrt(sp[(i + 1) % K] ** 2 + 2 * 1.1 * 12));
    return { name, pts: L, curve, length, sp, K, stops: [], stopU: 0 };
  }
  /* ---- the freight yards: straight, level, clear of junctions and houses ---- */
  const YARDS = [], NAMES = ["Eastgate Yard", "Southfork Yard", "Millbrook Yard", "Westway Yard", "Highmoor Yard", "Northcross Yard", "Frontier East Yard", "Saltmarsh Yard", "Far South Yard", "Sundown Yard", "Snowline Yard", "Ember View Yard"];
  for (const [R, count] of [[RING, 6], [FRONT, 6]]) { if (!R) { NAMES.splice(0, count); continue; } const n = R.pts.length; for (let k = 0; k < count; k++) {
    let best = null; for (let j = 0; j < n / count - 14; j += 2) { const i = Math.floor(k * n / count + j) % n, p = R.pts[i], at = d => R.pts[(i + d + n) % n], h = d => Math.atan2(at(d + 1).x - at(d).x, at(d + 1).z - at(d).z); let bend = 0; for (let d = -6; d < 6; d++) bend += Math.abs(wrap(h(d + 1) - h(d))); const slope = Math.abs(at(6).y - at(-6).y) / 96;
      if (TROADS.some(O => O !== R && O.at(p.x, p.z).d < 75) || WORLD.houses.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 62) || (R === RING && XWAY?.C && Math.hypot(XWAY.C.x - p.x, XWAY.C.z - p.z) < 160)) continue; const c = bend * 3 + slope * 10; if (!best || c < best.c) best = { c, i }; }
    const name = NAMES.shift(); if (!best) continue; const p = R.pts[best.i], q = R.pts[(best.i + 1) % n], l = Math.hypot(q.x - p.x, q.z - p.z); YARDS.push({ name, R, i: best.i, x: p.x, z: p.z, y: p.y, fx: (q.x - p.x) / l, fz: (q.z - p.z) / l, hwy: R === RING, lane: R === RING ? 5.1 : 2.1, bay: R === RING ? 9.4 : 6.2, half: 40, k: GOODS.map(() => 0.72 + rnd() * 0.56) }); } }
  const paved = (x, z) => YARDS.some(Y => Math.abs(x - Y.x) < 62 && Math.abs(z - Y.z) < 62 && Y.R.at(x, z).d < (Y.hwy ? 12.4 : 8.7));
  function buildYards() {
    const asphalt = new THREE.MeshStandardMaterial({ color: 0x36393d, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), white = new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
    for (const Y of YARDS) { const g = new THREE.Group(), n = Y.R.pts.length, w0 = Y.hwy ? 6.9 : 3.9, w1 = Y.hwy ? 11.6 : 7.9;
      const strip = (s, a, b, d0, d1, mat, lift, taper = 0) => { const v = [], ix = []; let c = 0; for (let d = d0; d <= d1 + 0.01; d += Math.min(4, d1 - d0)) { const t = d / 8, j = Math.floor(t), f = t - j, A = Y.R.pts[(Y.i + j + n) % n], B = Y.R.pts[(Y.i + j + 1 + n) % n], l = Math.hypot(B.x - A.x, B.z - A.z) || 1, x = A.x + (B.x - A.x) * f, z = A.z + (B.z - A.z) * f, nx = (B.z - A.z) / l * s, nz = -(B.x - A.x) / l * s, e = taper ? Math.min(1, (d - d0) / taper, (d1 - d) / taper) : 1; for (const o of [a, a + (b - a) * e]) { const X = x + nx * o, Z = z + nz * o; v.push(X, terrainHeight(X, Z) + lift, Z); } if (c++) { const q = (c - 2) * 2; s > 0 ? ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3) : ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } const m = new THREE.BufferGeometry(); m.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); m.setIndex(ix); m.computeVertexNormals(); const q = new THREE.Mesh(m, mat); q.receiveShadow = true; g.add(q); };
      for (const s of [1, -1]) { strip(s, w0, w1, -56, 56, asphalt, 0.1, 16); strip(s, w0 + 0.1, w0 + 0.24, -36, 36, white, 0.13); for (const d of [-36, -12, 12, 36]) strip(s, w0 + 0.1, w1 - 0.3, d, d + 0.14, white, 0.13);
        const nx = Y.fz * s, nz = -Y.fx * s, X = Y.x + nx * (w1 + 1.3) - Y.fx * s * 44, Z = Y.z + nz * (w1 + 1.3) - Y.fz * s * 44, y = terrainHeight(X, Z), b = sub(g, X, y, Z); b.rotation.y = Math.atan2(-Y.fx * s, -Y.fz * s) + Math.PI; for (const x of [-1.7, 1.7]) box(b, 0.12, 3.2, 0.12, M.steel, x, 0, 0); for (const r of [0, Math.PI]) sign(b, `🅿 ${Y.name.toUpperCase()}`, 4.6, 0, 2.5, r ? -0.08 : 0.08, r, 1.0, "#14506e", "#ffffff"); }
      scene.add(g); }
  }
  /* ---- the firms and their lorries ---- */
  const FIRMS = [["Ridgeline Freight", 0xc8141e], ["Ember Fuels", 0xf2f2f0], ["Hilltop Haulage", 0xf0f0ec], ["Silver Lake Logistics", 0xb9bdc2], ["Copper Valley Produce", 0x27407c]].map(([name, col]) => ({ name, col, cash: 30000, trips: 0, log: [] }));
  const pay = (F, text, n) => { F.cash += n; F.log.unshift({ text, n }); F.log.length = Math.min(F.log.length, 8); };
  const HAULS = [], TRAILERS = [];
  class Hauler extends Vehicle {
    constructor(model, route, u, firm, top) { super(model, route, u, 8); this.drive ??= { yaw: 0, y: 0, pitch: 0, roll: 0, speed: 0 }; this.haul = true; this.firm = firm; this.top = top; this.accel = this.rig ? 1.3 : 1.7; this.name = `${firm.name} ${this.rig ? "rig" : "lorry"}`; this.label = firm.name; this.cargo = null; this.route = { ...route, stops: [], onStop: () => this.arrive() }; this.calls = YARDS.map((Y, i) => { let b = null; for (let k = 0; k < route.K; k++) { const p = route.curve.getPointAt(k / route.K), d = Math.hypot(p.x - Y.x, p.z - Y.z); if (d < 26 && (!b || d < b.d)) b = { d, u: k / route.K, Y }; } return b; }).filter(Boolean); this.plan(); this.place(); }
    get far() { const p = this.g.position, c = camera.position; return Math.hypot(p.x - c.x, p.z - c.z) > NEAR; }
    plan() {      // the next yard on the way (after dark only one with room to sleep)
      this.laneTarget = 0; if (!this.calls?.length) { this.next = null; this.route.stops = []; return; } const night = this.built && nightNow(), o = this.calls.map(c => ({ c, d: ((c.u - this.u + 1) % 1) * this.route.length })).filter(q => q.d > 90).sort((a, b) => a.d - b.d), free = o.filter(q => !HAULS.some(h => h !== this && h.next?.Y === q.c.Y && (h.wait > 0 || h.next.d0 < q.d) && Math.abs(wrap((h.drive?.yaw ?? 0) - (this.drive?.yaw ?? 0))) < 1.6 && h.wait > 20)); this.next = (night ? free[0] ?? o[0] : o[Math.min(o.length - 1, rnd() < 0.35 ? 1 : 0)])?.c ?? this.calls[0]; this.route.stops = [this.next.u];
    }
    place() {
      if (!this.drive || !this.route.sp) return super.place(); const q = this.poseAt(0), y = this.route.curve.getPointAt(this.u).y, D = this.drive, g = this.g; D.yaw = Math.atan2(q.fx, q.fz); D.speed = this.v ?? 0; g.position.set(q.x, y, q.z); this.fwd.set(q.fx, 0, q.fz);
      if (!this.built || this.far) { D.y = y; D.pitch = D.roll = 0; } else { const k = groundPose({ spec: this.spec, drive: { y: Math.max(y, terrainHeight(q.x, q.z)) + 0.3 } }, q.x, q.z, D.yaw); D.y = D.gy = k.y; D.pitch = k.pitch; D.roll = k.roll; g.position.y = k.y; }
      g.rotation.set(-D.pitch, D.yaw, D.roll, "YXZ");
    }
    update(dt, all) {
      this.built = true; const R = this.route, L = R.length, ahead = this.next ? ((this.next.u - this.u + 1) % 1) * L : Infinity; if (this.sleeping && !nightNow()) this.wake();
      if (this.next && !(this.wait > 0)) { if (ahead < 75) { if (this.laneTarget === 0) { this.laneTarget = this.next.Y.lane - this.next.Y.bay; this.laneK = (this.next.Y.bay - this.next.Y.lane) / 38; } } else if (this.laneTarget < 0) { this.laneTarget = 0; this.laneK = 4.3 / 38; } }
      if (this.tag > 0) this.tag -= dt; const vmax = Math.min(this.top, R.sp[Math.floor(this.u * R.K) % R.K], Math.sqrt(4 + 2 * 1.0 * Math.max(0, ahead - 1)));
      const ghost = (this.stillT ?? 0) > 25 && !(this.wait > 0) && !P.vehicle?.haul && Math.hypot(this.g.position.x - playerPos().x, this.g.position.z - playerPos().z) > 110;
      if (!this.far && !ghost) { this.maxSpeed = vmax; super.update(dt, all); if (this.steer) { const a = R.curve.getTangentAt((this.u + 5 / L) % 1), k = wrap(Math.atan2(a.x, a.z) - this.drive.yaw); for (const s of this.steer) s.rotation.y += (Math.max(-0.5, Math.min(0.5, k * 1.5)) - s.rotation.y) * Math.min(1, dt * 4); } return; }
      if (this.broken || this.towing || this.policeDriving || (this.damage ?? 0) >= 0.9) return; if (this.wait > 0) { this.wait -= dt; this.v = 0; return; } let want = vmax;
      for (const h of HAULS) if (h !== this && h.ai) { const dx = h.g.position.x - this.g.position.x, dz = h.g.position.z - this.g.position.z, d = dx * this.fwd.x + dz * this.fwd.z; if (d > 0 && d < 60 && Math.abs(dx * this.fwd.z - dz * this.fwd.x) < 1.6) want = Math.min(want, Math.max(0, (d - 32) * 0.6)); }
      this.v += Math.max(-3 * dt, Math.min(this.accel * dt, want - this.v)); if (ghost) { this.v = Math.max(this.v, 3); if ((this.ghostD = (this.ghostD ?? 0) + this.v * dt) > 30) { this.stillT = 0; this.ghostD = 0; } } const s = this.v * dt, u = this.u; this.u = (u + s / L) % 1; this.odo = (this.odo ?? 0) + s; this.odoM = (this.odoM ?? 0) + s; const to = this.laneTarget ?? 0, lo = this.laneOff ?? 0; this.laneOff = lo + Math.max(-s * 0.12, Math.min(s * 0.12, to - lo));
      if (this.next && ahead <= s && ahead >= 0) { this.v = 0; this.arrive(); } this.place(); for (const w of this.wheels) w.rotation.x += s / this.wheelR;
    }
    arrive() {      // in the yard: sell what's aboard, pay for the trip, take the best load for the next yard
      const F = this.firm, Y = this.next?.Y; this.wait = 9 + rnd() * 9; if (!Y) return; const near = !this.far && P.active; const km = ((this.odoM ?? 0) - (this.paidAt ?? this.odoM ?? 0)) / 1000; this.paidAt = this.odoM; if (km > 0.05) pay(F, `fuel and driver, ${km.toFixed(1)} km`, -Math.round(120 + km * 60));
      if (this.cargo) { const c = this.cargo, get = Math.round(c.n * price(Y, c.good)); pay(F, `${GOODS[c.good][0]} sold at ${Y.name}`, get); F.trips++; Y.k[c.good] = Math.max(0.6, Y.k[c.good] * 0.95); if (near) feed(`🚛 ${F.name} sold a load of ${GOODS[c.good][0]} at ${Y.name} for $${get.toLocaleString()}.`); }
      const here = this.next; this.u = here.u; const night = nightNow(); this.plan(); const N = this.next?.Y ?? Y; let b = 0, bk = -Infinity; const only = this.design === "tanker" || this.trailer?.design === "tanker"; GOODS.forEach((g, i) => { if (only !== (g[0] === "fuel")) return; const m = price(N, i) - price(Y, i); if (m > bk) { bk = m; b = i; } }); this.cargo = { good: b, n: 1 }; pay(F, `${GOODS[b][0]} bought at ${Y.name}`, -Math.round(price(Y, b))); Y.k[b] = Math.min(1.35, Y.k[b] * 1.03); this.status = `${GOODS[b][0]} for ${N.name}`; this.laneTarget = Y.lane - Y.bay; this.laneOff = this.laneTarget; if (night) this.sleep(); }
    // the night: the engine off, the driver out of the seat and into the bunk
    sleep() { this.sleeping = true; this.wait = 1e6; this.status = "asleep in the bunk"; this.lightsOn = false; const c = this.crew, f = this.crewFig; if (!c || !f || !this.bunk) return; const keep = []; c.traverse(o => { if (!o.isMesh) keep.push([o, o.position.clone(), o.quaternion.clone()]); }); this.seatPose = keep; for (const l of f.knees ?? []) l.rotation.x = 0; for (const l of f.elbows ?? []) l.quaternion.identity(); for (const a of f.arms ?? []) a.quaternion.identity(); layDown(f); f.down = false; f.asleep = true; c.position.set(0.86, this.bunk.y, this.bunk.z); c.rotation.set(0, Math.PI / 2, 0); }
    wake() { this.sleeping = false; this.wait = 2 + rnd() * 25; this.status = "on the road again"; if (this.seatPose) { for (const [o, p, q] of this.seatPose) { o.position.copy(p); o.quaternion.copy(q); } this.crewFig.asleep = false; this.seatPose = null; } }
  }
  const nightNow = () => dayHour >= 21.5 || dayHour < 5.5, price = (Y, i) => GOODS[i][1] * Y.k[i];
  // the routes: both big roads both ways, a tour of the towns, and the passes
  const ROUTES2 = [], add = (name, P) => { if (P && P.length > 40) ROUTES2.push(routeOf(name, P)); }, thin = (R, rev) => { const p = R.pts.filter((_, i) => i % 2 === 0).map(q => ({ ...q, hwy: R === RING })); return rev ? p.reverse() : p; }, on = R => n => R.pts.some(p => Math.abs(p.x - n.x) < 0.1 && Math.abs(p.z - n.z) < 0.1), at = (R, a) => { let b = null, bd = 9; for (const p of R.pts) { const d = Math.abs(wrap(Math.atan2(p.z, p.x) - a)); if (d < bd) { bd = d; b = p; } } return [b.x, b.z, on(R)]; };
  add("ring", thin(RING)); add("ring back", thin(RING, true)); if (FRONT) { add("frontier", thin(FRONT)); add("frontier back", thin(FRONT, true)); }
  const T = TOWNS.map(t => [t.x, t.z, n => n.town]); add("towns", tour([at(RING, 1.2), T[0], T[1], at(RING, -2.6), at(RING, -1.6), at(RING, 0.3)]));
  if (FRONT) { add("passes", tour([at(RING, 0.2), at(FRONT, 0.9), at(FRONT, 1.5), at(RING, 2.2), at(RING, 3.0), at(FRONT, -2.5), at(FRONT, -1.7), at(RING, -0.8)])); }
  const byName = n => ROUTES2.find(r => r.name === n) ?? ROUTES2[0];
  // [route, where on it, firm, tractor or lorry, trailer, top speed]
  const LIST = [["ring", 0.05, 0, "conv", "box", 22], ["ring", 0.38, 1, "globe", "tanker", 20], ["ring", 0.7, 2, "hauler", "ribbed", 19], ["ring back", 0.2, 3, "euro", "box", 22], ["ring back", 0.55, 4, "stake", null, 20], ["ring back", 0.86, 0, "globe", "box", 21], ["frontier", 0.1, 1, "euro", "tanker", 20], ["frontier", 0.6, 3, "box", null, 21], ["frontier back", 0.3, 2, "hauler", "ribbed", 19], ["frontier back", 0.8, 4, "stake", null, 20], ["towns", 0.15, 3, "box", null, 15], ["towns", 0.65, 4, "stake", null, 15], ["passes", 0.3, 0, "conv", "box", 19], ["passes", 0.8, 2, "dump", null, 17]];
  for (const [r, u, f, key, tr, top] of LIST) { const F = FIRMS[f], m = tr ? makeRig(F.col, key) : key === "dump" ? makeDumpTruck(0xf2efe6) : TRUCKS.make(key, { cab: F.col, body: key === "stake" ? 0x24272b : 0xf4f4f2, label: F.name.toUpperCase(), big: true }), h = new Hauler(m, byName(r), u, F, top); h.cargo = { good: tr === "tanker" ? 3 : HAULS.length % 3, n: 1 }; if (h.dump) h.dump.full = true; h.u0 = u; HAULS.push(h); if (tr) { const t = makeTrailer({ box: 0xf4f4f2, ribbed: 0xe0641c, tanker: 0xf4f4f2 }[tr], F.name.toUpperCase(), tr); t.pull = h; h.trailerModel = t; TRAILERS.push(t); } }
  buildYards();
  // the trailers, once parkVehicle exists
  const trailers = () => HAULS.filter(h => h.trailerModel).map(h => { const p = h.g.position, y = h.drive.yaw, d = RIG.kz - TRL.kp, t = parkVehicle(h.trailerModel, p.x + Math.sin(y) * d, p.z + Math.cos(y) * d, y); t.g.position.y = p.y; h.trailer = t; t.hitch = h; t.hooked = true; return t; });
  function farTrailer(r) { if (!r.haul || !r.ai || !r.trailer?.hooked || !r.far) return false; const t = r.trailer, p = r.g.position, y = r.drive.yaw, d = RIG.kz - TRL.kp; t.g.position.set(p.x + Math.sin(y) * d, p.y, p.z + Math.cos(y) * d); t.drive.yaw = y; t.drive.y = t.drive.gy = p.y; t.drive.speed = r.v; t.fwd.copy(r.fwd); t.g.rotation.set(0, y, 0, "YXZ"); return true; }
  /* ---- a load for you ---- */
  const JOB = { load: null, t: 0, done: false, last: null };
  const yardAt = p => YARDS.find(Y => { const dx = p.x - Y.x, dz = p.z - Y.z, a = Math.abs(dx * Y.fx + dz * Y.fz), l = Math.abs(dx * Y.fz - dz * Y.fx); return a < 52 && l > Y.lane + 1.2 && l < Y.bay + 5; });
  function update(dt) {
    if (rnd() < dt * 0.2) for (const Y of YARDS) Y.k = Y.k.map(k => Math.max(0.6, Math.min(1.4, k + (1 - k) * 0.01 + (rnd() - 0.5) * 0.02)));
    const v = P.active ? P.vehicle : null, Y = v && ["truck", "van", "pickup"].includes(v.kind) && Math.abs(v.drive.speed) < 0.4 ? yardAt(v.g.position) : null; if (!Y) { JOB.t = 0; if (!v || Math.abs(v.drive.speed) > 4) JOB.last = null; return; } if (JOB.last === Y) return; JOB.t += dt; if (JOB.t < 1.5) return; JOB.t = 0;
    if (JOB.load && JOB.load.v === v && JOB.load.to === Y) { const n = JOB.load.pay; JOB.load = null; JOB.last = Y; JOB.n = (JOB.n ?? 0) + 1; addCash(n, `delivery to ${Y.name}`); feed(`📦 Delivered to ${Y.name}: +$${n.toLocaleString()}. Drive off and stop here again for another load.`, "ok"); clunk(v.g.position, 1); return; }
    JOB.last = Y; if (JOB.load && JOB.load.v === v) { feed(`📦 This load is for ${JOB.load.to.name}. It's marked on your map.`); setWaypoint(JOB.load.to.x, JOB.load.to.z); return; }
    const o = YARDS.filter(q => q !== Y), to = o[Math.floor(Math.random() * o.length)], good = Math.floor(Math.random() * GOODS.length), k = v.rig && v.trailer?.hooked ? 2.2 : v.kind === "truck" && !v.rig ? 1.4 : 0.7, d = Math.hypot(to.x - Y.x, to.z - Y.z), n = Math.round((300 + d * 0.32) * k / 10) * 10; JOB.load = { v, to, good, pay: n }; setWaypoint(to.x, to.z); clunk(v.g.position, 1.2); feed(`📦 Loaded ${GOODS[good][0]} at ${Y.name} for ${to.name} (${(d / 1000).toFixed(1)} km): $${n.toLocaleString()} on delivery. Follow the map.`, "ok");
  }
  function reset() { JOB.load = null; JOB.last = null; }
  return { HAULS, FIRMS, YARDS, GOODS, ROUTES: ROUTES2, JOB, update, reset, trailers, farTrailer, nightNow, tour, path, nearest, paved, G };
})();
vehicles.push(...FREIGHT.HAULS);
/* ==== FREIGHT END ==== */
