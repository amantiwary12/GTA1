// every ship: board her from the quay, sail, come ashore; the port's ground; the ones under way keep clear of the land
export async function seaCheck(T, frame, ok) {
  const check = (name, good, info = "") => ok(!!good, `${name}${info ? ` (${info})` : ""}`);
  const { SHIPS, PORT, P, keys } = T, run = s => { for (let i = 0; i < s * 20; i++) frame(); }, F = SHIPS.fleet, moored = F.filter(b => !b.way), at = b => b.g.position;
  check("the port has five ships alongside", moored.length === 5, moored.map(b => b.name).join(", "));
  const low = moored.filter(b => { for (const t of [-0.45, 0, 0.45]) if (T.terrainHeight(at(b).x + Math.sin(b.yaw) * t * b.L, at(b).z + Math.cos(b.yaw) * t * b.L) > T.SEA.y - b.draft) return true; return false; });
  check("every one of them floats", !low.length, low.map(b => b.name).join(", "));
  let off = 0; for (let x = PORT.x0 + 10; x < PORT.q - 3; x += 9) for (let z = PORT.z0 + 5; z < PORT.pz1 - 5; z += 11) if (Math.abs(T.groundUnder(x, PORT.y + 1.2, z) - PORT.y) > 0.3) off++; check("the quay is level", off < 160, off + " spots with something on them or off the level");
  { const R = T.TROADS.find(r => r.name === "Port road"); let w = 0; for (const p of R.pts) w = Math.max(w, Math.abs(T.terrainHeight(p.x, p.z) - p.y)); check("the port road lies on the ground", w < 0.5, w.toFixed(2) + " m"); }
  for (const b of moored) {
    const s = SHIPS.ashore(b); if (!s) { check(`${b.name}: a place to board from`, false); continue; } T.placePlayer(s[0], s[2], 0); P.root.position.y = s[1]; run(0.3);
    const it = T.nearestInteraction(); check(`${b.name}: F offers the helm`, it?.boat === b, it?.label ?? `nothing; at ${P.root.position.toArray().map(v => v.toFixed(1))}, ship ${at(b).toArray().map(v => v.toFixed(1))} netBy ${b.netBy} active ${P.active}`); T.playAction(); run(0.5); if (P.boat !== b) { check(`${b.name}: at the helm`, false); continue; }
    const x0 = at(b).x, z0 = at(b).z; keys.add("a"); run(20); if (Math.hypot(at(b).x - x0, at(b).z - z0) < 5) { keys.clear(); keys.add("d"); run(20); } const side = Math.hypot(at(b).x - x0, at(b).z - z0); keys.clear(); check(`${b.name}: the thrusters push her off`, side > 5, side.toFixed(0) + " m"); keys.add("w"); run(36); const d = Math.hypot(at(b).x - x0, at(b).z - z0); keys.clear(); keys.add("s"); run(9); keys.clear(); run(0.2);
    check(`${b.name}: sails`, d > 12, d.toFixed(0) + " m from the berth"); b.speed = 0; T.exitBoat(); run(0.3); const y = P.root.position.y; check(`${b.name}: you step off`, !P.boat && (Math.hypot(P.root.position.x - at(b).x, P.root.position.z - at(b).z) < b.L * 0.6 || T.terrainHeight(P.root.position.x, P.root.position.z) > T.SEA.y) && y > T.SEA.y - 3, y.toFixed(1)); Object.assign(at(b), { x: b.home.x, z: b.home.z }); b.yaw = b.py = b.home.yaw; b.speed = b.yawRate = 0;
  }
  // into the quay: the hull must stop at the wall
  { const b = moored.find(q => q.kind === "tug"); P.boat = b; at(b).x = PORT.q + 60; at(b).z = PORT.z0 - 40; b.yaw = b.py = -2.3; b.speed = 9; keys.add("w"); run(14); keys.clear(); const x = at(b).x - Math.sin(b.yaw) * 0; check("a ship can't sail through the quay", !(x > PORT.x0 && x < PORT.q && at(b).z > PORT.z0), at(b).x.toFixed(0) + "/" + at(b).z.toFixed(0)); T.exitBoat(); run(0.2); }
  // the ones under way: two rounds of their course are clear of land
  for (const b of F.filter(q => q.way)) { const bad = b.way.filter((p, i) => { const q = b.way[(i + 1) % b.way.length]; for (let t = 0; t < 1; t += 0.1) if (!SHIPS.water(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, b)) return true; return false; }).length; check(`${b.name}: her course is clear`, !bad, bad + " legs"); }
  { const L = SHIPS.lake; T.placePlayer(-560 + 280, -1050, 0); const a = L.map(b => [at(b).x, at(b).z]); run(20); check("the lake's ships go round", L.length === 2 && L.every((b, i) => Math.hypot(at(b).x - a[i][0], at(b).z - a[i][1]) > 8), L.map((b, i) => Math.hypot(at(b).x - a[i][0], at(b).z - a[i][1]).toFixed(0)).join("/") + " m"); }
}
