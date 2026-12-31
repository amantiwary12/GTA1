// Soft shadows (PCSS), ambient occlusion (GTAO), sun shafts in the haze and bloom:   node tools/cine/install.mjs <in.html> <out.html>      (after gfx and real)
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n");
let s = raw.replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const block = (name, f, at) => { const A = `/* ==== ${name} START ====`, Z = `/* ==== ${name} END ==== */\n`, code = readFileSync(new URL("./" + f, import.meta.url), "utf8").replace(/\r/g, ""), i = s.indexOf(A); if (i >= 0) s = s.slice(0, i) + code + s.slice(s.indexOf(Z, i) + Z.length); else once(at, at + code); };
block("CINE", "cine.js", "/* ==== REALWORLD END ==== */\n");
block("AQUA", "water.js", "/* ==== CINE END ==== */\n");
block("LEAN", "lean.js", "/* ==== AQUA END ==== */\n");
// ---- the land's bumps: taken from a softer copy of the noise, so that far hills and rock don't look like sand ----
hook("vDW.xz * 0.37, 1.6)", "dC = texture2D(uDetail, vDW.xz * 0.37);", "dC = texture2D(uDetail, vDW.xz * 0.37, 1.6);");
hook("vDW.zy * 0.09 + 0.37, 1.8)", "vec4 r3 = texture2D(uDetail, vDW.zy * 0.09 + 0.37) * bw.x + texture2D(uDetail, vDW.xz * 0.09 + 0.37) * bw.y + texture2D(uDetail, vDW.xy * 0.09 + 0.37) * bw.z;", "vec4 r3 = texture2D(uDetail, vDW.zy * 0.09 + 0.37, 1.8) * bw.x + texture2D(uDetail, vDW.xz * 0.09 + 0.37, 1.8) * bw.y + texture2D(uDetail, vDW.xy * 0.09 + 0.37, 1.8) * bw.z;");
hook("vDW.zy * 0.4, 2.2)", "vec4 rf = texture2D(uDetail, vDW.zy * 0.4) * bw.x + texture2D(uDetail, vDW.xz * 0.4) * bw.y + texture2D(uDetail, vDW.xy * 0.4) * bw.z;", "vec4 rf = texture2D(uDetail, vDW.zy * 0.4, 2.2) * bw.x + texture2D(uDetail, vDW.xz * 0.4, 2.2) * bw.y + texture2D(uDetail, vDW.xy * 0.4, 2.2) * bw.z;");
// ---- the frame, the paused frame and the warm-up frame go through it ----
hook("CINE.light(); FX.draw();", "GFX.frame(); FX.draw();", "GFX.frame(); CINE.light(); FX.draw();");
hook("try { CINE.render(); } finally", "try { renderer.render(scene, camera); } finally", "try { CINE.render(); } finally");
hook("BOOT.ready) CINE.render();", 'if (GAME.state === "paused" && BOOT.ready) renderer.render(scene, camera);', 'if (GAME.state === "paused" && BOOT.ready) CINE.render();');
hook("CINE.light(); CINE.render();", "  renderer.render(scene, camera);\n  renderer.getContext?.()?.finish?.();", "  CINE.light(); CINE.render();\n  renderer.getContext?.()?.finish?.();");
// ---- the water ----
hook("wm.userData.water = 1;", "const wm = TM.water.clone();", "const wm = TM.water.clone(); wm.userData.water = 1;");
hook("w.userData.water = 1; w.opacity = 0.75;", "const w = TM.water.clone(); w.opacity = 0.75;", "const w = TM.water.clone(); w.userData.water = 1; w.opacity = 0.75;");
hook("LEAN.start(); AQUA.start();", "  if (renderer.compileAsync) {\n", "  LEAN.start(); AQUA.start();\n  if (renderer.compileAsync) {\n");
hook("filter(o => o.g).map(o => ({ v: drivables.includes(o) ? o : null, g: o.g,", ".filter(o => o.g).map(o => ({ g: o.g,", ".filter(o => o.g).map(o => ({ v: drivables.includes(o) ? o : null, g: o.g,");
hook("LEAN.begin();\n", "    for (const u of C.units) {\n      const g = u.g, p = g.position;\n", "    LEAN.begin();\n    for (const u of C.units) {\n      const g = u.g, p = g.position;\n");
hook("if (u.v && LEAN.car(", "      farWheels(u, d); if (d < 150) continue;\n", "      if (u.v && LEAN.car(u, d, d - u.r < far && u.r / d > GFX.c.cut && C.fr.intersectsSphere(C.s.set(p, u.r)))) { g.visible = false; out.push(g); continue; }\n      farWheels(u, d); if (d < 150) continue;\n");
// ---- the walk through the whole world every frame: what stands still and is over 45 m away is looked at every eighth time ----
hook("function calmPass(", "scene.updateMatrixWorld = function () { worldPass(this, false); };\n", `const CALM = { on: false, n: 0, moved: 0 };
scene.updateMatrixWorld = function () { if (this.matrixAutoUpdate) this.updateMatrix(); if (!CALM.on || this.matrixWorldNeedsUpdate) worldPass(this, false); else { CALM.n++; calmPass(this); } };
function calmPass(p) {
  const ch = p.children, n = CALM.n, x = camera.position.x, z = camera.position.z;
  for (let i = 0, l = ch.length; i < l; i++) {
    const c = ch[i], many = c.children.length; if (c.matrixWorldAutoUpdate !== true || (!c.visible && many)) continue;
    if (many > 40) { if (c.matrixAutoUpdate) c.updateMatrix(); if (c.matrixWorldNeedsUpdate) worldPass(c, false); else calmPass(c); continue; }      // (a group of many: each of them by itself)
    if (c.calm > 40) { const s = (c.calmS ??= LEAN.sphere(c)); if (((n + i) & 7) && Math.hypot(s.center.x - x, s.center.z - z) - s.radius > 45) continue; }
    const m = CALM.moved; worldPass(c, false); if (CALM.moved === m) c.calm = (c.calm | 0) + 1; else { c.calm = 0; c.calmS = undefined; }
  }
}
`);
// (whatever moves is noticed here, also when some other code works its matrix out before calmPass comes by, as with a gun in a hand or a car that was sent for: calmPass alone missed those, and LEAN.hide left them out of the picture)
hook("q.calm = 0; q.calmS = undefined;", "    this.matrix.compose(p, q, s);\n    this.matrixWorldNeedsUpdate = true;\n", "    this.matrix.compose(p, q, s);\n    this.matrixWorldNeedsUpdate = true;\n    for (let q = this; q !== null; q = q.parent) if (q.calm > 0) { q.calm = 0; q.calmS = undefined; }\n");
hook("force = true; CALM.moved++;", "    o.matrixWorldNeedsUpdate = false; force = true;\n", "    o.matrixWorldNeedsUpdate = false; force = true; CALM.moved++;\n");
// (a group of more than 40 parts, such as a bus: each part has a record of its own of where it stood still, and they all move with the group. Without this
// a bus lost its body and its cab 170 m from where it was parked: only the wheel, the dials and the mirrors were left in the view from the driver's seat)
hook("calmDown(this);", "    for (let q = this; q !== null; q = q.parent) if (q.calm > 0) { q.calm = 0; q.calmS = undefined; }\n", "    for (let q = this; q !== null; q = q.parent) if (q.calm > 0) { q.calm = 0; q.calmS = undefined; }\n    if (this.children.length > 40) calmDown(this);\n");
hook("calmDown = o =>", "  const O = THREE.Object3D.prototype;\n  O.updateMatrix = function () {\n", "  const O = THREE.Object3D.prototype, calmDown = o => { for (const c of o.children) { if (c.calm > 0) { c.calm = 0; c.calmS = undefined; } if (c.children.length > 40) calmDown(c); } };\n  O.updateMatrix = function () {\n");
// ---- animals: one mesh each (LEAN.rig) ----
hook("const LEANRIG = ", "function packRig(r) {\n", "const LEANRIG = { list: [], on: false };                                // (fused by LEAN.rig, the ones made before it exists at the start-up)\nfunction packRig(r) {\n");
hook("else LEANRIG.list.push(r);", "  for (const o of new Set(parts)) mergeStatic(o);\n  return r;\n}", "  for (const o of new Set(parts)) mergeStatic(o);\n  if (LEANRIG.on) LEAN.rig(r); else LEANRIG.list.push(r);\n  return r;\n}");
// ---- trees past 230 m: a third, much lighter copy ----
hook("K.thin = mk(", "K.far = mk(K.leafy ? this.light(K.geo, 5, 2) : this.bark(K.geo, 36), false);", "K.far = mk(K.leafy ? this.light(K.geo, 5, 2) : this.bark(K.geo, 36), false); K.thin = mk(K.leafy ? this.light(K.geo, 14, 3.3) : this.bark(K.geo, 12), false);");
hook("K.near.count = K.far.count = K.thin.count = 0;", "K.near.count = K.far.count = 0;", "K.near.count = K.far.count = K.thin.count = 0;");
hook("put(d > 230 ? K.thin : K.far, l, 0,", "put(K.far, l, 0, Math.ceil(", "put(d > 230 ? K.thin : K.far, l, 0, Math.ceil(");
hook("for (const im of [K.near, K.far, K.thin]) {", "for (const im of [K.near, K.far]) {", "for (const im of [K.near, K.far, K.thin]) {");
// ---- the land's broad bumps: their slope from a picture of slopes (measured across the pixel, it came out in fine lines) ----
hook("const DETAIL_G = ", "const DETAIL_GLSL = {", "const DETAIL_G = (() => { const s = DETAIL.image.data, S = 256, d = new Uint8Array(S * S * 4), g = (i, j) => s[(((j + S) % S) * S + ((i + S) % S)) * 4 + 1], e = v => Math.max(0, Math.min(255, Math.round(128 + v * 3))); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = (y * S + x) * 4; d[o] = e(g(x + 1, y) - g(x - 1, y)); d[o + 1] = e(g(x, y + 1) - g(x, y - 1)); d[o + 3] = 255; } const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = DETAIL.anisotropy; t.needsUpdate = true; return t; })();\nconst DETAIL_GLSL = {");
hook("length(dFdx(vDW))", "(1.0 - smoothstep(12.0, 80.0, dDist))", "(1.0 - smoothstep(8.0, 28.0, dDist)) * (1.0 - smoothstep(0.016, 0.05, max(length(dFdx(vDW)), length(dFdy(vDW))))) * 0.7");      // (grain finer than a pixel, as on a slope seen flat, would only make dots)
hook("uniform sampler2D uDetail, uDetailG;", "uniform sampler2D uDetail;", "uniform sampler2D uDetail, uDetailG;");
hook("vec2 dLs = ", "+ (dA.g - 0.5) * 7.0 + (dB.g - 0.5) * 0.9;", ";\n#define DLS\n    vec2 dLs = (texture2D(uDetailG, vDW.xz * 0.0061).rg + texture2D(uDetailG, vDW.xz * 0.047).rg - 1.0039) * 1.82;");
hook("uDetailG = { value: DETAIL_G }", "sh.uniforms.uDetail = { value: DETAIL };", "sh.uniforms.uDetail = { value: DETAIL }; sh.uniforms.uDetailG = { value: DETAIL_G };");
hook("dot(gv, normal)", "bs));\n      } }`;", "bs));\n      } }\n#ifdef DLS\n    { vec3 gv = (viewMatrix * vec4(dLs.x, 0.0, dLs.y, 0.0)).xyz; normal = normalize(normal - (gv - normal * dot(gv, normal))); }\n#endif`;");
hook("    LEAN.end(); LEAN.hide(out, C.fr);\n", "      g.visible = false; out.push(g);\n    }\n  }\n", "      g.visible = false; out.push(g);\n    }\n    LEAN.end(); LEAN.hide(out, C.fr);\n  }\n");
// the clouds' steps start at one of 16 depths, in a pattern of 4 × 4 dots that CINE's last pass averages away completely (Low has no such pass: noise, as before)
hook("bq = ivec2(gl_FragCoord.xy)", "t = t0 + dt * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))));", "t = t0 + dt * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))); if (uSteps > 8.5) { ivec2 bq = ivec2(gl_FragCoord.xy) & 3; int bx = bq.x ^ bq.y; t = t0 + dt * (float(((bx & 1) << 3) | ((bq.y & 1) << 2) | (bx & 2) | ((bq.y & 2) >> 1)) + 0.5) / 16.0; }");
// ---- Auto: a lighter Medium between Low and Medium that keeps the light and the water; short hitches (arriving somewhere new) no longer count as a slow computer (where the processor is the limit, Low is hardly quicker: so only below 22) ----
hook("lite: { name:", "    medium: { name: \"Medium\", px: 1.25,", "    lite: { name: \"Medium (light)\", px: 1.25, aa: true, sh: 1536, box: 95, every: 3, fog: 1200, near: 38, dens: 0.72, grass: true, sky: 9, ppl: 14, pr: 52, pf: 300, cut: 0.017, wheel: 105, mirror: true, say: \"all the light and water, drawn a little less far\" },\n    medium: { name: \"Medium\", px: 1.25,");
hook('ORDER: ["ultralow", "low", "lite",', 'ORDER: ["ultralow", "low", "medium", "high", "ultra"]', 'ORDER: ["ultralow", "low", "lite", "medium", "high", "ultra"]');
hook("[6, 10, 12, 14, 18, 22][GFX.ORDER", "[6, 10, 14, 18, 22][GFX.ORDER", "[6, 10, 12, 14, 18, 22][GFX.ORDER");
hook("GFX.hit < 4", "    const now = performance.now(); GFX.n++; if (!GFX.t0) { GFX.t0 = now; GFX.n = 0; return; }", "    const now = performance.now(), gap = now - (GFX.last ?? now); GFX.last = now; GFX.n++; if (!GFX.t0) { GFX.t0 = now; GFX.n = GFX.hit = 0; return; } if (gap > 250 && GFX.hit < 4) { GFX.hit++; GFX.n--; GFX.t0 += gap; }");
hook("GFX.t0 = now; GFX.n = GFX.hit = 0; if (GFX.pick", "GFX.t0 = now; GFX.n = 0; if (GFX.pick", "GFX.t0 = now; GFX.n = GFX.hit = 0; if (GFX.pick");
hook('? 22 : 30) ? GFX.slow', "GFX.slow = GFX.fps < 30 ? GFX.slow + 1 : 0;", 'GFX.slow = GFX.fps < (GFX.key === "medium" ? 27 : GFX.key === "lite" ? 22 : 30) ? GFX.slow + 1 : 0;');
hook("GFX.fast >= 7 && i < 4", "GFX.fast >= 7 && i < 3", "GFX.fast >= 7 && i < 4");
// ---- distant soldiers can be seen again ----
hook("const slabs = g =>", "  gun?.traverse(o => { if (o.isMesh) bits.push({ o, g: o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, c: o.material.map ? new THREE.Color(0x2c2f29) : o.material.color }); });\n", "  // (the rifle's outline in a few boxes: the real one has 45,000 corners, more than a picture can be wide, so no soldier past the nearest was drawn)\n  const slabs = g => {\n    const p = g.attributes.position, ix = g.index, C = ix ? ix.count : p.count; if (!g.boundingBox) g.computeBoundingBox();\n    const b = g.boundingBox, z0 = b.min.z, n = Math.max(1, Math.min(8, Math.round((b.max.z - z0) / 0.1))), L = (b.max.z - z0) / n || 1, B = Array.from({ length: n }, () => new THREE.Box3()), t = [0, 1, 2].map(() => new THREE.Vector3()), T = new THREE.Box3(), P = [], Q = [], c = new THREE.Vector3(), d = new THREE.Vector3();\n    for (let i = 0; i < C; i += 3) {\n      for (let k = 0; k < 3; k++) t[k].fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k);\n      T.setFromPoints(t); const a = T.min.z, e = T.max.z;\n      for (let j = Math.max(0, Math.floor((a - z0) / L)); j < n && z0 + j * L <= e; j++) { T.min.z = Math.max(a, z0 + j * L); T.max.z = Math.min(e, z0 + (j + 1) * L); B[j].union(T); }\n    }\n    for (const q of B) { if (q.isEmpty()) continue; q.getSize(d); q.getCenter(c); const x = new THREE.BoxGeometry(Math.max(d.x, 0.008), Math.max(d.y, 0.008), Math.max(d.z, 0.008)).translate(c.x, c.y, c.z).toNonIndexed(); P.push(...x.attributes.position.array); Q.push(...x.attributes.normal.array); }\n    const o = new THREE.BufferGeometry(); o.setAttribute(\"position\", new THREE.Float32BufferAttribute(P, 3)); o.setAttribute(\"normal\", new THREE.Float32BufferAttribute(Q, 3)); return o;\n  };\n  gun?.traverse(o => { if (o.isMesh && o.geometry.attributes.position.count) bits.push({ o, g: slabs(o.geometry), c: new THREE.Color(0x25272a) }); });\n");
// (thin floor slabs shaded themselves in stripes: the offset follows the size of a shadow pixel now)
hook("3 * c.box / c.sh", "s.normalBias = c.sh < 2048 ? 0.12 * 1024 / c.sh : GFX.nb;", "s.normalBias = Math.max(GFX.nb, Math.min(0.3, 3 * c.box / c.sh));");
hook("LEAN.update(); CINE.light();", "GFX.frame(); CINE.light();", "GFX.frame(); LEAN.update(); CINE.light();");
hook("window.__game = { CINE, AQUA, LEAN, TREES, drawView, frame,", "window.__game = {", "window.__game = { CINE, AQUA, LEAN, TREES, drawView, frame,");
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("cine installed into", out);
