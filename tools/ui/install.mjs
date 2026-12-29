// Vector icons instead of emoji, and the Guide and Settings as two windows:   node tools/ui/install.mjs <in.html> <out.html>
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n");
let s = raw.replace(/\r/g, "");
const file = n => readFileSync(new URL("./" + n, import.meta.url), "utf8").replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const block = (name, code, anchor) => { const A = `/* ==== ${name} START ====`, Z = `/* ==== ${name} END ==== */\n`, i = s.indexOf(A); if (i >= 0) s = s.slice(0, i) + code + s.slice(s.indexOf(Z, i) + Z.length); else once(anchor, code + anchor); };
block("ICONS", file("icons.js").replace("/*DATA*/", () => file("paths.json").trim()), "const GAME = { state:");
block("GUIDEWIN", file("guide.js"), "function helpToggle(on = !HELP.open");
block("SKIN", file("skin.js"), "/* ==== HUNT START ==== */\n");
{ const css = file("skin.css"), i = s.indexOf('<style id="skin">'); if (i >= 0) s = s.slice(0, i) + css + s.slice(s.indexOf("</style>\n", i) + 9); else s = s.replace("</style>\n", () => "</style>\n" + css); }      // (right after the page's own styles)
hook("globalThis.__quiet?.(text, kind)", 'function feed(text, kind = "") {\n', 'function feed(text, kind = "") {\n  if (globalThis.__quiet?.(text, kind)) return;\n');
s = s.replace('el.classList.add("gone"), 8000);\n  setTimeout(() => el.remove(), 9000);', 'el.classList.add("gone"), 4500);\n  setTimeout(() => el.remove(), 5300);');
s = s.split("${h ? 128 + h : 132}px").join('${globalThis.innerWidth > 720 && innerHeight > 520 && !document.body.classList?.contains?.("touch") ? (h ? 98 + h : 56) : h ? 128 + h : 132}px');      // (the clue card, right under the cash)
s = s.split("${WANT.level > 0 && chaseEl.offsetHeight ? 128 + chaseEl.offsetHeight : 132}px").join('${(globalThis.innerWidth > 720 && innerHeight > 520 && !document.body.classList?.contains?.("touch") ? [98, 56] : [128, 132])[WANT.level > 0 && chaseEl.offsetHeight ? 0 : 1] + (WANT.level > 0 ? chaseEl.offsetHeight || 0 : 0)}px');
// the speedometer: for everything you ride, seen from outside
hook("P.vehicle ?? rideDial()", "const v = P.active ? P.vehicle : null, show = !!v && !inCockpit();\n", "const v = P.active ? P.vehicle ?? rideDial() : null, show = !!v && !inCockpit(); document.body.classList?.toggle?.(\"dial\", show); document.body.classList?.toggle?.(\"cab\", P.active && inCockpit());\n");
hook("gear = v.gear ??", "gear = GEARS.text(v), rk = Math.min(1, (v.gb?.rpm ?? 0) / GEARS.boxOf(v).red)", "gear = v.gear ?? GEARS.text(v), rk = v.rev ?? Math.min(1, (v.gb?.rpm ?? 0) / GEARS.boxOf(v).red)");
hook("${v.rows}`", "${v.drive?.braking}|${v.lightsOn}`;\n  if (key === speedoKey)", "${v.drive?.braking}|${v.lightsOn}|${v.rows}`;\n  if (key === speedoKey)");
hook("max = v.rows ? v.max : gaugeMax(v)", "R = 128, max = gaugeMax(v)", "R = 128, max = v.rows ? v.max : gaugeMax(v)");
hook("k <= max; k += tk", "const step = max > 120 ? 40 : 20;\n  for (let k = 0; k <= max; k += 10) {", "const step = max > 320 ? 100 : max > 120 ? 40 : 20, tk = max > 320 ? 20 : 10;\n  for (let k = 0; k <= max; k += tk) {");
hook("const RW = v.rows", 'c.fillText("ODO", 24, 324); c.fillText("TRIP", 24, 350);', 'const RW = v.rows ?? [["ODO", `${fmtOdo(v.odoM)} km`], ["TRIP", `${trip.toFixed(2)} km`]]; c.fillText(RW[0][0], 24, 324); c.fillText(RW[1][0], 24, 350);');
hook("c.fillText(RW[0][1]", "c.fillText(`${fmtOdo(v.odoM)} km`, 278, 324); c.fillText(`${trip.toFixed(2)} km`, 278, 350);", "c.fillText(RW[0][1], 278, 324); c.fillText(RW[1][1], 278, 350);");
hook("|${vhp}|${rv?.name}`", "|${guns}|${vhp}`", "|${guns}|${vhp}|${rv?.name}`");      // (the health card: a new vehicle, a new name)
hook("feedEl.children.length > 3", "feedEl.children.length > 5", "feedEl.children.length > 3");
hook("globalThis.__prompt?.(text, it) ?? text", "promptEl.innerHTML = text;", "promptEl.innerHTML = globalThis.__prompt?.(text, it) ?? text;");
hook('id="mGuide"', '<button id="mHelp" class="small" data-show="title paused">⚙️ Settings &amp; controls</button>', '<button id="mHelp" class="small" data-show="title paused">⚙️ Settings</button>\n    <button id="mGuide" class="small" data-show="title paused">📖 Guide</button>');
hook('class="gsec"', 'const sec = (title, rows) => `<h3', 'const sec = (title, rows) => `<div class="gsec" data-t="${title}"><h3');
hook('.join("") + `</table></div>`;', '.join("") + `</table>`;', '.join("") + `</table></div>`;');
hook('id="goGuide"', '<h2 style="margin:0">⚙️ Settings &amp; controls</h2><button', '<h2 style="margin:0;flex:1">⚙️ Settings</h2><button id="goGuide" style="margin-right:8px">📖 Guide</button><button');
s = s.replace('<div style="opacity:.8">Below: everything there is to do, with the default keys.</div>', "");
hook('["O", "Settings: sound', '["O / F1", "This screen"]', '["O", "Settings: sound, your own keys, peace mode"], ["F1", "This guide"]');
hook('b.title = "Settings (O)";', 'b.title = "Settings & controls (O)";', 'b.title = "Settings (O)";');
hook('helpToggle(HELP.page !== k1 || !HELP.open, k1)', "{ helpToggle(); e.preventDefault(); return; }", '{ const k1 = k === "f1" ? "guide" : "settings"; helpToggle(HELP.page !== k1 || !HELP.open, k1); e.preventDefault(); return; }');
hook('function helpToggle(on = !HELP.open, page = "settings") {', "function helpToggle(on = !HELP.open) {", 'function helpToggle(on = !HELP.open, page = "settings") {');
hook("HELP.guide.style.display =", 'HELP.open = on; HELP.el.style.display = on ? "block" : "none";', 'HELP.open = on; HELP.page = page; HELP.el.style.display = on && page === "settings" ? "block" : "none"; HELP.guide.style.display = on && page === "guide" ? "block" : "none";');
// the maps: each place an icon on a dark disc with a rim in its colour
hook("iconOf(b.icon)?.[1]", '} else if (b.kind === "icon") { ctx.font', '} else if (b.kind === "icon") { const r = (b.size ?? 13) * s; if (iconOf(b.icon)) { ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, 6.283); ctx.fillStyle = "rgba(14,20,28,.92)"; ctx.fill(); ctx.lineWidth = 1.3 * s; ctx.strokeStyle = iconOf(b.icon)?.[1] || "#fff"; ctx.stroke(); b = { ...b, size: (b.size ?? 13) * 0.98 }; } ctx.font');
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("icons, guide and settings installed into", out);
