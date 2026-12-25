export default ({ hook, block, part }) => {
  block("DAILY", part("daily.js"), "function updateDriving(dt) {\n");
  hook("    const [tx, tz] = f.path[f.wp % f.path.length], dx", "    if (DAILY.step(f, dt, onFoot)) continue;           // (their own day: home, work, shop, home, bed)\n    const [tx, tz] = f.path[f.wp % f.path.length], dx");
  hook("Math.abs(src.y - d.world.y) < 2.5 ? 1 : 0;\n    d.t += Math.sign", "Math.abs(src.y - d.world.y) < 2.5 || (d.world && TOWNS.some(T => T.near) && DAILY.atDoor(d.world.x, d.world.z)) ? 1 : 0;\n    d.t += Math.sign");
  // where the beds stand, noted as a house is furnished (also in tools/houses/kit.js)
  hook("    bed: (x, z, d, W2 = 0.8, c = pick(FAB)) => { at(x, z, d); const wd", "    bed: (x, z, d, W2 = 0.8, c = pick(FAB)) => { at(x, z, d); (WORLD.beds ??= []).push({ x, z, d, w: W2, y: BY }); const wd");
  hook("    if (h.look) { LOOK[h.look].f(); dress(h); } else FIT[h.kind]?.();\n", "    WORLD.beds = []; if (h.look) { LOOK[h.look].f(); dress(h); } else FIT[h.kind]?.(); h.beds = WORLD.beds;\n");
};
