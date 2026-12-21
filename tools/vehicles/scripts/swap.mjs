import fs from "node:fs"; const F = "factory3d.html", D = "tools/vehicles/"; let s = fs.readFileSync(F, "utf8");
const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(n + " × " + a.slice(0, 90)); s = s.replace(a, () => b); };
const old = ["Tank", "Howitzer", "APC", "Jeep", "ArmyTruck", "MLRS", "SAM", "TEL", "RadarTruck", "HeavyTank", "IFV", "FlakTank"], all = [...old, "AssaultGun", "TrackedIFV", "MRAP"].map(n => "make" + n);
const MARK = "/*@@MILKIT@@*/\n";
for (const [k, n] of old.entries()) { const i = s.indexOf(`\nfunction make${n}(`), j = s.indexOf("\n}\n", i); if (i < 0 || j < 0) throw new Error(n); s = s.slice(0, i + 1) + (k ? "" : MARK) + s.slice(j + 3); }
const kit = fs.readFileSync(D + "kit.js", "utf8").trimEnd(), ground = fs.readFileSync(D + "ground.js", "utf8").trimEnd();
rep(MARK, `/* ---- the army's ground machines (MILKIT: the sources are tools/vehicles/kit.js and ground.js) ----
   Every kind and paint is built once (PROTO) from faceted armour plates with panel lines, bolts, worn paint and painted
   reflections; every other one is a copy that shares its geometry. u.run is the running gear, instanced: real track links
   round the wheels, or steering tyres (rollGear turns them by how far the machine has gone). u.fine is the small kit and
   u.crewG the crew, both only drawn close by; dressMil (from updateMil) sets the detail of each machine by distance. */
const MILKIT = (() => {
  const KITTED = [];
${kit}
${ground}
  return { KITTED, rollGear, ${all.join(", ")} };
})();
const { ${all.join(", ")} } = MILKIT;
function dressMil() {
  const cp = camera.position;
  for (const u of MILKIT.KITTED) {
    if (!u.g.visible || !u.g.parent) continue;
    const d = u.g.position.distanceTo(cp), yours = u === P.mil, near = yours || d < 55;
    if (u.fine) u.fine.visible = near;
    if (u.crewG) u.crewG.visible = d < 130 && !(yours && P.cockpit);
    if (u.run && d < 420) MILKIT.rollGear(u);
    if (u.near !== near) { u.near = near; u.ims?.forEach((im, i) => (im.geometry = u.lod[i][near ? 0 : 1])); }
    const sh = d < 160; if (u.shadowed !== sh) { u.shadowed = sh; u.ims?.forEach(im => (im.castShadow = sh)); }
    u.ims?.forEach(im => (im.visible = d < 500));
  }
}
`);
rep("    if (u.run) rollGear(u); resetUnit(u); return u;", "    if (u.run) rollGear(u); resetUnit(u); KITTED.push(u); return u;");
// the new kinds take some of the copies' places
rep("makeHowitzer(-70, -84), makeAPC(-70, -72), makeAPC(-70, -63), makeJeep(-70, -53),", "makeHowitzer(-70, -84), makeAPC(-70, -72), makeTrackedIFV(-70, -63), makeMRAP(-70, -53),");
rep("makeAPC(...at(40, -120)), makeAPC(...at(40, -108)),", "makeAssaultGun(...at(40, -120)), makeTrackedIFV(...at(40, -108)),");
rep("makeIFV(...at(-90, -126)), makeAPC(...at(-90, -114)), makeAPC(...at(-90, -103)),", "makeAssaultGun(...at(-90, -126)), makeAPC(...at(-90, -114)), makeTrackedIFV(...at(-90, -103)),");
rep("makeJeep(...at(-90, -92)), makeJeep(...at(-90, -84), MM.olive),", "makeMRAP(...at(-90, -92)), makeJeep(...at(-90, -84), MM.olive),");
{ const i = s.indexOf("\nfunction updateMil("), j = s.indexOf("\n}\n", i); s = s.slice(0, j) + "\n  dressMil();" + s.slice(j); }
fs.writeFileSync(process.argv[2], s); console.log("ok", s.length);
fs.writeFileSync(process.argv[2] + ".mjs", s.slice(s.indexOf('<script type="module">') + 22, s.lastIndexOf("</script>")));
