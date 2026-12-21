// CPU profile of the frame loop only (not the world build): which functions cost the most, at several busy places.
// usage (after GEN_ONLY=1 node run-test.mjs): node profile-hot.mjs [frames per spot]
import { Session } from "node:inspector/promises";
console.warn = () => {};
const oe = console.error; console.error = () => {};
await import("./page.generated.mjs");
console.error = oe;
const T = globalThis.__T, N = +(process.argv[2] ?? 300), frame = () => { globalThis.__advance(1000 / 60); globalThis.__loop(); };
T.WANT.peace = true; T.startPlay();
for (let i = 0; i < 30; i++) frame();
const A = T.PARL, M = T.TOWNS[0];
const spots = {
  parliament: [A.x - 10, A.z], maplewood: [M.x, M.z + 3], fort: [862, 40], village: [10, 350], highway: [T.HWY[0].pts[40].x, T.HWY[0].pts[40].z],
};
T.MAPX.G = null; const g0 = performance.now(); T.routeTo(0, 0, A.x, A.z); const g1 = performance.now(); T.routeTo(-880, 80, 1100, -1300); const g2 = performance.now();
console.log(`road graph ${T.MAPX.G.length} nodes; first route (builds graph) ${(g1 - g0).toFixed(1)} ms, a long route ${(g2 - g1).toFixed(1)} ms`);
T.setWaypoint(A.x - 150, A.z);
const s = new Session(); s.connect(); await s.post("Profiler.enable"); await s.post("Profiler.setSamplingInterval", { interval: 200 }); await s.post("Profiler.start");
for (const [name, [x, z]] of Object.entries(spots)) {
  T.placePlayer(x, z, 0); for (let i = 0; i < 20; i++) frame();
  T.keys.clear(); T.keys.add("w");
  const a = performance.now(); for (let i = 0; i < N; i++) { if (i % 120 === 0) T.P.camYaw += 1.3; frame(); }
  T.keys.clear();
  console.log(`${name.padEnd(11)} ${((performance.now() - a) / N).toFixed(2)} ms/frame`);
}
const { profile } = await s.post("Profiler.stop");
const self = new Map(), byId = new Map(profile.nodes.map(n => [n.id, n]));
let total = 0;
profile.samples.forEach((id, i) => { const n = byId.get(id), dt = profile.timeDeltas[i] / 1000; total += dt; const c = n.callFrame, k = `${c.functionName || "(anon)"}:${c.lineNumber + 1}${/three/.test(c.url) ? " [three]" : ""}`; self.set(k, (self.get(k) ?? 0) + dt); });
console.log(`\ntop self time (of ${total.toFixed(0)} ms):`);
for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 28)) console.log(`${v.toFixed(0).padStart(6)} ms ${(100 * v / total).toFixed(1).padStart(5)}%  ${k}`);
process.exit(0);
