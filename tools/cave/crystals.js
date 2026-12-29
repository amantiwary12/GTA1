/* ==== CRYSTALS START ==== (made from tools/cave/crystals.js by install.mjs: don't edit it in the page)
   The cave's crystals. Each of the five shapes is cut out of 13 planes (six uneven sides, six faces at the tip, the foot), and the same
   planes are in the shader: the light that goes in at a facet is bent, followed to the facet it leaves by, thrown back there or let out,
   and coloured by the way it went; on the way it meets the milky foot, veils of bubbles and cracks. Solid, so no sorting and no overdraw.
   A crystal must be its own (instanced) mesh with one of CRYS.shapes: merged or bent shapes no longer fit their planes. */
const CRYS = (() => {
  let sd = 4711; const rn = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + (b - a) * sd / 2147483647; }, NP = 13, all = [];
  const cut = n => {
    const pl = [], top = [1.06, 1.14, 1.22, 1.0, 1.1][n]; let a0 = rn(0, 1);
    for (let i = 0; i < 6; i++) { const a = a0 + i * Math.PI / 3 + rn(-0.13, 0.13), t = rn(0.03, 0.06), c = Math.sqrt(1 - t * t); pl.push([Math.cos(a) * c, t, Math.sin(a) * c, rn(0.142, 0.205)]); }
    for (let i = 0; i < 6; i++) { const a = a0 + i * Math.PI / 3 + rn(-0.1, 0.1), f = rn(0.42, 0.6); pl.push([Math.cos(a) * Math.cos(f), Math.sin(f), Math.sin(a) * Math.cos(f), Math.sin(f) * (top - (i % 2 ? rn(0, 0.05) : rn(0.02, 0.13)))]); }
    pl.push([0, -1, 0, 0.08]); all.push(...pl);
    const P = [], N = [], v = (x, y, z) => new THREE.Vector3(x, y, z);
    pl.forEach(([x, y, z, w], i) => { const nn = v(x, y, z), u = v(0, 1, 0).cross(nn); if (u.lengthSq() < 1e-4) u.set(1, 0, 0); u.normalize(); const t = nn.clone().cross(u), o = nn.clone().multiplyScalar(w); let F = [[-4, -4], [4, -4], [4, 4], [-4, 4]].map(([p, q]) => o.clone().addScaledVector(u, p).addScaledVector(t, q));
      pl.forEach(([a, b, c, d], j) => { if (j === i || !F.length) return; const m = v(a, b, c), R = []; F.forEach((p, k) => { const q = F[(k + 1) % F.length], e = m.dot(p) - d, f = m.dot(q) - d; if (e <= 0) R.push(p); if ((e < 0) !== (f < 0) && e !== f) R.push(p.clone().lerp(q, e / (e - f))); }); F = R; });
      for (let k = 1; k + 1 < F.length; k++) for (const p of [F[0], F[k], F[k + 1]]) { P.push(p.x, p.y, p.z); N.push(x, y, z); } });
    const g = new THREE.BufferGeometry(), c = P.length / 3; g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aS", new THREE.BufferAttribute(new Float32Array(c).fill(n), 1)); return g;
  };
  const shapes = [0, 1, 2, 3, 4].map(cut), PL = all.map(a => new THREE.Vector4(...a));
  const mat = (tint, glow) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: glow, emissiveIntensity: 0.9, roughness: 0.14, metalness: 0 }); m.name = "crystal"; m.userData.e0 = 0.9; m.userData.tint = { value: new THREE.Color(tint) }; m.customProgramCacheKey = () => "crystal2";
    m.onBeforeCompile = sh => {
      sh.uniforms.uPl = { value: PL }; sh.uniforms.uTint = m.userData.tint;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aS; varying vec3 vCP, vCW, vI0, vI1, vI2; varying float vS, vSd;").replace("#include <begin_vertex>", `#include <begin_vertex>
  { mat4 cM = modelMatrix;
  #ifdef USE_INSTANCING
    cM = modelMatrix * instanceMatrix;
  #endif
    mat3 cI = inverse(mat3(cM)); vI0 = cI[0]; vI1 = cI[1]; vI2 = cI[2]; vCP = position; vCW = (cM * vec4(position, 1.0)).xyz; vS = aS; vSd = fract(sin(dot(cM[3].xyz, vec3(12.99, 78.23, 37.72))) * 4375.5); }`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
uniform vec4 uPl[${PL.length}]; uniform vec3 uTint; varying vec3 vCP, vCW, vI0, vI1, vI2; varying float vS, vSd; vec3 cGlow; float cH, cEdge, cFace;
float ch3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float cn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
  return mix(mix(mix(ch3(i), ch3(i + e.yxx), f.x), mix(ch3(i + e.xyx), ch3(i + e.yyx), f.x), f.y), mix(mix(ch3(i + e.xxy), ch3(i + e.yxy), f.x), mix(ch3(i + e.xyy), ch3(i + e.yyy), f.x), f.y), f.z); }
// what a ray sees of the cave: black rock, a breath of blue from above, a few lamps and other crystals
vec3 cEnv(vec3 d) { float a = cn(d * 3.1 + vSd * 9.0), b = cn(d * 7.0 + 4.0); return vec3(0.012, 0.014, 0.02) + vec3(0.05, 0.07, 0.11) * smoothstep(-0.2, 1.0, d.y) + (uTint * 0.75 + 0.25) * smoothstep(0.66, 0.84, a) * 0.85 + vec3(1.0, 0.72, 0.42) * smoothstep(0.78, 0.9, b) * 0.9; }
float cOut(vec3 o, vec3 d, out vec3 n) { float t = 1e3; n = vec3(0.0, 1.0, 0.0); int k = int(vS + 0.5) * ${NP}; for (int i = 0; i < ${NP}; i++) { vec4 p = uPl[k + i]; float q = dot(p.xyz, d); if (q > 1e-5) { float u = (p.w - dot(p.xyz, o)) / q; if (u < t) { t = u; n = p.xyz; } } } return max(t, 0.0); }`)
        .replace("#include <color_fragment>", `#include <color_fragment>
{ int k = int(vS + 0.5) * ${NP}; float a = 9.0, b = 9.0; for (int i = 0; i < ${NP} - 1; i++) { float d = uPl[k + i].w - dot(uPl[k + i].xyz, vCP); if (d < a) { b = a; a = d; cFace = float(i); } else if (d < b) b = d; }
  float w = fwidth(b) + 0.0015; cEdge = 1.0 - smoothstep(0.0, w + 0.007, b); float far1 = 1.0 - smoothstep(0.004, 0.02, fwidth(vCP.y));
  float st = cn(vec3(cFace * 7.0 + vSd * 20.0, vCP.y * 85.0, 0.0)) * 0.6 + cn(vec3(cFace * 3.0, vCP.y * 260.0, vSd * 9.0)) * 0.4;      // (growth lines across the sides)
  cH = (cFace < 5.5 ? st * 0.0035 : cn(vCP * 40.0) * 0.0012) * far1; diffuseColor.rgb = mix(uTint, vec3(1.0), 0.35) * (0.05 + 0.22 * smoothstep(0.34, 0.0, vCP.y) + 0.3 * cEdge); }`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(0.07 + 0.35 * smoothstep(0.5, 0.8, cn(vCP * vec3(14.0, 6.0, 14.0) + vSd * 30.0)) + 0.4 * smoothstep(0.25, 0.0, vCP.y) + 0.25 * cEdge, 0.05, 0.9);")
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection; normal = normalize(abs(det) * normal - sign(det) * (dFdx(cH) * r1 + dFdy(cH) * r2)); }`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
{ mat3 I = mat3(vI0, vI1, vI2); vec3 V0 = normalize(vCW - cameraPosition), N0 = inverseTransformDirection(normal, viewMatrix), R = refract(V0, N0, 0.645), o = vCP, col = vec3(0.0), thr = vec3(1.0), glow = totalEmissiveRadiance;
  float fr = 0.045 + 0.955 * pow(1.0 - clamp(-dot(V0, N0), 0.0, 1.0), 5.0), j = ch3(vec3(gl_FragCoord.xy, 3.0));
  for (int k = 0; k < 3; k++) {
    vec3 d = I * R, n; float t = min(cOut(o, d, n), 6.0);
    for (int i = 0; i < 3; i++) { vec3 q = o + d * t * (float(i) + 0.25 + 0.5 * j) / 3.0; float milk = smoothstep(0.42, 0.0, q.y) * 0.85, c1 = cn(q * vec3(9.0, 4.0, 9.0) + vSd * 40.0), veil = smoothstep(0.55, 0.8, c1) * 0.4, crack = smoothstep(0.035, 0.0, abs(cn(q * vec3(5.0, 3.4, 5.0) + vSd * 17.0) - 0.5)) * smoothstep(0.45, 0.6, c1);
      float s = 1.0 - exp(-t * (milk * 3.0 + veil * 1.6 + crack * 5.0) / 3.0 * 2.2); vec3 lit = glow * (0.045 + 0.2 * smoothstep(0.8, 0.0, q.y)) + mix(uTint, vec3(1.0), 0.4) * 0.05 + glow * crack * 0.45; col += thr * lit * s; thr *= 1.0 - s; }
    thr *= exp(-(1.06 - uTint) * t * 1.7); vec3 m = normalize(n * I); vec3 T = refract(R, -m, 1.55); float leave = dot(T, T) < 0.01 ? 0.0 : 0.88; if (leave > 0.0) col += thr * cEnv(T) * leave;
    thr *= 1.0 - leave; if (k == 2 || max(thr.r, max(thr.g, thr.b)) < 0.03) { col += thr * (glow * 0.06 + 0.01); break; } o += d * t; o -= n * 1e-4; R = reflect(R, m);
  }
  totalEmissiveRadiance = col * (1.0 - fr) + cEnv(reflect(V0, N0)) * fr + glow * cEdge * 0.10; }`);
    };
    return m;
  };
  const mats = [mat(0x9be8ff, 0x2fc8ff), mat(0xc79bff, 0x8a45ff), mat(0xffa3d6, 0xff4fae), mat(0xa9f59a, 0x4fea62)];
  // one mesh for each shape, out of a list of places; every cluster also gets a skirt of small ones and stands on broken rock
  const put = (list, k, group) => shapes.forEach((g, n) => { const mine = list.filter((m, j) => j % 5 === n); if (!mine.length) return null; const im = new THREE.InstancedMesh(g, mats[k], mine.length); mine.forEach((m, j) => im.setMatrixAt(j, m)); group.add(im); return im; });
  const feet = [], small = [[], [], [], []], up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), M = new THREE.Matrix4();
  const skirt = (at, dir, s, kind) => {
    const big = s > 1.2, n = big ? 26 : 7, x = d.clone().set(1, 0.3, 0.2).cross(dir).normalize(), z = x.clone().cross(dir), pt = new THREE.Vector3();
    for (let i = 0; i < n; i++) { const a = rn(0, 6.28), r = s * rn(0.15, big ? 0.62 : 0.5), h = s * rn(0.1, 0.3) * (big ? 0.8 : 1); pt.copy(at).addScaledVector(x, Math.cos(a) * r).addScaledVector(z, Math.sin(a) * r).addScaledVector(dir, -0.03); d.copy(dir).multiplyScalar(0.8).addScaledVector(x, Math.cos(a) * rn(0.2, 0.9)).addScaledVector(z, Math.sin(a) * rn(0.2, 0.9)).normalize(); small[kind].push(M.compose(pt, q.setFromUnitVectors(up, d), new THREE.Vector3(h, h * rn(1.6, 3.2), h)).clone()); }
    for (let i = 0; i < (big ? 9 : 3); i++) { const a = rn(0, 6.28), r = s * rn(0, big ? 0.6 : 0.3), h = s * rn(0.12, big ? 0.26 : 0.3); pt.copy(at).addScaledVector(x, Math.cos(a) * r).addScaledVector(z, Math.sin(a) * r).addScaledVector(dir, -h * 0.35); feet.push(M.compose(pt, q2.set(rn(-1, 1), rn(-1, 1), rn(-1, 1), rn(-1, 1)).normalize(), new THREE.Vector3(h, h * 0.8, h)).clone()); }
  };
  const finish = (group, stone) => { small.forEach((l, k) => put(l, k, group)); ROCK_LO.forEach((g, n) => { const mine = feet.filter((m, j) => j % ROCK_LO.length === n); if (!mine.length) return; const im = new THREE.InstancedMesh(g, stone, mine.length); mine.forEach((m, j) => im.setMatrixAt(j, m)); im.receiveShadow = true; group.add(im); }); };
  // a stalagmite: drips have built it up in rings, thick and thin (one unit high and wide, on its foot)
  const drip = n => { const p = [], S = 22; for (let i = 0; i <= S; i++) { const y = i / S, r = (1 - y) ** 0.72 * (0.86 + 0.13 * Math.sin(y * 19 + n * 2) + 0.07 * Math.sin(y * 47 + n)) * (1 + 0.55 * Math.max(0, 0.14 - y) / 0.14); p.push(new THREE.Vector2(i === S ? 0 : Math.max(0.035, r), y)); } const g = new THREE.LatheGeometry(p, 14), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), t = Math.atan2(z, x), k = 1 + 0.09 * Math.sin(t * 3 + y * 7 + n) + 0.05 * Math.sin(t * 7 - y * 11), w = 0.16 * Math.sin(y * 4 + n * 3) * y; a.setXYZ(i, x * k + w, y, z * k + w * 0.6); } g.computeVertexNormals(); return g; };
  return { shapes, mats, put, skirt, finish, drip };
})();
/* ==== CRYSTALS END ==== */
