/* ==== GRAPHICS START ==== (made from tools/gfx by install.mjs: don't edit it in the page)
   The five graphics levels and Auto (GFX.set(key), kept in localStorage "hilltop.gfx"), the trees by distance, and the wheels of
   far vehicles. GFX.c is the level in use; whatever costs time to draw reads its numbers. No setting makes the shaders build again,
   so a change is felt at once (only `aa`, smooth edges, waits for the next loading). */
const GFX = {
  LEVELS: {
    ultralow: { name: "Ultra low", px: 0.6, aa: false, sh: 512, box: 55, every: 4, fog: 650, near: 0, dens: 0.4, grass: false, sky: 5, ppl: 8, pr: 32, pf: 180, cut: 0.03, wheel: 60, mirror: false, say: "for old laptops and phones" },
    low: { name: "Low", px: 0.8, aa: false, sh: 1024, box: 80, every: 3, fog: 900, near: 28, dens: 0.6, grass: false, sky: 7, ppl: 12, pr: 45, pf: 260, cut: 0.02, wheel: 90, mirror: false, say: "for laptops without a graphics card" },
    medium: { name: "Medium", px: 1.25, aa: true, sh: 2048, box: 110, every: 2, fog: 1200, near: 50, dens: 0.85, grass: true, sky: 9, ppl: 18, pr: 60, pf: 360, cut: 0.013, wheel: 130, mirror: true, say: "a good balance" },
    high: { name: "High", px: 1.5, aa: true, sh: 2048, box: 140, every: 1, fog: 1500, near: 85, dens: 1, grass: true, sky: 11, ppl: 24, pr: 75, pf: 480, cut: 0.009, wheel: 190, mirror: true, say: "for a computer with a graphics card" },
    ultra: { name: "Ultra high", px: 2, aa: true, sh: 4096, box: 150, every: 1, fog: 2100, near: 170, dens: 1, grass: true, sky: 16, ppl: 34, pr: 100, pf: 600, cut: 0.006, wheel: 320, mirror: true, say: "for a strong gaming computer" },
  }, ORDER: ["ultralow", "low", "medium", "high", "ultra"], pick: "auto", key: "high", c: null, fps: 0, n: 0, t0: 0, slow: 0, fast: 0, failed: 9, fr: 0,
  // what this device should manage: by its graphics chip, its cores and memory, and whether it's a phone
  guess() {
    if (globalThis.process?.versions?.node) return "high";
    let gpu = ""; try { const gl = renderer.getContext(), x = gl.getExtension("WEBGL_debug_renderer_info"); gpu = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch {}
    const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8, touch = !!globalThis.matchMedia?.("(pointer: coarse)")?.matches; GFX.gpu = gpu;
    if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return "ultralow";
    if (touch || mem <= 3 || /mali|adreno|powervr/i.test(gpu)) return mem <= 4 || cores <= 4 ? "ultralow" : "low";
    if (/rtx|radeon rx|apple m\d|arc\W*(tm\W*)?[ab]\d/i.test(gpu)) return cores >= 8 ? "high" : "medium";
    if (/nvidia|geforce|quadro|gtx/i.test(gpu)) return "medium";
    return cores >= 8 && mem >= 8 ? "medium" : "low";
  },
  set(pick, save = true) { GFX.pick = GFX.LEVELS[pick] ? pick : "auto"; GFX.failed = 9; if (save) try { localStorage.setItem("hilltop.gfx", GFX.pick); } catch {} GFX.use(GFX.pick === "auto" ? GFX.guess() : GFX.pick); },
  use(key) {
    const c = GFX.LEVELS[key]; GFX.key = key; GFX.c = c; GFX.slow = GFX.fast = 0; GFX.t0 = 0;
    RES.max = Math.min((globalThis.devicePixelRatio || 1) * (c.px < 1 ? c.px : 1), HANDHELD && c.px === 1.25 ? 1 : c.px); RES.min = HANDHELD || c.px < 1 ? Math.min(0.6, RES.max) : RES.max * 0.85; RES.cur = RES.max; RES.fps0 = 0; RES.stuck = 0; RES.cool = 6; if (RES.on) { renderer.setPixelRatio(RES.cur); resize(); }
    const s = sun.shadow; GFX.nb ??= s.normalBias; if (s.mapSize.x !== c.sh) { s.mapSize.set(c.sh, c.sh); s.map?.dispose(); s.map = null; } s.normalBias = c.sh < 2048 ? 0.12 * 1024 / c.sh : GFX.nb; Object.assign(s.camera, { left: -c.box, right: c.box, top: c.box, bottom: -c.box }); s.camera.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = true;
    HUMANS.max = c.ppl; HUMANS.r = c.pr; HUMANS.farR = c.pf; if (SKY.u.uSteps) SKY.u.uSteps.value = c.sky; for (const m of scene.children) if (m.name === "grassNear") m.visible = c.grass;
    TREELOD.at = null; GFX.show();
  },
  // Auto: a level down when it stays under 30 pictures a second, one up when there's plenty of room (never back to one that was too slow)
  watch() {
    const now = performance.now(); GFX.n++; if (!GFX.t0) { GFX.t0 = now; GFX.n = 0; return; } const T = (now - GFX.t0) / 1000; if (T < 3) return;
    GFX.fps = Math.round(GFX.n / T); GFX.t0 = now; GFX.n = 0; if (GFX.pick !== "auto" || !RES.on || document.hidden || T > 5) return;
    const i = GFX.ORDER.indexOf(GFX.key); GFX.slow = GFX.fps < 30 ? GFX.slow + 1 : 0; GFX.fast = GFX.fps > 56 && RES.cur >= RES.max - 0.01 ? GFX.fast + 1 : 0;
    if (GFX.slow >= 3 && i > 0) { GFX.failed = i; GFX.use(GFX.ORDER[i - 1]); } else if (GFX.fast >= 7 && i < 3 && i + 1 < GFX.failed) GFX.use(GFX.ORDER[i + 1]);
  },
  show() { const el = document.getElementById("mGfx"); if (!el?.querySelectorAll) return; for (const b of el.querySelectorAll("button")) b.classList.toggle("on", b.dataset.g === GFX.pick); const l = document.getElementById("mGfxLine"); if (l) l.textContent = (GFX.pick === "auto" ? `Auto chose ${GFX.c.name}: ` : `${GFX.c.name}: `) + GFX.c.say + (GFX.fps ? ` · ${GFX.fps} fps` : ""); },
  // once a frame, before drawing: the shadows only every few frames on the lower levels
  frame() { GFX.fr++; const r = renderer.shadowMap; if (GFX.c.every > 1) { r.autoUpdate = false; if (GFX.fr % GFX.c.every === 0) r.needsUpdate = true; } else r.autoUpdate = true; TREELOD.update(); WORLD.landAhead?.(); GFX.watch(); },
};
/* The trees: every one is kept in a table by 100 m cells; near you they're drawn in full and cast shadows, further off as a light
   copy (fewer, bigger cards of leaves), past the fog not at all. Refilled when you've moved 10 m. */
const TREELOD = { on: false, at: null, cells: new Map(), kinds: [], n: 0,
  light(geo, keep, grow) {                                         // every `keep`th card, grown so the crown stays as full
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count / 6; if (n < 24) return g; const out = new THREE.BufferGeometry(), ids = []; for (let i = 0; i < n; i++) if (i % keep === 0) ids.push(i);
    for (const k in g.attributes) { const a = g.attributes[k], S = a.itemSize, arr = new a.array.constructor(ids.length * 6 * S); ids.forEach((id, j) => { for (let q = 0; q < 6 * S; q++) arr[j * 6 * S + q] = a.array[id * 6 * S + q]; if (k === "position") for (let ax = 0; ax < 3; ax++) { let m = 0; for (let v = 0; v < 6; v++) m += arr[(j * 6 + v) * 3 + ax] / 6; for (let v = 0; v < 6; v++) { const o = (j * 6 + v) * 3 + ax; arr[o] = m + (arr[o] - m) * grow; } } }); out.setAttribute(k, new THREE.BufferAttribute(arr, S, a.normalized)); }
    return out; },
  bark(geo, most) {                                                // the biggest faces of the wood: the trunk and the main limbs
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), p = g.attributes.position.array, n = p.length / 9; if (n <= most) return g; const L = [];
    for (let i = 0; i < n; i++) { const o = i * 9, a = p[o + 3] - p[o], b = p[o + 4] - p[o + 1], c = p[o + 5] - p[o + 2], d = p[o + 6] - p[o], e = p[o + 7] - p[o + 1], f = p[o + 8] - p[o + 2]; L.push([Math.hypot(b * f - c * e, c * d - a * f, a * e - b * d), i]); } L.sort((x, y) => y[0] - x[0]); const ids = L.slice(0, most).map(x => x[1]), out = new THREE.BufferGeometry();
    for (const k in g.attributes) { const a = g.attributes[k], S = a.itemSize, arr = new a.array.constructor(ids.length * 3 * S); ids.forEach((id, j) => arr.set(a.array.subarray(id * 3 * S, (id + 1) * 3 * S), j * 3 * S)); out.setAttribute(k, new THREE.BufferAttribute(arr, S, a.normalized)); } return out; },
  start() {
    const old = scene.children.filter(o => o.name === "trees"), by = new Map(); if (!old.length) return;
    for (const im of old) { let K = by.get(im.geometry); if (!K) { by.set(im.geometry, K = { geo: im.geometry, mat: im.material, leafy: !!im.instanceColor, i: this.kinds.length, total: 0 }); this.kinds.push(K); }
      const M = im.instanceMatrix.array, C = im.instanceColor?.array; for (let j = 0; j < im.count; j++) { const o = j * 16; if (Math.abs(M[o]) + Math.abs(M[o + 2]) < 1e-5) continue; const x = M[o + 12], z = M[o + 14], ck = Math.floor(x / 100) * 10007 + Math.floor(z / 100); let c = this.cells.get(ck); if (!c) this.cells.set(ck, c = { x: Math.floor(x / 100) * 100 + 50, z: Math.floor(z / 100) * 100 + 50, k: [] }); const l = (c.k[K.i] ??= { m: [], c: [] }); for (let q = 0; q < 16; q++) l.m.push(M[o + q]); if (C) l.c.push(C[j * 3], C[j * 3 + 1], C[j * 3 + 2]); K.total++; }
      scene.remove(im); im.dispose(); }
    WORLD.cull = WORLD.cull.filter(m => m.name !== "trees"); for (const c of this.cells.values()) for (const l of c.k) if (l) { l.m = new Float32Array(l.m); l.c = new Float32Array(l.c); }
    for (const K of this.kinds) { const mk = (geo, sh) => { const im = new THREE.InstancedMesh(geo, K.mat, Math.max(1, K.total)); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (K.leafy) { im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, K.total) * 3), 3); im.instanceColor.setUsage(THREE.DynamicDrawUsage); } im.count = 0; im.frustumCulled = false; im.castShadow = sh; im.receiveShadow = K.leafy; im.name = "treesLOD"; scene.add(im); return im; }; K.near = mk(K.geo, true); K.far = mk(K.leafy ? this.light(K.geo, 5, 2) : this.bark(K.geo, 36), false); this.n += K.leafy ? K.total : 0; }
    this.on = true; },
  fill(x, y, z, near, far, dens) {
    for (const K of this.kinds) K.near.count = K.far.count = 0;
    const put = (im, l, a, n) => { const o = im.count; im.instanceMatrix.array.set(a === 0 && n * 16 === l.m.length ? l.m : l.m.subarray(a * 16, (a + n) * 16), o * 16); if (l.c.length) im.instanceColor.array.set(l.c.subarray(a * 3, (a + n) * 3), o * 3); im.count = o + n; };
    for (const c of this.cells.values()) { const d = Math.hypot(c.x - x, c.z - z); if (d - 71 > far) continue; const mix = d - 71 < near; for (let i = 0; i < c.k.length; i++) { const l = c.k[i]; if (!l) continue; const K = this.kinds[i], n = l.m.length / 16; if (!mix) put(K.far, l, 0, Math.ceil(n * (d > 260 ? dens : 1))); else for (let j = 0; j < n; j++) put(Math.hypot(l.m[j * 16 + 12] - x, l.m[j * 16 + 13] - y, l.m[j * 16 + 14] - z) < near ? K.near : K.far, l, j, 1); } }
    for (const K of this.kinds) for (const im of [K.near, K.far]) { im.visible = im.count > 0; for (const [a, S] of [[im.instanceMatrix, 16], [im.instanceColor, 3]]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, im.count * S); a.needsUpdate = true; } } },
  update() { if (!this.on) return; const c = camera.position, a = this.at; if (a && Math.hypot(a.x - c.x, a.y - c.y, a.z - c.z) < 10 && a.f === GFX.c.fog) return; this.at = { x: c.x, y: c.y, z: c.z, f: GFX.c.fog }; this.fill(c.x, c.y, c.z, GFX.c.near, GFX.c.fog + 150, GFX.c.dens); },
};
// the vehicles' wheels: small, many, and hardly to be seen from afar (each was a draw call, and another in the shadows)
function farWheels(u, d) { if (!u.w) { u.w = []; u.g.traverse(o => { if (o.name === "wheel") { u.w.push(o); o.traverse(m => { m.castShadow = false; }); } }); u.wOn = true; } const on = d < GFX.c.wheel; if (on !== u.wOn) { u.wOn = on; for (const w of u.w) w.visible = on; } }
{ let p = "auto"; try { p = localStorage.getItem("hilltop.gfx") || "auto"; } catch {} if (!globalThis.process?.versions?.node || globalThis.__lazy) TREELOD.start(); GFX.set(p, false);
  document.getElementById("mGfx")?.addEventListener?.("click", e => { const g = e.target?.dataset?.g; if (g) GFX.set(g); }); if (!globalThis.process?.versions?.node) setInterval(() => { if (GAME.state !== "play") GFX.show(); }, 1000); }
/* ==== GRAPHICS END ==== */
