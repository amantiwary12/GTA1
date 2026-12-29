/* ==== FPV START ==== (made from tools/fpv by install.mjs: don't edit it in the page)
   The body-camera view on foot (C: the picture comes from a camera on your chest strap, the gun is held up close in both hands, the
   lens bends (CINE's uK.w) and its corners are dark; on by itself in a deathmatch) and the FPV drone (B: out of the bag, thrown, flown
   through its own camera, dived into something: a rocket's blast; the picture turns to static). Teammates see it (state field "dr"). */
const FPV = (() => {
  const S = { on: false, was: false, k: 0, D: { t: -1, fly: false, ready: 0, pos: new THREE.Vector3(), vel: new THREE.Vector3(), noise: 0, bat: 1, used: 0 } }, D = S.D, RANGE = 300, BAT = 70, WAIT = 20;
  const dir = new THREE.Vector3(), q0 = new THREE.Vector3(), q1 = new THREE.Vector3(), el = document.createElement("div"), M = {};
  el.id = "fpv"; el.innerHTML = '<div class="lens"></div><canvas width="160" height="90"></canvas><div class="osd"><b class="a"></b><b class="b"></b><b class="c"></b><b class="d"></b><i></i></div>'; document.body.append(el);
  { const c = document.createElement("style"); c.textContent = "#fpv{position:fixed;inset:0;pointer-events:none;z-index:4;display:none}#fpv.on{display:block}#fpv .lens{position:absolute;inset:0;background:radial-gradient(ellipse 74% 78% at 50% 50%,transparent 62%,rgba(0,0,0,.55) 84%,#000 100%)}#fpv canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0;image-rendering:pixelated}#fpv .osd{display:none;position:absolute;inset:12% 14%;color:#eaffea;font:600 17px/1.5 ui-monospace,Consolas,monospace;text-shadow:0 0 3px #000,0 1px 2px #000}#fpv.dr .osd{display:block}#fpv .osd b{position:absolute;font-weight:600;white-space:pre}#fpv .a{left:0;top:0}#fpv .b{right:0;top:0;text-align:right}#fpv .c{left:0;bottom:0}#fpv .d{right:0;bottom:0;text-align:right}#fpv .osd i{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px;border:2px solid #eaffea;border-left-color:transparent;border-right-color:transparent;border-radius:50%}@media (max-height:520px){#fpv .osd{font-size:12px;inset:20% 24%}}"; document.body.append(c); }
  const cv = el.querySelector?.("canvas"), osd = k => el.querySelector?.("." + k), cx = cv?.getContext?.("2d");
  // the drone: a carbon X, four motors with blurred props, battery, camera and the charge strapped underneath
  function model() {
    const g = new THREE.Group(), m = M.m ??= { c: std(0x17181a, { roughness: 0.55 }), a: std(0x9aa0a6, { roughness: 0.35, metalness: 0.8 }), o: std(0x4c5a35, { roughness: 0.8 }), y: std(0xd8a21a, { roughness: 0.6 }), p: new THREE.MeshBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }), r: new THREE.MeshBasicMaterial({ color: 0xff3020 }) };
    const G = M.g ??= { arm: new THREE.BoxGeometry(0.022, 0.008, 0.34), body: new THREE.BoxGeometry(0.06, 0.03, 0.15), bat: new THREE.BoxGeometry(0.045, 0.035, 0.1), mot: new THREE.CylinderGeometry(0.014, 0.016, 0.022, 12), prop: new THREE.CircleGeometry(0.075, 20).rotateX(-Math.PI / 2), blade: new THREE.BoxGeometry(0.145, 0.002, 0.012), cam: new THREE.BoxGeometry(0.03, 0.03, 0.025), lens: new THREE.CylinderGeometry(0.009, 0.009, 0.012, 12).rotateX(Math.PI / 2), load: new THREE.CapsuleGeometry(0.026, 0.13, 4, 12).rotateX(Math.PI / 2), led: new THREE.SphereGeometry(0.006, 8, 6) };
    const add = (geo, mat, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
    add(G.arm, m.c, 0, 0, 0, Math.PI / 4); add(G.arm, m.c, 0, 0, 0, -Math.PI / 4); add(G.body, m.c, 0, 0.012, 0); add(G.bat, m.y, 0, 0.045, -0.01); add(G.cam, m.a, 0, 0.022, 0.085); add(G.lens, m.c, 0, 0.022, 0.102); add(G.load, m.o, 0, -0.034, 0.02); add(G.led, m.r, 0, 0.03, -0.08);
    g.userData.pr = []; for (const x of [-1, 1]) for (const z of [-1, 1]) { add(G.mot, m.a, x * 0.12, 0.014, z * 0.12); add(G.prop, m.p, x * 0.12, 0.03, z * 0.12); g.userData.pr.push(add(G.blade, m.c, x * 0.12, 0.029, z * 0.12)); }
    g.scale.setScalar(1.25); return g;
  }
  const spin = (g, dt) => g.userData.pr.forEach((p, i) => (p.rotation.y += (i % 3 ? 1 : -1) * dt * 90));
  // its whine
  function buzz(v, f) { try { const a = audio?.ctx; if (!a) return; if (!S.snd) { const g = a.createGain(), o = [a.createOscillator(), a.createOscillator()], l = a.createBiquadFilter(); l.type = "lowpass"; l.frequency.value = 2600; g.gain.value = 0; o.forEach((x, i) => { x.type = "sawtooth"; x.detune.value = i * 23; x.connect(l); x.start(); }); l.connect(g); g.connect(a.destination); S.snd = { g, o }; } S.snd.g.gain.setTargetAtTime(v, a.currentTime, 0.05); for (const o of S.snd.o) o.frequency.setTargetAtTime(f, a.currentTime, 0.06); } catch { /* no sound here */ } }
  S.can = () => P.active && onFootNow() && !P.stunt && !P.swim && !P.climb && !P.board && !P.alight && !PL.dead && !PL.arrest && !P.ugZone;
  S.toggle = on => { S.on = on ?? !S.on; if (P.active) clunk?.(P.root.position, 0.3); };
  S.launch = () => {
    if (!S.can()) return; const w = D.ready - clock.elapsedTime; if (w > 0) { feed(`Land first: the next drone is ready in ${Math.ceil(w)} s.`.replace("Land first: t", "T")); return; }
    D.g ??= model(); scene.add(D.g); D.g.visible = true; D.t = 0; D.fly = false; D.bat = 1; P.vel.set(0, 0, 0); P.stunt = { f: step, off: () => stop(false) };
  };
  function stop(hit) {                                          // the picture is gone; back behind your own eyes
    if (D.t < 0) return; D.t = -1; D.fly = false; if (D.g) D.g.visible = false; if (P.stunt?.f === step) P.stunt = null; D.noise = hit ? 1 : 0.35; D.ready = clock.elapsedTime + (hit ? WAIT : 4); buzz(0, 90); if (camera.near < 0.29) { camera.near = 0.3; camera.updateProjectionMatrix(); } restoreFov();
  }
  function blast() { D.used++; const at = D.pos.clone(), d = D.vel.lengthSq() > 1 ? D.vel.clone().normalize() : dir.clone(); stop(true); fireShot(at.addScaledVector(d, -0.6), d, { speed: 30, boom: 3.4, life: 0.05, pow: 1.4, owner: PGUN, byPlayer: true }); }
  const look = () => dir.set(-Math.sin(P.camYaw) * Math.cos(P.camPitch), -Math.sin(P.camPitch), -Math.cos(P.camYaw) * Math.cos(P.camPitch));
  function step(dt) {
    D.t += dt; look(); P.yaw = P.camYaw + Math.PI; P.root.rotation.y = P.yaw; const r = P.root.position, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), B = P.bones;
    if (!D.fly) {                                               // out of the bag, held out, then thrown
      const k = Math.min(1, D.t / 0.5), up = D.t > 0.95 ? Math.min(1, (D.t - 0.95) / 0.2) : 0; D.pos.set(r.x + fx * (0.28 + 0.2 * k + up * 0.3) + fz * 0.12, r.y + 0.95 + 0.38 * k + up * 0.5, r.z + fz * (0.28 + 0.2 * k + up * 0.3) - fx * 0.12);
      if (B) { P.root.updateMatrixWorld(true); aimBone(B.LeftArm, B.LeftForeArm, q0.subVectors(D.pos, B.LeftArm.getWorldPosition(q1)).normalize()); aimBone(B.LeftForeArm, B.LeftHand, q0.subVectors(D.pos, B.LeftForeArm.getWorldPosition(q1)).normalize()); }
      D.g.position.copy(D.pos); D.g.rotation.set(0, P.yaw, 0); if (D.t > 0.5) { spin(D.g, dt); buzz(0.03, 150 + 200 * up); }
      if (D.t > 1.2) { D.fly = true; D.t0 = clock.elapsedTime; P.dragAt = D.t0; P.camPitch = Math.min(P.camPitch, 0.05); D.vel.set(fx * 7, 3.5, fz * 7); WPN.trigger = false; } return;
    }
    D.bat -= dt / BAT; const f = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0), s = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0), v = keys.has("shift") ? 34 : 22;
    q0.copy(dir).multiplyScalar(f * v * (f < 0 ? 0.5 : 1)); q0.x += Math.cos(P.camYaw) * s * 11; q0.z -= Math.sin(P.camYaw) * s * 11; q0.y += (keys.has(" ") ? 8 : 0); D.vel.lerp(q0, 1 - Math.exp(-dt * 2.2)); D.bank = (D.bank ?? 0) + (s * 0.35 - (D.bank ?? 0)) * Math.min(1, dt * 5);
    const L = D.vel.length() * dt, from = q1.copy(D.pos); D.pos.addScaledVector(D.vel, dt); let hit = WPN.trigger;
    if (D.pos.y < Math.max(terrainHeight(D.pos.x, D.pos.z), waterLevelAt(D.pos.x, D.pos.z) ?? -1e9) + 0.15) hit = true;
    if (!hit && L > 1e-4) { const m = shellsNear(Math.min(from.x, D.pos.x) - 0.5, Math.min(from.z, D.pos.z) - 0.5, Math.max(from.x, D.pos.x) + 0.5, Math.max(from.z, D.pos.z) + 0.5, []); if (m.length && rayHit(from.x, from.y, from.z, D.vel.x * dt / L, D.vel.y * dt / L, D.vel.z * dt / L, L + 0.25, m)) hit = true; }
    if (!hit && D.t > 1.6) for (const b of warBodies()) { if (b.kind === "player") continue; const e = Math.min(3.2, b.r ?? 0.8) + 0.35; if ((b.x - D.pos.x) ** 2 + (b.z - D.pos.z) ** 2 + ((b.y - D.pos.y) * 0.8) ** 2 < e * e) { hit = true; break; } }
    D.link = 1 - Math.hypot(D.pos.x - r.x, D.pos.y - r.y, D.pos.z - r.z) / RANGE; if (hit) return blast(); if (D.link <= 0 || D.bat <= 0) { feed(D.bat <= 0 ? "The drone's battery is empty." : "The drone flew out of range."); return stop(true); }
    D.g.position.copy(D.pos); D.g.rotation.set(P.camPitch * 0.5 + 0.2 * f, P.camYaw + Math.PI, D.bank, "YXZ"); spin(D.g, dt); buzz(0.05, 210 + D.vel.length() * 11);
  }
  // called first by updatePlayCamera: true when the picture is ours
  S.cam = dt => {
    const B = P.bones, scope = GUNS[WPN.cur].scope && WPN.aimK > 0.6 && armedView(), body = S.on && !D.fly && onFootNow() && !PL.dead && !PL.arrest && !P.swim && !P.climb && !P.board && !P.alight && !walk && (!P.stunt || D.t >= 0) && !scope && P.root.visible;
    if (!body && !D.fly) { if (S.was) { S.was = false; camera.near = 0.3; camera.updateProjectionMatrix(); if (B?.Head) B.Head.scale.setScalar(1); restoreFov(); } return false; }
    if (!WPN.fovSet) { WPN.fov0 = camera.fov; WPN.fovSet = true; } look(); let fov;
    if (D.fly) { if (B?.Head) B.Head.scale.setScalar(1); fov = 88; camera.position.copy(D.pos).addScaledVector(dir, 0.045); camera.position.y += 0.095; camera.up.set(0, 1, 0); camera.lookAt(q0.copy(camera.position).add(dir)); camera.rotateZ(-D.bank * 0.7); }
    else {
      P.yaw = P.camYaw + Math.PI; P.root.rotation.y = P.yaw; P.root.updateMatrixWorld(true); if (B?.Head) { B.Head.scale.setScalar(1); B.Head.updateWorldMatrix(true, false); B.Head.getWorldPosition(q0); B.Head.scale.setScalar(0.001); } else q0.copy(P.root.position).setY(P.root.position.y + 1.6); if (armed()) WPN.poseT = Math.max(WPN.poseT, 0.12);
      const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), t = clock.elapsedTime, v = Math.min(1, Math.hypot(P.vel.x, P.vel.z) / 5), kv = WPN.kv; if (S.y == null || Math.abs(S.y - q0.y) > 0.6) S.y = q0.y; S.y += (q0.y - S.y) * Math.min(1, dt * 14);
      camera.position.set(q0.x + fx * 0.13, S.y + 0.05, q0.z + fz * 0.13); dir.set(-Math.sin(P.camYaw) * Math.cos(P.camPitch - kv), -Math.sin(P.camPitch - kv), -Math.cos(P.camYaw) * Math.cos(P.camPitch - kv)); camera.up.set(0, 1, 0); camera.lookAt(q0.copy(camera.position).add(dir));
      camera.rotateZ((Math.sin(t * 1.3) * 0.006 + Math.sin(t * 7.4) * 0.016 * v)); camera.rotateX(Math.sin(t * 0.9) * 0.003 + Math.sin(t * 14.8) * 0.006 * v); fov = 74 - 20 * WPN.aimK;
    }
    S.was = true; if (Math.abs(camera.fov - fov) > 0.05 || camera.near > 0.09) { camera.fov = fov; camera.near = 0.08; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); return true;
  };
  // every frame: the lens, the readouts, the static, teammates' drones
  const rd = (v, n) => String(Math.round(v)).padStart(n, "0");
  S.update = dt => {
    if (D.t >= 0 && (PL.dead || PL.arrest || !P.active || P.stunt?.f !== step)) stop(false); const live = S.was && P.active; S.k = live ? 1 : 0; D.noise = Math.max(0, D.noise - dt * 1.1);
    const n = Math.max(D.noise, D.fly ? Math.max(0, 0.45 - (D.link ?? 1)) * 1.2 : 0); el.className = (live || n > 0 ? "on" : "") + (D.fly ? " dr" : ""); document.body.classList?.toggle("drone", D.fly);
    if (cx && cv) { cv.style.opacity = Math.min(1, n * 1.3); if (n > 0) { const I = S.img ??= cx.createImageData(160, 90); for (let i = 0, a = I.data; i < a.length; i += 4) { const c = Math.random() * 255; a[i] = a[i + 1] = a[i + 2] = c; a[i + 3] = 120 + c / 2; } cx.putImageData(I, 0, 0); } }
    if (D.fly && osd("a")) { const h = ((180 - (P.camYaw + Math.PI) * 57.296) % 360 + 360) % 360; osd("a").textContent = `LINK ${rd(Math.max(0, D.link ?? 1) * 100, 2)}%\nHDG ${rd(h, 3)}`; osd("b").textContent = `BAT ${rd(D.bat * 100, 2)}%\nT ${rd((clock.elapsedTime - D.t0) | 0, 2)}s`; osd("c").textContent = `PIT ${rd(-P.camPitch * 57.3, 2)}\nALT ${rd(D.pos.y - terrainHeight(D.pos.x, D.pos.z), 2)} m`; osd("d").textContent = `${rd(D.vel.length() * 3.6, 2)} km/h\nGPS ${rd(D.pos.x, 4)} ${rd(D.pos.z, 4)}`; }
    for (const m of NET.members.values()) { const o = m.drone, a = NET.on && m.online && !m.down ? m.dr : null; if (!a) { if (o) o.visible = false; continue; } const g = m.drone ??= scene.add(model()) && scene.children[scene.children.length - 1]; if (!g.visible || Math.hypot(g.position.x - a[0], g.position.z - a[2]) > 60) g.position.set(a[0], a[1], a[2]); g.visible = true; g.position.lerp(q0.set(a[0], a[1], a[2]), Math.min(1, dt * 6)); g.rotation.set(0.2, a[3], 0); spin(g, dt); }
  };
  S.state = () => (D.fly ? [rd2(D.pos.x), rd2(D.pos.y), rd2(D.pos.z), rd2(((P.camYaw + Math.PI) % 6.2832 + 6.2832) % 6.2832)] : null);
  globalThis.__fpv = S; return S;
})();
/* ==== FPV END ==== */
