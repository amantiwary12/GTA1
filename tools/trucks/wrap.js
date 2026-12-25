// the lorries on the factory's runs: a box body, or a cage body for the traders
function makeTruck(cabCol, cargoCol, label) {
  const cage = label === "HILLTOP TRADING";
  return TRUCKS.make(cage ? "stake" : "box", { cab: cabCol, body: cage ? 0x24272b : cargoCol, label, name: label ? `${label} truck` : "Truck" });
}
// tractors ("conv" the long-nose, "euro", "globe" the tall cab, "hauler" the six-wheeler), their trailers ("box", "ribbed", "tanker") and the tipper
function makeRig(cabCol, key = "conv", name = "Big rig") { return TRUCKS.make(key, { cab: cabCol, name, big: true, rig: true, camLen: 19, spec: { accel: 4.2, max: 27, brake: 11, halfW: 1.26 } }); }
function makeTrailer(col, label, kind = "box") {
  const t = TRUCKS.make(null, { trailer: kind, body: col, label, kind: "trailer", name: label ? `${label} trailer` : "Trailer", big: true, isTrailer: true });
  t.spec = { accel: 0, max: 0, rev: 0, brake: 30, steer: 0, wb: 11, halfW: 1.28 }; return t;
}
function makeDumpTruck(cabCol, bedCol = 0x1c7fb5) { const v = TRUCKS.make("dump", { cab: cabCol, body: bedCol, big: true, spec: { accel: 4.5, max: 24, brake: 11 } }); poseDumpBed(v); return v; }
const makeArmySix = () => TRUCKS.make("army", { cab: 0x4d5640, body: 0x4d5640, big: true, spec: { accel: 4.6, max: 23, brake: 12, halfW: 1.22 } });
const makeTrophy = (col = 0xf5b800) => TRUCKS.make("trophy", { cab: col, kind: "pickup", spec: { halfW: 1.05 } });
