/* ==== TOUCH START ==== (made from tools/touch by install.mjs: don't edit it in the page)
   Playing with the fingers: a stick that appears under the left thumb (pushed right out you run), dragging anywhere else looks round,
   and buttons for what you're doing now (on foot, driving, flying, in a tank, on the water). TOUCH.on follows what was used last, a
   finger or a mouse, so a laptop with a touch screen has both. The buttons press the same "pad-..." keys the rest of the game reads. */
const TOUCH = { on: false, el: null, stick: null, look: null, x: 0, y: 0, k: 0, held: new Map(), mode: "", ready: false, pinch: 0, act: "",
  // [id, face, name, from the right, from the bottom, size, what it presses]: "pad-x" is held, "=x" is a tap on key x
  SETS: {
    foot: [["fire", "🎯", "Fire", 18, 92, 76, "fire"], ["aim", "⊕", "Aim", 106, 130, 54, "aim"], ["jump", "⤒", "Jump", 22, 18, 62, "pad-jump"], ["load", "⟳", "Reload", 98, 62, 54, "=r"]],
    car: [["gas", "▲", "Gas", 16, 20, 84, "pad-fwd"], ["brake", "▼", "Brake", 110, 20, 70, "pad-back"], ["hand", "Ⓟ", "Handbrake", 112, 100, 52, "pad-jump"], ["fire", "🎯", "Fire", 26, 116, 62, "fire"], ["exit", "🚪", "Get out", 192, 20, 50, "=f"], ["cam", "🎥", "View", 192, 80, 50, "=c"], ["horn", "📣", "Horn", 250, 20, 50, "pad-horn"], ["lamp", "💡", "Lights", 250, 80, 50, "=l"], ["hitch", "🔗", "Trailer / tip", 308, 20, 50, "=r"]],
    boat: [["gas", "▲", "Gas", 16, 20, 84, "pad-fwd"], ["brake", "▼", "Back", 110, 20, 70, "pad-back"], ["fast", "⚡", "Faster", 26, 116, 58, "pad-run"], ["exit", "🚪", "Get out", 192, 20, 50, "=f"]],
    heli: [["up", "⤒", "Climb", 18, 104, 74, "pad-jump"], ["down", "⤓", "Descend", 18, 20, 74, "pad-run"], ["exit", "🚪", "Get out", 192, 20, 50, "=f"], ["cam", "🎥", "View", 192, 80, 50, "=c"], ["lamp", "💡", "Light", 250, 20, 50, "=l"], ["fire", "🎯", "Fire", 104, 104, 66, "pad-fire"], ["alt", "🚀", "Rockets", 106, 24, 62, "pad-alt"]],
    jet: [["gas", "▲", "Throttle up", 16, 20, 78, "pad-fwd"], ["brake", "▼", "Throttle down", 104, 20, 64, "pad-back"], ["fire", "🎯", "Fire", 22, 110, 64, "pad-fire"], ["alt", "🚀", "Rockets", 98, 96, 58, "pad-alt"], ["exit", "🚪", "Get out / eject", 192, 20, 50, "=f"], ["cam", "🎥", "View", 192, 80, 50, "=c"]],
    tank: [["gas", "▲", "Forward", 16, 20, 78, "pad-fwd"], ["brake", "▼", "Back", 104, 20, 64, "pad-back"], ["fire", "🎯", "Fire", 20, 108, 70, "pad-fire"], ["alt", "🚀", "Second gun", 102, 96, 58, "pad-alt"], ["tl", "↺", "Turret left", 178, 82, 50, "q"], ["tr", "↻", "Turret right", 236, 82, 50, "e"], ["gu", "⇡", "Gun up", 178, 140, 50, "t"], ["gd", "⇣", "Gun down", 236, 140, 50, "g"], ["exit", "🚪", "Get out", 178, 20, 50, "=f"], ["cam", "🎥", "View", 236, 20, 50, "=c"]],
    seat: [["fire", "🎯", "Fire", 18, 60, 76, "fire"], ["aim", "⊕", "Aim", 106, 76, 54, "aim"], ["exit", "🚪", "Get out", 176, 20, 50, "=g"], ["cam", "🎥", "View", 176, 80, 50, "=c"], ["swap", "💺", "Next seat", 234, 20, 50, "=n"], ["take", "🕹️", "Take the controls", 234, 80, 50, "=f"]],
    none: [],
  },
  now() { if (GAME.state !== "play" || PL.dead || PL.arrest || walk) return "none"; if (P.vehicle) return "car"; if (P.ride) return "seat"; if (P.heli) return "heli"; if (P.boat) return "boat"; if (P.mil) return P.mil === milChute ? "none" : P.mil.type === "jet" ? "jet" : P.mil.type === "heli" ? "heli" : "tank"; return "foot"; },
  key(c, down) { dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { key: KEYS.of(c), bubbles: true, cancelable: true })); },
  press(id, what, down) {
    if (what === "fire") { WPN.trigger = down; return; }
    if (what === "aim") { if (down) { WPN.aim = !WPN.aim; TOUCH.mark(); } return; }
    if (what[0] === "=") { TOUCH.key(what.slice(1), down); return; }
    if (down) keys.add(what); else keys.delete(what);
  },
  at: new Map(),                                                          // where each finger was last
  release() { for (const [, h] of TOUCH.held) { TOUCH.press(h.id, h.what, false); h.el.classList.remove("on"); } TOUCH.held.clear(); TOUCH.stick = TOUCH.look = null; TOUCH.move(0, 0); TOUCH.el?.classList.remove("st"); },
  // the stick: -1..1 each way; the four pad keys follow it for everything that only knows "pressed or not"
  move(x, y) { const k = Math.hypot(x, y); TOUCH.x = x; TOUCH.y = y; TOUCH.k = k < 0.14 ? 0 : Math.min(1, k); const m = TOUCH.mode, set = (n, on) => { if (on) { keys.add(n); TOUCH.mine.add(n); } else if (TOUCH.mine.delete(n)) keys.delete(n); }, on = TOUCH.k > 0;
    const foot = m === "foot", fly = m === "heli", jet = m === "jet";
    set("pad-left", on && x < -0.35); set("pad-right", on && x > 0.35);
    if (foot || fly) { set("pad-fwd", on && y > 0.35); set("pad-back", on && y < -0.35); }
    if (foot) set("pad-run", k > 0.93); if (jet) { set("pad-jump", on && y > 0.4); set("pad-run", on && y < -0.4); } },
  mine: new Set(),
  turn(dx, dy) { const g = GUNS[WPN.cur], iy = KEYS.invY ? -1 : 1;
    if (inCockpit()) { P.lookYaw = Math.max(-2.4, Math.min(2.4, P.lookYaw - dx * 0.005 * KEYS.sens)); P.lookPitch = Math.max(-0.9, Math.min(0.7, P.lookPitch - dy * 0.005 * KEYS.sens * iy)); }
    else { const k = 0.0052 * KEYS.sens * (WPN.aimK > 0.5 ? (g.scope ? 0.2 : 0.55) : 1); P.camYaw -= dx * k; P.camPitch = Math.max(armedView() ? -1.1 : -0.3, Math.min(1.15, P.camPitch + dy * k * iy)); }
    P.dragAt = clock.elapsedTime; },
  mark() { TOUCH.el?.querySelector?.('[data-b="aim"]')?.classList.toggle("on", WPN.aim); },
  set(on) { if (on === TOUCH.on) return; TOUCH.on = on; if (on) TOUCH.build(); TOUCH.release(); document.body.classList.toggle("touch", on); TOUCH.mode = ""; TOUCH.hint?.(on); resize(); },
  build() {
    if (TOUCH.el) return; const el = TOUCH.el = document.createElement("div"); el.id = "tZone"; el.innerHTML = '<div id="tStick"><i></i></div><div id="tBtns"></div><div id="tAct"></div><div id="tFly"></div>'; playUI.prepend(el);
    const st = el.querySelector("#tStick"), R = 54, at = TOUCH.at;
    el.addEventListener("touchstart", e => e.preventDefault(), { passive: false });                       // (no made-up mouse clicks, no zooming)
    const down = e => { if (e.pointerType === "mouse" || GAME.state !== "play") return; e.preventDefault(); if (e.isPrimary && (at.size || TOUCH.stick || TOUCH.held.size)) { TOUCH.release(); at.clear(); TOUCH.pinch = 0; }      // (the only finger on the glass: any other was lifted without the page hearing of it)
      const b = e.target.closest?.("[data-w]"); try { el.setPointerCapture(e.pointerId); } catch {}
      if (b) { TOUCH.held.set(e.pointerId, { id: b.dataset.b, what: b.dataset.w, el: b }); b.classList.add("on"); TOUCH.press(b.dataset.b, b.dataset.w, true); at.set(e.pointerId, [e.clientX, e.clientY]); return; }
      if (!TOUCH.stick && e.clientX < innerWidth * 0.42 && e.clientY > innerHeight * 0.3) { const x = Math.max(R + 8, e.clientX), y = Math.min(innerHeight - R - 8, e.clientY); TOUCH.stick = { id: e.pointerId, x, y }; el.classList.add("st"); st.style.left = x + "px"; st.style.top = y + "px"; knob(e); return; }
      at.set(e.pointerId, [e.clientX, e.clientY]); if (!TOUCH.look) TOUCH.look = { id: e.pointerId }; else TOUCH.pinch = 0; };
    const knob = e => { const s = TOUCH.stick; let x = (e.clientX - s.x) / R, y = (e.clientY - s.y) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } st.firstChild.style.transform = `translate(${x * R}px,${y * R}px)`; TOUCH.move(x, -y); };
    const move = e => { if (TOUCH.stick?.id === e.pointerId) return knob(e); const a = at.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; a[0] = e.clientX; a[1] = e.clientY;
      const free = [...at.keys()].filter(i => !TOUCH.held.has(i)); if (free.length === 2) { const [p, q] = free.map(i => at.get(i)), d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (TOUCH.pinch) { const f = TOUCH.pinch / d; if (P.vehicle || P.heli || P.boat || P.mil) P.carZoom = Math.max(0.5, Math.min(P.heli ? 4 : 2.5, P.carZoom * f)); else if (WPN.aim && GUNS[WPN.cur].scope) TOUCH.zoom(f); else P.camDist = Math.max(2.5, Math.min(16, P.camDist * f)); } TOUCH.pinch = d; return; }
      if (TOUCH.held.has(e.pointerId) && !/fire/.test(TOUCH.held.get(e.pointerId).what)) return; TOUCH.turn(dx, dy); };
    const up = e => { if (TOUCH.stick?.id === e.pointerId) { TOUCH.stick = null; el.classList.remove("st"); st.firstChild.style.transform = ""; TOUCH.move(0, 0); } if (TOUCH.look?.id === e.pointerId) TOUCH.look = null; at.delete(e.pointerId); TOUCH.pinch = 0;
      const h = TOUCH.held.get(e.pointerId); if (h) { TOUCH.held.delete(e.pointerId); h.el.classList.remove("on"); if (h.id === "aim") TOUCH.mark(); TOUCH.press(h.id, h.what, false); } };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    const css = document.createElement("style"); css.textContent = TOUCH.CSS; document.body.appendChild(css);
    const top = [...document.querySelectorAll("#playTop button")]; if (top[0]) top[0].innerHTML = '⏸<span class="tx"> Pause</span>'; if (top[1]) top[1].innerHTML = '🗺️<span class="tx"> Map (hold Tab)</span>';
    // the clue journal: a ✕ that is always in sight; the settings: what the fingers do instead of the keys
    const qx = document.createElement("button"); qx.id = "tQuestX"; qx.textContent = "✕"; qx.setAttribute("aria-label", "Close the journal"); qx.onclick = () => questToggle(false); document.body.appendChild(qx);
    const g = document.createElement("div"); g.id = "tGuide"; g.innerHTML = "<h3>👆 Playing with your fingers</h3>" + TOUCH.GUIDE.map(([a, b]) => `<p><b>${a}</b> ${b}</p>`).join(""); if (HELP.el) { HELP.el.classList.add("hk"); HELP.el.append(g); }
    // the map: two fingers zoom it
    const M = new Map(); let d0 = 0; bmc.addEventListener("pointerdown", e => { M.set(e.pointerId, e); d0 = 0; }); addEventListener("pointerup", e => M.delete(e.pointerId)); addEventListener("pointercancel", e => M.delete(e.pointerId));
    bmc.addEventListener("pointermove", e => { if (!M.has(e.pointerId)) return; const o = M.get(e.pointerId); M.set(e.pointerId, e); if (M.size === 1 && e.pointerType !== "mouse") { const w = bmc.getBoundingClientRect().width, k = 2 * MAP_HALF / MAPX.zoom / w; MAPX.cx -= (e.clientX - o.clientX) * k; MAPX.cz -= (e.clientY - o.clientY) * k; clampBig(); MAPX.drawT = 0; } if (M.size !== 2) return; const [a, b] = [...M.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), r = bmc.getBoundingClientRect(); if (d0 && (d / d0 > 1.18 || d / d0 < 0.85)) { bmc.dispatchEvent(new WheelEvent("wheel", { deltaY: d > d0 ? -1 : 1, clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2, cancelable: true })); d0 = d; } else if (!d0) d0 = d; });
    const x = bigMap.querySelector(".close"); x.id = "tMapX"; x.innerHTML = '✕ Close<span class="tx"> (Tab)</span>'; const hint = bigMap.querySelector(".hint"), was = hint.textContent; TOUCH.hint = on => { hint.textContent = on ? "Tap: set a waypoint (tap it again to clear it) · Two fingers: zoom · Drag: move" : was; };
  },
  zoom(f) { const k = TOUCH.zk = (TOUCH.zk ?? 1) * f; if (k < 0.8 || k > 1.25) { TOUCH.zk = 1; scopeZoom(k < 1 ? -1 : 1); } },      // (the scope: a step closer for every quarter the fingers spread)
  GUIDE: [["Left thumb:", "a stick appears where you touch. A little is a walk, pushed right out you run; in a vehicle it steers."], ["Drag anywhere else:", "look round. Two fingers: closer or further away."], ["🎯 and ⊕", "Fire (drag it to aim while you shoot) and aim. ⟳ reloads, ⤒ jumps."], ["Orange buttons:", "what you can do right here: get in, open a shop, climb, take a clue."], ["▲ ▼ Ⓟ", "Gas, brake and reverse, handbrake. 🚪 gets you out, 🎥 is the view from inside, 📣 the horn, 💡 the lights, 🔗 a trailer or a tipping bed. As a passenger: 💺 another seat, 🕹️ the controls."], ["Helicopter:", "⤒ climbs, ⤓ goes down, the stick flies it."], ["Planes:", "▲ is the throttle; once you're fast enough pull the stick up to take off. ▼ slows down and brakes."], ["Tanks:", "↺ ↻ turn the turret, ⇡ ⇣ lift the gun."], ["The gun's picture:", "tap it for all your weapons. Tap a gun to take it, the middle for another look."], ["At the top:", "⏸ pause, 🗺️ the map (tap it to be shown the way), 🔫 the nearest gun shop, 👥 play with friends, 💬 chat, 📱 your phone (cars, a helicopter, a cab). The yellow card is the clue journal."]],
  // once a frame: the buttons for what you're doing, and the F and G actions within reach
  update() {
    if (!TOUCH.on) return; const m = TOUCH.now(), v = P.vehicle, u = P.mil, has = { fire: m === "car" ? armed() : m === "heli" ? !!u?.weapon : m === "foot" ? true : m === "seat" ? CREW.shoot() || CREW.on() : !!u?.weapon, alt: !!u?.alt, aim: armed(), load: armed(), hitch: !!v && (!!v.trailer || !!v.bed || !!v.haul), cam: m !== "seat" || !!P.ride?.eye, take: m === "seat" && P.ride.netBy == null && (CREW.air() ? !P.ride.flight : !P.ride.ai && !P.ride.policeDriving) }, sig = m + Object.values(has).map(Number).join("");
    if (sig !== TOUCH.mode + (TOUCH.sig ?? "")) { if (m !== TOUCH.mode) TOUCH.release(); TOUCH.mode = m; TOUCH.sig = sig.slice(m.length); const live = new Set([...TOUCH.held.values()].map(h => h.id)); if (!live.size) TOUCH.el.querySelector("#tBtns").innerHTML = TOUCH.SETS[m].filter(b => has[b[0]] !== false).map(([id, face, name, r, b, s, w]) => `<button data-b="${id}" data-w="${w}" aria-label="${name}" title="${name}" style="right:${r}px;bottom:${b}px;width:${s}px;height:${s}px;font-size:${Math.round(s * 0.42)}px">${face}</button>`).join(""); else TOUCH.sig = "?"; if (m !== "foot" && m !== "seat") WPN.aim = false; playUI.classList.toggle("drv", m === "car"); playUI.classList.toggle("rid", /heli|jet|tank|boat/.test(m)); TOUCH.el.classList.toggle("off", m === "none"); TOUCH.mark(); }
    const pan = (Q.open ? 1 : 0) + (SHOPUI.open || HELP.open ? 2 : 0); if (pan !== TOUCH.pan) { TOUCH.pan = pan; document.body.classList.toggle("tquest", pan % 2 === 1); document.body.classList.toggle("tpan", pan > 0); }
    if (/heli|jet|tank|boat/.test(m)) { const t = (TOUCH.whereEl ??= document.getElementById("playWhere")).textContent.split(" · ").slice(1).join(" · "); if (t !== TOUCH.fly) TOUCH.el.querySelector("#tFly").textContent = TOUCH.fly = t; }
    if (WPN.aim && !armed()) { WPN.aim = false; TOUCH.mark(); }
    const act = m === "foot" ? lastPrompt || (P.stunt?.off && !LIFT.on ? "<kbd>F</kbd>Hop off" : "") : ""; if (act !== TOUCH.act) { TOUCH.act = act; TOUCH.el.querySelector("#tAct").innerHTML = act.split("<kbd>").slice(1).map(p => { const [k, t] = p.split("</kbd>"); return `<button data-b="act" data-w="=${k === KEYS.label("g") ? "g" : "f"}">${t.replace(/&nbsp;/g, "").trim()}</button>`; }).join(""); }
  },
  // what the hints say on a touch screen
  say(t) { return TOUCH.on ? String(t).replace(/Stop before you get out \(Space\)/, "Stop before you get out (hold ▼)").replace(/\(hold Shift or Q[^)]*\), then press F( to get out)?/, "(hold ⤓), then tap 🚪").replace(/\(F to hop off\)/, "(tap Hop off to let go)").replace(/\bF or G to get off/, "Tap 🚪 to get off").replace(/\bPress G to get off/, "Tap 🚪 to get off").replace(/\bN changes seat/, "💺 changes seat").replace(/\bG gets (you |)(off|down|out)/g, "🚪 gets $1$2").replace(/\bC looks out/, "🎥 looks out").replace(/\bF takes the controls/, "🕹️ takes the controls").replace(/\(Shift swims faster\.\)/, "(Push the stick right out to swim faster.)").replace(/press R to hitch/, "tap 🔗 to hitch").replace(/Press Y to be shown the way\.?/, "Tap the 🔫 button at the top to be shown the way.").replace(/ W for throttle, A\/D.*$/, " ▲ is the throttle, the stick steers, 🚪 gets you out.").replace(/, then hold Space to lift off.*$/, ", then hold ⤒ to lift off. The stick flies it.").replace(/: W adds throttle.*?hold Space above (.*?) to take off.*$/, ": hold ▲ for the throttle, and above $1 pull the stick up to take off.").replace(/\bPress F\b/g, "Tap the action button").replace(/\bPress J\b/g, "Tap the clue card").replace(/\bPress R\b/g, "Tap ⟳").replace(/\bPress ([UTCLHK])\b/g, (m, k) => ({ U: "Tap 📱", T: "Tap 💬", C: "Tap 🎥", L: "Tap 💡", H: "Tap 📣", K: "Use the phone 📱" })[k]) : t; },
  // Start or Continue tapped (on a phone the page round this one turns the screen: assets/app/phone.html): the whole screen, on its side, and it doesn't go dark
  async wide() { if (!TOUCH.on) return; try { if (parent !== self && parent.wide) await parent.wide(); else { if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: "hide" }); await screen.orientation?.lock?.("landscape"); } } catch {} try { TOUCH.awake = await navigator.wakeLock?.request("screen"); } catch {} },
  CSS: `:root{--st:env(safe-area-inset-top);--sr:env(safe-area-inset-right);--sb:env(safe-area-inset-bottom);--sl:env(safe-area-inset-left)}
#tZone{position:absolute;inset:0;display:none;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
body.touch{touch-action:none;overscroll-behavior:none;-webkit-tap-highlight-color:transparent}body.touch #tZone{display:block}#tZone.off #tBtns,#tZone.off #tAct{display:none}
#tStick{position:absolute;width:128px;height:128px;margin:-64px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(10,14,22,.25);opacity:0;pointer-events:none}#tZone.st #tStick{opacity:1}
#tStick i{position:absolute;left:36px;top:36px;width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.55);box-shadow:0 2px 8px rgba(0,0,0,.4)}
#tZone:not(.st)::after{content:"";position:absolute;left:calc(var(--sl) + 44px);bottom:44px;width:88px;height:88px;border-radius:50%;border:2px dashed rgba(255,255,255,.28)}#tZone.off::after{display:none}
#tBtns{position:absolute;right:var(--sr);bottom:var(--sb);width:0;height:0}
#tBtns button{position:absolute;border-radius:50%;border:2px solid rgba(255,255,255,.4);background:rgba(12,17,25,.5);color:#fff;padding:0;line-height:1;touch-action:none;display:flex;align-items:center;justify-content:center;text-shadow:0 1px 3px #000}
#tBtns button.on,#tAct button.on{background:rgba(240,160,48,.85);border-color:#ffd08a}#tBtns [data-b=gas]{border-color:rgba(120,230,140,.7)}#tBtns [data-b=brake]{border-color:rgba(255,120,110,.7)}
#tAct{position:absolute;right:calc(var(--sr) + 168px);bottom:20px;display:flex;flex-direction:column;gap:8px;align-items:flex-end}
#tAct button{max-width:min(46vw,300px);min-height:46px;padding:8px 16px;border-radius:23px;border:2px solid #f0a030;background:rgba(16,22,30,.78);color:#fff;font:600 14px/1.2 system-ui,sans-serif;touch-action:none}
body.touch #tMapX .tx{display:none}body.touch #tMapX{left:auto;position:absolute;top:calc(var(--st) + 10px);right:calc(var(--sr) + 10px);padding:12px 18px;border-radius:12px;border:none;background:#f0a030;color:#1b1b1b;font:700 15px system-ui,sans-serif}
.keyJ::after{content:" · J"}body.touch .keyJ::after{content:none}body.touch #playPad,body.touch #prompt,body.touch #menu .keys,body.touch #playTop .tx,body.touch #xhair span,body.touch #wpnHud .slots{display:none!important}
body.touch #mmap,body.touch #playUI.rig #mmap{left:calc(var(--sl) + 10px)!important;top:8px!important;bottom:auto!important;width:104px!important;height:104px!important;transform:none!important}
body.touch #vitals{left:calc(var(--sl) + 124px)!important;top:12px!important;width:130px!important}
body.touch #feed{left:calc(var(--sl) + 124px)!important;top:62px!important;max-width:min(270px,34vw)!important}body.touch #feed .fi{font-size:11.5px;padding:5px 9px}body.touch #feed .fi:nth-child(n+3){display:none}
body.touch #playTop{top:8px!important;padding:3px 4px 3px 10px!important;font-size:11px!important;gap:5px!important}body.touch #playTop button{min-width:40px;min-height:36px;padding:4px 9px;font-size:13px}body.touch #playWhere{max-width:15vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
body.touch #hudDock{top:8px!important;bottom:auto!important;right:calc(var(--sr) + 10px)!important}body.touch #hudDock button{width:40px!important;height:40px!important;font-size:18px!important}
body.touch #stars{top:54px!important;right:calc(var(--sr) + 10px)!important;font-size:19px!important}body.touch #cash{top:78px!important;right:calc(var(--sr) + 10px)!important;font-size:17px!important}
body.touch #chasers{top:100px!important;right:calc(var(--sr) + 10px)!important;font-size:11px!important;padding:4px 8px}
body.touch #huntCard,body.touch #questCard{top:58px!important;right:calc(var(--sr) + 128px)!important;width:150px!important;font-size:10.5px!important;padding:5px 8px!important}body.touch #huntCard span,body.touch #questCard span{display:none}
body.touch #wpnHud{left:50%!important;right:auto!important;bottom:6px!important;transform:translateX(-50%);min-width:0!important;padding:4px 10px!important;font-size:12px!important;pointer-events:auto;text-align:center}body.touch #wpnHud img{height:34px!important;margin:0 auto 2px!important}body.touch #wpnHud b{font-size:13px}body.touch #playUI.drv #wpnHud{left:auto!important;right:calc(53% + 50px)!important;transform:none!important}
body.touch #speedo{left:50%!important;bottom:0!important;transform:translateX(-50%) scale(.5)!important;transform-origin:center bottom!important}body.touch #playUI.drv #speedo{left:47%!important}
body.touch #mpTeam{left:calc(var(--sl) + 10px)!important;top:120px!important;transform:none!important;width:112px}body.touch #mpChat{left:calc(var(--sl) + 124px)!important;top:104px;bottom:auto!important;max-width:34vw}
#tFly{position:absolute;left:36%;bottom:62px;transform:translateX(-50%);display:none;white-space:nowrap;color:#ffd28a;font:700 13px system-ui,sans-serif;text-shadow:0 1px 3px #000,0 0 2px #000}#playUI.rid #tFly{display:block}body.touch #playUI.rid #playWhere{display:none}body.touch #playUI.rid #wpnHud{left:36%!important}
#tQuestX{display:none}body.touch.tquest #tQuestX{display:block;position:fixed;z-index:41;top:calc(var(--st) + 8px);right:calc(var(--sr) + 8px);width:48px;height:48px;border-radius:50%;border:2px solid #ffe9c2;background:#5b3d18;color:#ffe9c2;font:700 20px system-ui,sans-serif}
body.touch.tpan #hudDock{display:none!important}#tGuide{display:none}body.touch #tGuide{display:block;font-size:14px;line-height:1.45}#tGuide h3{margin:12px 0 4px;color:#ffd23a;font-size:16px}#tGuide p{margin:6px 0}#tGuide b{color:#ffd28a}body.touch .hk>:nth-child(n+3):not(#tGuide){display:none!important}body.touch #helpClose{min-width:46px;min-height:42px}
@media (max-width:740px){body.touch #playWhere{display:none}body.touch #vitals{width:84px!important}}
body.touch #gunShop{max-height:calc(100dvh - 12px);overflow:auto;touch-action:pan-x pan-y}body.touch #gunShop button{min-height:38px;padding:7px 14px}
body.touch input,body.touch textarea{font-size:16px!important}
@media (max-height:520px){body.touch #menu .card{width:min(680px,94vw);padding:12px 18px;max-height:calc(100dvh - 12px);overflow:auto;touch-action:pan-x pan-y}body.touch #menu h1{font-size:19px}body.touch #menu .card button{margin-top:6px;min-height:40px;padding:7px 10px}body.touch #menu .tag{margin:2px 0}}`,
};
if (!globalThis.process?.versions?.node || globalThis.__touch) {
  globalThis.__say = TOUCH.say;
  if (HANDHELD || globalThis.matchMedia?.("(pointer: coarse)")?.matches) TOUCH.set(true);
  addEventListener("pointerdown", e => { if (e.pointerType === "touch" || e.pointerType === "pen") TOUCH.set(true); else if (e.pointerType === "mouse" && !HANDHELD) TOUCH.set(false); }, true);
  for (const id of ["mStart", "mContinue"]) document.getElementById(id)?.addEventListener("click", () => TOUCH.wide());
  document.addEventListener("gesturestart", e => e.preventDefault()); document.addEventListener("dblclick", e => { if (TOUCH.on) e.preventDefault(); });
  if (HANDHELD) { renderer.capabilities.maxTextureSize = Math.min(renderer.capabilities.maxTextureSize, 1024);                       // (pictures are made smaller on their way to the graphics chip)
    renderer.domElement.addEventListener("webglcontextlost", () => { if (GAME.state === "play") pauseGame(); setTimeout(() => location.reload(), 400); }); }       // (the phone took the graphics memory back: start again, the save is kept)
  if (/^http/.test(location.protocol)) for (const [rel, href] of [["manifest", "assets/app/app.json"], ["apple-touch-icon", "assets/app/icon-180.png"]]) { const l = document.createElement("link"); l.rel = rel; l.href = href; document.head.append(l); }
}
/* ==== TOUCH END ==== */
