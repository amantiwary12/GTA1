/* ==== REALWORLD START ==== (made from tools/real by install.mjs: don't edit it in the page)
   The scanned surfaces on what was there before: roads, concrete, the open land, the houses' and the village's pictures, Maplewood's
   towers; and the picture's light: a stronger sun against a softer sky, a film's curve and calmer colours. */
{
  const C = THREE.ShaderChunk; C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace("vec3 CustomToneMapping( vec3 color ) { return color; }", `vec3 CustomToneMapping( vec3 color ) {
    color *= toneMappingExposure; float l = dot(color, vec3(0.2126, 0.7152, 0.0722)); color = max(mix(vec3(l), color, 0.88), 0.0); return clamp((color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14), 0.0, 1.0); }`);
  C.lights_fragment_begin = C.lights_fragment_begin.replace("getDirectionalLightInfo( directionalLight, directLight );", "getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= vec3(1.34, 1.27, 1.16);").replace("getHemisphereLightIrradiance( hemisphereLights[ i ], normal )", "getHemisphereLightIrradiance( hemisphereLights[ i ], normal ) * 0.84");
  renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 1.2;
  REAL.skin(roadMat, "asphalt", { ground: 1, tint: 0.75 }); REAL.skin(M.concrete, "conc"); REAL.skin(M.floor, "floor"); REAL.skin(M.green, "grass", { ground: 1 });
}
// the land close to: real grass where it's green, bare concrete where it's grey and level, rock faces where it's steep
REAL.landU = () => { const g = REAL.L.grass, c = REAL.L.cliff, f = REAL.L.floor, V = a => new THREE.Vector3(...(a ?? [0.5776, 0.5776, 0.5776])); return { tC: { value: REAL.tC }, uLand: { value: new THREE.Vector4(g?.i ?? 0, c?.i ?? 0, f?.i ?? 0, 0) }, uGm: { value: V(g?.mean) }, uCm: { value: V(c?.mean) } }; };
REAL.land = `
    { float lk = (1.0 - dRk) * smoothstep(0.05, 0.12, dSat), nk = 1.0 - smoothstep(25.0, 160.0, dDist), pk = (1.0 - dRk) * (1.0 - smoothstep(0.03, 0.07, dSat)) * step(0.985, dN.y) * step(dMx, 0.7);
      if (lk > 0.0) { vec3 g1 = texture(tC, vec3(vDW.xz / 2.3, uLand.x)).rgb, g2 = texture(tC, vec3(vDW.zx / 8.3, uLand.x)).rgb, gg = mix(g1, g2, 0.3 + 0.4 * dB.g) / uGm; gg = mix(vec3(dot(gg, vec3(0.33))), gg, 0.6); diffuseColor.rgb *= mix(vec3(1.0), clamp(gg, 0.25, 2.2), lk * mix(0.45, 1.0, nk)); }
      if (dRk > 0.02) { vec3 bw = pow(abs(dN), vec3(4.0)); bw /= bw.x + bw.y + bw.z; vec3 k1 = vec3(0.0); if (bw.x > 0.08) k1 += texture(tC, vec3(vDW.zy / 7.0, uLand.y)).rgb * bw.x; if (bw.y > 0.08) k1 += texture(tC, vec3(vDW.xz / 7.0, uLand.y)).rgb * bw.y; if (bw.z > 0.08) k1 += texture(tC, vec3(vDW.xy / 7.0, uLand.y)).rgb * bw.z; diffuseColor.rgb *= mix(vec3(1.0), clamp(k1 / uCm, 0.3, 2.0), dRk * 0.8); }
      if (pk > 0.0) { vec3 f1 = texture(tC, vec3(vDW.xz / 3.4, uLand.z)).rgb; diffuseColor.rgb *= mix(1.0, clamp(f1.g / 0.0916, 0.4, 1.8) * (0.8 + 0.4 * dB.g), pk); }
      float ll = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); diffuseColor.rgb = mix(vec3(ll), diffuseColor.rgb, 0.62) * mix(vec3(1.0), vec3(0.70, 0.66, 0.54), lk); }`;
// a scan drawn over a canvas's picture, in the average colour the drawing had. (HOUSE: which scan for which drawing)
{
  const HOUSE = { ashlar: "ashlar", ledge: "rubble", longbrick: "brick2", stone: "block", conc: "conc", stucco: "plaster", plaster: "plaster", roof: "clay", tin: "corr", asphalt: "asphalt", brick: "brick", concrete: "conc", shingle: "slate", trav: "conc", seam: "clad" }, lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, LIN = Float32Array.from({ length: 256 }, (_, i) => lin(i));
  const paint = (c, n, src) => { const mean = d => { const m = [0, 0, 0]; let k = 0; for (let i = 0; i < d.length; i += 28, k++) for (let j = 0; j < 3; j++) m[j] += LIN[d[i + j]]; return m.map(v => v / k); }, was = mean(c.getImageData(0, 0, n, n).data); c.drawImage(REAL.img[src], 0, 0, n, n); const im = c.getImageData(0, 0, n, n), d = im.data, now = mean(d);
    const T = [0, 1, 2].map(j => Uint8ClampedArray.from({ length: 256 }, (_, i) => 255 * Math.min(1, (LIN[i] * was[j] / now[j])) ** (1 / 2.2))); for (let i = 0; i < d.length; i += 4) { d[i] = T[0][d[i]]; d[i + 1] = T[1][d[i + 1]]; d[i + 2] = T[2][d[i + 2]]; } c.putImageData(im, 0, 0); };
  REAL.into = (c, n, k, t) => { const s = HOUSE[k]; if (!REAL.ok || !s) return; paint(c, n, s); if (t?.userData) t.userData.tile = REAL.L[s].t; };
  REAL.village = VT => { if (REAL.ok) for (const k in VT) if (HOUSE[k] && VT[k].image?.getContext) { const n = REAL.phone ? 256 : 512, o = VT[k].image, c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(o, 0, 0, n, n); paint(x, n, HOUSE[k]); VT[k].image = c; VT[k].userData.tile = REAL.L[HOUSE[k]].t; VT[k].anisotropy = 8; VT[k].needsUpdate = true; } };
}
REAL.front = (frame, tile) => { const c = new THREE.Color(frame), dark = c.r * 0.3 + c.g * 0.55 + c.b * 0.15 < 0.13, k = tile / 3.5, m = REAL.mat(dark ? { kind: 2, layer: "conc", vc: false, color: 0xa8c4d4, bay: [tile, tile], per: 1, win: [-9, 0, 99, tile], depth: 0.05, night: true } : { kind: 1, layer: "brick", tint: 0.15, vc: false, color: frame, bay: [tile, tile], per: 1, win: [0.85 * k, 0.9 * k, 2.6 * k, 2.8 * k], depth: 0.2, night: true }); m.userData.tile = tile; return m; };
/* ==== REALWORLD END ==== */
