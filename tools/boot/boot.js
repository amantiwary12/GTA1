/* BOOTFAST START -- made from tools/boot by install.mjs: don't edit here.
   The old map's ground (560 x 560 cells and the fine ones along the roads) needs over 700,000 heights, a third of the loading time, and they
   are the same every time. assets/map/land.js has them ready (node tools/boot/make-land.mjs writes it). It is only used while it fits the land:
   landKey() is a print of everything that shapes the land, and a few hundred heights are measured and compared. Otherwise they're all measured, as before. */
const LANDH = { file: globalThis.process?.versions?.node || /[?&](bakeland|slowland)/.test(location.search) ? Promise.resolve(null) : new Promise(done => {
  const el = document.createElement("script"); el.src = "assets/map/land.js"; el.onerror = () => done(null);
  el.onload = async () => { try { const F = window.__land; delete window.__land; const b = Uint8Array.from(atob(F.data), c => c.charCodeAt(0)); F.b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()); F.data = null; done(F); } catch (e) { console.warn("land file", e); done(null); } };
  document.head.append(el); }),
  rec: !globalThis.process?.versions?.node && /[?&]bakeland/.test(location.search), Q: 250,                   // (steps of 4 mm)
  S: 64,                   // (slopes in 64ths)
  out: [[], [], []], put(v, k = 0) { v = v < 0 ? -v * 2 - 1 : v * 2; while (v > 127) { this.out[k].push(v % 128 + 128); v = Math.floor(v / 128); } this.out[k].push(v); },
  b: null, o: [0, 0, 0], get(k = 0) { let v = 0, m = 1, c; do { c = this.b[this.o[k]++]; v += (c & 127) * m; m *= 128; } while (c > 127); return v & 1 ? -(v + 1) / 2 : v / 2; } };
function landKey() {
  let h = 2166136261; const add = s => { for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); };
  for (const f of [terrainHeight0, terrainExact, baseHeight, mountains, crags, highlands, riverCarve, desertLand, lotGrade, villageHeight, lakeProfile, JUNGLE.h]) add(String(f));
  add(JSON.stringify([PADS, FLATS, RW, BASE, LAKE, VILLAGE, RIVER.lake, RIVER.pond, RIVER.S.length, [...TOWNS].map(T => [T.x, T.z, T.y, T.blend]), WORLD.houses.length]));
  for (const R of TROADS) { let s = 0; for (const p of R.pts) s += p.x * 1.3 + p.y * 7 + p.z; add(R.pts.length + "/" + Math.round(s) + "/" + (R.reach ?? 0) + "/" + (R.flat ?? 0)); }
  return (h >>> 0).toString(36);
}
// the grid's heights into H (row by row), or false
function landTake(H, W, X) {
  const F = LANDH.F; if (!F) return false; if (F.key !== landKey() || F.n !== H.length) { console.warn("land file: made for another land (run tools/boot/make-land.mjs)"); return false; }
  LANDH.b = F.b; LANDH.o = [0, F.at[0], F.at[1]];
  for (let i = 0; i < H.length; i++) H[i] = LANDH.get() + (i % W ? H[i - 1] : 0) + (i >= W ? H[i - W] - (i % W ? H[i - W - 1] : 0) : 0);
  for (let i = 71; i < H.length; i += 1049) if (Math.abs(terrainHeight(X(i % W), X(Math.floor(i / W))) - H[i] / LANDH.Q) > 0.01) { console.warn("land file: doesn't fit at", i); LANDH.b = null; return false; }
  return true;
}
// every shader the scene needs, asked for once per material and kind of object instead of once per object (there are over twenty thousand)
function onceEach(scene) {
  const seen = new Set(), L = [], see = (o, m) => { const g = o.geometry, a = g?.attributes ?? {}; const k = m.uuid + (o.isInstancedMesh ? o.instanceColor ? "I" : "i" : "") + (o.isSkinnedMesh ? "s" : "") + (o.isPoints ? "p" : "") + (a.uv1 ? 1 : 0) + (a.uv2 ? 1 : 0) + (a.tangent ? "t" : "") + (a.color?.itemSize === 4 ? 4 : "") + (g?.morphAttributes?.position ? "m" : "") + (g?.morphAttributes?.normal ? "n" : ""); if (seen.has(k)) return false; seen.add(k); return true; };
  scene.traverse(o => { if (!o.material) return; let need = false; for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (see(o, m)) need = true; if (need) L.push(o); });
  return { traverse(f) { L.forEach(f); }, traverseVisible() {}, L };
}
// the reflections' shaders (three.js would only ask for them when the first picture needs them, and then wait for them for five seconds):
// asked for at the very start, they're ready by the time the world is built
function earlyShaders() {
  if (globalThis.process?.versions?.node) return; try { const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), was = renderer.toneMapping; renderer.setRenderTarget(rt); renderer.toneMapping = THREE.NoToneMapping;
    earlyShaders.keep = [64, 128].map(n => { const g = new THREE.PMREMGenerator(renderer); g._setSize(n); g._allocateTargets(); g.compileEquirectangularShader(); g._compileMaterial(g._blurMaterial); return g; });
    renderer.toneMapping = was; renderer.setRenderTarget(null); } catch (e) { console.warn("early shaders", e); renderer.setRenderTarget(null); }
}
// The graphics chip needs some twenty seconds for all the shaders and has nothing else to do while the world is built, so it gets them in
// three goes on the way. A shader is made for a number of lamps, and most lamps are added late: EARLY_LAMPS stands in for all of them.
// (a lamp more or less: change it here too, the console says so. Otherwise these are shaders nobody uses)
const EARLY_LAMPS = { DirectionalLight: 2, HemisphereLight: 1, AmbientLight: 1, PointLight: 13, SpotLight: 3 };
let earlyL = null;
function earlyPrograms() {
  if (globalThis.process?.versions?.node) return;
  try {
    earlyL ??= Object.entries(EARLY_LAMPS).flatMap(([k, n]) => Array.from({ length: n }, () => { const l = new THREE[k](); if (k === "DirectionalLight") l.castShadow = true; return l; }));
    renderer.compile(onceEach(scene), camera, { isScene: true, fog: scene.fog, environment: scene.environment, background: null, traverseVisible(f) { earlyL.forEach(f); } });
  } catch (e) { console.warn("early shaders", e); }
}
function lampCheck() { const n = {}; scene.traverseVisible(o => { if (o.isLight) n[o.type] = (n[o.type] ?? 0) + 1; }); for (const k of new Set([...Object.keys(n), ...Object.keys(EARLY_LAMPS)])) if (n[k] !== EARLY_LAMPS[k]) console.warn(`EARLY_LAMPS (tools/boot): ${k} ${EARLY_LAMPS[k]}, but there are ${n[k]}`); }
/* BOOTFAST END */
