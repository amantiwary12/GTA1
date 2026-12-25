/* ==== WEATHER START ==== (made from tools/weather/weather.js by tools/weather/install.mjs: don't edit it here)
   Clouds and rain.
   - The clouds are in the sky dome's shader (WX.skyGLSL): a ray is marched through a 550 m thick layer of cumulus whose
     shape comes from one tiling noise texture; each step looks a little way toward the sun, so they're bright on the sunny
     side, grey underneath, with a silver edge against the light. They drift with the wind and go dark at night. The dome is
     drawn after the solid things, so only sky you can see is paid for.
   - Rainwood (WX.at): the forest round Pine Ridge, where it always rains: a storm cloud you can see from far off with
     curtains of rain under it, drops (all moved by their shader) with streaks and splashes, wet roads that shine, less grip,
     mist, rain on the roof when you're inside, lightning, and thunder that comes later the further off it was. */
const WX = { at: { x: -1000, z: -200, r0: 430, r1: 820 }, k: 0, rain: 0, flash: 0, boltT: 6, thunder: [], snd: null, wind: new THREE.Vector2(9, 4), mats: [] };
{
  // ---- the noise: R soft billows, G finer cells, B the same cells 37, 17 texels on, so one look gives two storeys of a 3D noise (all tile) ----
  const N = 256, px = new Uint8Array(N * N * 4); let sd = 4711; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, fade = t => t * t * (3 - 2 * t);
  const value = c => { const g = Float32Array.from({ length: c * c }, rnd); return (x, y) => { const u = x * c, v = y * c, i = Math.floor(u), j = Math.floor(v), a = fade(u - i), b = fade(v - j), q = (p, r) => g[(p % c) + (r % c) * c]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
  const cells = c => { const g = Float32Array.from({ length: c * c * 2 }, rnd); return (x, y) => { const u = x * c, v = y * c, i = Math.floor(u), j = Math.floor(v); let m = 9; for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) { const k = (((i + p) % c + c) % c + (((j + q) % c + c) % c) * c) * 2, dx = i + p + g[k] - u, dy = j + q + g[k + 1] - v; m = Math.min(m, dx * dx + dy * dy); } return 1 - Math.min(1, Math.sqrt(m)); }; };
  const V4 = value(4), V8 = value(8), V16 = value(16), V32 = value(32), W6 = cells(6), W13 = cells(13), W27 = cells(27);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / N, y = j / N, k = (i + j * N) * 4, f = V4(x, y) * 0.5 + V8(x, y) * 0.27 + V16(x, y) * 0.15 + V32(x, y) * 0.08; px[k] = 255 * Math.min(1, f * 0.62 + W6(x, y) * 0.38); px[k + 1] = 255 * (W13(x, y) * 0.62 + W27(x, y) * 0.38); px[k + 3] = 255; }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) px[(i + j * N) * 4 + 2] = px[((i + 37) % N + ((j + 17) % N) * N) * 4 + 1];
  const tex = WX.tex = new THREE.DataTexture(px, N, N); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  Object.assign(SKY.u, { uSteps: { value: 11 }, uCloud: { value: tex }, uWind: { value: new THREE.Vector2() }, uCov: { value: 0.5 }, uStorm: { value: new THREE.Vector4(WX.at.x, WX.at.z, WX.at.r0, WX.at.r1 + 250) }, uFlash: { value: 0 }, uDay: { value: 1 } });
  const m = SKY.mesh.material; m.uniforms = SKY.u;
  m.fragmentShader = `uniform vec3 uHor, uSun, uSunCol; uniform sampler2D uCloud; uniform vec2 uWind; uniform float uCov, uFlash, uDay, uSteps; uniform vec4 uStorm; varying vec3 vDir;
    float storm(vec2 p) { return 1.0 - smoothstep(uStorm.z, uStorm.w, distance(p, uStorm.xy)); }
    float n3(vec3 p) { float z = floor(p.y), f = p.y - z; vec2 g = textureLod(uCloud, p.xz + vec2(37.0, 17.0) / 256.0 * z, 0.0).gb; f = f * f * (3.0 - 2.0 * f); return mix(g.x, g.y, f); }
    float dens(vec3 p, float h, float fine) {
      vec2 q = p.xz + uWind; float n = textureLod(uCloud, q / 6200.0, 0.0).r, s = storm(p.xz);
      float big = textureLod(uCloud, q / 21000.0 + 0.37, 0.0).r;                      // (whole fields of cloud, and gaps between them)
      float c = n + (big - 0.5) * 0.5 - (1.0 - uCov) * 0.98 + 0.17 + s * 0.6;
      c -= h * h * 0.34 + smoothstep(0.12, 0.0, h) * 0.12;                             // flat below, domed on top
      if (c <= 0.0) return 0.0;
      vec3 w = vec3(q.x, p.y, q.y);
      c -= (1.0 - n3(w * vec3(1.0, 14.0, 1.0) / 1700.0)) * 0.42 * (1.0 - s * 0.6);
      if (fine > 0.5 && c > 0.0) c -= (1.0 - n3(w * vec3(1.0, 14.0, 1.0) / 520.0)) * 0.15;
      return clamp(c * 6.0, 0.0, 1.0);
    }
    void main() {
      vec3 d = normalize(vDir);
      vec3 zen = uHor * vec3(0.36, 0.58, 1.1);
      vec3 col = mix(uHor, zen, smoothstep(0.0, 0.65, d.y));
      col = mix(col, uHor * 0.9, smoothstep(0.0, -0.3, d.y));
      float s = max(dot(d, uSun), 0.0);
      vec3 disc = uSunCol * (smoothstep(0.9993, 0.9997, s) * 4.0 + pow(s, 10.0) * 0.22 + pow(s, 3.0) * 0.06 * smoothstep(0.15, -0.05, d.y - uSun.y));
      float T = 1.0; vec3 L = vec3(0.0);
      if (d.y > 0.015) {
        float base = max(720.0, cameraPosition.y + 130.0), th = 560.0, t0 = (base - cameraPosition.y) / d.y, t1 = min((base + th - cameraPosition.y) / d.y, t0 + 2600.0);
        int ST = int(uSteps); float dt = (t1 - t0) / float(ST), t = t0 + dt * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))));
        float far = smoothstep(26000.0, 9000.0, t0); vec3 ld = normalize(uSun + vec3(0.0, 0.25, 0.0));
        vec3 amb = mix(uHor, zen, 0.35) * (0.5 + 0.35 * uDay) + 0.012;
        float hg = 0.75 + 0.9 * pow(s, 6.0) + 1.6 * pow(s, 40.0);
        if (far > 0.0) for (int i = 0; i < ST; i++) {
          vec3 p = cameraPosition + d * t; float h = (p.y - base) / th, a = dens(p, h, t0 < 5000.0 ? 1.0 : 0.0);
          if (a > 0.01) {
            float o = dens(p + ld * 70.0, h + 0.12 * ld.y, 0.0) + dens(p + ld * 190.0, h + 0.34 * ld.y, 0.0) * 1.5, st = storm(p.xz);
            float lit = exp(-o * 1.25) * 0.85 + 0.15 * exp(-o * 0.3);
            vec3 c = uSunCol * lit * hg * 1.02 * (1.0 - st * 0.72) + amb * (0.55 + 0.5 * h) * (1.0 - st * 0.5) + uFlash * vec3(0.6, 0.65, 0.85) * (0.3 + st);
            float ab = 1.0 - exp(-a * dt * 0.0085); L += c * ab * T; T *= 1.0 - ab; if (T < 0.03) break;
          }
          t += dt;
        }
        // the far ones sink into the haze
        float hz = exp(-t0 * 0.000085) * far; L = mix(uHor * (1.0 - T), L, hz * 0.85 + 0.1 * far); T = mix(1.0, T, far); L *= far;
      }
      col = (col + disc) * T + L;
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`;
  m.needsUpdate = true; SKY.mesh.renderOrder = 1000;

  // ---- the rain: quads that fall for ever inside a box carried along by the camera ----
  const n = 5600, g = new THREE.InstancedBufferGeometry(), at = new Float32Array(n * 4); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (let i = 0; i < n * 4; i++) at[i] = rnd(); g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(at, 4)); g.instanceCount = n;
  const u = WX.u = { uT: { value: 0 }, uK: { value: 0 }, uCol: { value: new THREE.Color() }, uLean: { value: new THREE.Vector2(0.12, 0.05) }, uHole: { value: 0.6 }, uVel: { value: new THREE.Vector3() } };
  WX.drops = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aSeed; uniform float uT, uK, uHole; uniform vec2 uLean; uniform vec3 uVel; varying float vA; varying vec2 vQ;
      void main() { vec3 B = vec3(25.0, 17.0, 25.0); float v = 9.0 + aSeed.w * 3.0; vec3 fall = vec3(uLean.x, -1.0, uLean.y) * v;
        vec3 p = aSeed.xyz * B + fall * uT; p = mod(p - cameraPosition, B) - B * 0.5 + cameraPosition;
        vec3 dir = normalize(fall - uVel), side = normalize(cross(dir, p - cameraPosition)); float D = distance(p.xz, cameraPosition.xz), w = 0.006 + D * 0.0011;
        vec3 q = p + side * position.x * w - dir * position.y * (0.42 + 0.018 * length(uVel));
        vA = step(aSeed.w, uK) * smoothstep(uHole, uHole + 0.8, D) * (1.0 - smoothstep(7.5, 12.5, D)); vQ = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); if (vA < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `uniform vec3 uCol; varying float vA; varying vec2 vQ; void main() { gl_FragColor = vec4(uCol, vA * 0.6 * (1.0 - vQ.x * vQ.x) * vQ.y * (1.6 - vQ.y));
      #include <colorspace_fragment>
      }` })); WX.drops.frustumCulled = false; WX.drops.visible = false; WX.drops.renderOrder = 40; scene.add(WX.drops);
  // splashes: rings that open where a drop lands
  const ring = new THREE.RingGeometry(0.6, 1, 14).rotateX(-Math.PI / 2); WX.rings = new THREE.InstancedMesh(ring, new THREE.MeshBasicMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.3, depthWrite: false }), 170); WX.rings.frustumCulled = false; WX.rings.visible = false; WX.rings.userData.dynamic = true; scene.add(WX.rings);
  WX.ring = Array.from({ length: 170 }, () => ({ x: 0, y: -99, z: 0, t: rnd() * 0.4, s: 0.1 }));
  // the curtains you see from outside: soft grey streaks under the storm
  WX.veil = new THREE.Mesh(new THREE.CylinderGeometry(WX.at.r1, WX.at.r1 * 0.88, 900, 48, 1, true).translate(0, 420, 0), new THREE.ShaderMaterial({ uniforms: { uT: u.uT, uN: { value: tex }, uCol: u.uCol, uA: { value: 0 } }, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vU; varying float vD; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vD = distance(w.xz, cameraPosition.xz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT, uA; uniform vec3 uCol; uniform sampler2D uN; varying vec2 vU; varying float vD; void main() { float a = texture2D(uN, vec2(vU.x * 9.0 + vU.y * 0.12, vU.y * 0.22 + uT * 0.035)).r, b = texture2D(uN, vec2(vU.x * 31.0 + vU.y * 0.3, vU.y * 0.3 + uT * 0.09)).g;
      gl_FragColor = vec4(uCol * 0.62, uA * smoothstep(0.25, 0.75, a) * (0.55 + 0.45 * b) * smoothstep(0.0, 0.12, vU.y) * smoothstep(1.0, 0.7, vU.y) * smoothstep(60.0, 500.0, vD));
      #include <colorspace_fragment>
      }` })); WX.veil.position.set(WX.at.x, 0, WX.at.z); WX.veil.renderOrder = 30; scene.add(WX.veil);
}
for (const m of [roadMat, TM.side, TM.plaza, TM.kerb]) if (m) WX.mats.push({ m, r: m.roughness, c: m.color.clone() });       // (what shines when it's wet)
const wetAt = (x, z) => 1 - smooth(WX.at.r0, WX.at.r1, Math.hypot(x - WX.at.x, z - WX.at.z));
const _wxC = new THREE.Color(), _wxM = new THREE.Matrix4(), _wxP = new THREE.Vector3();
function weatherSound(inside) {
  if (!audio) return; const { ctx, master } = audio, t = ctx.currentTime;
  if (!WX.snd) { if (WX.k < 0.02) return; const mk = (hz, q, type) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf(ctx); s.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(master); s.start(); return { f, g }; }; WX.snd = { hiss: mk(4200, 0.4, "bandpass"), low: mk(420, 0.5, "lowpass") }; }
  const k = WX.k * (0.6 + 0.4 * WX.rain); WX.snd.hiss.g.gain.setTargetAtTime(k * (inside ? 0.025 : 0.14), t, 0.4); WX.snd.low.g.gain.setTargetAtTime(k * (inside ? 0.2 : 0.09), t, 0.4);
}
function thunder(far) {
  if (!audio) return; const { ctx, master } = audio, t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), v = 0.75 / (1 + far * 0.0012), L = 3 + far * 0.0012;
  s.buffer = noiseBuf(ctx); s.loop = true; f.type = "lowpass"; f.frequency.setValueAtTime(far < 500 ? 1600 : 340, t); f.frequency.exponentialRampToValueAtTime(70, t + L * 0.8); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (far < 500 ? 0.03 : 0.35)); for (let i = 1; i < 7; i++) g.gain.linearRampToValueAtTime(v * (1 - i / 7) * (0.35 + Math.random() * 0.7) + 0.0001, t + L * i / 7); g.gain.linearRampToValueAtTime(0.0001, t + L);
  s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + L + 0.1);
}
WX.update = (dt, t) => {
  const c = camera.position, f = P.active ? playerPos() : controls.target, day = smooth(-0.12, 0.3, Math.sin(((dayHour - 6) / 12) * Math.PI)), under = !!P.under, k0 = under ? 0 : wetAt(c.x, c.z) * (1 - smooth(500, 700, c.y));
  WX.k += (k0 - WX.k) * Math.min(1, dt * 1.2); if (WX.k < 0.003) WX.k = 0; const k = WX.k; WX.rain = 0.72 + 0.2 * Math.sin(t * 0.05) + 0.08 * Math.sin(t * 0.31);
  SKY.u.uWind.value.addScaledVector(WX.wind, dt); SKY.u.uCov.value = 0.5 + 0.07 * Math.sin(t * 0.004); SKY.u.uDay.value = day;
  // lightning: two or three flickers, and the thunder comes after it at the speed of sound
  WX.flash *= Math.exp(-dt * 9); if ((WX.boltT -= dt) < 0) { if (WX.more > 0) { WX.more--; WX.boltT = 0.06 + Math.random() * 0.1; } else { WX.boltT = 9 + Math.random() * 22; WX.more = 1 + Math.floor(Math.random() * 2); if (k > 0.05) { const d = 250 + Math.random() * 1900; WX.thunder.push({ t: d / 340, d }); } } if (WX.more >= 0 && WX.boltT < 1) WX.flash = 0.6 + Math.random() * 0.6; }
  for (let i = WX.thunder.length - 1; i >= 0; i--) if ((WX.thunder[i].t -= dt) < 0) thunder(WX.thunder.splice(i, 1)[0].d);
  SKY.u.uFlash.value = WX.flash;
  WX.u.uCol.value.setRGB(0.72, 0.78, 0.84).multiplyScalar(0.1 + 0.75 * day + WX.flash * 0.6); const veil = Math.hypot(c.x - WX.at.x, c.z - WX.at.z) - WX.at.r1; WX.veil.visible = veil < 2600 && !under; WX.veil.material.uniforms.uA.value = 0.5 * (1 - k) * smooth(2600, 1500, veil); WX.u.uT.value = t % 3600;
  // a cloud passing over the sun takes some of its light
  if (!under && day > 0.05) { const q = 0.5 + 0.5 * Math.sin(t * 0.021 + c.x * 0.0011) * Math.sin(t * 0.013 + c.z * 0.0009 + 1); sun.intensity *= 1 - 0.28 * smooth(0.55, 0.85, q) * (1 - k); }
  const inside = !!(P.vhome || (P.active && onFootNow() && currentRoom(f))); if (k > 0 || WX.snd) weatherSound(inside || (P.vehicle && P.cockpit));
  const wet = Math.round(k * 20) / 20; if (wet !== WX.wetSet) { WX.wetSet = wet; for (const m of WX.mats) { m.m.roughness = m.r + (0.3 - m.r) * wet; m.m.color.copy(m.c).multiplyScalar(1 - 0.38 * wet); } }
  WX.drops.visible = k > 0.02; WX.rings.visible = k > 0.1 && !inside; if (!k) return;
  sun.intensity *= 1 - 0.78 * k; hemi.intensity = hemi.intensity * (1 - 0.22 * k) + WX.flash * 1.6 * k;
  _wxC.setRGB(0.45, 0.5, 0.54).multiplyScalar(0.05 + 0.75 * day + WX.flash * 0.25); scene.background.lerp(_wxC, k * 0.82); scene.fog.color.copy(scene.background); scene.fog.near += (25 - scene.fog.near) * k * 0.9; scene.fog.far += (760 - scene.fog.far) * k * 0.9;
  WX.u.uK.value = k * WX.rain; WX.u.uHole.value = inside ? 6.5 : P.cockpit ? 1.7 : 0.5; const v = P.vehicle?.drive; if (v) WX.u.uVel.value.set(Math.sin(v.yaw) * v.speed, 0, Math.cos(v.yaw) * v.speed); else WX.u.uVel.value.set(0, 0, 0);
  if (WX.rings.visible) { WX.ring.forEach((r, i) => { r.t -= dt; if (r.t < 0) { const a = Math.random() * 6.283, d = 1 + Math.sqrt(Math.random()) * 15, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; r.x = x; r.z = z; r.y = Math.max(terrainHeight(x, z), deckY(x, z, f.y)) + 0.14; r.t = r.T = 0.22 + Math.random() * 0.2; r.s = 0.05 + Math.random() * 0.07; } const q = 1 - r.t / (r.T || 1), s = r.s * (0.3 + q) * (q < 0.92 ? 1 : 0); WX.rings.setMatrixAt(i, _wxM.makeScale(s, 1, s).setPosition(_wxP.set(r.x, r.y, r.z))); }); WX.rings.instanceMatrix.needsUpdate = true; WX.rings.material.color.copy(WX.u.uCol.value); }
  if (P.active && k > 0.5) firstVisit("rain", "🌧️ Rainwood. It never stops raining here: the roads are slippery.");
};
/* ==== WEATHER END ==== */
