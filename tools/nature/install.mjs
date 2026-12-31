// The layered ground, the rugged mountains and the golden hour:   node tools/nature/install.mjs <in.html> <out.html>      (after jungle, before touch)
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n");
let s = raw.replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const block = (name, f, at) => { const A = `/* ==== ${name} START ====`, Z = `/* ==== ${name} END ==== */\n`, code = readFileSync(new URL("./" + f, import.meta.url), "utf8").replace(/\r/g, ""), i = s.indexOf(A); if (i >= 0) s = s.slice(0, i) + code + s.slice(s.indexOf(Z, i) + Z.length); else once(at, at + code); };
block("LANDS", "land.js", "/* ==== REAL END ==== */\n");
// ---- the ground's material ----
hook('"#include <color_fragment>\\n" + (LAND ?', '      .replace("#include <color_fragment>", "#include <color_fragment>\\n" + DETAIL_GLSL[mode])', '      .replace("#include <color_fragment>", "#include <color_fragment>\\n" + (LAND ? LANDS.GLSL : DETAIL_GLSL[mode]))');
hook('const LAND = mode === "land"', 'function detailMat(mat, mode) {\n', 'function detailMat(mat, mode) {\n  const LAND = mode === "land" && LANDS.ok;\n');
hook("if (LAND) LANDS.dress(sh);", '      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\\n" + DETAIL_BUMP);\n', '      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\\n" + DETAIL_BUMP);\n    if (LAND) LANDS.dress(sh);\n');
// ---- the two mountain ranges: spurs, gullies and crags in place of smooth domes (their feet, the passes and everything else keep their height) ----
hook("function crags(", "function mountains(x, z) {\n", `function crags(x, z, m) {
  if (m < 9) return 0;
  const H = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const V = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (H(i, j) * (1 - a) + H(i + 1, j) * a) * (1 - b) + (H(i, j + 1) * (1 - a) + H(i + 1, j + 1) * a) * b; };
  const wx = x + 44 * V(x * 0.011 + 3, z * 0.011), wz = z + 44 * V(x * 0.011, z * 0.011 + 9);
  let r = 0, a = 1, f = 1 / 105, w = 1; for (let i = 0; i < 4; i++) { let n = 1 - Math.abs(2 * V(wx * f + i * 17.3, wz * f - i * 9.1) - 1); n = n * n * w; w = Math.min(1, n * 2); r += n * a; a *= 0.48; f *= 2.13; }
  const q = r - 0.5; return smooth(9, 48, m) * m * (q > 0 ? 0.62 * q / (1 + 1.1 * q) : 0.8 * q);
}
function mountains(x, z) {
`);
hook("return inner + crags(x, z, inner) + far;", "if (e < 1560) return inner + far; ", "if (e < 1560) return inner + crags(x, z, inner) + far; ");
hook("outer + crags(x, z, inner + outer)", "return inner + outer + far + highlands(x, z, E);", "return inner + outer + crags(x, z, inner + outer) + far + highlands(x, z, E);");
// ---- golden hour: a sun that really stands low (long shadows), warm and strong against a cool sky ----
hook("const gold = smooth(", "  hemi.intensity = 0.3 + 0.6 * f;\n  hemi.color.copy(HEMI_NIGHT).lerp(HEMI_DAY, f);\n", `  hemi.intensity = 0.3 + 0.6 * f;
  hemi.color.copy(HEMI_NIGHT).lerp(HEMI_DAY, f);
  const gold = smooth(-0.1, 0.03, elev) * (1 - smooth(0.16, 0.55, elev));
  if (gold > 0) { sun.intensity += 0.95 * gold; sun.color.lerp(SUN_GOLD, 0.6 * gold * (1 - smooth(0.05, 0.3, elev))); hemi.color.lerp(HEMI_GOLD, 0.6 * gold); }
`);
hook("SUN_GOLD = new", "const HEMI_DAY = new THREE.Color(0xdfefff)", "const SUN_GOLD = new THREE.Color(0xffa056), HEMI_GOLD = new THREE.Color(0x9fb4e8);\nconst HEMI_DAY = new THREE.Color(0xdfefff)");
hook("Math.abs(Math.sin(a)), up ? 0.105 : 0.25)", "Math.max(Math.abs(Math.sin(a)), 0.25) * R", "Math.max(Math.abs(Math.sin(a)), up ? 0.105 : 0.25) * R");
// ---- the trees: grown with curved limbs, scanned bark and full crowns; whole woods between the clearings ----
block("GROW", "trees.js", "/* ==== LANDS END ==== */\n");
hook("const F = treeKit()", "const F = forestKit()", "const F = treeKit()");
hook("K.geo.userData.low ?? this.bark(K.geo, 36)", "this.bark(K.geo, 36)", "(K.geo.userData.low ?? this.bark(K.geo, 36))");
hook("K.geo.userData.low ?? this.bark(K.geo, 12)", "this.bark(K.geo, 12)", "(K.geo.userData.low ?? this.bark(K.geo, 12))");
hook("GROW.woods(open, treeLine)", "if (bh < treeLine(bx, bz)) TREES.plant(bx, bh - 0.1, bz, 5, 0.7 + rnd2() * 0.8); }\n    }\n    i++;\n  }\n", "if (bh < treeLine(bx, bz)) TREES.plant(bx, bh - 0.1, bz, 5, 0.7 + rnd2() * 0.8); }\n    }\n    i++;\n  }\n  GROW.woods(open, treeLine);\n");
// ---- finer, denser grass, the colour of the ground it stands on ----
hook("kind === 3 ? 10 : 42", "const tufts = kind === 3 ? 2 : 3 + Math.floor(r() * 2), nb = kind === 3 ? 10 : 24;", "const tufts = kind === 3 ? 2 : 6 + Math.floor(r() * 3), nb = kind === 3 ? 10 : 42;");
hook("0.015 + r() * 0.02, a +", "(kind === 3 ? 0.8 : 0.28) + r() * (kind === 3 ? 0.5 : 0.42);\n      blade(cx + Math.cos(a) * d, cz + Math.sin(a) * d, h, 0.04 + r() * 0.035, a +", "(kind === 3 ? 0.8 : 0.14) + r() * r() * (kind === 3 ? 0.5 : 0.5);\n      blade(cx + Math.cos(a) * d * 1.5, cz + Math.sin(a) * d * 1.5, h, 0.015 + r() * 0.02, a +");
hook("c[0] * 0.8 + 0.06", "col.setRGB(Math.min(1, c[0] * 1.2), Math.min(1, c[1] * 1.22), Math.min(1, c[2] * 1.05));", "col.setRGB(Math.min(1, c[0] * 0.8 + 0.06), Math.min(1, c[1] * 0.78 + 0.055), Math.min(1, c[2] * 0.8 + 0.015));");
hook(": col.setHSL(0.2 + t * 0.08, 0.34,", ": col.setHSL(0.2 + t * 0.1, 0.5, 0.38 + t * 0.1);", ": col.setHSL(0.2 + t * 0.08, 0.34, 0.4 + t * 0.12);");
hook("k === 3 ? col.setHSL(0.22 + t * 0.06, 0.32,", "k === 3 ? col.setHSL(0.24 + t * 0.06, 0.45, 0.34 + t * 0.08)", "k === 3 ? col.setHSL(0.22 + t * 0.06, 0.32, 0.36 + t * 0.1)");
// ---- what you hear, and where your feet stand ----
block("SENSES", "life.js", "/* ==== GROW END ==== */\n");
hook("SENSES.pass(s, p, _md, step);", "    _md.copy(s.vel).normalize();\n    const meshes = shellsNear(p.x - step - 1", "    _md.copy(s.vel).normalize(); SENSES.pass(s, p, _md, step);\n    const meshes = shellsNear(p.x - step - 1");
hook("SENSES.feet(dt);", "* R; }\n    P.mixer.update(dt);\n", "* R; }\n    P.mixer.update(dt); SENSES.feet(dt);\n");
hook("SENSES.update(dt);", "\n  updateHumans(dt);\n", "\n  updateHumans(dt); SENSES.update(dt);\n");
hook('return desEdge(x, z) < 0 ? "sand"', 'townRoadD(x, z) < 6.5) return "stone";\n  return "grass";', 'townRoadD(x, z) < 6.5) return "stone";\n  return desEdge(x, z) < 0 ? "sand" : "grass";');
hook("  sand: { f:", "  grass: { f: \"highpass\", hz: 1800,", "  sand: { f: \"lowpass\", hz: 1500, q: 0.4, len: 0.2, vol: 0.7, thump: 60, tv: 0.4, attack: 0.05 },\n  grass: { f: \"highpass\", hz: 1800,");
// ---- the air: the sky's colour from Rayleigh and Mie scattering (blue overhead, a red band and a glow round a low sun), and the same air in front of far things ----
hook("vec3 atmo(vec3 d", "uniform float uCov, uFlash, uDay, uSteps; uniform vec4 uStorm; varying vec3 vDir;\n", "uniform float uCov, uFlash, uDay, uSteps; uniform vec4 uStorm; varying vec3 vDir;\n    float airMass(float y) { return 1.0 / (max(y, 0.0) + 0.15 * pow(max(93.885 - degrees(acos(clamp(y, 0.0, 1.0))), 1.0), -1.253)); }\n    vec3 atmo(vec3 d, vec3 s) { const vec3 tR = vec3(0.046, 0.108, 0.265); const float tM = 0.05, g = 0.76; vec3 ext = tR + tM; float mu = dot(d, s); vec3 st = mix(exp(-ext * min(airMass(s.y), 11.0)), vec3(1.0), 0.32 * max(d.y, 0.0)); float pR = 0.0597 * (1.0 + mu * mu), pM = min(0.0796 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5), 0.5); return 30.0 * (tR * pR + tM * pM * 0.55) / ext * (1.0 - exp(-ext * min(airMass(d.y), 10.0))) * st; }\n");
if (!s.includes("atmo(d, uSun), uDay")) { const a = "      col = mix(col, uHor * 0.9, smoothstep(0.0, -0.3, d.y));", i = s.lastIndexOf(a); if (i < 0) throw new Error("the sky has changed"); s = s.slice(0, i) + "      if (d.y > 0.0) col = mix(col, atmo(d, uSun), uDay * 0.75 * smoothstep(0.02, 0.3, d.y));\n" + s.slice(i); }      // (the later of the two skies: the one with clouds)
hook("NATURE_AIR", "/* ==== CINE END ==== */\n", `{ const C = THREE.ShaderChunk, a = "gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );"; if (!C.fog_fragment.includes(a)) console.warn("NATURE_AIR: the fog's shader has changed");
  C.fog_fragment = C.fog_fragment.replace(a, \`vec3 airC = fogColor;
#if defined( STANDARD ) && NUM_DIR_LIGHTS > 0
  { vec3 sc = directionalLights[ 0 ].color; float mx = max( sc.r, max( sc.g, sc.b ) ), m = max( 0.0, -dot( normalize( vViewPosition ), directionalLights[ 0 ].direction ) ); airC += sc / max( mx, 0.001 ) * min( mx, 1.0 ) * vec3( 0.26, 0.17, 0.08 ) * m * m * m * m;
    gl_FragColor.rgb = mix( gl_FragColor.rgb, airC * vec3( 0.86, 0.96, 1.1 ), ( fogFar > 1.0e5 ? 0.0 : 0.3 ) * ( 1.0 - exp( - vFogDepth * 0.0011 ) ) ); }
#endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, airC, fogFactor );\`); }
/* ==== CINE END ==== */
`);
// ---- soft shadows under a low sun: an edge no wider than its few samples can fill (it came out dotted) ----
hook("6.5 * tx ), nb", "13.0 * tx ), nb", "6.5 * tx ), nb"); hook("R * 1.15 ), s = 0.0", "R * 1.6 ), s = 0.0", "R * 1.15 ), s = 0.0");
block("HIDES", "skin.js", "/* ==== SENSES END ==== */\n");
// ---- animals, people, bone and hide (HIDES) ----
hook("HIDES.grow(rig0", "  return packRig({ g, body, legs, knees, neckBase, head, ears, tail, kind, grazeA, restDrop: sy - S.br * 0.5, scale: sc });", "  const rig0 = { g, body, legs, knees, neckBase, head, ears, tail, kind, grazeA, restDrop: sy - S.br * 0.5, scale: sc }; HIDES.grow(rig0, S, col, o); return packRig(rig0);");
hook("HIDES.hen(hen0", "  return packRig({ g, body, legs, knees: [], neckBase: head, head, wings, tail: null, kind: \"chicken\", chick: !!o.chick, grazeA: 0, scale: 1 });", "  const hen0 = { g, body, legs, knees: [], neckBase: head, head, wings, tail: null, kind: \"chicken\", chick: !!o.chick, grazeA: 0, scale: 1 }; HIDES.hen(hen0, s, col, o); return packRig(hen0);");
hook("HIDES.join(r, m);", "m.boundingSphere.radius *= 1.3;\n", "m.boundingSphere.radius *= 1.3; HIDES.join(r, m);\n");
hook("HIDES.shape(k, ANIMAL[k], o);", "WILDLIFE.kindOf = {", "for (const [k, o] of [[\"deer\", {}], [\"horse\", { mane: 1 }], [\"bear\", {}], [\"dog\", { fluffy: 1 }], [\"pig\", { mane: 1 }]]) HIDES.shape(k, ANIMAL[k], o);      // (their bodies, ready before you meet them)\nWILDLIFE.kindOf = {");
hook("pig: o.mane ?", "sheep: 0x2a2420, pig: 0xd98a85 }", "sheep: 0x2a2420, pig: o.mane ? 0x2c2422 : 0xd98a85 }");
hook("HIDES.person(onLoad)", "function loadGLB(file, onLoad, onError) {\n", "function loadGLB(file, onLoad, onError) {\n  onLoad = HIDES.person(onLoad);\n");
hook("boneMat = HIDES.bone(", "const boneMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });", "const boneMat = HIDES.bone(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }));");
hook("polish = HIDES.bone(", "polish = boneMat.clone();", "polish = HIDES.bone(boneMat.clone());");
// ---- the three side roads meet the valley road: a flared piece of road over the gap ----
hook("roadMouth(", "const tunnelGroup = new THREE.Group(); scene.add(tunnelGroup);\n", `const tunnelGroup = new THREE.Group(); scene.add(tunnelGroup);
function roadMouth(x0, z0, tx, tz, hw, lift) {                 // (x0, z0: where the side road begins, tx, tz: away from the valley road)
  const l = Math.hypot(tx, tz); tx /= l; tz /= l; let d = 0; while (d < 30 && Math.abs(x0 - tx * d - roadCX(z0 - tz * d)) > 2.6) d += 0.1;
  const n = 14, m = 16, P = [], I = [], sg = Math.sign(tx), at = (t, s) => { const u = d * t, w = hw + 5.5 * Math.pow(t, 2.6), k = t * t * (3 - 2 * t), cx = x0 - tx * u, cz = z0 - tz * u, zz = z0 - tz * d + s * w * sg, ax = cx - tz * s * w, az = cz + tx * s * w; return [ax + (roadCX(zz) + sg * 2.6 - ax) * k * k, az + (zz - az) * k * k]; };
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = i / n, [x, z] = at(t, j / m * 2 - 1); P.push(x, terrainHeight(x, z) + lift + (0.19 - lift) * Math.min(1, t * 4), z); if (i && j) { const q = i * (m + 1) + j, a = q - m - 2, b = q - m - 1, c = q - 1; I.push(a, b, c, b, q, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const q = new THREE.Mesh(g, roadMat); q.receiveShadow = true; statics.add(q);
}
{ const a = JR_DENSE[JR_START + 1]; roadMouth(a.x, a.z, a.tx, a.tz, 4.2, 0.09);
  const p = MIL_ROAD.pts, k = 0.9, mx = p[0].x + (p[1].x - p[0].x) * k, mz = p[0].z + (p[1].z - p[0].z) * k; roadMouth(mx, mz, p[2].x - p[0].x, p[2].z - p[0].z, 4.5, 0.1);
  let i = 0; while (Math.abs(RP[i].x - roadCX(RP[i].z)) < 12) i++; roadMouth(RP[i].x, RP[i].z, RP[i + 1].x - RP[i - 1].x, RP[i + 1].z - RP[i - 1].z, 4.5, 0.1); }
`);
hook("(the road to the base)", "  if (s < 0 && z >= 222 && z < 248) continue;", "  if (s > 0 && z >= 250 && z < 276) continue;                 // (the road to the base)\n  if (s < 0 && z >= 222 && z < 248) continue;");
// ---- wheat and greens, the flower beds, the rain curtain's edge ----
hook("HIDES.crop(rows,", "  for (let u = u0 + 0.8; u < u1 - 0.5; u += 1.1) for (let w = w0 + 0.6; w < w1 - 1; w += 3) {\n", "  const rows = [], isW = crop === VM.wheat; for (let u = u0 + 0.6; u < u1 - 0.4; u += isW ? 0.46 : 0.8) for (let w = w0 + 0.6; w < w1 - 0.5; w += 0.46) rows.push([VC.x + u, vy(u, w), VC.z + w, isW ? 0.95 : 0.55]);\n  HIDES.crop(rows, isW); if (0) for (let u = u0 + 0.8; u < u1 - 0.5; u += 1.1) for (let w = w0 + 0.6; w < w1 - 1; w += 3) {\n");
hook("const bedPlant = ", "  const tuft = (x, y, z, r = 0.45, n = 11, up = 0.5) =>", "  const bedPlant = (x, y, z, k) => { for (let i = 0; i < 15; i++) { const a = i * 2.4 + k, o = 0.02 + 0.05 * (i % 3); blade(x + Math.cos(a) * o, y, z + Math.sin(a) * o, a, 0.1 + (i * 7 % 5) * 0.03, 0.012 + (i % 3) * 0.004, 0.16 + (i * 3 % 5) * 0.05, pick(GREEN)); } const c = [0xd8455a, 0xf2c53d, 0xf4efe6, 0xa65fc4, 0xf08a3c][k % 5]; for (let f = 0; f < 5; f++) { const a = f * 1.26 + k, X = x + Math.cos(a) * (0.05 + f % 2 * 0.06), Z = z + Math.sin(a) * (0.05 + f % 2 * 0.05), Y = y + 0.25 + (f * 3 % 4) * 0.04; blade(X, y, Z, a, 0.02, 0.005, Y - y, 0x4f7a35); for (let q = 0; q < 6; q++) blade(X, Y - 0.006, Z, q * 1.047, 0.045, 0.014, 0.014, c); } };\n  const tuft = (x, y, z, r = 0.45, n = 11, up = 0.5) =>");
hook("bedPlant(x, y + h", "for (let x = x0 + 0.2; x < x1; x += 0.38) { tuft(x, y + h, (z0 + z1) / 2, 0.36, 8, 0.42);", "for (let x = x0 + 0.14, k = Math.floor(Math.abs(x0 * 7 + z0 * 3)); x < x1 - 0.06; x += 0.21, k++) { bedPlant(x, y + h, (z0 + z1) / 2 + (k % 2 ? 0.07 : -0.07), k);");
hook("vF = abs(dot(", "varying vec2 vU; varying float vD; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.0);", "varying vec2 vU; varying float vD, vF; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normal.xz), normalize(cameraPosition.xz - w.xz)));");
hook("varying float vD, vF; void main() { float a", "varying vec2 vU; varying float vD; void main() { float a = texture2D(uN, vec2(vU.x * 9.0", "varying vec2 vU; varying float vD, vF; void main() { float a = texture2D(uN, vec2(vU.x * 9.0");
hook("smoothstep(0.02, 0.6, vF)", "* smoothstep(60.0, 500.0, vD));", "* smoothstep(60.0, 500.0, vD) * smoothstep(0.02, 0.6, vF));");
// ---- worn paint: army machines, aircraft, cars, lorries; the bases' and airports' ground and walls ----
hook('HIDES.worn(mat(c, AIRP', "air = (c, r = 0.42, me = 0.25, o = {}) => mat(c, AIRP, { roughness: r, metalness: me, ...o }, 6), arm = (c, o = {}) => mat(c, ARMP, { roughness: 0.72, metalness: 0.18, bumpScale: 2, ...o }, 3.2, 0.45);", "air = (c, r = 0.42, me = 0.25, o = {}) => HIDES.worn(mat(c, AIRP, { roughness: r, metalness: me, ...o }, 6), \"air\"), arm = (c, o = {}) => HIDES.worn(mat(c, ARMP, { roughness: 0.72, metalness: 0.18, bumpScale: 2, ...o }, 3.2, 0.45));");
hook("camo = (cols, tile, armour, o = {}) => HIDES.worn(", "camo = (cols, tile, armour, o = {}) => mat(0xffffff, panels(1024, armour ? 5 : 7, { armour, camo: cols, grime: 0.9 }), { roughness: armour ? 0.74 : 0.5, metalness: 0.15, bumpScale: armour ? 2 : 1.2, ...o }, tile, 0.45);", "camo = (cols, tile, armour, o = {}) => HIDES.worn(mat(0xffffff, panels(1024, armour ? 5 : 7, { armour, camo: cols, grime: 0.9 }), { roughness: armour ? 0.74 : 0.5, metalness: 0.15, bumpScale: armour ? 2 : 1.2, ...o }, tile, 0.45), armour ? \"army\" : \"air\");");
hook("const paintMat = (...q) => HIDES.worn(paint0", "  const paintMat = (col, map, o = {}) => env(", "  const paintMat = (...q) => HIDES.worn(paint0(...q), \"road\"), paint0 = (col, map, o = {}) => env(");
hook("const paintMat = (...q) => HIDES.worn(paint1", "  const paintMat = (col, map, metalness = 0.45, roughness = 0.3) => env(", "  const paintMat = (...q) => HIDES.worn(paint1(...q), \"road\"), paint1 = (col, map, metalness = 0.45, roughness = 0.3) => env(");
hook("HIDES.slab(MM.apron", "function warmPeople() {", "if (REAL.ok) { REAL.skin(MM.apron, \"floor\", { ground: 1, tint: 0.85 }); REAL.skin(MM.tarmac, \"asphalt\", { ground: 1, tint: 0.7 }); REAL.skin(MM.conc, \"conc\", { tint: 0.8 }); REAL.skin(MM.hangar, \"corr\", { tint: 0.85 }); HIDES.slab(MM.apron, 7, 7); HIDES.slab(MM.tarmac, 60, 60); }\nfunction warmPeople() {");
hook("milWall = REAL.skin(", "const winMat = std(0x33505e, { metalness: 0.6, roughness: 0.15 });\n", "const winMat = HIDES.pane(std(0x0f1a20, { metalness: 0.1, roughness: 0.12 })), milWall = REAL.skin(std(0xb9a888, { roughness: 0.95 }), \"plaster\", { tint: 0.85 }), milBase = REAL.skin(std(0x77746c, { roughness: 0.95 }), \"conc\", { tint: 0.7 });\n");
hook("h, label, mat = milWall)", "h, label, mat = MM.desert) {\n  mSolid(g => {\n", "h, label, mat = milWall) {\n  mSolid(g => {\n    box(g, w + 0.24, 0.7, d + 0.24, milBase, u, 0, v); box(g, w + 0.5, 0.3, d + 0.5, milBase, u, h + 0.4, v); for (const s of [-1, 1]) for (let k = -w / 2 + 0.25; k <= w / 2; k += (w - 0.5) / Math.max(1, Math.round(w / 7))) box(g, 0.42, h, 0.2, milBase, u + k, 0, v + s * (d / 2 + 0.06));\n    for (let k = 0; k < Math.floor(w / 6); k++) { box(g, 1.5, 0.95, 1.1, MM.white, u - w / 2 + 3 + k * 6, h + 0.7, v + (k % 2 ? 1 : -1) * d * 0.2); cyl(g, 0.4, 0.06, MM.dgrey, u - w / 2 + 3 + k * 6, h + 1.65, v + (k % 2 ? 1 : -1) * d * 0.2, 14); }\n");
hook("1.78, 0.09, 0.26, milBase", "for (const s of [-1, 1]) box(g, 1.5, 1.3, 0.1, winMat, u + k, y, v + s * (d / 2 + 0.03));", "for (const s of [-1, 1]) { const z = v + s * (d / 2 + 0.03); box(g, 1.5, 1.3, 0.1, winMat, u + k, y, z); box(g, 1.78, 0.09, 0.26, milBase, u + k, y - 0.09, z + s * 0.05); box(g, 1.7, 0.09, 0.16, milBase, u + k, y + 1.3, z + s * 0.02); for (const q of [-0.77, 0, 0.77]) box(g, 0.06, 1.3, 0.13, MM.white, u + k + q, y, z + s * 0.02); box(g, 1.5, 0.05, 0.12, MM.white, u + k, y + 0.82, z + s * 0.02); }");
// ---- a road close beside a higher one (Cedar Gap Road under the Frontier Road) runs level with it, not buried under its bank ----
hook("q.y - p.y > 3", "if (q.d < (L.flat ?? 7) + 3) { p.y = q.y; fix.add(i); }", "if (q.d < (L.flat ?? 7) + 3 || (q.d < 18 && q.y - p.y > 3)) { p.y = q.y; fix.add(i); }");
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("nature installed into", out);
