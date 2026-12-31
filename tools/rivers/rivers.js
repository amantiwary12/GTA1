/* ==== RIVERS LAND START ==== (made from tools/rivers by install.mjs: don't edit it in the page)
   The island's eight rivers, from tarns in the hills to every coast. Their ways and levels are worked out beforehand (tools/rivers/plan.py),
   round everything that stands there. S: a sample every 24 m: x, z, half the width, the water's level, how far the banks reach. They're cut into the land
   once the roads have their heights (RIVERS.on), so every road goes straight on over them: RIVERS.cross makes a bridge of each such place. */
const RIVERS = (() => {
  const R = { on: false, list: /*LIST*/, spans: [], gaps: [], exp: null, cell: 80, grid: new Map() };
  for (const [ri, r] of R.list.entries()) { r.S = r.S.map(([x, z, w, y, re], i) => ({ x, z, w: i < 4 ? Math.max(w, 34 - i * 6) : w, y, re, dp: 3 + w * 0.17 }));
    for (let i = 0; i < r.S.length - 1; i++) { const a = r.S[i], b = r.S[i + 1], pad = Math.max(a.w + a.re, b.w + b.re) + 4;
      for (let cx = Math.floor((Math.min(a.x, b.x) - pad) / R.cell); cx <= Math.floor((Math.max(a.x, b.x) + pad) / R.cell); cx++) for (let cz = Math.floor((Math.min(a.z, b.z) - pad) / R.cell); cz <= Math.floor((Math.max(a.z, b.z) + pad) / R.cell); cz++) { const k = cx * 100003 + cz; if (!R.grid.has(k)) R.grid.set(k, []); R.grid.get(k).push(r, i); } } }
  // the nearest of them: like riverQ, with its own reach (re) and depth (dp)
  R.q = (x, z) => { const l = R.grid.get(Math.floor(x / R.cell) * 100003 + Math.floor(z / R.cell)); if (!l) return null; let sd = 1e9, y = 0, re = 0, dp = 0, riv = null, s = 0;
    for (let k = 0; k < l.length; k += 2) { const S = l[k].S, i = l[k + 1], a = S[i], b = S[i + 1], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t) - a.w - (b.w - a.w) * t;
      if (d < sd) { sd = d; y = a.y + (b.y - a.y) * t; re = a.re + (b.re - a.re) * t; dp = a.dp + (b.dp - a.dp) * t; riv = l[k]; s = i + t; } }
    return sd < re ? { sd, y, s: -3, re, dp, riv, at: s } : null; };
  // how far (x, z) is from the middle of the six-lane highway; and whether something growing or lying there would stand on it, or come up through one of the new decks
  R.wide = (x, z) => R.exp ? R.exp.at(x, z).d : 1e9;
  R.clear = (x, z) => R.wide(x, z) < 13.4 || SPANS.some(S => (S.hw || S.river || S.road.startsWith("Expressway")) && S.R.at(x, z).d < (S.hw ?? 4.3) + 3.5);
  // the height of the deck where a road crosses one (its painted surface lies hidden in the slab there), or null
  R.deck = (x, z) => { for (const S of R.spans) { if (x < S.x0 || x > S.x1 || z < S.z0 || z > S.z1) continue; const q = S.R.at(x, z); if (q.d < S.hw + 1.5) return q.y - 0.3; } return null; };
  // the land stays under the new decks (a hilltop came up through one), less and less toward their ends, where it meets them
  R.decks = []; R.sink = (x, z, h) => { for (const D of R.decks) { if (x < D.x0 || x > D.x1 || z < D.z0 || z > D.z1) continue; const q = D.S.R.at(x, z), n = D.S.pts.length - 1; if (q.d > D.w || q.i <= 0.01 || q.i >= n - 0.01) continue; const y = q.y - 0.4 * Math.min(1, q.i / 1.5, (n - q.i) / 1.5); if (h > y) h = y; } return h; };
  // (a bridge's top is a round crest: up at 8% and straight down again, a car took off there and met the wall)
  R.crest = () => { for (const S of R.spans) { const P = S.pts, y0 = P.map(p => p.y), lo = P.map((p, i) => { const q = R.q(p.x, p.z); return q && q.sd < 3 ? Math.min(y0[i], q.y + 6.5) : -1e9; });
    for (let it = 0; it < 80; it++) for (let i = 1; i < P.length - 1; i++) P[i].y = Math.max(lo[i], Math.min(y0[i], (P[i - 1].y + 2 * P[i].y + P[i + 1].y) / 4)); } };
  R.sinkAll = () => { R.crest(); R.decks = SPANS.filter(S => S.hw || S.river || S.road.startsWith("Expressway")).map(S => { const w = (S.hw ?? 4.3) + 3, xs = S.pts.map(p => p.x), zs = S.pts.map(p => p.z); return { S, w, x0: Math.min(...xs) - w, x1: Math.max(...xs) + w, z0: Math.min(...zs) - w, z1: Math.max(...zs) + w }; }); };
  // every place where a road would now run down into a river: a bridge there (built with the others, SPANS)
  R.cross = () => { const NAMES = {}; for (const W of TROADS) { if (W.reach === 0 || W.name?.endsWith("cutting")) continue; const P = W.pts, n = P.length, hw = W.wide ? 12.5 : W.hwy ? 7 : 4.3, ix = i => W.closed ? (i + n) % n : i, ok = i => W.closed || (i >= 0 && i < n);
    const low = i => { const p = P[ix(i)], a = P[ok(i - 1) ? ix(i - 1) : ix(i)], b = P[ok(i + 1) ? ix(i + 1) : ix(i)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, rx = -(b.z - a.z) / l, rz = (b.x - a.x) / l; return Math.min(...[-hw - 1, 0, hw + 1].map(k => terrainHeight(p.x + rx * k, p.z + rz * k))) < p.y - 0.08; };
    for (let i = 0; i < n; i++) { let q = R.q(P[i].x, P[i].z); if (!q || q.sd > 1) continue; const riv = q.riv, w = P[i], wide = riv.S[Math.round(q.at)].w; let a = i, b = i, k = 0; while (k++ < 45 && ok(a - 1) && low(a)) a--; k = 0; while (k++ < 45 && ok(b + 1) && (low(b) || (R.q(P[ix(b)].x, P[ix(b)].z)?.sd ?? 9) < 1)) b++;
      const pts = []; for (let j = a; j <= b; j++) pts.push(P[ix(j)]);      // (the road's own points: their heights are still eased later on)
 if (pts.length < 4) continue; const no = NAMES[riv.name] = (NAMES[riv.name] ?? 0) + 1, lo = pts.map(p => terrainHeight(p.x, p.z)), xs = pts.map(p => p.x), zs = pts.map(p => p.z);
      const S = { R: roadQuery(pts, 40, 60), pts, lo, road: W.name ?? "highway", on: W, hw, over: wide > 21 && !W.hwy ? "water" : "river", arch: wide <= 21 && no % 2 === 1, river: riv, title: `${riv.name} Bridge${no > 1 ? " " + no : ""}`, what: pts.map(() => "water"), mid: lo.reduce((m, v, j) => (pts[j].y - v > pts[m].y - lo[m] ? j : m), 0), x0: Math.min(...xs) - 20, x1: Math.max(...xs) + 20, z0: Math.min(...zs) - 20, z1: Math.max(...zs) + 20 };
      SPANS.push(S); R.spans.push(S); i = Math.max(i, b); if (W.closed && a < 0 && i > n + a) break; } } };
  return R;
})();
/* ==== RIVERS LAND END ==== */
