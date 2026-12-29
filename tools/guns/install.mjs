// Puts the guns, their hands, the effects and the pictures into a page:   node tools/guns/install.mjs <in.html> <out.html>
// Works on a page that has them already (the blocks are replaced) and on one that doesn't (the hooks go in too). Pictures: see view.mjs (PICS=1).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const rd = f => readFileSync(new URL("./" + f, import.meta.url), "utf8").replace(/\r/g, ""), [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n");
let s = raw.replace(/\r/g, "");
const pics = existsSync(new URL("./pics.json", import.meta.url)) ? rd("pics.json") : "{}";
const ARMSB = rd("kit.js") + rd("designs.js").replace("/*QUAD*/\n", () => rd("drone.js")), PIC = `/* ==== GUNPICS START ==== */\nconst GUN_PICS = ${pics};                 // (side views of every look: tools/guns/view.mjs)\n/* ==== GUNPICS END ==== */\n`, POSE = "/* ==== GUNPOSE START ==== */\n" + rd("pose.js") + "/* ==== GUNPOSE END ==== */\n", HAND = rd("hand.js"), FXB = rd("fx.js");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 110)}`); s = s.replace(a, () => b); };
const span = (a, z, b, keep = true) => { const i = s.indexOf(a), j = s.indexOf(z, i + a.length); if (i < 0 || j < 0) throw new Error("no span " + a.slice(0, 80)); s = s.slice(0, i) + b + s.slice(keep ? j : j + z.length); };
if (s.includes("/* ==== ARMS START ==== */")) for (const [n, b] of [["ARMS", ARMSB], ["GUNPICS", PIC], ["GUNPOSE", POSE], ["GUNHAND", HAND], ["GUNFX", FXB]]) span(`/* ==== ${n} START ==== */`, `/* ==== ${n} END ==== */\n`, b, false);
else {
  span("const FX_GEO = new THREE.IcosahedronGeometry(1, 1);", "/* ---- weapons hurt more than the targets.", "const milFlash = new THREE.PointLight(0xffa040, 0, 90, 1.4); scene.add(milFlash);\n" + FXB);
  span("const SHOT_GEO = ", "const bombShape", "");
  once("  else m = new THREE.Mesh(o.bomb ? bombShape : SHOT_GEO, o.bomb ? MM.black : tracerMat);\n  if (o.scale) m.scale.setScalar(o.scale);", "  else if (o.bomb && o.scale < 0.5) m = ARMS.make(\"grenade\");      // (thrown by hand)\n  else m = o.bomb ? new THREE.Mesh(bombShape, MM.black) : new THREE.Object3D();      // (a round is only its tracer: FX.draw)\n  if (o.scale) m.scale.setScalar(o.bomb && o.scale < 0.5 ? 1.15 : o.scale);");
  once("  s.fx = !!o.fx;", "  s.bomb = !!o.bomb;\n  s.fx = !!o.fx;");
  once("    if (s.trail) puff(p, 0xd8d8d8, 0.35 * (s.m.scale.x), 0.9, null, 2.4, 0.5);", `    if (s.trail) for (let k = 0; k < 3; k++) FX.smoke(_shotAt.copy(p).addScaledVector(s.vel, -dt * (k + Math.random()) / 3), null, 0.2 * s.m.scale.x, 1.1 * s.m.scale.x, 1.5 + Math.random(), 0.34, [0.62, 0.61, 0.6]);
    if (hit) {                                                    // what it landed on, and which way that faces
      const H = FX.hit; H.n.set(0, 1, 0); H.s = "dirt";
      if (hb && hit === hb.at) { H.n.copy(hitDir).negate(); H.s = ["walker", "cop", "soldier", "npc", "player", "mate", "beast"].includes(hb.b.kind) ? "flesh" : ["car", "heli", "mil"].includes(hb.b.kind) ? "metal" : "dirt"; }
      else if (rh && hit === rh.point && rh.face) { H.n.copy(rh.face.normal).transformDirection(rh.object.matrixWorld); if (H.n.dot(hitDir) > 0) H.n.negate(); H.s = "stone"; }
    }`);
  span("  for (const f of milFx) {\n", "// nearest live target roughly ahead", "  FX.update(dt);\n}\n");
  once("bang(from, 0.5, 0.12, 1400);", 'FX.muzzle(from, dir, kind === "mg" ? "rifle" : "shotgun"); FX.shot(from, "rifle");');
  once("  puff(from, 0xffd060, 0.16 + (o.boom ?? 0.45) * 0.1, 0.07, null, 1.3, 0.95);", '  FX.muzzle(from, dir, boomy ? "cannon" : "rifle"); if (!boomy) FX.shot(from, "rifle");');
  once("  puff(from, 0xffd060, 0.16, 0.06, null, 1.3, 0.95);\n", '  FX.muzzle(from, dir, "pistol"); FX.shot(from, "pistol");\n');
  once("  puff(from, g.missile ? 0xd8d8d8 : 0xffd060, g.missile ? 0.6 : 0.16, g.missile ? 0.5 : 0.06, null, 1.3, 0.95);\n  if (g.missile) boom(from.clone(), 1, false);\n", `  const gm = WPN.meshes[g.key + lookOf(g.key)], gu = gm?.userData ?? {}, fd = V(aimAt.x - from.x, aimAt.y - from.y, aimAt.z - from.z).normalize();
  if (!g.thrown) { FX.muzzle(from, fd, g.key, { quiet: gu.quiet, tint: gu.glow ?? null }); FX.shot(from, g.key, gu.quiet); }
  if (g.missile) {                                                  // the back-blast
    const tail = gu.tail && !v ? gm.localToWorld(gu.tail.clone()) : from.clone(); FX.muzzle(tail, fd.clone().negate(), "rpg");
    for (let i = 0; i < 12; i++) FX.smoke(tail, V(-fd.x * (3 + i) + Math.random() - 0.5, 0.4 + Math.random(), -fd.z * (3 + i) + Math.random() - 0.5), 0.3, 1.6 + Math.random(), 1 + Math.random(), 0.4, [0.6, 0.58, 0.55]);
  }
  kickGun(g, v ? null : gm);
`);
  once("    puff(from, z.m ? 0xd8d8d8 : 0xffd060, z.m ? 0.6 : 0.16, z.m ? 0.5 : 0.06, null, 1.3, 0.95);\n    bang(from, z.m ? 0.9 : 0.45, z.m ? 0.5 : 0.16, z.m ? 300 : 900);\n", '    if (!z.bo) { FX.muzzle(from, vel, z.m ? "rpg" : "rifle"); FX.shot(from, z.m ? "rpg" : "rifle"); }\n');
  span("// a gun in your hand (one model per weapon", "function armTo(", ARMSB + PIC + HAND);
  span("function poseGun(dt) {", "\n/* ---- firing ---- */", POSE);
  once("Y = P.camYaw, pch = P.camPitch, cp", "Y = P.camYaw, pch = P.camPitch - WPN.kv, cp");
  span("const GUN_M = {};", "function npcBody(", 'const carried = key => { const g = ARMS.make(key, key === "pistol" ? 2 : 0, true); g.scale.setScalar(1.06); g.visible = false; return g; };      // (the rifle and the pistol people carry)\n');
  span('  armTo(b.B, "Right", w(0), b.root.rotation.y);', "function poseHuman(", `  g.visible = true;
  _nG.set(at[1][0] - at[0][0], at[1][1] - at[0][1], at[1][2] - at[0][2]); if (key === "pistol" || aim) _nG.set(0, 0, 1);
  g.position.set(at[0][0] * k, at[0][1] * k + 0.035, at[0][2] * k).addScaledVector(_nG.normalize(), 0.08); g.quaternion.setFromUnitVectors(_nD.set(0, 0, 1), _nG);
  g.updateWorldMatrix(true, true); holdWith(b.B, g, b.root.rotation.y);
}
`);
  once("  const w = i => b.root.localToWorld(V(at[i][0] * k, at[i][1] * k, at[i][2] * k));\n", "");
  once("  try { renderer.render(scene, camera); } finally { for (const g of out) g.visible = true; }", `  FX.draw(); const sk = FX.shake * 0.02, cq = camera.quaternion.clone(), tk = clock.elapsedTime * 34;      // (a blast or a shot shakes the picture, never the aim)
  if (sk > 1e-4) { camera.rotateX(Math.sin(tk * 1.3) * sk); camera.rotateY(Math.sin(tk + 1) * sk * 0.8); camera.rotateZ(Math.sin(tk * 0.7 + 2) * sk); }
  try { renderer.render(scene, camera); } finally { for (const g of out) g.visible = true; camera.quaternion.copy(cq); }`);
  once("  FREIGHT.reset();\n", "  FREIGHT.reset(); FX.clear();\n");
  once("let peopleRow = [];", 'try { for (const g of GUNS) if (g.key !== "none") WPN.meshes[g.key + lookOf(g.key)] ??= gunModel(g); } catch (err) { console.warn("Guns:", err); }\nlet peopleRow = [];');
  // the panel, the shop and the wheel show the real guns
  once('wpnHud.innerHTML = vh + (guns ? `${g.icon} <b>', 'wpnHud.innerHTML = vh + (guns ? `${g.key === "none" ? g.icon : `<img src="${gunPic(g.key)}" alt="" style="display:block;height:52px;margin:0 0 4px auto;padding:2px 6px;border-radius:7px;background:rgba(225,232,240,.6)">`} <b>');
  once('<div class="row"><span>${g.icon} <b>${g.name}</b>', '<div class="row"><img src="${gunPic(g.key)}" alt="" style="width:92px;height:40px;object-fit:contain;background:rgba(255,255,255,.14);border-radius:6px"><span><b>${g.name}</b>');
  once("scale(.88)\" opacity=\"${S.own ? 1 : 0.55}\">${GUN_ART[G.key]}</g>", "scale(.88)\" opacity=\"${S.own ? 1 : 0.55}\">${G.key === \"none\" ? GUN_ART.none : `<image href=\"${gunPic(G.key)}\" x=\"-4\" y=\"0\" width=\"108\" height=\"47\"/>`}</g>");
  span("  pistol: `<g stroke=", "};\nconst wheelOk", "");
  once('<text y="60" font-size="11" fill="#7a848f">key ${KEYS.label(String(WHEEL.sel + 1))}</text>', '${g.key === "none" ? "" : `<image href="${gunPic(g.key)}" x="-72" y="-106" width="144" height="63"/>`}<text y="58" font-size="11" fill="#7a848f">key ${KEYS.label(String(WHEEL.sel + 1))}</text>${(ARMS.LOOKS[g.key]?.length ?? 0) > 1 ? `<text y="80" font-size="13" font-weight="700" fill="#b0541a">${ARMS.LOOKS[g.key][lookOf(g.key)][0]} (${lookOf(g.key) + 1}/${ARMS.LOOKS[g.key].length})</text><text y="96" font-size="10" fill="#7a848f">${KEYS.label("r")} / right-click: change</text>` : ""}');
  once('  WHEEL.el.addEventListener("pointerdown", e => { e.preventDefault(); const r = WHEEL.el.getBoundingClientRect();', '  WHEEL.el.addEventListener("contextmenu", e => e.preventDefault());\n  WHEEL.el.addEventListener("pointerdown", e => { e.preventDefault(); const r = WHEEL.el.getBoundingClientRect(); if (!document.pointerLockElement && (e.button === 2 || Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < Math.min(500, r.width * 0.92, r.height * 0.86) * 0.25)) { wheelLook(); return; }');
  once("e.stopImmediatePropagation(); if (e.button === 0) wheelToggle(false, true); }, true);", "e.stopImmediatePropagation(); if (e.button === 0) wheelToggle(false, true); else if (e.button === 2) wheelLook(); }, true);");
  once('GAME.state === "play") wheelToggle(true); else if (WHEEL.open && e.key === "Escape")', 'GAME.state === "play") wheelToggle(true); else if (WHEEL.open && e.key?.toLowerCase() === "r") { if (!e.repeat) wheelLook(); e.stopImmediatePropagation(); } else if (WHEEL.open && e.key === "Escape")');
  once("function wheelStep(d) {", "function wheelLook() { const k = GUNS[WHEEL.sel].key; changeLook(k); wheelDraw(); }\nfunction wheelStep(d) {");
  // the view through the scope: a dark ring with its turrets, a fine cross with marks and red numbers
  span("#scope{position:absolute;", "#lockOn{", "#scope{position:absolute;inset:0;display:none;pointer-events:none;z-index:6}#scope svg{position:absolute;left:50%;top:50%;width:260vmax;height:260vmax;transform:translate(-50%,-50%)}\n");
  once('const shopEl = mkEl("div", "", view, "gunShop");', `const shopEl = mkEl("div", "", view, "gunShop");
{
  const R = 100, u = "260vmax", tick = Array.from({ length: 21 }, (_, i) => i - 10).filter(i => i).map(i => { const x = i * 6, h = i % 5 ? 1.3 : 2.6; return \`<path d="M\${x} \${-h}V\${h}M\${-h} \${x}H\${h}"/>\`; }).join(""), num = [-10, -5, 5, 10].map(i => \`<text x="\${i * 6}" y="8.500">\${Math.abs(i) * 2}</text>\`).join("");
  scopeEl.innerHTML = \`<svg style="width:100%;height:100%" viewBox="-130 -130 260 260" preserveAspectRatio="xMidYMid meet"><defs><radialGradient id="scV"><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset=".93" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000"/></radialGradient><linearGradient id="scR" x2="0" y2="1"><stop offset="0" stop-color="#3a3c3f"/><stop offset=".5" stop-color="#17181a"/><stop offset="1" stop-color="#4a4d50"/></linearGradient></defs>
<path fill="#050506" fill-rule="evenodd" d="M-900 -900H900V900H-900ZM\${-R} 0A\${R} \${R} 0 1 0 \${R} 0A\${R} \${R} 0 1 0 \${-R} 0Z"/><circle r="\${R}" fill="url(#scV)"/><circle r="\${R + 7}" fill="none" stroke="url(#scR)" stroke-width="13"/><circle r="\${R + 0.6}" fill="none" stroke="#000" stroke-width="2"/><circle r="\${R + 13.500}" fill="none" stroke="#000" stroke-width="1"/>
<g stroke="#0a0a0a" stroke-width=".45" fill="none"><path d="M-100 0H-3M3 0H100M0 -100V-3M0 3V100"/>\${tick}</g><path stroke="#0a0a0a" stroke-width="2" d="M-100 0H-68M68 0H100M0 68V100M0 -100V-68"/><circle r="3.400" fill="none" stroke="#d8201a" stroke-width=".5"/><circle r=".6" fill="#ff2a20"/><g fill="#d8201a" font-size="5" font-family="system-ui,sans-serif" text-anchor="middle">\${num}</g></svg>\`;
}`);
  once("window.__game = { TRUCKS,", "window.__game = { ARMS, FX, WPN, GUNS, fireWeapon, selectWeapon, changeLook, boom, TRUCKS,");
}
// magazines, cash on bodies, the scope's reach (real.js)
if (s.includes("/* ==== GUNREAL START ==== */")) span("/* ==== GUNREAL START ==== */", "/* ==== GUNREAL END ==== */\n", rd("real.js"), false);
else {
  once("/* ---- firing ---- */\nfunction fireWeapon() {", rd("real.js") + "\n/* ---- firing ---- */\nfunction fireWeapon() {");
  once("  if (!st.own) return;\n  if (st.ammo <= 0) {", "  if (!st.own || LOOT.now || !magReady(g, st)) return;\n  if (st.ammo <= 0) {");
  once("  st.ammo--; PL.gunCool = g.rate; WPN.poseT = 1.4;", "  st.ammo--; if (st.mag > 0) st.mag--; PL.gunCool = g.rate; WPN.poseT = 1.4;");
  once("WPN.aim) ? 1 : 0) - WPN.aimK)", "WPN.aim && !(RL.key && g.scope)) ? 1 : 0) - WPN.aimK)");      // (you take your eye from the scope to reload)
  once("  poseGun(dt);\n  updateRob(dt);", "  updateScope(); updateReload(dt); updateLoot(dt);\n  kneel(); poseGun(dt); lootHand();\n  updateRob(dt);");
  once("const hk = `${WPN.cur}|${st.ammo}|", "const hk = `${WPN.cur}|${st.ammo}|${st.mag}|");
  once('<span class="am">${st.ammo}</span>`}<div class="sl', '${MAGS[g.key] ? `<span class="am${magOf(g) <= MAGS[g.key].n * 0.25 ? " low" : ""}">${magOf(g)} <small>/ ${st.ammo - magOf(g)}</small></span>` : `<span class="am">${st.ammo}</span>`}`}<div class="sl');
  once('    else if (key === "r" && !P.vehicle && !P.ride', '    else if (key === "r" && armed() && (onFootNow() || (canDriveBy() && !P.vehicle?.trailer && !P.vehicle?.dump))) startReload();\n    else if (key === "r" && !P.vehicle && !P.ride');
  once('["r", "Hitch the trailer', '["r", "Reload · hitch the trailer'); once("back to the start (on foot)", "back to the start (on foot, unarmed)");
  once('  if (lad) return { ladder: lad.L, up: lad.up, label: lad.up ? "Climb the ladder" : "Climb down the ladder" };\n', '  if (lad) return { ladder: lad.L, up: lad.up, label: lad.up ? "Climb the ladder" : "Climb down the ladder" };\n  const loot = lootInteraction(p); if (loot) return loot;\n');
  once("FREIGHT.reset(); FX.clear();\n", "FREIGHT.reset(); FX.clear(); realReset();\n");
  once("    T.near = Math.min(d, cd) < 320;", "    T.near = Math.min(d, cd) < 320 || scopeSees(T.x, T.z, 230);");
  once("    g.visible = near;\n    if (!near) continue;\n    f.t += dt;", "    g.visible = near && !strollHome(f);\n    if (!near) continue;\n    f.t += dt;");
  once("Math.abs(_np.x - pp.x) > 250 || Math.abs(_np.z - pp.z) > 250", "Math.abs(_np.x - pp.x) > scopeR(250) || Math.abs(_np.z - pp.z) > scopeR(250)");
  once("camera.position.z - VC.z) < 300;\n  animalGroup", "camera.position.z - VC.z) < 300 || scopeSees(VC.x, VC.z, 80);\n  animalGroup");
  once("distanceToSquared(camera.position) < 220 * 220;", "distanceToSquared(camera.position) < scopeR(220) ** 2;");
  once("A.near = dist < 320; A.inner", "A.near = dist < 320 || scopeSees(A.x, A.z, 120); A.inner"); once("distanceToSquared(cam) < 230 * 230;", "distanceToSquared(cam) < scopeR(230) ** 2;");
  once("R2 = HUMANS.farR ** 2, r2 = HUMANS.r ** 2;", "R2 = scopeR(HUMANS.farR) ** 2, r2 = (SCOPE.on ? 450 : HUMANS.r) ** 2;");
  once("_near.filter(f => f.seeD < r2)", "_near.filter(f => f.seeD < r2 && (!SCOPE.on || f.seeD < 400 || scopeOn(f)))");
  once("dy = p.y + _md.y * t - b.y, dz = p.z + _md.z * t - b.z;\n    if (dx * dx + dy * dy + dz * dz < b.r * b.r && t < bt)", "dy = tallY(b, p.y + _md.y * t - b.y), dz = p.z + _md.z * t - b.z;\n    if (dx * dx + dy * dy + dz * dz < b.r * b.r && t < bt)");
  once("dy = o.y + _wd.y * t - b.y, dz = o.z + _wd.z * t - b.z;\n    if (dx * dx + dy * dy + dz * dz < b.r * b.r * 1.1)", "dy = tallY(b, o.y + _wd.y * t - b.y), dz = o.z + _wd.z * t - b.z;\n    if (dx * dx + dy * dy + dz * dz < b.r * b.r * 1.1)");
  once("function cycleWeapon(d) {\n", "function cycleWeapon(d) {\n  if (SCOPE.on) { scopeZoom(d); return; }\n"); once("    fov = 9;\n", "    fov = ZOOM[SCOPE.z];\n");
  once("function crosshairPoint(maxD = 900) {", "function crosshairPoint(maxD = scopeR(900)) {");
  once("window.__game = { ARMS, FX,", "window.__game = { MAGS, RL, LOOT, SCOPE, startReload, updateWeapons, nearestInteraction, killNPC, walkers, ARMS, FX,");
}
// where a round lands (head, body, legs)
if (!s.includes("woundBy(o, kind, dmg, at, src);")) {
  once("    if (dx * dx + dy * dy + dz * dz < b.r * b.r && t < bt) { bt = t; best = b; }\n  }\n  return best", "    if (dx * dx + dy * dy + dz * dz < b.r * b.r && t < bt) { const z = zoneAt(b, p.y + _md.y * t, Math.hypot(dx, dz)); if (z === false) continue; s.zone = z; bt = t; best = b; }\n  }\n  return best");
  once("  if (dmg <= 0) return;\n  if (kind === \"mate\"", "  if (dmg <= 0) return;\n  if (src?.zone) { dmg = woundBy(o, kind, dmg, at, src); if (dmg === null) return; }\n  if (kind === \"mate\"");
}
// an officer's pistol: in both hands while there's something to aim at, else in the holster on the right hip
if (!s.includes("function hipGun(")) { const put = (x, y) => { if (s.split(x).length !== 2) throw new Error("the holster: " + x.slice(0, 60)); s = s.replace(x, () => y); };
  put("function poseHuman(H, dt) {\n", "function hipGun(b) { const k = NPC_FEMALE(b.name) ? 0.94 : 1, g = b.guns.hip ??= (() => { const m = carried(\"pistol\"); b.root.add(m); return m; })(); g.visible = true; g.position.set(-0.205 * k, 0.99 * k, 0.0); g.quaternion.setFromUnitVectors(_nD.set(0, 0, 1), _nG.set(-0.08, -1, 0.12).normalize()); }\nfunction poseHuman(H, dt) {\n");
  put('    if (f.kind === "police" && aim && WANT.level >= 2) return holdGun(b, "pistol", true);\n', '    if (f.kind === "police" && aim && WANT.level >= 2) return holdGun(b, "pistol", true);\n    if (f.kind === "police") hipGun(b);\n'); }
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("guns installed into", out, "(pictures:", (pics.length / 1024).toFixed(0), "KB)");
