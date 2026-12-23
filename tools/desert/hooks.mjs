// the small changes elsewhere in the page (each is made once: `hook` skips it when its first text is there already)
export default ({ hook, block }) => {
  hook("  desert: { x: -2080", "  camp: { x: -2400, z: -300, r0: 480, r1: 880 },                     // Camp Ironclad\n",
    "  camp: { x: -2400, z: -300, r0: 480, r1: 880 },                     // Camp Ironclad\n  desert: { x: -2080, z: -2060, r0: 600, r1: 900 },                  // Kaala Registan, the bone desert\n");
  hook("h = desertLand(x, z, h);", "  if (TOWNS_ON) {                                        // the town roads (cut and bed",
    "  if (x < -1180 && z < -1160) h = desertLand(x, z, h);   // the bone desert (the roads carve over it)\n  if (TOWNS_ON) {                                        // the town roads (cut and bed");
  hook("const SPANS = [];", "const XWAY = { on: false };", "const SPANS = [];                      // the bridges and flyovers of the newer roads (planned by spanRoad, built with the far land)\nconst XWAY = { on: false };");
  hook("|| desEdge(x, z) < 40 + r) return false;", "    if (baseEdge(x, z) < 60 + r || MIL_ROAD.at(x, z).d < 20 + r || padEdge(x, z) < 35 + r) return false;",
    "    if (baseEdge(x, z) < 60 + r || MIL_ROAD.at(x, z).d < 20 + r || padEdge(x, z) < 35 + r || desEdge(x, z) < 40 + r) return false;");
  hook("cSandD = new", "        cAsh = new THREE.Color(0x5e5852),", "        cSandD = new THREE.Color(0xc79a62), cSandR = new THREE.Color(0xa8693c), cPan = new THREE.Color(0xcdbb9a), cGorge = new THREE.Color(0x8a4f30),\n        cAsh = new THREE.Color(0x5e5852),");
  hook("the bone desert: ochre dunes", "    { const rq = riverQ(x, z); if (rq && rq.sd < 16) { c.lerp(cBed",
    `    if (x < -1180 && z < -1160) { const e = desEdge(x, z); if (e < DES.blend) {      // the bone desert: ochre dunes, a pale salt pan in the middle, banded red rock down the gorge
      const [a, b] = desAB(x, z), k = 1 - smooth(-30, DES.blend * 0.85, e + 40 * (vn(x * 0.03, z * 0.03) - 0.5)), cut = desGorge(a, b);
      const s = [cSandD.r, cSandD.g, cSandD.b], m = (t, q) => { s[0] += (t.r - s[0]) * q; s[1] += (t.g - s[1]) * q; s[2] += (t.b - s[2]) * q; };
      m(cSandR, 0.6 * smooth(0.4, 0.8, vn(x * 0.014 + 5, z * 0.014))); m(cPan, 0.85 * (1 - smooth(110, 270, Math.hypot(a, b) + 60 * (vn(x * 0.02, z * 0.02) - 0.5)))); m(cGorge, smooth(1, 9, cut) * (0.75 + 0.25 * Math.sin(h * 1.7)));
      c.r += (s[0] - c.r) * k; c.g += (s[1] - c.g) * k; c.b += (s[2] - c.b) * k; } }
    { const rq = riverQ(x, z); if (rq && rq.sd < 16) { c.lerp(cBed`);
  hook("|| desEdge(x, z) < 30) return false;                                             // the annex", "    if (padEdge(x, z) < 30) return false;                                             // the annex", "    if (padEdge(x, z) < 30 || desEdge(x, z) < 30) return false;                                             // the annex");
  hook("|| desEdge(x, z) < 20\n      || RIDGE", "padEdge(x, z) < 25\n      || RIDGE", "padEdge(x, z) < 25 || desEdge(x, z) < 20\n      || RIDGE");
  hook("padEdge(x, z) < 2 || baseEdge(x, z) < 2 || desEdge(x, z) < 60)", "padEdge(x, z) < 2 || baseEdge(x, z) < 2)", "padEdge(x, z) < 2 || baseEdge(x, z) < 2 || desEdge(x, z) < 60)");
  hook("    if (R.short) { continue; }", "    for (const i of R.closed ? [] : [5, R.pts.length - 6]) {\n", "    if (R.short) { continue; }                                   // (between two bridges: no room for name boards)\n    for (const i of R.closed ? [] : [5, R.pts.length - 6]) {\n");
  hook("(R.span ?? R.name).toUpperCase()", '"⛰️ ") + R.name.toUpperCase()', '"⛰️ ") + (R.span ?? R.name).toUpperCase()');
  block("SPANS BUILD", "spans-build.js", "mergeStatic(statics);   // hundreds of road", true);
  block("DESERT", "desert.js", "mergeStatic(statics);   // hundreds of road", true);
  hook("  updateDesert(dt, time);", "  WORLD.updateHomes?.(dt);\n", "  WORLD.updateHomes?.(dt);\n  updateDesert(dt, time);\n");
  hook("  desertBodies(_bodies);", "  netBodies(_bodies); ", "  desertBodies(_bodies);                                       // (the Restless, in the bone desert)\n  netBodies(_bodies); ");
  hook('if (kind === "skel")', '  if (kind === "beast") { beastHurt(dmg); return; }\n', '  if (kind === "beast") { beastHurt(dmg); return; }\n  if (kind === "skel") { desertHit(o, dmg); return; }\n');
  hook('name: "Kaala Registan', '    { x: HIDE.x, z: HIDE.face - 12, icon: "🔑", name: "Your hideout" },\n', '    { x: HIDE.x, z: HIDE.face - 12, icon: "🔑", name: "Your hideout" },\n    { x: DES.x, z: DES.z, icon: "☠️", name: "Kaala Registan (the bone desert)" },\n    ...SPANS.filter(s => s.over !== "valley").map(s => ({ x: s.pts[s.mid].x, z: s.pts[s.mid].z, icon: "🌉", name: s.title, small: true })),\n');
  hook('() => cab("registan")', '    ["Take me to the Grand Parliament ($40)", () => cab("parl")],\n', '    ["Take me to the Grand Parliament ($40)", () => cab("parl")],\n    ["Take me to Kaala Registan ($40)", () => cab("registan")],\n');
  hook("GOTO.registan = ", "GOTO.hideout = () => goToSpot(", `GOTO.registan = () => { const p = SPANS.plan[0].pts, i = p.findIndex(q => desEdge(q.x, q.z) < 30), a = p[i], b = p[i + 1], yaw = Math.atan2(b.x - a.x, b.z - a.z), s = Math.cos(yaw), c = -Math.sin(yaw);
  goToSpot({ cam: [V(a.x + 90, a.y + 60, a.z + 90), V(DES.x, DES.y, DES.z)], heli: [a.x - s * 2, a.z - c * 2, yaw, 30], car: [a.x - s * 2, a.z - c * 2, yaw], foot: [a.x - s * 5.6, a.z - c * 5.6, yaw], msg: "☠️ The cab stops here. The driver won't go any further in." }); };
GOTO.hideout = () => goToSpot(`);
  hook("  desertReset();", "  questReset(); huntReset();\n", "  questReset(); huntReset();\n  desertReset();\n");
  // the strip of ground along the far roads runs out in a gentle bank (it ended in a step that showed as a dark line)
  hook("for (let k = 0; k < N; k++) { const v = run[k][c], u =", "for (let k = 0; k < N; k++) { const v = run[k][c]; pos.push(v[0], v[1] - 1.6, v[2]); col.push(v[3], v[4], v[5]); }",
    "for (let k = 0; k < N; k++) { const v = run[k][c], u = run[k][c ? c - 1 : 1], l = Math.hypot(v[0] - u[0], v[2] - u[2]) || 1, x = v[0] + (v[0] - u[0]) / l * 11, z = v[2] + (v[2] - u[2]) / l * 11, h = terrainHeight(x, z); pos.push(x, h - 0.25, z); col.push(...terrainColour(x, z, h)); }");
  hook("c ? idx.push(a, b, e, e, b, f)", "e = base + k, f = e + 1; idx.push(a, e, b, b, e, f, a, b, e, b, f, e); } }\n        const g",
    "e = base + k, f = e + 1; c ? idx.push(a, b, e, e, b, f) : idx.push(e, f, a, a, f, b); } }\n        const g");
  hook("window.__game = { DES, SPANS,", "window.__game = { heli,", "window.__game = { DES, SPANS, terrainHeight, desW, updateDesert, heli,");
};
