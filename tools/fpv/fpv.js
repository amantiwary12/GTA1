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
  // the drone and the controller are models of tools/guns/drone.js; spin(g, dt, k): how fast it turns (k 0 still .. 1 flying: the blades become a blur)
  const model = () => { const g = ARMS.drone(); g.scale.setScalar(1.12); return g; };
  const spin = (g, dt, k = 1) => { const u = g.userData; u.pr.forEach((p, i) => (p.rotation.y += (i % 3 ? 1 : -1) * dt * 90 * k)); const b = k > 0.55; if (u.b !== b) { u.b = b; for (const d of u.disc) d.visible = b; } for (const [i, d] of u.disc.entries()) d.rotation.y += (i % 3 ? 1 : -1) * dt * 23; };
  // gloves for the body camera: a dark knit over the hands of your own model (its hands are known by their bones)
  function gloves() {
    if (S.gm === P.model || !P.model) return; S.gm = P.model;
    P.model.traverse(o => {
      if (!o.isSkinnedMesh) return; const G = o.geometry, si = G.attributes.skinIndex, sw = G.attributes.skinWeight, hand = o.skeleton.bones.map(b => /(Left|Right)Hand/.test(b.name)); if (!hand.some(Boolean) || !si) return;
      if (!G.attributes.aGl) { const a = new Float32Array(si.count); let n = 0; for (let i = 0; i < si.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (hand[si.getComponent(i, k)]) w += sw.getComponent(i, k); a[i] = w; if (w > 0.5) n++; } if (!n) return; G.setAttribute("aGl", new THREE.BufferAttribute(a, 1)); }
      const dress = m => { const c = m.clone(), f = m.onBeforeCompile, key = m.customProgramCacheKey(); c.onBeforeCompile = (sh, r) => { f.call(m, sh, r); sh.uniforms.uGl = S.gl; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aGl; varying float vGl; varying vec3 vGp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvGl = aGl; vGp = position;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uGl; varying float vGl; varying vec3 vGp; float gvK = 0.0;").replace("#include <color_fragment>", `#include <color_fragment>
{ gvK = smoothstep(0.35, 0.6, vGl) * uGl; vec3 q = vGp * uGs; float k = 0.5 + 0.5 * sin(q.x * 2600.0) * sin(q.y * 2600.0) * sin(q.z * 2600.0 + 1.0), f = 1.0 - smoothstep(0.0004, 0.0016, length(fwidth(q))), b = 0.5 + 0.5 * sin(q.x * 90.0 + 2.0 * sin(q.y * 70.0)) * sin(q.z * 80.0);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.030, 0.031, 0.032) * (0.75 + 0.5 * b + 0.5 * (k - 0.5) * f) * (1.0 - 0.45 * smoothstep(0.62, 0.36, vGl)), gvK); ${/float hdS/.test(sh.fragmentShader) ? "hdS *= 1.0 - gvK;" : ""} }`.replace(/uGs/g, SC)).replace("#include <lights_physical_fragment>", "roughnessFactor = mix(roughnessFactor, 0.82, gvK); metalnessFactor *= 1.0 - gvK;\n#include <lights_physical_fragment>"); }; c.customProgramCacheKey = () => key + "gl" + SC; return c; };
      G.boundingBox ?? G.computeBoundingBox(); const h = G.boundingBox.getSize(new THREE.Vector3()), SC = (1.8 / Math.max(h.x, h.y, h.z)).toFixed(5); o.material = Array.isArray(o.material) ? o.material.map(dress) : dress(o.material);
    });
  }
  S.gl = { value: 0 };
  // its whine
  function buzz(v, f) { try { const a = audio?.ctx; if (!a) return; if (!S.snd) { const g = a.createGain(), o = [a.createOscillator(), a.createOscillator()], l = a.createBiquadFilter(); l.type = "lowpass"; l.frequency.value = 2600; g.gain.value = 0; o.forEach((x, i) => { x.type = "sawtooth"; x.detune.value = i * 23; x.connect(l); x.start(); }); l.connect(g); g.connect(a.destination); S.snd = { g, o }; } S.snd.g.gain.setTargetAtTime(v, a.currentTime, 0.05); for (const o of S.snd.o) o.frequency.setTargetAtTime(f, a.currentTime, 0.06); } catch { /* no sound here */ } }
  S.can = () => P.active && onFootNow() && !P.stunt && !P.swim && !P.climb && !P.board && !P.alight && !PL.dead && !PL.arrest && !P.ugZone;
  S.toggle = on => { S.on = on ?? !S.on; if (P.active) clunk?.(P.root.position, 0.3); };
  S.launch = () => {
    if (!S.can()) return; const w = D.ready - clock.elapsedTime; if (w > 0) { feed(`Land first: the next drone is ready in ${Math.ceil(w)} s.`.replace("Land first: t", "T")); return; }
    D.g ??= model(); D.r ??= ARMS.radio(); scene.add(D.g, D.r); D.g.visible = true; D.r.visible = false; D.t = 0; D.fly = false; D.clk = false; D.bat = 1; P.vel.set(0, 0, 0); P.stunt = { f: step, off: () => stop(false) };
  };
  function stop(hit) {                                          // the picture is gone; back behind your own eyes
    if (D.t < 0) return; D.t = -1; D.fly = false; if (D.g) D.g.visible = false; if (D.r) D.r.visible = false; if (P.bones) openHands(P.bones); if (P.stunt?.f === step) P.stunt = null; D.noise = hit ? 1 : 0.35; D.ready = clock.elapsedTime + (hit ? WAIT : 4); buzz(0, 90); if (camera.near < 0.29) { camera.near = 0.3; camera.updateProjectionMatrix(); } restoreFov();
  }
  function blast() { D.used++; const at = D.pos.clone(), d = D.vel.lengthSq() > 1 ? D.vel.clone().normalize() : dir.clone(); stop(true); fireShot(at.addScaledVector(d, -0.6), d, { speed: 30, boom: 3.4, life: 0.05, pow: 1.4, owner: PGUN, byPlayer: true }); }
  const look = () => dir.set(-Math.sin(P.camYaw) * Math.cos(P.camPitch), -Math.sin(P.camPitch), -Math.cos(P.camYaw) * Math.cos(P.camPitch));
  // the controller held in both hands, thumbs over the sticks
  const vf = new THREE.Vector3(), vr = new THREE.Vector3(), vu = new THREE.Vector3(), va = new THREE.Vector3(), vb = new THREE.Vector3();
  function hold(B, x, y, z, tilt, right = true) {
    const R = D.r; R.visible = true; R.position.set(x, y, z); R.rotation.set(-Math.PI / 2 + tilt, P.yaw + Math.PI, 0, "YXZ"); R.updateMatrixWorld(true); vf.set(0, 1, 0).transformDirection(R.matrixWorld); vr.set(1, 0, 0).transformDirection(R.matrixWorld); vu.set(0, 0, 1).transformDirection(R.matrixWorld);
    for (const s of right ? ["Left", "Right"] : ["Left"]) { const k = s === "Right" ? 1 : -1; armTo(B, s, va.copy(R.position).addScaledVector(vr, k * 0.105).addScaledVector(vf, -0.075).addScaledVector(vu, -0.028).clone(), P.yaw); closeHand(B, s, vb.copy(vf).addScaledVector(vr, -k * 0.35).addScaledVector(vu, 0.1).clone(), va.copy(vr).multiplyScalar(-k * 0.5).addScaledVector(vu, 0.9).clone(), "grip"); }
  }
  // out of the bag, the antenna screwed on, the lights and motors come up, thrown (seen through your body camera)
  const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, TH = 2.7;
  function ready(dt, B) {
    const t = D.t, out = ease(0, 0.6, t), an = ease(0.7, 1.35, t), go = ease(1.75, 2.2, t), up = ease(TH - 0.3, TH, t), E = S.was ? S.eye : q1.copy(P.root.position).setY(P.root.position.y + 1.6).clone(), wob = Math.sin(clock.elapsedTime * 1.7);
    vf.copy(dir); vf.y = Math.max(-0.35, Math.min(0.2, vf.y)); vf.normalize(); vr.set(-vf.z, 0, vf.x).normalize(); vu.crossVectors(vr, vf);
    D.pos.copy(E).addScaledVector(vf, 0.43 + 0.1 * go + 0.32 * up).addScaledVector(vr, 0.015 - 0.03 * an + 0.05 * go).addScaledVector(vu, -0.75 + 0.55 * out + 0.03 * go + 0.17 * up + 0.004 * wob);
    const g = D.g; g.position.copy(D.pos); g.rotation.set(-0.12 + 0.34 * (1 - go), P.yaw + 0.62 - 0.55 * go, 0.05 * wob + 0.1 * (1 - out), "YXZ"); g.updateMatrixWorld(true);
    const a = g.userData.ant, A = ease(0.75, 1.2, t); a.visible = t > 0.7; a.position.set(0.004 + 0.1 * (1 - A), 0.0425 + 0.09 * (1 - A), -0.0865 - 0.06 * (1 - A)); a.rotation.set(0, t > 1.2 && t < 1.65 ? (t - 1.2) * 14 : 0, -0.9 * (1 - A)); a.updateMatrixWorld(true);
    if (t > 1.2 && !D.clk) { D.clk = true; clunk?.(D.pos, 0.35); } spin(g, dt, go); buzz(0.035 * go, 60 + 170 * go + 90 * up);
    if (B) {
      P.root.updateMatrixWorld(true); const s = "Left";                    // one hand under it, the other at the antenna, then both let go
      if (t < TH - 0.12) { va.copy(D.pos).addScaledVector(vu, -0.085).addScaledVector(vr, -0.045).addScaledVector(vf, -0.075); armTo(B, s, va.clone(), P.yaw); closeHand(B, s, vb.copy(vf).addScaledVector(vr, 0.45).addScaledVector(vu, 0.1).clone(), va.copy(vr).multiplyScalar(-1).clone(), "under"); }
      if (t > 0.45 && t < 1.9) { const k = ease(0.45, 0.75, t) * (1 - ease(1.65, 1.9, t)), p = a.getWorldPosition(va).addScaledVector(vu, 0.035 - 0.5 * (1 - k)).addScaledVector(vr, 0.085).addScaledVector(vf, -0.07).clone(); armTo(B, "Right", p, P.yaw); closeHand(B, "Right", vb.copy(vf).multiplyScalar(0.6).addScaledVector(vr, -0.75).clone(), va.copy(vu).addScaledVector(vf, 0.2 * Math.sin(t * 14)).clone(), "grip"); }
      else if (t >= 1.9 && t < TH - 0.12) { const p = va.copy(D.pos).addScaledVector(vu, -0.07).addScaledVector(vr, 0.1).addScaledVector(vf, -0.1).clone(); armTo(B, "Right", p, P.yaw); closeHand(B, "Right", vb.copy(vf).addScaledVector(vr, -0.5).clone(), va.copy(vr).clone(), "under"); }
    }
    if (t > TH) { const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); D.fly = true; D.t0 = clock.elapsedTime; P.dragAt = D.t0; P.camPitch = Math.min(P.camPitch, 0.05); D.vel.set(fx * 7, 3.5, fz * 7); WPN.trigger = false; }
  }
  function step(dt) {
    D.t += dt; look(); P.yaw = P.camYaw + Math.PI; P.root.rotation.y = P.yaw; const r = P.root.position, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), B = P.bones;
    if (!D.fly) return ready(dt, B);
    if (B) { P.root.updateMatrixWorld(true); hold(B, r.x + fx * 0.36, r.y + 1.12, r.z + fz * 0.36, 0.55); }
    D.bat -= dt / BAT; const f = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0), s = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0), v = keys.has("shift") ? 34 : 22;
    q0.copy(dir).multiplyScalar(f * v * (f < 0 ? 0.5 : 1)); q0.x += Math.cos(P.camYaw) * s * 11; q0.z -= Math.sin(P.camYaw) * s * 11; q0.y += (keys.has(" ") ? 8 : 0); D.vel.lerp(q0, 1 - Math.exp(-dt * 2.2)); D.bank = (D.bank ?? 0) + (s * 0.35 - (D.bank ?? 0)) * Math.min(1, dt * 5);
    const L = D.vel.length() * dt, from = q1.copy(D.pos); D.pos.addScaledVector(D.vel, dt); let hit = WPN.trigger;
    if (D.pos.y < Math.max(terrainHeight(D.pos.x, D.pos.z), waterLevelAt(D.pos.x, D.pos.z) ?? -1e9) + 0.15) hit = true;
    if (!hit && L > 1e-4) { const m = shellsNear(Math.min(from.x, D.pos.x) - 0.5, Math.min(from.z, D.pos.z) - 0.5, Math.max(from.x, D.pos.x) + 0.5, Math.max(from.z, D.pos.z) + 0.5, []); if (m.length && rayHit(from.x, from.y, from.z, D.vel.x * dt / L, D.vel.y * dt / L, D.vel.z * dt / L, L + 0.25, m)) hit = true; }
    if (!hit && D.t > TH + 0.4) for (const b of warBodies()) { if (b.kind === "player") continue; const e = Math.min(3.2, b.r ?? 0.8) + 0.35; if ((b.x - D.pos.x) ** 2 + (b.z - D.pos.z) ** 2 + ((b.y - D.pos.y) * 0.8) ** 2 < e * e) { hit = true; break; } }
    D.link = 1 - Math.hypot(D.pos.x - r.x, D.pos.y - r.y, D.pos.z - r.z) / RANGE; if (hit) return blast(); if (D.link <= 0 || D.bat <= 0) { feed(D.bat <= 0 ? "The drone's battery is empty." : "The drone flew out of range."); return stop(true); }
    D.g.position.copy(D.pos); D.g.rotation.set(P.camPitch * 0.5 + 0.2 * f, P.camYaw + Math.PI, D.bank, "YXZ"); spin(D.g, dt); buzz(0.05, 210 + D.vel.length() * 11);
  }
  if (typeof document !== "undefined" && document.head?.append) { const st = document.createElement("style"); st.textContent = "body.ads #xhair{display:none!important}"; document.head.append(st); }       // (the gun's own sights instead of the cross)
  // called first by updatePlayCamera: true when the picture is ours
  S.cam = dt => {
    const B = P.bones, scope = GUNS[WPN.cur].scope && WPN.aimK > 0.6 && armedView(), body = (S.on || D.t >= 0) && !D.fly && onFootNow() && !PL.dead && !PL.arrest && !P.swim && !P.climb && !P.board && !P.alight && !walk && (!P.stunt || D.t >= 0) && !scope && P.root.visible;
    if (!body && !D.fly) { if (S.was) { S.was = false; S.gl.value = 0; S.ads = false; document.body?.classList?.toggle?.("ads", false); camera.near = 0.3; camera.updateProjectionMatrix(); if (B?.Head) B.Head.scale.setScalar(1); restoreFov(); } return false; }
    if (!WPN.fovSet) { WPN.fov0 = camera.fov; WPN.fovSet = true; } look(); let fov;
    if (D.fly) { if (B?.Head) B.Head.scale.setScalar(1); fov = 88; camera.position.copy(D.pos).addScaledVector(dir, 0.045); camera.position.y += 0.095; camera.up.set(0, 1, 0); camera.lookAt(q0.copy(camera.position).add(dir)); camera.rotateZ(-D.bank * 0.7); }
    else {
      P.yaw = P.camYaw + Math.PI; P.root.rotation.y = P.yaw; P.root.updateMatrixWorld(true); if (B?.Head) { B.Head.scale.setScalar(1); B.Head.updateWorldMatrix(true, false); B.Head.getWorldPosition(q0); B.Head.scale.setScalar(0.001); } else q0.copy(P.root.position).setY(P.root.position.y + 1.6); if (armed()) WPN.poseT = Math.max(WPN.poseT, 0.12);
      const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), t = clock.elapsedTime, v = Math.min(1, Math.hypot(P.vel.x, P.vel.z) / 5), kv = WPN.kv; if (S.y == null || Math.abs(S.y - q0.y) > 0.6) S.y = q0.y; S.y += (q0.y - S.y) * Math.min(1, dt * 14);
      camera.position.set(q0.x + fx * 0.13, S.y + 0.05, q0.z + fz * 0.13); dir.set(-Math.sin(P.camYaw) * Math.cos(P.camPitch - kv), -Math.sin(P.camPitch - kv), -Math.cos(P.camYaw) * Math.cos(P.camPitch - kv)); camera.up.set(0, 1, 0); camera.lookAt(q0.copy(camera.position).add(dir));
      camera.rotateZ((Math.sin(t * 1.3) * 0.006 + Math.sin(t * 7.4) * 0.016 * v)); camera.rotateX(Math.sin(t * 0.9) * 0.003 + Math.sin(t * 14.8) * 0.006 * v); fov = 74 - 16 * WPN.aimK;
    }
    S.ads = body && WPN.aimK > 0.5 && !GUNS[WPN.cur].missile && !GUNS[WPN.cur].thrown && armed(); document.body?.classList?.toggle?.("ads", S.ads);
    S.was = true; (S.eye ??= new THREE.Vector3()).copy(camera.position); S.gl.value = body ? 1 : 0; if (body) gloves(); if (Math.abs(camera.fov - fov) > 0.05 || camera.near > 0.09) { camera.fov = fov; camera.near = 0.08; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); return true;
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
