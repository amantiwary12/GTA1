/* ==== CREW START ==== (made from tools/crew/crew.js by tools/crew/install.mjs: don't edit it here)
   Roof guns and shared seats. v.mg is a machine gun on a vehicle's roof (or in a pickup's bed): it takes two, the driver can't fire it.
   The gunner is P.ride with P.seat === CREW.GS, standing in the hatch. In helicopters, planes and army machines (P.ride = the machine,
   which isn't in drivables) one player flies and the others sit in its seats. Online: a driver's r is ["d", i, 1] with a roof gun, a gunner's
   ["p", i, 9] with the gun's aim as its quaternion, a passenger's ["h", 0, seat] or ["m", i, seat]. */
const CREW = (() => {
  const GS = 9, RATE = 0.085, armedV = new Set(), aimG = new THREE.Object3D(), dir = V(0, 0, 0), at = V(0, 0, 0), tmp = V(0, 0, 0), eul = new THREE.Euler(0, 0, 0, "YXZ"), quat = new THREE.Quaternion(), ray = new THREE.Raycaster();
  let cool = 0, heat = 0, hot = false, win = false, warned = 0, shown = "";
  const isCar = u => drivables.includes(u), on = () => !!P.ride && P.seat === GS, air = () => !!P.ride && !isCar(P.ride);
  const canFit = v => !!v && isCar(v) && !!v.eye && !v.isTrailer && !["forklift", "bike"].includes(v.kind);
  // ---- the mount ----
  function topAt(v, z) {                                            // the height of the vehicle's top over (0, z), in its own frame
    v.g.updateMatrixWorld(true); ray.set(v.g.localToWorld(V(0, 7, z)), V(0, -1, 0).transformDirection(v.g.matrixWorld)); ray.far = 8;
    let y = -1; for (const h of ray.intersectObject(v.g, true)) if (h.object.isMesh && !h.object.userData.crew) { y = Math.max(y, v.g.worldToLocal(h.point.clone()).y); } return y > 0.3 ? y : 1.5;
  }
  function fit(v, bought = false) {
    if (v.mg || !canFit(v)) return v.mg; const bed = v.kind === "pickup" && !v.police, z = bed ? -v.len * 0.27 : Math.min(0.1, v.eye.z - 0.35), top = topAt(v, z), feet = bed ? top : Math.max(0.3, top - 1.02), py = feet + 1.32;
    const g = new THREE.Group(), turn = new THREE.Group(), tilt = new THREE.Group(), gun = ARMS.make("hmg"), M = ARMS.X && MM; g.position.set(0, 0, z); v.g.add(g);
    if (bed) { cyl(g, 0.055, py - feet - 0.12, M.dgrey, 0, feet, 0, 12); cyl(g, 0.26, 0.04, M.dgrey, 0, feet, 0, 20); for (const a of [0, 2.1, 4.2]) strut(g, V(Math.sin(a) * 0.4, feet, Math.cos(a) * 0.4), V(0, feet + 0.6, 0), 0.025, M.dgrey); }
    else { const r = addMesh(g, new THREE.TorusGeometry(0.47, 0.045, 10, 36).rotateX(Math.PI / 2), M.dgrey, 0, top + 0.05, 0); r.castShadow = true; addMesh(g, new THREE.CircleGeometry(0.45, 28).rotateX(-Math.PI / 2), M.black, 0, top + 0.03, 0); cyl(turn, 0.04, py - top - 0.08, M.dgrey, 0, top - py + 0.05, 0.48, 10); }
    turn.position.y = py; g.add(turn); turn.add(tilt); tilt.position.set(0, 0, bed ? 0 : 0.48); gun.position.set(-0.09, 0.02, -0.34); tilt.add(gun);
    const plate = (w, h, x, ry) => { const m = box(tilt, w, h, 0.018, M.olive ?? M.dgrey, x, -0.2, 0.42 - Math.abs(ry) * 0.12); m.rotation.y = ry; }; plate(0.3, 0.5, -0.25, 0.35); plate(0.3, 0.5, 0.25, -0.35); box(tilt, 0.24, 0.12, 0.018, M.olive ?? M.dgrey, 0, -0.2, 0.46);
    g.traverse(o => { o.userData.crew = true; }); v.mg = { g, turn, tilt, gun, y: py, z, feet, bed, yaw: 0, pitch: 0, bought }; armedV.add(v); return v.mg;
  }
  function unfit(v) { if (!v.mg) return; if (P.ride === v && P.seat === GS) exitRide(); v.g.remove(v.mg.g); v.mg = null; armedV.delete(v); }
  // aim the gun of v along a world direction, and put who stands behind it (root, bones) at it
  function point(v, d) { const m = v.mg; v.g.updateWorldMatrix(true, false); v.g.getWorldQuaternion(quat); tmp.copy(d).applyQuaternion(quat.invert()); m.yaw = Math.atan2(tmp.x, tmp.z); m.pitch = Math.max(-0.45, Math.min(1.1, Math.asin(Math.max(-1, Math.min(1, tmp.y))))); m.turn.rotation.y = m.yaw; m.tilt.rotation.x = -m.pitch; m.g.updateWorldMatrix(true, true); }
  function stand(v, root, B) { const m = v.mg, back = m.bed ? 0.72 : 0.2; root.position.copy(v.g.localToWorld(tmp.set(-Math.sin(m.yaw) * back, m.feet, m.z - Math.cos(m.yaw) * back))); m.gun.getWorldDirection(dir); root.rotation.set(0, Math.atan2(dir.x, dir.z), 0); root.updateMatrixWorld(true); if (B) holdWith(B, m.gun, root.rotation.y); }
  const muzzle = m => m.gun.localToWorld(at.set(0.09, 0.02, 1.5)), look = () => eul.set(P.camPitch, P.camYaw + Math.PI, 0) && dir.set(0, 0, 1).applyEuler(eul);
  function man(v) {
    P.ride = v; P.seat = GS; P.root.visible = true; P.vel.set(0, 0, 0); P.camYaw = Math.atan2(v.fwd.x, v.fwd.z) + Math.PI; P.camPitch = 0.1; heat = 0; hot = false; WPN.trigger = false; keys.delete("x"); initAudio(); updatePlayTips();
    feed(`🔫 You're on the ${v.name}'s machine gun. ${v.ai || v.netBy != null ? "Shoot while they drive!" : "Somebody else has to drive: it takes two."} N changes seat, G gets you down.`);
  }
  function fire(v) {
    const m = v.mg, aim = crosshairPoint(900).clone(), from = muzzle(m).clone(), d = aim.sub(from).normalize(), sp = 0.007 + heat * 0.012; d.x += (Math.random() - 0.5) * sp * 2; d.y += (Math.random() - 0.5) * sp * 2; d.z += (Math.random() - 0.5) * sp * 2;
    fireShot(from, d, { speed: 460, boom: 0.55, life: 2, owner: PGUN, byPlayer: true, pow: 0.12, ride: v }); FX.muzzle(from, d, "mg"); FX.shot(from, "mg"); heat += 0.0115; if (heat >= 1) { hot = true; feed("🔥 The gun is too hot. Let it cool."); }
    m.kick = 0.05; P.camPitch -= 0.0012; const p = playerPos(); if (!WANT.level && (walkers.some(w => !w.down && w.g.position.distanceTo(p) < 60) || npcBodies().some(b => Math.hypot(b.x - p.x, b.z - p.z) < 50))) crime(1, "firing a machine gun in public");
  }
  // ---- seats in helicopters, planes and army machines ----
  const PLANES = { jumbo: 16, airliner: 16, regional: 16, turboprop: 16, airlift: 16, cargo: 4, bizjet: 8, light: 4, bomber: 4, strike: 2 };
  const seatsOf = u => u === heli ? 4 : u.seats ?? (u.type === "jet" ? PLANES[u.jet] ?? 1 : u.type === "heli" ? ((u.len ?? 10) > 15 ? 16 : (u.len ?? 10) > 11 ? 8 : 4) : /truck/i.test(u.name) ? 10 : /APC|carrier|IFV/i.test(u.name) ? 8 : /jeep|MRAP|patrol/i.test(u.name) ? 4 : 2);
  const freeSeat = u => { for (let i = 1, n = seatsOf(u); i < n; i++) if (!u.occ?.[i]) return i; return 0; }, title = u => u === heli ? "helicopter" : u.name, clear = u => u.g.position.y - heliFloor(u.g.position.x, u.g.position.y + 1, u.g.position.z) < 1.6;
  function candidate(p, best, bd) {
    for (const v of armedV) { if (v.towing || v.g.visible === false || (v.damage ?? 0) >= 0.9 || v.occ?.[GS]) continue; const d = Math.hypot(p.x - v.g.position.x, p.z - v.g.position.z) - v.len / 2; if (d < 1.6 && Math.abs(p.y - v.g.position.y) < 2.5) { rideSeat = GS; return v; } }
    if (best || !NET.on) return best; let b = null, m = 3;
    for (const u of [heli, ...warUnits()]) { if (u.downT > 0 || u.flight || !u.g.visible || u.ferry) continue; const q = u.g.position; if (Math.abs(p.y - q.y) > 5 || Math.hypot(p.x - q.x, p.z - q.z) > 45) continue; const y = u.g.rotation.y, fx = Math.sin(y), fz = Math.cos(y), dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(Math.max(0, Math.abs(dx * fx + dz * fz) - (u.len ?? 11) * 0.4), Math.max(0, Math.abs(dx * fz - dz * fx) - Math.min(u.wid ?? 3, 4) / 2)); if (d < m && freeSeat(u)) { m = d; b = u; rideSeat = freeSeat(u); } }
    return b;
  }
  function board(u, i) {
    u.name ??= title(u); u.fwd ??= V(0, 0, 1); u.len ??= 11; u.fwd.set(Math.sin(u.g.rotation.y), 0, Math.cos(u.g.rotation.y)); P.ride = u; P.seat = i; P.root.visible = false; P.vel.set(0, 0, 0); win = false; P.camYaw = Math.atan2(u.fwd.x, u.fwd.z) + Math.PI; P.camPitch = 0.22; P.carZoom = 1; initAudio(); setPlayLens(); updatePlayTips();
    if (!u.flight) feed(`💺 Seat ${i + 1} of ${seatsOf(u)} in the ${title(u)}. C looks out of the window, G gets out${u.type === "ground" ? "" : " (in the air: with a parachute)"}${u.netBy == null ? ", F takes the controls" : ""}.`);
  }
  function leave(force = false) {
    const u = P.ride; if (u.flight && !force) { if (!u.flight.canLeave()) { feed("🔔 Please stay in your seat until we're at the gate."); return false; } u.flight.letOut(); return true; }
    P.ride = null; P.seat = null; win = false; const p = u.g.position;
    if (u.type !== "ground" && !clear(u)) { P.mil = milChute; milChute.g.visible = true; milChute.g.position.copy(p).y -= 2; milChute.yaw = Math.atan2(u.fwd.x, u.fwd.z); P.root.visible = false; feed("🪂 You jump! Steer the parachute with W A S D.", "alert"); }
    else { const d = Math.min((u.wid ?? 3) / 2, 3.2) + 1.5, x = p.x + u.fwd.z * d, z = p.z - u.fwd.x * d; P.root.position.set(x, groundUnder(x, p.y + 2, z), z); P.root.visible = true; P.yaw = Math.atan2(u.fwd.z, -u.fwd.x); P.root.rotation.set(0, P.yaw, 0); P.vy = 0; P.grounded = true; P.vel.set(0, 0, 0); }
    setPlayLens(); updatePlayTips(); return true;
  }
  function takeOver() {                                            // F in a passenger seat: the controls, if nobody has them
    const u = P.ride; if (u.flight) { leave(); return; } if (u.netBy != null) { feed("👥 A teammate is flying. G gets you out."); return; }
    const y = u.g.position.y; if (!clear(u) && u.type !== "ground") { leave(); return; } P.ride = null; P.seat = null; win = false; if (u === heli) enterHeli(); else enterUnit(u);
  }
  function rideAir() {                                             // (every frame, in place of updateRide's own checks)
    const u = P.ride; u.fwd.set(0, 0, 1).applyQuaternion(u.g.quaternion).setY(0).normalize(); P.root.position.copy(u.g.position); P.root.position.y += 0.4;
    if (u.flight) return; if (u.downT > 0) { P.ride = null; P.seat = null; P.root.visible = true; hurtPlayer(120, "crash"); return; } if (u.netBy == null && u.type !== "ground" && !clear(u)) leave();
  }
  function camOn(dt) {                                              // behind the gun, or out of an aircraft's window; false: the usual chase camera
    if (on()) { const v = P.ride, m = v.mg; look(); v.g.updateWorldMatrix(true, false); v.g.localToWorld(at.set(0, m.y + 0.62, m.z)); camera.up.set(0, 1, 0); camera.position.copy(at).addScaledVector(dir, WPN.aim ? -1.15 : -2.3); camera.position.y = Math.max(camera.position.y + 0.12, terrainHeight(camera.position.x, camera.position.z) + 0.3); camera.lookAt(tmp.copy(camera.position).addScaledVector(dir, 50)); return true; }
    if (!air() || !win) return false; const u = P.ride, row = u === heli ? 0 : -0.05 * u.len * ((P.seat % 5) - 1), side = P.seat % 2 ? 1 : -1; u.g.updateWorldMatrix(true, false); look(); camera.up.set(0, 1, 0).transformDirection(u.g.matrixWorld);
    camera.position.copy(u.g.localToWorld(at.set(side * ((u.fuseR ?? 1.25) + 0.3), (u.eye?.y ?? 2.2) + 0.1, (u.eye?.z ?? 1) * 0.3 + row))); camera.lookAt(tmp.copy(camera.position).addScaledVector(dir, 50)); return true;
  }
  const bones = new WeakMap(), bar = mkEl("div", "", view, "gunHeat"), fill = mkEl("i", "", bar); bar.style.cssText = "position:absolute;left:50%;bottom:21%;transform:translateX(-50%);width:170px;height:9px;border-radius:5px;background:rgba(0,0,0,.55);overflow:hidden;display:none"; fill.style.cssText = "display:block;height:100%;width:0";
  function update(dt) {
    cool -= dt; heat = Math.max(0, heat - dt * (hot ? 0.34 : cool > -0.15 ? 0.02 : 0.22)); if (hot && heat < 0.25) hot = false;
    for (const v of armedV) if (v.mg.kick > 0) { v.mg.kick = Math.max(0, v.mg.kick - dt * 0.6); v.mg.gun.position.z = -0.34 - v.mg.kick; }
    if (on() && P.active) {
      const v = P.ride; v.g.updateWorldMatrix(true, false); const tgt = crosshairPoint(900); v.g.localToWorld(at.set(0, v.mg.y, v.mg.z)); point(v, tmp.subVectors(tgt, at).normalize()); P.root.visible = true; const A = P.actions; if (A) { A.Idle?.setEffectiveWeight(1); A.Walk?.setEffectiveWeight(0); A.Run?.setEffectiveWeight(0); P.mixer.update(dt); } stand(v, P.root, P.bones);
      aimG.position.copy(v.g.position); v.mg.gun.getWorldQuaternion(aimG.quaternion); const pull = WPN.trigger || keys.has("x") || keys.has("pad-fire"); if (pull && !hot && cool <= 0 && !PL.dead && !MAPX.big && GAME.state === "play") { cool = RATE; fire(v); }
      xhair.style.display = "block"; xhair.className = ""; xhair.innerHTML = document.pointerLockElement || TOUCH.on ? "" : "<span>click to aim with the mouse</span>";
    }
    const s = on() ? Math.round(heat * 50) + (hot ? "h" : "") : ""; if (s !== shown) { shown = s; bar.style.display = s ? "block" : "none"; fill.style.width = heat * 100 + "%"; fill.style.background = hot ? "#ff3b30" : heat > 0.6 ? "#ff9f1a" : "#ffe08a"; }
    if (NET.on) for (const m of NET.members.values()) { const c = m.cur, r = c?.r; if (!r || r[0] !== "p" || r[2] !== GS) continue; const v = drivables[r[1]]; if (!canFit(v)) continue; fit(v); if (!m.av) continue; point(v, tmp.set(0, 0, 1).applyQuaternion(c.q ?? quat.identity())); m.av.root.visible = true; m.av.act.Idle?.setEffectiveWeight(1); m.av.act.Walk?.setEffectiveWeight(0); m.av.act.Run?.setEffectiveWeight(0); m.av.mixer.update(dt); if (!bones.has(m.av.root)) bones.set(m.av.root, findBones(m.av.root)); stand(v, m.av.root, bones.get(m.av.root)); }
  }
  // what a teammate's state says about seats: true if they are only a passenger
  function sync(m, c, o) { if (c.r[0] === "d") { if (c.r[2] === 1) fit(o); return false; } if ((c.r[0] === "h" || c.r[0] === "m") && c.r[2] > 0) { (o.occ ??= [])[Math.min(15, c.r[2])] = m.id; NET.occV.add(o); return true; } return false; }
  const state = () => { const u = P.ride; if (on()) return { r: ["p", drivables.indexOf(u), GS], g: aimG, o: u }; const i = u === heli ? 0 : warUnits().indexOf(u); return i < 0 ? null : { r: [u === heli ? "h" : "m", i, P.seat], g: u.g, o: u }; };
  // N: the next free seat, the gun among them
  function nextSeat() { const v = P.ride, car = isCar(v), L = car ? [...Array(seatCount(v)).keys()].slice(1).concat(v.mg ? [GS] : []) : [...Array(seatsOf(v)).keys()].slice(1), k = L.indexOf(P.seat); for (let j = 1; j < L.length; j++) { const i = L[(k + j) % L.length]; if (car ? seatTaken(v, i) : v.occ?.[i]) continue; if (!car) { P.seat = i; feed(`💺 Seat ${i + 1}.`); return; } if (on()) { openHands(P.bones); P.root.visible = false; } else unseatDriver(); enterRide(v, i); return; } feed("💺 There's no other free seat."); }
  // ---- the gun shops fit one on the vehicle you came in ----
  const shopCar = () => { const p = P.root.position; let b = null, d = 40; for (const v of drivables) { if (!canFit(v) || v.mg || v.ai || v.away || v.policeDriving || v.netBy != null || v.g.visible === false) continue; const q = v.g.position.distanceTo(p); if (q < d) { d = q; b = v; } } return b; }, PRICE = 7500;
  const shopRow = () => { const v = shopCar(); return `<div class="row"><img src="${GUN_PICS.hmg0 ?? ""}" alt="" style="width:92px;height:40px;object-fit:contain;background:rgba(255,255,255,.14);border-radius:6px"><span><b>Roof machine gun</b> · ${v ? "fitted on your " + v.name : "park a car, pickup or truck outside"}<br><small>One drives, a teammate shoots</small></span><button data-buy="roof:1" ${v && PL.cash >= PRICE ? "" : "disabled"}>Fit · ${money(PRICE)}</button></div>`; };
  const buy = () => { const v = shopCar(); if (!v || PL.cash < PRICE) return; addCash(-PRICE, `for a machine gun on the ${v.name}'s roof`); fit(v, true); };
  function reset() { if (P.ride && !isCar(P.ride)) { P.ride = null; P.seat = null; P.root.visible = true; } for (const v of [...armedV]) if (v.mg.bought) unfit(v); heat = 0; hot = false; win = false; }
  for (const v of parked) if (v.roofGun) fit(v);
  return { GS, on, air, fit, unfit, man, board, leave, takeOver, rideAir, camOn, update, sync, state, nextSeat, candidate, seatsOf, shopRow, buy, reset, isCar, armed: armedV, view() { win = !win; P.camYaw = Math.atan2(P.ride.fwd.x, P.ride.fwd.z) + Math.PI - (P.seat % 2 ? -1 : 1) * 1.4; P.camPitch = 0.08; }, get win() { return win; }, shoot: () => !P.ride || (isCar(P.ride) && P.seat !== GS), get heat() { return heat; } };
})();
/* ==== CREW END ==== */
