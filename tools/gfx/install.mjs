// The graphics levels, the trees by distance, the land worked out as you come near it:   node tools/gfx/install.mjs <in.html> <out.html>
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n");
let s = raw.replace(/\r/g, "");
const file = n => readFileSync(new URL("./" + n, import.meta.url), "utf8").replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const block = (name, f, anchor, before) => { const A = `/* ==== ${name} START ====`, Z = `/* ==== ${name} END ==== */\n`, code = file(f), i = s.indexOf(A); if (i >= 0) { const a = s.lastIndexOf("\n", i) + 1; s = s.slice(0, a) + code + s.slice(s.indexOf(Z, i) + Z.length); } else once(anchor, before ? code + anchor : anchor + code); };
block("GRAPHICS", "gfx.js", "const VIEWCUT = {", true);
// ---- what each level sets ----
hook('antialias: !/low/.test(', "new THREE.WebGLRenderer({ antialias: true,", 'new THREE.WebGLRenderer({ antialias: !/low/.test((() => { try { return localStorage.getItem("hilltop.gfx") || ""; } catch { return ""; } })()),');
hook("scene.fog.far = GFX.c.fog + ((inLab", "scene.fog.far = 1500 + ((inLab ? 140 : 80) - 1500) * ugK;", "scene.fog.far = GFX.c.fog + ((inLab ? 140 : 80) - GFX.c.fog) * ugK;");
hook("|| scene.fog.far !== GFX.c.fog", "} else if (scene.fog.near !== 320) { scene.fog.near = 320; scene.fog.far = 1500; }", "} else if (scene.fog.near !== 320 || scene.fog.far !== GFX.c.fog) { scene.fog.near = 320; scene.fog.far = GFX.c.fog; }");
hook("- s.radius < GFX.c.fog + 400", "s.center.z - cam.z) - s.radius < 1900; }", "s.center.z - cam.z) - s.radius < GFX.c.fog + 400; }");
hook("int ST = int(uSteps);", "const int ST = 11;", "int ST = int(uSteps);");
hook("uniform float uCov, uFlash, uDay, uSteps;", "uniform float uCov, uFlash, uDay;", "uniform float uCov, uFlash, uDay, uSteps;");
hook("uSteps: { value: 11 }", "Object.assign(SKY.u, { uCloud:", "Object.assign(SKY.u, { uSteps: { value: 11 }, uCloud:");
hook("if (GFX.c.grass) GRASS.update();", "TREE_T.value = time; GRASS.update();", "TREE_T.value = time; if (GFX.c.grass) GRASS.update();");
hook('im.name = "grassNear";', "im.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(im); return im;", 'im.setColorAt(0, new THREE.Color(1, 1, 1)); im.name = "grassNear"; scene.add(im); return im;');
hook("inCockpit() && GFX.c.mirror", "const v = P.active && inCockpit() ? P.vehicle : null;\n  if (mirrorsLive", "const v = P.active && inCockpit() && GFX.c.mirror ? P.vehicle : null;\n  if (mirrorsLive");
hook("farWheels(u, d);", "      if (d < 230) continue;\n      if (d - u.r < far && u.r / d > 0.006 &&", "      farWheels(u, d); if (d < 150) continue;\n      if (d - u.r < far && u.r / d > GFX.c.cut &&");
hook("GFX.frame();", "  FX.draw(); const sk = FX.shake", "  GFX.frame(); FX.draw(); const sk = FX.shake");
hook('id="mGfx"', '    <button id="mTeam" data-show="title paused">', '    <div id="mGfx" data-show="title paused" role="group" aria-label="Graphics"><span>🎨 Graphics</span><button data-g="auto">Auto</button><button data-g="ultralow">Ultra low</button><button data-g="low">Low</button><button data-g="medium">Medium</button><button data-g="high">High</button><button data-g="ultra">Ultra high</button></div>\n    <p class="teamLine" id="mGfxLine" data-show="title paused"></p>\n    <button id="mTeam" data-show="title paused">');
hook("#menu #mGfx", "  #menu button.primary {", "  #menu #mGfx { display: flex; flex-wrap: wrap; gap: 4px; justify-content: center; align-items: center; margin: 8px 0 2px; font-size: 12px; } #menu #mGfx span { flex-basis: 100%; text-align: center; opacity: .85; }\n  #menu #mGfx button { width: auto; flex: 1 1 28%; margin: 0; padding: 6px 4px; font-size: 12px; } #menu #mGfx button.on { background: #f0a030; border-color: #f0a030; color: #1b1b1b; }\n  #menu button.primary {");
// ---- the land past the detailed middle: heights and tiles worked out when they're first needed (in Node, for the tests, all at once) ----
hook("const LAZY = ", "let HGRID = null;\n", "let HGRID = null;\nconst LAZY = !globalThis.process?.versions?.node || !!globalThis.__lazy;\n// a node of the height grid that hasn't been worked out yet\nfunction hNode(k) { const v = HGRID.h[k]; if (v === v) return v; const N1 = HGRID.n + 1; return (HGRID.h[k] = HGRID.make(k % N1, (k / N1) | 0, k, N1)); }\n");
hook("const d0 = hNode(k)", "  return fx + fz < 1 ? d[k] + (d[k + 1] - d[k]) * fx + (d[k + N1] - d[k]) * fz\n    : d[k + N1 + 1] + (d[k + N1] - d[k + N1 + 1]) * (1 - fx) + (d[k + 1] - d[k + N1 + 1]) * (1 - fz);", "  const d1 = hNode(k + 1), d2 = hNode(k + N1); if (fx + fz < 1) { const d0 = hNode(k); return d0 + (d1 - d0) * fx + (d2 - d0) * fz; }\n  const d3 = hNode(k + N1 + 1); return d3 + (d2 - d3) * (1 - fx) + (d1 - d3) * (1 - fz);");
hook("function terrainExact(", "=== g) return g; }\n  const h0 = terrainHeight0(x, z)", "=== g) return g; }\n  return terrainExact(x, z);\n}\nfunction terrainExact(x, z) {\n  const h0 = terrainHeight0(x, z)");
hook("if (LAZY) h.fill(NaN); else for", "    for (let b = 0; b < N1; b++) for (let a = 0; a < N1; a++) { const x = -MAP_HALF + a * 10,", "    if (LAZY) h.fill(NaN); else for (let b = 0; b < N1; b++) for (let a = 0; a < N1; a++) { const x = -MAP_HALF + a * 10,");
hook("if (!LAZY) for (let b = 0;", "    for (let b = 0; b < N1; b++) for (let a = 0; a < N1; a++) { const k = b * N1 + a; if (h[k] === h[k]) continue;", "    if (!LAZY) for (let b = 0; b < N1; b++) for (let a = 0; a < N1; a++) { const k = b * N1 + a; if (h[k] === h[k]) continue;");
hook("HGRID = { n, h, make(", "    HGRID = { n, h };\n", `    HGRID = { n, h, make(a, b, k, N1) { const x = -MAP_HALF + a * 10, z = -MAP_HALF + b * 10; if (Math.max(Math.abs(x), Math.abs(z)) < 1190) return 0; if (edgeD(x, z) > SEA.c1 + 60) return SEA.bed;
      if ((a % 2 || b % 2) && plain(x, z)) return b % 2 ? (a % 2 ? (hNode(k - N1 + 1) + hNode(k + N1 - 1)) / 2 : (hNode(k - N1) + hNode(k + N1)) / 2) : (hNode(k - 1) + hNode(k + 1)) / 2; return terrainExact(x, z); } };
`);
hook("const tile = (i, j) => {", "  let verts = 0;\n  for (let i = -MAP_HALF / TS; i < MAP_HALF / TS; i++) for (let j = -MAP_HALF / TS; j < MAP_HALF / TS; j++) {\n    const x0 = i * TS, z0 = j * TS;", "  let verts = 0; const LIST = [];\n  const tile = (i, j) => {\n    const x0 = i * TS, z0 = j * TS;");
hook("x0 + TS <= 1200 && z0 >= -1200 && z0 + TS <= 1200) return;", "x0 + TS <= 1200 && z0 >= -1200 && z0 + TS <= 1200) continue;", "x0 + TS <= 1200 && z0 >= -1200 && z0 + TS <= 1200) return;");
hook("> SEA.c1 - 30)) return;", "> SEA.c1 - 30)) continue;", "> SEA.c1 - 30)) return;");
hook("WORLD.landNear = ", "WORLD.cull.push(m); verts += pos.length / 3;\n  }\n", `WORLD.cull.push(m); verts += pos.length / 3; return m;
  };
  for (let i = -MAP_HALF / TS; i < MAP_HALF / TS; i++) for (let j = -MAP_HALF / TS; j < MAP_HALF / TS; j++) if (LAZY) LIST.push({ i, j, x: (i + 0.5) * TS, z: (j + 0.5) * TS }); else tile(i, j);
  // the tiles within r of a spot, nearest first, for at most ms; true once they're all there
  WORLD.landNear = (x, z, r, ms) => { if (!LIST.length) return true; const t0 = performance.now(); for (;;) { let b = -1, bd = r + TS * 0.71; for (let k = 0; k < LIST.length; k++) { const d = Math.hypot(LIST[k].x - x, LIST[k].z - z); if (d < bd) { bd = d; b = k; } } if (b < 0) return true; const q = LIST[b]; LIST[b] = LIST[LIST.length - 1]; LIST.pop(); tile(q.i, q.j); if (performance.now() - t0 > ms) return false; } };
  // every frame: what you could be standing on or looking at close by at once, the rest a tile at a time
  WORLD.landAhead = () => { if (!LIST.length) return; const c = camera.position; WORLD.landNear(c.x, c.z, 450, 1e4); WORLD.landNear(c.x, c.z, GFX.c.fog + 350, 0); };
`);
hook("// (the land under this part of the map first)", "  const t0 = performance.now(); if (!mapGot()) return;\n", "  const t0 = performance.now(); if (!mapGot()) return;\n  if (MAPX.tiles.length && !MAPX.wait) { const t = MAPX.tiles[0], w = 2 * t.H / t.n; if (!WORLD.landNear(-t.H + (t.i + 0.5) * w, -t.H + (t.j + 0.5) * w, w * 0.71, GAME.state === \"play\" ? 3 : 12)) return; }      // (the land under this part of the map first)\n");
hook("// (every tree under this part of the map)", "  const culled = WORLD.cull.filter(o => !o.visible); for (const o of culled) o.visible = true;\n", "  const culled = WORLD.cull.filter(o => !o.visible); for (const o of culled) o.visible = true;\n  if (TREELOD.on) { TREELOD.at = null; TREELOD.fill((cam.left + cam.right) / 2, 0, -(cam.top + cam.bottom) / 2, 0, w * 0.75, 1); }      // (every tree under this part of the map)\n");
hook("WORLD.landNear(SPAWN.x, SPAWN.z,", "    const far = WORLD.cull.filter(o => !o.visible), pv = P.root.visible;", "    WORLD.landNear(SPAWN.x, SPAWN.z, GFX.c.fog + 350, 1e5); TREELOD.update();\n    const far = WORLD.cull.filter(o => !o.visible), pv = P.root.visible;");
// ---- the map's pictures come ready-made (assets/map/map.js, written by make-map.mjs): drawing them took half of every frame for the first minutes ----
hook("function mapReady(", "function mapStep() {", `// the ready-made pictures; without the file (or with ?drawmap) the page draws them itself, as before
function mapReady() { return new Promise(done => { if (globalThis.process?.versions?.node || /drawmap/.test(location.search)) return done(false); const el = document.createElement("script"), no = () => done(false); el.src = "assets/map/map.js"; el.onerror = no; el.onload = async () => { try { const M = window.__map; delete window.__map; if (!M || M.half !== MAP_HALF) return no(); for (const [k, c] of [["near", MAPX.img], ["all", MAPX.imgAll]]) { const im = new Image(); im.src = M[k]; await im.decode(); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); } done(true); } catch (e) { console.warn("map file", e); no(); } }; document.head.append(el); }); }
function mapStep() {`);
hook("mapReady().then(ok => ok || mapCacheLoad())", "  mapCacheLoad().then(ok => {", "  mapReady().then(ok => ok || mapCacheLoad()).then(ok => {");
hook("t0 - MAPX.wait < 12000", "t0 - MAPX.wait < 2000", "t0 - MAPX.wait < 12000");
// ---- team play: your place 20 times a second, and played back as close behind as the line allows ----
hook("? 1 / 20 : 0.25", "NET.sendT = NET.spd > 0.15 || r ? 1 / 15 : 0.25;", "NET.sendT = NET.spd > 0.15 || r ? 1 / 20 : 0.25;");
hook("m.jit = ", "  const t = (s.ts ?? now) + m.off;\n", "  const t = (s.ts ?? now) + m.off; m.jit = (m.jit ?? 25) * 0.95 + Math.min(200, Math.max(0, now - t)) * 0.05; { let j = 0; for (const q of NET.members.values()) if (q.jit > j) j = q.jit; NET.delay += (Math.max(90, Math.min(220, 75 + 2 * j)) - NET.delay) * 0.05; }      // (how late packets come decides how far behind the playback runs)\n");
hook("window.__game = { GFX, MAPX,", "window.__game = {", "window.__game = { GFX, MAPX, mapStep,");
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("graphics levels installed into", out);
