/* ==== LANDS START ==== (made from tools/nature by install.mjs: don't edit it in the page)
   The ground, layered (splat mapping): ten photo-scanned layers (assets/real/land.js, Poly Haven, CC0) laid over the land by what its
   colour says it is (green, ochre, brown, grey, white), how steep it is and broad patches of noise. Each has its own bumps and
   roughness, so mud is wet and sand is dull; where two meet, the higher grains of one stand out of the other. */
const LANDS = { ok: false, L: [], u: {}, pics: {} };
if (!globalThis.process?.versions?.node) try {
  await new Promise((yes, no) => { const e = document.createElement("script"); e.src = REAL.phone ? "assets/real/land-s.js" : "assets/real/land.js"; e.onload = yes; e.onerror = no; document.head.append(e); });
  const R = window.__land, n = R.layers.length; delete window.__land;
  const pic = async s => { const i = new Image(); i.src = s; await i.decode(); return i; }, got = await Promise.all(R.layers.map(l => Promise.all([pic(l.c), pic(l.n)])));
  const T = [0, 1].map(j => { const s = R.size[j], c = document.createElement("canvas"), d = new Uint8Array(s * s * 4 * n); c.width = c.height = s; const x = c.getContext("2d", { willReadFrequently: true }); x.setTransform(1, 0, 0, -1, 0, s);
    got.forEach((p, i) => { x.drawImage(p[j], 0, 0, s, s); d.set(x.getImageData(0, 0, s, s).data, i * s * s * 4); });
    const t = new THREE.DataArrayTexture(d, s, s, n); Object.assign(t, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: REAL.phone ? 2 : 8, needsUpdate: true }); if (!j) t.colorSpace = THREE.SRGBColorSpace;
    t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; });
  for (const k in R.pics) LANDS.pics[k] = await Promise.all(R.pics[k].map(async (u, j) => { const t = new THREE.Texture(await pic(u)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (!j) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }));
  LANDS.L = R.layers.map(l => ({ k: l.k, t: l.t, mean: l.mean })); LANDS.u = { lC: { value: T[0] }, lN: { value: T[1] }, uWet: REAL.u.uWet }; LANDS.ok = true;
} catch (e) { console.warn("the ground's scans didn't load; the plain ground is used", e); }
LANDS.head = () => { const f = v => v.toFixed(4); return `
uniform highp sampler2DArray lC, lN; uniform float uWet;
const float LT[${LANDS.L.length}] = float[${LANDS.L.length}](${LANDS.L.map(l => f(1 / l.t)).join(", ")});
const vec3 LM[${LANDS.L.length}] = vec3[${LANDS.L.length}](${LANDS.L.map(l => `vec3(${l.mean.map(f).join(", ")})`).join(", ")});
vec3 lGrad = vec3(0.0), lCol = vec3(0.0), lMean = vec3(0.0); float lRough = 0.0, lSum = 0.0, lFar = 0.0; vec2 lPx, lPy;
// one layer: w how much of it; near to, the scan; further off a larger, turned copy as well, so that nobody sees it repeat
void lay(int i, float w, vec2 p) {
  if (w < 0.02) return; float k = LT[i], z = float(i); const mat2 M = mat2(0.1436, 0.1204, -0.1204, 0.1436);
  vec3 a = textureGrad(lC, vec3(p * k, z), lPx * k, lPy * k).rgb, b = textureGrad(lC, vec3(M * p * k, z), M * lPx * k, M * lPy * k).rgb;
  float hi = dot(a, vec3(0.33)) / dot(LM[i], vec3(0.33)); a = mix(a, b, 0.28 + 0.45 * lFar); w *= mix(clamp(hi * hi, 0.15, 2.5), 1.0, max(lFar, step(0.97, w)));
  lCol += a * w; lMean += LM[i] * w; lSum += w;
  if (lFar < 0.98) { vec3 n = textureGrad(lN, vec3(p * k, z), lPx * k, lPy * k).xyz; lGrad.xz += (n.xy * 2.0 - 1.0) * w * (1.0 - lFar); lRough += n.z * w; } else lRough += 0.92 * w;
}`; };
LANDS.GLSL = `
    float dDist = length(vViewPosition), dNear = 1.0 - smoothstep(25.0, 140.0, dDist);
    vec3 dN = normalize(vDN), dBase = diffuseColor.rgb; float dh = 0.0; vec2 lp = vDW.xz; lPx = dFdx(lp); lPy = dFdy(lp); lFar = smoothstep(18.0, 95.0, dDist);
    vec4 dW = texture2D(uDetail, lp * 0.0023), dA = texture2D(uDetail, lp * 0.0061), dB = texture2D(uDetail, lp * 0.047), dM = texture2D(uDetail, lp * 0.0171 + 0.31);
#define DLS
    vec2 dLs = (texture2D(uDetailG, lp * 0.0061).rg + texture2D(uDetailG, lp * 0.047).rg - 1.0039) * 1.3;
    float dMx = max(dBase.r, max(dBase.g, dBase.b)), dSat = dMx - min(dBase.r, min(dBase.g, dBase.b)), dSl = 1.0 - dN.y, hue = dBase.r / max(dBase.g, 0.002), rag = dB.g - 0.5;
    float grey = 1.0 - smoothstep(0.05, 0.13, dSat), white = grey * smoothstep(0.42, 0.62, dMx);
    // bare rock: whatever is steep, and grey ground (the mountains) on any real slope
    float dRk = max(smoothstep(0.24, 0.40, dSl + rag * 0.3), grey * (1.0 - white) * smoothstep(0.05, 0.16, dSl + rag * 0.15));
    dRk = max(dRk, white * smoothstep(0.16, 0.30, dSl + rag * 0.35 + (dM.g - 0.5) * 0.2)); float rest = 1.0 - dRk;
    float pave = rest * (1.0 - smoothstep(0.03, 0.07, dSat)) * step(0.985, dN.y) * (1.0 - white); rest -= pave;
    if (rest > 0.0) {
      float soil = 1.0 - grey, warm = soil * smoothstep(1.22, 1.55, hue), pan = soil * smoothstep(0.46, 0.56, dMx) * smoothstep(1.05, 1.15, hue) * (1.0 - warm), green = soil * (1.0 - warm) * (1.0 - smoothstep(0.46, 0.56, dMx) * smoothstep(1.05, 1.15, hue));
      float patchy = dA.g * 0.5 + dM.g * 0.3 + dB.g * 0.2, dry = smoothstep(0.95, 1.2, hue), flatK = 1.0 - smoothstep(0.01, 0.05, dSl);
      float mud = green * flatK * smoothstep(0.60, 0.68, dM.g * 0.75 + dB.g * 0.25), leaf = (green - mud) * smoothstep(0.52, 0.62, patchy), bare = (green - mud - leaf) * max(smoothstep(0.08, 0.2, dSl + rag * 0.14), dry * 0.55 * smoothstep(0.42, 0.6, dB.g));
      float lush = (green - mud - leaf - bare) * (1.0 - smoothstep(0.40, 0.50, patchy)) * (1.0 - dry), sand = warm * smoothstep(0.22, 0.36, dMx);
      lay(0, rest * (green - mud - leaf - bare - lush), lp); lay(1, rest * lush, lp); lay(2, rest * leaf, lp); lay(3, rest * mud, lp);
      lay(4, rest * (bare * 0.6 + (warm - sand) * 0.75), lp); lay(5, rest * sand, lp); lay(6, rest * pan, lp); lay(7, rest * (bare * 0.4 + (warm - sand) * 0.25 + (grey - white)), lp); lay(9, rest * white, lp);
      if (lSum > 0.0) { lCol /= lSum; lMean /= lSum; lRough /= lSum; lGrad.xz /= lSum; }
      // the land's own colour (meadow, dune, hollow) tints the scan
      lCol *= mix(vec3(1.0), clamp(dBase / lMean, 0.2, 3.2), mix(0.5, 0.92, max(white, max(warm, pan)) * 0.8)) * (0.86 + 0.28 * dA.g + 0.24 * rag * (1.0 - white));
      float wetK = clamp(mud * 0.85 + uWet * 0.8, 0.0, 1.0), pool = smoothstep(0.9, 0.55, dot(lCol, vec3(0.33)) / dot(lMean, vec3(0.33))) * flatK; lCol *= 1.0 - 0.35 * uWet; lRough = mix(lRough, 0.14 + 0.5 * (1.0 - pool), wetK * (1.0 - lFar * 0.6)); lGrad.xz *= 1.0 - 0.6 * wetK * pool;
      diffuseColor.rgb = mix(diffuseColor.rgb, lCol, rest / max(rest + dRk, 1e-4)); lGrad.xz *= rest;
    } else lRough = 0.9;
    if (pave > 0.0) { vec3 f1 = texture(tC, vec3(lp / 3.4, uLand.z)).rgb; diffuseColor.rgb = mix(diffuseColor.rgb, dBase * clamp(f1.g / 0.0916, 0.4, 1.8) * (0.72 + 0.4 * dB.g), pave); lRough = mix(lRough, 0.85 - 0.5 * uWet, pave); }
    if (dRk > 0.02) {
      vec3 bw = pow(abs(dN), vec3(4.0)); bw /= bw.x + bw.y + bw.z; vec3 k = vec3(0.0), kf = vec3(0.0); const float N1 = 0.2, N2 = 0.031;
      vec3 dx = dFdx(vDW), dy = dFdy(vDW), rg = vec3(0.0); float rr = 0.0;
      if (bw.x > 0.06) { k += textureGrad(lC, vec3(vDW.zy * N1, 8.0), dx.zy * N1, dy.zy * N1).rgb * bw.x; kf += textureGrad(lC, vec3(vDW.zy * N2 + 0.3, 8.0), dx.zy * N2, dy.zy * N2).rgb * bw.x; vec3 n = textureGrad(lN, vec3(vDW.zy * N1, 8.0), dx.zy * N1, dy.zy * N1).xyz, m = textureGrad(lN, vec3(vDW.zy * N2 + 0.3, 8.0), dx.zy * N2, dy.zy * N2).xyz; vec2 q = (n.xy * 2.0 - 1.0) * (1.0 - lFar) + (m.xy * 2.0 - 1.0) * 1.1; rg += vec3(0.0, q.y, q.x) * bw.x; rr += n.z * bw.x; }
      if (bw.y > 0.06) { k += textureGrad(lC, vec3(vDW.xz * N1, 8.0), dx.xz * N1, dy.xz * N1).rgb * bw.y; kf += textureGrad(lC, vec3(vDW.xz * N2 + 0.3, 8.0), dx.xz * N2, dy.xz * N2).rgb * bw.y; vec3 n = textureGrad(lN, vec3(vDW.xz * N1, 8.0), dx.xz * N1, dy.xz * N1).xyz, m = textureGrad(lN, vec3(vDW.xz * N2 + 0.3, 8.0), dx.xz * N2, dy.xz * N2).xyz; vec2 q = (n.xy * 2.0 - 1.0) * (1.0 - lFar) + (m.xy * 2.0 - 1.0) * 1.1; rg += vec3(q.x, 0.0, q.y) * bw.y; rr += n.z * bw.y; }
      if (bw.z > 0.06) { k += textureGrad(lC, vec3(vDW.xy * N1, 8.0), dx.xy * N1, dy.xy * N1).rgb * bw.z; kf += textureGrad(lC, vec3(vDW.xy * N2 + 0.3, 8.0), dx.xy * N2, dy.xy * N2).rgb * bw.z; vec3 n = textureGrad(lN, vec3(vDW.xy * N1, 8.0), dx.xy * N1, dy.xy * N1).xyz, m = textureGrad(lN, vec3(vDW.xy * N2 + 0.3, 8.0), dx.xy * N2, dy.xy * N2).xyz; vec2 q = (n.xy * 2.0 - 1.0) * (1.0 - lFar) + (m.xy * 2.0 - 1.0) * 1.1; rg += vec3(q.x, q.y, 0.0) * bw.z; rr += n.z * bw.z; }
      float lum = clamp(dot(dBase, vec3(0.3, 0.55, 0.15)), 0.13, 0.34), band = texture2D(uDetail, vec2(vDW.y * 0.021 + dA.g * 0.35, dW.g)).g;
      vec3 t = clamp(k / LM[8], 0.2, 2.4), u = clamp(kf / LM[8], 0.2, 2.4), rc = lum * mix(vec3(1.04, 1.0, 0.94), dBase / max(lum, 0.01), 0.18) * mix(t, vec3(1.0), 0.25 + 0.4 * lFar) * mix(vec3(1.0), u, 0.8) * (0.72 + 0.56 * band);
      // moss and turf on its ledges
      float moss = smoothstep(0.62, 0.85, dN.y + rag * 0.5) * (1.0 - grey) * 0.7; rc = mix(rc, vec3(0.075, 0.10, 0.035) * t, moss);
      diffuseColor.rgb = mix(diffuseColor.rgb, rc, dRk); lRough = mix(lRough, max(0.55, rr) - 0.25 * uWet, dRk); lGrad += rg * dRk * 1.15;
    }`;
LANDS.dress = sh => { Object.assign(sh.uniforms, LANDS.u);
  sh.fragmentShader = sh.fragmentShader.replace("void main() {", LANDS.head() + "\nvoid main() {").replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = clamp(lRough, 0.06, 1.0);")
    .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(lGrad, 0.0)).xyz * 0.95);"); };
/* ==== LANDS END ==== */
