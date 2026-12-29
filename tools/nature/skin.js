/* ==== HIDES START ==== (made from tools/nature by install.mjs: don't edit it in the page)
   What living things are covered with. HIDES.grow gives an animal one continuous body (a smooth union of ellipsoids and
   tapered limbs, meshed once per shape and bent at the joints by its bones) with fur, wool or feathers; HIDES.person
   gives people's scanned pictures depth, skin and cloth; HIDES.bone is old bone and leather (skeletons, monsters). */
const HIDES = { made: new Map() };
{
  const NOISE = `
float hdH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float hdN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hdH(i), hdH(i + vec3(1, 0, 0)), f.x), mix(hdH(i + vec3(0, 1, 0)), hdH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hdH(i + vec3(0, 0, 1)), hdH(i + vec3(1, 0, 1)), f.x), mix(hdH(i + vec3(0, 1, 1)), hdH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
vec3 hdB(vec3 sp, vec3 n, vec2 dh, float fd) { vec3 sx = dFdx(sp), sy = dFdy(sp), a = cross(sy, n), b = cross(n, sx); float det = dot(sx, a) * fd; return normalize(abs(det) * n - sign(det) * (dh.x * a + dh.y * b)); }
`;
  const patch = (mat, key, fn) => { const old = Object.hasOwn(mat, "onBeforeCompile") ? mat.onBeforeCompile : null, k0 = Object.hasOwn(mat, "customProgramCacheKey") ? mat.customProgramCacheKey() : ""; mat.onBeforeCompile = (sh, r) => { old?.(sh, r); fn(sh); }; mat.customProgramCacheKey = () => key + k0; return mat; };
  const swap = (sh, w, a, b) => { sh[w] = sh[w].replace(a, () => b); };

  // ---- bone and leather: by the corner's own colour, light is bone and dark is hide ----
  HIDES.bone = mat => patch(mat, "hdBone", sh => {
    swap(sh, "vertexShader", "#include <common>", "#include <common>\nvarying vec3 vHd;"); swap(sh, "vertexShader", "#include <begin_vertex>", "#include <begin_vertex>\n  vHd = position;");
    swap(sh, "fragmentShader", "#include <common>", "#include <common>\nvarying vec3 vHd;" + NOISE);
    swap(sh, "fragmentShader", "#include <color_fragment>", `#include <color_fragment>
  float hdh = 0.0, hdr = 0.0; { vec3 p = vHd; float px = length(fwidth(p)), f1 = 1.0 - smoothstep(0.003, 0.02, px), f2 = 1.0 - smoothstep(0.03, 0.2, px), L = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), b = smoothstep(0.12, 0.34, L);
    float big = hdN(p * 1.7 + 3.0), mid = hdN(p * 9.0), cr = abs(hdN(p * vec3(13.0, 5.0, 13.0) + big * 3.0) - 0.5), fine = f1 > 0.0 ? hdN(p * 95.0) : 0.5, fib = f1 > 0.0 ? hdN(p * vec3(150.0, 26.0, 150.0)) : 0.5;
    float crack = (1.0 - smoothstep(0.0, 0.035, cr)) * smoothstep(0.42, 0.62, mid) * f2, stain = smoothstep(0.35, 0.8, big * 0.6 + mid * 0.45), pit = smoothstep(0.7, 0.85, fine) * f1;
    vec3 bone = diffuseColor.rgb * mix(vec3(1.0, 0.93, 0.8), vec3(0.62, 0.45, 0.27), stain * 0.8) * (0.86 + 0.28 * fib); bone = mix(bone, vec3(0.09, 0.055, 0.03), crack * 0.75 + pit * 0.35);
    float wr = abs(hdN(p * vec3(24.0, 60.0, 24.0)) - 0.5) * 2.0; vec3 hide = diffuseColor.rgb * (0.6 + 0.75 * mix(0.5, wr, f2)) * mix(vec3(1.0), vec3(1.25, 0.85, 0.75), mid);
    diffuseColor.rgb = mix(hide, bone, b); hdh = mix(wr * 0.0035 * f2, (fib - 0.5) * 0.0016 * f1 - crack * 0.006 - pit * 0.002 + mid * 0.006 * f2, b); hdr = mix(-0.22 * wr, 0.12 * stain - 0.12 * fib, b); }`);
    swap(sh, "fragmentShader", "#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n  roughnessFactor = clamp(roughnessFactor + hdr, 0.25, 1.0);");
    swap(sh, "fragmentShader", "#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n  normal = hdB(-vViewPosition, normal, vec2(dFdx(hdh), dFdy(hdh)), faceDirection);");
  });

  // ---- people: folds from the picture's own light and dark, a weave on cloth, soft red light through skin, wet eyes ----
  HIDES.cloth = mat => patch(mat, "hdMan" + (/head/i.test(mat.name) ? "H" : /hair/i.test(mat.name) ? "R" : "B"), sh => {
    const head = /head/i.test(mat.name) ? "1.0" : "0.0", hair = /hair/i.test(mat.name) ? "1.0" : "0.0";
    swap(sh, "fragmentShader", "#include <common>", "#include <common>" + NOISE + "float hdS = 0.0, hdE = 0.0; vec3 hdC = vec3(0.0);\n");
    swap(sh, "fragmentShader", "#include <map_fragment>", `#include <map_fragment>
  { vec3 c = diffuseColor.rgb; hdC = c; hdS = smoothstep(0.03, 0.08, c.r) * smoothstep(0.8, 0.68, c.g / max(c.r, 0.001)) * smoothstep(1.02, 0.88, c.b / max(c.g, 0.001)) * (1.0 - ${hair}); float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)); hdE = ${head} * (1.0 - hdS) * smoothstep(0.25, 0.45, mx) * smoothstep(0.35, 0.15, (mx - mn) / max(mx, 0.01)); }`);
    swap(sh, "fragmentShader", "#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
  roughnessFactor = mix(mix(max(roughnessFactor, 0.86), 0.5, ${hair}), mix(0.66, 0.47, ${head}), hdS); roughnessFactor = mix(roughnessFactor, 0.12, hdE);`);
    swap(sh, "fragmentShader", "#include <normal_fragment_maps>", `#include <normal_fragment_maps>
#ifdef USE_MAP
  { vec2 ts = vec2(textureSize(map, 0)), dx = dFdx(vMapUv), dy = dFdy(vMapUv); float px = max(length(dx * ts), length(dy * ts)), fd = 1.0 - smoothstep(1.0, 5.0, px);
    if (fd > 0.0) { const vec3 lw = vec3(0.3, 0.59, 0.11); float st = max(1.0, 1.2 / max(px, 0.001)); vec2 ex = dx * st, ey = dy * st; float h0 = sqrt(dot(texture2D(map, vMapUv).rgb, lw)); vec2 dh = vec2(sqrt(dot(texture2D(map, vMapUv + ex).rgb, lw)), sqrt(dot(texture2D(map, vMapUv + ey).rgb, lw))) - h0;
      dh = clamp(dh / st, -0.12, 0.12) * mix(0.011, 0.0045, hdS) * fd;
      float wf = (1.0 - smoothstep(0.12, 0.5, px)) * (1.0 - hdS) * (1.0 - hdE) * (1.0 - ${hair}) * (1.0 - ${head}); if (wf > 0.0) { vec2 q = vMapUv * ts * 3.6; float w = sin(q.x) * sin(q.y); dh += vec2(dFdx(w), dFdy(w)) * 0.00016 * wf; diffuseColor.rgb *= 1.0 + 0.07 * w * wf; }
      normal = hdB(-vViewPosition, normal, dh, faceDirection); } }
#endif`);
    swap(sh, "fragmentShader", "#include <lights_fragment_end>", `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
  { float nl = dot(normal, directionalLights[0].direction), w = max(0.0, (nl + 0.4) / 1.4) - max(0.0, nl); reflectedLight.directDiffuse += hdS * hdC * vec3(0.5, 0.13, 0.07) * directionalLights[0].color * w * (0.05 + 0.23 * ${head}); }
#endif
  { float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0); reflectedLight.indirectDiffuse *= 1.0 + rim * mix(0.7, 0.25, hdS); }`);
  });
  HIDES.person = done => gltf => { try { if (!globalThis.process?.versions?.node) gltf.scene.traverse(o => { if (o.isMesh) for (const m of [o.material].flat()) if (m.isMeshStandardMaterial && m.map && !m.hdDone) { m.hdDone = true; HIDES.cloth(m); } }); } catch (e) { console.warn("HIDES.person", e); } done?.(gltf); };

  // ---- an animal's coat: the joined animal's material, with strands along the body (aHd: how much coat, which way it lies, wool, feathers) ----
  HIDES.mat = () => HIDES.fur ??= patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, name: "coat" }), "hdFur", sh => {
    swap(sh, "vertexShader", "#include <common>", "#include <common>\nattribute vec3 aRM; attribute vec4 aHd; varying vec3 vRM, vHd; varying vec4 vHk;"); swap(sh, "vertexShader", "#include <begin_vertex>", "#include <begin_vertex>\n  vRM = aRM; vHd = position; vHk = aHd;");
    swap(sh, "fragmentShader", "#include <common>", "#include <common>\nvarying vec3 vRM, vHd; varying vec4 vHk;" + NOISE);
    swap(sh, "fragmentShader", "#include <color_fragment>", `#include <color_fragment>
  float hdh = 0.0; if (vHk.x > 0.02) { vec3 p = vHd; float px = length(fwidth(p)), f1 = 1.0 - smoothstep(0.0025, 0.011, px), f2 = 1.0 - smoothstep(0.005, 0.03, px), h1 = 0.5, h2 = 0.5; p += 0.035 * (vec3(hdN(p * 7.0), hdN(p * 7.0 + 9.0), hdN(p * 7.0 + 21.0)) - 0.5);
    vec3 s = mix(vec3(1.0, 1.0, 0.13), vec3(1.0, 0.13, 1.0), vHk.y); s = mix(s, vec3(0.34), vHk.z); s = mix(s, vec3(0.55, 0.4, 0.4), vHk.w);
    if (f1 > 0.0) h1 = mix(0.5, hdN(p * s * 230.0), f1); if (f2 > 0.0) h2 = mix(0.5, hdN(p * s * 105.0 + 5.0), f2);
    float h = h1 * 0.55 + h2 * 0.45, m = hdN(vHd * 4.2); diffuseColor.rgb *= 1.0 + vHk.x * ((h - 0.5) * 0.85 + (m - 0.5) * 0.3); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.115, 0.07), 0.45 * vHk.x * smoothstep(0.28, 0.0, vHd.y) * smoothstep(0.35, 0.7, hdN(vHd * 11.0)));
    hdh = vHk.x * ((h1 - 0.5) * 0.0035 + (h2 - 0.5) * mix(0.0042, 0.02, vHk.z)); }`);
    swap(sh, "fragmentShader", "#include <roughnessmap_fragment>", "float roughnessFactor = vRM.x;"); swap(sh, "fragmentShader", "#include <metalnessmap_fragment>", "float metalnessFactor = vRM.y;");
    swap(sh, "fragmentShader", "#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n  if (vHk.x > 0.02) normal = hdB(-vViewPosition, normal, vec2(dFdx(hdh), dFdy(hdh)), faceDirection);");
    swap(sh, "fragmentShader", "#include <lights_fragment_end>", "#include <lights_fragment_end>\n  { float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.5) * vHk.x; reflectedLight.indirectDiffuse *= 1.0 + rim * 1.1; reflectedLight.directDiffuse *= 1.0 + rim * 0.5; }");
  });

  // ---- paint that is used outdoors: dust from below, streaks from the seams, chips and dull patches (army, air, road) ----
  const WEAR = { army: [1.0, 0.75, 1.0], air: [0.12, 0.32, 0.12], road: [0.22, 0.05, 0.04] };
  HIDES.worn = (mat, kind = "army") => { if (globalThis.process?.versions?.node || !mat || mat.hdWorn) return mat; mat.hdWorn = true; const W = WEAR[kind].map(v => v.toFixed(2)); patch(mat, "hdWorn" + kind, sh => {
    swap(sh, "vertexShader", "#include <common>", "#include <common>\nvarying vec3 vHd, vHn;"); swap(sh, "vertexShader", "#include <begin_vertex>", "#include <begin_vertex>\n  vHd = position; vHn = normal;"); swap(sh, "fragmentShader", "#include <common>", "#include <common>\nvarying vec3 vHd, vHn; uniform sampler2D uHdT;\nfloat hdT(vec2 q, float f) { return texture2D(uHdT, q * f * 0.0625).r; }"); sh.uniforms.uHdT = { value: HIDES.noise() };
    swap(sh, "fragmentShader", "#include <lights_physical_fragment>", `{ vec3 p = vHd, an = abs(vHn); vec2 q = an.y > max(an.x, an.z) ? p.xz : an.x > an.z ? p.zy : p.xy; float px = length(fwidth(p)), f1 = 1.0 - smoothstep(0.004, 0.03, px), f2 = 1.0 - smoothstep(0.03, 0.2, px), up = max(vHn.y, 0.0), n1 = hdT(q + 3.0, 1.3), n2 = f2 > 0.0 ? hdT(q, 7.0) : 0.5, n3 = f1 > 0.0 ? hdT(q, 60.0) : 0.5;
    float low = smoothstep(1.65, 0.2, p.y + (n2 - 0.5) * 0.7), dust = clamp((low * (0.55 + 0.6 * n2) + up * smoothstep(0.4, 0.8, n1) * 0.35) * ${W[0]}, 0.0, 0.72), streak = f2 <= 0.0 ? 0.0 : smoothstep(0.55, 0.85, hdT(q * vec2(1.0, 0.07), 11.0)) * (1.0 - up) * 0.62 * ${W[1]} * f2, chip = smoothstep(0.73, 0.8, n3 * 0.45 + n2 * 0.55) * f1 * ${W[2]} * 0.7;
    diffuseColor.rgb *= 1.0 + (n1 - 0.5) * 0.22 * ${W[1]}; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.5, 0.45, 0.4), streak); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.085, 0.07), chip); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.2, 0.15, 0.095), vec3(0.105, 0.075, 0.048), n1), dust);
    roughnessFactor = clamp(mix(roughnessFactor + (n2 - 0.5) * 0.18 * ${W[1]}, 0.95, dust), 0.05, 1.0); metalnessFactor *= 1.0 - dust; }
  #include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
  { float d = smoothstep(1.0, 0.1, vHd.y + (hdT(vHd.xz + vHd.y, 7.0) - 0.5) * 0.7) * ${W[0]}; material.clearcoat *= 1.0 - 0.75 * d; material.clearcoatRoughness = clamp(material.clearcoatRoughness + 0.35 * d, 0.03, 1.0); }
#endif`); }); const c0 = mat.clone; mat.clone = function () { const m = c0.call(this); delete m.hdWorn; return HIDES.worn(m, kind); }; return mat; };
  // (smooth noise with 16 cells across, as a picture that repeats: cheaper than working it out)
  HIDES.noise = () => { if (HIDES.nt) return HIDES.nt; const n = 256, d = new Uint8Array(n * n * 4), g = []; let q = 11; for (let i = 0; i < 256; i++) g.push((q = q * 16807 % 2147483647) / 2147483647); const s = t => t * t * (3 - 2 * t); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / 16, Y = y / 16, i = Math.floor(X), j = Math.floor(Y), u = s(X - i), v = s(Y - j), G = (a, b) => g[(a & 15) + (b & 15) * 16], a = G(i, j) + (G(i + 1, j) - G(i, j)) * u, b = G(i, j + 1) + (G(i + 1, j + 1) - G(i, j + 1)) * u; d.fill(Math.round((a + (b - a) * v) * 255), (y * n + x) * 4, (y * n + x) * 4 + 4); } const t = HIDES.nt = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
  // ---- a big paved ground (on top of REAL.skin): slabs with tarred joints, stains, tyre marks, cracks ----
  HIDES.slab = (mat, w, d) => mat?.userData.hdSlab || !REAL.ok ? mat : (mat.userData.hdSlab = true, mat.needsUpdate = true, patch(mat, "hdSlab" + w, sh => { sh.uniforms.uHdT = { value: HIDES.noise() }; swap(sh, "fragmentShader", "#include <common>", "#include <common>\nuniform sampler2D uHdT;");
    swap(sh, "fragmentShader", "#include <lights_physical_fragment>", `if (fN.y > 0.7) { vec2 p = fW.xz, g = p / vec2(${w}.0, ${d}.0), c = floor(g), e = (0.5 - abs(fract(g) - 0.5)) * vec2(${w}.0, ${d}.0); float px = max(length(fwidth(p)), 0.001), jd = min(e.x, e.y), joint = (1.0 - smoothstep(0.03, 0.05 + px, jd)) * min(1.0, 0.09 / px), n1 = texture2D(uHdT, p * 0.0071 + 0.13).r, n2 = texture2D(uHdT, p * 0.057 + 0.37).r, n3 = px > 0.15 ? 0.5 : texture2D(uHdT, p * 0.31).r;
    float tone = 1.0 + (fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * ${w === 7 ? "0.24" : "0.08"} + (n1 - 0.5) * 0.3, oil = smoothstep(0.72, 0.92, n2 * 0.6 + n1 * 0.4) * 0.38, t = px > 0.6 ? 0.25 : smoothstep(0.62, 0.9, textureLod(uHdT, vec2(p.x * 0.163, p.y * 0.0031), 0.0).r) + smoothstep(0.68, 0.92, textureLod(uHdT, vec2(p.x * 0.0031, p.y * 0.163), 0.0).r), cr = px > 0.15 ? 0.0 : (1.0 - smoothstep(0.0, 0.03, abs(texture2D(uHdT, p * 0.044 + n3 * 0.016 + 0.7).r - 0.5))) * smoothstep(0.55, 0.75, n1) * (1.0 - smoothstep(0.03, 0.15, px));
    diffuseColor.rgb *= tone * (1.0 - oil) * (1.0 - 0.28 * min(t, 1.0) * (0.6 + 0.4 * n3)) * (1.0 - 0.5 * joint) * (1.0 - 0.6 * cr); roughnessFactor = clamp(roughnessFactor - oil * 0.35, 0.2, 1.0); }
  #include <lights_physical_fragment>`); }));
  // ---- a window you can't see into: dark, with the sky and the ground in it ----
  HIDES.pane = mat => mat.userData.hdPane ? mat : (mat.userData.hdPane = true, patch(mat, "hdPane", sh => swap(sh, "fragmentShader", "#include <lights_fragment_end>", `#include <lights_fragment_end>
#if NUM_HEMI_LIGHTS > 0
  { vec3 v = normalize(vViewPosition), r = inverseTransformDirection(reflect(-v, normal), viewMatrix); float fr = 0.22 + 0.78 * pow(1.0 - clamp(dot(v, normal), 0.0, 1.0), 4.0); reflectedLight.indirectSpecular += mix(vec3(0.16, 0.17, 0.13), mix(vec3(0.85, 0.9, 0.95), vec3(0.35, 0.55, 0.9), smoothstep(0.05, 0.7, r.y)), smoothstep(-0.03, 0.04, r.y)) * hemisphereLights[0].skyColor * fr * 0.55; }
#endif`)));
  // ---- crops: cards of painted stalks in rows, moving in the wind ----
  HIDES.crop = (list, wheat) => { const key = wheat ? "wheat" : "green"; let T = HIDES[key]; if (!T) { const cv = document.createElement("canvas"); cv.width = cv.height = 512; const c = cv.getContext("2d"); let q = 7; const R = () => (q = q * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < 46; i++) { const x = 20 + R() * 472, h = (wheat ? 330 : 250) + R() * 130, b = (R() - 0.5) * 60, top = 512 - h, l = 34 + R() * 26, tone = wheat ? `hsl(${39 + R() * 9},${44 + R() * 16}%,` : `hsl(${86 + R() * 22},${36 + R() * 16}%,`, dk = 0.55 + 0.45 * i / 46;
        c.strokeStyle = tone + (wheat ? 46 : 28) * dk + "%)"; c.lineWidth = wheat ? 2.6 : 3.4; c.beginPath(); c.moveTo(x, 512); c.quadraticCurveTo(x, 512 - h * 0.6, x + b, top); c.stroke(); for (let k = 0; k < (wheat ? 2 : 6); k++) { const y = 512 - h * (0.2 + R() * 0.55), s = R() < 0.5 ? -1 : 1, L = 34 + R() * 44; c.fillStyle = tone + (wheat ? 40 : 24 + R() * 14) * dk + "%)"; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * L * 0.5, y - 40, x + s * L, y - 4 + R() * 24); c.quadraticCurveTo(x + s * L * 0.5, y - 24, x, y + 7); c.fill(); }
        if (wheat) for (let k = 0; k < 9; k++) { const y = top - l * 0.6 + k * l * 0.19, X = x + b * (1 + (9 - k) * 0.018); for (const s of [-1, 1]) { c.fillStyle = tone + (56 + R() * 12) * dk + "%)"; c.beginPath(); c.ellipse(X + s * 4, y, 3.6, 7.5, s * 0.45, 0, 7); c.fill(); c.strokeStyle = tone + 64 * dk + "%)"; c.lineWidth = 1.1; c.beginPath(); c.moveTo(X + s * 4, y - 4); c.lineTo(X + s * 13, y - 40); c.stroke(); } } }
      const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9 }); m.onBeforeCompile = sh => { sh.uniforms.uTr = TREE_T; swap(sh, "vertexShader", "#include <common>", "#include <common>\nuniform float uTr;"); swap(sh, "vertexShader", "#include <begin_vertex>", "#include <begin_vertex>\n  { vec3 o = instanceMatrix[3].xyz; float k = position.y * position.y, w = sin(uTr * 1.5 + o.x * 0.35 + o.z * 0.22) * 0.09 + sin(uTr * 3.7 + o.x * 1.9) * 0.025; transformed.x += w * k; transformed.z += w * 0.6 * k; }"); swap(sh, "fragmentShader", "#include <map_fragment>", "#include <map_fragment>\n  diffuseColor.rgb *= 0.45 + 0.65 * vMapUv.y;"); swap(sh, "fragmentShader", "#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n  normal = normalize(vNormal);"); };
      const P = [], N = [], U = [], I = []; for (let k = 0; k < 3; k++) { const a = k * 1.047 + 0.2, x = Math.cos(a) * 0.34, z = Math.sin(a) * 0.34, n = P.length / 3; P.push(-x, 0, -z, x, 0, z, x, 1, z, -x, 1, -z); for (let i = 0; i < 4; i++) N.push(0, 1, 0); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(n, n + 1, n + 2, n, n + 2, n + 3); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); T = HIDES[key] = { g, m }; }
    const im = new THREE.InstancedMesh(T.g, T.m, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color(); list.forEach(([x, y, z, h], i) => { const r = Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1; im.setMatrixAt(i, M.compose(new THREE.Vector3(x + (r - 0.5) * 0.16, y - 0.03, z + (r * 7 % 1 - 0.5) * 0.16), Q.setFromAxisAngle(Y, r * 6.28), new THREE.Vector3(1, h * (0.85 + r * 0.3), 1))); im.setColorAt(i, C.setScalar(0.86 + 0.28 * (r * 3 % 1))); }); im.receiveShadow = true; im.computeBoundingSphere(); im.name = "crop"; scene.add(im); return im; };

  // ---- shapes: E an ellipsoid [x, y, z, rx, ry, rz], C a limb [x, y, z, x, y, z, r0, r1]; b its bone, k how softly it joins ----
  const dist = (p, x, y, z) => {
    if (p.e) { let X = (x - p[0]) / p[3], Y = (y - p[1]) / p[4], Z = (z - p[2]) / p[5]; const k0 = Math.sqrt(X * X + Y * Y + Z * Z); if (k0 < 1e-5) return -Math.min(p[3], p[4], p[5]); X /= p[3]; Y /= p[4]; Z /= p[5]; return k0 * (k0 - 1) / Math.sqrt(X * X + Y * Y + Z * Z); }
    const ax = p[3] - p[0], ay = p[4] - p[1], az = p[5] - p[2], a = x - p[0], b = y - p[1], c = z - p[2], t = Math.max(0, Math.min(1, (a * ax + b * ay + c * az) / p.l)); return Math.hypot(a - ax * t, b - ay * t, c - az * t) - p[6] - (p[7] - p[6]) * t;
  };
  const field = (L, x, y, z) => { let d = 9; for (const p of L) { const q = dist(p, x, y, z), k = p.k, h = Math.max(k - Math.abs(d - q), 0) / k; d = Math.min(d, q) - h * h * k * 0.25; } return d; };
  const mesh = (L, sx, sy, sz, bones, soft) => {
    const lo = [9, 9, 9], hi = [-9, -9, -9], S = [sx, sy, sz]; for (const p of L) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p.e ? p[i] - p[i + 3] : Math.min(p[i] - p[6], p[i + 3] - p[7])); hi[i] = Math.max(hi[i], p.e ? p[i] + p[i + 3] : Math.max(p[i] + p[6], p[i + 3] + p[7])); }
    const n = S.map((s, i) => { lo[i] -= s * 1.6; return Math.ceil((hi[i] + s * 1.6 - lo[i]) / s) + 1; }), F = new Float32Array(n[0] * n[1] * n[2]), at = (i, j, k) => i + n[0] * (j + n[1] * k);
    const near = (T, i, v) => T.filter(p => { const g = p.k + S[i] * 2, a = p.e ? p[i] - p[i + 3] : Math.min(p[i] - p[6], p[i + 3] - p[7]), b = p.e ? p[i] + p[i + 3] : Math.max(p[i] + p[6], p[i + 3] + p[7]); return v > a - g && v < b + g; });      // (only what can reach this row)
    for (let k = 0; k < n[2]; k++) { const z = lo[2] + k * sz, Lz = near(L, 2, z); for (let j = 0; j < n[1]; j++) { const y = lo[1] + j * sy, Ly = near(Lz, 1, y); for (let i = 0; i < n[0]; i++) F[at(i, j, k)] = field(Ly, lo[0] + i * sx, y, z); } }
    const V = new Int32Array(F.length).fill(-1), P = [], I = [];
    for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
      let c = 0, x = 0, y = 0, z = 0; for (let e = 0; e < 12; e++) { const ax = e >> 2, u = e & 1, v = (e >> 1) & 1, o = [0, 0, 0]; o[(ax + 1) % 3] = u; o[(ax + 2) % 3] = v; const q = [...o]; q[ax] = 1; const a = F[at(i + o[0], j + o[1], k + o[2])], b = F[at(i + q[0], j + q[1], k + q[2])]; if ((a < 0) === (b < 0)) continue; const t = a / (a - b); x += o[0] + (q[0] - o[0]) * t; y += o[1] + (q[1] - o[1]) * t; z += o[2] + (q[2] - o[2]) * t; c++; }
      if (c) { V[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / c) * sx, lo[1] + (j + y / c) * sy, lo[2] + (k + z / c) * sz); } }
    const st = [1, n[0], n[0] * n[1]]; for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const q = at(i, j, k); for (let ax = 0; ax < 3; ax++) { const a = F[q] < 0, b = F[q + st[ax]] < 0; if (a === b) continue; const u = st[(ax + 1) % 3], v = st[(ax + 2) % 3], A = V[q], B = V[q - u], C = V[q - u - v], D = V[q - v]; if (a) I.push(A, B, C, A, C, D); else I.push(A, C, B, A, D, C); } }
    const nv = P.length / 3, N = new Float32Array(nv * 3), B = new Uint8Array(nv * 4), W = new Float32Array(nv * 4), e = Math.min(sx, sy, sz) * 0.12, db = new Float64Array(bones);
    for (let v = 0; v < nv; v++) { const o = v * 3; let x = P[o], y = P[o + 1], z = P[o + 2], gx = 0, gy = 1, gz = 0; for (let s = 0; s < 3; s++) { const d = field(L, x, y, z); gx = field(L, x + e, y, z) - field(L, x - e, y, z); gy = field(L, x, y + e, z) - field(L, x, y - e, z); gz = field(L, x, y, z + e) - field(L, x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (s < 2) { const m = Math.max(-0.5 * sx, Math.min(0.5 * sx, d)); x -= gx * m; y -= gy * m; z -= gz * m; } }
      P[o] = x; P[o + 1] = y; P[o + 2] = z; N[o] = gx; N[o + 1] = gy; N[o + 2] = gz; db.fill(9); for (const p of L) db[p.b] = Math.min(db[p.b], dist(p, x, y, z)); const m = Math.min(...db), w = [...db].map((d, i) => [Math.exp(-(d - m) / soft), i]).sort((a, b) => b[0] - a[0]).slice(0, 3), sum = w.reduce((a, c) => a + c[0], 0); w.forEach(([q, i], j) => { B[v * 4 + j] = i; W[v * 4 + j] = q / sum; }); }
    return { P: new Float32Array(P), N, B, W, I };
  };
  const E = (b, k, ...a) => Object.assign(a, { e: true, b, k }), C = (b, k, ...a) => Object.assign(a, { b, k, l: (a[3] - a[0]) ** 2 + (a[4] - a[1]) ** 2 + (a[5] - a[2]) ** 2 || 1e-6 });
  // the bones, in this order: 0 trunk, 1-4 upper legs, 5-8 lower legs, 9 neck, 10 head
  const LW = { cow: 1.05, buffalo: 1.15, goat: 0.95, sheep: 0.85, pig: 1.15, dog: 1.05, deer: 0.85, horse: 0.95, bear: 1.45 }, TUCK = { dog: 0.3, deer: 0.2, horse: 0.14, goat: 0.08 };
  const quad = (kind, S, o) => {
    const B = S.br, L = S.bl, W = B * S.wr, sy = S.uL + S.lL + 0.05, cy = sy + B * 0.55, lw = LW[kind] ?? 1, tk = TUCK[kind] ?? 0, hs = S.hs, big = kind === "bear" || kind === "pig" ? 1.08 : 1, out = [], k = B * 0.34;
    out.push(E(0, k, 0, cy + 0.02 * B, 0.25 * L, W * 0.84 * big, B * (0.98 + tk * 0.15), L * 0.24), E(0, k, 0, cy + B * tk * 0.35, 0, W * 0.96 * big, B * (0.97 - tk * 0.45), L * 0.36), E(0, k, 0, cy + B * (0.08 + tk * 0.25), -0.29 * L, W * 0.84 * big, B * (0.88 - tk * 0.12), L * 0.21));
    out.push(C(0, k, 0, cy + B * 0.72, 0.3 * L, 0, cy + B * 0.74, -0.36 * L, B * 0.24, B * 0.2), C(0, k, 0, cy + B * 0.2, 0.36 * L, 0, cy - B * 0.35, 0.36 * L, B * 0.42, B * 0.34));
    if (o.hump) out.push(E(0, B * 0.3, 0, cy + B * 0.98, L * 0.26, W * 0.4, B * 0.42, L * 0.12)); if (kind === "bear") out.push(E(0, B * 0.4, 0, cy + B * 0.75, L * 0.24, W * 0.6, B * 0.42, L * 0.2));
    [[1, 1], [-1, 1], [1, 0], [-1, 0]].forEach(([s, f], i) => { const x = s * W * 0.6, z = f ? L * 0.32 : -L * 0.33, u = 1 + i, l = 5 + i, r = B * lw, ky = sy - S.uL, hk = f ? 0.05 * B : -0.16 * B;
      out.push(f ? E(0, k * 0.7, s * W * 0.6, cy - B * 0.12, L * 0.29, W * 0.34, B * 0.72, L * 0.13) : E(0, k * 0.7, s * W * 0.52, cy - B * 0.02, -L * 0.31, W * 0.42, B * 0.76, L * 0.16));
      out.push(C(u, k * 0.7, x, sy + B * 0.05, z, x, ky + S.uL * 0.12, z + hk, r * (f ? 0.3 : 0.4), r * 0.165), E(u, B * 0.12, x, ky, z + hk * 0.6, r * 0.165, r * 0.21, r * 0.19));
      out.push(C(l, B * 0.1, x, ky, z + hk * 0.6, x, ky - S.lL * 0.86, z, r * 0.145, r * 0.112), E(l, B * 0.08, x, ky - S.lL * 0.88, z + 0.01, r * 0.15, r * 0.15, r * 0.155), C(l, B * 0.06, x, ky - S.lL * 0.9, z, x, ky - S.lL - 0.012, z + 0.008, r * 0.125, r * 0.15)); });
    const ny = cy + B * 0.35, nz = L * 0.38, hy = ny + Math.sin(S.na) * S.nl, hz = nz + Math.cos(S.na) * S.nl;
    out.push(C(9, k, 0, ny + B * 0.12, nz - B * 0.3, 0, hy + hs * 0.05, hz - hs * 0.1, B * 0.5, Math.min(B * 0.36, hs * 0.85)), C(9, k, 0, ny - B * 0.25, nz - B * 0.12, 0, hy - hs * 0.3, hz, B * 0.46, Math.min(B * 0.3, hs * 0.7)));
    if (o.mane && kind !== "pig") out.push(C(9, B * 0.12, 0, ny + B * 0.62, nz - B * 0.35, 0, hy + hs * 0.85, hz - hs * 0.15, B * 0.12, B * 0.08)); if (kind === "cow" || kind === "buffalo") out.push(C(9, B * 0.3, 0, ny - B * 0.7, nz + B * 0.05, 0, hy - hs * 0.9, hz - hs * 0.1, B * 0.16, B * 0.08));
    const mx = 0.55, my = hy - hs * 0.2, mz = hz + hs * 0.8, ey = my - Math.sin(mx) * S.ml, ez = mz + Math.cos(mx) * S.ml, h = hs * 0.4; out.push(E(10, h, 0, hy + 0.02, hz + hs * 0.3, hs * 0.74, hs * 0.86, hs * 1.06), C(10, h, 0, my + hs * 0.12, mz - hs * 0.3, 0, ey, ez - S.mr * 0.3, Math.max(S.mr * 1.12, hs * 0.52), S.mr * 0.92), C(10, h, 0, my - hs * 0.3, mz - hs * 0.55, 0, ey - S.mr * 0.35, ez - S.mr * 0.7, hs * 0.42, S.mr * 0.6));
    for (const s of [-1, 1]) out.push(E(10, hs * 0.2, s * hs * 0.5, hy + hs * 0.47, hz + hs * 0.58, hs * 0.24, hs * 0.13, hs * 0.26), E(10, hs * 0.3, s * hs * 0.42, hy - hs * 0.3, hz + hs * 0.35, hs * 0.3, hs * 0.42, hs * 0.5)); if (o.fluffy) for (const s of [-1, 1]) out.push(E(9, k, s * B * 0.22, ny + B * 0.1, nz + B * 0.12, B * 0.42, B * 0.62, B * 0.4));
    if (kind === "sheep") { for (const p of out) if (p.b === 0) { if (p.e) { p[3] += 0.045; p[4] += 0.045; p[5] += 0.03; } else { p[6] += 0.04; p[7] += 0.04; } } }
    const fine = kind === "sheep" ? 0.85 : 1; return mesh(out, B * 0.115 * fine, B * 0.17 * fine, B * 0.14 * fine, 11, B * 0.13);
  };
  HIDES.shape = (kind, S, o) => { const key = [kind, !!o.hump, !!o.mane, !!o.fluffy].join(); let G = HIDES.made.get(key); if (!G) HIDES.made.set(key, G = quad(kind, S, o)); return G; };
  const vn = (x, y, z) => { const h = (a, b, c) => { const q = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return q - Math.floor(q); }, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), m = (a, b, t) => a + (b - a) * t; return m(m(m(h(i, j, k), h(i + 1, j, k), u), m(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), m(m(h(i, j, k + 1), h(i + 1, j, k + 1), u), m(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w); };
  const restOf = r => { const list = [r.body, ...r.legs, ...r.knees, r.neckBase, r.head]; r.g.updateMatrixWorld(true); const inv = r.g.matrixWorld.clone().invert(); r.restAt = new Map(); r.g.traverse(b => { if (!b.isMesh) r.restAt.set(b, inv.clone().multiply(b.matrixWorld)); }); return list; };
  // called by makeQuad before its parts are joined: the round parts go, the body comes (eyes, nose, horns, hooves, ears and tail stay)
  HIDES.grow = (r, S, col, o) => {
    const bones = restOf(r), kind = r.kind, G = HIDES.shape(kind, S, o), mz = r.head.children.find(c => c.isGroup && c.rotation.x === 0.55), gone = [], sp = AGEO.get("sph");
    for (const p of [r.body, ...r.legs, ...r.knees, r.neckBase, r.head, mz]) for (const m of p?.children ?? []) { if (!m.isMesh) continue; const s = m.scale, ball = m.geometry === sp; if (p === mz ? !ball : ball ? Math.max(s.x, s.y, s.z) > 0.062 && !(p === r.body && m.material === pm(0xe7a9a0)) && !(p === r.head && m.material === pm(0x0a0a0a)) : p === r.neckBase || ((r.legs.includes(p) || r.knees.includes(p)) && !m.position.y)) gone.push(m); }
    for (const m of gone) m.removeFromParent();
    const c = x => new THREE.Color(x).offsetHSL(0, -0.13, 0.004), base = c(col), dark = c(o.dark ?? 0x2a2622), light = c(o.light ?? col), pat = o.patches && c(o.patches), sock = o.socks && c(o.socks), mane = o.mane && c(o.mane), q = new THREE.Color(), n = G.P.length / 3, K = new Float32Array(n * 3), H = new Float32Array(n * 4), B = S.br, sy = S.uL + S.lL + 0.05, cy = sy + B * 0.55, sd = Math.random() * 50, hz = S.bl * 0.38 + Math.cos(S.na) * S.nl, wool = kind === "sheep";
    for (let i = 0; i < n; i++) { const x = G.P[i * 3], y = G.P[i * 3 + 1], z = G.P[i * 3 + 2], ny = G.N[i * 3 + 1], b = G.B[i * 4], leg = b >= 1 && b <= 8, nz = vn(x * 5 / B * 0.36 + sd, y * 5 / B * 0.36, z * 5 / B * 0.36) - 0.5;
      q.copy(base); q.lerp(light, Math.max(0, Math.min(1, (-ny * 0.9 + (cy - B * 0.35 - y) / B * 0.7 + nz * 0.5) * 1.3)) * (leg ? 0.25 : 1));
      if (pat) { const f = vn(x * 0.95 / B + sd, y * 0.8 / B, z * 0.8 / B + 7); q.lerp(pat, Math.max(0, Math.min(1, (f + nz * 0.09 - 0.53) * 26))); }
      if (wool && (b >= 5 || (leg && y < sy - S.uL * 0.45))) q.copy(dark); if (sock && y < S.lL * 0.95 + nz * 0.08) q.lerp(sock, 0.95); if (mane && (b === 9 || kind === "pig") && Math.abs(x) < B * (kind === "pig" ? 0.3 : 0.17) && ny > 0.1) q.copy(mane);
      if (b === 10 && !wool && kind !== "pig") q.lerp(dark, 0.55 * Math.max(0, Math.min(1, (z - hz - S.hs * 0.9 - S.ml * 0.45) / (S.ml * 0.5)))); if (kind === "dog" || kind === "deer") q.multiplyScalar(1 - 0.28 * Math.max(0, ny) * (b === 0 ? 1 : 0.4)); if (y < 0.12 * (kind === "pig" ? 0.4 : 1) && !sock) q.lerp(dark, 0.4);
      q.multiplyScalar(0.94 + 0.12 * vn(x * 9 + sd, y * 9, z * 9)); q.toArray(K, i * 3); H[i * 4] = kind === "pig" && !mane ? 0.22 : b === 10 ? 0.75 : 1; H[i * 4 + 1] = leg ? 1 : b === 0 ? Math.max(0, Math.min(0.7, 0.35 - ny * 0.4)) : 0.35; H[i * 4 + 2] = wool && !leg && b !== 10 ? 1 : 0; }
    r.hide = { G, K, H, bones, rough: kind === "pig" ? 0.6 : kind === "horse" ? 0.55 : 0.82 };
  };
  // a hen: the same, with feathers (its own few shapes; one body for hens and cocks, one for chicks)
  HIDES.hen = (r, s, col, o) => {
    const bones = restOf(r), y0 = 0.17, key = o.chick ? "chick" : "hen"; let G = HIDES.made.get(key);
    if (!G) { const f = o.chick ? 1 : 0, L = [E(0, 0.07, 0, y0 + 0.14, 0, 0.125, 0.125, 0.165), E(0, 0.07, 0, y0 + 0.16, 0.09, 0.095, 0.115, 0.085), E(0, 0.08, 0, y0 + 0.21, -0.12, 0.07, 0.075, 0.1), E(9, 0.06, 0, y0 + 0.32, 0.15, 0.056 + f * 0.012, 0.06 + f * 0.01, 0.062), C(9, 0.07, 0, y0 + 0.2, 0.09, 0, y0 + 0.31, 0.145, 0.074, 0.05)]; for (const x of [0, 1]) { const q = x ? 1 : -1; L.push(E(1 + x, 0.05, q * 0.05, y0 + 0.055, 0, 0.042, 0.062, 0.05)); } G = mesh(L, 0.021, 0.021, 0.024, 11, 0.02); HIDES.made.set(key, G); }
    const P = G.P.map(v => v * s), sp = AGEO.get("sph"), m0 = pm(col), bs = [r.body, r.legs[0], r.legs[1], null, null, null, null, null, null, r.head, r.head]; for (const p of [r.body, ...r.legs, r.head]) for (const m of [...p.children]) if (m.isMesh && m.geometry === sp && m.material === m0) m.removeFromParent();
    const base = new THREE.Color(col), hk = o.rooster ? new THREE.Color(0xc8741e) : base, q = new THREE.Color(), n = P.length / 3, K = new Float32Array(n * 3), H = new Float32Array(n * 4), sd = Math.random() * 9; for (let i = 0; i < n; i++) { const x = G.P[i * 3], y = G.P[i * 3 + 1], z = G.P[i * 3 + 2], sc = Math.sin(z * 170 + y * 60) * Math.sin(x * 150 + y * 130); q.copy(base).lerp(hk, G.B[i * 4] === 9 ? 1 : 0).multiplyScalar(0.92 + 0.12 * sc + 0.12 * (vn(x * 20 + sd, y * 20, z * 20) - 0.5)); q.toArray(K, i * 3); H[i * 4] = 1; H[i * 4 + 1] = 0.2; H[i * 4 + 3] = o.chick ? 0 : 1; }
    r.hide = { G: { ...G, P }, K, H, bones: bs, rough: 0.75 };
  };
  // the animal's one mesh (LEAN.rig): its small parts moved to where they are at rest, the body added, and real bones
  HIDES.join = (r, m) => {
    const h = r.hide; if (!h || !r.restAt) return; const sk = [...m.skeleton.bones]; for (const b of h.bones) if (b && !sk.includes(b)) sk.push(b);      // (LEAN only knows the bones that carry a part)
    const g = m.geometry, a = g.attributes, n0 = a.position.count, G = h.G, n1 = G.P.length / 3, n = n0 + n1, id = new THREE.Matrix4(), rest = sk.map(b => r.restAt.get(b) ?? id);
    const map = h.bones.map(b => Math.max(0, sk.indexOf(b))), P = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 3), R = new Float32Array(n * 3), H = new Float32Array(n * 4), B = new Uint16Array(n * 4), W = new Float32Array(n * 4), v = new THREE.Vector3(), M3 = rest.map(q => new THREE.Matrix3().getNormalMatrix(q)), soft = new Set([...(r.ears ?? []), r.tail, ...(r.wings ?? [])].map(b => sk.indexOf(b)));
    for (let i = 0; i < n0; i++) { const b = a.skinIndex.getX(i); v.fromBufferAttribute(a.position, i).applyMatrix4(rest[b]).toArray(P, i * 3); v.fromBufferAttribute(a.normal, i).applyMatrix3(M3[b]).normalize().toArray(N, i * 3); B[i * 4] = b; W[i * 4] = 1; if (soft.has(b)) { H[i * 4] = r.kind === "pig" ? 0.2 : 0.9; H[i * 4 + 1] = r.kind === "chicken" ? 0.1 : 1; H[i * 4 + 3] = r.kind === "chicken" ? 1 : 0; } }
    K.set(a.color.array); R.set(a.aRM.array); P.set(G.P, n0 * 3); N.set(G.N, n0 * 3); K.set(h.K, n0 * 3); H.set(h.H, n0 * 4); W.set(G.W, n0 * 4); for (let i = 0; i < n1; i++) { R[(n0 + i) * 3] = h.rough; for (let j = 0; j < 4; j++) B[(n0 + i) * 4 + j] = map[G.B[i * 4 + j]] ?? 0; }
    const x = g.index, I = new (n > 65535 ? Uint32Array : Uint16Array)(x.count + G.I.length); I.set(x.array); for (let i = 0; i < G.I.length; i++) I[x.count + i] = G.I[i] + n0;
    const O = new THREE.BufferGeometry(); for (const [k, q, s] of [["position", P, 3], ["normal", N, 3], ["color", K, 3], ["aRM", R, 3], ["aHd", H, 4], ["skinIndex", B, 4], ["skinWeight", W, 4]]) O.setAttribute(k, new THREE.BufferAttribute(q, s)); O.setIndex(new THREE.BufferAttribute(I, 1)); O.computeBoundingSphere(); g.dispose(); m.geometry = O; m.material = HIDES.mat();
    m.skeleton = new THREE.Skeleton(sk, rest.map(q => q.clone().invert())); r.hide = r.restAt = null;
  };
}
/* ==== HIDES END ==== */
