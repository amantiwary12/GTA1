// Team voice, teammates you can find, and keys that stay out of text boxes:   node tools/voice/install.mjs <in.html> <out.html>
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n");
let s = raw.replace(/\r/g, "");
const file = n => readFileSync(new URL("./" + n, import.meta.url), "utf8").replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const block = (name, f, anchor) => { const A = `/* ==== ${name} START ====`, Z = `/* ==== ${name} END ==== */\n`, code = file(f), i = s.indexOf(A); if (i >= 0) s = s.slice(0, i) + code + s.slice(s.indexOf(Z, i) + Z.length); else once(anchor, code + anchor); };
block("TALK", "talk.js", "/* ==== HUNT START ==== */\n");
block("MATES", "mates.js", "/* ==== HUNT START ==== */\n");

// ---- typing: a letter in a text box is only a letter ----
hook("KEYS.typing = e =>", "KEYS.event = e => {\n", `KEYS.typing = e => { const t = e.target, n = t?.tagName; return n === "TEXTAREA" || !!t?.isContentEditable || (n === "INPUT" && !/^(range|checkbox|radio|button|submit|color)$/.test(t.type ?? "")); };      // (every window listener that takes a letter in the capture phase must ask this)
KEYS.event = e => {
`);
hook("KEYS.chat(e, id)", "  if (!up && KEYS.listen) return void KEYS.heard(id, e);\n  if (up ?", `  if (!up && KEYS.listen) return void KEYS.heard(id, e);
  if (!up && GAME.state === "play" && CHAT.open && !KEYS.typing(e)) return void KEYS.chat(e, id);
  if (up ?`);
hook("KEYS.chat = (e, id) =>", "KEYS.typing = e =>", `KEYS.chat = (e, id) => {                          // the chat is open but the cursor has left it (a click on the game): what you type still goes there, never to the game
  e.stopImmediatePropagation?.(); if (id === "escape" || id === "enter" || id === "tab") e.preventDefault?.();
  if (id === "escape") chatOpen(false); else if (id === "enter") chatSend(); else if (!e.ctrlKey && !e.metaKey) CHAT.input.focus?.();
};
KEYS.typing = e =>`);
hook('(k === "o" && !e.ctrlKey && !KEYS.typing(e)', 'if (k === "f1" || (k === "o" && !e.ctrlKey)) {', 'if (k === "f1" || (k === "o" && !e.ctrlKey && !KEYS.typing(e) && !(GAME.state !== "play" && KEYS.back.has("o")))) {');
hook('if (!P.active || GAME.state !== "play" || KEYS.typing(e)) return;', '    if (!P.active || GAME.state !== "play") return;\n    const k = (e.key ?? "").toLowerCase();\n    if (k === "u")', '    if (!P.active || GAME.state !== "play" || KEYS.typing(e)) return;\n    const k = (e.key ?? "").toLowerCase();\n    if (k === "u")');
hook('if (on && GAME.state === "play" && CHAT.open) chatOpen(false);', "function helpToggle(on = !HELP.open) {\n", 'function helpToggle(on = !HELP.open) {\n  if (on && GAME.state === "play" && CHAT.open) chatOpen(false);\n');
hook('else if (e.key === "Tab") e.preventDefault();', '    else if (e.key === "Escape") { e.preventDefault(); chatOpen(false); }\n', '    else if (e.key === "Escape") { e.preventDefault(); chatOpen(false); }\n    else if (e.key === "Tab") e.preventDefault();\n');

// ---- the keys: V talks, M is what V was (always run) ----
hook('["m", "Always run on / off"]', '["v", "Always run on / off"]', '["v", "Talk to your team (hold)"], ["m", "Always run on / off"]');
hook('else if (key === "m") { P.alwaysRun', 'else if (key === "v") { P.alwaysRun', 'else if (key === "m") { P.alwaysRun');
hook("JSON.stringify({ ver: 2, map: KEYS.map", "JSON.stringify({ map: KEYS.map", "JSON.stringify({ ver: 2, map: KEYS.map");
hook("s.ver !== 2 && KEYS.map.v", " KEYS.sens = Math.min(3, Math.max(0.2, +s.sens || 1));", ` if (s.ver !== 2 && KEYS.map.v) { KEYS.map.m = KEYS.map.v; delete KEYS.map.v; }      // (V was "always run" before the voice)
  for (const c of ["v", "m"]) if (!KEYS.map[c]) { let id = c; for (let n = 0; n < 40; n++) { const t = Object.keys(KEYS.map).find(q => q !== c && KEYS.map[q] === id); if (!t) break; id = t; } if (id !== c) KEYS.map[c] = id; }      // (a key you had already given to something else: these take the one that left free)
  KEYS.sens = Math.min(3, Math.max(0.2, +s.sens || 1));`);

// ---- the connection carries voices ----
hook('ws.binaryType = "arraybuffer";', "  NET.ws = ws; NET.quit = false;\n", '  NET.ws = ws; NET.quit = false; ws.binaryType = "arraybuffer";\n');
hook('if (typeof e.data !== "string") return void talkIn(e.data);', "  ws.onmessage = e => { let m;", '  ws.onmessage = e => { if (typeof e.data !== "string") return void talkIn(e.data); let m;');
hook("NET.voice = !!m.voice;", 'case "hi": NET.max', 'case "hi": NET.voice = !!m.voice; NET.max');
hook("teamRender(); chatRender(true); huntLeft(); talkMicOff();", "teamRender(); chatRender(true); huntLeft();", "teamRender(); chatRender(true); huntLeft(); talkMicOff();");
hook("  m.gone = true; talkDrop(m);", "  m.gone = true;\n", "  m.gone = true; talkDrop(m);\n");
hook("HELP.base * HELP.vol * TALK.duck", "audio.master.gain.value = HELP.base * HELP.vol;", "audio.master.gain.value = HELP.base * HELP.vol * TALK.duck;");
hook("TALK.btn.style.display =", 'CHAT.btn.style.display = chatOn ? "" : "none"; }', 'CHAT.btn.style.display = chatOn ? "" : "none"; TALK.btn.style.display = chatOn ? "" : "none"; }');
hook('id="talkVol"', 'bases and airports leave you alone (good for exploring)</label>\n', `bases and airports leave you alone (good for exploring)</label>
    <br><label style="display:inline-block;margin-top:8px">🎙️ Your team's voices <input id="talkVol" type="range" min="0" max="200" value="100" style="vertical-align:middle;width:160px"> <span id="talkVolN">100%</span></label>
    <br><label style="display:inline-block;margin-top:8px"><input id="talkMode" type="checkbox"> Press the talk key once to switch the microphone on, and again for off (instead of holding it)</label>
`);
hook('["V (hold) or 🎙️"', '["Enter or T", "Team chat (Esc closes it)"],', '["Enter or T", "Team chat (Esc closes it)"], ["V (hold) or 🎙️", "Talk: the whole team hears you. Pick another key above, or make it a switch. In the team panel 🔊 silences one teammate"], ["Where is my team?", "Their colour and initial on the map (at the rim when far off), names on the big map, an arrow at the edge of the screen, and their shape through walls. Not in a deathmatch"],');
hook("TALK.mute.has(m.id)) x.textContent", '      mkEl2("small", "", li).textContent = m.me ?', `      if (!m.me) { const x = mkEl2("button", "", li); if (TALK.mute.has(m.id)) x.textContent = "🔇"; else x.textContent = "🔊"; x.title = "Hear them, or not"; x.onclick = () => { if (!TALK.mute.delete(m.id)) TALK.mute.add(m.id); talkDrop(m); teamRender(); }; }
      mkEl2("small", "", li).textContent = m.me ?`);
hook("${talkHow()}. ", '    tp$("tpNote").textContent = NET.ff > 0 ?', '    tp$("tpNote").textContent = (NET.voice ? `🎙️ ${talkHow()}. ` : "") + (NET.ff > 0 ?');
hook('normal damage.` : "Friendly fire is off.");', 'normal damage.` : "Friendly fire is off.";', 'normal damage.` : "Friendly fire is off.");');

// ---- teammates on the maps, on the screen and in the world ----
hook('kind: "tri", mate: m', '    out.push({ x: c.x, z: c.z, kind: "tri", r: 6, col: netColor(m)', '    out.push({ x: c.x, z: c.z, kind: "tri", mate: m, r: 6, col: netColor(m)');
hook("if (b.mate) mateMini(", "const [x, y] = toS(b.x, b.z); if (inside(x, y, 5 * s)) drawBlip(ctx, b, x, y, s, (b.yaw != null ? Math.PI - b.yaw : 0) + th); }", "const [x, y] = toS(b.x, b.z); if (b.mate) mateMini(ctx, b, x, y, R, s, (b.yaw != null ? Math.PI - b.yaw : 0) + th); else if (inside(x, y, 5 * s)) drawBlip(ctx, b, x, y, s, (b.yaw != null ? Math.PI - b.yaw : 0) + th); }");
hook("if (b.mate) mateBig(", "const [x, y] = toS(b.x, b.z); drawBlip(ctx, b, x, y, s, b.yaw != null ? Math.PI - b.yaw : 0); }", "const [x, y] = toS(b.x, b.z); if (b.mate) mateBig(ctx, b, x, y, S, s); else drawBlip(ctx, b, x, y, s, b.yaw != null ? Math.PI - b.yaw : 0); }");
hook("MATES.taken.length = 0;", "  mapNames(ctx, toS, S, s, toS(pp.x, pp.z));\n", "  mapNames(ctx, toS, S, s, toS(pp.x, pp.z)); MATES.taken.length = 0;\n");
hook("vis = matePlace(m, _mtp, d, el);", `      _mtp.project(camera);
      vis = _mtp.z < 1 && Math.abs(_mtp.x) < 1.05 && Math.abs(_mtp.y) < 1.05 && d < 3000;
`, `      m.far = d; vis = matePlace(m, _mtp, d, el); if (el._t !== talking(m)) el.classList.toggle("talk", el._t = talking(m));
`);
hook("  mateGlow(m, c);\n", "  av.mixer.update(dt);\n}\n\n/* ---- every frame: the rest of the teammates' vehicles", "  av.mixer.update(dt);\n  mateGlow(m, c);\n}\n\n/* ---- every frame: the rest of the teammates' vehicles");
hook('${talking(m) ? "🔊 " : ""}${escHTML(m.name)}</b>', '"><b>${escHTML(m.name)}</b><span class="hp">', '"><b>${talking(m) ? "🔊 " : ""}${escHTML(m.name)}</b><span class="hp">');
hook("npcBodies, XWAY, TALK, MATES", "npcBodies, XWAY };", "npcBodies, XWAY, TALK, MATES, CHAT, KEYS, HELP, talking };");
hook("Your team (names", '<span style="color:#ff3030">■ ▲</span> Army / base forces after you<br>', '<span style="color:#3ad0ff">⬤</span> Your team (names and how far)<br><span style="color:#ff3030">■ ▲</span> Army / base forces after you<br>');
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("team voice and markers installed into", out);
