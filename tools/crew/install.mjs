// The machine guns, roof guns and team seats:   node tools/crew/install.mjs <in.html> <out.html>      (after tools/guns, before touch; safe to repeat)
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n"); let s = raw.replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 110)}`); s = s.replace(a, () => b); }, hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
{ const A = "/* ==== CREW START ====", Z = "/* ==== CREW END ==== */\n", code = readFileSync(new URL("./crew.js", import.meta.url), "utf8").replace(/\r/g, ""), i = s.indexOf(A); if (i >= 0) s = s.slice(0, i) + code + s.slice(s.indexOf(Z) + Z.length); else once("/* ==== GRAPHICS START", code + "/* ==== GRAPHICS START"); }
// the hand-held machine gun: the ninth weapon
hook('key: "mg", name', "price: 1500, ammoPrice: 600, pack: 10 },\n];", 'price: 1500, ammoPrice: 600, pack: 10 },\n  { key: "mg", name: "Machine gun", icon: "🔫", auto: true, rate: 0.085, speed: 420, spread: 0.022, pow: 0.075, boom: 0.5, life: 1.8, len: 1.05, price: 7000, ammoPrice: 400, pack: 200 },\n];');
hook("order: [1, 2, 3, 8,", "order: [1, 2, 3, 5, 0, 4, 6, 7]", "order: [1, 2, 3, 8, 5, 0, 4, 6, 7]");
hook("(Math.PI * 2) + 1) * 9) % 9", "(Math.PI * 2) + 1) * 8) % 8", "(Math.PI * 2) + 1) * 9) % 9"); hook("k = (k + d + 9) % 9", "k = (k + d + 8) % 8", "k = (k + d + 9) % 9"); hook("h = Math.PI / 9, own", "h = Math.PI / 8, own", "h = Math.PI / 9, own"); hook("a = k * Math.PI / 4.5,", "a = k * Math.PI / 4,", "a = k * Math.PI / 4.5,");
hook('key <= "9" && (onFootNow()', 'key <= "8" && (onFootNow()', 'key <= "9" && (onFootNow()'); s = s.replace("weapons are kept on keys 1-8", "weapons are kept on keys 1-9").replace('["1 – 8", "Fists, pistol, SMG, rifle, shotgun, sniper', '["1 – 9", "(9 is the machine gun) Fists, pistol, SMG, rifle, shotgun, sniper');
const dbg = s.match(/window\.__game = \{ (CREW, )?/)?.[0].replace('CREW, ', '') ?? '';
// two gun cars in the car park
hook("roofGun: true", "  ...PARL.cars.map(([k, c, x, z, yaw]) => parkVehicle(makeStyledCar(k, c), x, z, yaw)),       // the Grand Parliament's motorcade\n", "  ...PARL.cars.map(([k, c, x, z, yaw]) => parkVehicle(makeStyledCar(k, c), x, z, yaw)),       // the Grand Parliament's motorcade\n  Object.assign(parkVehicle(Object.assign(makeStyledCar(\"offroad\", 0x4d5238), { name: \"Gun jeep\" }), 48, 31.7, 0), { roofGun: true }), Object.assign(parkVehicle(Object.assign(makePickup(0x8a7a58), { name: \"Gun pickup\" }), 51, 32.3, Math.PI), { roofGun: true }),\n");
// seats
hook("return CREW.man(v)", "function enterRide(v, i = 1) {\n", "function enterRide(v, i = 1) {\n  if (i === CREW.GS) return CREW.man(v); if (!CREW.isCar(v)) return CREW.board(v, i);\n");
hook("if (CREW.air()) { CREW.leave(true)", "  const v = P.ride; if (!v) return;\n  unseatDriver();\n", "  const v = P.ride; if (!v) return;\n  if (CREW.air()) { CREW.leave(true); return; } if (CREW.on() && P.bones) openHands(P.bones);\n  unseatDriver();\n");
hook("CREW.nextSeat(); return;", "  const v = P.ride; if (!v) return;\n  const n = seatCount(v);\n", "  const v = P.ride; if (!v) return;\n  CREW.nextSeat(); return;\n  const n = seatCount(v);\n");
hook("CREW.rideAir()", "function updateRide() {\n  const v = P.ride;\n", "function updateRide() {\n  const v = P.ride;\n  if (CREW.air()) { CREW.rideAir(); return; }\n");
hook("CREW.candidate(p", "      if (d < bd) { bd = d; best = v; rideSeat = i; }\n    }\n  }\n  return best;\n", "      if (d < bd) { bd = d; best = v; rideSeat = i; }\n    }\n  }\n  return CREW.candidate(p, best, bd);\n");
hook("if (CREW.air()) { CREW.leave(); return; }", "  if (P.ride) { exitRide(); return; }\n  const v = rideCandidate();", "  if (CREW.air()) { CREW.leave(); return; }\n  if (P.ride) { exitRide(); return; }\n  const v = rideCandidate();");
hook("CREW.takeOver()", "  if (P.ride) { const v = P.ride, empty = ", "  if (CREW.air()) { CREW.takeOver(); return; }\n  if (P.ride) { const v = P.ride, empty = ");
hook('"Man the machine gun on the"', "Ride in the ${rc.name}`", '${rideSeat === CREW.GS ? "Man the machine gun on the" : "Ride in the"} ${rc.name ?? "helicopter"}`');
hook('key === "c" && CREW.air()', '    else if (key === "c" && (P.vehicle || P.heli || P.mil)) toggleCockpit();', '    else if (key === "c" && CREW.air()) CREW.view();\n    else if (key === "c" && (P.vehicle || P.heli || P.mil)) toggleCockpit();');
// aiming, the camera, the frame
hook("&& CREW.shoot()", "const canDriveBy = () => !!(P.vehicle || P.ride) &&", "const canDriveBy = () => !!(P.vehicle || P.ride) && CREW.shoot() &&");
hook("canDriveBy() || CREW.on() ?", "  const v = canDriveBy() ? (P.vehicle || P.ride) : null;\n  const minT", "  const v = canDriveBy() || CREW.on() ? (P.vehicle || P.ride) : null;\n  const minT");
hook("(armedView() || CREW.on() ||", "!SHOPUI.open && (armedView() ||", "!SHOPUI.open && (armedView() || CREW.on() ||");
if (!s.includes("(armedView() || CREW.on()) ? -1.1")) s = s.replaceAll("armedView() ? -1.1", "(armedView() || CREW.on()) ? -1.1");
hook("if (CREW.camOn(dt)) return;", "  if (armedView()) { aimCamera(dt); return; }\n  restoreFov();\n", "  if (armedView()) { aimCamera(dt); return; }\n  restoreFov(); if (CREW.camOn(dt)) return;\n");
hook("CREW.update(dt)", "\n  updateNet(dt);", "\n  updateNet(dt); CREW.update(dt);");
hook("CREW.reset();", "\nfunction resetWorld() {\n", "\nfunction resetWorld() {\n  CREW.reset();\n");
// the shop
hook("CREW.buy()", '    if (kind === "armor") {', '    if (kind === "roof") CREW.buy(); else if (kind === "armor") {'); hook("${CREW.shopRow()}", "weapons are kept on keys 1-9</div>${rows}", "weapons are kept on keys 1-9</div>${rows}${CREW.shopRow()}");
// online
hook("CREW.sync(m, c, o)", '    if (c.r[0] === "p") { if (drivables', '    if (CREW.sync(m, c, o)) continue;\n    if (c.r[0] === "p") { if (drivables'); hook("[Math.min(15, Math.max(1, c.r[2]", "[Math.min(3, Math.max(1, c.r[2]", "[Math.min(15, Math.max(1, c.r[2]");
hook("P.vehicle.mg ?", 'return { r: ["d", drivables.indexOf(P.vehicle)],', 'return { r: P.vehicle.mg ? ["d", drivables.indexOf(P.vehicle), 1] : ["d", drivables.indexOf(P.vehicle)],'); hook("return CREW.state();", '  if (P.ride) return { r: ["p",', '  if (CREW.on() || CREW.air()) return CREW.state();\n  if (P.ride) return { r: ["p",');
hook('{ CREW, ', dbg, dbg.replace('{ ', '{ CREW, '));
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("machine guns and team seats installed into", out);
