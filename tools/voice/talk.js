/* ==== TALK START ==== */
/* ---- talking to your team (tools/voice/talk.js): hold V (KEYS "v") or the 🎙️ button and everybody in the team hears you; in Settings the
   key can be made a switch instead (the microphone then only sends while there's a voice in it). The sound goes through the team server like
   everything else, so it works wherever team play works and nobody sees anybody's address: 16 kHz, 40 ms at a time, 4 bits a sample (ADPCM).
   A frame: [1, last | slot << 4 (the server fills in the slot), predictor low, high, step index, 0, samples two to a byte]; every frame
   carries its own start, so a lost one does no harm. The microphone is asked for the first time you talk, muted whenever you don't, and let
   go a minute after you last did. Playback has its own audio context: it goes on while the game is paused. ---- */
const TALK = { rate: 16000, n: 640, want: false, on: false, toggle: false, vol: 1, mute: new Set(), mic: null, asking: false, hear: new Map(), out: null, amp: null,
  buf: new Float32Array(640), fill: 0, pos: 0, prev: 0, enc: { p: 0, i: 0 }, pre: [], open: 0, sentAt: -1e9, onAt: 0, tail: null, key: null, duck: 1, hud: null, html: "" };
try { const s = JSON.parse(netLoad(LS, "hilltop.talk") ?? "null"); if (s) { TALK.toggle = !!s.toggle; TALK.vol = Math.min(2, Math.max(0, Number.isFinite(s.vol) ? s.vol : 1)); } } catch {}
const talkSave = () => netStore(LS, "hilltop.talk", { toggle: TALK.toggle, vol: TALK.vol });
const talkHow = () => TOUCH.on ? (TALK.toggle ? "Tap 🎙️ to talk" : "Hold 🎙️ to talk") : `${TALK.toggle ? "Press" : "Hold"} ${KEYS.label("v")} to talk`;

// ---- the sound in 4 bits a sample ----
const TALK_STEP = Array.from({ length: 89 }, (_, i) => Math.min(32767, Math.round(7 * 1.1 ** i))), TALK_MOVE = [-1, -1, -1, -1, 2, 4, 6, 8];
function talkNibble(s, c) {                                 // (what one code does to the state: the same for whoever speaks and whoever listens)
  const st = TALK_STEP[s.i]; let d = st >> 3; if (c & 4) d += st; if (c & 2) d += st >> 1; if (c & 1) d += st >> 2;
  s.p = Math.max(-32768, Math.min(32767, c & 8 ? s.p - d : s.p + d)); s.i = Math.max(0, Math.min(88, s.i + TALK_MOVE[c & 7])); return s.p;
}
function talkPack(f, s, last) {
  const o = new Uint8Array(6 + (f.length >> 1)); o[0] = 1; o[1] = last ? 1 : 0; o[2] = s.p & 255; o[3] = (s.p >> 8) & 255; o[4] = s.i;
  for (let k = 0; k < f.length; k++) {
    const v = Math.max(-32768, Math.min(32767, Math.round(f[k] * 32767))), st = TALK_STEP[s.i]; let d = v - s.p, c = 0; if (d < 0) { c = 8; d = -d; }
    if (d >= st) { c |= 4; d -= st; } if (d >= st >> 1) { c |= 2; d -= st >> 1; } if (d >= st >> 2) c |= 1;
    talkNibble(s, c); o[6 + (k >> 1)] |= k & 1 ? c << 4 : c;
  }
  return o;
}
function talkUnpack(u) {
  const f = new Float32Array((u.length - 6) * 2), s = { p: (u[2] | u[3] << 8) << 16 >> 16, i: Math.min(88, u[4]) };
  for (let k = 0; k < f.length; k++) f[k] = talkNibble(s, k & 1 ? u[6 + (k >> 1)] >> 4 : u[6 + (k >> 1)] & 15) / 32768;
  return f;
}

// ---- your microphone ----
async function talkMic() {
  if (TALK.mic) return true; if (TALK.asking) return false;
  const md = globalThis.navigator?.mediaDevices, AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!md?.getUserMedia || !AC) { feed("🎙️ This browser only gives the microphone to a page with https:// (or on this computer).", "alert"); return false; }
  TALK.asking = true; let stream = null;
  try {
    let st = ""; try { st = (await navigator.permissions.query({ name: "microphone" })).state; } catch {}
    if (st !== "granted") { if (document.pointerLockElement) document.exitPointerLock?.(); feed("🎙️ Your browser asks for the microphone: choose Allow."); }
    stream = await md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    if (!NET.code) { for (const t of stream.getTracks()) t.stop(); return false; }      // (left the team meanwhile)
    const ctx = new AC(), src = ctx.createMediaStreamSource(stream), lp = ctx.createBiquadFilter(), lp2 = ctx.createBiquadFilter(), hush = ctx.createGain(), track = stream.getAudioTracks()[0];
    lp.type = lp2.type = "lowpass"; lp.frequency.value = lp2.frequency.value = 7200; hush.gain.value = 0; src.connect(lp); lp.connect(lp2); hush.connect(ctx.destination); ctx.resume?.().catch?.(() => {});
    let node; try {
      const url = URL.createObjectURL(new Blob([`registerProcessor("talk", class extends AudioWorkletProcessor { constructor() { super(); this.b = new Float32Array(480); this.n = 0; } process(i) { const c = i[0][0]; if (c) for (const v of c) { this.b[this.n++] = v; if (this.n === 480) { this.port.postMessage(this.b); this.n = 0; } } return true; } });`], { type: "text/javascript" }));
      await ctx.audioWorklet.addModule(url); URL.revokeObjectURL(url); node = new AudioWorkletNode(ctx, "talk"); node.port.onmessage = e => talkHear(e.data, ctx.sampleRate);
    } catch { node = ctx.createScriptProcessor(1024, 1, 1); node.onaudioprocess = e => talkHear(e.inputBuffer.getChannelData(0), ctx.sampleRate); }      // (older browsers)
    lp2.connect(node); node.connect(hush); track.enabled = false; track.onended = () => { feed("🎙️ The microphone was unplugged or switched off.", "alert"); talkMicOff(); };
    TALK.mic = { stream, ctx, node, track }; TALK.onAt = performance.now(); return true;
  } catch (err) {
    for (const t of stream?.getTracks() ?? []) t.stop();
    feed(err?.name === "NotAllowedError" ? "🎙️ The microphone is blocked. Allow it for this page (the icon beside the address), then try again." : err?.name === "NotFoundError" ? "🎙️ No microphone found." : `🎙️ The microphone doesn't work: ${err?.message ?? err}`, "alert"); return false;
  } finally { TALK.asking = false; }
}
function talkMicOff() {
  clearTimeout(TALK.tail); TALK.tail = null; TALK.on = TALK.want = false; const m = TALK.mic; TALK.mic = null;
  if (m) { m.track.onended = null; for (const t of m.stream.getTracks()) t.stop(); m.ctx.close?.().catch?.(() => {}); } talkMarks();
}
function talkStart() {
  if (!NET.on || !NET.code) { feed("🎙️ Talking is for team play: make or join a team first (👥)."); return; }
  if (!NET.voice) { feed("🎙️ This team server can't carry voices yet: it has to be updated.", "alert"); return; }
  clearTimeout(TALK.tail); TALK.tail = null; TALK.want = true; talkWake();
  if (TALK.mic) talkLive(); else talkMic().then(ok => { if (!ok) TALK.want = false; else if (TALK.want) talkLive(); else feed(`🎙️ The microphone is ready. ${talkHow()}.`, "ok"); });
}
function talkLive() {
  if (TALK.on || !TALK.mic) return; Object.assign(TALK, { on: true, fill: 0, pos: 0, prev: 0, enc: { p: 0, i: 0 }, open: 0, onAt: performance.now() }); TALK.pre.length = 0;
  TALK.mic.track.enabled = true; TALK.mic.ctx.resume?.().catch?.(() => {}); talkMarks();
}
function talkStop() {                                       // (a moment longer than the key, so the last word isn't cut off)
  TALK.want = false; if (!TALK.on || TALK.tail) return;
  TALK.tail = setTimeout(() => { TALK.tail = null; if (!TALK.on) return; TALK.buf.fill(0, TALK.fill); talkFrame(TALK.buf, true); TALK.on = false; TALK.sentAt = -1e9; TALK.onAt = performance.now(); if (TALK.mic) TALK.mic.track.enabled = false; talkMarks(); }, 160);
}
function talkHear(b, rate) {                                // what the microphone picked up, brought down to 16 kHz
  if (!TALK.on) return; const step = rate / TALK.rate; let p = TALK.pos;
  for (; p < b.length; p += step) {
    const i = Math.floor(p), a = i ? b[i - 1] : TALK.prev; TALK.buf[TALK.fill++] = a + (b[i] - a) * (p - i);
    if (TALK.fill === TALK.n) { talkFrame(TALK.buf, false); TALK.fill = 0; }
  }
  TALK.pos = p - b.length; TALK.prev = b[b.length - 1];
}
function talkFrame(f, last) {
  if (TALK.toggle && !last) {                               // (switched on for good: only send while somebody speaks, with the 80 ms before it)
    let e = 0; for (const v of f) e += v * v; if (Math.sqrt(e / f.length) > 0.012) TALK.open = 12; else if (TALK.open > 0) TALK.open--;
    if (!TALK.open) { TALK.pre.push(f.slice()); if (TALK.pre.length > 2) TALK.pre.shift(); return; }
    for (const q of TALK.pre.splice(0)) talkSend(talkPack(q, TALK.enc, false));
  }
  talkSend(talkPack(f, TALK.enc, last));
}
function talkSend(u) { const ws = NET.ws; if (ws?.readyState !== 1 || !NET.code || ws.bufferedAmount > 24000) return; ws.send(u); TALK.sentAt = performance.now(); }

// ---- your teammates' voices ----
function talkWake() {                                       // (a browser lets a page make sound only after a click or a key)
  if (!TALK.out) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return null;
    try { TALK.out = new AC({ sampleRate: TALK.rate, latencyHint: "interactive" }); } catch { TALK.out = new AC(); }
    const c = TALK.out.createDynamicsCompressor(); TALK.amp = TALK.out.createGain(); TALK.amp.gain.value = 1.5 * TALK.vol; TALK.amp.connect(c); c.connect(TALK.out.destination);
  }
  if (TALK.out.state !== "running") TALK.out.resume?.().catch?.(() => {}); return TALK.out;
}
function talkIn(data) {
  const u = new Uint8Array(data); if (u[0] !== 1 || u.length < 8 || u.length > 512) return;
  let m = null; for (const q of NET.members.values()) if (q.slot === u[1] >> 4) m = q; if (!m || TALK.mute.has(m.id)) return;
  const now = performance.now(); m.talkAt = u[1] & 1 ? -1e9 : now; talkMarks(); const ctx = talkWake(); if (!ctx || ctx.state !== "running") return;
  let h = TALK.hear.get(m.id); if (!h) TALK.hear.set(m.id, h = { t: 0, lead: 0.1, at: -1e9 });
  const f = talkUnpack(u), T = ctx.currentTime;
  if (h.t < T + 0.005) { if (now - h.at < 400) h.lead = Math.min(0.3, h.lead + 0.04); else h.lead = Math.max(0.08, h.lead - 0.01); h.t = T + h.lead; }      // (a new sentence; or it ran dry: this line is uneven, keep a little more in hand)
  h.at = now; if (h.t > T + h.lead + 0.35) return;           // (too far behind: skip ahead rather than talk later and later)
  const b = ctx.createBuffer(1, f.length, TALK.rate); b.getChannelData(0).set(f); const s = ctx.createBufferSource(); s.buffer = b; s.connect(TALK.amp); s.start(h.t); h.t += f.length / TALK.rate; TALK.played = (TALK.played ?? 0) + 1;
}
const talking = m => performance.now() - (m.talkAt ?? -1e9) < 350, meTalking = () => TALK.on && (!TALK.toggle || performance.now() - TALK.sentAt < 400);
function talkDrop(m) { TALK.hear.delete(m.id); m.talkAt = -1e9; }

// ---- who is talking: the pill at the top, the names (netTags, teamHud), and the game's own sounds a little softer meanwhile ----
function talkMarks() {
  if (!TALK.hud) return; if (TALK.team !== !!NET.code) document.body.classList?.toggle("inteam", TALK.team = !!NET.code); const L = NET.on ? [...NET.members.values()].filter(talking) : [], me = meTalking(), row = (c, t) => `<span style="--c:${c}">${t}</span>`;
  const h = (TALK.on ? row(NET_COLORS[(NET.slot ?? 0) % NET_COLORS.length], me ? "🎙️ You're talking" : "🎙️ Microphone on") : "") + L.slice(0, 5).map(m => row(netColor(m), "🔊 " + escHTML(m.name))).join("");
  if (h !== TALK.html) { TALK.html = h; TALK.hud.innerHTML = h; NET.listT = 0; TALK.btn?.classList.toggle("on", TALK.on); }
  const k = me || L.length ? 0.4 : 1; if (k !== TALK.duck) { TALK.duck = k; applyVolume(); }
}
{
  const st = document.createElement("style"); st.textContent = `
#talkHud{position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 58px);transform:translateX(-50%);z-index:34;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;pointer-events:none;max-width:70vw}
#talkHud span{padding:5px 12px;border-radius:14px;background:rgba(8,12,18,.8);border:1.5px solid var(--c);color:#fff;font:700 13px system-ui,sans-serif;white-space:nowrap}
#hudDock .talkB{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}#hudDock .talkB.on{background:rgba(48,190,96,.95);border-color:#b6ffcf}
#teamPanel li button{flex:none;width:34px;height:30px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;font-size:15px;cursor:pointer}
@media (max-width:720px),(max-height:520px){#talkHud{top:52px}#talkHud span{font-size:12px;padding:3px 9px}}
body.touch #hudDock .talkB{position:fixed;right:calc(var(--sr) + 14px);bottom:184px;width:46px!important;height:46px!important;border-radius:50%;font-size:21px!important}
@media (max-width:720px){body.touch.inteam #playClock{display:none}body.touch.inteam #hudDock{gap:6px}body.touch.inteam #hudDock button:not(.talkB){width:36px!important}}`;      // (fingers: the button stands above the others under the right thumb, and a small phone's top bar makes room for the chat)
  document.body.appendChild(st); TALK.hud = mkEl2("div", "", document.body); TALK.hud.id = "talkHud";
  const b = TALK.btn = mkEl2("button", "talkB", null); b.textContent = "🎙️"; b.title = "Talk to your team"; b.style.display = "none"; b.setAttribute?.("aria-label", "Talk to your team");
  const press = e => { e.preventDefault(); if (TALK.toggle) { TALK.on || TALK.want ? talkStop() : talkStart(); return; } try { b.setPointerCapture(e.pointerId); } catch {} talkStart(); }, let_ = () => { if (!TALK.toggle) talkStop(); };
  b.addEventListener("pointerdown", press); for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(k, let_); b.addEventListener("contextmenu", e => e.preventDefault());
  CHAT.btn.after?.(b);
  // the key: also in the menus, never while you type (there it's a letter like any other) or with Ctrl (paste)
  addEventListener("keydown", e => {
    const k = GAME.state === "play" ? (e.key ?? "").toLowerCase() === "v" : KEYS.id(e) === KEYS.of("v");
    if (!k || e.repeat || e.ctrlKey || e.metaKey || e.altKey || KEYS.typing(e) || (GAME.state !== "play" && !NET.code)) return;
    if (TALK.toggle) { TALK.on || TALK.want ? talkStop() : talkStart(); return; } TALK.key = e.code || "button"; talkStart();
  }, true);
  addEventListener("keyup", e => { if (TALK.key && (e.code || "button") === TALK.key) { TALK.key = null; if (!TALK.toggle) talkStop(); } }, true);
  addEventListener("blur", () => { TALK.key = null; if (!TALK.toggle) talkStop(); });
  for (const k of ["pointerdown", "keydown"]) addEventListener(k, () => { if (NET.code && TALK.out?.state !== "running") talkWake(); }, true);
  const v = tp$("talkVol"), n = tp$("talkVolN"), c = tp$("talkMode");
  if (v) { v.value = Math.round(TALK.vol * 100); if (n) n.textContent = `${v.value}%`; v.oninput = () => { TALK.vol = v.value / 100; if (n) n.textContent = `${v.value}%`; if (TALK.amp) TALK.amp.gain.value = 1.5 * TALK.vol; talkSave(); }; }
  if (c) { c.checked = TALK.toggle; c.onchange = () => { talkStop(); TALK.toggle = !!c.checked; talkSave(); }; }
  if (!globalThis.process?.versions?.node) setInterval(() => { talkMarks(); if (TALK.mic && !TALK.on && !TALK.want && performance.now() - TALK.onAt > 60000) talkMicOff(); }, 150);
}
/* ==== TALK END ==== */
