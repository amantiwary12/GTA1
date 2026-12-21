// node tools/vehicles/scripts/swap-air.mjs <in.html> <out.html>: puts heli.js and jets.js into the game (run once, from the project folder)
import fs from "node:fs"; const [src, out] = process.argv.slice(2), D = "tools/vehicles/"; let s = fs.readFileSync(src, "utf8");
const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(n + " x " + a.slice(0, 90)); s = s.replace(a, () => b); };
const old = ["Fighter", "Bomber", "Cargo", "Drone", "AttackHeli", "Chinook", "Gunship", "Interceptor", "StrikeJet"], names = [...old, "LightAttack", "LittleBird", "Utility", "PatrolHeli", "Tiltrotor", "Prop", "Floatplane", "Teardrop", "Airliner"].map(n => "make" + n);
for (const n of [...old, "Plane"]) { const i = s.indexOf(`\nfunction make${n}(`), j = s.indexOf("\n}\n", i); if (i < 0 || j < 0) throw new Error(n); s = s.slice(0, i + 1) + (n === "Plane" ? "const makePlane = (kind, u0, v0, yaw, liv = LIVERY[0]) => makeAirliner(kind, u0, v0, yaw, Math.max(0, LIVERY.indexOf(liv)));   // (built in MILKIT)\n" : "") + s.slice(j + 3); }
rep("  return { KITTED, rollGear, makeTank,", fs.readFileSync(D + "heli.js", "utf8") + fs.readFileSync(D + "jets.js", "utf8") + `  return { KITTED, rollGear, ${names.join(", ")}, makeTank,`);
rep("const { makeTank, makeHowitzer,", `const { ${names.join(", ")}, makeTank, makeHowitzer,`);
rep("for (const k of Object.keys(P0)) if (!BASEK.has(k))", "for (const k of P0.keys0) if (!BASEK.has(k))"); rep("PROTO.set(key, u);\n    } else {", "u.keys0 = Object.keys(u); PROTO.set(key, u);\n    } else {");
rep("function dressMil() {\n  const cp = camera.position;", `// an aircraft's moving parts: rotor blur, the canopy (open when parked near you, gone in the cockpit view), the tiltrotor's
// engines (u.nac, forward with speed), the airlifter's nose and ramp (u.visor, u.ramp: open while it's parked)
function dressAir(u, d, yours, busy) {
  const on = yours || busy, ease = (o, a, k = 0.05) => (o.rotation.x += (a - o.rotation.x) * k);
  if (u.discs) { const v = busy || (u.type === "heli" ? u.lift > 0.3 : yours); for (const q of u.discs) q.visible = v; }
  if (u.crewG) u.crewG.visible = on && d < 160 && !(yours && P.cockpit);
  if (u.lid) { u.lid.visible = !(yours && P.cockpit); if (u.lidA) ease(u.lid, !on && d < 60 ? -u.lidA : 0); }
  if (u.nac) for (const n of u.nac) ease(n, (yours ? Math.max(0, Math.min(1, (u.speed - 8) / 45)) : busy ? 1 : 0) * 1.52, 0.04);
  if (u.visor) { ease(u.visor, on ? 0 : -1.3); ease(u.ramp, on ? -1.5 : 0.42); }
}
function dressMil() {
  const cp = camera.position, flying = new Set(milFlights.map(f => f.u));`);
rep("near = yours || d < 55;", "near = yours || d < (u.type === \"ground\" ? 55 : 80);");
rep("if (u.crewG) u.crewG.visible = d < 130 && !(yours && P.cockpit);", "if (u.type === \"ground\") { if (u.crewG) u.crewG.visible = d < 130 && !(yours && P.cockpit); } else if (d < 700) dressAir(u, d, yours, flying.has(u) || !!u.army);");
rep("  // the airports' civil planes\n", `  tucano:     { accel: 10, max: 78, stall: 24, vr: 29, pitch: 0.95, roll: 2.4, turn: 1.0 },
  warbird:    { accel: 11, max: 85, stall: 25, vr: 30, pitch: 0.95, roll: 2.3, turn: 1.0 },
  biplane:    { accel: 8,  max: 52, stall: 17, vr: 21, pitch: 1.0,  roll: 2.2, turn: 1.1 },
  floatplane: { accel: 7,  max: 60, stall: 22, vr: 26, pitch: 0.6,  roll: 1.2, turn: 0.65 },
  teardrop:   { accel: 8,  max: 80, stall: 28, vr: 34, pitch: 0.45, roll: 1.0, turn: 0.5 },
  // the airports' civil planes\n`);
rep("makeAttackHeli(-8, -125),", "makeLightAttack(-8, -125),");
rep("[190, makeGunship], [240, makeAttackHeli]", "[190, makeUtility], [240, (a, b) => makeChinook(a, b, Math.PI / 2, true)]");
rep("[-195, makeAttackHeli], [-155, makeGunship]", "[-195, makeLittleBird], [-155, makePatrolHeli]");
rep("park(\"bizjet\", 125, 82, 0, 4);\n", `park("bizjet", 125, 82, 0, 4);
    // the display line: the special and vintage aircraft (airport security looks after them, like the civil planes)
    for (const [mk, x, z] of [[(...a) => makeProp("tucano", ...a), 45, 24], [(...a) => makeProp("warbird", ...a), 60, 24], [(...a) => makeProp("biplane", ...a), 75, 24], [makeFloatplane, 97, 26], [makeTiltrotor, 121, 26], [(...a) => makeUtility(...a, true), 145, 26], [makeTeardrop, 185, 28]]) {
      const w = A.toW(x, z), u = mk(w.x - BASE.x, w.z - BASE.z, A.rot + Math.PI); Object.assign(u, { civil: true, airport: A }); u.fuseR ??= 1.2; milUnits.push(u);
    }\n`);
fs.writeFileSync(out, s); fs.writeFileSync(out + ".check.mjs", s.slice(s.indexOf('<script type="module">') + 22, s.lastIndexOf("</script>"))); console.log("ok", s.length);
