/* ==== GUNFX START ==== */
/* Fire, smoke, sparks, tracers, cases, bullet holes, blasts and their sounds (made from tools/guns/fx.js: don't edit it here).
   Every particle is a camera-facing card or a streak in one instanced mesh (FX.mesh), drawn back to front from one noise
   atlas made at startup, blended so fire adds light and smoke covers. puff() and boom() are the old names everything calls. */
const FX = (() => {
  const N = 1100, live = [], pool = [], TX = 4, SZ = 128, W = TX * SZ;
  // the atlas: 0-3 smoke, 4-6 fire, 7 muzzle star, 8 a jet of flame, 9 a glow, 10 a streak, 11 a shock ring, 12-13 clods and splinters, 14 a bullet hole, 15 scorched ground
  const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, vn2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };
  const fb = (x, y) => vn2(x, y) * 0.53 + vn2(x * 2.1, y * 2.1) * 0.27 + vn2(x * 4.3, y * 4.3) * 0.13 + vn2(x * 8.7, y * 8.7) * 0.07, st = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const data = new Uint8Array(W * W * 4);
  for (let t = 0; t < 16; t++) for (let j = 0; j < SZ; j++) for (let i = 0; i < SZ; i++) {
    const u = (i + 0.5) / SZ * 2 - 1, v = (j + 0.5) / SZ * 2 - 1, r = Math.hypot(u, v), a = Math.atan2(v, u), q = t * 17.3; let L = 1, A = 0;
    if (t < 4) { const n = fb(u * 2.4 + q, v * 2.4), m = fb(u * 5 - q, v * 5 + 9); A = st(1, 0.25, r + (n - 0.5) * 1.1) * (0.55 + 0.45 * m); L = 0.55 + 0.75 * fb(u * 3 + q + 0.12, v * 3 - 0.2) + v * 0.12; }
    else if (t < 7) { const n = fb(u * 2.8 + q, v * 2.8 + q), m = Math.abs(fb(u * 4.5 + q, v * 4.5) - 0.5) * 2; A = st(0.98, 0.3, r + (n - 0.5) * 1.3); L = Math.max(0.12, (1 - m * 1.3) * 1.15 - r * 0.25); }
    else if (t === 7) { const n = 5, k = Math.abs(Math.cos(a * n / 2 + 0.6 + 0.5 * Math.sin(a * 3))), e = 0.24 + 0.68 * k ** 5 * (0.55 + 0.6 * vn2(a * 2 + 9, 3)); A = st(e, e * 0.25, r) + st(0.5, 0, r) * 0.6; L = 0.5 + st(0.6, 0, r); }
    else if (t === 8) { const x = (u + 1) / 2, w = 0.5 * Math.sin(Math.min(1, x * 1.35 + 0.12) * Math.PI) ** 0.8 * (1 - x * 0.35), n = fb(x * 4, v * 5); A = st(1, 0.1, Math.abs(v) / Math.max(0.02, w) + (n - 0.5) * 1.1) * st(1, 0.55, x) * st(0, 0.03, x); L = 0.45 + st(1, 0, Math.abs(v) / Math.max(0.02, w)) * (1 - x * 0.6); }
    else if (t === 9) A = Math.max(0, 1 - r) ** 2.2;
    else if (t === 10) { const x = (u + 1) / 2; A = Math.max(0, 1 - Math.abs(v)) ** 2 * x ** 1.4 * st(1, 0.96, x); L = 0.6 + 0.4 * x; }
    else if (t === 11) A = st(0.68, 0.86, r) * st(1, 0.9, r) * (0.5 + 0.5 * fb(a * 3, r * 4));
    else if (t < 14) { for (let k = 0; k < 9; k++) { const x = (h2(k, t) - 0.5) * 1.5, y = (h2(k + 40, t) - 0.5) * 1.5, z = 0.05 + 0.12 * h2(k + 80, t); if (Math.hypot(u - x, (v - y) * (t === 13 ? 2.5 : 1.2)) < z * (0.7 + 0.6 * vn2(u * 9, v * 9))) A = 1; } L = 0.6 + 0.6 * vn2(u * 8, v * 8); }
    else if (t === 14) { const n = vn2(a * 2.4 + 9, 2) * 0.16, m = vn2(Math.cos(a) * 5, Math.sin(a) * 5 + 7); L = r < 0.2 + n * 0.4 ? 0.02 : r < 0.34 + n ? 0.62 : 0.3; A = Math.max(st(0.4 + n, 0.3 + n, r), st(0.95, 0.3, r) * 0.55 * m); }
    else { const n = fb(u * 3 + 4, v * 3), k = 0.75 + 0.35 * vn2(a * 4 + 20, 1); L = 0.12 + n * 0.12; A = st(k, k * 0.2, r + (n - 0.5) * 0.5) * 0.85; }
    const o = ((Math.floor(t / TX) * SZ + j) * W + (t % TX) * SZ + i) * 4; data[o] = data[o + 1] = data[o + 2] = Math.max(0, Math.min(255, L * 170)); data[o + 3] = Math.max(0, Math.min(255, A * 255)) * (i && j && i < SZ - 1 && j < SZ - 1 ? 1 : 0);
  }
  const map = new THREE.DataTexture(data, W, W); map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  const geo = new THREE.InstancedBufferGeometry(), at4 = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
  geo.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const iP = at4(4), iC = at4(4), iA = at4(4), iT = at4(2); geo.setAttribute("iP", iP); geo.setAttribute("iC", iC); geo.setAttribute("iA", iA); geo.setAttribute("iT", iT); geo.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null }, uL: { value: 1 } }]),
    vertexShader: `attribute vec4 iP, iC, iA; attribute vec2 iT; varying vec4 vC; varying vec2 vU; varying float vAdd;
#include <fog_pars_vertex>
void main() { vec4 mvPosition; float L = length(iA.xyz); vC = iC; vAdd = iT.y; vec2 q = position.xy;
  if (L > 0.0) { vec3 a = (viewMatrix * vec4(iP.xyz, 1.0)).xyz, d = (viewMatrix * vec4(iA.xyz / L, 0.0)).xyz, s = normalize(cross(d, a) + vec3(1e-6)); mvPosition = vec4(a + d * L * q.x + s * iP.w * q.y, 1.0); }
  else { float c = cos(iA.w), n = sin(iA.w); mvPosition = viewMatrix * vec4(iP.xyz, 1.0); mvPosition.xy += mat2(c, n, -n, c) * q * iP.w; }
  vU = (vec2(mod(iT.x, 4.0), floor(iT.x / 4.0)) + q + 0.5) / 4.0; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform sampler2D map; uniform float uL; varying vec4 vC; varying vec2 vU; varying float vAdd;
#include <common>
#include <fog_pars_fragment>
void main() { vec4 t = texture2D(map, vU); float a = t.a * vC.a, g = t.r * 1.5; if (a < 0.004) discard; vec3 c = vC.rgb * g; if (vAdd > 0.5) c = c * c * 0.35 + c + vC.rgb * smoothstep(0.75, 1.4, g) * 0.5; else c *= uL;
#ifdef USE_FOG
  float f = smoothstep(fogNear, fogFar, vFogDepth); if (vAdd > 0.5) a *= 1.0 - f; else c = mix(c, fogColor, f);
#endif
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - vAdd)); }` });
  mat.uniforms.map.value = map;
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.name = "fx"; scene.add(mesh);
  // spent cases
  const NC = 40, caseM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.034, 8), new THREE.MeshStandardMaterial({ color: 0xd2a048, metalness: 1, roughness: 0.28, envMap: ENV }), NC), cases = []; caseM.frustumCulled = false; caseM.count = 0; scene.add(caseM);
  // holes and scorch marks
  const decal = (n, tile) => { const g = new THREE.PlaneGeometry(1, 1), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (tile % 4 + uv.getX(i)) / 4, (Math.floor(tile / 4) + uv.getY(i)) / 4); const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), n); m.frustumCulled = false; m.count = 0; m.userData.next = 0; scene.add(m); return m; };
  const holes = decal(140, 14), scorch = decal(24, 15), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _z = V(0, 0, 1), _s = V(1, 1, 1), _v = V(0, 0, 0), _o = V(0, 0, 0);
  function mark(M, at, n, size) { const i = M.userData.next++ % M.instanceMatrix.count; _q.setFromUnitVectors(_z, n).multiply(_q2.setFromAxisAngle(_z, Math.random() * 6.28)); M.setMatrixAt(i, _m.compose(_v.copy(at).addScaledVector(n, 0.012), _q, _s.setScalar(size))); M.count = Math.max(M.count, i + 1); M.instanceMatrix.needsUpdate = true; }
  const rnd = (a, b) => a + Math.random() * (b - a), col = c => { const q = new THREE.Color(c); return [q.r, q.g, q.b]; };
  const HOT = [1.0, 0.86, 0.6], ORG = [1, 0.42, 0.09], RED = [0.55, 0.09, 0.02], SMK = [0.42, 0.41, 0.4], DRK = [0.09, 0.085, 0.08];
  // one particle: o = { s0, s1 (size), life, tile, add, c0, c1 (colour), a (opacity), drag, g (gravity), len (a streak this long), wait }
  function add(at, v, o) { const p = pool.pop() ?? { p: V(0, 0, 0), v: V(0, 0, 0) }; p.p.copy(at); v ? p.v.copy(v) : p.v.set(0, 0, 0); p.t = -(o.wait ?? 0); p.o = o; p.rot = Math.random() * 6.28; p.spin = rnd(-0.6, 0.6); if (live.length >= N - 60) pool.push(live.shift()); live.push(p); return p; }
  const dirV = (d, sp, spread, up = 0) => V(d.x * sp + rnd(-1, 1) * spread, d.y * sp + rnd(-1, 1) * spread + up, d.z * sp + rnd(-1, 1) * spread);
  const smoke = (at, v, s0, s1, life, a, c = SMK, wait = 0) => add(at, v, { s0, s1, life, tile: Math.floor(Math.random() * 4), add: 0, c0: c, a, drag: 1.6, rise: 0.35, wait });
  const spark = (at, v, len = 0.05, life = 0.35, c = HOT) => add(at, v, { s0: 0.016, s1: 0.006, life, tile: 10, add: 1, c0: c, c1: ORG, a: 1, drag: 1.2, g: 9, len });
  let flashK = 7, shake = 0; const flash = (at, k, c, fade = 7) => { if (k < milFlash.intensity * 0.7) return; milFlash.position.copy(at); milFlash.intensity = k; milFlash.color.setHex(c); flashK = fade; };
  // size of the flash, smoke, tint
  const MZ = { pistol: [0.34, 1], smg: [0.4, 0.7], rifle: [0.55, 0.8], shotgun: [0.85, 2], mg: [0.75, 1], sniper: [0.95, 1.8], rpg: [1.1, 3], cannon: [3, 4] };
  function muzzle(from, d, kind = "rifle", { quiet = 0, tint = null } = {}) {
    let [s, k] = MZ[kind] ?? MZ.rifle; if (quiet) s *= 0.3; s *= rnd(0.8, 1.2); const c = tint ? col(tint) : HOT, w = tint ? c : ORG, f = _o.copy(from).addScaledVector(d, s * 0.1).clone();
    add(f, null, { s0: s * 0.95, s1: s * 1.15, life: 0.045, tile: 7, add: 1, c0: c, c1: w, a: 1 });
    for (let i = 0; i < 2; i++) add(from, null, { s0: s * 0.42, s1: s * 0.5, life: 0.05, tile: 8, add: 1, c0: c, c1: w, a: 1, ax: dirV(d, s * rnd(1.2, 1.7), s * 0.09), fwd: 1 });
    if (!quiet && kind !== "pistol") for (const q of [1, -1]) add(from, null, { s0: s * 0.2, s1: s * 0.25, life: 0.04, tile: 8, add: 1, c0: c, c1: w, a: 0.8, ax: V(d.x * 0.25 * s - d.z * q * s * 0.55, d.y * 0.25 * s + s * 0.12, d.z * 0.25 * s + d.x * q * s * 0.55), fwd: 1 });
    add(f, null, { s0: s * 2.6, s1: s * 2.2, life: 0.06, tile: 9, add: 1, c0: w, a: 0.4 }); flash(f, quiet ? 4 : 10 + s * 22, tint ?? 0xffb060, 26);
    for (let i = 0; i < 1 + k; i++) smoke(f, dirV(d, rnd(1, 3.2) * (0.6 + s), 0.25, 0.15), 0.07 + s * 0.1, 0.4 + s * 0.7, rnd(0.5, 1.2), 0.17, SMK, 0.02); if (!quiet) for (let i = 0; i < 2 + k * 2; i++) spark(f, dirV(d, rnd(8, 22), 3), 0.018, rnd(0.08, 0.2));
  }
  // where a bullet lands: on "metal", "stone" (walls), "dirt" or "flesh"; n is the surface's normal
  function impact(at, n, surf, r = 1) {
    const far = camera.position.distanceTo(at); if (far > 260) return;
    if (surf === "flesh") { for (let i = 0; i < 5; i++) add(at, dirV(n, rnd(0.5, 2.5), 0.9, 0.4), { s0: 0.06, s1: rnd(0.2, 0.42), life: rnd(0.25, 0.5), tile: i % 4, add: 0, c0: [0.3, 0.012, 0.012], a: 0.6, drag: 3, g: 4 }); for (let i = 0; i < 6; i++) add(at, dirV(n, rnd(1, 4), 1.4, 1), { s0: 0.03, s1: 0.02, life: 0.5, tile: 12, add: 0, c0: [0.25, 0.01, 0.01], a: 1, g: 9.8 }); return; }
    if (surf === "metal") { for (let i = 0; i < 12 * r; i++) spark(at, dirV(n, rnd(2, 9), 3.6, 1), 0.03, rnd(0.15, 0.55)); add(at, null, { s0: 0.32 * r, s1: 0.1, life: 0.07, tile: 7, add: 1, c0: HOT, a: 1 }); smoke(at, dirV(n, 0.6, 0.2), 0.06, 0.4, 0.6, 0.25); return; }
    const c = surf === "stone" ? [0.5, 0.47, 0.43] : [0.3, 0.23, 0.15];
    for (let i = 0; i < 5; i++) smoke(at, dirV(n, rnd(0.6, 3.4), 0.5), 0.08, rnd(0.35, 0.85) * r, rnd(0.5, 1.1), 0.42, c); for (let i = 0; i < 4; i++) add(at, dirV(n, rnd(2, 5), 1.2, 1), { s0: rnd(0.08, 0.16), s1: 0.1, life: rnd(0.4, 0.8), tile: 12 + i % 2, add: 0, c0: c.map(x => x * 0.7), a: 1, g: 9.8 });
    if (surf === "stone") { for (let i = 0; i < 3; i++) spark(at, dirV(n, rnd(2, 7), 2), 0.02, 0.2); mark(holes, at, n, rnd(0.09, 0.14) * r); }
  }
  // an explosion about `s` metres across the fireball's middle
  function blast(at, s) {
    const far = camera.position.distanceTo(at), q = far > 350 ? 0.4 : 1, g = undergroundAt(at.x, at.y, at.z) ? -1e9 : terrainHeight(at.x, at.z), low = at.y - g < s * 0.8, up = V(0, 1, 0);
    add(at, null, { s0: s * 3, s1: s * 4, life: 0.16, tile: 9, add: 1, c0: ORG, a: 0.7 }); add(at, null, { s0: s * 1.4, s1: s * 2.4, life: 0.1, tile: 7, add: 1, c0: HOT, a: 1 });
    for (let i = 0; i < (9 + s * 3) * q; i++) { const v = dirV(up, s * rnd(0.2, 1), s * 2.1), p = _v.copy(at).addScaledVector(v, 0.05); add(p, v, { s0: s * 0.45, s1: s * rnd(1.1, 1.9), life: rnd(0.35, 0.85), tile: 4 + i % 3, add: 1, c0: [1, 0.55, 0.17], c1: i % 3 ? [0.8, 0.2, 0.03] : RED, a: 0.5, drag: 3, rise: 1.6 }); }
    for (let i = 0; i < (8 + s * 3) * q; i++) smoke(at, dirV(up, s * rnd(0.3, 1.6), s * 1.2), s * 0.5, s * rnd(1.8, 3.2), rnd(2, 4.6), 0.62, i % 3 ? DRK : SMK, rnd(0.05, 0.3)).o.rise = 1.1;
    for (let i = 0; i < (16 + s * 7) * q; i++) spark(at, dirV(up, rnd(1, 7) * Math.sqrt(s), 7 * Math.sqrt(s)), 0.045, rnd(0.4, 1.2)).o.s0 = 0.03 + s * 0.008;
    if (low) { const p = V(at.x, g + 0.15, at.z), n = up; for (let i = 0; i < 14 * q; i++) { const a = i / 14 * 6.28; smoke(p, V(Math.cos(a) * s * rnd(3, 5), rnd(0.2, 1), Math.sin(a) * s * rnd(3, 5)), s * 0.4, s * rnd(1.1, 1.8), rnd(0.8, 1.8), 0.4, [0.36, 0.3, 0.22]).o.drag = 2.8; } for (let i = 0; i < 12 * q; i++) add(p, dirV(n, rnd(4, 9) * Math.sqrt(s * 0.6), 3), { s0: rnd(0.15, 0.5) * Math.sqrt(s), s1: 0.3, life: rnd(0.8, 1.6), tile: 12 + i % 2, add: 0, c0: [0.14, 0.11, 0.08], a: 1, g: 9.8 }); if (s >= 2) { const e = 1.5, nx = terrainHeight(at.x - e, at.z) - terrainHeight(at.x + e, at.z), nz = terrainHeight(at.x, at.z - e) - terrainHeight(at.x, at.z + e); mark(scorch, V(at.x, g + 0.03, at.z), V(nx, 2 * e, nz).normalize(), s * 2.2); } }
    flash(V(at.x, at.y + 1.5, at.z), 120 * s, 0xffa040, 6); shake = Math.min(1.4, shake + s * 0.5 / (1 + far * 0.045));
  }
  function eject(at, right, kind) { const c = cases.length >= NC ? cases.shift() : { p: V(0, 0, 0), v: V(0, 0, 0) }; c.p.copy(at); c.v.set(right.x * rnd(1.8, 2.8) + PL.vel.x, rnd(1.6, 2.6), right.z * rnd(1.8, 2.8) + PL.vel.z); c.r = [rnd(0, 6), rnd(0, 6)]; c.w = rnd(14, 30); c.t = 0; c.b = 0; c.k = { shotgun: 1.9, sniper: 1.7, rifle: 1.15 }[kind] ?? 0.8; c.f = groundUnder(at.x, at.y, at.z); cases.push(c); }
  function update(dt) {
    milFlash.intensity *= Math.exp(-dt * flashK); if (milFlash.intensity < 0.05) milFlash.intensity = 0; shake *= Math.exp(-dt * 5);
    for (let i = live.length - 1; i >= 0; i--) { const p = live[i], o = p.o; p.t += dt; if (p.t >= o.life) { pool.push(p); live.splice(i, 1); continue; } if (p.t < 0) continue; if (o.g) p.v.y -= o.g * dt; if (o.rise) p.v.y += o.rise * dt; if (o.drag) p.v.multiplyScalar(Math.exp(-dt * o.drag)); p.p.addScaledVector(p.v, dt); p.rot += p.spin * dt; }
    for (let i = cases.length - 1; i >= 0; i--) { const c = cases[i]; if ((c.t += dt) > 9) { cases.splice(i, 1); continue; } if (c.b > 2) continue; c.v.y -= 9.8 * dt; c.p.addScaledVector(c.v, dt); c.r[0] += c.w * dt; if (c.p.y < c.f + 0.008) { c.p.y = c.f + 0.008; c.v.set(c.v.x * 0.45, -c.v.y * 0.35, c.v.z * 0.45); c.w *= 0.5; if (++c.b < 3) tick(c.p, rnd(3800, 5600), 0.03); else c.r[0] = Math.PI / 2; } }
    ARMS.light(mat.uniforms.uL.value = Math.max(0.12, Math.min(1, (hemi.intensity - 0.1) / 0.75)));
  }
  // fill the buffers: far ones first, then the tracers of every round in flight
  const _e = new THREE.Euler(), ord = []; let n = 0;
  const put = (x, y, z, s, r, g, b, a, ax, ay, az, rot, tile, ad) => { if (n >= N) return; iP.setXYZW(n, x, y, z, s); iC.setXYZW(n, r, g, b, a); iA.setXYZW(n, ax, ay, az, rot); iT.setXY(n++, tile, ad); };
  function draw() {
    n = 0; const c = camera.position; ord.length = 0; for (const p of live) if (p.t >= 0) { p.d = p.p.distanceToSquared(c); ord.push(p); } ord.sort((a, b) => b.d - a.d);
    for (const p of ord) { const o = p.o, k = p.t / o.life, e = 1 - (1 - k) ** 2, s = o.s0 + (o.s1 - o.s0) * e, a = o.a * (o.add ? 1 - k * k : Math.min(1, k * 9 + 0.25) * (1 - k) ** 0.8), c0 = o.c0, c1 = o.c1 ?? c0; let x = 0, y = 0, z = 0; if (o.ax) { x = o.ax.x; y = o.ax.y; z = o.ax.z; } else if (o.len) { x = p.v.x * o.len; y = p.v.y * o.len; z = p.v.z * o.len; } const f = o.fwd ? 0.5 : 0; put(p.p.x + x * f, p.p.y + y * f, p.p.z + z * f, s, c0[0] + (c1[0] - c0[0]) * k, c0[1] + (c1[1] - c0[1]) * k, c0[2] + (c1[2] - c0[2]) * k, a, x, y, z, p.rot, o.tile, o.add); }
    for (const s of milShots) { const p = s.m.position, v = s.vel, sp = v.length(), d = p.distanceTo(c), big = s.boom >= 1.2;
      if (s.trail) { const q = (s.m.scale.x || 1) * rnd(0.8, 1.2); put(p.x - v.x / sp * 0.7 * q, p.y - v.y / sp * 0.7 * q, p.z - v.z / sp * 0.7 * q, 0.4 * q, ...HOT, 1, -v.x / sp * 1.6 * q, -v.y / sp * 1.6 * q, -v.z / sp * 1.6 * q, 0, 8, 1); put(p.x, p.y, p.z, 2.4 * q, ...ORG, 0.5, 0, 0, 0, 0, 9, 1); continue; }
      if (s.bomb) continue; const L = Math.min(sp * s.t, big ? 14 : 4 + sp * 0.012), w = Math.max(big ? 0.2 : 0.022, d * (big ? 0.004 : 0.0011)); if (L < 0.3) continue; const x = v.x / sp, y = v.y / sp, z = v.z / sp; put(p.x - x * L / 2, p.y - y * L / 2, p.z - z * L / 2, w * 3.2, ...ORG, 0.4, x * L, y * L, z * L, 0, 10, 1); put(p.x - x * L / 2, p.y - y * L / 2, p.z - z * L / 2, w, 1, 0.88, 0.66, 1, x * L, y * L, z * L, 0, 10, 1); if (big) put(p.x, p.y, p.z, 1.6, ...ORG, 0.8, 0, 0, 0, 0, 9, 1); }
    geo.instanceCount = n; mesh.visible = n > 0; for (const a of [iP, iC, iA, iT]) a.needsUpdate = true;
    caseM.count = cases.length; caseM.visible = cases.length > 0; for (let i = 0; i < cases.length; i++) { const q = cases[i]; caseM.setMatrixAt(i, _m.compose(q.p, _q.setFromEuler(_e.set(q.r[0], q.r[1], 0, "YXZ")), _s.setScalar(q.k))); } if (cases.length) caseM.instanceMatrix.needsUpdate = true;
  }
  function clear() { while (live.length) pool.push(live.pop()); cases.length = 0; for (const m of [holes, scorch]) { m.count = 0; m.userData.next = 0; } shake = 0; }
  /* ---- the sound of a shot: a sharp crack, a body that drops in pitch, a low thump and the echo rolling off the hills ---- */
  function burst(at, type, f0, f1, dur, vol, delay = 0, Q = 0.7) { if (!audio) return; const D = camera.position.distanceTo(at), g0 = vol / (1 + D * 0.022); if (g0 < 0.006) return; const { ctx, master } = audio, t = ctx.currentTime + delay + Math.min(1.2, D / 343), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), air = Math.max(700, 18000 / (1 + D * 0.03)); s.buffer = noiseBuf(ctx); f.type = type; f.Q.value = Q; f.frequency.setValueAtTime(Math.min(air, f0), t); f.frequency.exponentialRampToValueAtTime(Math.min(air, f1), t + dur); g.gain.setValueAtTime(g0, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
  function thump(at, f0, f1, dur, vol, delay = 0, type = "sine") { if (!audio) return; const D = camera.position.distanceTo(at), g0 = vol / (1 + D * 0.03); if (g0 < 0.006) return; const { ctx, master } = audio, t = ctx.currentTime + delay + Math.min(1.2, D / 343), o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(g0, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02); }
  const tick = (at, f, vol, delay = 0) => thump(at, f, f * 0.94, 0.07, vol, delay, "triangle"), clack = (at, delay, vol = 0.12) => { burst(at, "bandpass", 2600, 1500, 0.035, vol, delay, 3); burst(at, "bandpass", 900, 600, 0.05, vol * 0.8, delay + 0.012, 4); };
  const SND = { pistol: [0.34, 5200, 0.09, 190, 0.3], smg: [0.27, 6000, 0.07, 210, 0.22], rifle: [0.42, 4600, 0.11, 160, 0.5], shotgun: [0.6, 2600, 0.2, 105, 0.7], mg: [0.46, 3400, 0.12, 125, 0.55], sniper: [0.75, 3800, 0.18, 95, 1.3] };
  function shot(at, kind = "rifle", quiet = 0) {
    if (!audio) return;
    if (kind === "rpg") { burst(at, "lowpass", 1800, 220, 0.5, 0.7); burst(at, "bandpass", 700, 2400, 1.1, 0.35, 0.05); thump(at, 90, 34, 0.35, 0.6); return; }
    const [v, f, d, lo, tail] = SND[kind] ?? SND.rifle, r = rnd(0.94, 1.06);
    if (quiet) { burst(at, "bandpass", 1500 * r, 420, 0.1, v * 0.55, 0, 1.2); thump(at, 170, 60, 0.07, v * 0.4); clack(at, 0.03, 0.07); return; }
    burst(at, "highpass", 2400, 1500, 0.03, v * 0.9); burst(at, "lowpass", f * r, 320, d, v * 1.25); thump(at, lo * r, 42, d * 1.1, v * 1.1); burst(at, "lowpass", 900, 130, tail, v * 0.3, 0.04); burst(at, "bandpass", 520, 260, tail * 1.5, v * 0.1, 0.16);
  }
  return { mesh, live, cases, holes, scorch, add, muzzle, impact, blast, eject, update, draw, clear, shot, clack, burst, smoke, hit: { n: V(0, 1, 0), s: "dirt" }, get shake() { return shake; }, set shake(v) { shake = v; }, col };
})();
// a puff of something: bright warm colours are fire, the rest smoke or dust (vehicles, animals, the club and the wrecks all use it)
function puff(at, color, s, life, vel = null, grow = 2, op = 0.9) {
  const c = FX.col(color), hot = c[0] > 0.8 && c[2] < c[0] * 0.55;
  FX.add(at, vel, { s0: s * 1.1, s1: s * (0.7 + grow), life, tile: hot ? 4 + Math.floor(Math.random() * 3) : Math.floor(Math.random() * 4), add: hot ? 1 : 0, c0: hot ? [1, 0.8, 0.5] : c, c1: hot ? c : undefined, a: op * 0.8, drag: 1.8 });
}
// a hit or a blast: under 1 it's a round landing (FX.hit says on what), 1 the back-blast of a launch or a gun, more a real explosion
function boom(at, size, hurt = true) {
  if (hurt && size >= 1.2) glassBlast(at, size);
  if (size < 1) { FX.impact(at, FX.hit.n, FX.hit.s, 0.8 + size * 0.6); FX.burst(at, "bandpass", FX.hit.s === "metal" ? 3200 : 1400, 500, 0.07, 0.12, 0, FX.hit.s === "metal" ? 5 : 1); }
  else { FX.blast(at, size); bang(at, Math.min(2.5, size * 0.5), 0.5 + size * 0.15); if (size >= 2) { FX.burst(at, "highpass", 1800, 900, 0.08, 0.5); FX.burst(at, "lowpass", 380, 45, 1.6 + size * 0.25, 0.7, 0.06); } }
  for (const t of milTargets) if (!t.down && t.g.position.distanceTo(at) < t.r + size * 1.5) hitTarget(t);
  if (hurt) blastDamage(at, size);
}
/* ==== GUNFX END ==== */
