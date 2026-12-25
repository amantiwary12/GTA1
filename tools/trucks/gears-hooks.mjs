export default ({ hook, block, part, s }) => {
  block("GEARS", part("gears.js"), "function updateDriving(dt) {\n");
  // driving: the pull depends on the gearbox
  hook("    const hurt = 1 - 0.45 * (v.damage ?? 0);  ", "    const pull = GEARS.update(v, dt, thr, brk);                 // (the gearbox: less pull while it changes up)\n    const hurt = 1 - 0.45 * (v.damage ?? 0);  ");
  hook("if (thr && d.speed > -0.5) d.speed += s.accel * hurt * (boost", "if (thr && d.speed > -0.5) d.speed += s.accel * pull * hurt * (boost");
  // the right hand leaves the wheel for the lever
  hook("  _upv.set(0, 1, 0).transformDirection(v.g.matrixWorld);\n  const sc = driver.g.scale.x, A = driver.len.upper * sc", "  if (v.gb && !v.pilot && v.kind !== \"bike\") { const i = v.eye.x > 0 ? 0 : 1; grips[i] = GEARS.hand(v, grips[i]); }\n  _upv.set(0, 1, 0).transformDirection(v.g.matrixWorld);\n  const sc = driver.g.scale.x, A = driver.len.upper * sc");
  // the dials
  const G = 'gear = sp < -0.3 ? "R" : Math.abs(sp) < 0.3 ? "N" : "D";';
  if (s().includes(G)) { hook("  const sp = v.drive?.speed ?? 0, kmh = Math.round(Math.abs(sp) * 3.6), " + G + "\n  const dmg = Math.round((v.damage ?? 0) * 100), trip = (P.trip", "  const sp = v.drive?.speed ?? 0, kmh = Math.round(Math.abs(sp) * 3.6), gear = GEARS.text(v), rk = Math.min(1, (v.gb?.rpm ?? 0) / GEARS.boxOf(v).red), rs = Math.round(rk * 24);\n  const dmg = Math.round((v.damage ?? 0) * 100), trip = (P.trip");
    hook(G + "\n  const dmg = Math.round((v.damage ?? 0) * 100), trip = P.vehicle === v", "gear = GEARS.text(v), redK = GEARS.boxOf(v).red / 1000;\n  const dmg = Math.round((v.damage ?? 0) * 100), trip = P.vehicle === v"); }
  hook("key = `${v.name}|${kmh}|${gear}|${fmtOdo", "key = `${v.name}|${kmh}|${gear}|${rs}|${fmtOdo");
  hook('  c.font = "bold 30px Segoe UI, Arial"; c.fillStyle = gear === "R"', '  for (let i = 0; i < 24; i++) { c.fillStyle = i < rs ? (i > 20 ? "#ff5a4a" : i > 16 ? "#f0c030" : "#4fd17a") : "#2a3542"; c.fillRect(cx - 60 + i * 5, cy + 106, 3.4, 9); }      // (the revs)\n  c.font = "bold 30px Segoe UI, Arial"; c.fillStyle = gear === "R"');
  hook("key = `${kmh}|${gear}|${v.lightsOn}|${v.drive?.braking}|${lastClock}", "key = `${kmh}|${gear}|${Math.round((v.gb?.rpm ?? 800) / 60)}|${v.lightsOn}|${v.drive?.braking}|${lastClock}");
  const old = s().match(/  const f = kmh \/ max, gearN = 6, [^\n]*\n/)?.[0]; if (old) hook(old, "  const rTop = Math.ceil(redK * 1.18), rev = (v.gb?.rpm ?? 800) / 1000;\n");
  hook("dial(121, 124, 8, 0.5, 2, rev, 0.81,", "dial(121, 124, rTop, rTop > 5 ? 0.5 : 0.25, rTop > 5 ? 2 : 4, rev, redK / rTop,");
  hook("ctx.fillText(gear === \"D\" ? String(gf + 1) : gear, 121, 120);", "ctx.fillText(gear, 121, 120);");
  // the engine's note
  hook("  const f = (34 + inGear * 7 + gear * 6 + (thr ? 10 : 0)) * pitch;", "  const f = v?.gb ? GEARS.note(v) : (34 + inGear * 7 + gear * 6 + (thr ? 10 : 0)) * pitch;");
  hook("  audio.engine.gain.setTargetAtTime(v ? (thr ? 0.09 : 0.05) : 0, t, 0.15);", "  audio.engine.gain.setTargetAtTime(v ? (thr && !(v.gb?.t > 0) ? 0.09 : 0.05) : 0, t, v?.gb?.t > 0 ? 0.04 : 0.15);");
};
