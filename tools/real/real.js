/* ==== REAL START ==== (made from tools/real by install.mjs: don't edit it in the page)
   Photo-scanned surfaces (assets/real, Poly Haven, CC0) and building fronts with depth. REAL.mat(o) makes a material:
   kind 0 a plain surface, 1 a wall with windows, 2 a glass curtain wall, 3 ribbon windows, 4 shopfronts. Kinds 1 to 4 are worked out
   per pixel, a bay at a time: the window lies back in the wall, behind the glass is a room (curtains, blinds, lit at night), the glass
   mirrors the sky and a skyline, and the sun throws the reveal's shadow. REAL.skin(mat, layer) puts a surface on any other material.
   REAL.img[name] are the pictures themselves, for the canvases the houses and the village are made from. */
const REAL = { ok: false, L: {}, img: {}, phone: !globalThis.process?.versions?.node && ((!!globalThis.matchMedia?.("(pointer: coarse)")?.matches && !globalThis.matchMedia("(any-pointer: fine)").matches) || (navigator.deviceMemory ?? 8) <= 3) };
{
  const arr = (d, n, k, srgb) => { const t = new THREE.DataArrayTexture(d, n, n, k); Object.assign(t, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: REAL.phone ? 2 : 8, needsUpdate: true }); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  REAL.tC = arr(new Uint8Array([200, 200, 200, 255]), 1, 1, true); REAL.tN = arr(new Uint8Array([128, 128, 220, 255]), 1, 1, false);
  if (!globalThis.process?.versions?.node) try {
    await new Promise((yes, no) => { const e = document.createElement("script"); e.src = REAL.phone ? "assets/real/real-s.js" : "assets/real/real.js"; e.onload = yes; e.onerror = no; document.head.append(e); });
    const R = window.__real, [C, N] = R.size; delete window.__real; const n = R.layers.length, dc = new Uint8Array(C * C * 4 * n), dn = new Uint8Array(N * N * 4 * n);
    const pic = async s => { const i = new Image(); i.src = s; await i.decode(); return i; }, got = await Promise.all(R.layers.map(l => Promise.all([pic(l.c), pic(l.n)])));
    const cv = [C, N].map(s => { const c = document.createElement("canvas"); c.width = c.height = s; return c.getContext("2d", { willReadFrequently: true }); });
    // (rows from the bottom up, as every other picture here)
    got.forEach((p, i) => { [[cv[0], C, dc], [cv[1], N, dn]].forEach(([x, s, d], j) => { x.setTransform(1, 0, 0, -1, 0, s); x.drawImage(p[j], 0, 0, s, s); d.set(x.getImageData(0, 0, s, s).data, i * s * s * 4); }); const l = R.layers[i]; REAL.L[l.k] = { i, t: l.t, mean: l.mean }; REAL.img[l.k] = p[0]; });
    REAL.tC = arr(dc, C, n, true); REAL.tN = arr(dn, N, n, false); for (const t of [REAL.tC, REAL.tN]) t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; REAL.ok = true;
  } catch (e) { console.warn("the photo surfaces didn't load; plain ones are used", e); }
  // the shops' name boards: 24 of them in one picture
  { const c = document.createElement("canvas"); c.width = 1024; c.height = 1024; const x = c.getContext("2d");
    const S = [["MARLOW & FINCH", "#1c2b24", "#e9d9a8", "Georgia"], ["The Copper Kettle", "#3a2118", "#f0d9b0", "Georgia"], ["BAKERY No. 9", "#e9e0cd", "#3a2a1c", "Georgia"], ["Harbour Books", "#1b2a3d", "#f2ead6", "Georgia"], ["OPTICIAN", "#e8e8e4", "#1d2a30", "Arial"], ["Fleur & Fern", "#33473a", "#f3efe2", "Georgia"], ["CAFÉ LUNE", "#17181a", "#e8c987", "Georgia"], ["Iron & Oak Barbers", "#26221e", "#d9cdb8", "Georgia"],
      ["PHARMACY", "#e9ece9", "#1f6b46", "Arial"], ["Holt Tailoring", "#2a2230", "#e4d6c0", "Georgia"], ["VINYL ROOM", "#171717", "#e6e2da", "Arial"], ["Noodle Bar", "#5e1f1a", "#f4e6cc", "Arial"], ["HARDWARE & PAINT", "#24414a", "#f2efe6", "Arial"], ["The Green Grocer", "#2c4a2e", "#f1ecd8", "Georgia"], ["BICYCLE WORKS", "#d8d3c6", "#2a2a2a", "Arial"], ["Dry Cleaning", "#28466b", "#eef1f4", "Arial"],
      ["STUDIO NAILS", "#4a2f3a", "#f3e3e6", "Arial"], ["Phone Repair", "#20242a", "#f1f1f1", "Arial"], ["The Toy Cabinet", "#6b2a22", "#f6e3b4", "Georgia"], ["DELICATESSEN", "#ece4d2", "#5a1f1a", "Georgia"], ["Butcher & Sons", "#54201d", "#f2ead8", "Georgia"], ["ANTIQUES", "#2e3a34", "#d9c58c", "Georgia"], ["Travel Agency", "#1f3f5b", "#f4f4f0", "Arial"], ["SHOE REPAIR", "#33281f", "#e8dcc6", "Arial"]];
    S.forEach(([t, bg, fg, f], i) => { const X = (i % 2) * 512, Y = Math.floor(i / 2) * 80; x.fillStyle = bg; x.fillRect(X, Y, 512, 80); const g = x.createLinearGradient(0, Y, 0, Y + 80); g.addColorStop(0, "rgba(255,255,255,.10)"); g.addColorStop(0.5, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.22)"); x.fillStyle = g; x.fillRect(X, Y, 512, 80); x.fillStyle = fg; x.textAlign = "center"; x.textBaseline = "middle"; let s = 44; x.font = `${i % 3 ? 600 : 700} ${s}px ${f}`; while (s > 14 && (x.measureText(t)?.width ?? 0) > 400) x.font = `600 ${--s}px ${f}`; x.fillText(t, X + 256, Y + 42); });
    const t = REAL.sign = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }
}
REAL.u = { tC: { value: REAL.tC }, tN: { value: REAL.tN }, uDet: { value: null }, uSign: { value: REAL.sign }, uWet: { value: 0 }, uFine: { value: 1 } };
REAL.GLSL = `
uniform highp sampler2DArray tC, tN; uniform sampler2D uDet, uSign; uniform vec4 uL, uWin, uOpt; uniform vec3 uMean, uBay, uHor, uSun, uSunCol; uniform float uWet, uFine, uMoss;
varying vec3 fW, fN; varying vec2 fU;
vec3 rEm, rNv; float rRough, rMetal, rSun, rAO;
float rh(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float rbox(vec2 p, vec4 r, vec2 a) { vec2 s = smoothstep(r.xy - a, r.xy + a, p) * (1.0 - smoothstep(r.zw - a, r.zw + a, p)); return s.x * s.y; }
// what glass and puddles mirror: the sky as the dome has it, soft clouds, and a skyline all round
vec3 rsky(vec3 d) {
  vec3 zen = uHor * vec3(0.36, 0.58, 1.1), c = mix(uHor, zen, smoothstep(0.0, 0.65, d.y));
  float cl = texture2D(uDet, d.xz / (abs(d.y) + 0.22) * 0.11).g; c = mix(c, vec3(dot(uHor, vec3(0.4))) * 1.15, smoothstep(0.46, 0.66, cl) * 0.75);
  float s = max(dot(d, uSun), 0.0); c += uSunCol * (pow(s, 900.0) * 5.0 + pow(s, 12.0) * 0.18);
  float az = atan(d.x, d.z) * 7.0, k = floor(az), top = 0.05 + 0.3 * rh(vec2(k, 3.0)) * rh(vec2(k, 8.0)) + 0.06 * rh(vec2(floor(az * 2.7), 5.0));
  vec3 b = uHor * mix(vec3(0.20, 0.19, 0.18), vec3(0.36, 0.33, 0.30), rh(vec2(k, 1.0))); return mix(b, c, smoothstep(top - 0.015, top + 0.015, d.y));
}
// one of the scanned surfaces: its colour (tinted to t: uL.z = how much the surface gives up its own colour) and its normal's tilt
vec3 rsurf(vec2 m, vec2 gx, vec2 gy, vec4 L, vec3 mean, vec3 t, out vec3 nr) {
  vec3 q = vec3(m / L.y, L.x); vec3 c = textureGrad(tC, q, gx / L.y, gy / L.y).rgb; nr = textureGrad(tN, q, gx / L.y, gy / L.y).rgb;
  nr.xy = (nr.xy * 2.0 - 1.0) * L.w; return mix(c * t * 1.25, c / mean * t, L.z);
}
`;
REAL.MAIN = `
{
  vec3 N0 = normalize(fN) * (gl_FrontFacing ? 1.0 : -1.0), tint = diffuseColor.rgb, Vw = normalize(fW - cameraPosition), alb, nr; rEm = vec3(0.0); rMetal = uOpt.w; rSun = 1.0; rAO = 1.0;
  float dist = distance(fW, cameraPosition), nite = emissive.r;
  vec4 dA = texture2D(uDet, fW.xz * 0.013 + fW.y * 0.004), dB = texture2D(uDet, vec2(fW.x + fW.z, (fW.z - fW.x) * 0.7 + fW.y) * 0.11);
  vec3 dp1 = dFdx(fW), dp2 = dFdy(fW);
#if KIND == 0
  vec2 uv = fU * uL.y;
  #ifdef RBOX
    vec3 aN = abs(N0); uv = aN.y > 0.6 ? fW.xz * vec2(1.0, -1.0) : aN.x > aN.z ? vec2(-sign(N0.x) * fW.z, fW.y) : vec2(sign(N0.z) * fW.x, fW.y);
  #endif
  vec2 gx = dFdx(uv), gy = dFdy(uv);
  alb = rsurf(uv, gx, gy, uL, uMean, tint, nr);
  // a second, larger and turned copy where the noise says so: no repeats to be seen from afar
  if (uOpt.z > 0.5) { vec3 n2; vec2 u2 = vec2(uv.y, -uv.x) * 0.43 + 7.7; vec3 a2 = rsurf(u2, vec2(gx.y, -gx.x) * 0.43, vec2(gy.y, -gy.x) * 0.43, uL, uMean, tint, n2); float k = smoothstep(0.42, 0.58, dA.g + (dB.g - 0.5) * 0.3) * uOpt.y; alb = mix(alb, a2, k); nr = mix(nr, n2, k); }
  rRough = clamp(nr.z * uWin.x + uWin.y, 0.06, 1.0);
  // the slope of the uv, for the normal
  { vec3 q0 = cross(dp2, N0), q1 = cross(N0, dp1); vec3 T = q0 * gx.x + q1 * gy.x, B = q0 * gx.y + q1 * gy.y; float d = max(dot(T, T), dot(B, B)); float k = d > 0.0 ? inversesqrt(d) : 0.0; rNv = normalize(N0 + (T * nr.x + B * nr.y) * k); }
  alb *= 1.0 + (dA.g - 0.5) * 0.45 + (dB.g - 0.5) * 0.22;
  if (abs(N0.y) < 0.4) alb *= mix(vec3(1.0), vec3(0.60, 0.56, 0.50), smoothstep(0.5, 0.72, texture2D(uDet, vec2((fW.x + fW.z) * 0.31, fW.y * 0.023)).g) * 0.55);
  if (uMoss > 0.0) { float ms = texture2D(uDet, fW.xz * 0.83 + fW.y * 0.61).r, mk = smoothstep(0.62, 0.86, dA.g * 0.42 + dB.g * 0.34 + ms * 0.14 + max(N0.y, 0.0) * 0.2 + uMoss * 0.36) * 0.88; alb = mix(alb, mix(vec3(0.045, 0.078, 0.016), vec3(0.15, 0.235, 0.042), ms), mk); rRough = mix(rRough, 0.95, mk); }      // (moss where the wet stays: in patches, more on what faces up)
  if (uOpt.z > 0.5 && N0.y > 0.6) {      // ground: rain darkens it and stands in its hollows
    float pud = smoothstep(0.50, 0.60, dA.g * 0.55 + dB.g * 0.45 + uWet * 0.05) * uWet * uOpt.y; alb *= 1.0 - 0.45 * uWet; rRough = mix(rRough, 0.05, max(pud, uWet * 0.55)); rNv = normalize(mix(rNv, N0, pud * 0.96));
    float t = uWet * (1.0 - pud); vec3 rN = rNv; if (uWet > 0.01) { vec3 R = reflect(Vw, rN); R.y = abs(R.y); rEm += rsky(R) * (0.04 + 0.96 * pow(1.0 - max(-dot(Vw, rN), 0.0), 5.0)) * (pud + t * 0.22); }
  }
#else
  vec3 T0 = normalize(cross(vec3(0.0, 1.0, 0.0), N0)), B0 = cross(N0, T0); vec3 v = vec3(dot(Vw, T0), dot(Vw, B0), min(dot(Vw, N0), -0.02)), sd = vec3(dot(uSun, T0), dot(uSun, B0), dot(uSun, N0));
  vec2 g = fU * uBay.z, id = floor(g), W = uBay.xy, p = (g - id) * W, gx = dFdx(g) * W, gy = dFdy(g) * W, a = max((abs(gx) + abs(gy)) * 0.6, vec2(0.002)); float far = max(smoothstep(0.05, 0.16, max(a.x, a.y)), 1.0 - uFine), hb = rh(tint.rg * 91.0 + tint.b * 37.0), h = rh(id + 0.5), h2 = rh(id * 1.7 + 9.0);
  alb = rsurf(g * W, gx, gy, uL, uMean, tint, nr); rRough = clamp(nr.z, 0.35, 1.0); vec3 nW = normalize(N0 + T0 * nr.x + B0 * nr.y);
  // rain has run down the wall: darker streaks, worst under the sills
  float st = texture2D(uDet, vec2(g.x * W.x * 0.35, g.y * W.y * 0.02)).g; alb *= (1.0 + (dA.g - 0.5) * 0.3) * mix(vec3(1.0), vec3(0.62, 0.58, 0.52), smoothstep(0.48, 0.72, st) * 0.6);
  vec3 stone = mix(vec3(0.50, 0.47, 0.42), alb, 0.35);
  // the opening: r, how deep the glass lies, and what fills it
  vec4 r = uWin; float D = uOpt.x, shop = 0.0; bool door = false; vec3 fc = hb < 0.5 ? vec3(0.62, 0.61, 0.58) : hb < 0.75 ? vec3(0.06, 0.065, 0.07) : vec3(0.16, 0.11, 0.07);
  #if KIND == 4
    float cell = floor(rh(id + 3.3) * 24.0); vec2 sg = vec2(mod(cell, 2.0), floor(cell / 2.0)); vec3 wood = texture2D(uSign, vec2((sg.x + 0.02) * 0.5, 1.0 - (sg.y + 0.5) * 0.078125)).rgb; fc = wood * 0.8 + 0.01; door = p.x > 3.3; shop = 1.0;
    r = door ? vec4(3.36, 0.03, 4.22, 3.08) : vec4(0.34, 0.52, 3.24, 3.08); D = door ? 0.75 : 0.14;
  #endif
  D *= 1.0 - far; vec2 q = p + v.xy * (D / -v.z); float open = rbox(p, r, a) * (1.0 - (shop > 0.5 ? 0.0 : 0.42) * smoothstep(70.0, 320.0, dist));
  #if KIND == 1
    // a moulded surround and a sill that throws a shadow
    vec4 sr = r + vec4(-0.13, -0.02, 0.13, 0.16); float trim = rbox(p, sr, a) * step(0.35, fract(hb * 7.0)); alb = mix(alb, stone, trim);
    trim *= 1.0 - 0.7 * far; float sill = (1.0 - 0.6 * far) * rbox(p, vec4(r.x - 0.2, r.y - 0.13, r.z + 0.2, r.y), a); alb = mix(alb, stone * 1.08, sill); nW = normalize(mix(nW, N0, max(trim, sill) * 0.7) + T0 * (smoothstep(0.03, 0.0, abs(p.x - sr.x)) * -0.6 + smoothstep(0.03, 0.0, abs(p.x - sr.z)) * 0.6) * trim * (1.0 - far));
    float sh = clamp(0.13 * max(sd.y, 0.0) / max(sd.z, 0.05), 0.0, 0.7); rSun = 1.0 - rbox(p, vec4(r.x - 0.2, r.y - 0.13 - sh, r.z + 0.2, r.y - 0.13), a + 0.015) * step(0.0, sd.z); rAO = 1.0 - 0.45 * rbox(p, vec4(r.x - 0.15, r.y - 0.4, r.z + 0.15, r.y - 0.13), a + 0.09);
    alb *= 1.0 - 0.35 * rbox(p, vec4(r.x - 0.05, r.y - 1.0, r.z + 0.05, r.y - 0.13), a + vec2(0.1, 0.3)) * st;
  #elif KIND == 4
    float fas = rbox(p, vec4(0.2, 3.16, 4.3, 3.8), a), wd = rbox(p, vec4(0.2, 0.0, 4.3, 3.16), a), corn = rbox(p, vec4(0.12, 3.8, 4.38, 3.94), a); alb = mix(alb, stone, 0.6); alb = mix(alb, fc * (0.9 + 0.2 * dB.r), wd); alb = mix(alb, stone * 1.1, corn);
    vec2 sp = clamp((p - vec2(0.2, 3.16)) / vec2(4.1, 0.64), 0.0, 1.0), sc = vec2(0.5, 0.078125); vec3 sgn = textureGrad(uSign, vec2((sg.x + sp.x) * sc.x, 1.0 - (sg.y + 1.0 - sp.y) * sc.y), gx / vec2(4.1, 0.64) * sc, gy / vec2(4.1, 0.64) * sc).rgb; alb = mix(alb, sgn, fas); rEm += sgn * fas * nite * 0.55; rRough = mix(rRough, 0.45, max(wd, fas)); nW = normalize(mix(nW, N0, max(wd, fas)));
    rAO = 1.0 - 0.6 * rbox(p, vec4(0.2, 2.8, 4.3, 3.16), a + vec2(0.05, 0.12)); float pan = rbox(p, vec4(0.5, 0.1, 3.08, 0.42), a) - rbox(p, vec4(0.54, 0.14, 3.04, 0.38), a); alb *= 1.0 - 0.45 * pan;
  #elif KIND == 3
    rAO = 1.0 - 0.4 * rbox(p, vec4(-1.0, r.y - 0.35, W.x + 1.0, r.y), a + vec2(0.0, 0.1));
  #endif
  rNv = nW;
  if (open > 0.003) {
    vec3 oA, oN = N0, oE = vec3(0.0); float oS = 1.0, oR = 0.6, oO = 1.0, oM = 0.0; vec2 lo = r.xy, hi = r.zw;
    #if KIND != 1 && KIND != 4
      lo.x = -99.0; hi.x = 99.0;
    #endif
    bool side = any(lessThan(q, lo)) || any(greaterThan(q, hi));
    if (side) {      // the reveal
      vec2 t = vec2((v.x > 0.0 ? hi.x - p.x : lo.x - p.x) / (abs(v.x) < 1e-4 ? 1e-4 : v.x), (v.y > 0.0 ? hi.y - p.y : lo.y - p.y) / (abs(v.y) < 1e-4 ? 1e-4 : v.y)); float dd = min(t.x, t.y) * -v.z / max(D, 0.001);
      oN = t.x < t.y ? -sign(v.x) * T0 : -sign(v.y) * B0; oA = shop > 0.5 ? fc : t.y < t.x && v.y < 0.0 ? stone : mix(stone, alb, 0.5); oO = 1.0 - 0.55 * dd; oS = step(0.0, dot(uSun, oN)) * step(dd, 0.9);
    } else {
      vec2 f = q - r.xy, s = r.zw - r.xy; float fr, ao = 1.0; vec2 pn = vec2(0.0);
      #if KIND == 1
        float mx = s.x * 0.5, ty = s.y * (hb < 0.4 ? 0.7 : 0.5); fr = 1.0 - rbox(f, vec4(0.07, 0.08, s.x - 0.07, s.y - 0.07), a); fr = max(fr, rbox(f, vec4(mx - 0.045, 0.0, mx + 0.045, s.y), a)); fr = max(fr, rbox(f, vec4(0.0, ty - 0.03, s.x, ty + 0.03), a)); pn = vec2(step(mx, f.x), step(ty, f.y)); vec2 e = min(abs(f - vec2(mx, ty)) - 0.03, min(f, s - f) - 0.07); ao = smoothstep(-0.02, 0.10, min(e.x, e.y));
      #elif KIND == 2
        float px = fract(p.x / W.x * 2.0) * W.x * 0.5, sp = W.y * 0.24; fr = max(1.0 - rbox(vec2(px, f.y), vec4(0.035, 0.0, W.x * 0.5 - 0.035, 9.0), a), rbox(p, vec4(-9.0, sp - 0.03, 99.0, sp + 0.03), a)); fr = max(fr, 1.0 - rbox(p, vec4(-9.0, 0.03, 99.0, W.y - 0.03), a)); pn = vec2(floor(p.x / W.x * 2.0), step(sp, p.y)); fc = tint * 0.35 + 0.08; oM = 0.5;
      #elif KIND == 3
        float px = fract(p.x / W.x * 3.0) * W.x / 3.0; fr = 1.0 - rbox(vec2(px, f.y), vec4(0.035, 0.06, W.x / 3.0 - 0.035, s.y - 0.06), a); pn = vec2(floor(p.x / W.x * 3.0), 0.0); fc = vec3(0.07, 0.075, 0.08);
      #else
        fr = 1.0 - rbox(f, vec4(0.06, door ? 0.32 : 0.06, s.x - 0.06, s.y - 0.06), a); fr = max(fr, rbox(f, vec4(0.0, 2.2, s.x, 2.26), a)); if (!door) fr = max(fr, rbox(f, vec4(s.x * 0.5 - 0.03, 0.0, s.x * 0.5 + 0.03, 2.2), a)); else fr = max(fr, rbox(f, vec4(0.1, 0.95, 0.15, 1.35), a));
      #endif
      // the sun reaches the pane unless the reveal is in its way
      if (sd.z > 0.0) { vec2 qs = q + sd.xy * (D / max(sd.z, 0.04)); oS = rbox(qs, vec4(lo, hi), vec2(0.03)); } else oS = 0.0;
      oA = fc * (0.55 + 0.45 * ao); oO = 0.8;
      if (fr < 0.997) {
        vec2 wv = (vec2(rh(id * 3.1 + pn), rh(id * 5.3 + pn + 4.0)) - 0.5) * (KIND == 2 ? 0.045 : 0.03) + (dB.rg - 0.5) * 0.012; vec3 pN = normalize(N0 + T0 * wv.x + B0 * wv.y), R = reflect(Vw, pN); float c = max(-dot(Vw, pN), 0.0), F = 0.05 + 0.95 * pow(1.0 - c, 5.0);
        // the room behind
        vec3 inn; float day = dot(uHor, vec3(0.33)), lit = shop > 0.5 ? 1.0 : step(0.62, h) * (0.45 + 0.8 * h2), lum;
        if (far > 0.98) inn = mix(vec3(0.10, 0.095, 0.09), vec3(0.42, 0.41, 0.38), step(0.62, rh(id + 21.0)) * (0.4 + 0.6 * h2));
        else {
          float RD = shop > 0.5 ? 5.0 : 3.6; vec3 o = vec3(q, 0.0); vec3 tt = vec3(((v.x > 0.0 ? W.x : 0.0) - q.x) / (abs(v.x) < 1e-4 ? 1e-4 : v.x), ((v.y > 0.0 ? (shop > 0.5 ? 3.3 : W.y - 0.1) : 0.0) - q.y) / (abs(v.y) < 1e-4 ? 1e-4 : v.y), RD / -v.z); float t = min(tt.x, min(tt.y, tt.z)); vec3 hp = o + v * t; float dz = -hp.z / RD;
          vec3 wc = mix(vec3(0.55, 0.50, 0.42), vec3(0.42, 0.46, 0.48), h2) * (0.7 + 0.4 * h);
          if (tt.y <= t) inn = v.y > 0.0 ? vec3(0.62) + step(0.5, shop) * step(abs(fract(hp.x * 0.45) - 0.5), 0.06) * 2.5 : mix(vec3(0.26, 0.17, 0.10), vec3(0.42), shop);
          else { vec2 wp = tt.x <= t ? vec2(-hp.z, hp.y) : hp.xy; inn = wc;
            if (shop > 0.5) { vec2 sc = vec2(floor(wp.x / 0.17), floor(wp.y / 0.42)), sf = fract(wp / vec2(0.17, 0.42)); float it = rh(sc + id * 7.0), top = 0.45 + 0.45 * rh(sc + 5.0); float pk = rh(sc * 0.37 + floor(sc.x / 5.0) + 1.0); vec3 pc = (pk < 0.3 ? vec3(0.42, 0.36, 0.26) : pk < 0.5 ? vec3(0.30, 0.08, 0.05) : pk < 0.68 ? vec3(0.08, 0.14, 0.20) : pk < 0.84 ? vec3(0.10, 0.17, 0.08) : vec3(0.45, 0.30, 0.08)) * (0.55 + 0.7 * it); inn = sf.y < 0.07 ? vec3(0.30, 0.22, 0.15) : sf.y < top && sf.x > 0.08 ? pc * (0.75 + 0.35 * sin(sf.x * 3.1)) : vec3(0.05, 0.045, 0.04); if (wp.y > 2.5) inn = wc; }
            else { inn *= 1.0 - 0.7 * rbox(wp, vec4(1.9, 0.0, 2.6, 2.0), vec2(0.02)); inn = mix(inn, vec3(0.2, 0.15, 0.12) + 0.4 * h * vec3(0.4, 0.6, 0.7), rbox(wp, vec4(0.7, 1.3, 1.4, 1.9), vec2(0.02))); } }
          inn *= 1.0 - 0.55 * dz;
          if (shop > 0.5 && !door) { float zt = 0.55 / -v.z; vec2 dp = q + v.xy * zt; float k = floor(dp.x / 0.42), top = 0.62 + 0.75 * rh(vec2(k, 2.0) + id); if (dp.y < top && dp.y > 0.4 && fract(dp.x / 0.42) > 0.14) { float pk = rh(vec2(k, 4.0) + id); vec3 pc = pk < 0.35 ? vec3(0.40, 0.33, 0.24) : pk < 0.6 ? vec3(0.24, 0.10, 0.07) : pk < 0.8 ? vec3(0.10, 0.15, 0.16) : vec3(0.48, 0.46, 0.42); inn = pc * (0.7 + 0.5 * fract(dp.x / 0.42)); } }
          #if KIND == 1
            // curtains, or a blind part of the way down
            float cu = rh(id + 21.0), fold = 0.75 + 0.25 * sin(q.x * 55.0 + sin(q.y * 3.0) * 2.0), cw = s.x * (0.13 + 0.12 * h2); vec3 cc = mix(vec3(0.66, 0.62, 0.54), vec3(0.34, 0.30, 0.30), step(0.75, h2)); if (cu < 0.5 && (f.x < cw || f.x > s.x - cw)) inn = cc * fold; else if (cu > 0.62 && f.y > s.y * (0.9 - (cu - 0.62) * 1.6)) inn = vec3(0.60, 0.57, 0.50) * (0.85 + 0.15 * step(0.12, fract(q.y * 18.0)));
          #elif KIND == 3 || KIND == 2
            if (rh(id + 21.0 + pn.x) > 0.7 && f.y > s.y * (0.35 + 0.5 * h2)) inn = vec3(0.50, 0.49, 0.46) * (0.8 + 0.2 * step(0.2, fract(q.y * 14.0)));
          #endif
        }
        lum = day * (shop > 0.5 ? 0.42 : 0.20); vec3 gl = inn * (vec3(lum) + vec3(1.0, 0.72, 0.42) * nite * lit * (shop > 0.5 ? 1.25 : 0.95));
        #if KIND == 2
          vec3 ct = mix(vec3(dot(tint, vec3(0.33))), tint, 0.5); F = 0.20 + 0.80 * pow(1.0 - c, 4.0); gl *= 0.55 * (0.4 + ct); if (pn.y < 0.5) gl = ct * 0.05 * day; gl += rsky(R) * F * mix(ct * 1.1, vec3(1.0), pow(1.0 - c, 3.0));
        #else
          F = max(F, shop > 0.5 ? 0.07 : 0.10 + 0.34 * smoothstep(50.0, 260.0, dist)); gl = gl * (1.0 - F) * 0.9 + rsky(R) * F * 1.15;
        #endif
        oE = gl * (0.65 + 0.35 * ao) * (1.0 - fr); oA = mix(vec3(0.004), oA, fr); oN = normalize(mix(pN, N0, fr)); oR = mix(0.06, 0.5, fr); oM *= fr;
      }
    }
    alb = mix(alb, oA, open); rNv = normalize(mix(rNv, oN, open)); rEm = mix(rEm, oE, open); rSun = mix(rSun, oS, open); rAO = mix(rAO, oO, open); rRough = mix(rRough, oR, open); rMetal = mix(rMetal, oM, open);
  }
  rRough = mix(rRough, min(rRough, 0.45), uWet * 0.5); alb *= 1.0 - 0.22 * uWet * (1.0 - open);
#endif
  diffuseColor.rgb = clamp(alb, 0.0, 0.92); rNv = normalize(mat3(viewMatrix) * rNv);
}`;
// hooks a material up to the above. L: a surface's name
REAL.hook = (m, o = {}) => {
  const S = REAL.L[o.layer] ?? { i: 0, t: 2, mean: [0.5776, 0.5776, 0.5776] }, kind = o.kind ?? 0, t = o.tile ?? S.t, bay = o.bay ?? [3.2, 3.4], u = { ...REAL.u, uL: { value: new THREE.Vector4(S.i, t, o.tint ?? 1, o.bump ?? 1) }, uMean: { value: new THREE.Vector3(...S.mean) }, uBay: { value: new THREE.Vector3(bay[0], bay[1], o.per ?? 4) },
    uWin: { value: new THREE.Vector4(...(kind ? o.win ?? [0.8, 0.95, 2.4, 2.75] : [o.rk ?? 1, o.r0 ?? 0, 0, 0])) }, uOpt: { value: new THREE.Vector4(o.depth ?? 0.2, o.mix ?? 0, o.ground ? 1 : 0, o.metal ?? 0) }, uHor: SKY.u.uHor, uSun: SKY.u.uSun, uSunCol: SKY.u.uSunCol, uMoss: { value: kind ? 0 : o.moss ?? { plank: 0.42, shake: 0.55, rubble: 0.6, ashlar: 0.42, oldwall: 0.34, brick: 0.26, brick2: 0.26, block: 0.24, cliff: 0.45, clay: 0.34, slate: 0.3 }[o.layer] ?? 0 } };
  if (!kind) u.uOpt.value.y = o.mix ?? (o.ground ? 1 : 0);
  m.customProgramCacheKey = () => `real-${kind}-${o.box ? 1 : 0}`;
  m.onBeforeCompile = sh => { REAL.u.uDet.value ??= DETAIL; Object.assign(sh.uniforms, u); const F = "#include <lights_fragment_end>";
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 fW, fN; varying vec2 fU;").replace("#include <begin_vertex>", `#include <begin_vertex>
      { vec4 w = vec4(transformed, 1.0); vec3 n = objectNormal;
      #ifdef USE_INSTANCING
        w = instanceMatrix * w; n = mat3(instanceMatrix) * n;
      #endif
      fW = (modelMatrix * w).xyz; fN = mat3(modelMatrix) * n; fU = uv; }`);
    sh.fragmentShader = `#define KIND ${kind}\n${o.box ? "#define RBOX\n" : ""}` + sh.fragmentShader.replace("#include <common>", "#include <common>\n" + REAL.GLSL).replace("#include <color_fragment>", "#include <color_fragment>\n" + REAL.MAIN)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = rRough;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = rMetal;").replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = rNv;")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = rEm;").replace(F, F + "\nreflectedLight.directDiffuse *= rSun; reflectedLight.directSpecular *= rSun; reflectedLight.indirectDiffuse *= rAO;"); };
  m.needsUpdate = true; return m;
};
REAL.mat = o => { const m = new THREE.MeshStandardMaterial({ vertexColors: o.vc !== false, color: o.color ?? 0xffffff, side: o.side ?? THREE.FrontSide }); if (o.night) { m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = 0; townWinMats.push(m); } return REAL.hook(m, o); };
// a surface for a plain coloured material: laid on by where it stands (o.box), in the colour it had
if (/debug/.test(globalThis.location?.hash ?? "")) globalThis.REAL = REAL;
REAL.skin = (m, layer, o = {}) => { if (!m || m.map || !REAL.ok) return m; return REAL.hook(m, { layer, box: true, metal: m.metalness > 0.3 ? 0.25 : 0, ...o }); };
/* ==== REAL END ==== */
