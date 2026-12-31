  // ---- flyovers and bridges (SPANS): new country roads that go over whatever lies in their way. Each is planned as one
  // line (spanRoad): its heights follow the land, but it must clear every road it crosses by 7.6 m, the river by 15 m
  // (the yacht and the ships pass under) and the gorge from rim to rim, climbing at most 6.5% to get there. Where that
  // leaves it well above the ground it's a bridge deck (built with the far land: SPANS), the rest is ordinary road
  // (WORLD.roads, so it gets a surface, name boards and houses). A deck ends only where no other road's cutting can
  // lower the ground under the road that goes on from it. The deck entries (own, reach 0) leave the land alone; they and
  // the new roads go in at the front of TROADS, so every road they join wins where they meet.
  {
    const G = 0.065, STEP = 6;
    const spanRoad = (name, ctl, J0, J1, o = {}) => {
      const c = new THREE.CatmullRomCurve3(ctl.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal"); c.arcLengthDivisions = 3000;
      const L = c.getLength(), n = Math.ceil(L / STEP) + 1, pts = c.getSpacedPoints(n - 1).map(p => ({ x: p.x, y: 0, z: p.z })), st = L / (n - 1);
      const right = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [-(b.z - a.z) / l, (b.x - a.x) / l]; };
      const gr = pts.map((p, i) => { const [rx, rz] = right(i); return [-1, 0, 1].map(k => k * (o.hw ? o.hw + 1.5 : 5)).map(k => terrainHeight(p.x + rx * k, p.z + rz * k)); });
      const lo = gr.map(g => Math.min(...g)), hi = gr.map(g => Math.max(...g)), need = new Array(n).fill(-Infinity), flags = new Array(n).fill("");
      pts.forEach((p, i) => {
        const fromEnd = Math.min(i, n - 1 - i) * st;
        if (fromEnd > 95) for (const R of TROADS) { const q = R.at(p.x, p.z), w = (R.hwy ? 9 : 6) + 5 + (o.hw ? 9 : 0); if (q.d < w) { need[i] = Math.max(need[i], q.y + 7.6 + (o.extra ?? 0)); flags[i] = "road"; } }
        const rq = riverQ(p.x, p.z); if (rq && rq.sd < 6 + (o.hw ?? 0)) { need[i] = Math.max(need[i], rq.y + (o.water ?? 15)); flags[i] = "water"; }
        const m = o.min?.(p.x, p.z); if (m != null) { need[i] = Math.max(need[i], m); flags[i] = "gorge"; }
      });
      // the line's own height: the land smoothed, within the grade, then lifted wherever it has to clear something
      const W = 11, y = lo.map((_, i) => { let s = 0, k = 0; for (let j = Math.max(0, i - W); j <= Math.min(n - 1, i + W); j++) { s += need[j] > -1e8 ? need[j] : (lo[j] + hi[j]) / 2; k++; } return s / k; });
      const g = G * st, side = (J, k) => { let e = 0; while (e < 90 / st && J.at(pts[k(e)].x, pts[k(e)].z).d < 24) e++; return Math.max(3, e); },
        e0 = side(J0, i => i), e1 = side(J1, i => n - 1 - i);                // (as long as it runs along the road it joins, it's level with it)
      for (let i = 0; i < e0; i++) y[i] = J0.at(pts[i].x, pts[i].z).y;
      for (let i = 0; i < e1; i++) y[n - 1 - i] = J1.at(pts[n - 1 - i].x, pts[n - 1 - i].z).y;
      const lift = need.map((_, i) => { let m = -Infinity; for (let j = 0; j < n; j++) if (need[j] > -1e8) m = Math.max(m, need[j] - Math.max(0, Math.abs(i - j) * st - 10) * G); return m; });
      for (let i = e0; i < n - e1; i++) y[i] = Math.max(y[i], lift[i]);
      for (let pass = 0; pass < 4; pass++) {
        for (let i = e0; i < n - e1; i++) y[i] = Math.max(y[i - 1] - g, Math.min(y[i - 1] + g, y[i]));
        for (let i = n - 1 - e1; i >= e0; i--) y[i] = Math.max(y[i + 1] - g, Math.min(y[i + 1] + g, y[i]));
      }
      for (let it = 0; it < 60; it++) for (let i = e0; i < n - e1; i++) y[i] = Math.max(need[i], (y[i - 1] + 2 * y[i] + y[i + 1]) / 4);
      pts.forEach((p, i) => (p.y = y[i]));
      // where it's a bridge: well clear of the ground, and on until the ground (and every other road's cutting) meets it
      const free = i => { const p = pts[i]; const nr = Math.min(i, n - 1 - i) * st; if (y[i] - lo[i] > (nr < 100 ? 6.5 : 2.2)) return false;
        const e = pts[Math.max(0, i - 1)], f = pts[Math.min(n - 1, i + 1)], l = Math.hypot(f.x - e.x, f.z - e.z) || 1, w = RIVERS.on ? (o.hw ?? 4.3) + 1 : 0;      // (both edges too: a wide road's outer lanes ended at a step)
        for (const k of w ? [-w, -w / 2, 0, w / 2, w] : [0]) { rdW = 1; if (riverCarve(p.x - (f.z - e.z) / l * k, p.z + (f.x - e.x) / l * k, y[i]) < y[i] - 0.15) return false; }      // (the river's banks are cut after the roads)
        for (const R of TROADS) { if (R.reach === 0 || ((R === J0 && i * st < 95) || (R === J1 && (n - 1 - i) * st < 95))) continue; const q = R.at(p.x, p.z); if (q.d < (R.reach ?? 115) && (q.d < (R.bl ?? 24) + 6 || y[i] > q.y + 0.2 * (q.d - (R.flat ?? 12)) - 0.15)) return false; }
        return true; };
      const deck = y.map((v, i) => v - lo[i] > (o.hw ? 11 : 6.5) || need[i] > -1e8), runs = [];
      for (let i = 0; i < n; i++) if (deck[i]) { let a = i, b = i; while (b < n - 1 && deck[b + 1]) b++; while (a > 9 && !free(a)) a--; while (b < n - 10 && !free(b)) b++; i = b;
        while (a < b - 12 && y[a + 1] < hi[a + 1] + 0.2 && free(a + 1)) a++; while (b > a + 12 && y[b - 1] < hi[b - 1] + 0.2 && free(b - 1)) b--;   // (not while it's still in a cutting)
        if ((b - a) * st < 60) continue;
        if (runs.length && a - runs.at(-1)[1] < 9) runs.at(-1)[1] = b; else runs.push([a, b]); }
      const spans = [], roads = [], cuts = [];
      let from = 0;
      const road = (a, b) => { if (b - a < 1) return; const P = pts.slice(a, b + 1), under = i => ({ x: pts[i].x, y: pts[i].y - 0.55, z: pts[i].z, u: true });
        // (its bed runs on two steps under the bridge, dipping: ended level, it stuck up through a deck that slopes away)
        if (a > 2) P.unshift(under(a - 2), under(a - 1)); if (b < n - 3) P.push(under(b + 1), under(b + 2));
        roads.push(Object.assign(roadQuery(P, 60, 130), { own: true, world: true, flat: o.hw ? o.hw + 3.5 : 8, bl: o.hw ? 34 : 22, reach: o.hw ? 130 : 95, wide: !!o.hw, name: roads.length ? name + " " : name, short: b - a < 26, span: name })); };
      for (const [a, b] of runs) {
        road(from, a); from = b;
        const P = pts.slice(a, b + 1), what = flags.slice(a, b + 1), S = Object.assign(roadQuery(P, 40, 60), { name: name + " bridge", own: true, flat: 0, bl: 0, reach: 0 });
        const mid = P.reduce((k, p, i) => (p.y - lo[a + i] > P[k].y - lo[a + k] ? i : k), 0);
        // (where it starts inside a hillside, the cutting goes on under it until the ground falls away)
        for (let i = a; i <= b; i++) if (hi[i] > y[i] - 0.4) { let j = i; while (j < b && hi[j + 1] > y[j + 1] - 0.4) j++;
          const C = pts.slice(Math.max(a, i - 1), Math.min(b, j + 1) + 1).map(p => ({ x: p.x, y: p.y - 0.45, z: p.z })); if (C.length > 1) cuts.push(Object.assign(roadQuery(C, 60, 130), { own: true, flat: o.hw ? o.hw + 3.5 : 8, bl: o.hw ? 24 : 14, reach: 95, name: name + " cutting" })); i = j; }
        const over = what.includes("water") ? (o.hw ? "river" : "water") : what.includes("gorge") ? "gorge" : what.includes("road") ? "road" : "valley";
        spans.push({ hw: o.hw, R: S, pts: P, lo: lo.slice(a, b + 1), road: name, over, title: o.titles?.[over] ?? name.replace(/ Road$/, "") + " Viaduct", what, mid});
      }
      road(from, n - 1);
      TROADS.splice(0, 0, ...spans.map(s => s.R), ...cuts, ...roads);
      WORLD.roads.push(...roads); SPANS.push(...spans);
      return { name, pts, spans, roads, need, lo, y, st };
    };
    const at = nm => TROADS.find(R => R.name === nm), on = (R, x, z) => { const p = R.pts.reduce((b, p) => (Math.hypot(p.x - x, p.z - z) < Math.hypot(b.x - x, b.z - z) ? p : b)); return [p.x, p.z]; };
    SPANS.plan = [];
    const add = (name, J0, J1, a, b, mid, o) => { if (J0 && J1) SPANS.plan.push(spanRoad(name, [on(J0, ...a), ...mid, on(J1, ...b)], J0, J1, o)); };
    // Registan Road: from the ring, through the bone desert (and a giant's ribs), over Skeleton Gorge, to the Frontier Road
    add("Registan Road", RING, FRONT, [-1500, -1440], [-2620, -2620], [[-640, 20], [-420, 44], [-250, 30], [-80, 6], [DES.ga - 60, 0], [DES.ga, 0], [DES.ga + 60, 0], [250, -22], [420, -34], [600, -6]].map(([a, b]) => { const p = desW(a, b); return [p.x, p.z]; }),
      { style: "truss", titles: { gorge: "Skeleton Gorge Bridge" }, min: (x, z) => { const [a, b] = desAB(x, z); return Math.abs(b) < 60 && Math.abs(a - desGorgeA(b)) < 44 ? DES.y + 1.2 : null; } });
    // Silver Bridge Road: Northpoint's road, over the ring, over the Silver River on the great cable-stayed bridge, to Pine Ridge
    add("Silver Bridge Road", at("Northpoint airport road"), at("Pine Ridge link"), [-714, -1990], [-1300, -194], [[-800, -1900], [-900, -1760], [-965, -1600], [-1000, -1440], [-1015, -1345], [-1030, -1240], [-1075, -1040], [-1150, -800], [-1215, -520], [-1280, -330]],
      { titles: { road: "Northpoint Flyover", water: "Silver River Bridge" } });
    // Copper Flyover: from the Copper Creek link over the ring to Cedar Gap
    add("Copper Flyover Road", at("Copper Creek link"), at("Cedar Gap Road"), [1300, -1070], [2010, -560], [[1360, -960], [1500, -830], [1640, -770], [1760, -735], [1900, -660]], { titles: { road: "Copper Flyover" } });
    // Pinecrest Flyover: from the Pine Ridge link over the ring to Pinecrest Pass
    add("Pinecrest Flyover Road", at("Pine Ridge link"), at("Pinecrest Pass"), [-1420, -201], [-2025, 492], [[-1450, -60], [-1530, 90], [-1640, 210], [-1780, 300], [-1920, 380]], { titles: { road: "Pinecrest Flyover" } });
    // the Southern Crossway: from the Maplewood link east across the open country, over the ring, to Eagle Pass
    add("Southern Crossway", at("Maplewood link"), at("Eagle Pass"), [20, 1300], [1900, 760], [[260, 1270], [560, 1300], [860, 1260], [1130, 1180], [1380, 1090], [1540, 1010], [1680, 880], [1790, 800]], { titles: { road: "Crossway Flyover" } });
    // the island's rivers are cut now that every road has its height (tools/rivers); then the six-lane highway, coast to coast over all of them.
    // All this waits until the houses have their places, so none of them moves
    WORLD.laterRoads = () => { RIVERS.on = true;
    const EXP = /*HIGHWAY*/[];
    if (EXP.length) add("Island Expressway", at("Coast Road"), at("Coast Road"), EXP[0], EXP.at(-1), EXP.slice(1, -1), { hw: 12.5, water: 8, titles: { river: "Island Expressway Bridge", road: "Island Expressway Flyover" } });
    // its ramps: from where it lies on the ground to the roads it passes over
    { const X = SPANS.plan.find(q => q.name === "Island Expressway"); if (X) { const J = Object.assign(roadQuery(X.pts, 40, 60), { pts: X.pts, name: "Island Expressway" }); RIVERS.exp = J; for (const [i, q] of (/*RAMPS*/[]).entries()) { const n = SPANS.plan.length; add(`Expressway ramp ${i + 1}`, J, at(q.to), q.pts[0], q.pts.at(-1), q.pts.slice(1, -1), { titles: { road: "Expressway ramp" } }); if (SPANS.plan.length > n) RIVERS.gaps.push(q.pts[0]); } } }
    RIVERS.cross(); RIVERS.sinkAll(); WORLD.herds = WORLD.herds.filter(h => !(riverQ(h.x, h.z)?.sd < h.r)); };
  }
