// Phones and tablets: a small world in memory, touch controls:   node tools/touch/install.mjs <in.html> <out.html>
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n");
let s = raw.replace(/\r/g, "");
const file = n => readFileSync(new URL("./" + n, import.meta.url), "utf8").replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const block = (name, f, anchor, before) => { const A = `/* ==== ${name} START ====`, Z = `/* ==== ${name} END ==== */\n`, code = file(f), i = s.indexOf(A); if (i >= 0) { const a = s.lastIndexOf("\n", i) + 1; s = s.slice(0, a) + code + s.slice(s.indexOf(Z, i) + Z.length); } else once(anchor, before ? code + anchor : anchor + code); };
block("PACK", "pack.js", "function mergeStatic(root, userData = {}) {", true);
// ---- houses: typed lists, corners shared ----
hook('u: new Grow(), k: a }', "(S = CH[a] ??= { p: [], n: [], c: [], u: [], k: a })", '(S = CH[a] ??= { p: new Grow(), n: new Grow("n"), c: new Grow("c"), u: new Grow(), k: a })');
hook("visual(packed({ position: [t.p, 3]", `const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(t.p, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(t.n, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(t.c, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(t.u, 2)); geo.computeBoundingSphere();
    if (t.k === "all") { geo.setAttribute("hUv", new THREE.Float32BufferAttribute(t.u, 3)); geo.deleteAttribute("uv"); }`, `const geo = visual(packed({ position: [t.p, 3], normal: [t.n, 3], color: [t.c, 3], [t.k === "all" ? "hUv" : "uv"]: [t.u, t.k === "all" ? 3 : 2] })); geo.computeBoundingSphere();`);
hook("chunks.clear(); CH = S = null;", `m.name = "worldHouses"; scene.add(m); WORLD.cull.push(m); }\n`, `m.name = "worldHouses"; scene.add(m); WORLD.cull.push(m); }\n  chunks.clear(); CH = S = null;\n`);
// ---- signs: as sharp as their size needs, one picture for equal ones ----
hook("const SIGNS = new Map();", "function makeSign(text, w, h = 1.4, bg = \"#1d2b3a\", fg = \"#ffffff\") {\n", "const SIGNS = new Map();\nfunction makeSign(text, w, h = 1.4, bg = \"#1d2b3a\", fg = \"#ffffff\") {\n  const key = [text, (h / w).toFixed(3), bg, fg].join(\"|\"), px = Math.min(1024, Math.max(HANDHELD ? 128 : 256, 2 ** Math.round(Math.log2(w * (HANDHELD ? 45 : 90))))), had = SIGNS.get(key); if (had && had.image.width >= px) return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: had, roughness: 0.6 }));\n");
hook("cv.width = px;", "cv.width = 1024; cv.height = Math.max(64, Math.round(1024 * h / w));", "cv.width = px; cv.height = Math.max(16, Math.round(px * h / w));");
hook("SIGNS.set(key, tex);", "  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;\n  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex,", "  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; SIGNS.set(key, tex);\n  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex,");
hook("fs -= Math.max(0.5,", "{ fs -= 2; font(); }", "{ fs -= Math.max(0.5, cv.width / 512); font(); }");
// ---- once the world stands ----
hook("slimWorld(drivables.map(", "    const far = WORLD.cull.filter(o => !o.visible), pv = P.root.visible;", "    slimWorld(drivables.map(v => v.g));\n    const far = WORLD.cull.filter(o => !o.visible), pv = P.root.visible;");
hook("m.geometry = dentCopy(m.geometry);", "      m.geometry = m.geometry.clone();\n      m.userData.dentOrig = {", "      m.geometry = dentCopy(m.geometry);\n      m.userData.dentOrig = {");
// ---- one live dial for the vehicle you drive; the others share pictures of a dial at rest (it was a picture each: 264 of them) ----
hook("function dialPic(", "function dashGauge(v) {\n", `const DIAL = { rest: new Map(), live: null, on: null };
function dialPic(k = 1) { const cv = document.createElement("canvas"); cv.width = 512 * k; cv.height = 256 * k; const tex = new THREE.CanvasTexture(cv), ctx = cv.getContext("2d"); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; if (k !== 1) ctx.scale(k, k); return { tex, ctx }; }
function dashGauge(v) {
`);
hook("map: DIAL.blank ??=", `  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const w = v.gaugeW ??`, `  const w = v.gaugeW ??`); 
hook("map: DIAL.blank ??=", "new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));\n  let p;\n  if (v.gaugePos)", "new THREE.MeshBasicMaterial({ map: DIAL.blank ??= dialPic(0.0625).tex, toneMapped: false }));\n  let p;\n  if (v.gaugePos)");
hook('m.userData = { key: "", max: Math.ceil(', 'm.userData = { ctx: cv.getContext("2d"), tex, key: "", max: Math.ceil(', 'm.userData = { key: "", max: Math.ceil(');
hook("DIAL.on !== m", '  const { ctx, tex, max } = m.userData, key = `', `  const max = m.userData.max, drive = P.vehicle === v; let pic = DIAL.live;
  if (drive) { if (DIAL.on !== m) { if (DIAL.on) DIAL.on.material.map = DIAL.on.userData.rest ?? DIAL.blank; DIAL.on = m; m.material.map = (pic = DIAL.live ??= dialPic()).tex; m.userData.key = ""; } }
  else { if (DIAL.on === m) return; const k = max + "|" + redK + "|" + (v.kind === "sports"); pic = DIAL.rest.get(k); if (pic) { m.userData.rest = m.material.map = pic.tex; return; } DIAL.rest.set(k, pic = dialPic(HANDHELD ? 0.5 : 1)); m.userData.rest = m.material.map = pic.tex; }
  const { ctx, tex } = pic, key = \``);
// ---- a phone shows the game wide, however it's held: a page of its own holds this one in a frame it can turn ----
hook("assets/app/phone.html", "<style>\n  * { box-sizing", `<script>
  if (self === top && /^http/.test(location.protocol) && matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) <= 640) { window.__leaving = true; location.replace("assets/app/phone.html" + location.search + location.hash); }
</script>
<style>
  * { box-sizing`);
hook("globalThis.__leaving", 'import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";\n', 'import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";\nif (globalThis.__leaving) await new Promise(() => {});      // (a phone: the page that holds this one is on its way)\n');
// ---- touch ----
block("TOUCH", "touch.js", "const VIEWCUT = {", true);
hook("viewport-fit=cover", 'content="width=device-width, initial-scale=1.0" />', 'content="width=device-width, initial-scale=1.0, maximum-scale=1, user-scalable=no, viewport-fit=cover" />\n<meta name="mobile-web-app-capable" content="yes" /><meta name="apple-mobile-web-app-capable" content="yes" /><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" /><meta name="theme-color" content="#0f1419" />');
hook("TOUCH.k ? TOUCH.y :", `  const iz = (pressed("w", "arrowup", "pad-fwd") ? 1 : 0) - (pressed("s", "arrowdown", "pad-back") ? 1 : 0);
  const ix = (pressed("d", "arrowright", "pad-right") ? 1 : 0) - (pressed("a", "arrowleft", "pad-left") ? 1 : 0);
  // camera-relative`, `  const iz = TOUCH.k ? TOUCH.y : (pressed("w", "arrowup", "pad-fwd") ? 1 : 0) - (pressed("s", "arrowdown", "pad-back") ? 1 : 0);
  const ix = TOUCH.k ? TOUCH.x : (pressed("d", "arrowright", "pad-right") ? 1 : 0) - (pressed("a", "arrowleft", "pad-left") ? 1 : 0);
  // camera-relative`);
hook("Math.max(0.35, TOUCH.k)", "(runKey ? 2.9 : 1.9) : runKey ? RUN_SPEED : WALK_V;", "(runKey ? 2.9 : 1.9) : runKey ? RUN_SPEED : WALK_V * (TOUCH.k ? Math.max(0.35, TOUCH.k) : 1);");
hook("TOUCH.k ? -TOUCH.x :", "d.steer += (((left ? 1 : 0) - (right ? 1 : 0)) *", "d.steer += ((TOUCH.k ? -TOUCH.x : (left ? 1 : 0) - (right ? 1 : 0)) *");
hook("TOUCH.update();", "  GFX.frame(); FX.draw();", "  TOUCH.update(); GFX.frame(); FX.draw();");
hook("TOUCH.release(); keys.clear()", "  GAME.state = \"paused\"; GAME.heldT = clock.elapsedTime;\n  keys.clear()", "  GAME.state = \"paused\"; GAME.heldT = clock.elapsedTime;\n  TOUCH.release(); keys.clear()");
hook("window.__game = { RIVER_BOATS, enterBoat, enterHeli, enterUnit, openShop, GAME, TOUCH, PL,", "window.__game = {", "window.__game = { RIVER_BOATS, enterBoat, enterHeli, enterUnit, openShop, GAME, TOUCH, PL,");
hook("globalThis.__say?.(text)", "el.textContent = text;\n  feedEl.prepend(el);", "el.textContent = globalThis.__say?.(text) ?? text;\n  feedEl.prepend(el);");
// a tap that closes the weapon wheel also reaches the panel under it: that must not open it again
hook("WHEEL.shutAt = performance.now()", '  WHEEL.el.style.display = on ? "flex" : "none"; if (!on && pick', '  if (!on) WHEEL.shutAt = performance.now();\n  WHEEL.el.style.display = on ? "flex" : "none"; if (!on && pick');
hook("performance.now() - (WHEEL.shutAt", "wpnHud.onclick = () => wheelToggle(true, false, true);", "wpnHud.onclick = () => { if (performance.now() - (WHEEL.shutAt ?? -1e9) > 500) wheelToggle(true, false, true); };");
// texts that name keys a phone doesn't have
hook('TOUCH.on ? "tap the middle"', 'fill="#7a848f">key ${KEYS.label(String(WHEEL.sel + 1))}</text>', 'fill="#7a848f">${TOUCH.on ? "tap the middle" : "key " + KEYS.label(String(WHEEL.sel + 1))}</text>');
hook('TOUCH.on ? "tap the gun\'s picture', "weapons are kept on keys 1-9", '${TOUCH.on ? "tap the gun\'s picture to change" : "weapons are kept on keys 1-9"}');
s = s.replace("Up to 4 players", "Up to 15 players");
s = s.replace('el("b", card, "", `📜 ${Q.i + 1}/${n} ${c.t} · J`)', 'el("b", card, "keyJ", `📜 ${Q.i + 1}/${n} ${c.t}`)').replace('el("b", card, "", `🪿 ${done}/${HUNT.list.length} solved · J`)', 'el("b", card, "keyJ", `🪿 ${done}/${HUNT.list.length} solved`)');      // (the J comes from the style sheet: these are drawn before TOUCH exists)
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("phones and tablets installed into", out);
