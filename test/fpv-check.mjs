export async function fpvCheck(T, frame, ok) {
  const check = (name, good, info = "") => ok(!!good, `${name}${info ? ` (${info})` : ""}`), { FPV, P, keys, camera } = T, D = FPV.D, run = s => { for (let i = 0; i < s * 60; i++) frame(); };
  T.placePlayer(0, 60, 0); T.PL.guns.rifle.own = true; T.PL.guns.rifle.ammo = 90; T.selectWeapon(T.GUNS.findIndex(g => g.key === "rifle")); run(0.5); const fov = camera.fov;
  FPV.toggle(true); run(0.5); const p = P.root.position, eye = camera.position;
  check("body camera: at your eyes", Math.hypot(eye.x - p.x, eye.z - p.z) < 0.45 && eye.y - p.y > 1.3 && eye.y - p.y < 1.95, `${(eye.y - p.y).toFixed(2)} m up`); check("the lens is on", FPV.k === 1 && camera.near < 0.1);
  { const m = T.WPN.meshes[Object.keys(T.WPN.meshes).find(k => T.WPN.meshes[k].visible)], f = camera.getWorldDirection(new camera.position.constructor()), d = m && m.position.clone().sub(eye); check("the gun is held up in front of you", d && d.dot(f) > 0.08 && d.length() < 0.8, d && `${d.dot(f).toFixed(2)} m ahead, ${d.length().toFixed(2)} m off`); }
  { const V = camera.position.constructor, W = T.WPN, side = () => { const m = Object.values(W.meshes).find(m => m.visible), v = camera.worldToLocal(m.localToWorld(new V(0, m.userData.aim?.[0] ?? m.userData.sightY ?? 0.1, 0))); return [v.x, v.y, -v.z]; };      // (the videos: held up beside you, in the middle when you aim)
    const a = side(); W.aim = true; run(1.2); const b = side(); check("the gun is up in the picture, not down in the corner", a[1] > -0.32 && Math.abs(a[0]) < 0.3, a.map(q => q.toFixed(2)).join(" "));
    check("aiming brings its sights to the middle, just under the target", Math.abs(b[0]) < 0.02 && Math.abs(b[1]) < 0.04 && b[2] > 0.25, b.map(q => q.toFixed(3)).join(" ")); W.aim = false; run(0.8); }
  const z0 = p.z, x0 = p.x; keys.add("w"); run(1.5); keys.clear(); check("you walk in it", Math.hypot(p.x - x0, p.z - z0) > 1); FPV.toggle(false); run(0.3); check("and back out", FPV.k === 0 && Math.abs(camera.near - 0.3) < 0.01 && Math.abs(camera.fov - fov) < 1.5, camera.fov.toFixed(0));
  // the drone: up, out, back by itself
  FPV.launch(); run(0.5); check("the drone is in your hand", D.t > 0 && !D.fly && D.g.visible && D.g.userData.pr.length === 4); run(2.5); check("thrown and flying, seen through its camera", D.fly && camera.position.distanceTo(D.pos) < 0.5);
  P.camPitch = -0.5; keys.add("w"); run(2.5); keys.clear(); check("it climbs where you look", D.pos.y - T.terrainHeight(D.pos.x, D.pos.z) > 12, (D.pos.y - T.terrainHeight(D.pos.x, D.pos.z)).toFixed(0) + " m"); check("the team is told where it is", FPV.state()?.length === 4); check("you stand still meanwhile", P.vel.length() < 0.1);
  // into a parked car
  const v = T.parked.find(q => q.g.visible !== false), g = v.g.position, d0 = v.damage ?? 0; D.pos.set(g.x + 12, g.y + 9, g.z); const e = D.pos.clone(); P.camYaw = Math.atan2(-(g.x - e.x), -(g.z - e.z)); P.camPitch = Math.atan2(e.y - g.y - 0.6, 12); D.vel.set(0, 0, 0); keys.add("w"); for (let i = 0; i < 240 && D.fly; i++) frame(); keys.clear();
  check("the dive ends in a blast", !D.fly && D.used === 1); run(0.4); check("the car is hit", (v.damage ?? 0) > d0 + 0.05, (v.damage ?? 0).toFixed(2)); check("the picture turns to static, then you're back", D.noise > 0 && !P.stunt && Math.hypot(eye.x - p.x, eye.z - p.z) < 12); FPV.launch(); check("the next one takes a while", D.t < 0);
  D.ready = 0; FPV.launch(); run(3); T.playAction(); run(0.2); check("F brings you back", !D.fly && !P.stunt);
  // team against team, as the server sends it
  Object.assign(T.NET, { on: true, code: "ABCDEF", id: "1", slot: 0 }); const M = (id, s) => ({ id, name: "P" + id, slot: s, online: true, buf: [], cur: null }); T.NET.members.set("2", M("2", 1)); T.NET.members.set("3", M("3", 2));
  T.dmNet({ t: "dm", on: true, n: 1, seed: 77, tm: { 1: 0, 2: 0, 3: 1 }, k: { 1: 2, 2: 1, 3: 4 }, d: {}, spot: { 1: 0, 2: 1, 3: 2 }, goal: 25, left: 9e5, rev: 2e5 }); run(0.3);
  check("your side is shown, the other isn't", T.dmShows(T.NET.members.get("2")) && !T.dmShows(T.NET.members.get("3"))); const a = T.dmHome(0), b = T.dmHome(1); check("the sides start apart", Math.hypot(a[0].x - b[0].x, a[0].z - b[0].z) > 200, Math.hypot(a[0].x - b[0].x, a[0].z - b[0].z).toFixed(0) + " m"); check("the body camera comes on for it", FPV.on);
  T.netState({ id: "2", ts: 1, p: [p.x + 5, p.y, p.z], dr: [p.x, p.y + 9, p.z, 1] }); run(0.2); check("a teammate's drone is in the air", T.NET.members.get("2").drone?.visible);
  T.dmNet({ t: "dm", on: false, tm: { 1: 0, 2: 0, 3: 1 }, k: { 1: 20, 2: 5, 3: 4 }, ev: { end: "goal", win: ["1", "2"] } }); check("it ends, the view goes back", !T.DM.on && !FPV.on);
}
