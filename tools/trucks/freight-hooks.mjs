export default ({ hook, block, part, s }) => {
  block("FREIGHT", part("freight.js"), "/* ---- racing: four cars lapping the oval, two drag cars going up and down the strip ---- */\n");
  hook("  ...PARL.cars.map(([k, c, x, z, yaw]) => parkVehicle(makeStyledCar(k, c), x, z, yaw)),", "  ...FREIGHT.trailers(),\n  ...PARL.cars.map(([k, c, x, z, yaw]) => parkVehicle(makeStyledCar(k, c), x, z, yaw)),");
  hook("vehicles.forEach((v, i) => (v.prio = i));\n", "vehicles.forEach((v, i) => (v.prio = v.haul ? 200 + i : i));\n");
  hook("  for (const r of RIGS) {\n    const t = r.trailer;\n", "  for (const r of RIGS) {\n    if (FREIGHT.farTrailer(r)) continue;                       // (a haulier far away: its trailer just follows)\n    const t = r.trailer;\n");
  hook("  const bare = (x, z, h) => {\n", "  const bare = (x, z, h) => {\n    if (FREIGHT.paved(x, z)) return true;                    // (the freight yards)\n");
  hook("  updateTrailers(dt); updateDumpers(dt);", "  updateTrailers(dt); updateDumpers(dt); FREIGHT.update(dt);");
  hook("  updatePlaces(dt, time);\n", "  updatePlaces(dt, time);\n");
  if (!s().includes("FREIGHT.YARDS.map(")) { const m = s().match(/\n  MAPX\.places = \[/); if (m) hook(m[0], '\n  MAPX.places = [...FREIGHT.YARDS.map(Y => ({ x: Y.x, z: Y.z, icon: "🅿️", name: Y.name, small: true })),'); }
  const r = s().match(/\nfunction resetWorld\(\) \{\n/); if (r) hook(r[0], "\nfunction resetWorld() {\n  FREIGHT.reset();\n");
};
