/* ==== FAST START ==== (made from tools/fast/fast.js by tools/fast/install.mjs: don't edit it in the page)
   The same results for less work while the world is built. */
// Rounded boxes: thousands of them. three.js works each one out corner by corner; here the unit shape is worked out once per number of steps
// and only scaled (RB: per corner the normal, which side of the box it is on, and how far along the round edge it lies, for the picture)
const RB = new Map();
class RoundedBoxGeometry extends THREE.BufferGeometry {
  constructor(width = 1, height = 1, depth = 1, segments = 2, radius = 0.1) {
    super(); this.type = "BoxGeometry"; this.parameters = { width: 1, height: 1, depth: 1, widthSegments: segments * 2 + 1, heightSegments: segments * 2 + 1, depthSegments: segments * 2 + 1 }; segments = segments * 2 + 1; radius = Math.min(width / 2, height / 2, depth / 2, radius); let T = RB.get(segments);
    if (!T) {
      const b = new THREE.BoxGeometry(1, 1, 1, segments, segments, segments), g = b.toNonIndexed(), p = g.attributes.position.array, n = p.length / 3, S = new Int8Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n * 2), B = new Int8Array(n * 2), v = new THREE.Vector3(), t = new THREE.Vector3(), f = new THREE.Vector3(), h = 0.5 / segments;
      const D = [[1, 0, 0, "z", "y", "y", "z"], [-1, 0, 0, "z", "y", "y", "z"], [0, 1, 0, "x", "z", "z", "x"], [0, -1, 0, "x", "z", "z", "x"], [0, 0, 1, "x", "y", "y", "x"], [0, 0, -1, "x", "y", "y", "x"]];
      for (let i = 0; i < n; i++) { v.fromArray(p, i * 3); for (const [k, q] of [[0, "x"], [1, "y"], [2, "z"]]) { S[i * 3 + k] = Math.sign(v[q]); v[q] -= Math.sign(v[q]) * h; } v.normalize().toArray(N, i * 3);
        const d = D[Math.floor(i / (n / 6))]; f.set(d[0], d[1], d[2]); for (const e of [0, 1]) { t.copy(v); t[d[4 + e * 2]] = 0; t.normalize(); A[i * 2 + e] = 1 - t.angleTo(f) / (Math.PI / 4); B[i * 2 + e] = Math.sign(t[d[3 + e * 2]]) === 1 ? 1 : 0; } }
      RB.set(segments, T = { n, S, N, A, B, P: p.slice(), U: g.attributes.uv.array.slice(), G: b.groups });
    }
    const { n, S, N, A, B } = T; for (const q of T.G) this.addGroup(q.start, q.count, q.materialIndex);
    if (segments === 1) { const P = T.P.slice(), U = T.U.slice(); this.setAttribute("position", new THREE.BufferAttribute(P, 3)); this.setAttribute("normal", new THREE.BufferAttribute(N.slice(), 3)); this.setAttribute("uv", new THREE.BufferAttribute(U, 2)); return; }
    const P = new Float32Array(n * 3), U = new Float32Array(n * 2), bx = width / 2 - radius, by = height / 2 - radius, bz = depth / 2 - radius, arc = 2 * Math.PI * radius / 4;
    for (let i = 0; i < n * 3; i += 3) { P[i] = bx * S[i] + N[i] * radius; P[i + 1] = by * S[i + 1] + N[i + 1] * radius; P[i + 2] = bz * S[i + 2] + N[i + 2] * radius; }
    const L = [[depth, height], [depth, height], [width, depth], [width, depth], [width, height], [width, height]], I = [[0, 1], [1, 1], [1, 0], [1, 1], [1, 1], [0, 1]], per = n / 6;
    for (let s = 0; s < 6; s++) for (const e of [0, 1]) { const c = Math.max(L[s][e] - 2 * radius, 0), ar = 0.5 * arc / (arc + c), len = c / (arc + c), inv = I[s][e];
      for (let i = s * per, k = i * 2 + e; i < (s + 1) * per; i++, k += 2) { const u = B[k] ? A[k] * ar : len + ar + ar * (1 - A[k]); U[k] = inv ? 1 - u : u; } }
    this.setAttribute("position", new THREE.BufferAttribute(P, 3)); this.setAttribute("normal", new THREE.BufferAttribute(N.slice(), 3)); this.setAttribute("uv", new THREE.BufferAttribute(U, 2));
  }
  copy(o) { super.copy(o); this.parameters = { ...o.parameters }; return this; }
}
/* ==== FAST END ==== */
