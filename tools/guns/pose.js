function poseGun(dt) {
  const g = GUNS[WPN.cur], v = canDriveBy() ? (P.vehicle || P.ride) : null, id = g.key + lookOf(g.key);
  const foot = armedView() && P.root.visible && !(g.scope && WPN.aimK > 0.6);
  const car = !!v && armed() && !inCockpit() && (WPN.poseT > 0 || WPN.aimK > 0.25);
  for (const [k, m] of Object.entries(WPN.meshes)) m.visible = (foot || car) && k === id;
  WPN.muzzle = null; WPN.kv *= Math.exp(-dt * 9);
  if (!foot && WPN.held) { WPN.held = false; if (P.bones) openHands(P.bones); }
  if (!foot && !car) { WPN.shotT += dt; return; }
  const m = WPN.meshes[id] ??= gunModel(g);
  m.visible = true; animGun(m, dt); const rl = !!RL.key && !car;
  let d, two = true;
  if (car) {                                                          // held out of the window toward the crosshair
    const tgt = crosshairPoint(300), from = gunPort(v, tgt);
    d = _gd.subVectors(tgt, from).normalize();
    m.position.copy(from).addScaledVector(d, -0.5);
  } else {
    const B = P.bones, aiming = !rl && (WPN.aimK > 0.25 || WPN.poseT > 0);
    let tgt = null;
    if (aiming) { camera.getWorldDirection(_gd); const yaw = Math.atan2(_gd.x, _gd.z); P.yaw = yaw; P.root.rotation.y = yaw; tgt = crosshairPoint(300); }
    P.root.updateMatrixWorld(true);
    const yaw = P.root.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx;
    const hold = g.key === "rpg" ? "shoulder" : g.len > 0.4 ? "two" : "one";
    const S = B ? B.RightArm.getWorldPosition(_hp) : _hp.set(P.root.position.x + rx * 0.2, P.root.position.y + 1.42, P.root.position.z + rz * 0.2);
    const reach = B ? S.distanceTo(B.RightForeArm.getWorldPosition(_gt)) + _gt.distanceTo(B.RightHand.getWorldPosition(_gp)) : 0.55;
    if (aiming) d = _gd.subVectors(tgt, S).normalize();
    else { const dn = hold === "one" ? 0.75 : hold === "two" ? 0.5 : 0.1; d = _gd.set(fx * Math.cos(dn), -Math.sin(dn), fz * Math.cos(dn)); }
    const T = _gp;                                                    // the top of the grip
    if (hold === "one") { if (aiming) T.copy(S).addScaledVector(d, reach * 0.8 + 0.08).add(_gt.set(-rx * 0.13, 0.02, -rz * 0.13)); else { T.copy(S).add(_gt.set(fx * 0.3 + rx * 0.02, -0.4, fz * 0.3 + rz * 0.02)); two = false; } }
    else if (hold === "two") T.copy(S).addScaledVector(d, aiming ? 0.34 : 0.32).add(_gt.set(-rx * 0.08, aiming ? -0.045 : -0.1, -rz * 0.08));
    else T.copy(S).addScaledVector(d, 0.25).add(_gt.set(rx * 0.035, -0.015, rz * 0.035));
    if (globalThis.__fpv?.was) T.addScaledVector(d, hold === "one" ? -0.02 : 0.07).add(_gt.set(-rx * 0.03, hold === "one" ? 0.09 : 0.08, -rz * 0.03));      // (the body camera: up in the picture, close in)
    if (RL.k > 0.01) {                                                // tipped up and in close, to get at the magazine
      d.lerp(_gt.set(fx * 0.93 - rx * 0.1, hold === "shoulder" ? 0.05 : 0.36, fz * 0.93 - rz * 0.1), RL.k).normalize();
      if (hold !== "shoulder") T.lerp(_gt.copy(S).add(V(fx * 0.31 - rx * 0.13, -0.2, fz * 0.31 - rz * 0.13)), RL.k);
      else T.addScaledVector(d, -0.26 * RL.k);
    }
    m.position.copy(T);
  }
  m.position.addScaledVector(d, -WPN.kz);
  m.lookAt(_gt.copy(m.position).add(d)); m.rotateX(-WPN.kr); m.rotateZ(WPN.tw + (car || g.missile ? 0 : RL.k * 0.35));
  if (foot) sightUp(m, g);
  m.updateMatrixWorld();
  if (foot && P.bones) { holdWith(P.bones, m, P.root.rotation.y, two && !rl); WPN.held = true; }
  if (foot && rl) reloadPose(m, P.bones, P.root.rotation.y); else reloadRest(m);
  WPN.muzzle = m.localToWorld(m.userData.muz.clone());
}
// aiming in the body camera: the gun comes up in the middle, its sights just under the spot you look at, held out in both hands
const _adsS = new THREE.Vector3();
const _adsQ = new THREE.Quaternion(), _adsR = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), _adsU = new THREE.Vector3(), _adsF = new THREE.Vector3(), _adsP = new THREE.Vector3();
function sightTop(m) {                                                    // how high its sights stand over the grip (once per model)
  if (m.userData.sightY == null) { let y = 0.05; m.traverse(o => { const p = o.isMesh && o.name !== "mag" && o.geometry?.attributes.position; if (p) for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 0.02) y = Math.max(y, p.getY(i)); }); m.userData.sightY = y; }
  return m.userData.sightY;
}
function sightUp(m, g) {
  // (steep: looking far up or down, the resting gun is placed by the view as well, low on the right; by the body it would stand in your face)
  const steep = Math.max(0, Math.min(1, (Math.abs(P.camPitch) - 0.35) / 0.3)); let k = g.missile || g.scope ? 0 : WPN.aimK; if (m.userData.dot) m.userData.dot.visible = !!globalThis.__fpv?.was && k > 0.4; if (!globalThis.__fpv?.was || Math.max(k, steep) < 0.01 || g.thrown) return;
  k = k * k * (3 - 2 * k) * (1 - Math.min(1, RL.k)); const w = Math.max(k, steep), rest = 1 - k; camera.updateMatrixWorld(); _adsQ.copy(camera.quaternion).multiply(_adsR); camera.getWorldDirection(_adsF); _adsU.set(0, 1, 0).applyQuaternion(camera.quaternion);
  const near = g.key === "pistol" ? 0.45 : g.key === "smg" ? 0.33 : g.key === "mg" ? 0.3 : 0.25, t = clock.elapsedTime, sc = m.scale.x, A = m.userData.aim, up = A ? A[0] * sc : sightTop(m) * sc + 0.009, mv = Math.min(1, Math.hypot(P.vel.x, P.vel.z) / 3);
  _adsP.copy(camera.position).addScaledVector(_adsF, near - WPN.kz * 0.7).addScaledVector(_adsU, -up + Math.sin(t * 1.5) * 0.0005 + Math.sin(t * 13) * 0.0016 * mv); _adsP.x += Math.sin(t * 0.9) * 0.0005 + Math.sin(t * 6.5) * 0.0016 * mv;      // (breathing, steps)
  if (rest > 0) _adsP.addScaledVector(_adsF, rest * (g.missile ? 0.3 : 0.17)).addScaledVector(_adsU, -0.09 * rest).addScaledVector(_adsS.set(1, 0, 0).applyQuaternion(camera.quaternion), 0.1 * rest);
  m.position.lerp(_adsP, w); m.quaternion.slerp(_adsQ, w); m.rotateX(-WPN.kr * 0.35 * k);
}
