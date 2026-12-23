/* ---- your private helicopter (the one Skyway Charters flies to you; it waits on the prison's helipad): a gloss-black light
   twin with a ducted tail fan. Source: tools/vehicles/private.js, put in the page by tools/vehicles/scripts/swap-private.mjs.
   - The body is one smooth skin through SECS. Windows, door gaps, seals, stripes and panel lines are painted on canvases in the
     skin's own unwrapped space (heliSkin.px), and the windows are holes in the paint (alphaTest), so you see the real cabin.
   - Local axes: +z the nose, +x its left. The pilot sits on the right (x < 0). y = 0 is under the skids. ---- */
function heliSkin(secs) {
  const S = [...secs].sort((a, b) => a[0] - b[0]), n = S.length, M = S.map(() => []);
  for (let c = 1; c < 7; c++) {                              // smooth (monotone) curves through the sections
    const d = []; for (let i = 0; i < n - 1; i++) d.push((S[i + 1][c] - S[i][c]) / (S[i + 1][0] - S[i][0]));
    for (let i = 0; i < n; i++) M[i][c] = i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  }
  const z0 = S[0][0], z1 = S[n - 1][0], cache = new Map(), N = 48;
  const ev = z => {
    z = Math.max(z0, Math.min(z1, z)); let i = 0; while (i < n - 2 && z > S[i + 1][0]) i++;
    const h = S[i + 1][0] - S[i][0], t = (z - S[i][0]) / h, t2 = t * t, t3 = t2 * t, r = [z];
    for (let c = 1; c < 7; c++) r.push((2 * t3 - 3 * t2 + 1) * S[i][c] + (t3 - 2 * t2 + t) * h * M[i][c] + (-2 * t3 + 3 * t2) * S[i + 1][c] + (t3 - t2) * h * M[i + 1][c]);
    return r;
  };
  // half a section, from under the belly (s = 0) round to the top (s = 1), evenly spaced: [half width, y]
  const half = z => {
    const key = Math.round(z * 2000); let q = cache.get(key); if (q) return q;
    const [, w, b, t, nt, nb, ym] = ev(z), raw = [], K = 160;
    for (let i = 0; i <= K; i++) { const a = (i / K - 0.5) * Math.PI, c = Math.cos(a), s = Math.sin(a), e = 2 / (s >= 0 ? nt : nb); raw.push([i % K ? w * c ** e : 0, ym + (s >= 0 ? t - ym : ym - b) * Math.sign(s) * Math.abs(s) ** e]); }
    const L = [0]; for (let i = 1; i <= K; i++) L.push(L[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    q = []; let j = 0;
    for (let i = 0; i <= N; i++) { const want = L[K] * i / N; while (j < K - 1 && L[j + 1] < want) j++; const f = Math.min(1, (want - L[j]) / (L[j + 1] - L[j] || 1)); q.push([raw[j][0] + (raw[j + 1][0] - raw[j][0]) * f, raw[j][1] + (raw[j + 1][1] - raw[j][1]) * f]); }
    cache.set(key, q); return q;
  };
  const pt = (z, s, side = 1) => { const q = half(z), f = Math.max(0, Math.min(1, s)) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i; return V(side * (q[i][0] + (q[i + 1][0] - q[i][0]) * k), q[i][1] + (q[i + 1][1] - q[i][1]) * k, z); };
  const nrm = (z, s, side = 1) => {
    const h = 0.012, za = Math.max(z0, Math.min(z1 - h, z)), sa = Math.max(0.01, Math.min(0.99, s));
    const v = pt(za, sa + 0.01, side).sub(pt(za, sa - 0.01, side)).cross(pt(za + h, sa, side).sub(pt(za, sa, side))).normalize();
    return v.multiplyScalar(side);
  };
  const at = (z, s, side = 1, off = 0) => { const p = pt(z, s, side); return off ? p.addScaledVector(nrm(z, s, side), off) : p; };
  // where on the section a height (on the flank) or a distance from the centre line (over the top) is
  const sAtY = (z, y) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (pt(z, m).y < y) a = m; else b = m; } return (a + b) / 2; };
  const sAtX = (z, x) => { let a = 0.5, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (pt(z, m).x > x) a = m; else b = m; } return (a + b) / 2; };
  // the distance along the skin from the tail end: stretches the texture evenly over the nose
  const U = [0], UN = 400, zi = i => z0 + (z1 - z0) * i / UN;
  for (let i = 1; i <= UN; i++) { const a = ev(zi(i - 1)), b = ev(zi(i)); U.push(U[i - 1] + Math.hypot(zi(i) - zi(i - 1), (b[1] - a[1]) * 0.7, (b[3] - a[3]) * 0.7)); }
  const u = z => { const f = Math.max(0, Math.min(1, (z - z0) / (z1 - z0))) * UN, i = Math.min(UN - 1, Math.floor(f)); return U[i] + (U[i + 1] - U[i]) * (f - i); };
  const zOf = v => { let a = z0, b = z1; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (u(m) < v) a = m; else b = m; } return (a + b) / 2; };
  return { z0, z1, ev, pt, nrm, at, sAtY, sAtX, u, zOf };
}
function makeHeli() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); scene.add(g);
  const PI = Math.PI, lerp = (a, b, t) => a + (b - a) * t;
  const tex = (cv, srgb = true) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
  // what its gloss reflects: a soft sky, a bright band over a blurred horizon and the ground (smoother than the shared ENV)
  const SKY = (() => { try {
    const face = k => { const [cv, c] = canvas(128, 128); if (k === 2) { const q = c.createRadialGradient(80, 50, 4, 64, 64, 92); q.addColorStop(0, "#ffffff"); q.addColorStop(0.22, "#e6f0f9"); q.addColorStop(1, "#6f9cc9"); c.fillStyle = q; } else if (k === 3) c.fillStyle = "#35332f"; else { const q = c.createLinearGradient(0, 0, 0, 128); for (const [a, b] of [[0, "#6f9cc9"], [0.3, "#b9d2e6"], [0.46, k === 4 ? "#ffffff" : "#eef3f6"], [0.5, "#c9ccc8"], [0.55, "#6a6d66"], [0.7, "#45433d"], [1, "#35332f"]]) q.addColorStop(a, b); c.fillStyle = q; } c.fillRect(0, 0, 128, 128); return cv; };
    const t = new THREE.CubeTexture([0, 1, 2, 3, 4, 5].map(face)); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; } catch { return ENV; } })();
  const BLACK = 0x090c12, GRAPHITE = "#14171d", SILVER = "#c3c9d0";
  // ---- materials ----
  const gloss = (o = {}) => new THREE.MeshPhysicalMaterial({ color: BLACK, metalness: 0.45, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03, envMap: SKY, envMapIntensity: 0.85, ...o });
  const paint = gloss(), satin = std(0x1b1e23, { metalness: 0.6, roughness: 0.38, envMap: ENV, envMapIntensity: 0.8 }), rubber = std(0x0d0e10, { roughness: 0.85, metalness: 0 });
  const steel = std(0x9ea5ac, { metalness: 0.92, roughness: 0.28, envMap: ENV, envMapIntensity: 1 }), alloy = std(0x565b61, { metalness: 0.85, roughness: 0.4, envMap: ENV, envMapIntensity: 0.8 }), chrome = std(0xe4e9ee, { metalness: 1, roughness: 0.08, envMap: ENV, envMapIntensity: 1.2 });
  const burnt = std(0x3a3531, { metalness: 0.9, roughness: 0.36, envMap: ENV, envMapIntensity: 0.7, side: THREE.DoubleSide }), hole = std(0x050506, { roughness: 1, metalness: 0, side: THREE.DoubleSide });
  const yellow = std(0xe9ae0c, { roughness: 0.38, metalness: 0.1, envMap: ENV, envMapIntensity: 0.4 }), blade = std(0x1c1f23, { metalness: 0.35, roughness: 0.42, envMap: ENV, envMapIntensity: 0.6 });
  const trimM = std(0x2f3337, { roughness: 0.82 }), dashM = std(0x34383d, { roughness: 0.78, metalness: 0.05 }), greyP = std(0x5b6168, { roughness: 0.6, metalness: 0.15 }), knobM = std(0x17191c, { roughness: 0.45, metalness: 0.2, envMap: ENV, envMapIntensity: 0.35 });
  const olive = std(0x5a5e42, { roughness: 0.62, metalness: 0, envMap: ENV, envMapIntensity: 0.18 }), oliveD = std(0x474b34, { roughness: 0.66, metalness: 0 }), shellM = std(0xe6e6e1, { roughness: 0.4, metalness: 0, envMap: ENV, envMapIntensity: 0.3 }), piping = std(0xd8d6c6, { roughness: 0.7 });
  const cream = std(0xcdbd9f, { roughness: 0.6, metalness: 0, envMap: ENV, envMapIntensity: 0.18 }), creamD = std(0x9f8c6c, { roughness: 0.65 }), walnut = std(0x4a2a16, { roughness: 0.22, metalness: 0.05, envMap: ENV, envMapIntensity: 0.6 }), carpet = std(0x23262b, { roughness: 1 });
  const strip = new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), red = std(0xc01a14, { roughness: 0.4 });
  const glassM = new THREE.MeshStandardMaterial({ color: 0x0c1218, metalness: 0.55, roughness: 0.03, envMap: SKY, envMapIntensity: 1.7, transparent: true, opacity: 0.5, alphaTest: 0.03, depthWrite: false, side: THREE.DoubleSide });
  const lampGlass = new THREE.MeshStandardMaterial({ color: 0xbfd0dc, metalness: 0.2, roughness: 0.02, envMap: ENV, envMapIntensity: 1.5, transparent: true, opacity: 0.25, depthWrite: false });
  // ---- the airframe: [z, half width, belly, top, squareness of the top, of the belly, widest at y] ----
  const K = heliSkin([
    [3.16, 0.03, 1.17, 1.23, 2, 2, 1.2], [3.1, 0.17, 1.02, 1.33, 2, 2, 1.18], [2.96, 0.36, 0.88, 1.47, 2.1, 2.1, 1.17], [2.7, 0.56, 0.76, 1.65, 2.2, 2.2, 1.18], [2.35, 0.71, 0.68, 1.92, 2.3, 2.3, 1.22], [1.95, 0.8, 0.63, 2.17, 2.4, 2.5, 1.28],
    [1.5, 0.86, 0.6, 2.35, 2.5, 2.7, 1.34], [0.9, 0.89, 0.585, 2.45, 2.7, 2.8, 1.38], [0.0, 0.9, 0.58, 2.48, 2.8, 2.8, 1.4], [-0.8, 0.89, 0.6, 2.48, 2.8, 2.7, 1.42], [-1.4, 0.83, 0.72, 2.47, 2.6, 2.5, 1.5], [-1.95, 0.69, 0.98, 2.45, 2.4, 2.3, 1.66], [-2.45, 0.49, 1.34, 2.42, 2.2, 2.1, 1.84],
    [-2.95, 0.32, 1.66, 2.38, 2.1, 2, 1.99], [-3.6, 0.235, 1.8, 2.33, 2, 2, 2.06], [-5.2, 0.18, 1.91, 2.3, 2, 2, 2.1], [-7.0, 0.135, 2.04, 2.33, 2, 2, 2.18]]);
  const ZT = -2.95, PER = 3.0;                                // the pod's skin ends here; the boom has a texture of its own
  // ---- painting in the skin's space: a view is a range of it [u0, u1, s0, s1] on a W x H canvas ----
  const view = (za, zb, s0, s1, W, H) => ({ u0: K.u(za), u1: K.u(zb), s0, s1, W, H });
  const px = (R, z, s) => [(K.u(z) - R.u0) / (R.u1 - R.u0) * R.W, (1 - (s - R.s0) / (R.s1 - R.s0)) * R.H];
  const at = (z, y) => [z, K.sAtY(z, y)], over = (z, x) => [z, K.sAtX(z, x)];      // a point on the flank by height, or over the top by its distance from the middle
  const poly = (c, R, pts, r = 0.06) => {                     // a closed outline with rounded corners
    const m = R.W / (R.u1 - R.u0), P = pts.map(p => px(R, p[0], p[1])), n = P.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    c.beginPath(); c.moveTo(...mid(P[n - 1], P[0]));
    for (let i = 0; i < n; i++) c.arcTo(P[i][0], P[i][1], ...mid(P[i], P[(i + 1) % n]), (pts[i][2] ?? r) * m);
    c.closePath();
  };
  const line = (c, R, pts, w, col) => { c.strokeStyle = col; c.lineWidth = w * R.W / (R.u1 - R.u0); c.lineJoin = c.lineCap = "round"; c.beginPath(); pts.forEach((p, i) => { const q = px(R, ...p); i ? c.lineTo(...q) : c.moveTo(...q); }); c.stroke(); };
  const smooth3 = (pts, f) => { const cv = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0)), false, "centripetal"); return cv.getPoints(70).map(p => f(p.x, p.y)); };
  const along = (z, ya, yb) => Array.from({ length: 24 }, (_, i) => at(z, lerp(ya, yb, i / 23)));
  // the windows and doors
  const WIN = {
    screen: [over(2.6, 0.035), over(2.05, 0.035), over(1.42, 0.035), over(1.36, 0.36), over(1.36, 0.58), at(1.5, 2.13), at(1.72, 1.92), at(1.98, 1.68), at(2.16, 1.5), over(2.4, 0.5), over(2.54, 0.28)],
    chin: [at(2.88, 1.1), at(2.62, 1.14), at(2.26, 1.16), at(2.2, 1.0), at(2.4, 0.86), at(2.7, 0.9)],
    front: [at(1.13, 2.2), at(1.4, 2.03), at(1.72, 1.73), at(1.95, 1.48), at(1.9, 1.33), at(1.3, 1.33), at(0.6, 1.35), at(0.55, 1.75), at(0.58, 2.18)],
    rear: [at(0.24, 2.2), at(0.28, 1.8), at(0.26, 1.4), at(-0.4, 1.41), at(-0.98, 1.43), at(-1.0, 1.8), at(-0.94, 2.19), at(-0.3, 2.22)],
    aft: [at(-1.3, 2.15), at(-1.3, 1.75), at(-1.4, 1.58), at(-1.66, 1.72), at(-1.78, 2.0), at(-1.68, 2.14)],
    roof: [over(1.12, 0.14), over(0.55, 0.14), over(0.55, 0.5), over(1.12, 0.5)],
  };
  const DOOR = [at(1.18, 2.3), at(1.42, 2.13), at(1.76, 1.83), at(2.05, 1.52), at(2.08, 1.25), at(1.96, 0.86), at(1.6, 0.76), at(0.7, 0.74), at(0.44, 0.86), at(0.42, 1.5), at(0.46, 2.26)];
  const CAB = [at(0.36, 2.28), at(0.36, 1.5), at(0.38, 0.76), at(-0.4, 0.76), at(-1.1, 0.8), at(-1.13, 1.5), at(-1.1, 2.28)];      // the sliding cabin door (closed)
  const STRIPE = smooth3([[3.08, 1.2], [2.6, 1.24], [2.0, 1.27], [0.6, 1.27], [-0.7, 1.3], [-1.6, 1.47], [-2.4, 1.77], [-3.2, 1.98], [-4.6, 2.05], [-7.0, 2.16]], at);
  const seams = [along(-1.2, 0.72, 2.46), along(-2.15, 1.15, 2.42), along(2.24, 0.7, 1.4), [at(2.24, 1.0), at(2.95, 1.02)], [at(-1.2, 1.12), at(-2.3, 1.42)], [at(-1.2, 2.24), at(-2.9, 2.3)], along(-1.72, 0.9, 1.3)];
  function dress(R, part) {                                   // part: "body", "door", "tail" (paint), "trim", "doorTrim" (the lining inside), "glass", "doorGlass"
    const [cv, c] = canvas(R.W, R.H), door = part.startsWith("door"), lining = /trim/i.test(part);
    const wins = door ? [WIN.front] : [WIN.screen, WIN.chin, WIN.rear, WIN.aft, WIN.roof];
    if (/glass/i.test(part)) { c.fillStyle = "#fff"; for (const w of wins) { poly(c, R, w); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 0.05 * R.W / (R.u1 - R.u0); c.stroke(); } return tex(cv); }
    c.fillStyle = lining ? "#868d94" : "#0b0e15"; c.fillRect(0, 0, R.W, R.H);
    if (!lining) {
      // graphite below the silver coachline
      c.fillStyle = GRAPHITE; c.beginPath(); STRIPE.forEach((p, i) => { const q = px(R, ...p); i ? c.lineTo(...q) : c.moveTo(...q); }); c.lineTo(...px(R, K.z0, 0)); c.lineTo(...px(R, K.z1, 0)); c.fill();
      line(c, R, STRIPE, 0.02, SILVER); line(c, R, STRIPE.map(([z, s]) => [z, s - 0.013]), 0.006, "#8c7a4a");
      for (const sm of part === "tail" ? [along(-3.05, 1.7, 2.37), along(-4.4, 1.86, 2.31), along(-5.9, 1.95, 2.31)] : seams) { line(c, R, sm, 0.007, "#020305"); line(c, R, sm.map(([z, s]) => [z - 0.007, s]), 0.004, "rgba(150,165,185,0.28)"); }
      if (part !== "tail") {
        for (const sm of seams.slice(0, 3)) for (let i = 1; i < 23; i++) { const q = px(R, sm[i][0] + 0.035, sm[i][1]); c.fillStyle = "rgba(150,160,175,0.30)"; c.beginPath(); c.arc(q[0], q[1], 1.5, 0, 7); c.fill(); }
        poly(c, R, CAB, 0.09); c.strokeStyle = "#010203"; c.lineWidth = 0.013 * R.W / (R.u1 - R.u0); c.stroke();
        line(c, R, [at(-1.14, 1.32), at(-1.95, 1.4)], 0.028, "#020304"); line(c, R, [at(-1.14, 1.334), at(-1.95, 1.414)], 0.004, "#6a717a");      // the door's rail
        for (const [z, y, w, h] of [[-1.45, 1.0, 0.24, 0.14], [2.62, 0.96, 0.16, 0.09], [-2.4, 2.08, 0.2, 0.13]]) { poly(c, R, [at(z, y), at(z + w, y), at(z + w, y + h), at(z, y + h)], 0.02); c.strokeStyle = "rgba(2,3,5,0.95)"; c.lineWidth = 2.2; c.stroke(); }
      }
    }
    // seals: a rubber lip round every pane, then the pane itself is cut out
    for (const w of wins) if (part !== "tail") { poly(c, R, w); c.strokeStyle = lining ? "#3b4045" : "#040506"; c.lineWidth = (lining ? 0.05 : 0.062) * R.W / (R.u1 - R.u0); c.stroke(); if (!lining) { c.strokeStyle = "rgba(120,130,142,0.5)"; c.lineWidth = 0.005 * R.W / (R.u1 - R.u0); c.stroke(); } }
    c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000";
    if (part !== "tail") for (const w of wins) { poly(c, R, w); c.fill(); }
    if (door) { c.globalCompositeOperation = "destination-in"; poly(c, R, DOOR, 0.1); c.fill(); }
    else if (part !== "tail") { poly(c, R, DOOR, 0.1); c.fill(); }
    c.globalCompositeOperation = "source-over";
    if (door) { poly(c, R, DOOR, 0.1); c.strokeStyle = "#010203"; c.lineWidth = 0.02 * R.W / (R.u1 - R.u0); c.globalCompositeOperation = "source-atop"; c.stroke(); c.globalCompositeOperation = "source-over"; }
    else if (part === "body" || part === "trim") { poly(c, R, DOOR, 0.1); c.strokeStyle = "#010203"; c.lineWidth = 0.012 * R.W / (R.u1 - R.u0); c.stroke(); }
    return tex(cv);
  }
  // a piece of the skin as a mesh: one side (side 1 / -1) or right round (side 0)
  function panel(parent, R, za, zb, m, nz, ns, { off = 0, side = 0 } = {}) {
    const ps = [], us = [], ix = [], J = side ? ns : ns * 2, ua = K.u(za), ub = K.u(zb);
    for (let i = 0; i <= nz; i++) { const u = lerp(ua, ub, i / nz), z = K.zOf(u); for (let j = 0; j <= J; j++) { const f = j / ns, sd = side || (f <= 1 ? 1 : -1), s = side ? lerp(R.s0, R.s1, f) : f <= 1 ? f : 2 - f, p = K.at(z, s, sd, off); ps.push(p.x, p.y, p.z); us.push((u - R.u0) / (R.u1 - R.u0), (s - R.s0) / (R.s1 - R.s0)); } }
    for (let i = 0; i < nz; i++) for (let j = 0; j < J; j++) { const a = i * (J + 1) + j, b = a + 1, d = a + J + 1, e = d + 1; side === -1 ? ix.push(a, d, b, d, e, b) : ix.push(a, b, d, d, b, e); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(ps, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(us, 2)); geo.setIndex(ix);
    const nr = new Float32Array(ps.length); let k = 0;         // (normals from the surface itself: no seams anywhere)
    for (let i = 0; i <= nz; i++) { const z = K.zOf(lerp(ua, ub, i / nz)); for (let j = 0; j <= J; j++) { const f = j / ns, sd = side || (f <= 1 ? 1 : -1), s = side ? lerp(R.s0, R.s1, f) : f <= 1 ? f : 2 - f, q = K.nrm(z, s, sd); if (s <= 0 || s >= 1) { q.x = 0; q.normalize(); } nr[k++] = q.x; nr[k++] = q.y; nr[k++] = q.z; } }
    geo.setAttribute("normal", new THREE.BufferAttribute(nr, 3));
    return addMesh(parent, geo, m, 0, 0, 0);
  }
  const RB = view(ZT, K.z1, 0, 1, 2048, 1024), RT = view(K.z0, ZT, 0, 1, 1024, 512), RG = view(-1.95, K.z1, 0, 1, 2048, 1024), RD = view(0.36, 2.14, 0.12, 0.94, 1024, 1024), RD2 = RD;
  const cut = { alphaTest: 0.5, alphaToCoverage: true, color: 0xffffff }, inner = m => { m.alphaTest = 0.5; m.alphaToCoverage = true; m.emissive.setHex(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 0.07; return m; };
  const bodyM = gloss({ ...cut, map: dress(RB, "body") }), doorM = gloss({ ...cut, map: dress(RD, "door") }), tailM = gloss({ color: 0xffffff, map: dress(RT, "tail") });
  const lineM = inner(std(0xffffff, { map: dress(RG, "trim"), roughness: 0.85, side: THREE.BackSide })), doorLine = inner(std(0xffffff, { map: dress(RD2, "doorTrim"), roughness: 0.85, side: THREE.BackSide }));
  const paneM = glassM; paneM.map = dress(RG, "glass"); const doorPane = glassM.clone(); doorPane.map = dress(RD2, "doorGlass");
  panel(body, RB, ZT, K.z1, bodyM, 84, 36); panel(body, RT, K.z0, ZT, tailM, 26, 14);
  panel(body, RG, -1.95, 3.1, lineM, 60, 30, { off: -0.035 });
  panel(body, RG, -1.95, 3.14, paneM, 60, 30, { off: -0.012 }).castShadow = false;
  // the pilots' doors, hinged at the front (h.doors[0] is the pilot's, on the right)
  const doors = [-1, 1].map(side => {
    const hinge = K.pt(2.05, K.sAtY(2.05, 1.3), side), d = dynamic(sub(g, hinge.x, hinge.y, hinge.z)), q = sub(d, -hinge.x, -hinge.y, -hinge.z);
    panel(q, RD, 0.36, 2.14, doorM, 30, 26, { side }); panel(q, RD2, 0.36, 2.14, doorLine, 24, 20, { side, off: -0.035 });
    panel(q, RD2, 0.36, 2.14, doorPane, 24, 20, { side, off: -0.012 }).castShadow = false;
    const hp = K.at(0.62, K.sAtY(0.62, 1.2), side, 0.016); addMesh(q, new RoundedBoxGeometry(0.03, 0.035, 0.17, 3, 0.014), chrome, hp.x, hp.y, hp.z);
    addMesh(q, new RoundedBoxGeometry(0.05, 0.06, 0.42, 3, 0.02), dashM, side * 0.79, 1.24, 1.12);      // armrest
    addMesh(q, new RoundedBoxGeometry(0.03, 0.03, 0.12, 2, 0.012), red, side * 0.785, 1.3, 0.78);     // emergency release
    mergeStatic(d); d.userData.side = side; return d;
  });
  // ---- engine cowling, intake, louvres, exhausts ----
  const ring = (secs, m, seg = 40, k = 5) => {                 // a separate smooth hump, drawn with its own skin
    const Q = heliSkin(secs), nz = (secs.length - 1) * k, ps = [], nr = [], ix = [], J = seg;
    for (let i = 0; i <= nz; i++) { const z = Q.zOf(lerp(0, Q.u(Q.z1), i / nz)); for (let j = 0; j <= J; j++) { const f = j / J * 2, sd = f <= 1 ? 1 : -1, s = f <= 1 ? f : 2 - f, p = Q.pt(z, s, sd), n = Q.nrm(z, s, sd); if (s <= 0 || s >= 1) { n.x = 0; n.normalize(); } ps.push(p.x, p.y, p.z); nr.push(n.x, n.y, n.z); } }
    for (let i = 0; i < nz; i++) for (let j = 0; j < J; j++) { const a = i * (J + 1) + j, b = a + 1, d = a + J + 1, e = d + 1; ix.push(a, b, d, d, b, e); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(ps, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(nr, 3)); geo.setIndex(ix); addMesh(body, geo, m, 0, 0, 0); return Q;
  };
  const COWL = ring([[1.12, 0.12, 2.36, 2.42, 2, 2, 2.38], [0.95, 0.33, 2.3, 2.56, 2.3, 2, 2.38], [0.6, 0.45, 2.28, 2.72, 2.5, 2, 2.42], [0.1, 0.52, 2.26, 2.85, 2.6, 2, 2.45], [-0.6, 0.55, 2.26, 2.93, 2.6, 2, 2.48], [-1.3, 0.52, 2.24, 2.9, 2.5, 2, 2.48], [-2.0, 0.42, 2.2, 2.76, 2.3, 2, 2.42], [-2.6, 0.27, 2.16, 2.56, 2.1, 2, 2.34], [-3.2, 0.12, 2.14, 2.36, 2, 2, 2.26]], paint, 48, 6);
  ring([[0.15, 0.1, 2.8, 2.87, 2, 2, 2.82], [-0.05, 0.24, 2.76, 3.0, 2.2, 2, 2.84], [-0.5, 0.3, 2.74, 3.1, 2.3, 2, 2.86], [-1.0, 0.24, 2.76, 3.03, 2.2, 2, 2.86], [-1.7, 0.08, 2.78, 2.84, 2, 2, 2.8]], paint, 32, 6);
  const louvre = tex((() => { const [cv, c] = canvas(256, 128); c.fillStyle = "#23272d"; c.fillRect(0, 0, 256, 128); for (let y = 10; y < 118; y += 18) { c.fillStyle = "#040506"; c.fillRect(16, y, 224, 11); c.fillStyle = "#5d656e"; c.fillRect(16, y + 11, 224, 3); } return cv; })()), louvreM = std(0xffffff, { map: louvre, roughness: 0.55, metalness: 0.4 });
  const onCowl = (z0, z1, s0, s1, side, m) => {                // a patch lying on the cowling
    const ps = [], us = [], ix = [], a = 8; for (let i = 0; i <= a; i++) for (let j = 0; j <= a; j++) { const p = COWL.at(lerp(z0, z1, i / a), lerp(s0, s1, j / a), side, 0.006); ps.push(p.x, p.y, p.z); us.push(i / a, j / a); }
    for (let i = 0; i < a; i++) for (let j = 0; j < a; j++) { const q = i * (a + 1) + j; side === -1 ? ix.push(q, q + a + 1, q + 1, q + a + 1, q + a + 2, q + 1) : ix.push(q, q + 1, q + a + 1, q + a + 1, q + 1, q + a + 2); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(ps, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(us, 2)); geo.setIndex(ix); geo.computeVertexNormals(); return addMesh(body, geo, m, 0, 0, 0);
  };
  const torusRing = (r, t, m, x, y, z, sx = 1, sy = 1, rx = 0) => { const q = addMesh(body, new THREE.TorusGeometry(r, t, 12, 40), m, x, y, z); q.scale.set(sx, sy, 1); q.rotation.x = rx; return q; };
  for (const s of [-1, 1]) {
    onCowl(-0.95, -0.5, 0.52, 0.65, s, louvreM); onCowl(-1.72, -1.4, 0.54, 0.65, s, louvreM);
    // the air intake: a lipped oval mouth on each shoulder
    const lip = torusRing(0.13, 0.03, satin, s * 0.185, 2.585, 0.87, 1.12, 0.56, -0.62); lip.rotation.y = s * 0.2;
    const mouth = addMesh(body, new THREE.CircleGeometry(0.13, 32), hole, s * 0.185, 2.585, 0.868); mouth.scale.set(1.12, 0.56, 1); mouth.rotation.set(-0.62, s * 0.2, 0);
    // twin exhausts
    const ex = sub(body, s * 0.25, 2.62, -2.2); ex.rotation.set(-1.32, -s * -0.3, 0, "YXZ"); ex.scale.set(0.95, 0.85, 0.95);
    addMesh(ex, new THREE.LatheGeometry([[0.1, -0.3], [0.125, -0.05], [0.13, 0.14], [0.142, 0.22], [0.15, 0.235], [0.142, 0.24], [0.128, 0.2], [0.115, 0.0]].map(p => new THREE.Vector2(...p)), 28), burnt, 0, 0, 0);
    addMesh(ex, new THREE.CircleGeometry(0.118, 24).rotateX(-PI / 2), hole, 0, 0.03, 0);
  }
  // ---- the tail: horizontal stabiliser with end plates, the ducted fan, fins ----
  // a flat, aerofoil-edged surface through [centre, chord, half thickness] stations, chord along z
  const wing = (st, m = paint) => {
    const F = [[0.5, 0], [0.44, 0.55], [0.3, 0.95], [0.1, 1], [-0.2, 0.72], [-0.5, 0.06], [-0.5, -0.06], [-0.2, -0.72], [0.1, -1], [0.3, -0.95], [0.44, -0.55], [0.5, 0]], ps = [], ix = [], n = F.length;
    const cr = new THREE.CatmullRomCurve3(F.map(p => V(p[0], p[1], 0)), false).getPoints(28), J = cr.length;
    const T = V(0, 0, 0).subVectors(st[st.length - 1][0], st[0][0]).normalize(), up = V(0, 0, 1).cross(T).normalize();
    for (const [c, ch, th] of st) for (const p of cr) { const q = c.clone().addScaledVector(up, p.y * th); q.z += p.x * ch; ps.push(q.x, q.y, q.z); }
    for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < J - 1; j++) { const a = i * J + j; ix.push(a, a + J, a + 1, a + J, a + J + 1, a + 1); }
    for (const e of [0, st.length - 1]) { const o = ps.length / 3, c = st[e][0]; ps.push(c.x, c.y, c.z); for (let j = 0; j < J - 1; j++) e ? ix.push(o, e * J + j + 1, e * J + j) : ix.push(o, j, j + 1); }
    void n; const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(ps, 3)); geo.setIndex(ix); geo.computeVertexNormals();
    // make sure it faces outward
    const N = geo.attributes.normal, k = 7, out = V(N.getX(k), N.getY(k), N.getZ(k)).dot(up) * Math.sign(cr[k].y || 1); if (out < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; geo.setIndex(ix); geo.computeVertexNormals(); }
    return addMesh(body, geo, m, 0, 0, 0);
  };
  const FAN = V(0, 2.34, -7.62), RO = 0.8, RI = 0.55;
  wing([[V(-1.16, 2.16, -5.98), 0.4, 0.026], [V(0, 2.16, -5.98), 0.46, 0.034], [V(1.16, 2.16, -5.98), 0.4, 0.026]]);
  for (const s of [-1, 1]) wing([[V(s * 1.17, 1.78, -6.22), 0.3, 0.012], [V(s * 1.17, 1.98, -6.08), 0.46, 0.022], [V(s * 1.17, 2.2, -6.02), 0.52, 0.024], [V(s * 1.17, 2.5, -6.2), 0.36, 0.018], [V(s * 1.17, 2.66, -6.34), 0.2, 0.008]]);
  { // the shroud: a fat rounded ring; the fin above, the small one (and its bumper) below
    const pr = [], w = 0.19; for (let i = 0; i <= 40; i++) { const a = i / 40 * PI * 2, c = Math.cos(a), s = Math.sin(a), e = 0.72; pr.push(new THREE.Vector2((RO + RI) / 2 + (RO - RI) / 2 * Math.sign(c) * Math.abs(c) ** e, w * Math.sign(s) * Math.abs(s) ** e)); }
    addMesh(body, new THREE.LatheGeometry(pr, 64).rotateZ(PI / 2), paint, FAN.x, FAN.y, FAN.z);
    for (const s of [-1, 1]) { const r = addMesh(body, new THREE.TorusGeometry(RI + 0.012, 0.012, 8, 56).rotateY(PI / 2), steel, s * 0.12, FAN.y, FAN.z); void r; }
    wing([[V(0, FAN.y + 0.55, -7.56), 0.95, 0.12], [V(0, FAN.y + 0.85, -7.78), 0.74, 0.085], [V(0, FAN.y + 1.2, -8.0), 0.6, 0.06], [V(0, FAN.y + 1.55, -8.2), 0.5, 0.045], [V(0, FAN.y + 1.66, -8.28), 0.38, 0.02]]);
    wing([[V(0, FAN.y - 1.12, -7.98), 0.26, 0.02], [V(0, FAN.y - 1.0, -7.92), 0.36, 0.035], [V(0, FAN.y - 0.6, -7.66), 0.72, 0.09]]);
    // stator vanes and the gearbox pod they carry
    addMesh(body, new THREE.CylinderGeometry(0.11, 0.11, 0.16, 24).rotateZ(PI / 2), satin, -0.07, FAN.y, FAN.z); addMesh(body, new THREE.SphereGeometry(0.11, 20, 12, 0, PI * 2, 0, PI / 2).rotateZ(PI / 2), satin, -0.15, FAN.y, FAN.z);
    for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2 + 0.2, v = addMesh(body, new THREE.BoxGeometry(0.1, RI - 0.09, 0.016), satin, -0.09, FAN.y + Math.cos(a) * (RI + 0.1) / 2, FAN.z + Math.sin(a) * (RI + 0.1) / 2); v.rotation.x = a; }
  }
  // ---- the skids: bent tubes, faired cross-tubes, steps ----
  const tube = (parent, pts, r, m, n = 40, seg = 12) => addMesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), n, r, seg, false), m, 0, 0, 0);
  for (const s of [-1, 1]) {
    tube(body, [V(s * 1.12, 0.36, 2.02), V(s * 1.12, 0.2, 1.86), V(s * 1.12, 0.085, 1.62), V(s * 1.12, 0.062, 1.3), V(s * 1.12, 0.062, 0), V(s * 1.12, 0.062, -1.5), V(s * 1.12, 0.075, -1.62)], 0.052, satin, 60, 16);
    for (const [z, r] of [[2.03, 0.052], [-1.62, 0.052]]) addMesh(body, new THREE.SphereGeometry(r, 16, 10), satin, s * 1.12, z > 0 ? 0.365 : 0.075, z);
    for (const z of [1.15, -1.0]) { box(body, 0.13, 0.05, 0.2, satin, s * 1.12, 0.1, z); addMesh(body, new THREE.CylinderGeometry(0.06, 0.06, 0.03, 16).rotateX(PI / 2), steel, s * 1.12, 0.062, z + 0.12); addMesh(body, new THREE.CylinderGeometry(0.06, 0.06, 0.03, 16).rotateX(PI / 2), steel, s * 1.12, 0.062, z - 0.12); }
    box(body, 0.075, 0.018, 2.0, rubber, s * 1.12, 0, 0.1);                                                  // wear strips
    addMesh(body, new RoundedBoxGeometry(0.17, 0.028, 0.56, 3, 0.012), satin, s * 1.0, 0.44, 0.78);              // the step to the pilots' door
    for (const z of [0.6, 0.96]) tube(body, [V(s * 1.0, 0.44, z), V(s * 0.9, 0.5, z), V(s * 0.7, 0.66, z)], 0.014, satin, 10, 8);
    addMesh(body, new RoundedBoxGeometry(0.17, 0.028, 0.7, 3, 0.012), satin, s * 1.0, 0.44, -0.4);
    for (const z of [-0.65, -0.15]) tube(body, [V(s * 1.0, 0.44, z), V(s * 0.9, 0.5, z), V(s * 0.7, 0.68, z)], 0.014, satin, 10, 8);
  }
  for (const z of [1.15, -1.0]) { const T = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-1.12, 0.1, 0), V(-1.03, 0.36, 0), V(-0.78, 0.55, 0), V(-0.4, 0.6, 0), V(0.4, 0.6, 0), V(0.78, 0.55, 0), V(1.03, 0.36, 0), V(1.12, 0.1, 0)], false, "centripetal"), 60, 0.045, 14, false); T.scale(1, 1, 1.55); addMesh(body, T, satin, 0, 0, z); }
  // ---- fittings: lamps, wipers, pitot tubes, wire cutters, aerials, handles ----
  const fine = new THREE.Group(); body.add(fine); dynamic(fine);
  const lamp = (x, y, z, r) => { const l = sub(body, x, y, z); addMesh(l, new THREE.SphereGeometry(r, 24, 14, 0, PI * 2, 0, PI / 2).rotateX(-PI / 2), satin, 0, 0, 0); addMesh(l, new THREE.TorusGeometry(r, r * 0.12, 10, 30), chrome, 0, 0, 0.004); addMesh(l, new THREE.SphereGeometry(r * 0.93, 24, 10, 0, PI * 2, 0, 0.6).rotateX(PI / 2), chrome, 0, 0, -r * 0.78 + 0.002); cyl(l, 0.018, 0.12, satin, 0, r * 0.7, -r * 0.4, 10); return l; };
  lamp(-0.26, 0.6, 2.12, 0.085);
  for (const s of [-1, 1]) {
    // wiper: arm and blade lying on the glass
    const w0 = K.at(2.55, K.sAtX(2.55, 0.3), s, 0.03), w1 = K.at(2.12, K.sAtX(2.12, 0.2), s, 0.028), w2 = K.at(1.86, K.sAtX(1.86, 0.17), s, 0.02), w3 = K.at(2.36, K.sAtX(2.36, 0.23), s, 0.02);
    addMesh(fine, new THREE.SphereGeometry(0.026, 14, 10), satin, w0.x, w0.y, w0.z); strut(fine, w0, w1, 0.007, satin); strut(fine, w2, w3, 0.008, rubber);
    // pitot tube
    const pb = K.at(2.72, 0.42, s); tube(fine, [pb, pb.clone().add(V(s * 0.09, -0.03, 0.03)), pb.clone().add(V(s * 0.11, -0.03, 0.12)), pb.clone().add(V(s * 0.11, -0.03, 0.3))], 0.009, steel, 16, 8);
    // hinges, the cabin door's handle, a static port, a grab rail
    for (const y of [1.1, 1.42]) { const p = K.at(2.09, K.sAtY(2.09, y), s, 0.006); addMesh(fine, new RoundedBoxGeometry(0.02, 0.07, 0.05, 2, 0.008), satin, p.x, p.y, p.z); }
    const ch = K.at(0.2, K.sAtY(0.2, 1.2), s, 0.018); addMesh(fine, new RoundedBoxGeometry(0.03, 0.17, 0.04, 3, 0.014), chrome, ch.x, ch.y, ch.z);
    const sp = K.at(-1.62, K.sAtY(-1.62, 1.68), s, 0.002); addMesh(fine, new THREE.CylinderGeometry(0.03, 0.03, 0.006, 18).rotateZ(PI / 2), steel, sp.x, sp.y, sp.z);
    // a mirror to see the skids by, on a stalk from the nose
    const mp = K.at(2.55, K.sAtY(2.55, 1.3), s), mq = mp.clone().add(V(s * 0.24, 0.02, 0.2)); tube(fine, [mp, mp.clone().add(V(s * 0.12, 0.04, 0.08)), mq], 0.009, satin, 12, 8); const mi = addMesh(fine, new THREE.SphereGeometry(0.075, 18, 12), satin, mq.x, mq.y, mq.z); mi.scale.set(1, 0.72, 0.4); const mg = addMesh(fine, new THREE.CircleGeometry(0.062, 20).rotateY(PI), chrome, mq.x, mq.y, mq.z - 0.031); mg.scale.y = 0.72;
  }
  { // wire cutters over and under the nose, belly and roof aerials, a radome
    const t = K.pt(1.3, 1), b = K.pt(1.75, 0); for (const [p, d] of [[t, 1], [b, -1]]) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.17, d * 0.2); sh.lineTo(0.15, d * 0.215); sh.lineTo(-0.12, 0); sh.closePath(); addMesh(fine, new THREE.ExtrudeGeometry(sh, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }).rotateY(-PI / 2).translate(0.007, 0, 0), satin, p.x, p.y - d * 0.02, p.z); }
    const fA = (x, y, z, h, d = 1) => { const sh = new THREE.Shape(); sh.moveTo(0.07, 0); sh.quadraticCurveTo(0.0, d * h * 0.6, -0.06, d * h); sh.lineTo(-0.11, d * h); sh.lineTo(-0.09, 0); sh.closePath(); addMesh(fine, new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.004, bevelSegments: 2 }).rotateY(-PI / 2).translate(0.006, 0, 0), satin, x, y, z); };
    fA(0, 0.6, 0.2, 0.16, -1); fA(0, K.pt(-4.1, 1).y - 0.01, -4.1, 0.24); fA(0, K.pt(-5.2, 0).y + 0.01, -5.2, 0.16, -1);
    const dm = addMesh(fine, new THREE.SphereGeometry(0.1, 20, 10, 0, PI * 2, 0, PI / 2), shellM, 0, K.pt(-3.5, 1).y - 0.01, -3.5); dm.scale.y = 0.55;
  }
  for (const s of [-1, 1]) {                                   // the name and registration
    const reg = decal("SK-01V", 1.05, 0.2, "#c9ced4"); reg.position.copy(K.at(-4.6, K.sAtY(-4.6, 2.12), s, 0.012)); reg.rotation.y = s * PI / 2; fine.add(reg);
    const nm = decal("SKYWAY", 0.62, 0.13, "#c9ced4", "italic 700"); const p = COWL.at(-0.1, 0.62, s, 0.012), n = COWL.nrm(-0.1, 0.62, s); nm.position.copy(p); nm.lookAt(p.clone().add(n)); fine.add(nm);
  }
  // ---- the rotor head: mast, swashplate, pitch links; then the four blades with their yellow cuffs ----
  const RH = V(0, 3.5, -0.5);
  addMesh(body, new THREE.LatheGeometry([[0.2, 3.02], [0.17, 3.08], [0.13, 3.12], [0.1, 3.16], [0.06, 3.18]].map(p => new THREE.Vector2(...p)), 32), satin, 0, 0, RH.z);
  cyl(body, 0.055, 0.42, steel, 0, 3.08, RH.z, 24);
  for (let k = 0; k < 3; k++) { const a = k / 3 * PI * 2 + 0.5; strut(body, V(Math.cos(a) * 0.22, 2.98, RH.z + Math.sin(a) * 0.22), V(Math.cos(a) * 0.14, 3.22, RH.z + Math.sin(a) * 0.14), 0.014, steel); }
  addMesh(body, new THREE.CylinderGeometry(0.16, 0.16, 0.035, 36), alloy, 0, 3.23, RH.z);
  const rotor = dynamic(new THREE.Group()); rotor.position.copy(RH); rotor.rotation.order = "ZXY"; g.add(rotor);
  const hub = sub(rotor);
  addMesh(hub, new THREE.CylinderGeometry(0.17, 0.17, 0.03, 36), steel, 0, -0.225, 0); addMesh(hub, new THREE.CylinderGeometry(0.075, 0.09, 0.3, 24), steel, 0, -0.1, 0);
  addMesh(hub, new THREE.LatheGeometry([[0, 0.105], [0.1, 0.095], [0.18, 0.06], [0.21, 0.02], [0.2, -0.01], [0.12, -0.02]].map(p => new THREE.Vector2(...p)), 36), satin, 0, 0, 0);
  for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; addMesh(hub, new THREE.CylinderGeometry(0.014, 0.014, 0.03, 8), steel, Math.cos(a) * 0.13, 0.09, Math.sin(a) * 0.13); }
  const R1 = 5.35, bladeGeo = (() => {                         // one blade along +x: twisted, tapering to a swept tip, sagging under its own weight
    const F = [[0.5, 0], [0.47, 0.35], [0.36, 0.75], [0.18, 0.95], [-0.05, 0.8], [-0.3, 0.4], [-0.5, 0.04], [-0.5, -0.04], [-0.3, -0.24], [-0.05, -0.42], [0.18, -0.5], [0.36, -0.42], [0.47, -0.2], [0.5, 0]], ps = [], us = [], ix = [], n = F.length;
    const X = [0.62, 0.75, 0.95, 1.2, 1.8, 2.5, 3.2, 3.9, 4.5, 4.85, 5.05, 5.2, 5.29, R1];
    X.forEach((x, i) => { const ch = x < 1.2 ? lerp(0.12, 0.31, smooth(0.62, 1.2, x)) : x > 4.85 ? lerp(0.31, 0.12, ((x - 4.85) / (R1 - 4.85)) ** 1.8) : 0.31, th = x < 0.95 ? 0.03 : 0.021, tw = lerp(0.16, 0.02, (x - 0.62) / (R1 - 0.62)), sw = x > 4.85 ? -0.42 * ((x - 4.85)) ** 1.7 : 0, y = -0.0088 * Math.max(0, x - 0.8) ** 2;
      for (const [c, t] of F) { const z = c * ch + sw, yy = t * th; ps.push(x, y + yy * Math.cos(tw) + z * Math.sin(tw), z * Math.cos(tw) - yy * Math.sin(tw)); us.push(i / 13, c + 0.5); } });
    for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; ix.push(a, a + 1, a + n, a + n, a + 1, a + n + 1); }
    const o = ps.length / 3, L = (X.length - 1) * n; for (let j = 1; j < n - 2; j++) ix.push(L, L + j, L + j + 1); void o;
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(ps, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(us, 2)); geo.setIndex(ix); geo.computeVertexNormals(); return geo;
  })();
  const bladeM = std(0xffffff, { metalness: 0.3, roughness: 0.42, envMap: ENV, envMapIntensity: 0.6, side: THREE.DoubleSide, map: tex((() => { const [cv, c] = canvas(512, 32); c.fillStyle = "#1d2024"; c.fillRect(0, 0, 512, 32); c.fillStyle = "#e9ae0c"; c.fillRect(438, 0, 40, 32); c.fillStyle = "#7c838b"; c.fillRect(0, 0, 512, 4); return cv; })()) });
  const arms = []; void blade;
  for (let k = 0; k < 4; k++) {
    const arm = new THREE.Group(); arm.rotation.order = "YZX"; arm.rotation.y = k * PI / 2; rotor.add(arm); arms.push(arm);
    const b = addMesh(arm, bladeGeo, bladeM, 0, 0, 0); b.castShadow = true;
    const cuff = addMesh(arm, new THREE.LatheGeometry([[0.045, 0.14], [0.06, 0.16], [0.075, 0.24], [0.078, 0.44], [0.06, 0.58], [0.045, 0.64]].map(p => new THREE.Vector2(...p)), 24).rotateZ(-PI / 2), yellow, 0, 0, 0); cuff.scale.set(1, 0.62, 1.12);
    addMesh(arm, new THREE.CylinderGeometry(0.035, 0.035, 0.2, 16).rotateZ(-PI / 2), steel, 0.12, 0, 0); addMesh(arm, new RoundedBoxGeometry(0.16, 0.05, 0.13, 2, 0.015), satin, 0.68, 0, 0);
    for (const z of [-0.035, 0.035]) addMesh(arm, new THREE.CylinderGeometry(0.014, 0.014, 0.075, 10), steel, 0.7, 0, z);
    strut(arm, V(0.16, -0.21, 0.02), V(0.3, -0.02, 0.1), 0.011, steel); addMesh(arm, new THREE.SphereGeometry(0.02, 10, 8), steel, 0.3, -0.02, 0.1);
    mergeStatic(arm);
  }
  mergeStatic(hub);
  // the spinning discs: smears of the blades (the main one turns slowly, as you'd see it)
  const smear = (n, arc, tip) => tex((() => { const [cv, c] = canvas(512, 512), W = 240; for (let i = 0; i < W; i++) { const f = i / W * n % 1, a = f < arc ? (1 - f / arc) ** 1.6 : 0, q = i / W * PI * 2; const gr = c.createRadialGradient(256, 256, 24, 256, 256, 255); gr.addColorStop(0, `rgba(20,22,26,${0.2 + a * 0.3})`); gr.addColorStop(0.3, `rgba(20,22,26,${0.17 + a * 0.62})`); gr.addColorStop(0.88, `rgba(20,22,26,${0.12 + a * 0.5})`); if (tip) { gr.addColorStop(0.895, `rgba(150,116,30,${0.07 + a * 0.16})`); gr.addColorStop(0.95, `rgba(150,116,30,${0.07 + a * 0.16})`); gr.addColorStop(0.96, `rgba(20,22,26,${0.1 + a * 0.4})`); } gr.addColorStop(1, "rgba(20,22,26,0.02)"); c.fillStyle = gr; c.beginPath(); c.moveTo(256, 256); c.arc(256, 256, 255, q, q + PI * 2 / W + 0.012); c.fill(); } return cv; })());
  const disc = (t, r) => new THREE.Mesh(new THREE.CircleGeometry(r, 64).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  const mastG = dynamic(new THREE.Group()); mastG.position.copy(RH); g.add(mastG); const blur = disc(smear(4, 0.55, true), R1 + 0.02); blur.position.y = 0.02; mastG.add(blur);
  // the tail fan: ten blades in the duct
  const tail = dynamic(new THREE.Group()); tail.position.set(0.06, FAN.y, FAN.z); g.add(tail);
  addMesh(tail, new THREE.CylinderGeometry(0.1, 0.12, 0.09, 24).rotateZ(PI / 2), alloy, 0, 0, 0); addMesh(tail, new THREE.SphereGeometry(0.1, 20, 10, 0, PI * 2, 0, PI / 2).rotateZ(-PI / 2), steel, 0.045, 0, 0).scale.x = 0.6;
  for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2, q = sub(tail); q.rotation.x = a; const bl = addMesh(q, new RoundedBoxGeometry(0.018, RI - 0.13, 0.085, 2, 0.008), alloy, 0, (RI + 0.1) / 2, 0); bl.rotation.y = 0.6; }
  mergeStatic(tail);
  const tailBlur = disc(smear(10, 0.8, false), RI - 0.01); tailBlur.rotation.z = -PI / 2; const tb = dynamic(new THREE.Group()); tb.position.copy(tail.position); tb.add(tailBlur); g.add(tb);
  // ---- lights ----
  const lit = (col, em, i = 1.5) => new THREE.MeshStandardMaterial({ color: col, emissive: em, emissiveIntensity: i, roughness: 0.15 });
  const strobe = lit(0x606468, 0xffffff, 0), beacon = lit(0x500808, 0xff2010, 0), navR = lit(0x400000, 0xff2020), navG = lit(0x004000, 0x20ff40), navW = lit(0x606468, 0xffffff, 0.9);
  for (const [s, m] of [[1, navR], [-1, navG]]) { const q = addMesh(body, new THREE.SphereGeometry(0.04, 14, 10), m, s * 1.2, 2.2, -5.82); q.scale.z = 1.9; }
  addMesh(body, new THREE.SphereGeometry(0.05, 14, 10), strobe, 0, FAN.y + 1.69, -8.22); addMesh(body, new THREE.SphereGeometry(0.035, 12, 8), navW, 0, FAN.y + 1.2, -8.31);
  addMesh(body, new THREE.CylinderGeometry(0.06, 0.07, 0.03, 20), satin, 0, COWL.pt(-1.75, 1).y, -1.75); addMesh(body, new THREE.SphereGeometry(0.055, 18, 10, 0, PI * 2, 0, PI / 2), beacon, 0, COWL.pt(-1.75, 1).y + 0.03, -1.75).scale.y = 1.3;
  // the searchlight under the nose (L)
  const sl = dynamic(new THREE.Group()); sl.position.set(0.24, 0.56, 2.02); body.add(sl);
  addMesh(sl, new THREE.SphereGeometry(0.125, 26, 16, 0, PI * 2, 0, PI / 2).rotateX(-PI / 2), satin, 0, 0, 0); addMesh(sl, new THREE.TorusGeometry(0.125, 0.015, 10, 32), chrome, 0, 0, 0.004); addMesh(sl, new THREE.CircleGeometry(0.118, 26), JM.lens, 0, 0, 0); addMesh(sl, new THREE.SphereGeometry(0.2, 22, 8, 0, PI * 2, 0, 0.63).rotateX(PI / 2), lampGlass, 0, 0, -0.155).castShadow = false; cyl(sl, 0.022, 0.14, satin, 0, 0.09, -0.05, 12);
  sl.rotation.x = 0.3;
  // ---- inside: the flight deck and the cabin ----
  const cabin = dynamic(new THREE.Group()); body.add(cabin);
  const rb = (p, w, h, d, m, x, y, z, r = 0.02, seg = 3) => addMesh(p, new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, x, y, z);
  { // floor (cut to the skin), rear bulkhead, sills
    const sh = new THREE.Shape(), zs = Array.from({ length: 30 }, (_, i) => lerp(-1.62, 2.72, i / 29)), wd = z => K.pt(z, K.sAtY(z, 0.86)).x - 0.03; zs.forEach((z, i) => i ? sh.lineTo(wd(z), -z) : sh.moveTo(wd(z), -z)); [...zs].reverse().forEach(z => sh.lineTo(-wd(z), -z));
    addMesh(cabin, new THREE.ShapeGeometry(sh).rotateX(-PI / 2), std(0x23262b, { roughness: 1, side: THREE.DoubleSide }), 0, 0.84, 0);
    const bk = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const f = i / 20, p = K.at(-1.6, f <= 1 ? f : 2 - f, f <= 1 ? 1 : -1, -0.034); i ? bk.lineTo(p.x, p.y) : bk.moveTo(p.x, p.y); } addMesh(cabin, new THREE.ShapeGeometry(bk), std(0x8f7d60, { roughness: 0.8, side: THREE.DoubleSide }), 0, 0, -1.6);
    rb(cabin, 1.3, 0.05, 0.03, walnut, 0, 1.78, -1.575, 0.012); rb(cabin, 0.9, 0.012, 0.012, strip, 0, 2.3, -1.56, 0.005); for (const s of [-1, 1]) rb(cabin, 0.012, 0.012, 1.4, strip, s * 0.5, 2.33, -0.6, 0.005);
  }
  // a seat: shell, bolstered cushions with piping, headrest, harness. o: { m, d (darker), f: 1 facing forward, -1 aft }
  const seat = (x, z, { m = olive, d = oliveD, f = 1, sh = shellM } = {}) => {
    const s = sub(cabin, x, 0.84, z, f > 0 ? 0 : PI), back = sub(s, 0, 0.27, -0.2); back.rotation.x = -0.14;
    rb(s, 0.4, 0.1, 0.42, dashM, 0, 0.06, 0.02, 0.03); rb(s, 0.5, 0.07, 0.5, sh, 0, 0.125, 0.02, 0.034, 4);
    rb(s, 0.34, 0.1, 0.48, m, 0, 0.19, 0.03, 0.045, 5); rb(s, 0.34, 0.09, 0.16, m, 0, 0.2, 0.22, 0.044, 5); for (const e of [-1, 1]) { rb(s, 0.105, 0.14, 0.5, d, e * 0.205, 0.195, 0.02, 0.05, 5); tube(s, [V(e * 0.166, 0.245, -0.2), V(e * 0.166, 0.255, 0.05), V(e * 0.16, 0.245, 0.26)], 0.0045, piping, 16, 6); }
    rb(back, 0.53, 0.74, 0.07, sh, 0, 0.36, -0.075, 0.034, 5); rb(back, 0.32, 0.36, 0.1, m, 0, 0.2, 0, 0.045, 5); rb(back, 0.32, 0.3, 0.095, m, 0, 0.54, -0.005, 0.045, 5); for (const e of [-1, 1]) { rb(back, 0.11, 0.62, 0.13, d, e * 0.21, 0.35, 0.012, 0.05, 5); tube(back, [V(e * 0.158, 0.04, 0.045), V(e * 0.162, 0.35, 0.052), V(e * 0.156, 0.66, 0.04)], 0.0045, piping, 16, 6); }
    rb(back, 0.29, 0.19, 0.1, m, 0, 0.83, -0.02, 0.045, 5); for (const e of [-1, 1]) cyl(back, 0.009, 0.1, steel, e * 0.07, 0.68, -0.03, 8);
    return s;
  };
  seat(-0.45, 0.76); seat(0.45, 0.76);
  for (const x of [-0.45, 0.45]) { seat(x, -1.2, { m: cream, d: creamD, sh: walnut }); seat(x, 0.13, { m: cream, d: creamD, sh: walnut, f: -1 }); }
  rb(cabin, 0.3, 0.42, 0.42, walnut, 0, 1.06, -1.26, 0.03); rb(cabin, 0.32, 0.03, 0.44, creamD, 0, 1.285, -1.26, 0.014); for (const e of [-1, 1]) addMesh(cabin, new THREE.TorusGeometry(0.04, 0.007, 8, 24).rotateX(PI / 2), chrome, e * 0.07, 1.303, -1.2);
  // ---- the flight deck. face(): a plate turned to the pilots (+x to your right, +y up, +z towards you) ----
  const deck = sub(cabin), face = (p, x, y, z, tilt = 0, turn = 0) => { const q = sub(p, x, y, z); q.rotation.set(-tilt, PI + turn, 0, "YXZ"); return q; };
  const [scv, sx] = canvas(1024, 1024), stex = tex(scv); stex.generateMipmaps = false; stex.minFilter = THREE.LinearFilter;
  const scrM = new THREE.MeshBasicMaterial({ map: stex, toneMapped: false });
  const CELL = { pfd: [0, 0, 512, 512], eng: [512, 0, 512, 512], map: [0, 512, 512, 512], cdu: [512, 512, 256, 256], cdu2: [512, 768, 256, 256], stby: [768, 512, 256, 256], ann: [768, 768, 256, 128], clk: [768, 896, 256, 128] };
  const uvTo = (geo, [X, Y, W, H], S = 1024, T = 1024) => { const q = geo.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, (X + 1.5 + q.getX(i) * (W - 3)) / S, 1 - (Y + 1.5 + (1 - q.getY(i)) * (H - 3)) / T); return geo; };
  const scr = (p, c, w, h, x, y, z) => addMesh(p, uvTo(new THREE.PlaneGeometry(w, h), c), scrM, x, y, z);
  const zcyl = (p, r0, r1, h, m, x, y, z, seg = 16) => addMesh(p, new THREE.CylinderGeometry(r1, r0, h, seg).rotateX(PI / 2), m, x, y, z + h / 2);
  const screen = (p, c, w, h, x, y) => {                       // a display: bezel, glass, soft keys all round, two knobs
    rb(p, w + 0.052, h + 0.052, 0.024, knobM, x, y, 0, 0.01); scr(p, c, w, h, x, y, 0.0135);
    for (let i = 0; i < 6; i++) { const f = (i - 2.5) / 6; for (const e of [-1, 1]) { rb(p, w / 9, 0.0125, 0.008, greyP, x + f * w * 1.08, y + e * (h / 2 + 0.0135), 0.013, 0.003, 2); rb(p, 0.0125, h / 9, 0.008, greyP, x + e * (w / 2 + 0.0135), y + f * h * 1.08, 0.013, 0.003, 2); } }
  };
  // the instrument panel and its hood
  const hood = (() => { const ps = [], ix = [], A = 6, B = 28, P = (i, j) => { const x = (j / B * 2 - 1), f = i / A, z = lerp(1.8, 2.6, f), lim = K.pt(Math.min(z, 2.56), K.sAtY(Math.min(z, 2.56), 1.62)).x - 0.05, w = Math.min(lerp(0.76, 0.66, f), lim); return V(x * w, 1.735 - 0.05 * x ** 4 - 0.05 * f ** 1.5 - (i === 0 ? 0.03 : 0), z); }; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const p = P(i, j); ps.push(p.x, p.y, p.z); } for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j; ix.push(a, a + B + 1, a + 1, a + B + 1, a + B + 2, a + 1); } const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(ps, 3)); q.setIndex(ix); q.computeVertexNormals(); return q; })();
  addMesh(deck, hood, std(0x24272a, { roughness: 0.95, side: THREE.DoubleSide }), 0, 0, 0);
  const pn = face(deck, 0, 1.53, 1.93, 0.2); rb(pn, 1.46, 0.37, 0.05, dashM, 0, 0, -0.03, 0.03, 4);
  for (const e of [-1, 1]) rb(pn, 0.03, 0.36, 0.13, dashM, e * 0.73, 0.012, 0.03, 0.014, 3);
  screen(pn, CELL.pfd, 0.235, 0.235, 0.465, 0.02); screen(pn, CELL.map, 0.235, 0.235, 0.165, 0.02); screen(pn, CELL.eng, 0.235, 0.235, -0.135, 0.02); screen(pn, CELL.pfd, 0.235, 0.235, -0.435, 0.02);
  for (const x of [0.655, -0.625]) { for (let i = 0; i < 3; i++) { zcyl(pn, 0.017, 0.015, 0.022, knobM, x, 0.1 - i * 0.06, 0, 20); zcyl(pn, 0.009, 0.008, 0.012, greyP, x, 0.1 - i * 0.06, 0.022, 14); } }
  for (let i = 0; i < 12; i++) rb(pn, 0.03, 0.017, 0.012, i === 2 ? red : i === 9 ? yellow : greyP, -0.55 + i * 0.1, -0.153, 0, 0.004, 2);
  { // the standby horizon and the clock in a pod on the hood, with a row of push buttons
    const q = face(deck, 0, 1.79, 1.98, 0.1); rb(q, 0.44, 0.115, 0.08, dashM, 0, 0, -0.045, 0.03, 5);
    for (const [c, x, r] of [[CELL.stby, 0.09, 0.041], [CELL.clk, -0.02, 0.0]]) if (r) { addMesh(q, new THREE.TorusGeometry(r, 0.006, 10, 32), greyP, x, 0, 0.0); const m = addMesh(q, uvTo(new THREE.CircleGeometry(r, 32), c), scrM, x, 0, 0.002); void m; }
    scr(q, CELL.clk, 0.08, 0.04, -0.015, 0.02, -0.0035); scr(q, CELL.ann, 0.1, 0.05, -0.125, 0.012, -0.0035); for (let i = 0; i < 6; i++) zcyl(q, 0.0085, 0.008, 0.01, i % 2 ? greyP : knobM, -0.165 + i * 0.03, -0.033, -0.005, 14); zcyl(q, 0.013, 0.012, 0.018, knobM, 0.17, 0.0, -0.005, 18);
  }
  // the console between the pilots: two radio-navigation units, keypads, switch panels, breakers (labels on a canvas)
  const [ccv, cc] = canvas(512, 1024);
  { let sd = 5; const rr = () => (sd = sd * 16807 % 2147483647) / 2147483647, words = ["COM 1", "NAV 1", "XPDR", "ICS", "FUEL", "ENG 1", "ENG 2", "HYD", "AFCS", "TRIM", "PITOT", "LTS", "ADF", "DME", "TEST", "BATT", "GEN", "INV", "VENT", "HEAT"]; cc.fillStyle = "#1d2023"; cc.fillRect(0, 0, 512, 1024);
    const pl = (x, y, w, h, t) => { cc.fillStyle = "#2a2e32"; cc.fillRect(x, y, w, h); cc.strokeStyle = "#0b0c0d"; cc.lineWidth = 4; cc.strokeRect(x, y, w, h); cc.strokeStyle = "rgba(255,255,255,0.10)"; cc.lineWidth = 1.5; cc.strokeRect(x + 3, y + 3, w - 6, h - 6); for (const [a, b] of [[9, 9], [w - 9, 9], [9, h - 9], [w - 9, h - 9]]) { cc.fillStyle = "#7b8288"; cc.beginPath(); cc.arc(x + a, y + b, 3.6, 0, 7); cc.fill(); } cc.fillStyle = "#e8eaec"; cc.font = "bold 13px Arial"; cc.textAlign = "center"; cc.fillText(t, x + w / 2, y + 17); };
    for (const x of [14, 262]) { pl(x, 12, 236, 424, "FMS"); for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { const X = x + 18 + i * 34, Y = 236 + j * 27; cc.fillStyle = "#0d0f11"; cc.fillRect(X, Y, 28, 20); cc.fillStyle = "#50565c"; cc.fillRect(X, Y, 28, 2); cc.fillStyle = "#f1f3f4"; cc.font = "bold 14px Arial"; cc.fillText("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+-/.<>"[j * 6 + i], X + 14, Y + 15); } }
    let y = 448; for (const h of [92, 104, 92, 120, 130]) { let x = 14; while (x < 480) { const w = Math.min(498 - x, 110 + Math.floor(rr() * 3) * 40); if (498 - x - w < 70) { pl(x, y, 498 - x, h, words[Math.floor(rr() * words.length)]); x = 500; } else { pl(x, y, w, h, words[Math.floor(rr() * words.length)]); x += w + 6; } } for (let i = 0; i < 10; i++) { cc.fillStyle = "rgba(232,234,236,0.8)"; cc.font = "9px Arial"; cc.fillText(["ON", "OFF", "AUTO", "MAN", "LOW", "CONTROL"][Math.floor(rr() * 6)], 40 + i * 48, y + h - 10); } y += h + 6; }
  }
  const conM = std(0xffffff, { map: tex(ccv), roughness: 0.62, metalness: 0.1, emissive: 0xffffff, emissiveIntensity: 0.3 }); conM.emissiveMap = conM.map;
  const pd = face(deck, 0, 1.22, 1.5, 1.12); rb(pd, 0.47, 0.78, 0.05, dashM, 0, 0, -0.028, 0.02); addMesh(pd, new THREE.PlaneGeometry(0.44, 0.74), conM, 0, 0, -0.0015);
  rb(deck, 0.46, 0.2, 0.74, dashM, 0, 0.94, 1.53, 0.02); rb(deck, 0.46, 0.3, 0.3, dashM, 0, 0.98, 1.76, 0.02); rb(deck, 0.44, 0.16, 0.1, dashM, 0, 1.33, 1.9, 0.02);
  const cp = (X, Y) => [(X / 512 - 0.5) * 0.44, (0.5 - Y / 1024) * 0.74];
  for (const [c, X] of [[CELL.cdu, 132], [CELL.cdu2, 380]]) { const [x, y] = cp(X, 128); rb(pd, 0.176, 0.148, 0.012, knobM, x, y, 0.002, 0.006); scr(pd, c, 0.15, 0.124, x, y, 0.0088); }
  { let sd = 11; const rr = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (const Y of [496, 596, 700, 800, 924]) for (let i = 0; i < 9; i++) { const [x, y] = cp(46 + i * 52 + rr() * 6, Y), k = rr(); if (k < 0.45) { zcyl(pd, 0.012, 0.0105, 0.016, knobM, x, y, 0, 18); rb(pd, 0.0025, 0.0085, 0.002, shellM, x, y + 0.004, 0.0165, 0.001, 1); } else if (k < 0.85) { zcyl(pd, 0.0055, 0.0055, 0.004, steel, x, y, 0, 10); const t = zcyl(pd, 0.0026, 0.0038, 0.018, steel, x, y, 0.003, 8); t.rotation.x = rr() < 0.5 ? 0.4 : -0.4; } else rb(pd, 0.017, 0.013, 0.009, i % 2 ? yellow : red, x, y, 0.003, 0.003, 2); } }
  // the overhead panel, the centre post's compass on its arm
  const oh = sub(deck, 0, 2.31, 0.98); oh.rotation.x = -0.12; rb(oh, 0.52, 0.055, 0.62, dashM, 0, 0.012, 0, 0.025); { const q = addMesh(oh, uvTo(new THREE.PlaneGeometry(0.47, 0.56), [0, 440, 512, 560], 512, 1024).rotateX(PI / 2), conM, 0, -0.0168, 0); q.rotation.y = PI; for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) { const x = -0.2 + i * 0.05, z = -0.22 + j * 0.088; if ((i * 7 + j * 3) % 5 === 0) cyl(oh, 0.012, 0.016, knobM, x, -0.033, z, 16); else { cyl(oh, 0.0055, 0.004, steel, x, -0.021, z, 10); const t = cyl(oh, 0.003, 0.018, (i + j) % 11 === 0 ? red : steel, x, -0.037, z, 8); t.rotation.x = (i + j) % 2 ? 0.35 : -0.35; } } }
  { const a = V(0, 2.27, 1.44), b = V(-0.03, 2.05, 1.58); strut(deck, a, b, 0.014, dashM); const q = face(deck, b.x, b.y - 0.03, b.z, 0); rb(q, 0.075, 0.07, 0.06, dashM, 0, 0, 0, 0.022, 4); rb(q, 0.052, 0.03, 0.008, yellow, 0, 0.004, 0.03, 0.003, 2); }
  for (const s of [-1, 1]) { const q = rb(deck, 0.36, 0.13, 0.014, dashM, s * 0.42, 2.2, 1.32, 0.012); q.rotation.x = 0.95; }                    // sun visors, folded up
  // the controls: cyclic between the knees, collective by the left thigh, pedals (all move as you fly)
  const sticks = [-0.45, 0.45].map(x => {
    const s = dynamic(sub(cabin, x, 0.86, 1.2)); addMesh(s, new THREE.SphereGeometry(0.045, 18, 12, 0, PI * 2, 0, PI / 2), rubber, 0, 0, 0);
    tube(s, [V(0, 0, 0), V(0, 0.16, 0.03), V(0, 0.3, 0.01), V(0, 0.4, -0.06)], 0.013, satin, 24, 10); const gp = sub(s, 0, 0.42, -0.075); gp.rotation.x = -0.3; rb(gp, 0.04, 0.13, 0.05, knobM, 0, 0.045, 0, 0.018, 5); rb(gp, 0.05, 0.045, 0.058, knobM, 0, 0.115, -0.004, 0.018, 5); for (const [a, b, m] of [[-0.012, 0.128, red], [0.012, 0.128, greyP], [0, 0.105, greyP]]) zcyl(gp, 0.0065, 0.006, 0.008, m, a, b, -0.041, 12); mergeStatic(s); return s;
  });
  const levers = [-0.45, 0.45].map(x => { const s = dynamic(sub(cabin, x + 0.3, 0.98, 0.62)); cyl(s, 0.03, 0.05, rubber, 0, -0.02, 0, 14); strut(s, V(0, 0, 0), V(0, 0.1, 0.36), 0.013, satin); const h = sub(s, 0, 0.12, 0.42); h.rotation.x = -0.27; addMesh(h, new THREE.CylinderGeometry(0.02, 0.02, 0.15, 16).rotateX(PI / 2), knobM, 0, 0, -0.03); rb(h, 0.055, 0.05, 0.065, knobM, 0, 0.006, 0.07, 0.015, 4); for (const e of [-1, 1]) cyl(h, 0.006, 0.008, e > 0 ? red : greyP, e * 0.013, 0.03, 0.07, 10); mergeStatic(s); return s; });
  const pedals = []; for (const x of [-0.45, 0.45]) for (const e of [-1, 1]) { const s = dynamic(sub(cabin, x + e * 0.1, 0.9, 1.9)); strut(s, V(0, 0, 0.05), V(0, 0.1, 0), 0.01, steel); const q = rb(s, 0.09, 0.15, 0.018, satin, 0, 0.13, 0, 0.008); q.rotation.x = 0.35; mergeStatic(s); s.userData.e = e; pedals.push(s); }
  // the pilot (there while it's flown)
  const pilot = makePerson(body, { shirt: 0x2b3a55, hardHat: false });
  seatPerson(pilot); legsTo(pilot, 0.53); dynamic(pilot.g);
  pilot.g.position.set(-0.45, 0.31, 0.75); pilot.g.visible = false;
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), std(0xf2f2ee, { roughness: 0.35 })); helmet.position.y = 1.71; pilot.g.add(helmet);
  pilot.headParts = pilot.g.children.filter(m => m.geometry === pGeo.head || m.geometry === pGeo.hat || m === helmet);
  for (const sp of pilot.shoulders || []) sp.rotation.x = -1.0;
  pilot.g.traverse(o => { const r = o.position.x < 0; if (o.name === "seatShoulder") { o.rotation.set(r ? -0.7 : -0.2, 0, r ? 0.3 : 0.12); for (const e of o.children) if (e.name === "seatElbow") e.rotation.set(r ? -0.25 : -0.4, 0, 0); } });
  pilot.reach = true;                                          // (poseHuman: both hands follow the figure's, down to the cyclic and the collective)
  // its searchlight's beam
  const spot = new THREE.SpotLight(0xfff4dd, 0, 140, 0.32, 0.5, 1.2); spot.position.copy(sl.position); body.add(spot);
  spot.target.position.set(0.24, -18, 32); body.add(spot.target);
  const hBeam = new THREE.Mesh(BEAM_GEO, beamMat.clone()); hBeam.material.uniforms.op.value = 0; hBeam.frustumCulled = false; hBeam.renderOrder = 3; sl.add(hBeam); hBeam.scale.setScalar(55);
  mergeStatic(cabin); mergeStatic(fine); mergeStatic(body);
  for (const q of [cabin, fine]) q.traverse(o => { if (o.isMesh) o.castShadow = false; });
  body.traverse(o => { if (o.isMesh && (o.material === glassM || o.material === lineM)) o.castShadow = false; });
  // dust (or spray) kicked up by the downwash
  const dust = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0,
    map: radialTexture([[0, "rgba(255,255,255,0)"], [0.45, "rgba(255,255,255,0.55)"], [0.75, "rgba(255,255,255,0.25)"], [1, "rgba(255,255,255,0)"]]) }));
  dust.renderOrder = 2; scene.add(dust);
  // ---- the screens: redrawn while you look at them (heliScreens) ----
  const G = "#35ff7a", CY = "#4fd8ff", ln = (a, b, c, d) => { sx.beginPath(); sx.moveTo(a, b); sx.lineTo(c, d); sx.stroke(); }, tx = (s, x, y, p, c, al = "center") => { sx.fillStyle = c; sx.font = `bold ${p}px Consolas,monospace`; sx.textAlign = al; sx.fillText(s, x, y); };
  const cell = ([x, y, w, h], bg, f) => { sx.save(); sx.beginPath(); sx.rect(x, y, w, h); sx.clip(); sx.translate(x, y); sx.fillStyle = bg; sx.fillRect(0, 0, w, h); f(w, h); sx.restore(); };
  const sky = (h, w, H, k, r) => { sx.save(); sx.translate(w / 2, H / 2); sx.rotate(-h.roll); sx.translate(0, -h.pitch * 57.3 * k); const a = sx.createLinearGradient(0, -r, 0, 0); a.addColorStop(0, "#0f56a8"); a.addColorStop(1, "#5db2f0"); sx.fillStyle = a; sx.fillRect(-r * 2, -r * 3, r * 4, r * 3); const b = sx.createLinearGradient(0, 0, 0, r); b.addColorStop(0, "#a4692c"); b.addColorStop(1, "#5a3614"); sx.fillStyle = b; sx.fillRect(-r * 2, 0, r * 4, r * 3); sx.strokeStyle = "#fff"; sx.lineWidth = 2.5; ln(-r * 2, 0, r * 2, 0); };
  let tick = 0;
  function draw(h, d) {                                        // d: { kmh, alt, hdg, vs, tq, x, z, fuel, clock }, or null: switched off
    if (!d) { sx.fillStyle = "#030405"; sx.fillRect(0, 0, 1024, 1024); stex.needsUpdate = true; tick = 0; return; }
    const every = tick++ % 4;
    cell(CELL.pfd, "#000", w => {
      sx.save(); sx.beginPath(); sx.rect(70, 8, 372, 300); sx.clip(); sky(h, w, 316, 6.4, 260);
      for (let a = -40; a <= 40; a += 5) if (a) { const L = a % 10 ? 22 : 48; sx.lineWidth = 2.5; ln(-L, -a * 6.4, L, -a * 6.4); if (a % 10 === 0) { tx(Math.abs(a), 66, -a * 6.4 + 7, 19, "#fff"); tx(Math.abs(a), -66, -a * 6.4 + 7, 19, "#fff"); } } sx.restore(); sx.restore();
      sx.strokeStyle = "#ffd83a"; sx.lineWidth = 7; ln(150, 158, 214, 158); ln(298, 158, 362, 158); ln(214, 158, 214, 172); ln(298, 158, 298, 172); sx.fillStyle = "#ffd83a"; sx.fillRect(251, 153, 10, 10);
      for (const [x, v, st, al, X, t] of [[0, d.kmh, 20, "right", 58, "KM/H"], [444, d.alt, 20, "left", 454, "M"]]) { sx.fillStyle = "#1b2026"; sx.fillRect(x, 8, 68, 300); for (let i = -5; i <= 5; i++) { const b = (Math.round(v / st) + i) * st, y = 158 - (b - v) / st * 34; if (b >= 0 && y > 16 && y < 304) { tx(b, X, y + 7, 21, "#dfe6ea", al); sx.strokeStyle = "#8b949c"; sx.lineWidth = 2; ln(x ? 444 : 60, y, x ? 450 : 68, y); } } sx.fillStyle = "#000"; sx.fillRect(x, 138, 68, 40); sx.strokeStyle = "#fff"; sx.strokeRect(x + 1, 138, 66, 40); tx(v, X, 168, 28, G, al); tx(t, x + 34, 330, 16, CY); }
      const vs = Math.max(-1, Math.min(1, d.vs / 12)); sx.fillStyle = "#e14ad8"; sx.fillRect(432, vs > 0 ? 158 - vs * 130 : 158, 8, Math.abs(vs) * 130);
      sx.save(); sx.translate(256, 512); sx.strokeStyle = "#fff"; sx.lineWidth = 2; sx.beginPath(); sx.arc(0, 0, 150, 0, 7); sx.stroke(); sx.rotate(-d.hdg * PI / 180); for (let a = 0; a < 360; a += 10) { sx.save(); sx.rotate(a * PI / 180); sx.lineWidth = 2.5; ln(0, -150, 0, a % 30 ? -140 : -132); if (a % 30 === 0) tx(a % 90 ? a / 10 : "NESW"[a / 90], 0, -108, 23, a % 90 ? "#fff" : G); sx.restore(); } sx.restore(); sx.fillStyle = "#ffd83a"; sx.beginPath(); sx.moveTo(256, 366); sx.lineTo(247, 350); sx.lineTo(265, 350); sx.fill();
      tx(String(d.hdg).padStart(3, "0") + "°", 256, 344, 22, "#fff"); tx("ATT", 98, 34, 18, G); tx(h.landed ? "GND" : "HOVER HOLD", 256, 34, 18, G); tx("TQ " + Math.round(d.tq * 100) + "%", 66, 400, 22, G); tx("V/S " + (d.vs >= 0 ? "+" : "") + d.vs.toFixed(1), 440, 400, 22, G); tx("NR " + Math.round(h.rpm * 100) + "%", 66, 440, 22, h.rpm > 0.95 ? G : "#ffb03a"); tx("GS " + d.kmh, 440, 440, 22, G);
    });
    if (every === 1 || tick < 2) cell(CELL.eng, "#04070a", w => {
      tx("ENGINE  1        2", w / 2, 34, 23, CY); const n1 = h.n1 ?? h.rpm, v = [["N1", 0.02 + n1 * 0.9], ["TOT", 0.1 + n1 * 0.55 + d.tq * 0.2], ["TRQ", d.tq]];
      v.forEach(([n, a], j) => { for (const s of [0, 1]) { const x = s ? 372 : 140, y = 92 + j * 106, f = Math.max(0, Math.min(1, a - s * 0.006)); sx.lineWidth = 12; sx.strokeStyle = "#1e2a30"; sx.beginPath(); sx.arc(x, y, 42, 2.4, 6.6); sx.stroke(); sx.strokeStyle = "#d8342a"; sx.beginPath(); sx.arc(x, y, 42, 6.45, 6.6); sx.stroke(); sx.strokeStyle = f > 0.94 ? "#ffb03a" : G; sx.beginPath(); sx.arc(x, y, 42, 2.4, 2.4 + f * 4.2); sx.stroke(); const q = 2.4 + f * 4.2; sx.strokeStyle = "#fff"; sx.lineWidth = 3; ln(x, y, x + Math.cos(q) * 48, y + Math.sin(q) * 48); tx(n === "TOT" ? Math.round(f * 880) : (f * 100).toFixed(1), x, y + 34, 22, "#fff"); } tx(n, 256, 98 + j * 106, 24, CY); });
      const bar = (n, f, x, c = G) => { sx.fillStyle = "#1a242a"; sx.fillRect(x, 366, 30, 104); sx.fillStyle = f < 0.2 ? "#ff5040" : c; sx.fillRect(x, 470 - 104 * f, 30, 104 * f); tx(n, x + 15, 494, 17, "#9fb4bd"); }; bar("FUEL", d.fuel, 40); bar("OIL P", 0.15 + 0.6 * h.rpm, 122); bar("OIL T", 0.2 + 0.35 * n1, 204); bar("HYD", 0.1 + 0.85 * h.rpm, 286); bar("BATT", 0.9, 368, CY); bar("HULL", 1 - Math.min(1, h.dmg ?? 0), 444, "#ffffff");
    });
    if (every === 2 || tick < 2) cell(CELL.map, "#0c1a12", w => {
      const H = MAPX.H, k = w / 3000; sx.save(); sx.translate(256, 300); sx.rotate(-d.hdg * PI / 180); if (MAPX.imgAll) sx.drawImage(MAPX.imgAll, (-H - d.x) * k, (-H - d.z) * k, 2 * H * k, 2 * H * k); sx.restore();
      sx.strokeStyle = "rgba(255,255,255,0.7)"; sx.lineWidth = 2; for (const r of [100, 200]) { sx.beginPath(); sx.arc(256, 300, r, 0, 7); sx.stroke(); } tx("600", 256, 194, 17, "#fff"); tx("1200", 256, 94, 17, "#fff"); sx.fillStyle = "#ffe04a"; sx.beginPath(); sx.moveTo(256, 276); sx.lineTo(272, 322); sx.lineTo(256, 311); sx.lineTo(240, 322); sx.fill(); sx.strokeStyle = "#e14ad8"; sx.lineWidth = 3; sx.setLineDash([12, 8]); ln(256, 270, 256, 60); sx.setLineDash([]);
      sx.fillStyle = "rgba(0,0,0,0.72)"; sx.fillRect(0, 0, w, 44); sx.fillRect(0, 472, w, 40); tx("MAP   HDG " + String(d.hdg).padStart(3, "0"), 256, 30, 23, CY); tx(`X ${Math.round(d.x)}   Z ${Math.round(d.z)}`, 256, 499, 21, G);
    });
    if (every === 3 || tick < 2) {
      const rows = (t, R) => w => { tx(t, w / 2, 26, 20, "#fff"); R.forEach(([a, b, c], i) => { tx(a, 12, 62 + i * 31, 17, c ?? G, "left"); tx(b, w - 12, 62 + i * 31, 17, CY, "right"); }); sx.strokeStyle = "#2b7f58"; sx.lineWidth = 2; ln(8, 36, w - 8, 36); };
      cell(CELL.cdu, "#020806", rows("COM / NAV", [["COM1 118.70", "TWR"], ["COM2 121.50", "GRD"], ["NAV1 112.30", "VOR", "#fff"], ["XPDR 7000", "ALT"], ["ADF 348.5", "ANT"], [h.light ? "SEARCH LT" : "LAND LT", h.light ? "ON" : "ARM", "#ffb03a"]]));
      cell(CELL.cdu2, "#020806", rows("FLIGHT PLAN", [["GS", d.kmh + " km/h"], ["ALT", d.alt + " m"], ["TRK", d.hdg + "°", "#fff"], ["V/S", d.vs.toFixed(1) + " m/s"], ["ENDUR", (d.fuel * 3.2).toFixed(1) + " h"], ["STATUS", h.landed ? "GROUND" : "AIRBORNE", "#ffb03a"]]));
      cell(CELL.stby, "#000", w => { sky(h, w, w, 2.6, 130); sx.restore(); sx.strokeStyle = "#ffd83a"; sx.lineWidth = 9; ln(58, 128, 104, 128); ln(152, 128, 198, 128); });
      cell(CELL.ann, "#120505", () => { const on = h.rpm < 0.82; [["ROTOR", on], ["DOOR", (h.doorT ?? 0) > 0.05], ["DAMAGE", (h.dmg ?? 0) > 0.4], ["SINK", !!h.vrs]].forEach(([t, v], i) => { const x = i % 2 * 128, y = Math.floor(i / 2) * 64; sx.fillStyle = v ? "#c22a1a" : "#22100e"; sx.fillRect(x + 4, y + 4, 120, 56); tx(t, x + 64, y + 40, 22, v ? "#fff" : "#6a4a46"); }); });
      cell(CELL.clk, "#020806", w => tx(d.clock, w / 2, 86, 66, G));
    }
    stex.needsUpdate = true;
  }
  draw(null, null);
  return { g, body, rotor, arms, tail, blur, mastG, tailBlur, pilot, spot, hBeam, strobe, beacon, dust, doors, cabin, fine, sticks, levers, pedals, draw, glass: [glassM, doorPane], doorT: 0, doorWant: 0, name: "Helicopter",
    eye: V(-0.45, 1.99, 0.86), yaw: 0, pitch: 0, roll: 0, vel: V(0, 0, 0), vy: 0, yawRate: 0, rpm: 0, n1: 0, on: false, landed: true, light: false, rotA: 0, hudT: 0, coll: 0, cyc: { x: 0, z: 0, p: 0 }, fuel: 0.92, screenT: 0 };
}
