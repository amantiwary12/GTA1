// Makes assets/people/npc/far.glb: a light version (~1,500 triangles, half of them in the head, colours in the vertices, no textures) of every
// realistic person in assets/people/npc. The game draws the people further off with these (see REAL PEOPLE in
// factory3d.html). Each far vertex is one of the full model's own vertices and remembers which (_SRC), so the game can
// pose the far meshes with the full model's skeleton and clips.
//   node tools/make-far-people.mjs [body vertices] [head vertices]      (needs Python with Pillow, to read the textures)
// then: node tools/pack-models.mjs                            (the .glb.js copies, for opening the page from disk)
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), DIR = path.join(ROOT, "assets/people/npc");
const three = p => import(pathToFileURL(path.join(ROOT, "test/node_modules/three", p)).href);
const THREE = await three("build/three.module.js"), { SimplifyModifier } = await three("examples/jsm/modifiers/SimplifyModifier.js");
const KEEP = [+(process.argv[2] ?? 400), +(process.argv[3] ?? 380)], TEX = 128, tmp = fs.mkdtempSync(path.join(os.tmpdir(), "farppl-"));
const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

function readGLB(file) {
  const b = fs.readFileSync(file), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n);
  const acc = i => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], T = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType];
    const w = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], at = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), step = v.byteStride ?? w * T.BYTES_PER_ELEMENT, out = new T(a.count * w);
    for (let k = 0; k < a.count; k++) for (let c = 0; c < w; c++) { const o = at + k * step + c * T.BYTES_PER_ELEMENT; out[k * w + c] = T === Float32Array ? bin.readFloatLE(o) : T === Uint32Array ? bin.readUInt32LE(o) : T === Uint16Array ? bin.readUInt16LE(o) : bin[o]; }
    return out;
  };
  // every texture, small, as raw RGBA
  const tex = j.materials.map((m, i) => {
    const t = m.pbrMetallicRoughness?.baseColorTexture, f = m.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1];
    if (!t) return { f };
    const im = j.images[j.textures[t.index].source], v = j.bufferViews[im.bufferView], src = path.join(tmp, `${i}.img`), raw = path.join(tmp, `${i}.raw`);
    fs.writeFileSync(src, bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength));
    execFileSync("python", ["-P", "-c", "import sys; from PIL import Image; open(sys.argv[2],'wb').write(Image.open(sys.argv[1]).convert('RGBA').resize((int(sys.argv[3]),)*2, Image.BOX).tobytes())", src, raw, String(TEX)]);
    return { f, px: fs.readFileSync(raw) };
  });
  return { j, acc, tex };
}
const texel = (t, u, v) => {
  if (!t.px) return [...t.f];
  const x = Math.floor((u - Math.floor(u)) * TEX) % TEX, y = Math.floor((v - Math.floor(v)) * TEX) % TEX, o = (y * TEX + x) * 4;
  return [0, 1, 2].map(k => lin(t.px[o + k] / 255) * t.f[k]).concat(t.px[o + 3] / 255 * t.f[3]);
};

const out = { asset: { version: "2.0", generator: "make-far-people.mjs" }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], accessors: [], bufferViews: [], buffers: [] }, chunks = [];
let at = 0;
function put(arr, type, componentType, extra = {}) {
  const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - (b.length % 4)) % 4;
  out.bufferViews.push({ buffer: 0, byteOffset: at, byteLength: b.length }); chunks.push(b, Buffer.alloc(pad)); at += b.length + pad;
  out.accessors.push({ bufferView: out.bufferViews.length - 1, componentType, count: arr.length / { SCALAR: 1, VEC3: 3, VEC4: 4 }[type], type, ...extra });
  return out.accessors.length - 1;
}
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith(".glb") && f !== "far.glb").sort()) {
  const name = f.replace(".glb", ""), { j, acc, tex } = readGLB(path.join(DIR, f)), prims = j.meshes[0].primitives;
  if (j.meshes.length !== 1 || prims.some(p => p.attributes.POSITION !== prims[0].attributes.POSITION)) throw new Error(`${f}: expected one mesh whose parts share their vertices`);
  const pos = acc(prims[0].attributes.POSITION), uv = acc(prims[0].attributes.TEXCOORD_0), n = pos.length / 3;
  // weld by position; each welded vertex keeps one source vertex and the area-weighted colour round it
  let size = 0; for (const p of pos) size = Math.max(size, Math.abs(p));
  const key = new Map(), weld = new Int32Array(n), src = [], col = [];
  for (let i = 0; i < n; i++) { const k = [0, 1, 2].map(c => Math.round(pos[i * 3 + c] / size * 2e4)).join(); let w = key.get(k); if (w == null) { key.set(k, w = src.length); src.push(i); col.push([0, 0, 0, 0]); } weld[i] = w; }
  const tris = [[], []], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), P = (v, i) => v.fromArray(pos, i * 3);
  for (const p of prims) {
    const ix = acc(p.indices), t = tex[p.material], cut = /opacity/i.test(j.materials[p.material].name), part = /head|opacity|helmet/i.test(j.materials[p.material].name) ? 1 : 0;
    for (let i = 0; i < ix.length; i += 3) {
      const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]], area = P(B, b).sub(P(A, a)).cross(P(C, c).sub(A)).length() + 1e-9;
      const mid = texel(t, (uv[a * 2] + uv[b * 2] + uv[c * 2]) / 3, (uv[a * 2 + 1] + uv[b * 2 + 1] + uv[c * 2 + 1]) / 3);
      if (cut && mid[3] < 0.45) continue;                      // (see-through hair tips)
      const w = [weld[a], weld[b], weld[c]]; if (w[0] === w[1] || w[1] === w[2] || w[0] === w[2]) continue;
      tris[part].push(...w);
      for (const [k, v] of [[w[0], a], [w[1], b], [w[2], c]]) { const own = texel(t, uv[v * 2], uv[v * 2 + 1]); for (let q = 0; q < 3; q++) col[k][q] += (mid[q] * 0.7 + own[q] * 0.3) * area; col[k][3] += area; }
    }
  }
  const g = new THREE.BufferGeometry(), wp = new Float32Array(src.length * 3), back = new Map();
  src.forEach((s, w) => { for (let c = 0; c < 3; c++) wp[w * 3 + c] = pos[s * 3 + c]; });
  g.setAttribute("position", new THREE.BufferAttribute(wp, 3));
  // the head is simplified on its own, so the face keeps its shape
  const parts = tris.map((t, k) => { g.setIndex(t); return new SimplifyModifier().modify(g, Math.max(0, new Set(t).size - KEEP[k])); }), used = new Set(tris.flat()).size;
  const n0 = parts[0].attributes.position.count, sp = new THREE.BufferAttribute(Float32Array.from(parts.flatMap(p => [...p.attributes.position.array])), 3), index = parts.flatMap((p, k) => [...p.index.array].map(i => i + k * n0));
  // the surviving vertices are original ones: find each again by its position
  const hk = (x, y, z) => `${Math.fround(x)},${Math.fround(y)},${Math.fround(z)}`;
  src.forEach((_, w) => back.set(hk(wp[w * 3], wp[w * 3 + 1], wp[w * 3 + 2]), w));
  const N = sp.count, oP = new Float32Array(N * 3), oS = new Float32Array(N), oC = new Uint16Array(N * 4); let lost = 0;
  for (let i = 0; i < N; i++) {
    let w = back.get(hk(sp.getX(i), sp.getY(i), sp.getZ(i)));
    if (w == null) { lost++; let bd = 1e9; src.forEach((_, q) => { const d = (wp[q * 3] - sp.getX(i)) ** 2 + (wp[q * 3 + 1] - sp.getY(i)) ** 2 + (wp[q * 3 + 2] - sp.getZ(i)) ** 2; if (d < bd) { bd = d; w = q; } }); }
    oS[i] = src[w]; for (let c = 0; c < 3; c++) { oP[i * 3 + c] = wp[w * 3 + c]; oC[i * 4 + c] = Math.round(Math.min(1, col[w][c] / Math.max(1e-9, col[w][3])) * 65535); } oC[i * 4 + 3] = 65535;
  }
  const ix = new Uint16Array(index), bb = new THREE.Box3().setFromBufferAttribute(sp);
  out.meshes.push({ name, primitives: [{ attributes: { POSITION: put(oP, "VEC3", 5126, { min: bb.min.toArray(), max: bb.max.toArray() }), COLOR_0: put(oC, "VEC4", 5123, { normalized: true }), _SRC: put(oS, "SCALAR", 5126) }, indices: put(ix, "SCALAR", 5123) }] });
  out.nodes.push({ name, mesh: out.meshes.length - 1 }); out.scenes[0].nodes.push(out.nodes.length - 1);
  console.log(name.padEnd(9), `${tris.flat().length / 3} → ${ix.length / 3} triangles, ${used} → ${N} vertices${lost ? `, ${lost} matched by distance` : ""}`);
}
out.buffers.push({ byteLength: at });
let js = Buffer.from(JSON.stringify(out)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
const bin = Buffer.concat(chunks), head = (len, type) => { const h = Buffer.alloc(8); h.writeUInt32LE(len, 0); h.writeUInt32LE(type, 4); return h; }, top = Buffer.alloc(12);
top.writeUInt32LE(0x46546c67, 0); top.writeUInt32LE(2, 4); top.writeUInt32LE(28 + js.length + bin.length, 8);
fs.writeFileSync(path.join(DIR, "far.glb"), Buffer.concat([top, head(js.length, 0x4e4f534a), js, head(bin.length, 0x004e4942), bin]));
fs.rmSync(tmp, { recursive: true, force: true });
console.log("far.glb", Math.round(fs.statSync(path.join(DIR, "far.glb")).size / 1024), "KB");
