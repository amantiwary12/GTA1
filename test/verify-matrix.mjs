// every object's world matrix must equal parent.matrixWorld x compose(position, quaternion, scale) after a rendered frame
console.warn = () => {}; const oe = console.error; console.error = () => {};
await import("./page.generated.mjs"); console.error = oe;
const T = globalThis.__T, THREE = T.THREE, frame = () => { globalThis.__advance(1000 / 60); globalThis.__loop(); };
T.WANT.peace = true; T.startPlay();
const M = new THREE.Matrix4(), W = new THREE.Matrix4();
function verify(where) {
  let bad = 0, n = 0, ex = "";
  T.scene.traverse(o => {
    if (!o.matrixAutoUpdate) return; n++;
    M.compose(o.position, o.quaternion, o.scale); W.copy(M); if (o.parent) W.premultiply(o.parent.matrixWorld);
    let e = 0; for (let i = 0; i < 16; i++) e = Math.max(e, Math.abs(W.elements[i] - o.matrixWorld.elements[i]));
    if (e > 1e-6) { bad++; if (!ex) ex = `${o.type} "${o.name}" parent ${o.parent?.type} err ${e.toExponential(2)}`; }
  });
  console.log(`${where.padEnd(12)} ${n} objects, ${bad} stale${ex ? " e.g. " + ex : ""}`);
  return bad;
}
let total = 0;
const A = T.PARL;
for (const [name, x, z] of [["site", 0, 0], ["village", 10, 350], ["maplewood", -170, 838], ["fort", 862, 40], ["parliament", A.x - 10, A.z], ["prison", -640, 650]]) {
  T.placePlayer(x, z, 0); T.keys.add("w"); for (let i = 0; i < 200; i++) { if (i % 60 === 0) T.P.camYaw += 1.2; frame(); } T.keys.clear();
  total += verify(name);
}
// driving a car (re-parented driver), then out again
const car = T.drivables.find(v => v.kind === "car" && !v.police);
T.placePlayer(car.g.position.x + 3, car.g.position.z, 0); frame(); T.enterVehicle(car); for (let i = 0; i < 90; i++) frame();
T.keys.add("w"); for (let i = 0; i < 180; i++) frame(); T.keys.clear(); total += verify("driving");
T.exitVehicle(); for (let i = 0; i < 150; i++) frame(); total += verify("got out");
console.log(total ? `FAIL ${total} stale world matrices` : "PASS every world matrix matches its position, rotation, scale and parent");
process.exit(total ? 1 : 0);
