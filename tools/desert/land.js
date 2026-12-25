// Kaala Registan, the bone desert: a round of dead land filling the map's empty north-west corner (FAR.desert). Local
// coordinates: a runs outward (north-west, the way its road goes), b across it (north-east); desAB and desW convert.
// desEdge(x, z) < 0 inside. desertLand reshapes the land: a cracked salt pan in the middle, wind-blown dunes all round,
// and Skeleton Gorge, a dry canyon the road crosses on a bridge (its two ends slope up, so you can get in and out).
const DES = { x: FAR.desert.x, z: FAR.desert.z, R: 560, more: 300, blend: 170, y: 16, ga: 105, depth: 34, lake: { a: 1330, b: -180 }, court: { a: 430, b: -470 } };
const desAB = (x, z) => { const dx = x - DES.x, dz = z - DES.z; return [-(dx + dz) * Math.SQRT1_2, (dx - dz) * Math.SQRT1_2]; };
const desW = (a, b) => ({ x: DES.x + (b - a) * Math.SQRT1_2, z: DES.z - (a + b) * Math.SQRT1_2 });
// The great dune sea: a wide oval (DES.sea) reaching out north-west from there, through the snowy edge range, nearly to the Coast
// Road. It only begins past the Frontier Road (edgeD 2990), so the older land, its roads and its houses stay as they were.
DES.sea = { a: 850, ra: 950, rb: 1250 };
const desEdge = (x, z) => {
  const e = desEdge0(x, z), q = smooth(2990, 3080, edgeD(x, z)); if (q <= 0 || x > -500 || z > -500) return e;
  const [a, b] = desAB(x, z), u = (a - DES.sea.a) / DES.sea.ra, v = b / DES.sea.rb, k = Math.hypot(u, v), g = Math.hypot(u / DES.sea.ra, v / DES.sea.rb) || 1e-9, s = Math.max(-900, k * (k - 1) / g) + 30 * Math.sin(b / 130 + 1) + 16 * Math.sin(a / 61 + b / 90);
  return Math.min(e, 2000) + (Math.min(e, s) - Math.min(e, 2000)) * q;
};
const desEdge0 = (x, z) => {                                          // (the desert as far as the Frontier Road)
  const dx = x - DES.x, dz = z - DES.z; if (Math.abs(dx) > 1090 || Math.abs(dz) > 1090) return Infinity;
  const t = Math.atan2(dz, dx), off = Math.abs(Math.atan2(Math.sin(t - Math.PI / 4), Math.cos(t - Math.PI / 4)));      // (off: how far round from the side facing the ring highway, where it stops at R; everywhere else it reaches `more` further)
  return Math.hypot(dx, dz) - DES.R - DES.more * smooth(0.75, 1.5, off) - 26 * Math.sin(t * 3 + 1) - 14 * Math.sin(t * 7 - 0.6);
};
const desGorgeA = b => DES.ga + 26 * Math.sin(b / 105) + 7 * Math.sin(b / 37 + 1) - 7 * Math.sin(1);   // the gorge's middle line, at b
const desGorge = (a, b) => {                                          // how deep the gorge is cut here (0: not at all)
  const e = 1 - smooth(190, 345, Math.abs(b)); if (e <= 0) return 0;
  const w = 1 + 0.16 * Math.sin(b / 23) + 0.1 * Math.sin(b / 9 + 2), d = Math.abs(a - desGorgeA(b)) / w;
  return DES.depth * e * (1 - smooth(13, 25, d) * 0.62 - smooth(27, 40, d) * 0.38);   // (a ledge part way up each wall)
};
function desertLand(x, z, h) {
  const e = desEdge(x, z), out = smooth(3000, 3300, edgeD(x, z)), BL = DES.blend + 90 * out; if (e >= BL) return h;
  const [a, b] = desAB(x, z), r = Math.hypot(a, b), pan = 1 - smooth(130, 300, r + 40 * Math.sin(b / 60) * Math.sin(a / 75));
  // dunes: long crests across the wind, a gentle windward side and a steeper lee, thinning out toward the pan
  const w = a * 0.94 + b * 0.34 + 26 * Math.sin(b / 92) + 12 * Math.sin(b / 41 + a / 130), f = w / 92 - Math.floor(w / 92);
  const dune = (f < 0.7 ? smooth(0, 0.7, f) : 1 - smooth(0.7, 1, f)) * (0.55 + 0.45 * Math.sin(b / 77 + Math.floor(w / 92) * 2.1));
  // out in the dune sea they grow into great star dunes, with a second dry lake among them (DES.lake)
  const lake = 1 - smooth(110, 240, Math.hypot(a - DES.lake.a, b - DES.lake.b) + 30 * Math.sin(b / 47) * Math.sin(a / 58)), big = out * (1 - lake), star = Math.pow(0.5 + 0.5 * Math.sin(a / 118 + 1.4 * Math.sin(b / 210)) * Math.sin(b / 131 + 1.1 * Math.sin(a / 190)), 1.6);
  let y = DES.y + dune * (11 * (1 - pan) * (1 - lake) + 5 * big) + 38 * star * big + 1.2 * Math.sin(a / 34) * Math.sin(b / 29) * (1 - pan * 0.7) + 5 * smooth(260, 560, r);
  y += (DES.y + 11 - y) * (1 - smooth(54, 104, Math.hypot(a - DES.court.a, b - DES.court.b)));      // (a level mound under the Bone King's court)
  return h + (y - desGorge(a, b) - h) * (1 - smooth(0, BL, e));
}
