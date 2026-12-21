console.warn = () => {}; const oe = console.error; console.error = () => {};
await import("./page.generated.mjs"); console.error = oe;
const T = globalThis.__T, frame = () => { globalThis.__advance(1000 / 60); globalThis.__loop(); };
T.startPlay(); for (let i = 0; i < 10; i++) frame();
let all = 0; T.scene.traverse(() => all++);
console.log("objects", all, "scene children", T.scene.children.length);
const snap = new Map(); T.scene.traverse(o => snap.set(o, [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].join()));
// run around the world: frames at several places, then which objects changed their local transform
for (const [x, z] of [[0, 0], [10, 350], [-170, 838], [862, 40], [T.PARL.x - 10, T.PARL.z], [-640, 650]]) { T.placePlayer(x, z, 0); T.keys.add("w"); for (let i = 0; i < 240; i++) frame(); T.keys.clear(); }
let moved = 0, movedWithStaticAnc = 0; const groups = new Map();
T.scene.traverse(o => { const s = snap.get(o); if (s && s !== [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].join()) moved++; });
const big = T.scene.children.map(c => { let n = 0; c.traverse(() => n++); return [n, c.type, c.name || "", c.children.length]; }).sort((a, b) => b[0] - a[0]).slice(0, 12);
console.log("moved in 1440 frames:", moved, "| new since snapshot:", (() => { let n = 0; T.scene.traverse(o => { if (!snap.has(o)) n++; }); return n; })());
console.log("biggest scene children [descendants, type, name, kids]:", JSON.stringify(big));
process.exit(0);
