/* ==== TRAFFIC START ==== (made from tools/life/traffic.js by tools/life/install.mjs: don't edit it here)
   People driving round the cities: ordinary cars with a driver, on closed loops in the right-hand lane (round the blocks they only ever
   turn right, so they never cross each other). They use the same brain as every AI vehicle (Vehicle.update: queue, brake for people, get
   stolen with the driver thrown out). Far from you they don't exist: they wait outside the map and come back onto their loop out of sight. */
const TRAFFIC = (() => {
  const cars = [], routes = [], FAR = 340, OFF = 2.3;
  // a lane along straight streets: points [x, z, height above y] of the street's middle, moved to the right-hand lane, the corners rounded
  function lane(name, y, P) {
    const n = P.length, dir = P.map((p, i) => { const q = P[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; });
    const C = P.map((p, i) => { const a = dir[(i + n - 1) % n], b = dir[i], k = OFF / (1 + a[0] * b[0] + a[1] * b[1]); return [p[0] - (a[1] + b[1]) * k, p[1] + (a[0] + b[0]) * k, p[2] ?? 0.05]; }), pts = [];
    C.forEach((c, i) => { const a = dir[(i + n - 1) % n], b = dir[i], turn = a[1] * b[0] - a[0] * b[1], bend = Math.abs(turn) > 0.2, R = bend ? (turn > 0 ? 9 : 5.5) : 2, d = C[(i + 1) % n];
      if (bend) for (const t of [0, 0.25, 0.5, 0.75, 1]) { const u = (1 - t) * (1 - t) * R, w = t * t * R; pts.push(V(c[0] - a[0] * u + b[0] * w, y + c[2], c[1] - a[1] * u + b[1] * w)); } else pts.push(V(c[0], y + c[2], c[1]));
      const l = Math.hypot(d[0] - c[0], d[1] - c[1]), m = Math.floor(l / 14); for (let k = 1; k < m; k++) { const t = k / m; if (l * t < R + 5 || l * (1 - t) < 14) continue; pts.push(V(c[0] + (d[0] - c[0]) * t, y + c[2] + (d[2] - c[2]) * t, c[1] + (d[1] - c[1]) * t)); } });
    const curve = new THREE.CatmullRomCurve3(pts, true, "centripetal"); curve.arcLengthDivisions = Math.round(pts.length * 12); const R = { name, curve, length: curve.getLength(), stops: [], onStop() {}, y }; routes.push(R); return R;
  }
  // where a route meets the traffic lights: how far along the stop line is, and the phase of the light you see there
  function holdsOf(R) {
    if (R.holds) return R.holds; R.holds = []; const n = Math.ceil(R.length / 2), P = R.curve.getSpacedPoints(n), k = R.length / n;
    for (const S of CITIES.signals ?? []) { const D = P.map(p => Math.hypot(p.x - S.x, p.z - S.z)); for (let i = 0; i < n; i++) { if (D[i] > 5.5 || D[i] > D[(i + n - 1) % n] || D[i] >= D[(i + 1) % n]) continue; const j = Math.round(i - S.e / k + n) % n, a = P[j], b = P[(j + 1) % n], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l; if ((S.x - a.x) * dx + (S.z - a.z) * dz < S.e * 0.6) continue; R.holds.push({ at: j * k, ph: Math.abs(dx * S.ax + dz * S.az) > 0.7 ? S.ph : S.ph + 0.5, S }); } }
    return R.holds;
  }
  class CityCar extends Vehicle {
    constructor(model, route, u) { super(model, route, u, 8.5 + (cars.length * 7 % 5) * 0.5); this.drive ??= { yaw: 0, y: 0, pitch: 0, roll: 0, speed: 0 }; this.city = true; this.built = true; this.id = cars.length; this.accel = 2.4; this.top = this.maxSpeed; this.lim = 99; }
    place() {
      if (!this.built) return super.place(); const q = this.poseAt(0), y = this.route.curve.getPointAt(this.u).y, D = this.drive, g = this.g; D.yaw = Math.atan2(q.fx, q.fz); D.speed = this.v ?? 0; this.fwd.set(q.fx, 0, q.fz);
      const k = groundPose({ spec: this.spec ?? SPECS[this.kind] ?? SPECS.car, drive: { y: y + 0.3 } }, q.x, q.z, D.yaw); D.y = D.gy = k.y; D.pitch = k.pitch; D.roll = k.roll; g.position.set(q.x, k.y, q.z); g.rotation.set(-D.pitch, D.yaw, D.roll, "YXZ");
    }
    hide() { this.away = true; this.v = 0; this.stillT = 0; this.g.visible = false; this.g.position.set(MAP_HALF + 900 + this.id * 14, -300, MAP_HALF + 900); }
    update(dt, all) {
      const c = camera.position, p = playerPos(), late = dayHour < 6 || dayHour >= 22.5;
      if (this.away) { if ((this.tryT = (this.tryT ?? this.id * 0.13) - dt) > 0) return; this.tryT = 1.1; if (late && this.id % 4) return; const L = this.route.length, u = (this.u + 37 / L) % 1, q = this.route.curve.getPointAt(u), d = Math.min(Math.hypot(q.x - c.x, q.z - c.z), Math.hypot(q.x - p.x, q.z - p.z)); this.u = u;
        if (d > FAR - 40 || !this.bus && cars.reduce((n, o) => n + !o.away, 0) >= (HANDHELD ? 8 : [6, 10, 14, 18, 22][GFX.ORDER.indexOf(GFX.key)] ?? 18) || d < (this.seen ? 130 : 45)) return; for (const o of all) if (o !== this && Math.abs(o.g.position.x - q.x) + Math.abs(o.g.position.z - q.z) < 17) return; this.away = false; this.seen = true; this.g.visible = true; this.laneOff = this.laneTarget = 0; this.place(); if (!all.includes(this)) all.push(this); return; }
      const g = this.g.position, d = Math.min(Math.hypot(g.x - c.x, g.z - c.z), Math.hypot(g.x - p.x, g.z - p.z));
      if (d > FAR || (late && this.id % 4 && d > 120) || ((this.stillT ?? 0) > 30 && d > 90 && !this.broken && (this.damage ?? 0) < 0.9)) return this.hide();
      // red lights: stop at the line (amber too, unless it's too late to)
      const R = this.route, front = this.u * R.length + this.len / 2; let lim = this.bus ? this.lim : 99; for (const h of holdsOf(R)) { const gap = ((h.at - front) % R.length + R.length) % R.length; if (gap > 34) continue; const q = ((CITIES.sig?.value ?? 0) / 26 + h.ph) % 1; if (q >= 0.5 || (q >= 0.44 && gap > 5)) { lim = Math.min(lim, gap < 0.8 ? 0 : 0.4 + gap * 0.5); if (gap < 2) this.stillT = 0; } } this.maxSpeed = Math.min(this.top, lim); this.red = lim < 1;
      super.update(dt, all); if (this.steer) { const a = this.route.curve.getTangentAt((this.u + 5 / this.route.length) % 1), k = Math.atan2(Math.sin(Math.atan2(a.x, a.z) - this.drive.yaw), Math.cos(Math.atan2(a.x, a.z) - this.drive.yaw)); for (const s of this.steer) s.rotation.y += (Math.max(-0.5, Math.min(0.5, k * 1.5)) - s.rotation.y) * Math.min(1, dt * 4); }
    }
  }
  const KINDS = ["city", "saloon", "minivan", "lux", "gt", "classic", "muscle", "city", "saloon", "offroad"], COLS = [0x9a9da1, 0x1f4e8c, 0xe8e8e4, 0x2b2e33, 0xb3202a, 0x2f6b4a, 0xc9b28a, 0x5a6b7a];
  const put = (R, n) => { n = HANDHELD ? Math.ceil(n / 2.5) : Math.ceil(n * (/rosehill|downtown|Maplewood/.test(R.name) ? 1.6 : 0.7)); for (let i = 0; i < n; i++) { const k = cars.length, v = new CityCar(makeTownCar(KINDS[k % KINDS.length], COLS[(k * 3) % COLS.length]), R, (i + 0.35) / n); v.u0 = v.u; v.hide(); cars.push(v); } };
  for (const G of CITIES.grids ?? []) { const { us, vs, y, key } = G, n = us.length - 1, m = vs.length - 1, rect = (a, b, c, d) => [[us[a], vs[c]], [us[b], vs[c]], [us[b], vs[d]], [us[a], vs[d]]], big = (us[n] - us[0]) * (vs[m] - vs[0]) > 150000;
    put(lane(key + " outer", y, rect(0, n, 0, m)), big ? 6 : 3); if (n > 2) { put(lane(key + " west", y, rect(0, Math.floor(n / 2) - (big ? 1 : 0), 0, m)), big ? 3 : 2); if (big) put(lane(key + " east", y, rect(Math.ceil(n / 2) + 1, n, 0, m)), 3); } }
  { const M = OUTER.find(o => o.key === "meridian"), ring = (r, back) => { const P = []; for (let i = 0; i < 48; i++) { const a = (back ? -i : i) / 48 * Math.PI * 2; P.push([M.x + Math.cos(a) * r, M.z + Math.sin(a) * r]); } return P; }; if (M) { put(lane("meridian inner", M.y, ring(150)), 3); put(lane("meridian inner back", M.y, ring(150, true)), 3); put(lane("meridian outer", M.y, ring(300)), 4); put(lane("meridian outer back", M.y, ring(300, true)), 4); } }
  // the grand tour of Maplewood: up the Downtown Flyover, Rosehill's streets, back past the East Avenue, South Avenue, Downtown and Mapleside
  { const D = OUTER.find(o => o.key === "downtown"); if (D) put(lane("Maplewood tour", D.y, [[-348, 1070], [-330, 1070], [-248, 1070, 6.65], [10, 1070, 6.65], [48, 1078, 6.65], [127, 1090], [222, 1090], [222, 895], [127, 895], [32, 933], [-62, 933], [-62, 998], [-348, 998]]), 5); }
  return { cars, routes, lane, CityCar, holdsOf };
})();
vehicles.push(...TRAFFIC.cars);
/* ==== TRAFFIC END ==== */
