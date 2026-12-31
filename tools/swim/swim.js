/* ==== SWIM START ==== (made from tools/swim/swim.js by tools/swim/install.mjs: don't edit it here)
   How you swim: a front crawl (long reach, pull under the body, the elbow high on the way back, the body rolling with it, a six-beat kick,
   a breath to the side every other stroke) and treading water when you stop. Works on the bones after the clips have played. */
const SWIM = (() => {
  const U = V(), F = V(), R = V(), d = V(), e = V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), S = { t: 0, k: 0, side: 0 }, mix = (a, b, k) => a + (b - a) * k, sm = v => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
  const dir = (o, u, f, r) => o.set(0, 0, 0).addScaledVector(U, u).addScaledVector(F, f).addScaledVector(R, r).normalize();
  // turn a bone (and all below it) about a world axis
  const turn = (b, axis, a) => { if (!b) return; q.setFromAxisAngle(axis, a); b.getWorldQuaternion(q2).premultiply(q); b.parent.getWorldQuaternion(q).invert(); b.quaternion.copy(q.multiply(q2)); b.updateMatrixWorld(true); };
  const bone = n => { const m = P.model; if (S.model !== m) { S.model = m; S.b = {}; m?.traverse(o => { if (o.isBone) S.b[o.name.replace(/^mixamorig:?/, "")] ??= o; }); } return S.b[n]; };
  function pose(dt, speed) {
    if (!P.swim || !P.model || !bone("LeftArm")) { S.k = 0; return; }
    const k = sm(P.swimT ?? 0), fast = sm((speed - 1.6) / 1.4); S.k = k; S.t += dt * mix(0.62, mix(0.62, 0.95, fast), k); P.root.updateMatrixWorld(true);
    const yaw = P.yaw, tilt = P.root.rotation.x, fx = Math.sin(yaw), fz = Math.cos(yaw), c = Math.cos(tilt), s = Math.sin(tilt); U.set(fx * s, c, fz * s); F.set(fx * c, -s, fz * c); R.crossVectors(F, U).normalize();      // (up the body, out of the chest, to the body's right)
    const ph = S.t * Math.PI * 2, roll = Math.sin(ph) * 0.42 * k; turn(bone("Hips"), U, roll * 0.55); turn(bone("Spine1") ?? bone("Spine"), U, roll * 0.6);
    for (const [n, sg, o] of [["Right", 1, 0], ["Left", -1, Math.PI]]) {
      const a = (((ph + o) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), up = bone(n + "Arm"), lo = bone(n + "ForeArm"), ha = bone(n + "Hand"), back = a > Math.PI, w = back ? Math.sin(a - Math.PI) : 0, pull = back ? 0 : Math.sin(a), sc = Math.sin(ph * 1.6 + (sg > 0 ? 0 : 0.5));
      // the crawl: 0 reaching ahead, a half turn down through the water to the hip, then over the water with a bent elbow
      const cu = [Math.cos(a), back ? -0.62 * w : pull * 0.9, sg * (0.16 + w * 0.75 + pull * 0.18)], cl = back ? [mix(Math.cos(a), 0.55, w), w * 0.75, sg * (0.12 + w * 0.25)] : [Math.cos(a) - pull * 0.25, pull * 1.25, sg * (0.1 - pull * 0.45)];
      // treading water: the arms out in front, the hands sweeping from side to side
      const tu = [-0.55, 0.45, sg * (0.62 + sc * 0.16)], tl = [-0.1, 0.8, sg * (0.25 + sc * 0.7)];
      dir(d, mix(tu[0], cu[0], k), mix(tu[1], cu[1], k), mix(tu[2], cu[2], k)); aimBone(up, lo, d); dir(d, mix(tl[0], cl[0], k), mix(tl[1], cl[1], k), mix(tl[2], cl[2], k)); aimBone(lo, ha, d);
      // the legs: a narrow, quick kick from the hip; upright, slow circles
      const th = bone(n + "UpLeg"), sh = bone(n + "Leg"), ft = bone(n + "Foot"), kick = Math.sin(ph * 3 + o), kick2 = Math.sin(ph * 3 + o - 0.9), ec = ph * 1.1 + o, toe = bone(n + "ToeBase") ?? bone(n + "Toe");
      dir(d, -1, mix(0.45 + 0.3 * Math.sin(ec), 0.06 + kick * 0.2, k), sg * mix(0.3 + 0.15 * Math.cos(ec), 0.07, k)); aimBone(th, sh, d); dir(d, -1, mix(-0.35 + 0.35 * Math.cos(ec), -0.12 + kick2 * 0.24, k), sg * mix(0.12 * Math.sin(ec), 0.05, k)); aimBone(sh, ft, d); if (toe) { dir(d, mix(-0.7, -1, k), mix(0.6, 0.12, k), sg * 0.08); aimBone(ft, toe, d); }
      // the hand goes in, the feet churn
      if (k > 0.6 && S["a" + n] > 5.6 && a < 1) { ha.getWorldPosition(e); splashAt(e, 0.5 + fast * 0.4); } S["a" + n] = a;
    }
    const breath = Math.max(0, Math.sin(ph * 0.5)) ** 3 * k, hd = bone("Head"), nk = bone("Neck"); turn(nk, R, 0.45 * k); turn(hd, R, 0.35 * k); turn(hd, U, -1.0 * breath);
    if (k > 0.6 && (S.side += dt * (2 + fast * 4)) > 1) { S.side = 0; bone("LeftFoot").getWorldPosition(e); splashAt(e, 0.35 + fast * 0.5); }
  }
  function splashAt(p, n) { const y = waterLevelAt(p.x, p.z) + 0.05; S.n = (S.n ?? 0) + 1; for (let i = 0; i < 9; i++) { const a = Math.random() * 6.283, r = Math.random() * 0.16; puff(V(p.x + Math.cos(a) * r, y, p.z + Math.sin(a) * r), 0xf4fafc, 0.025 + Math.random() * 0.035 * (1 + n), 0.22 + Math.random() * 0.16, V(Math.cos(a) * 0.9, 0.7 + Math.random() * 1.3 * n, Math.sin(a) * 0.9), 0.5, 0.8); } }
  return { pose, S };
})();
/* ==== SWIM END ==== */
