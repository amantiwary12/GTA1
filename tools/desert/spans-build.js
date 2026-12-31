/* ---- the flyovers and bridges of the newer roads (SPANS, planned by spanRoad with the world's roads). Each deck is swept
   along its road's line: slab, two girders, asphalt 0.12 above the plan height (as the roads' surfaces sit over the land),
   parapets, lines and lamps, all solid (villageShells, in pieces ~70 m long, so a collision ray only tests the piece you're
   on) and drivable (one deckSeg per 6 m, overlapping so bends leave no gaps). What holds it up depends on what it crosses:
   hammerhead piers, kept off every road below; over the Silver River two A-shaped towers with fans of cables; over
   Skeleton Gorge a rusty steel truss, with the collapsed old bridge beside it. ---- */
if (SPANS.length) {
  const BM = { conc: std(0xc3beb3, { roughness: 0.9 }), pier: std(0xaaa69c, { roughness: 0.88 }), wall: std(0xdedacf, { roughness: 0.8 }), white: std(0xf1f3f4, { roughness: 0.45, metalness: 0.1 }),
    cable: std(0xe8ecef, { roughness: 0.4, metalness: 0.4 }), rust: vtm(VT.tin, 0x8a5236, { metal: 0.35, rough: 0.8 }), rust2: std(0x5f3a28, { roughness: 0.95, metalness: 0.2 }), sand: std(0xb08d62, { roughness: 1 }) };
  const ARCH = [std(0xa63a2a, { roughness: 0.5, metalness: 0.3 }), std(0x2f6b58, { roughness: 0.5, metalness: 0.3 }), std(0xe3e6e4, { roughness: 0.5, metalness: 0.2 })];
  for (const S of SPANS) {
    const rw = S.hw ?? 4.3, HW = rw + 1, wide = rw > 5, lanes = rw > 10 ? 3 : 2;         // half the road's width, half the deck's
    const P2 = S.pts, n = P2.length, right = P2.map((_, i) => { const a = P2[Math.max(0, i - 1)], b = P2[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [-(b.z - a.z) / l, (b.x - a.x) / l]; });
    const cum = [0]; for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(P2[i].x - P2[i - 1].x, P2[i].z - P2[i - 1].z));
    const L = cum[n - 1], O = P2[0], truss = S.over === "gorge", cable = S.over === "water";
    const at = s => { let i = 1; while (i < n - 1 && cum[i] < s) i++; const f = Math.max(0, Math.min(1, (s - cum[i - 1]) / (cum[i] - cum[i - 1]))), a = P2[i - 1], b = P2[i], [rx, rz] = right[f < 0.5 ? i - 1 : i];
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, rx, rz, yaw: Math.atan2(rz, -rx) }; };
    const pt = (q, lx, up) => V(q.x + q.rx * lx - O.x, q.y + up, q.z + q.rz * lx - O.z);
    // a box section swept along the deck from sample i0 to i1: across lx0..lx1, from `top` down `th`
    const sweep = (g, i0, i1, lx0, lx1, top, th, mat) => {
      const v = [], q = (a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
      const R = i => { const p = P2[i], [rx, rz] = right[i], c = (lx, u) => [p.x + rx * lx - O.x, p.y + u, p.z + rz * lx - O.z]; return [c(lx0, top), c(lx1, top), c(lx1, top - th), c(lx0, top - th)]; };
      let a = R(i0); q(a[3], a[2], a[1], a[0]);
      for (let i = i0 + 1; i <= i1; i++) { const b = R(i); for (let k = 0; k < 4; k++) q(a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]); a = b; }
      q(a[0], a[1], a[2], a[3]);
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); return addMesh(g, geo, mat, 0, 0, 0);
    };
    for (let i = 1; i < n; i++) {                                      // what cars drive on (each piece a little long)
      const a = P2[i - 1], b = P2[i], l = cum[i] - cum[i - 1], k = 0.7 / l, e = i === 1 ? 0 : k, f = i === n - 1 ? 0 : k, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
      deckSeg(a.x - dx * e, a.z - dz * e, a.y - dy * e + 0.12, b.x + dx * f, b.z + dz * f, b.y + dy * f + 0.12, HW * 2 - 0.5);
    }
    const PIECE = 12;
    for (let i0 = 0; i0 < n - 1; i0 += PIECE) { let i1 = Math.min(n - 1, i0 + PIECE); if (n - 1 - i1 < 4) i1 = n - 1;
      cSolid(O.x, 0, O.z, 0, g => {
        sweep(g, i0, i1, -HW, HW, 0, 0.6, truss ? BM.rust2 : BM.conc);
        sweep(g, i0, i1, -rw - 0.4, rw + 0.4, 0.12, 0.13, roadMat);
        for (const s of [-1, 1]) {
          const lo = Math.min(s * (HW - 0.6), s * HW), hi = Math.max(s * (HW - 0.6), s * HW);
          sweep(g, i0, i1, lo, hi, 1.15, 1.2, truss ? BM.rust : cable ? BM.white : BM.wall);
          sweep(g, i0, i1, s * rw * 0.63 - 0.75, s * rw * 0.63 + 0.75, -0.6, cable ? 0.9 : 1.1, truss ? BM.rust2 : BM.conc);
          sweep(g, i0, i1, s * (rw - 0.35) - 0.1, s * (rw - 0.35) + 0.1, 0.14, 0.03, whiteMat);
          if (wide) { sweep(g, i0, i1, s * 0.2 - 0.07, s * 0.2 + 0.07, 0.14, 0.03, lineMat); for (let k = 1; k < lanes; k++) for (let i = i0; i < i1; i += 2) { const x = s * (rw > 10 ? 0.9 + k * 3.7 : 3.4); sweep(g, i, Math.min(i1, i + 1), x - 0.08, x + 0.08, 0.14, 0.03, whiteMat); } }
        }
        if (rw > 10) sweep(g, i0, i1, -0.32, 0.32, 0.95, 0.83, BM.wall);
        if (!wide) for (let i = i0; i < i1; i += 2) sweep(g, i, Math.min(i1, i + 1), -0.09, 0.09, 0.14, 0.03, lineMat);
      });
      if (i1 === n - 1) break;
    }
    // what's under it: piers wherever it stands high enough, clear of the roads below (and of the river's channel)
    const height = q => q.y - Math.min(...[-0.7, 0, 0.7].map(k => k * rw).map(k => terrainHeight(q.x + q.rx * k, q.z + q.rz * k)));
    const onRoad = q => TROADS.some(R => R.reach !== 0 && !R.name?.endsWith("cutting") && R.span !== S.road && R !== S.on && R.at(q.x, q.z).d < (R.wide ? 16 : R.hwy ? 11 : 8) + (wide ? rw - 4 : 0));
    S.piers = [];
    const wet = s => { const q = at(s), r = riverQ(q.x, q.z); return r ? r.sd : 99; };
    let t0 = 0, t1 = 0;
    if (cable) { for (let s = 0; s < L; s += 1) if (wet(s) < 3) { t0 ||= s; t1 = s; } t0 -= 4; t1 += 4; }
    if (!truss) for (let s = 14; s < L - 8; s += 26) {
      let t = s, k = 0; while (onRoad(at(t)) && k++ < 22) t += 1; if (t > L - 6) break; s = t;
      const q = at(t), h = height(q); if (h < 3.2 || (cable && t > t0 - 14 && t < t1 + 14)) continue;
      cSolid(q.x, 0, q.z, q.yaw, g => {
        const b = q.y - h - 1.5, top = q.y - (cable ? 1.5 : 1.7);
        for (const x of rw > 10 ? [-7, 7] : [0]) box(g, 3.2, top - 0.9 - b, 1.5, BM.pier, x, b, 0); box(g, HW * 2 - 5.2 + (rw > 10 ? 2 : 0), 0.55, 1.7, BM.pier, 0, top - 1.35, 0); box(g, HW * 2 - 2.4, 0.85, 1.9, BM.pier, 0, top - 0.85, 0);
        if (h > 9) box(g, rw > 10 ? 19 : 4.6, 1.4, 3, BM.conc, 0, b + 1.1, 0);
      });
      S.piers.push(t);
    }
    for (const [s, d] of [[2, 1], [L - 2, -1]]) { const q = at(s), h = height(q); if (h < 14) cSolid(q.x, 0, q.z, q.yaw, g => box(g, HW * 2, Math.max(1, h + 1.6), 3.4, truss ? BM.sand : BM.conc, 0, q.y - 0.6 - Math.max(1, h + 1.6), 0)); }   // the abutments
    const deco = new THREE.Group(); deco.position.set(O.x, 0, O.z); scene.add(deco);
    if (cable) {                                                       // the towers and their cables
      S.towers = [t0, t1];
      for (const [ti, t] of [t0, t1].entries()) { const q = at(t), H = 40, base = q.y - height(q) - 2;
        cSolid(q.x, 0, q.z, q.yaw, g => {
          for (const s of [-1, 1]) {
            strut(g, V(s * (HW + 1.3), base, 0), V(s * (HW + 1.3), q.y + 2, 0), 1.25, BM.white); strut(g, V(s * (HW + 1.3), q.y + 1.5, 0), V(s * 1.1, q.y + H, 0), 1.0, BM.white);
            box(g, 4, 3, 5, BM.conc, s * (HW + 1.3), base, 0);
          }
          box(g, HW * 2 + 3.8, 1.6, 2.2, BM.white, 0, q.y - 3.1, 0); box(g, 7.4, 1.1, 1.4, BM.white, 0, q.y + 21, 0); box(g, 3.4, 7, 2, BM.white, 0, q.y + H - 6, 0);
          box(g, 0.5, 2, 0.5, M.red ?? BM.rust2, 0, q.y + H + 1, 0);
        });
        for (let k = 1; k <= 8; k++) for (const d of [-1, 1]) { const s = t + d * (6 + k * (d === (ti ? -1 : 1) ? Math.min(9, (t1 - t0) / 2 / 8.4) : 9)); if (s < 3 || s > L - 3) continue;
          const e = at(s); for (const sd of [-1, 1]) strut(deco, pt(q, sd * 1.0, H - 7 + k * 0.75), pt(e, sd * (HW - 0.3), 1.1), 0.075, BM.cable); }
        NIGHT_LAMPS.push({ head: V(q.x, q.y + H + 3, q.z), out: V(q.rx, 0, q.rz), r: 5, kind: "wall" });
      }
    }
    if (S.arch) {                                                      // a steel arch over the deck, its hangers down to the edges
      let a = L, b = 0; for (let s = 0; s < L; s += 1) if (wet(s) < 6) { a = Math.min(a, s); b = Math.max(b, s); } a = Math.max(2, a - 6); b = Math.min(L - 2, b + 6); const W = b - a, rise = Math.min(17, W * 0.24), N = Math.max(8, Math.round(W / 5)), mat = ARCH[S.river.name.length % 3], y = k => 0.4 + rise * 4 * (k / N) * (1 - k / N);
      if (W > 24) for (let k = 0; k < N; k++) { const p = at(a + W * k / N), q = at(a + W * (k + 1) / N); for (const s of [-1, 1]) { strut(deco, pt(p, s * (HW + 0.5), y(k)), pt(q, s * (HW + 0.5), y(k + 1)), 0.62, mat); if (k) strut(deco, pt(p, s * (HW + 0.5), y(k)), pt(p, s * (HW - 0.1), 0.6), 0.09, BM.cable); }
        if (k && k % 2 === 0 && y(k) > 6.5) strut(deco, pt(p, -HW - 0.5, y(k)), pt(p, HW + 0.5, y(k)), 0.32, mat); }
    }
    if (truss) {                                                       // the rusty truss: two side frames and portals overhead
      const a0 = 6, N = Math.max(4, Math.round((L - 12) / 8)), st = (L - 12) / N, H = 6.6;
      for (let k = 0; k <= N; k++) { const q = at(a0 + k * st), r = k < N ? at(a0 + (k + 1) * st) : null, end = k === 0 || k === N;
        for (const s of [-1, 1]) {
          if (!end) strut(deco, pt(q, s * 5.15, -0.5), pt(q, s * 5.15, H), 0.17, BM.rust);
          if (!r) continue;
          strut(deco, pt(q, s * 5.15, -0.9), pt(r, s * 5.15, -0.9), 0.24, BM.rust);
          if (k > 0 && k < N - 1) strut(deco, pt(q, s * 5.15, H), pt(r, s * 5.15, H), 0.24, BM.rust);
          strut(deco, pt(q, s * 5.15, k === 0 || (k % 2 === 0 && k < N - 1) ? 0 : H), pt(r, s * 5.15, k === 0 || (k % 2 === 0 && k < N - 1) ? H : 0), 0.14, BM.rust2);
        }
        if (!end) { strut(deco, pt(q, -5.15, H), pt(q, 5.15, H), 0.18, BM.rust); if (r && k < N - 1) strut(deco, pt(q, -5.15, H), pt(r, 5.15, H), 0.08, BM.rust2); }
      }
      // steel legs down to the gorge's ledges
      for (const s of [L * 0.27, L * 0.73]) { const q = at(s), h = height(q); cSolid(q.x, 0, q.z, q.yaw, g => {
        for (const sx of [-1, 1]) { for (const sz of [-1, 1]) strut(g, V(sx * 6, q.y - h - 2, sz * 2.4), V(sx * 3.4, q.y - 1.7, sz * 0.8), 0.32, BM.rust);
          for (let y = 5; y < h - 3; y += 6) strut(g, V(sx * 5.4, q.y - h + y - 3, -2), V(sx * 5, q.y - h + y + 2, 1.8), 0.12, BM.rust2); }
        box(g, 8, 0.8, 2.6, BM.rust, 0, q.y - 2.5, 0); }); S.piers.push(s); }
      // the old bridge beside it, fallen in: stumps at both rims, broken planks hanging, the rest on the floor
      const old = (s, lx) => { const q = at(s); return { q, p: V(q.x + q.rx * lx - O.x, 0, q.z + q.rz * lx - O.z) }; };
      for (const [s, d] of [[5, 1], [L - 5, -1]]) for (let k = 0; k < 5; k++) { const { q, p } = old(s + d * k * 3, 24); const m = box(deco, 5, 0.3, 2.7, BM.rust2, p.x, q.y - 0.3 - k * k * 0.32, p.z); m.rotation.set(0, q.yaw, 0); m.rotateX(d * k * 0.2); m.rotateZ(k * 0.05); }
      for (let k = 0; k < 7; k++) { const { q, p } = old(L * (0.34 + k * 0.05), 21 + (k * 37 % 11)); const m = box(deco, 5, 0.35, 6, k % 2 ? BM.rust : BM.rust2, p.x, terrainHeight(p.x + O.x, p.z + O.z) + 0.3 + (k % 3) * 0.4, p.z); m.rotation.set(0.25 * Math.sin(k * 2.1), k * 1.3, 0.35 * Math.cos(k * 1.7)); }
    }
    // lamps either side in turn (not in the desert: nobody has lit that road for years), and its name at both ends
    if (!S.road.startsWith("Registan")) for (let s = 12, k = 0; s < L - 6; s += 32, k++) { const q = at(s), sd = k % 2 ? 1 : -1, l = V(-sd * q.rx, 0, -sd * q.rz), h = pt(q, sd * 3.2, 7.9);
      strut(deco, pt(q, sd * 5, 1.1), pt(q, sd * 5, 8), 0.11, M.dark); strut(deco, pt(q, sd * 5, 8), pt(q, sd * 3, 8.1), 0.07, M.dark);
      const m = box(deco, 0.8, 0.18, 0.4, M.lamp, h.x, h.y - 0.1, h.z); m.rotation.y = q.yaw; NIGHT_LAMPS.push({ head: V(h.x + O.x, h.y, h.z + O.z), out: l, r: 8, kind: "street" }); }
    for (const [s, turn] of [[3, 0], [L - 3, Math.PI]]) { const q = at(s), k = turn ? -1 : 1, p = pt(q, k * 6.4, 0), gy = Math.min(q.y - 1, terrainHeight(p.x + O.x, p.z + O.z) - 0.3), yaw = Math.atan2(-q.rz * k, q.rx * k);
      box(deco, 0.14, q.y + 2.4 - gy, 0.14, M.dark, p.x, gy, p.z); sign(deco, "🌉 " + S.title.toUpperCase(), 4.6, p.x, q.y + 2.8, p.z, yaw, 0.85, truss ? "#5a2a1a" : "#1d4d7a", "#ffffff"); }
    mergeStatic(deco); worldUV(deco);
    S.at = at; S.L = L; S.deco = deco;
  }
}
