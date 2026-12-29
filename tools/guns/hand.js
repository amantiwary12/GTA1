/* ==== GUNHAND START ==== */
// the gun in your hand: its look (WPN.look, kept in localStorage), its kick and moving action, and hands that close round it (from tools/guns/hand.js)
try { WPN.look = JSON.parse(localStorage.getItem("hilltop.guns")) ?? {}; } catch { WPN.look = {}; }
if (!WPN.look || typeof WPN.look !== "object") WPN.look = {};
const lookOf = k => (ARMS.LOOKS[k]?.[WPN.look[k]] ? WPN.look[k] : 0), gunPic = (k, i = lookOf(k)) => GUN_PICS[k + i];
function changeLook(k, d = 1) { const n = ARMS.LOOKS[k]?.length ?? 0; if (n < 2) return; WPN.look[k] = (lookOf(k) + d + n) % n; WPN.hudKey = ""; try { localStorage.setItem("hilltop.guns", JSON.stringify(WPN.look)); } catch {} sfx("tap"); }
function gunModel(g) { const m = ARMS.make(g.key, g.look ?? lookOf(g.key)); m.scale.setScalar(1.06); m.visible = false; scene.add(m); return m; }
const KICK = { pistol: [0.035, 0.2, 0.012], smg: [0.016, 0.045, 0.0045], rifle: [0.024, 0.06, 0.007], shotgun: [0.075, 0.24, 0.035], sniper: [0.09, 0.2, 0.045], mg: [0.02, 0.05, 0.008], rpg: [0.06, 0.1, 0.03], grenade: [0, 0, 0] };   // back (m), up (rad), the view (rad)
Object.assign(WPN, { cased: true, kz: 0, kr: 0, kv: 0, shotT: 9, tw: 0 });
function kickGun(g, m) {
  const k = KICK[g.key] ?? KICK.rifle, s = 1 - 0.35 * WPN.aimK; WPN.kz = Math.min(k[0] * 1.8, WPN.kz + k[0]); WPN.kr = Math.min(k[1] * 1.7, WPN.kr + k[1] * s); WPN.kv = Math.min(0.06, WPN.kv + k[2] * s); WPN.tw = (Math.random() - 0.5) * k[1] * 0.5; WPN.shotT = 0; WPN.cased = !!(g.missile || g.thrown || !m); FX.shake = Math.min(1, FX.shake + k[0] * 2.2);
}
function animGun(m, dt) {
  const u = m.userData, t = (WPN.shotT += dt), slow = u.pump || u.bolt; WPN.kz *= Math.exp(-dt * 13); WPN.kr *= Math.exp(-dt * 11); WPN.tw *= Math.exp(-dt * 12);
  let a = 0; if (slow) a = smooth(0.24, 0.36, t) * (1 - smooth(0.42, 0.56, t)); else if (t < 0.09) a = t < 0.025 ? 1 : 1 - (t - 0.025) / 0.065;
  if (u.act) u.act.position.z = -u.throw * a; if (u.round) u.round.visible = magOf(GUNS[WPN.cur]) > 0;
  if (!WPN.cased && t >= (slow ? 0.36 : 0)) { WPN.cased = true; if (u.throw) { const yaw = P.root.rotation.y; FX.eject(m.localToWorld(u.eject.clone()), V(-Math.cos(yaw), 0, Math.sin(yaw)), u.key); } if (slow) { FX.clack(m.position, 0, 0.16); FX.clack(m.position, 0.12, 0.18); } }
}
/* ---- hands: turned to the grip, fingers curled round it. Learnt once per skeleton from how its knuckles lie ---- */
const HAND = new WeakMap(), _hF = V(0, 0, 0), _hS = V(0, 0, 0), _hP = V(0, 0, 0), _hM = new THREE.Matrix4(), _hQ = new THREE.Quaternion(), _hR = new THREE.Quaternion();
function handOf(B, side) {
  let H = HAND.get(B); if (!H) HAND.set(B, (H = {})); if (H[side] !== undefined) return H[side];
  const h = B[side + "Hand"], f = {}; h.traverse(o => { const n = /(Thumb|Index|Middle|Ring|Pinky)([123])$/.exec(o.name); if (n) f[n[1] + n[2]] = o; });
  if (!f.Middle1 || !f.Index1 || !f.Pinky1) return (H[side] = null);
  h.updateWorldMatrix(true, true); const w = o => o.getWorldPosition(V(0, 0, 0)), F = w(f.Middle1).sub(w(h)).normalize(), S = w(f.Index1).sub(w(f.Pinky1)); S.addScaledVector(F, -S.dot(F)).normalize();
  const pal = V(0, 0, 0).crossVectors(F, S).multiplyScalar(side === "Right" ? -1 : 1), ax = V(0, 0, 0).crossVectors(F, pal), inv = h.getWorldQuaternion(new THREE.Quaternion()).invert(), fg = [];
  for (const [n, o] of Object.entries(f)) { const th = n.startsWith("Thumb"); fg.push({ o, n: n.slice(0, -1), i: +n.slice(-1), q: o.quaternion.clone(), ax: (th ? S.clone().multiplyScalar(side === "Right" ? 1 : -1) : ax.clone()).applyQuaternion(o.parent.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize() }); }
  return (H[side] = { fg, base: new THREE.Matrix4().makeBasis(F.applyQuaternion(inv), S.applyQuaternion(inv), pal.applyQuaternion(inv)).transpose() });
}
const CURL = { grip: [[70, 80, 45], 28], trigger: [[22, 38, 22], 28], under: [[38, 48, 30], 12] };
function closeHand(B, side, F, S, how) {
  const H = handOf(B, side), h = B[side + "Hand"]; if (!H) return;
  _hF.copy(F).normalize(); _hS.copy(S).addScaledVector(_hF, -S.dot(_hF)).normalize(); _hP.crossVectors(_hF, _hS).multiplyScalar(side === "Right" ? -1 : 1);
  _hQ.setFromRotationMatrix(_hM.makeBasis(_hF, _hS, _hP).multiply(H.base)); h.quaternion.copy(h.parent.getWorldQuaternion(_hR).invert().multiply(_hQ));
  for (const f of H.fg) { const c = CURL[f.n === "Index" && how === "trigger" ? "trigger" : how === "under" ? "under" : "grip"], a = f.n === "Thumb" ? (f.i === 1 ? 4 : c[1]) : c[0][f.i - 1]; f.o.quaternion.copy(f.q).premultiply(_hR.setFromAxisAngle(f.ax, a * Math.PI / 180)); }
  h.updateMatrixWorld(true);
}
function openHands(B) { const H = HAND.get(B); if (H) for (const s of ["Right", "Left"]) if (H[s]) for (const f of H[s].fg) f.o.quaternion.copy(f.q); }
const _u1 = V(0, 0, 0), _r1 = V(0, 0, 0), _t1 = V(0, 0, 0), _t2 = V(0, 0, 0);
// both hands on the gun m (already placed and turned): the right round the grip, the left where the design says
function holdWith(B, m, yaw, left = true) {
  const q = m.getWorldQuaternion(new THREE.Quaternion()), d = V(0, 0, 1).applyQuaternion(q), u = V(0, 1, 0).applyQuaternion(q), r = V(-1, 0, 0).applyQuaternion(q), G = m.getWorldPosition(V(0, 0, 0)), L = m.userData.left;
  armTo(B, "Right", _t1.copy(G).addScaledVector(d, -0.082).addScaledVector(r, 0.03).addScaledVector(u, -0.036).clone(), yaw); closeHand(B, "Right", _t2.copy(d).addScaledVector(u, -0.12).addScaledVector(r, -0.12), u, "trigger");
  if (!L || !left) return;
  if (L[3] === "wrap") { armTo(B, "Left", _t1.copy(G).addScaledVector(d, -0.052).addScaledVector(r, -0.05).addScaledVector(u, -0.06).clone(), yaw); closeHand(B, "Left", _t2.copy(d).addScaledVector(r, 0.35), u, "grip"); return; }
  const act = m.userData.pump && m.userData.act ? m.userData.act.position.z : 0, at = m.localToWorld(_t1.set(L[0], L[1], L[2] + act)).clone();
  if (L[3] === "fist") { armTo(B, "Left", at.addScaledVector(d, -0.075).addScaledVector(r, -0.035).addScaledVector(u, -0.045), yaw); closeHand(B, "Left", _t2.copy(d).addScaledVector(r, 0.15), u, "grip"); }
  else {
    at.addScaledVector(d, -0.072).addScaledVector(r, -0.037).addScaledVector(u, -0.036); const S = B.LeftArm.getWorldPosition(_r1), E = B.LeftForeArm.getWorldPosition(_t2), R = (S.distanceTo(E) + E.distanceTo(B.LeftHand.getWorldPosition(_u1))) * 0.985;
    _u1.subVectors(at, S); const al = _u1.dot(d), off = Math.sqrt(Math.max(0, _u1.lengthSq() - al * al)), max = Math.sqrt(Math.max(0, R * R - off * off)); if (al > max) at.addScaledVector(d, Math.max(-0.17, max - al));      // (too far for this arm: it holds the gun further back)
    armTo(B, "Left", at, yaw); closeHand(B, "Left", _t2.copy(d).addScaledVector(r, 0.5).addScaledVector(u, 0.22), _r1.copy(u).multiplyScalar(0.55).addScaledVector(r, -0.85), "under");
  }
}
/* ==== GUNHAND END ==== */
