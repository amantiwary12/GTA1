/* ==== AQUA START ==== (made from tools/cine by install.mjs: don't edit it in the page)
   All the water in the world. AQUA.dress(material, { flow, ripple, size }) gives a water material: ripples that run with the current (a flow
   map: attribute aFlow = the current's x and z in m/s, foam 0..1, depth in m), foam that is carried along, and what the water mirrors: the scene
   drawn once more, upside down, for the one stretch of water you're looking at (AQUA.update), the sky's colours everywhere else. */
const AQUA = { mats: new Set(), meshes: [], bodies: [], body: null, rt: null, cam: new THREE.PerspectiveCamera(), n: 0, seen: false, last: -99,
  LV: { ultralow: null, low: null, lite: { div: 4, every: 4, px: 7 }, medium: { div: 3, every: 3, px: 5 }, high: { div: 2, every: 2, px: 4 }, ultra: { div: 1.4, every: 1, px: 2.5 } },
  u: { uAqT: { value: 0 }, tAq: { value: null }, tAqR: { value: null }, uAqM: { value: new THREE.Matrix4() }, uAqR: { value: new THREE.Vector3(0, -999, 1) }, uAqH: { value: new THREE.Color(0.6, 0.75, 0.9) }, uAqZ: { value: new THREE.Color(0.3, 0.5, 0.8) } } };
{
  // ripples (their slope in r and g, their height in b) and foam cells (a), tiling
  const N = 128, d = new Uint8Array(N * N * 4), H = new Float32Array(N * N), W = [], T = Math.PI * 2 / N; let q = 7; const rn = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 22; i++) { const a = rn() * 6.283, k = 1.5 + i * 0.62; W.push([Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), rn() * 6.283, 1 / (0.8 + k * 0.55)]); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let h = 0; for (const w of W) h += (1 - Math.abs(Math.sin((w[0] * i + w[1] * j) * T * 0.5 * 2 + w[2])) * 1.6) * w[3]; H[j * N + i] = h; }
  const C = Array.from({ length: 46 }, () => [rn() * N, rn() * N]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = (a, b) => H[((b + N) % N) * N + (a + N) % N], k = (j * N + i) * 4; d[k] = Math.max(0, Math.min(255, 128 + (h(i - 1, j) - h(i + 1, j)) * 150)); d[k + 1] = Math.max(0, Math.min(255, 128 + (h(i, j - 1) - h(i, j + 1)) * 150)); d[k + 2] = Math.max(0, Math.min(255, 128 + h(i, j) * 40));
    let a = 1e9, b = 1e9; for (const c of C) { let x = Math.abs(c[0] - i), y = Math.abs(c[1] - j); if (x > N / 2) x = N - x; if (y > N / 2) y = N - y; const s = x * x + y * y; if (s < a) { b = a; a = s; } else if (s < b) b = s; } d[k + 3] = Math.max(0, Math.min(255, 255 - (Math.sqrt(b) - Math.sqrt(a)) * 34)); }
  const t = AQUA.u.tAq.value = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; AQUA.u.tAqR.value = t;
}
AQUA.dress = function (mat, o = {}) {
  if (AQUA.mats.has(mat)) return mat; AQUA.mats.add(mat); const old = mat.onBeforeCompile, key = mat.customProgramCacheKey, { flow = false, ripple = 0.3, size = 1, foam = 1, mirror = 1 } = o; mat.normalMap = null;
  mat.onBeforeCompile = function (sh, r) {
    old?.call(mat, sh, r); Object.assign(sh.uniforms, AQUA.u);
    sh.vertexShader = `varying vec3 vAq;\n${flow ? "attribute vec4 aFlow; attribute vec3 aRun; varying vec4 vAqF; varying vec3 vAqG;\nuniform float uAqT;\n" : ""}` + (flow ? sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
  if ( aRun.z > 0.5 ) { float aqV = length( aFlow.xy ), aqA = ( 0.012 + 0.022 * aqV ) * smoothstep( 0.1, 1.4, aFlow.w );      // (long low waves running down with the current, and ones that stand where it falls)
    transformed.y += aqA * ( sin( aRun.y * 0.42 - uAqT * 1.25 ) + 0.7 * sin( aRun.y * 0.29 + aRun.x * 0.33 - uAqT * 0.95 ) + 0.6 * sin( aRun.y * 0.33 - aRun.x * 0.41 - uAqT * 1.1 ) ) + aFlow.z * 0.16 * sin( aRun.y * 0.72 + 0.8 * sin( aRun.x * 0.5 ) ) * smoothstep( 0.3, 2.0, aFlow.w ); }`) : sh.vertexShader).replace("#include <project_vertex>", `#include <project_vertex>\n  vAq = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;${flow ? " vAqF = aFlow; vAqG = aRun;" : ""}`);
    sh.fragmentShader = `varying vec3 vAq;\n${flow ? "varying vec4 vAqF; varying vec3 vAqG;\n" : ""}uniform float uAqT; uniform sampler2D tAq, tAqR; uniform mat4 uAqM; uniform vec3 uAqR, uAqH, uAqZ;\n` + sh.fragmentShader
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
  vec3 aqN; float aqFoam = 0.0, aqEdge = 1.0;
  { vec2 u = vAq.xz * ${(0.16 / size).toFixed(4)}; vec4 a, b;
    ${flow ? `vec2 fl = vAqF.xy * ${(0.16 / size).toFixed(4)}; float p0 = fract( uAqT * 0.42 ), p1 = fract( uAqT * 0.42 + 0.5 ), w = abs( p0 * 2.0 - 1.0 ), rush = clamp( length( vAqF.xy ) * 0.32, 0.25, 1.6 );
    a = mix( texture2D( tAq, u - fl * p0 * 2.4 ), texture2D( tAq, u + 0.41 - fl * p1 * 2.4 ), w ); b = mix( texture2D( tAq, u * 2.7 + 0.2 - fl * 2.7 * p0 * 2.4 ), texture2D( tAq, u * 2.7 + 0.7 - fl * 2.7 * p1 * 2.4 ), w );
    float aqV = length( vAqF.xy ), gust = 1.0; if ( vAqG.z > 0.5 ) {      // (a river: ripples drawn out along the current and carried by it)
      vec2 D = vAqF.xy / max( aqV, 0.001 ), Rt = vec2( - D.y, D.x ), U = vec2( vAqG.x * 0.20, vAqG.y * 0.085 ), U2 = vec2( vAqG.x * 0.47, vAqG.y * 0.27 ); vec2 s1 = vec2( 0.0, aqV * 0.085 * 2.38 ), s2 = vec2( 0.0, aqV * 0.27 * 2.38 );
      a = mix( texture2D( tAq, U - s1 * p0 ), texture2D( tAq, U + 0.41 - s1 * p1 ), w ); b = mix( texture2D( tAq, U2 + 0.2 - s2 * p0 ), texture2D( tAq, U2 + 0.7 - s2 * p1 ), w );
      a.xy = 0.5 + ( a.x - 0.5 ) * Rt + ( a.y - 0.5 ) * 0.6 * D; b.xy = 0.5 + ( b.x - 0.5 ) * Rt + ( b.y - 0.5 ) * 0.8 * D; }
    if ( vAqG.z > 0.2 ) { gust = mix( 0.45, 1.55, smoothstep( 0.35, 0.65, texture2D( tAq, vAq.xz * 0.0085 + uAqT * vec2( 0.004, 0.0027 ) ).b ) ); aqEdge = smoothstep( -0.02, 0.1, vAqF.w ); }      // (a breeze in patches: no pattern to see from afar)
    float fo = clamp( vAqF.z + ( 1.0 - smoothstep( 0.0, 0.5, vAqF.w ) ) * ( vAqG.z > 0.2 ? 0.1 + 0.1 * min( aqV * 4.0, 1.0 ) : 0.35 ), 0.0, 1.0 ) * ${foam.toFixed(2)}; aqFoam = smoothstep( 1.06 - fo, 1.34 - fo * 0.9, a.a * 0.62 + b.a * 0.4 ) * smoothstep( 0.02, 0.12, fo );
    if ( vAqG.z > 0.5 ) {      // (strings of bubbles, drawn out by the current)
      vec2 q = vec2( vAqG.x * 0.33, vAqG.y * 0.03 ), t1 = vec2( 0.0, aqV * 0.03 * 2.38 ); float st = mix( texture2D( tAq, q - t1 * p0 ).a, texture2D( tAq, q + 0.37 - t1 * p1 ).a, w ), k = smoothstep( 0.4, 2.2, aqV ) * smoothstep( 0.5, 1.6, vAqF.w );
      aqFoam = max( aqFoam, smoothstep( 0.80, 0.97, st ) * ( 0.25 + 0.75 * b.a ) * k * 0.55 * ( 1.0 - smoothstep( 60.0, 220.0, length( vViewPosition ) ) ) ); }
    if ( aqFoam > 0.004 ) { float D = length( vViewPosition ), lo = clamp( log2( D * 0.55 + 0.3 ), 0.0, 6.0 ); vec2 v = u * 7.3 + 0.13, v2 = u * 17.9 + 0.57;      // (near you it's lace: bubbles in rows, thin at the edges)
      float l = mix( textureLod( tAq, v - fl * 7.3 * p0 * 2.4, lo ).a, textureLod( tAq, v + 0.31 - fl * 7.3 * p1 * 2.4, lo ).a, w ) * 0.62 + mix( textureLod( tAq, v2 - fl * 17.9 * p0 * 2.4, lo ).a, textureLod( tAq, v2 + 0.31 - fl * 17.9 * p1 * 2.4, lo ).a, w ) * 0.38;
      aqFoam *= mix( smoothstep( 0.62 - 0.42 * aqFoam, 0.98 - 0.3 * aqFoam, l ) * 0.92, 0.8, smoothstep( 14.0, 70.0, D ) ); } float rp = ${ripple.toFixed(3)} * rush * gust;`
    : `a = texture2D( tAq, u + vec2( uAqT * 0.021, uAqT * 0.013 ) ); b = texture2D( tAq, u * 2.63 - vec2( uAqT * 0.034, - uAqT * 0.026 ) ); float rp = ${ripple.toFixed(3)};`}
    float far = smoothstep( 12.0, 260.0, length( vViewPosition ) ); vec2 g = ( ( a.xy - 0.5 ) * 1.2 + ( b.xy - 0.5 ) * 0.8 ) * rp * ( 1.0 - far * 0.72 );
    aqN = normalize( inverseTransformDirection( normal, viewMatrix ) + vec3( g.x, 0.0, g.y ) ); normal = normalize( ( viewMatrix * vec4( aqN, 0.0 ) ).xyz );
    ${flow ? `if ( vAqG.z > 0.2 ) { float d = max( vAqF.w, 0.0 ), k = 1.0 - exp( - d * 0.6 );      // (light dies out in it with the depth: the bed shows at the shore, green further in, dark in the middle)
      diffuseColor.rgb = mix( vec3( 0.15, 0.17, 0.10 ), vec3( 0.022, 0.066, 0.062 ), k ); diffuseColor.a = ( 1.0 - exp( - d * 1.25 ) ) * 0.97;
      float lap = 0.09 + 0.05 * sin( uAqT * 0.9 + vAqG.y * 0.5 ) + 0.05 * ( a.b - 0.5 ); aqFoam = max( aqFoam, ( 1.0 - smoothstep( 0.0, 0.05, abs( d - lap ) ) ) * 0.4 * b.a ); }      // (and a thin line that laps at the bank)
    else diffuseColor.rgb *= mix( 1.35, 0.8, smoothstep( 0.1, 3.0, vAqF.w ) );` : ""} diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.86, 0.92, 0.93 ), aqFoam ); diffuseColor.a = mix( diffuseColor.a, 1.0, aqFoam ) * aqEdge; }`)
      .replace("#include <fog_fragment>", `{ vec3 V = normalize( cameraPosition - vAq ), R = reflect( - V, normalize( vec3( aqN.x * 0.6, aqN.y, aqN.z * 0.6 ) ) ), m = mix( uAqH, uAqZ, pow( clamp( R.y, 0.0, 1.0 ), 0.55 ) ); float F = 0.035 + 0.965 * pow( 1.0 - clamp( dot( aqN, V ), 0.0, 1.0 ), 5.0 );
    float k = uAqR.x * ( 1.0 - smoothstep( 0.35 * uAqR.z, uAqR.z, abs( vAq.y - uAqR.y ) ) ); if ( k > 0.0 ) { vec4 p = uAqM * vec4( vAq, 1.0 ); vec2 u = p.xy / p.w + aqN.xz * vec2( 0.09, 0.16 ); m = mix( m, texture2D( tAqR, clamp( u, 0.002, 0.998 ) ).rgb, k ); }
    F *= ( 1.0 - aqFoam * 0.85 ) * ${mirror.toFixed(2)}; gl_FragColor.rgb = mix( gl_FragColor.rgb, m, F ); gl_FragColor.a = max( gl_FragColor.a, F * aqEdge ); }
#include <fog_fragment>`);
  };
  mat.customProgramCacheKey = () => "aqua" + [flow, ripple, size, foam, mirror] + (old?.toString().length ?? 0); mat.needsUpdate = true; return mat;
};
// a mirror line for the water at height y: far(x, z) = how far that spot is from it (below 0: on it), y a number or a function
AQUA.add = (y, far, reach = 160, tol = 0.8) => { const b = { y: typeof y === "number" ? () => y : y, far, reach, tol }; AQUA.bodies.push(b); return b; };
AQUA.start = function () {
  const A = AQUA; RV.mat.metalness = 0; RV.mat.roughness = 0.1; FLOW.make(); for (const [m, o] of [[RV.mat, { flow: true, ripple: 0.62 }], [waterMat, { ripple: 0.16, size: 1.2 }], [VM.water, { ripple: 0.12, size: 0.5 }], [TM.water, { ripple: 0.16, size: 0.45 }], [PARL.water, { ripple: 0.12, size: 0.5 }]]) if (m) A.dress(m, o);
  // the river's current: along the ribbon, quickest in the middle, foam at the banks and where it falls
  scene.traverse(o => { if (!o.isMesh || !o.material) return; const m = o.material; if (o.name === "ocean") A.dress(m, { ripple: 0.3, size: 1.7 }); else if (m.userData?.water) A.dress(m, { ripple: 0.16, size: 0.6 }); if (A.mats.has(m)) { A.meshes.push(o); if (m === RV.mat && !o.geometry.attributes.aFlow) A.flowOf(o); } });
  A.add(LAKE.water, (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z) - LAKE.r + 14); A.add(RIVER.lake.y + 0.02, (x, z) => Math.hypot(x - RIVER.lake.x, z - RIVER.lake.z) - RIVER.lake.r + 6); A.add(SEA.y, (x, z) => SEA.water - edgeD(x, z), 220);
  const P = PARL; A.add(P.y + 0.62, (x, z) => { const u = x - P.x, v = z - P.z; return Math.max(Math.abs(u + 126) - 33.4, Math.abs(v) - 6.4); }, 70, 0.4);
  A.river = A.add((x, z) => riverQ(x, z)?.y ?? -999, (x, z) => riverQ(x, z)?.sd ?? 999, 60, 0.9);
};
AQUA.flowOf = function (o) {
  const p = o.geometry.attributes.position, n = p.count, F = new Float32Array(n * 4), S = RIVER.S, rib = n === S.length * 7; o.updateWorldMatrix(true, false); const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); const k = i * 4, dep = v.y - terrainHeight(v.x, v.z); F[k + 3] = Math.max(-0.5, Math.min(9, dep));
    if (rib) { const s = Math.floor(i / 7), a = S[Math.max(0, s - 1)], b = S[Math.min(S.length - 1, s + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, e = 1 - Math.abs((i % 7) / 3 - 1) ** 2, drop = (a.y - b.y) / l, sp = (0.55 + Math.min(2.4, drop * 60)) * (0.2 + 0.8 * e); F[k] = (b.x - a.x) / l * sp; F[k + 1] = (b.z - a.z) / l * sp; F[k + 2] = Math.min(0.75, drop * 14 + (e < 0.6 ? 0.18 : 0)); }
    else { F[k] = 0.12; F[k + 1] = 0.07; F[k + 2] = 0; } }
  o.geometry.setAttribute("aFlow", new THREE.BufferAttribute(F, 4));
};
const _aqP = new THREE.Vector3(), _aqD = new THREE.Vector3(), _aqU = new THREE.Vector3(), _aqPl = new THREE.Plane(), _aqC = new THREE.Vector4(), _aqQ = new THREE.Vector4(), _aqF = new THREE.Vector3(), _aqBias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
// which water you're looking at: rays through the lower part of the picture, down to each water's level
AQUA.look = function () {
  const c = camera.position; let best = null, bd = 1e9; for (const b of AQUA.bodies) { const y = b.y(c.x, c.z); if (!(c.y > y + 0.03) || c.y > y + 260) continue; const d = b.far(c.x, c.z); if (d > b.reach || d > bd + 1) continue; let hit = false;
    for (let j = 0; j < 4 && !hit; j++) for (let i = 0; i < 5 && !hit; i++) { _aqD.set(i / 2 - 1, 0.35 - j * 0.42, 0.5).unproject(camera).sub(c).normalize(); if (_aqD.y > -0.004) continue; const t = (y - c.y) / _aqD.y; if (t < 420 && b.far(c.x + _aqD.x * t, c.z + _aqD.z * t) < 0) hit = true; }
    if (hit) { best = { b, y: b === AQUA.river ? (() => { _aqD.set(0, -0.35, 0.5).unproject(camera).sub(c).normalize(); const t = _aqD.y < -0.01 ? Math.min(60, (y - c.y) / _aqD.y) : 20, r = riverQ(c.x + _aqD.x * t, c.z + _aqD.z * t); return r && r.sd < 4 ? r.y : y; })() : y }; bd = d; } }
  return best;
};
AQUA.update = function () {
  const A = AQUA, U = A.u; U.uAqT.value = clock.elapsedTime; U.uAqH.value.copy(scene.background).convertLinearToSRGB(); const h = U.uAqH.value; U.uAqZ.value.setRGB(h.r * 0.42, h.g * 0.6, h.b * 0.82); scene.matrixWorldAutoUpdate = true;
  const L = CINE.off || !CINE.ok ? null : A.LV[GFX.key]; if (!L || P.under || inCockpit?.()) { U.uAqR.value.x = 0; return; } A.n++; if (A.n % L.every && U.uAqR.value.x) return;
  camera.updateMatrixWorld(); const s = A.look(); if (!s) { U.uAqR.value.x = 0; return; }
  const w = Math.max(64, Math.round(CINE.w / L.div)), H = Math.max(64, Math.round(CINE.h / L.div)); if (!A.rt) { const rt = A.rt = new THREE.WebGLRenderTarget(w, H); rt.isXRRenderTarget = true; rt.texture.colorSpace = THREE.SRGBColorSpace; rt.texture.internalFormat = "RGBA8"; U.tAqR.value = rt.texture; } else if (A.rt.width !== w || A.rt.height !== H) A.rt.setSize(w, H);
  const v = A.cam, y = s.y, e = camera.matrixWorld.elements; v.position.set(camera.position.x, 2 * y - camera.position.y, camera.position.z); v.up.set(e[4], -e[5], e[6]); _aqD.set(v.position.x - e[8], v.position.y + e[9], v.position.z - e[10]); v.lookAt(_aqD); v.near = camera.near; v.far = camera.far; v.updateMatrixWorld(); v.projectionMatrix.copy(camera.projectionMatrix);
  U.uAqM.value.copy(_aqBias).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
  _aqPl.setFromNormalAndCoplanarPoint(_aqU.set(0, 1, 0), _aqP.set(v.position.x, y - 0.03, v.position.z)).applyMatrix4(v.matrixWorldInverse); _aqC.set(_aqPl.normal.x, _aqPl.normal.y, _aqPl.normal.z, _aqPl.constant); const p = v.projectionMatrix.elements;
  _aqQ.set((Math.sign(_aqC.x) + p[8]) / p[0], (Math.sign(_aqC.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]); _aqC.multiplyScalar(2 / _aqC.dot(_aqQ)); p[2] = _aqC.x; p[6] = _aqC.y; p[10] = _aqC.z + 1 - 0.0003; p[14] = _aqC.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
  const hid = A.hid ??= []; hid.length = 0; for (const m of A.meshes) if (m.visible) { m.visible = false; hid.push(m); } for (const m of scene.children) if (m.visible && (m.name === "grassNear" || m.userData.noMirror)) { m.visible = false; hid.push(m); }
  const R = renderer, au = R.shadowMap.autoUpdate, px = 2 * Math.tan(camera.fov * Math.PI / 360) / CINE.h * L.px; R.shadowMap.autoUpdate = false; CINE.eye.copy(v.position); CINE.cut = px * px;
  try { R.setRenderTarget(A.rt); R.render(scene, v); } finally { CINE.cut = 0; R.setRenderTarget(null); R.shadowMap.autoUpdate = au; for (const m of hid) m.visible = true; }
  U.uAqR.value.set(1, y, s.b.tol); A.last = CINE.n; scene.matrixWorldAutoUpdate = false;      // (nothing has moved since: the picture itself needn't work out every place again)
};
/* ==== AQUA END ==== */
