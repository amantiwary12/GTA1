// What tools/rivers/plan.py works from:   OUTF=<world.json> CHECK=./rivers-dump.mjs PART=dump node buses-only.mjs <a page WITHOUT the rivers>
import { writeFileSync } from "node:fs";
export function busesCheck(T) { const o = {}, H = 5600, st = 25, n = 2 * H / st + 1, h = [];
  const t0 = Date.now(); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h.push(Math.round(T.terrainHeight(-H + i * st, -H + j * st) * 10)); console.log("HEIGHTS", n, Date.now() - t0);
  o.n = n; o.h = h; o.roads = T.TROADS.map(R => ({ name: R.name, hwy: !!R.hwy, world: !!R.world, own: !!R.own, closed: !!R.closed, reach: R.reach, pts: R.pts.map(p => [+p.x.toFixed(1), +p.y.toFixed(2), +p.z.toFixed(1)]) }));
  const rec = (k, f) => { try { o[k] = f(); } catch (e) { console.log("MISSING", k, e.message); } };
  rec("houses", () => (T.WORLD.allHouses ?? T.WORLD.houses).map(q => [q.x, q.z, q.r ?? 12])); rec("pads", () => T.PADS.map(p => [p.x0, p.x1, p.z0, p.z1, p.y ?? 0, p.name ?? p.key ?? ""])); rec("towns", () => T.TOWNS.map(t => [t.name, t.x, t.z]));
  rec("spans", () => T.SPANS.map(s => s.pts.map(p => [p.x, p.y, p.z]))); rec("yards", () => T.FREIGHT.YARDS.map(y => [y.x, y.z])); rec("guns", () => T.GUNSTORES.map(y => [y.x, y.z]));
  rec("misc", () => ({ volc: T.VOLC, jr: T.JR.map(p => [p.x, p.z]), mil: T.MIL_ROAD.pts.map(p => [p.x, p.z]), sea: T.SEA, far: T.FAR, shells: T.villageShells.map(s => s.box ?? s.bbox).filter(Boolean).map(b => [b.min.x, b.max.x, b.min.z, b.max.z].map(Math.round)) }));
  writeFileSync(process.env.OUTF, JSON.stringify(o)); }
