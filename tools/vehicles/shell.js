  /* ---- the shell: body panels, wheel arches, the driver's door, the glasshouse ---- */
  const shape = o => { const f = o.L / 2, b = -f, hm = (f + o.cowlZ) / 2; return {
    cf: 0.62, cr: 0.5, nf: 2.8, nr: 3.2, rc: 0.075, flare: 0.022, flareW: 0.2, crown: 2.4, bow: 0.16, bowR: 0.1, tumble: 0.17, side: 0.028, wsBulge: 0.025, blBulge: 0.02, drop: 0.05,
    plan: [[b, 0.93], [o.wr, 1], [0, 0.975], [o.wf, 0.995], [f, 0.93]], bot: [[b, o.sill + 0.1], [b + 0.5, o.sill], [f - 0.5, o.sill], [f, o.sill - 0.03]],
    sh: [[b, o.tailY - 0.05], [b + 0.3, o.deckY - 0.05], [o.wr, o.belt], [o.cowlZ, o.belt - 0.03], [hm, o.hoodY - 0.05], [f - 0.3, o.noseY - 0.03], [f, o.noseY - 0.08]],
    mid: [[b, o.tailY - 0.03], [b + 0.22, o.deckY], [o.rearZ, o.deckY + 0.015], [o.cowlZ, o.belt + 0.03], [hm, o.hoodY + 0.03], [f - 0.25, o.noseY + 0.01], [f, o.noseY - 0.07]],
    base: [[b, o.cw / 2 - 0.1], [o.rearZ, o.cw / 2 - 0.04], [(o.cowlZ + o.rearZ) / 2, o.cw / 2 + 0.05], [o.cowlZ, o.cw / 2 + 0.02], [f, o.cw / 2 - 0.12]],
    pf: [[0, 0.1], [0.18, 0.015], [0.5, 0], [0.8, 0.04], [1, 0.14]], pr: [[0, 0.13], [0.3, 0.015], [0.65, 0], [1, 0.05]], ps: [[0, 0.055], [0.12, 0.012], [0.45, 0], [0.75, 0.018], [1, 0.065]],
    roofK: [[o.roofFZ, o.roofY - 0.05], [mix(o.roofFZ, o.roofRZ, 0.42), o.roofY], [o.roofRZ, o.roofY - 0.06]], ...o }; };
  const JR = 16, SIDE = [0, 0.07, 0.15, 0.25, 0.36, 0.47, 0.58, 0.69, 0.8, 0.9, 1];     // (JR: the row where the glasshouse stands)
  function panels(o, B, bag) {
    const L = [], add = (s, lo = null) => L.push({ s, lo }), df = o.cowlZ - 0.08, dr = df - o.doorLen, zf = o.L / 2 - o.cf, zb = -o.L / 2 + o.cr, s0 = B.sAtZ(zf), s1 = B.sAtZ(zb);
    const must = [df, dr, o.cowlZ, o.rearZ, ...(o.bed ? [o.bed[0], o.bed[1]] : [])].map(B.sAtZ), arch = [];
    for (const [wz, ar] of B.wheels) { const n = 18; arch.push([B.sAtZ(wz + ar), B.sAtZ(wz - ar)]); add(B.sAtZ(wz + ar) - 1e-5); for (let k = 0; k <= n; k++) { const a = k / n * PI, z = wz + ar * Math.cos(a); add(B.sAtZ(z), o.r + ar * Math.sin(a)); } add(B.sAtZ(wz - ar) + 1e-5); }
    const inArch = s => arch.some(a => s > a[0] && s < a[1]), lo = s => { const z = B.station(s).p.z; for (const [wz, ar] of B.wheels) if (Math.abs(z - wz) < ar) return o.r + Math.sqrt(ar * ar - (z - wz) ** 2); return null; };
    for (const s of must) add(s, inArch(s) ? lo(s) : null);
    const base = []; for (let k = 0; k < 17; k++) base.push(s0 * k / 16); for (let k = 1, n = Math.ceil((s1 - s0) / 0.1); k < n; k++) base.push(mix(s0, s1, k / n)); for (let k = 0; k < 15; k++) base.push(mix(s1, B.LEN, k / 14));
    for (const s of base) if (!inArch(s) && !L.some(q => Math.abs(q.s - s) < 0.03)) add(s);
    L.sort((a, b) => a.s - b.s);
    const P = [], N = [], U = [];
    for (const q of L) { const u = q.s / B.LEN, c = B.station(Math.round(u * B.LEN * 1e5) / 1e5), y0 = Math.min(q.lo ?? c.yB, c.yS - o.rc - 0.02), ve = 0.5 + c.tc / 2, vs = [];
      for (const k of SIDE) vs.push(mix(B.vy(y0), c.vs, k)); for (let k = 1; k <= 4; k++) vs.push(mix(c.vs, ve, k / 4)); for (let k = 1; k <= 2; k++) vs.push(mix(ve, 0.5 + c.t1 / 2, k / 2)); for (let k = 1; k <= 7; k++) vs.push(mix(0.5 + c.t1 / 2, 1, k / 7));
      P.push(vs.map(v => B.F(u, v))); N.push(vs.map(v => B.N(u, v))); U.push(vs.map(v => [u, v])); q.z = c.p.z; }
    const mz = i => (L[i].z + L[i + 1].z) / 2, cell = s => (i, j) => { const z = mz(i); if (L[i + 1].s - L[i].s < 5e-5) return null;
      if (j >= JR && (z < o.cowlZ && z > o.rearZ || o.bed && z < o.bed[0] && z > o.bed[1])) return null;
      return [s > 0 && z < df && z > dr && j >= 1 && j < JR ? "door" : "g", Q.PAINT]; };
    const uv = (i, j) => U[i][j], mir = a => a.map(r => r.map(p => V(-p.x, p.y, p.z)));
    bag.grid(P, cell(1), { N, uv }); bag.grid(mir(P), cell(-1), { N: N.map(r => r.map(n => V(n.x, -n.y, -n.z))), uv, flip: true });
    // the wheel arches: a returned lip, the liner and its inner wall
    for (const [wz, ar] of B.wheels) { const A = L.map((q, i) => [q, i]).filter(([q]) => q.lo != null && Math.abs(q.z - wz) < ar + 0.01), lipM = o.clad ? Q.black : Q.PAINT2;
      const e = A.map(([, i]) => P[i][0]), lip = e.map(p => [p, V(p.x - 0.012, p.y + (p.y - o.r) * 0.012, p.z), V(p.x - 0.04, p.y, p.z)]);
      const x0 = B.hw(wz) - 0.03, x1 = x0 - 0.46, R = ar + 0.012, wall = []; for (let k = -3; k <= 19; k++) { const a = k / 16 * PI, y = Math.max(o.sill - 0.02, o.r + Math.sin(a) * R), z = wz + Math.cos(a) * R; wall.push([V(x0, y, z), V(x1, y, z), V(x1, o.r * 0.9, wz)]); }
      for (const s of [1, -1]) { const m = g => s > 0 ? g : mir(g); bag.grid(m(lip), ["g", lipM], { flip: s < 0 }); bag.grid(m(wall), ["g", Q.well], { flip: s > 0 }); } }
    // the floor pan
    const pan = L.map((q, i) => { const p = P[i][0], x = Math.max(0, q.lo != null ? Math.min(p.x - 0.03, B.hw(q.z) - 0.47) : p.x - 0.015), y = B.bot(q.z) + 0.012; return [V(-x, y, q.z), V(x, y, q.z)]; }); bag.grid(pan, ["g", Q.well]);
    return { df, dr };
  }
  // the glasshouse: windscreen, pillars, side windows, rear window and the roof, one smooth surface in columns
  function glasshouse(o, B, bag, D) {
    const roofC = keys(o.roofK), xr = keys(o.roofX ?? [[o.roofRZ, o.cw / 2 - o.tumble - 0.03], [(o.roofFZ + o.roofRZ) / 2, o.cw / 2 - o.tumble + 0.05], [o.roofFZ, o.cw / 2 - o.tumble]]), C = [];
    const by = (x, z) => { const c = B.station(B.sAtZ(z)); return B.top(c, cl(1 - x / (c.ex || 1))).y - 0.008; };
    const col = (seg, bx, bz, rx, rz, d) => C.push({ seg, B: V(bx, by(bx, bz), bz), T: V(rx, roofC(rz) - o.drop * d, rz) });
    const dp = 0.075, xf = B.xB(o.cowlZ), xR = B.xB(o.rearZ), rf = xr(o.roofFZ), rR = xr(o.roofRZ), ws = [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.83, 0.93, 0.965, 1];
    for (const [i, t] of ws.entries()) col(i >= ws.length - 2 ? (i === ws.length - 1 ? "a" : "wsf") : "ws", (xf - 0.045) * t, o.cowlZ + o.bow * (1 - t * t), (rf - 0.04) * t, o.roofFZ + o.bowR * (1 - t * t), t * t);
    col("a", xf - 0.012, o.cowlZ - dp * 0.35, rf - 0.01, o.roofFZ - dp * 0.35, 1);
    const line = (seg, a, b, n) => { for (let k = 0; k < n; k++) { const t = k / n, z0 = mix(a[0], b[0], t), z1 = mix(a[1], b[1], t); col(seg, B.xB(z0), z0, xr(z1), z1, 1); } };
    const g0 = [o.cowlZ - dp, o.roofFZ - dp], d1 = [D.dr + 0.045, Math.min(D.dr + 0.045, o.roofFZ - dp - 0.1) + (o.bLean ?? 0)], e1 = [o.rearZ + dp, o.roofRZ + dp], qe = o.glassEnd, b1 = [D.dr - 0.035, d1[1] - 0.08];
    line("door", g0, d1, 7);
    if (qe) { line("b", d1, b1, 1); const cuts = o.cPillar ? [[b1, o.cPillar[0], "side"], [o.cPillar[0], o.cPillar[1], "b"], [o.cPillar[1], qe, "side"]] : [[b1, qe, "side"]]; for (const [a, c, n] of cuts) line(n, a, c, n === "b" ? 1 : 5); line("c", qe, e1, 4); } else line("c", d1, e1, 6);
    col("c", xR, o.rearZ + dp, rR, o.roofRZ + dp, 1); col("c", xR - 0.012, o.rearZ + dp * 0.3, rR - 0.01, o.roofRZ + dp * 0.3, 1);
    for (const [i, t] of [...ws].reverse().entries()) col(i < 1 ? "c" : i < 2 ? "blf" : i === 2 ? "blf" : "bl", (xR - 0.05) * t, o.rearZ - (o.bowB ?? 0.08) * (1 - t * t), (rR - 0.05) * t, o.roofRZ - 0.05 * (1 - t * t), t * t);
    const n = C.length, H = [0, 0.045, 0.085, 0.2, 0.35, 0.5, 0.65, 0.8, 0.9, 0.94], P = C.map((c, i) => {
      const a = C[Math.max(0, i - 1)].B, d = C[Math.min(n - 1, i + 1)].B, tx = d.x - a.x, tz = d.z - a.z, l = Math.hypot(tx, tz) || 1, mid0 = i === 0 || i === n - 1, nx = mid0 ? 0 : -tz / l, nz = mid0 ? (i ? -1 : 1) : tx / l, bul = /^ws/.test(c.seg) ? o.wsBulge : /^bl/.test(c.seg) ? o.blBulge : o.side;
      const at = h => c.B.clone().lerp(c.T, h).add(V(nx * bul * 4 * h * (1 - h), 0, nz * bul * 4 * h * (1 - h))), out = H.map(at), S = V(0, 0, cl(c.T.z, o.roofRZ + 0.22, o.roofFZ - 0.22)), roof = t => { const p = c.T.clone().lerp(S, t); p.y = c.T.y + (roofC(p.z) - c.T.y) * (1 - (1 - t) ** 2); return p; };
      const len = c.T.distanceTo(S) || 1, tc = Math.min(0.4, 0.07 / len), A = at(0.965), E = roof(tc); for (const k of [0, 0.34, 0.67, 1]) { const w = 1 - k; out.push(V(0, 0, 0).addScaledVector(A, w * w).addScaledVector(c.T, 2 * w * k).addScaledVector(E, k * k)); }
      for (const t of [0.25, 0.5, 0.75, 1]) out.push(roof(mix(tc, 1, t))); return out; });
    const dlo = o.chromeDLO ? Q.chrome : Q.gloss, isGlass = (g, j) => j >= 1 && j < 9 && /^(ws|bl|door|side)$/.test(g) && !(/^(ws|bl)$/.test(g) && (j === 1 || j === 8)), look = (i, j) => {
      const g = C[i].seg; if (j === 0) return /^(door|b|side)$/.test(g) ? dlo : Q.black; if (isGlass(g, j)) return Q.glass;
      if (j < 9 && /^(ws|bl|wsf|blf|b)$/.test(g)) return Q.gloss; if (j === 9 && /^(door|b|side)$/.test(g)) return dlo; if (g === "a" && o.blackA || g === "c" && o.blackC && j < 9) return Q.gloss; return Q.PAINT2; };
    const mat = s => (i, j) => { const m = look(i, j), dr = s > 0 && C[i].seg === "door" && j < 9; return m === Q.glass ? [dr ? "doorglass" : "glass", m] : [dr ? "door" : "g", m]; }, mir = P.map(r => r.map(p => V(-p.x, p.y, p.z)));
    const liner = s => (i, j) => isGlass(C[i].seg, j) ? null : [s > 0 && C[i].seg === "door" && j < 9 ? "doornear" : "near", /^(ws|bl|wsf|blf)$/.test(C[i].seg) && j < 9 ? Q.black : Q.liner];
    for (const [g, s] of [[P, 1], [mir, -1]]) { bag.grid(g, mat(s), { flip: s < 0 }); bag.grid(g, liner(s), { flip: s < 0 ? false : true, off: s > 0 ? -0.022 : 0.022 }); }
    return { P, C, roofC, xr };
  }
