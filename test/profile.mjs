// temporary profiler: frame times at a few places (run run-test.mjs first to write page.generated.mjs)
console.warn = () => {};
await import("./page.generated.mjs");
const T = globalThis.__T, frame = () => { globalThis.__advance(1000 / 60); globalThis.__loop(); };
T.startPlay();
const spots = { yard: [T.jw(0, 20), T.jw(-62, -20)], shore: [T.jw(-4, 64), T.jw(-4, 140)] };
for (const [name, [s, e]] of Object.entries(spots)) {
  T.P.root.position.set(s.x, T.groundUnder(s.x, T.terrainHeight(s.x, s.z) + 3, s.z), s.z);
  T.P.camYaw = Math.atan2(-(e.x - s.x), -(e.z - s.z)); T.P.dragAt = 1e9;
  T.keys.clear(); T.keys.add("w");
  for (let k = 0; k < 8; k++) {
    const a = Date.now();
    for (let i = 0; i < 60; i++) frame();
    const l = T.jail.worldToLocal(T.P.root.position.clone());
    console.log(name, k, ((Date.now() - a) / 60).toFixed(2), "ms/frame at local", l.x.toFixed(1), l.y.toFixed(1), l.z.toFixed(1));
  }
}
process.exit(0);
