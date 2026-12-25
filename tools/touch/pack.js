/* ==== PACK START ==== (made from tools/touch by install.mjs: don't edit it in the page)
   Keeping the world small in memory, so that phones can hold it. Grow: a list of numbers that grows in a typed array (kind "n":
   normals in a byte each, "c": colours in two bytes, else floats). packed(): a geometry from such lists, with repeated corners of
   a face stored once. slimWorld(): smaller normals for everything that was merged by hand, and no texture coordinates where there is no picture, once the world stands;
   on phones it also stores shared corners once (share), cars and trucks included: a dent unpacks its own copy (dentCopy). */
class Grow {
  constructor(kind = "p") { this.k = kind === "n" ? 127 : kind === "c" ? 65535 : 0; this.A = kind === "n" ? Int8Array : kind === "c" ? Uint16Array : Float32Array; this.a = new this.A(768); this.length = 0; }
  push() { const n = arguments.length, L = this.length; let a = this.a; if (L + n > a.length) { a = new this.A(Math.ceil((L + n) * 1.6)); a.set(this.a); this.a = a; }
    if (this.k) for (let i = 0; i < n; i++) { const v = arguments[i]; a[L + i] = Math.round((v > 1 ? 1 : v < -1 ? -1 : v) * this.k); } else for (let i = 0; i < n; i++) a[L + i] = arguments[i]; return (this.length = L + n); }
}
// lists: { position: [Grow, 3], ... }; each corner is compared with the seven before it
function packed(lists) {
  const L = Object.entries(lists).map(([name, [g, S]]) => ({ name, g, S, a: g.a, o: 0 })), n = L[0].g.length / L[0].S, idx = new Uint32Array(n); let m = 0;
  for (let i = 0; i < n; i++) { let hit = -1;
    for (let j = m - 1; j >= 0 && j > m - 8 && hit < 0; j--) { let same = true; for (const l of L) { const a = l.a, S = l.S; for (let q = 0; q < S; q++) if (a[i * S + q] !== a[j * S + q]) { same = false; break; } if (!same) break; } if (same) hit = j; }
    if (hit < 0) { for (const l of L) { const a = l.a, S = l.S; for (let q = 0; q < S; q++) a[m * S + q] = a[i * S + q]; } hit = m++; } idx[i] = hit; }
  const geo = new THREE.BufferGeometry(); for (const l of L) { geo.setAttribute(l.name, new THREE.BufferAttribute(l.a.slice(0, m * l.S), l.S, !!l.g.k)); l.g.a = null; }
  geo.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(idx) : idx, 1)); return geo;
}
// HANDHELD: a small touch screen. Its memory is the tightest: what is only ever looked at is let go once the graphics chip has it
const HANDHELD = globalThis.__phone ?? (!globalThis.process?.versions?.node && !!globalThis.matchMedia?.("(pointer: coarse)")?.matches && !globalThis.matchMedia("(any-pointer: fine)").matches);
function visual(geo) { if (HANDHELD) for (const a of [...Object.values(geo.attributes), geo.index]) a?.onUpload(function () { this.array = null; }); return geo; }
// share(): corners that are the same in everything (position, normal, texture...) stored once, with a list of which three make each
// triangle. Merged shapes have three corners of their own per triangle; cars and trucks shrink to a third. Only the order of storage changes.
function share(g) {
  const L = Object.values(g.attributes), P = g.attributes.position; if (g.index || !P || P.count < 300 || Object.keys(g.morphAttributes).length || L.some(a => a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute || a.usage !== THREE.StaticDrawUsage || !a.array || a.count !== P.count)) return 0;
  const n = P.count, A = L.map(a => a.array), Z = L.map(a => a.itemSize), K = L.length, at = new Uint32Array(n), idx = new Uint32Array(n), pa = P.array; let m = 0;
  for (let i = 0; i < n; i++) { let hit = -1; const x = pa[i * 3], y = pa[i * 3 + 1], z = pa[i * 3 + 2];
    for (let j = m - 1, e = Math.max(0, m - 32); j >= e; j--) { const o = at[j]; if (pa[o * 3] !== x || pa[o * 3 + 1] !== y || pa[o * 3 + 2] !== z) continue;
      let same = true; for (let k = 0; k < K && same; k++) { const a = A[k], S = Z[k]; for (let q = 0; q < S; q++) if (a[i * S + q] !== a[o * S + q]) { same = false; break; } } if (same) { hit = j; break; } }
    if (hit < 0) { at[m] = i; hit = m++; } idx[i] = hit; }
  if (m > n * 0.75) return 0; let was = 0, now = n * (m < 65536 ? 2 : 4);
  for (const [name, a] of Object.entries(g.attributes)) { const S = a.itemSize, src = a.array, b = new src.constructor(m * S); for (let j = 0; j < m; j++) { const o = at[j] * S; for (let q = 0; q < S; q++) b[j * S + q] = src[o + q]; } was += src.byteLength; now += b.byteLength; g.setAttribute(name, new THREE.BufferAttribute(b, S, a.normalized)); }
  g.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(idx) : idx, 1)); g.userData.packed = true; return was - now;
}
// a copy to push dents into: every triangle with its own corners again, and normals in floats
function dentCopy(g) {
  const o = g.index && g.userData.packed ? g.toNonIndexed() : g.clone(), a = o.attributes.normal;
  if (a && !(a.array instanceof Float32Array)) { const f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); } o.setAttribute("normal", new THREE.BufferAttribute(f, 3)); }
  return o;
}
function slimWorld(keep) {
  const no = new Set(), seen = new Set(); let n = 0; if (!HANDHELD) for (const o of keep) o.traverse(m => { if (m.geometry) no.add(m.geometry); });
  scene.traverse(o => { const g = o.geometry, a = g?.attributes?.normal; if (!g || no.has(g) || seen.has(g) || o.isSkinnedMesh || !a || a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array) || g.userData.shared && !HANDHELD || a.usage !== THREE.StaticDrawUsage || a.count < 300) return; seen.add(g);
    const b = new Int8Array(a.array.length); for (let i = 0; i < b.length; i++) b[i] = Math.round(Math.max(-1, Math.min(1, a.array[i])) * 127); g.setAttribute("normal", new THREE.BufferAttribute(b, 3, true)); n += b.length * 3; });
  // texture coordinates that nothing looks up: every material on it is a plain one without a picture
  const on = new Map(), plain = m => !!m && !m.isShaderMaterial && !m.defines?.USE_UV && !Object.hasOwn(m, "onBeforeCompile") && !Object.values(m).some(v => v?.isTexture);
  scene.traverse(o => { const g = o.geometry; if (g?.attributes?.uv && !no.has(g)) on.set(g, (on.get(g) ?? true) && !o.isInstancedMesh && !o.isSkinnedMesh && !g.userData.shared && g.attributes.uv.count >= 300 && [o.material].flat().every(plain)); });
  for (const [g, ok] of on) if (ok) { n += g.attributes.uv.array?.byteLength ?? 0; g.deleteAttribute("uv"); }
  if (HANDHELD) { const done = new Set(); scene.traverse(o => { const g = o.geometry; if (!g || !o.isMesh || o.isSkinnedMesh || done.has(g)) return; done.add(g); n += share(g); });
    // the widest painted skins (aircraft, trucks): kept at the size the graphics chip would shrink them to anyway
    const pics = new Set(); scene.traverse(o => { for (const m of [o.material].flat()) if (m?.map?.image?.getContext) pics.add(m.map); });
    for (const t of pics) { const c = t.image, w = c.width, h = c.height; if (w < 2048 || h > 1024 || t.version !== 1) continue; const k = 1024 / w, d = document.createElement("canvas"); d.width = 1024; d.height = Math.round(h * k); d.getContext("2d").drawImage(c, 0, 0, d.width, d.height); t.image = d; c.width = c.height = 0; n += w * h * 4 - d.width * d.height * 4; } }
  return n;
}
/* ==== PACK END ==== */
