  /* ==== OUTER LAND START ==== (made from tools/world by install.mjs: don't edit it in the page)
     The outer country, beyond the edge range: the Coast Road all the way round, a gateway road through each of the range's
     four gaps, and a short road in to each of the four new places (OUTER, levelled as PADS). */
  {
    const loop = []; for (let k = 0; k < 160; k++) { const a = k / 160 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = (3930 + 45 * Math.sin(a * 5 + 1) + 25 * Math.sin(a * 11)) / Math.pow(Math.abs(c) ** 6 + Math.abs(s) ** 6, 1 / 6); loop.push([c * r, s * r]); }
    const old = new Set(WORLD.roads), COAST = mkRoad("Coast Road", loop, true); WORLD.coast = COAST;
    EDGE_GAPS.forEach((a, i) => { const n = Math.pow(Math.abs(Math.cos(a)) ** 6 + Math.abs(Math.sin(a)) ** 6, 1 / 6), A = nearOn(FRONT, Math.cos(a) * 2935 / n, Math.sin(a) * 2935 / n), B = nearOn(COAST, Math.cos(a) * 3930 / n, Math.sin(a) * 3930 / n);
      const line = routeLand(A.x, A.z, B.x, B.z) ?? [[A.x, A.z], [(A.x + B.x) / 2, (A.z + B.z) / 2], [B.x, B.z]]; mkRoad(["Southwest", "Ironvale", "Meridian", "Palm Harbour"][i] + " Gateway", line.filter((p, k) => k === 0 || k === line.length - 1 || k % 2 === 0), false, FRONT, COAST); });
    for (const O of OUTER) { if (O.by) continue; const A = nearOn(COAST, O.gate.x, O.gate.z), n = 6, ctl = [...Array(n + 1)].map((_, k) => [A.x + (O.gate.x - A.x) * k / n, A.z + (O.gate.z - A.z) * k / n]); const R = mkRoad(O.name + " Road", ctl, false, COAST, null), m = R.pts.length; for (let k = m - 1; k >= 0; k--) { const d = (m - 1 - k) * 8; R.pts[k].y = Math.max(O.y - d * 0.08, Math.min(O.y + d * 0.08, R.pts[k].y)); } }
    // the old towns' new districts: a street from each one's gate to the nearest road of the town
    for (const O of OUTER) { if (!O.by || O.city) continue; let best = null, bd = 1e9; for (const T of TROADS) if (T.town || !T.hwy) for (const p of T.pts) { const d = Math.hypot(p.x - O.gate.x, p.z - O.gate.z); if (d < bd && padEdge(p.x, p.z) > 60) { bd = d; best = [T, p]; } }
      const [T, p] = best, line = routeLand(O.gate.x, O.gate.z, p.x, p.z, 200) ?? [[O.gate.x, O.gate.z], [p.x, p.z]]; mkRoad(O.name + " Street", line.length > 6 ? line.filter((q, k) => k === 0 || k === line.length - 1 || k % 2 === 0) : line, false, { at: () => ({ y: O.y }) }, T); }
    for (const R of WORLD.roads) if (!old.has(R)) R.outer = true;
  }
  /* ==== OUTER LAND END ==== */
