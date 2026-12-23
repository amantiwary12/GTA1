// Kaala Registan, the bone desert: a round of dead land filling the map's empty north-west corner (FAR.desert). Local
// coordinates: a runs outward (north-west, the way its road goes), b across it (north-east); desAB and desW convert.
// desEdge(x, z) < 0 inside. desertLand reshapes the land: a cracked salt pan in the middle, wind-blown dunes all round,
// and Skeleton Gorge, a dry canyon the road crosses on a bridge (its two ends slope up, so you can get in and out).
const DES = { x: FAR.desert.x, z: FAR.desert.z, R: 560, blend: 170, y: 16, ga: 105, depth: 34 };
const desAB = (x, z) => { const dx = x - DES.x, dz = z - DES.z; return [-(dx + dz) * Math.SQRT1_2, (dx - dz) * Math.SQRT1_2]; };
const desW = (a, b) => ({ x: DES.x + (b - a) * Math.SQRT1_2, z: DES.z - (a + b) * Math.SQRT1_2 });
const desEdge = (x, z) => {
  const dx = x - DES.x, dz = z - DES.z; if (Math.abs(dx) > 900 || Math.abs(dz) > 900) return Infinity;
  const t = Math.atan2(dz, dx); return Math.hypot(dx, dz) - DES.R - 26 * Math.sin(t * 3 + 1) - 14 * Math.sin(t * 7 - 0.6);
};
const desGorgeA = b => DES.ga + 26 * Math.sin(b / 105) + 7 * Math.sin(b / 37 + 1) - 7 * Math.sin(1);   // the gorge's middle line, at b
const desGorge = (a, b) => {                                          // how deep the gorge is cut here (0: not at all)
  const e = 1 - smooth(190, 345, Math.abs(b)); if (e <= 0) return 0;
  const w = 1 + 0.16 * Math.sin(b / 23) + 0.1 * Math.sin(b / 9 + 2), d = Math.abs(a - desGorgeA(b)) / w;
  return DES.depth * e * (1 - smooth(13, 25, d) * 0.62 - smooth(27, 40, d) * 0.38);   // (a ledge part way up each wall)
};
function desertLand(x, z, h) {
  const e = desEdge(x, z); if (e >= DES.blend) return h;
  const [a, b] = desAB(x, z), r = Math.hypot(a, b), pan = 1 - smooth(130, 300, r + 40 * Math.sin(b / 60) * Math.sin(a / 75));
  // dunes: long crests across the wind, a gentle windward side and a steeper lee, thinning out toward the pan
  const w = a * 0.94 + b * 0.34 + 26 * Math.sin(b / 92) + 12 * Math.sin(b / 41 + a / 130), f = w / 92 - Math.floor(w / 92);
  const dune = (f < 0.7 ? smooth(0, 0.7, f) : 1 - smooth(0.7, 1, f)) * (0.55 + 0.45 * Math.sin(b / 77 + Math.floor(w / 92) * 2.1));
  const y = DES.y + dune * 11 * (1 - pan) + 1.2 * Math.sin(a / 34) * Math.sin(b / 29) * (1 - pan * 0.7) + 5 * smooth(260, 560, r);
  return h + (y - desGorge(a, b) - h) * (1 - smooth(0, DES.blend, e));
}
