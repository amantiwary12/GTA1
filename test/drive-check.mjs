// drives a car from hundreds of places all over the map and says what stopped it dead
export function driveCheck(T, frame, check) {
  const { P, keys, drivables, vehicleBlocked, bodyPen, deepWaterAt, terrainHeight: H, townRoadD, townEdge, TOWNS, rayHit, shellsNear } = T;
  const v = drivables.find(o => o.kind === (process.env.KIND ?? "sports") && !o.ai && !o.trailer) ?? drivables.find(o => o.kind === "car" && !o.ai); T.WANT.peace = true;
  T.placePlayer(v.g.position.x + 3, v.g.position.z, 0); T.enterVehicle(v); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const hits = [], stops = {}, stall = []; let n = 0, metres = 0; keys.add("w"); const t0 = Date.now();
  while (n < 2500 && Date.now() - t0 < 25000) {
    const near = n % 3 === 0, x = (rnd() - 0.5) * (near ? 2600 : 6500), z = (rnd() - 0.5) * (near ? 2600 : 6500), yaw = rnd() * 6.283, y = H(x, z);
    if (deepWaterAt(x, z, y) || y < -40 || TOWNS.some(t => townEdge(t, x, z) < 40) || Math.hypot(x, z) < 90) continue;
    const d = v.drive, p = v.g.position; n++; p.set(x, y, z); Object.assign(d, { yaw, speed: 9, lat: 0, yawRate: 0, vy: 0, air: false, y: undefined, sy: 0, syV: 0 }); v.damage = 0; T.fitToGround(v); d.y = d.gy = p.y;
    for (let i = 0; i < 180; i++) {
      const b = [p.x, p.y, p.z, d.speed, d.pitch, d.yaw]; T.PL.health = 250; T.updateDriving(1 / 60); metres += Math.hypot(p.x - b[0], p.z - b[2]);
      if (b[3] > 2 && Math.abs(d.speed) < 0.1) {
        const fx = Math.sin(b[5]), fz = Math.cos(b[5]), nx = b[0] + fx * 0.3, nz = b[2] + fz * 0.3; let why = "other", mesh = null;
        const m = shellsNear(nx - 5, nz - 5, nx + 5, nz + 5, []);
        for (const h of [0.6, 1.25]) for (const q of [-0.8, 0, 0.8]) { const r = m.length && rayHit(nx + fx * (v.len / 2 - 1) + fz * q, b[1] + h, nz + fz * (v.len / 2 - 1) - fx * q, fx, 0, fz, 3, m); if (r) { mesh = r; why = r.point.y < H(r.point.x, r.point.z) - 0.1 && ![0, 1.2, -1.2].some(w => rayHit(r.point.x - fx * 1.5 + fz * w, H(r.point.x, r.point.z) + 0.6, r.point.z - fz * 1.5 - fx * w, fx, 0, fz, 4, m)) ? "BURIED shell" : r.object.userData.collider ? "collider" : "wall"; } }
        if (!mesh) { const c = [nx + fx * 1.4, nz + fz * 1.4]; const q = T.postsNear(c[0], c[1], []).find(o => Math.hypot(o.x - c[0], o.z - c[1]) < o.r + 1.7); why = q ? (q.ug ? "CAVE post" : "post") : deepWaterAt(c[0], c[1], b[1]) ? "water" : why; }
        if (why === "other") { const a = [nx, nz, b[5]], pen = T.bodyPen(v, ...a), c = T.vehicleCircles(v, nx, nz, fx, fz), po = c.flatMap(k => T.postsNear(k.x, k.z, []).filter(o => Math.hypot(k.x - o.x, k.z - o.z) < k.r + o.r)), o = drivables.find(o => o !== v && Math.hypot(o.g.position.x - nx, o.g.position.z - nz) < 14); why = po.length ? "post" : o ? "vehicle" : c.some(k => deepWaterAt(k.x, k.z, b[1])) ? "water" : pen > 0 ? "other" : "landing"; if (why === "landing") console.log("   ?", b.map(q => q.toFixed(1)).join(" "), "after", p.y.toFixed(1), d.pitch.toFixed(2), d.air); }
        if (mesh && why !== "BURIED shell") hits.push([mesh.point.clone(), fx, fz, why]);
        (stops[why] ??= []).push([Math.round(b[0]), Math.round(b[2])].join(",")); break;
      }
      if (i > 60 && Math.abs(d.speed) < 0.4) { stall.push([(b[4] * 57.3).toFixed(0) + "°", Math.round(b[0]) + "," + Math.round(b[2])].join("@")); break; }
    }
  }
  keys.delete("w"); T.exitVehicle?.();
  console.log(`  ${n} drives, ${(metres / 1000).toFixed(1)} km; stopped dead: ` + Object.entries(stops).map(([k, l]) => `${k} x${l.length} (${l.slice(0, 7).join(" ")})`).join("; "));
  console.log(`  ran out of pull uphill ${stall.length}x at ${stall.slice(0, 20).join(" ")} degrees`);
  // is there something to see where a wall stopped it? (every visible mesh, a little fan of rays)
  const vis = [], box = new T.THREE.Box3(), rc = new T.THREE.Raycaster(), un = []; T.scene.updateMatrixWorld(true); T.scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.userData.collider && o.material?.visible !== false) { if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); } else { o.geometry.boundingBox ?? o.geometry.computeBoundingBox(); } vis.push(o); } });
  const near0 = p => vis.filter(o => o.isInstancedMesh || box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).expandByScalar(1).containsPoint(p));
  const look = (p, fx, fz) => { const near = near0(p); for (const y of [0, 0.5, -0.4, 1.2, 0.2]) for (const q of [0, 0.35, -0.35, 0.12]) { rc.set(new T.THREE.Vector3(p.x - fx * 1.2 + fz * q, p.y + y, p.z - fz * 1.2 - fx * q), new T.THREE.Vector3(fx, 0, fz)); rc.far = 2.6; for (const o of near) { const l = []; o.raycast(rc, l); if (l.length) return true; } } return false; };
  for (const [p, fx, fz, why] of hits.slice(0, 80)) if (!look(p, fx, fz)) un.push(`${why} at ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`);
  // ... and walls all over the world: from outside a random solid thing, straight at it
  const t1 = Date.now(), S = T.villageShells; let seen = 0; while (Date.now() - t1 < 26000 && seen < 900) { const b = S[Math.floor(rnd() * S.length)].bbox, cx = b.min.x + (b.max.x - b.min.x) * rnd(), cz = b.min.z + (b.max.z - b.min.z) * rnd(), a = rnd() * 6.283, fx = Math.sin(a), fz = Math.cos(a), R = Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2 + 3; if (R > 120) continue;
    const x = cx - fx * R, z = cz - fz * R, y = H(x, z) + 0.9, m = shellsNear(cx - R, cz - R, cx + R, cz + R, []), r = rayHit(x, y, z, fx, 0, fz, R * 1.5, m); if (!r || r.point.y < H(r.point.x, r.point.z) + 0.2) continue; seen++; if (!look(r.point, fx, fz)) un.push(`shell at ${r.point.x.toFixed(1)},${r.point.y.toFixed(1)},${r.point.z.toFixed(1)} up ${(r.point.y - H(r.point.x, r.point.z)).toFixed(1)}`); }
  console.log(`  ${hits.length} walls hit and ${seen} walls round the world looked at; nothing to see at ${un.length}: ${un.slice(0, 24).join("; ")}`);
  check(!stops["BURIED shell"] && !stops["CAVE post"] && !stops.other, "nothing invisible stops a car anywhere on the map");
}
