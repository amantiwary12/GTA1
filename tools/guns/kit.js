/* ==== ARMS START ==== */
/* =====================================================================
   THE GUNS (ARMS). Made from tools/guns/ (kit.js: surfaces and shapes, designs.js: each gun) by tools/guns/install.mjs:
   don't edit it here. Every gun is built along +z, y up, the shooter's right at -x, in metres, with the top of the
   pistol grip (where the web of the hand sits) at the origin. ARMS.make(look) gives a group: "body", "act" (the slide,
   bolt or pump: it moves by userData.throw when you fire) and "round" (the launcher's warhead) are one mesh each, all
   with one material, whose shader does the steel, polymer, walnut, chequering, worn edges and lights from what each
   vertex carries (aC the colour; aK metalness, roughness, kind, wear). No real brands or markings.
   ===================================================================== */
const ARMS = (() => {
  /* ---- the surface ---- */
  const S = (c, m, r, k = 0) => ({ c: new THREE.Color(c), m, r, k });      // kind: 0 metal, 1 polymer, 2 wood, 3 chequered, 4 light, 5 plain (glass, holes), 6 stippled, 7 carbon weave, 8 nylon webbing
  const X = {
    worn: S(0xb9b8b1, 1, 0.36), steel: S(0x9a9fa5, 1, 0.32), blued: S(0x484d55, 0.92, 0.36), black: S(0x2c2e31, 0.5, 0.5), park: S(0x54575a, 0.7, 0.55), chrome: S(0xd4d8dc, 1, 0.13),
    gold: S(0xf2a23c, 1, 0.2), goldD: S(0xd98a2a, 1, 0.3), brass: S(0xc9973f, 1, 0.28), bare: S(0xb9bdc1, 1, 0.24), grey: S(0x7d848b, 0.75, 0.42), silver: S(0xaeb4b9, 0.9, 0.34),
    poly: S(0x232527, 0, 0.62, 1), carbon: S(0x17191b, 0.1, 0.34, 7), nylon: S(0x1c1e20, 0, 0.9, 8), web: S(0x3a3d33, 0, 0.92, 8), pcb: S(0x123322, 0.1, 0.4, 5), xt: S(0xd8a010, 0, 0.45, 1), wireR: S(0x9c1512, 0, 0.42, 1), prop: S(0x24272b, 0, 0.32, 1), polyG: S(0x474b50, 0, 0.58, 1), rubber: S(0x191a1c, 0, 0.88, 1), stip: S(0x202326, 0, 0.72, 6), stipG: S(0x3f4347, 0, 0.66, 6), stipAu: S(0xe39a38, 1, 0.42, 6),
    walnut: S(0x5b2a13, 0, 0.36, 2), walnutX: S(0x4d2310, 0, 0.5, 3), rose: S(0x7a2412, 0, 0.26, 2), roseX: S(0x5d1c0f, 0, 0.42, 3), ply: S(0x8a4418, 0, 0.36, 2), beech: S(0x6a4526, 0, 0.5, 2), beechX: S(0x5a3a20, 0, 0.6, 3), tan: S(0xb5652c, 0, 0.42, 2),
    gun: S(0x7d929f, 0.7, 0.42), gunD: S(0x4d5861, 0.7, 0.46), copper: S(0x94543f, 0.75, 0.42), teal: S(0x2fae94, 0.35, 0.4), navy: S(0x4a5468, 0.6, 0.44), flesh: S(0x6d5f63, 0.05, 0.45, 1), indigo: S(0x5e78a6, 0.55, 0.42),
    yellow: S(0xe0a80c, 0.35, 0.42), blueG: S(0x7d92a8, 0.5, 0.5), olive: S(0x5a6544, 0.05, 0.55, 1), oliveD: S(0x3f4a30, 0.15, 0.55, 1), od: S(0x4a5a36, 0.2, 0.5, 1), sand: S(0x8d7355, 0.75, 0.42), strap: S(0x8a5a36, 0, 0.8, 1), cream: S(0xd9c27a, 0.1, 0.5, 1),
    cyan: S(0x19d8f0, 0, 0.4, 4), mint: S(0x1fe0b0, 0, 0.4, 4), amber: S(0xff7a18, 0, 0.4, 4), red: S(0xe01810, 0, 0.35, 4), redP: S(0xb3161a, 0.1, 0.4, 5), white: S(0xd8dcdf, 0, 0.5, 5),
    hole: S(0x030304, 0, 1, 5), lens: S(0x1c3c66, 1, 0.04, 5), lensA: S(0x6a3a12, 1, 0.04, 5),
  };
  // Each model carries a small volume of itself (vol: r where there is something, g the same spread wide). The shader reads it for
  // the dark of every corner (ambient occlusion) and walks through it toward the sun for the soft shadow one part throws on another.
  const mats = []; let sky = 1;
  function surface(vol) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, envMap: ENV, envMapIntensity: sky }); mats.push(mat);
  mat.name = "arms";
  mat.onBeforeCompile = sh => {
    if (vol) Object.assign(sh.uniforms, { tVol: { value: vol.tex }, uV0: { value: vol.o }, uV1: { value: vol.s } });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aK; varying vec4 vK; varying vec3 vP, vNl, vA0, vA1, vA2;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvK = aK; vP = position; vNl = normal; vA0 = modelViewMatrix[0].xyz; vA1 = modelViewMatrix[1].xyz; vA2 = modelViewMatrix[2].xyz;");
    if (vol) sh.fragmentShader = sh.fragmentShader.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
{ vec3 nl = normalize(vNl), p = vP + nl * 0.009; float wide = texture(tVol, (p - uV0) * uV1).g, tight = texture(tVol, (vP + nl * 0.0055 - uV0) * uV1).r;
  float ao = mix(1.0, 0.34, clamp(smoothstep(0.16, 0.62, wide) * 0.75 + smoothstep(0.3, 0.9, tight) * 0.4, 0.0, 1.0)) * (1.0 - 0.5 * gC);
  reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= mix(ao, 1.0, 0.15);
  #if NUM_DIR_LIGHTS > 0
  vec3 sd = directionalLights[0].direction, L = normalize(vec3(dot(sd, vA0), dot(sd, vA1), dot(sd, vA2))); float a = 0.0, q = 0.006 + 0.003 * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5);
  for (int i = 0; i < 9; i++) { vec3 c = (vP + nl * 0.006 + L * q - uV0) * uV1; if (all(greaterThan(c, vec3(0.0))) && all(lessThan(c, vec3(1.0)))) a += smoothstep(0.22, 0.75, texture(tVol, c).r) / (1.0 + float(i) * 0.22); q *= 1.42; }
  float s = exp(-1.5 * a); reflectedLight.directDiffuse *= s; reflectedLight.directSpecular *= s;
  #endif
}`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
${vol ? "precision highp sampler3D; uniform sampler3D tVol; uniform vec3 uV0, uV1;" : ""}
varying vec3 vNl, vA0, vA1, vA2; float gC;
varying vec4 vK; varying vec3 vP; float gH, gR, gM; vec3 gE;
float gh3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float gn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
  return mix(mix(mix(gh3(i), gh3(i + e.yxx), f.x), mix(gh3(i + e.xyx), gh3(i + e.yyx), f.x), f.y), mix(mix(gh3(i + e.xxy), gh3(i + e.yxy), f.x), mix(gh3(i + e.xyy), gh3(i + e.yyy), f.x), f.y), f.z); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
{ float k = vK.z, px = length(fwidth(vP)), far1 = 1.0 - smoothstep(0.0006, 0.003, px); vec3 c = diffuseColor.rgb;
  float a = gn(vP * 55.0 + 7.0), b = gn(vP * 210.0), f = gn(vP * 900.0); gH = 0.0; gC = 0.0; gE = vec3(0.0); gR = vK.y; gM = vK.x;
  float lum = dot(c, vec3(0.3, 0.6, 0.1)), pol = 0.25 + 0.75 * smoothstep(0.15, 0.34, vK.y);
  if (k < 0.5) {                                                  // steel: blotches, long fine scratches, bright worn edges
    float sc = smoothstep(0.80, 0.96, gn(vec3(vP.x * 700.0, vP.y * 900.0 + vP.z * 260.0, vP.z * 34.0))) * smoothstep(0.42, 0.7, gn(vP * 38.0 + 3.0)) * far1 * pol;
    float w = smoothstep(0.38, 0.8, vK.w * (0.35 + 0.75 * a + 0.3 * b)) * pol;
    c *= mix(1.0, 0.80 + 0.30 * a + 0.10 * b, pol); c = mix(c, max(c * 1.9, vec3(0.42, 0.42, 0.41) * (0.4 + lum)), clamp(sc * 0.55 + w * 0.75, 0.0, 1.0));
    gR = clamp(gR + ((a - 0.5) * 0.26 + (b - 0.5) * 0.12) * pol - w * 0.12, 0.05, 1.0); gM = mix(gM, 1.0, w); gH = (f * 0.00005 * pol - sc * 0.00006) * far1;
    float du = smoothstep(0.52, 0.8, gn(vP * 24.0 + 19.0)) * (0.35 + 0.65 * smoothstep(0.1, 0.9, normalize(vNl).y)) * pol; c = mix(c, vec3(0.20, 0.18, 0.15), du * 0.16); gR = mix(gR, 0.78, du * 0.5); gM *= 1.0 - 0.35 * du;      // dust and dried oil lying on top
  } else if (k < 1.5) {                                           // polymer, rubber, paint: a fine grain, edges rubbed lighter
    float w = smoothstep(0.45, 0.9, vK.w * (0.4 + 0.8 * a)); c *= 0.86 + 0.2 * a + 0.1 * (f - 0.5) * far1; c = mix(c, c * 1.8 + 0.035, w * 0.7); gR = clamp(gR + (a - 0.5) * 0.14, 0.1, 1.0); float pe = smoothstep(0.35, 0.65, gn(vP * 1500.0)); gH = (f * 0.00007 + pe * 0.00006) * far1; float du = smoothstep(0.5, 0.8, gn(vP * 21.0 + 5.0)); c = mix(c, vec3(0.19, 0.17, 0.145), du * 0.14); gR = mix(gR, 0.85, du * 0.4);
  } else if (k < 3.5) {                                           // oiled wood: rings drawn out along the stock, dark pores; chequering cut in it
    vec3 q = vec3(vP.x * 26.0, vP.y * 34.0, vP.z * 5.5); q += 0.9 * gn(q * 0.8 + 11.0);
    float r = 0.5 + 0.5 * sin((q.x + q.y * 1.3) * 5.0 + 5.0 * gn(q * 1.7)), po = smoothstep(0.62, 0.85, gn(vec3(vP.x * 700.0, vP.y * 700.0, vP.z * 45.0))) * far1;
    c *= mix(0.55, 1.35, r * 0.7 + 0.3 * a); c *= 1.0 - 0.42 * po; gH = -po * 0.00005; gR = clamp(gR + 0.2 * po - 0.08 * r, 0.05, 1.0);
    if (k > 2.5) { vec2 u = vec2(vP.z * 0.8 + vP.y * 0.62, vP.z * 0.8 - vP.y * 0.62) * 520.0; vec2 t = abs(fract(u) - 0.5) * 2.0; float d = min(1.0 - t.x, 1.0 - t.y) * far1 + 0.5 * (1.0 - far1); c *= 0.42 + 0.85 * smoothstep(0.05, 0.6, d); gH = smoothstep(0.0, 0.8, d) * 0.0005 * far1; gC = (1.0 - smoothstep(0.0, 0.7, d)) * 0.7 * far1; }
  } else if (k < 4.5) { gE = c * (1.0 + 0.3 * a); c *= 0.25; gM = 0.0; }   // a light
  else if (k > 7.5) {                                             // webbing and wrap: a plain weave with a stitched ripstop grid
    vec3 an = abs(normalize(vNl)); vec2 u = (an.x > 0.6 ? vP.zy : an.y > 0.6 ? vP.xz : vP.xy) * 900.0; vec2 w = sin(u * 3.14159) * vec2(1.0); float o = mod(floor(u.x) + floor(u.y), 2.0), h = mix(abs(w.x), abs(w.y), o);
    h = mix(0.6, h, far1); vec2 r = abs(fract(u / 11.0) - 0.5); float st = smoothstep(0.44, 0.48, max(r.x, r.y)); c *= (0.5 + 0.75 * h) * (0.8 + 0.4 * a) * (1.0 + 0.35 * st); gH = (h * 0.00016 + st * 0.00012) * far1; gC = (1.0 - h) * 0.6 * far1;
  } else if (k > 6.5) {                                             // carbon fibre: a two by two twill under clear lacquer
    vec3 an = abs(normalize(vNl)); vec2 u = (an.x > 0.6 ? vP.zy : an.y > 0.6 ? vP.xz : vP.xy) * 520.0, i = floor(u), q = fract(u); float o = step(2.0, mod(i.x + i.y, 4.0)), th = o > 0.5 ? q.x : q.y, h = sin(th * 3.14159), fi = 0.5 + 0.5 * sin((o > 0.5 ? u.y : u.x) * 40.0);
    c = mix(c, c * (0.45 + 1.7 * h * (o > 0.5 ? 1.0 : 0.55) + 0.12 * fi), far1); gR = mix(gR, gR + 0.18 * (1.0 - o), far1); gH = h * 0.00005 * far1; float ed = smoothstep(0.4, 0.9, vK.w); c = mix(c, vec3(0.13), ed * 0.5);
  } else if (k > 5.5) { vec2 u = vP.zy * 560.0; u.x += 0.5 * mod(floor(u.y), 2.0); float d = length(fract(u) - 0.5); d = mix(0.4, smoothstep(0.5, 0.15, d), far1); c *= 0.65 + 0.6 * d; gH = d * 0.00035 * far1; gC = (1.0 - d) * 0.5 * far1; }
  diffuseColor.rgb = c; }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = gR;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = gM;")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection;
  normal = normalize(abs(det) * normal - sign(det) * (dFdx(gH) * r1 + dFdy(gH) * r2)); }`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += gE;");
  };
  mat.customProgramCacheKey = () => (vol ? "armsV" : "arms");
  return mat;
  }
  const mat = surface(null);
  // the volume of a model, from its triangles (geometries with their corners written out)
  function volume(geos) {
    if (globalThis.process?.versions?.node) return null;
    const b = new THREE.Box3(); for (const g of geos) { g.computeBoundingBox(); b.union(g.boundingBox); } const sz = b.getSize(new THREE.Vector3()), c = Math.max(0.0034, Math.max(sz.x, sz.y, sz.z) / 230); b.expandByScalar(c * 5); b.getSize(sz);
    const nx = Math.ceil(sz.x / c), ny = Math.ceil(sz.y / c), nz = Math.ceil(sz.z / c), N = nx * ny * nz; let A = new Float32Array(N), B = new Float32Array(N); const o = b.min;
    for (const g of geos) { const q = g.attributes.position.array; for (let i = 0; i < q.length; i += 9) {
      const ax = q[i], ay = q[i + 1], az = q[i + 2], ux = q[i + 3] - ax, uy = q[i + 4] - ay, uz = q[i + 5] - az, vx = q[i + 6] - ax, vy = q[i + 7] - ay, vz = q[i + 8] - az, n = Math.min(400, Math.ceil(Math.hypot(ux, uy, uz) / (c * 0.7))), m = Math.min(400, Math.ceil(Math.hypot(vx, vy, vz) / (c * 0.7)));
      for (let s = 0; s <= n; s++) { const f = s / (n || 1); for (let r = 0; r <= m; r++) { const h = r / (m || 1); if (f + h > 1.0001) break; A[Math.floor((ax + ux * f + vx * h - o.x) / c) + nx * (Math.floor((ay + uy * f + vy * h - o.y) / c) + ny * Math.floor((az + uz * f + vz * h - o.z) / c))] = 1; } }
    } }
    const blur = (w) => { for (const d of [1, nx, nx * ny]) { B.fill(0); for (let i = d * w; i < N - d * w; i++) { let t = 0; for (let k = -w; k <= w; k++) t += A[i + k * d]; B[i] = t / (2 * w + 1); } [A, B] = [B, A]; } };
    const D = new Uint8Array(N * 2); blur(1); for (let i = 0; i < N; i++) D[i * 2] = Math.min(255, A[i] * 560); blur(1); blur(2); for (let i = 0; i < N; i++) D[i * 2 + 1] = Math.min(255, A[i] * 560);
    const tex = new THREE.Data3DTexture(D, nx, ny, nz); tex.format = THREE.RGFormat; tex.type = THREE.UnsignedByteType; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
    return { tex, o: o.clone(), s: new THREE.Vector3(1 / (nx * c), 1 / (ny * c), 1 / (nz * c)) };
  }
  // the glass of a sight (you look through it) and the lit reticle in it
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9fc4c8, metalness: 0.1, roughness: 0.03, transparent: true, opacity: 0.13, envMap: ENV, envMapIntensity: 1.2, depthWrite: false, side: THREE.DoubleSide }); glassMat.name = "sight glass"; let dotMat = null;
  const reticle = () => { if (dotMat) return dotMat; const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); x.strokeStyle = x.fillStyle = "#ff1c0c"; x.lineWidth = 10; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; x.beginPath(); x.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44); x.lineTo(64 + Math.cos(a) * 61, 64 + Math.sin(a) * 61); x.stroke(); } x.beginPath(); x.arc(64, 64, 12, 0, 7); x.fill(); return (dotMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: new THREE.Color(4, 4, 4), transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); };

  /* ---- shapes: everything goes into the open part (out) through the transform T ---- */
  let out = null, T = null, parts = null, fine = true;              // (fine false: the lighter copy other people carry)
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z), _a = v3(0, 0, 0), _b = v3(0, 0, 0), _c = v3(0, 0, 0), _n = v3(0, 0, 0), _f = v3(0, 0, 0), _N = new THREE.Matrix3();
  // one triangle: corners, their normals (the winding is put right), surface, wear
  function tri(p, n, m, w) {
    _a.fromArray(p, 0); _b.fromArray(p, 3); _c.fromArray(p, 6); _f.crossVectors(_b.clone().sub(_a), _c.clone().sub(_a));
    const flip = _f.x * (n[0] + n[3] + n[6]) + _f.y * (n[1] + n[4] + n[7]) + _f.z * (n[2] + n[5] + n[8]) < 0;
    for (const i of flip ? [0, 2, 1] : [0, 1, 2]) {
      _a.fromArray(p, i * 3); _n.fromArray(n, i * 3); if (T) { _a.applyMatrix4(T); _n.applyMatrix3(_N).normalize(); }
      out.p.push(_a.x, _a.y, _a.z); out.n.push(_n.x, _n.y, _n.z); out.c.push(m.c.r, m.c.g, m.c.b); out.k.push(m.m, m.r, m.k, w);
    }
  }
  const part = (name, f) => { const o = out; out = parts[name] ??= { p: [], n: [], c: [], k: [] }; f(); out = o; };
  const at = (x, y, z, rx, f, ry = 0, rz = 0) => { const o = T, M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z); T = o ? o.clone().multiply(M) : M; _N.getNormalMatrix(T); f(); T = o; if (T) _N.getNormalMatrix(T); };
  const both = f => { f(1); f(-1); };
  // a geometry with creased normals (smooth over less than `crease`); wear(nx, ny, nz, altitude) marks the edges
  function solid(g, m, map, wear, crease = 0.62) {
    const q = (g.index ? g.toNonIndexed() : g).attributes.position.array, n = q.length / 9, P = new Float32Array(q.length), F = new Float32Array(n * 3), A = new Float32Array(n), H = new Map(), cc = Math.cos(crease);
    for (let i = 0; i < q.length; i += 3) { const r = map ? map(q[i], q[i + 1], q[i + 2]) : [q[i], q[i + 1], q[i + 2]]; P[i] = r[0]; P[i + 1] = r[1]; P[i + 2] = r[2]; }
    const key = i => (Math.round(P[i] * 2e4) + 32768) + (Math.round(P[i + 1] * 2e4) + 32768) * 65536 + (Math.round(P[i + 2] * 2e4) + 32768) * 4294967296;
    for (let t = 0; t < n; t++) {
      const i = t * 9; _a.fromArray(P, i); _b.fromArray(P, i + 3); _c.fromArray(P, i + 6);
      const L = Math.max(_a.distanceTo(_b), _b.distanceTo(_c), _c.distanceTo(_a)); _f.crossVectors(_b.clone().sub(_a), _c.sub(_a)); const ar = _f.length(); A[t] = ar;
      if (ar < 1e-12) continue;
      _f.divideScalar(ar); F.set([_f.x, _f.y, _f.z], t * 3); for (let j = 0; j < 3; j++) { const k = key(i + j * 3); H.has(k) ? H.get(k).push(t) : H.set(k, [t]); }
      A[t] = ar; P[i] = P[i]; F.L ??= []; F.L[t] = ar / L;
    }
    for (let t = 0; t < n; t++) {
      if (A[t] < 1e-12) continue;
      const nn = [], fx = F[t * 3], fy = F[t * 3 + 1], fz = F[t * 3 + 2];
      for (let j = 0; j < 3; j++) { let x = 0, y = 0, z = 0; for (const o of H.get(key(t * 9 + j * 3))) { const ox = F[o * 3], oy = F[o * 3 + 1], oz = F[o * 3 + 2]; if (ox * fx + oy * fy + oz * fz > cc) { x += ox * A[o]; y += oy * A[o]; z += oz * A[o]; } } const l = Math.hypot(x, y, z) || 1; nn.push(x / l, y / l, z / l); }
      tri(P.subarray(t * 9, t * 9 + 9), nn, m, typeof wear === "number" ? wear : wear ? wear(Math.abs(fx), Math.abs(fy), Math.abs(fz), F.L[t]) : 0);
    }
  }
  // a closed outline from [a, b, corner radius] points
  function path(pts, s = new THREE.Shape()) {
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const [x, y, r = 0] = pts[i], [px, py] = pts[(i + n - 1) % n], [qx, qy] = pts[(i + 1) % n], d1 = Math.hypot(px - x, py - y), d2 = Math.hypot(qx - x, qy - y), k = Math.min(r, d1 * 0.49, d2 * 0.49);
      const ax = x + (px - x) / d1 * k, ay = y + (py - y) / d1 * k;
      i ? s.lineTo(ax, ay) : s.moveTo(ax, ay); if (k > 0) s.quadraticCurveTo(x, y, x + (qx - x) / d2 * k, y + (qy - y) / d2 * k);
    }
    s.closePath(); return s;
  }
  const extr = (pts, len, b, holes, seg) => { const s = path(pts); for (const h of holes) s.holes.push(path(h, new THREE.Path())); return new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-4, len - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: fine && b >= 0.0024 ? 3 : 1, curveSegments: seg }); };
  // a side view ([z, y, r] points) given a width across x; holes are more outlines
  const prof = (pts, w, m, { x = 0, b = 0.0014, holes = [], seg = 5, wear } = {}) => solid(extr(pts, w, b, holes, seg), m, (a, c, d) => [x + w / 2 - b - d, c, a], wear ?? (b >= 0.0024 ? (nx => (nx > 0.55 && nx < 0.85 ? 0.8 : 0)) : (nx => (nx > 0.25 && nx < 0.97 ? 1 : 0))));
  // a cross-section ([x, y, r] points) drawn out from z0 to z1
  const ext = (pts, z0, z1, m, { b = 0.0012, holes = [], seg = 5, wear } = {}) => solid(extr(pts, z1 - z0, b, holes, seg), m, (a, c, d) => [a, c, z0 + b + d], wear ?? ((nx, ny, nz, h) => (nz > 0.25 && nz < 0.97) || (h < 0.0026 && nx > 0.25 && ny > 0.25) ? 1 : 0));
  const bx = (w, h, d, y, z, m, { x = 0, r = 0.0014, b = 0.0011, wear } = {}) => ext([[x - w / 2, y - h / 2, r], [x + w / 2, y - h / 2, r], [x + w / 2, y + h / 2, r], [x - w / 2, y + h / 2, r]], z - d / 2, z + d / 2, m, { b: Math.min(b, d * 0.3, h * 0.3, w * 0.3), seg: 2, wear });
  // a turned part: [along, radius, (surface)] points, round the z axis (ax "x" or "y" for the others)
  function tube(L, m, { x = 0, y = 0, z = 0, ax = "z", seg = 26, cap = true } = {}) {
    if (!fine) seg = Math.min(seg, 14);
    const go = ax === "z" ? (r, s, c, l) => [x + r * s, y + r * c, z + l] : ax === "x" ? (r, s, c, l) => [x + l, y + r * c, z + r * s] : (r, s, c, l) => [x + r * s, y + l, z + r * c];
    const dir = ax === "z" ? (r, s, c, l) => [r * s, r * c, l] : ax === "x" ? (r, s, c, l) => [l, r * c, r * s] : (r, s, c, l) => [r * s, l, r * c];
    const pts = cap ? [[L[0][0], 0, L[0][2]], ...L, [L[L.length - 1][0], 0, L[L.length - 1][2]]] : L;
    for (let i = 0; i < pts.length - 1; i++) {
      const [l0, r0] = pts[i], [l1, r1, mm] = pts[i + 1], dl = l1 - l0, dr = r1 - r0, d = Math.hypot(dl, dr); if (d < 1e-7) continue;
      const nr = dl / d, nl = -dr / d, M = mm ?? m, w = dr && dl && d < 0.0045 ? 1 : 0;
      for (let k = 0; k < seg; k++) {
        const a = k / seg * Math.PI * 2, b = (k + 1) / seg * Math.PI * 2, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), A = go(r0, sa, ca, l0), B = go(r0, sb, cb, l0), C = go(r1, sb, cb, l1), D = go(r1, sa, ca, l1), na = dir(nr, sa, ca, nl), nb = dir(nr, sb, cb, nl);
        if (r0 > 0) tri([...A, ...B, ...C], [...na, ...nb, ...nb], M, w); if (r1 > 0) tri([...A, ...C, ...D], [...na, ...nb, ...na], M, w);
      }
    }
  }
  // the end of a barrel: a crowned ring round a black bore
  const bore = (z, r, ri, m, o) => tube([[z - 0.0015, r], [z, r - 0.0012], [z, ri, X.steel], [z - 0.025, ri * 0.96, X.hole]], m, { ...o, cap: false }) ?? tube([[z - 0.025, ri], [z - 0.0249, 0]], X.hole, { ...o, cap: false });
  // a soft solid through cross-sections { y, z, a (the way its depth points: 0 = +z, PI/2 = +y), w, h (half sizes), p (2 round .. 6 square) }
  function loft(secs, m, { n = 24, sub = 4, crease = 1, wear = 0 } = {}) {
    const K = ["x", "y", "z", "a", "w", "h", "p"], g = (i, k) => secs[Math.max(0, Math.min(secs.length - 1, i))][k] ?? (k === "p" ? 2.6 : 0), R = [];
    for (let i = 0; i < secs.length - 1; i++) for (let s = 0; s < sub || (i === secs.length - 2 && s === sub); s++) { const t = s / sub, o = {}; for (const k of K) { const a = g(i - 1, k), b = g(i, k), c = g(i + 1, k), d = g(i + 2, k); o[k] = b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); } R.push(o); }
    const rings = R.map(o => Array.from({ length: n }, (_, k) => { const t = k / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), u = Math.sign(c) * Math.abs(c) ** (2 / o.p) * o.w, v = Math.sign(s) * Math.abs(s) ** (2 / o.p) * o.h; return [o.x + u, o.y + v * Math.sin(o.a), o.z + v * Math.cos(o.a)]; })), q = [];
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) { const A = rings[i][k], B = rings[i][(k + 1) % n], C = rings[i + 1][(k + 1) % n], D = rings[i + 1][k]; q.push(...A, ...B, ...C, ...A, ...C, ...D); }
    for (const [i, rev] of [[0, 1], [rings.length - 1, 0]]) { const o = R[i]; for (let k = 0; k < n; k++) { const A = rings[i][k], B = rings[i][(k + 1) % n]; q.push(o.x, o.y, o.z, ...(rev ? [...B, ...A] : [...A, ...B])); } }
    // (which way round the rings run depends on the way the sections go: turn it inside out if its volume comes out negative)
    let vol = 0; for (let i = 0; i < q.length; i += 9) vol += q[i] * (q[i + 4] * q[i + 8] - q[i + 5] * q[i + 7]) - q[i + 1] * (q[i + 3] * q[i + 8] - q[i + 5] * q[i + 6]) + q[i + 2] * (q[i + 3] * q[i + 7] - q[i + 4] * q[i + 6]);
    if (vol < 0) for (let i = 0; i < q.length; i += 9) for (let j = 0; j < 3; j++) { const t = q[i + 3 + j]; q[i + 3 + j] = q[i + 6 + j]; q[i + 6 + j] = t; }
    const G = new THREE.BufferGeometry(); G.setAttribute("position", new THREE.Float32BufferAttribute(q, 3)); solid(G, m, null, wear, crease);
  }
  const sweep = (pts, r, m, { seg = 8, n = pts.length * 4, closed = false } = {}) => solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => v3(...p)), closed, "catmullrom", 0.5), n, r, seg, closed), m, null, 0, 1.2);
  const blob = (x, y, z, rx, ry, rz, m, tilt = 0) => at(x, y, z, tilt, () => solid(new THREE.SphereGeometry(1, 14, 10), m, (a, b, c) => [a * rx, b * ry, c * rz], 0, 1.5));
  const gear = (r, n, d = 0.0012) => Array.from({ length: n * 2 }, (_, i) => { const t = (i + (i % 2 ? 0.1 : -0.1)) / n * Math.PI, q = Math.floor(((i + 1) % (n * 2)) / 2) % 2 ? r : r - d; return [Math.sin(t) * q, Math.cos(t) * q]; });

  /* ---- fittings ---- */
  const screw = (s, w, y, z, r = 0.0036, m = X.steel, a = 0.6) => { tube([[0, r], [s * 0.0008, r], [s * 0.0014, r - 0.0007]], m, { ax: "x", x: s * w, y, z, seg: 12 }); at(s * (w + 0.00135), y, z, a, () => bx(0.0004, 0.0009, r * 1.5, 0, 0, X.hole, { r: 0, b: 0 })); };
  const pin = (s, w, y, z, r = 0.0028, m = X.steel) => tube([[0, r], [s * 0.0006, r], [s * 0.001, r - 0.0006]], m, { ax: "x", x: s * w, y, z, seg: 10 });
  const slot = (s, w, y, z, h, d, m = X.hole, tilt = 0) => at(s * w, y, z, tilt, () => bx(0.0009, h, d, 0, 0, m, { r: Math.min(h, d) * 0.3, b: 0.0002, wear: 0 }));
  const ribs = (z0, z1, n, y0, y1, w, m, lean = 0, t = 0.0011) => both(s => { for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * i / (n - 1); at(s * w, (y0 + y1) / 2, z, lean, () => bx(0.0012, y1 - y0, t, 0, 0, m, { r: 0, b: 0.0003, wear: 0.8 })); } });
  function rail(y, z0, z1, m = X.black, w = 0.021) {
    const p = [[z0, y - 0.005], [z1, y - 0.005]], n = Math.max(1, Math.round((z1 - z0) / 0.01)), d = (z1 - z0) / n;
    for (let i = n - 1; i >= 0; i--) { const a = z0 + i * d; p.push([a + d * 0.78, y - (i === n - 1 ? 0.005 : 0.0026)], [a + d * 0.78, y], [a + d * 0.22, y], [a + d * 0.22, y - 0.0026]); }
    p[p.length - 1][1] = y - 0.0026; prof(p.filter((q, i) => !i || q[0] !== p[i - 1][0] || q[1] !== p[i - 1][1]), w, m, { b: 0.0009 });
  }
  // stamped lettering, dot by dot
  const FONT = { A: "0e11111f111111", B: "1e11111e11111e", C: "0e11101010110e", D: "1e11111111111e", E: "1f10101e10101f", F: "1f10101e101010", G: "0e11101713110f", H: "1111111f111111", I: "0e04040404040e", K: "11121418141211", L: "1010101010101f", M: "111b1515111111", N: "11191513111111", O: "0e11111111110e", P: "1e11111e101010", R: "1e11111e141211", S: "0f10100e01011e", T: "1f040404040404", U: "1111111111110e", V: "11111111110a04", X: "11110a040a1111", Y: "11110a04040404", 0: "0e11131519110e", 1: "040c040404040e", 2: "0e11010204081f", 3: "1f02040201110e", 4: "02060a121f0202", 5: "1f101e0101110e", 6: "0e10101e11110e", 8: "0e11110e11110e", 7: "1f010204080808", 9: "0e11110f01020c", "-": "0000001f000000", ".": "00000000000c0c" };
  function mark(txt, s, w, y, z, h, m = X.white) {
    const q = h / 7; let c = 0;
    for (const ch of txt) { const g = FONT[ch]; if (g) for (let r = 0; r < 7; r++) { const bits = parseInt(g.slice(r * 2, r * 2 + 2), 16); for (let k = 0; k < 5; k++) if (bits >> (4 - k) & 1) { let e = k; while (e < 4 && bits >> (3 - e) & 1) e++; const a = z - s * (c + k) * q, b = z - s * (c + e + 1) * q, t = y + h - r * q, u = t - q, x = s * w; tri([x, t, a, x, u, a, x, u, b], [s, 0, 0, s, 0, 0, s, 0, 0], m, 0); tri([x, t, a, x, u, b, x, t, b], [s, 0, 0, s, 0, 0, s, 0, 0], m, 0); k = e; } } c += 6; }
  }
  // a trigger in its guard (z0 back to z1 front, hanging from y down to y - h)
  function guard(z0, z1, y, h, m, { w = 0.0085, t = 0.0035, tm = X.steel, sq = 0.012 } = {}) {
prof([[z0 - t, y + 0.002], [z0 - t, y - h, sq], [z1 + t, y - h, sq], [z1 + t, y + 0.002], [z1, y + 0.002], [z1 - 0.001, y - h + t, sq * 0.8], [z0 + 0.001, y - h + t, sq * 0.8], [z0, y + 0.002]], w, m, { b: 0.0008 });
    const c = z0 + (z1 - z0) * 0.42; prof([[c - 0.003, y + 0.002], [c + 0.004, y + 0.002], [c + 0.0055, y - h * 0.35, 0.004], [c + 0.0105, y - h * 0.78, 0.001], [c + 0.0075, y - h * 0.8, 0.001], [c + 0.0005, y - h * 0.42, 0.006]], 0.0062, tm, { b: 0.0009 });
  }
  // a raked pistol grip
  const grip = (m, { y = 0, z = 0, h = 0.105, back = 0.034, w = 0.0145, d = 0.024, grooves = 0 } = {}) => { const s = []; for (let i = 0; i <= 10; i++) { const t = i / 10, g = grooves ? 0.0016 * Math.cos(t * Math.PI * 2 * grooves) : 0; s.push({ y: y - t * h, z: z - t * back + g / 2 - 0.003 * Math.sin(t * Math.PI), a: -0.3, w: w * (0.92 + 0.14 * Math.sin(t * Math.PI * 0.9)), h: d * (1 - 0.14 * Math.sin(t * Math.PI)) + g, p: 2.9 }); } loft(s, m, { sub: 2 }); };
  // a curved box magazine: bends forward by `bend` radians on the way down, pressed ribs on its sides
  function mag(y, z0, z1, len, w, m, { bend = 0.3, rib = 3, foot = m, tilt = 0.06, fr = 0 } = {}) { part("mag", () => {      // (its own mesh: a reload takes it out)
    const d = z1 - z0, N = 8, at0 = t => { const a = tilt + bend * t, k = bend ? len / bend : 0, zc = bend ? k * (Math.cos(tilt) - Math.cos(a)) : Math.sin(tilt) * len * t, yc = bend ? k * (Math.sin(a) - Math.sin(tilt)) : Math.cos(tilt) * len * t; return [zc, -yc, a]; };
    const line = u => Array.from({ length: N + 1 }, (_, i) => { const [zc, yc, a] = at0(i / N), k = u - 0.5; return [z0 + d / 2 + zc + k * d * Math.cos(a), y + yc + k * d * Math.sin(a)]; });
    const strip = (u0, u1, ww, mm, t0 = 0, t1 = N) => prof([...line(u0).slice(t0, t1 + 1), ...line(u1).slice(t0, t1 + 1).reverse()], ww, mm, { b: 0.0012 });
    strip(0, 1, w, m); for (let i = 0; i < rib; i++) { const u = 0.2 + 0.6 * i / Math.max(1, rib - 1); strip(u - 0.045, u + 0.045, w + 0.0024, m, 1, N); }
    for (let i = 0; i < fr; i++) { const [zc, yc, a] = at0(0.3 + 0.6 * i / fr); at(0, y + yc, z0 + d / 2 + zc, -a, () => bx(w + 0.002, 0.005, d * 0.86, 0, 0, m)); }
    const [zc, yc, a] = at0(1); at(0, y + yc, z0 + d / 2 + zc, -a, () => bx(w + 0.005, 0.011, d + 0.006, 0, 0, foot, { r: 0.003 }));
  }); }
  // a telescopic sight along z, its middle at (y, z)
  function scope(y, z, { L = 0.3, r = 0.0155, obj = 0.026, m = X.black, tm = m, ring = X.blued, base = 0.03, caps = false } = {}) {
    const a = z - L / 2, b = z + L / 2;
    tube([[a, r * 1.32], [a + 0.002, r * 1.42], [a + 0.045, r * 1.42], [a + 0.05, r * 1.3], [a + 0.075, r], [b - 0.1, r], [b - 0.055, obj], [b - 0.004, obj], [b, obj - 0.002], [b, obj - 0.004, X.black], [b - 0.012, obj - 0.0045, X.hole]], tm, { y, seg: 24, cap: false });
    tube([[b - 0.012, obj - 0.0045], [b - 0.0115, 0]], X.lens, { y, seg: 20, cap: false }); tube([[a + 0.0045, 0], [a + 0.004, r * 1.18]], X.lensA, { y, seg: 20, cap: false }); tube([[a, r * 1.32], [a, r * 1.18], [a + 0.005, r * 1.18, X.hole]], X.black, { y, seg: 20, cap: false });
    at(0, y, 0, 0, () => { ext(gear(r * 1.5, 26), a + 0.012, a + 0.032, m, { b: 0.0006, seg: 1 }); ext(gear(obj + 0.0006, 30), b - 0.034, b - 0.01, m, { b: 0.0006, seg: 1 }); });
    const c = z - 0.012; bx(r * 2.1, r * 2.1, 0.034, y, c, m, { r: 0.007 });
    for (const [rx, rz, h] of [[-Math.PI / 2, 0, 0.026], [0, Math.PI / 2, 0.02], [0, -Math.PI / 2, 0.02]]) at(0, y, c, rx, () => { tube([[0, 0.0085], [r + 0.004, 0.0085]], m, { seg: 14 }); ext(gear(0.0125, 22), r + 0.003, r + h * 0.62, m, { b: 0.0008, seg: 1 }); tube([[r + h * 0.62, 0.0118], [r + h * 0.8, 0.0118], [r + h * 0.84, 0.0105]], m, { seg: 18 }); }, rz);
    for (const q of [a + 0.09, b - 0.115]) { tube([[q - 0.009, r + 0.0032], [q - 0.008, r + 0.0042], [q + 0.008, r + 0.0042], [q + 0.009, r + 0.0032]], ring, { y, seg: 20 }); bx(0.022, base - r, 0.018, y - r - (base - r) / 2, q, ring); both(s => { bx(0.007, 0.009, 0.016, y, q, ring, { x: s * (r + 0.0055) }); screw(s, r + 0.0088, y, q, 0.0026, X.steel); }); }
    if (caps) at(0, y + obj, b, -1.9, () => tube([[0, obj + 0.0015], [0.004, obj + 0.0015]], m, { y: obj, seg: 22 }));
  }
  // a small reflex sight on a rail at y
  function redDot(y, z, m = X.black) {
    bx(0.024, 0.01, 0.05, y + 0.005, z, m); prof([[z - 0.02, y + 0.01], [z + 0.022, y + 0.01], [z + 0.022, y + 0.04, 0.007], [z - 0.02, y + 0.034, 0.007]], 0.034, m, { b: 0.0025 });
    for (const [q, l] of [[z + 0.0222, X.lens], [z - 0.0202, X.lensA]]) tube([[0, 0.0118], [0.0003, 0.0118]], l, { y: y + 0.024, z: q < z ? q - 0.0003 : q, seg: 18 }); tube([[0, 0.005], [0.004, 0.005], [0.005, 0.004]], m, { ax: "x", x: -0.022, y: y + 0.024, z, seg: 12 }); screw(1, 0.0168, y + 0.024, z - 0.008); screw(1, 0.0168, y + 0.016, z + 0.012, 0.003);
  }
  // a holographic sight on a rail at y: a hooded window you look through, with the electronics under it
  function holo(y, z, m = X.black) {
    const c = y + 0.0345, w = 0.021, h = 0.0185;                          // the middle of the window; half its outside
    bx(0.036, 0.013, 0.094, y + 0.0065, z, m, { r: 0.003, b: 0.0025 }); prof([[z - 0.047, y + 0.012], [z + 0.006, y + 0.012], [z + 0.006, y + 0.017, 0.002], [z - 0.047, y + 0.0155, 0.003]], 0.036, m, { b: 0.0025 });
    const out = [[-w, c - h - 0.002, 0.003], [w, c - h - 0.002, 0.003], [w, c + h * 0.62, 0.005], [w * 0.7, c + h, 0.005], [-w * 0.7, c + h, 0.005], [-w, c + h * 0.62, 0.005]], hole = [[-w + 0.0034, c - h + 0.0034, 0.003], [-w + 0.0034, c + h * 0.55, 0.004], [-w * 0.66, c + h - 0.0032, 0.004], [w * 0.66, c + h - 0.0032, 0.004], [w - 0.0034, c + h * 0.55, 0.004], [w - 0.0034, c - h + 0.0034, 0.003]];
    ext(out, z - 0.012, z + 0.03, m, { b: 0.0012, holes: [hole] }); both(s => { prof([[z - 0.012, y + 0.008, 0.002], [z + 0.03, y + 0.008, 0.002], [z + 0.026, y + 0.024, 0.004], [z - 0.006, y + 0.024, 0.004]], 0.003, m, { x: s * (w + 0.0008) }); screw(s, w + 0.0023, y + 0.0135, z + 0.018, 0.003); screw(s, w + 0.0023, y + 0.0135, z - 0.002, 0.0024); screw(s, 0.018, y + 0.0065, z - 0.036, 0.0032); });
    for (const x of [-0.0075, 0.0075]) at(x, y + 0.0145, z - 0.0475, 0, () => bx(0.0095, 0.0055, 0.002, 0, 0, X.rubber, { r: 0.0015 })); tube([[0, 0.0078], [0.026, 0.0078], [0.028, 0.0066]], m, { ax: "x", x: -0.012, y: y + 0.0065, z: z + 0.04, seg: 22 }); at(0.0145, y + 0.0065, z - 0.02, 0, () => { bx(0.009, 0.007, 0.03, 0, 0, X.blued, { x: 0.006, r: 0.002 }); });
    part("glass", () => { bx((w - 0.0032) * 2, (h - 0.002) * 1.9, 0.0008, c - 0.0004, z + 0.022, X.lens, { r: 0.004, b: 0 }); }); return [c, z + 0.0215];
  }
  // a sight folded down on the rail
  const folded = (y, z, m = X.black) => { bx(0.022, 0.007, 0.03, y + 0.0035, z, m, { r: 0.002 }); prof([[z - 0.014, y + 0.007], [z + 0.016, y + 0.007], [z + 0.016, y + 0.0105, 0.001], [z - 0.01, y + 0.0115, 0.002]], 0.012, m); pin(1, 0.011, y + 0.004, z - 0.01, 0.002); };
  const can = (y, z0, z1, r, m, holes = 0) => { tube([[z0, r * 0.8], [z0 + 0.004, r], [z1 - 0.004, r], [z1, r * 0.86], [z1, 0.005, X.steel], [z1 - 0.03, 0.005, X.hole]], m, { y, seg: 24, cap: false }); tube([[z1 - 0.03, 0.005], [z1 - 0.0299, 0]], X.hole, { y, cap: false }); for (let i = 0; i < holes; i++) for (let k = 0; k < 8; k++) at(0, y, z0 + 0.02 + i * 0.012, 0, () => tube([[0, 0.0022], [0.0002, 0.0022]], X.hole, { ax: "y", y: r, seg: 8 }), 0, (k + (i % 2) / 2) * Math.PI / 4); };
  const brake = (y, z, r, m = X.black, n = 3) => { tube([[z, r * 0.85], [z + 0.003, r], [z + 0.045, r], [z + 0.048, r * 0.85], [z + 0.048, 0.0048, X.steel], [z + 0.02, 0.0048, X.hole]], m, { y, cap: false }); tube([[z + 0.02, 0.0048], [z + 0.0201, 0]], X.hole, { y, cap: false }); for (let i = 0; i < n; i++) both(s => slot(s, r - 0.0001, y, z + 0.011 + i * 0.011, r * 1.1, 0.0055)); };
  const bipod = (y, z, m = X.black, down = 1.45) => { bx(0.034, 0.016, 0.022, y, z, m); both(s => at(s * 0.014, y - 0.002, z, -down + Math.PI, () => { tube([[0, 0.0055], [0.075, 0.0055], [0.076, 0.004], [0.15, 0.004]], m, { seg: 10 }); tube([[0.07, 0.0068], [0.082, 0.0068]], m, { seg: 10 }); tube([[0.148, 0.003], [0.15, 0.007], [0.158, 0.0075], [0.162, 0.005]], X.rubber, { seg: 10 }); }, s * 0.05)); };
