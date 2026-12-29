/* ==== GUIDEWIN START ==== */
/* ---- two windows (tools/ui/guide.js): Settings (O, ⚙️: sound, voices, peace mode, your keys) and the Guide (F1, 📖: how everything works, a
   chapter at a time). HELP.open is true while either is; HELP.page says which. The chapters are the sec(...) texts above. ---- */
{
  const g = HELP.guide = document.createElement("div"); g.id = "guideWin"; HELP.el.id = "setWin"; HELP.el.classList.add("uiWin"); g.classList.add("uiWin"); g.style.display = "none"; g.setAttribute?.("role", "dialog");
  g.innerHTML = `<div class="uiHead"><h2>📖 Guide</h2><button data-go="settings">⚙️ Settings</button><button data-go="">✕</button></div><div class="gIn"><nav></nav><section></section></div>`;
  const nav = g.querySelector("nav"), body = g.querySelector("section"), S = [...HELP.el.querySelectorAll(".gsec")], show = i => { S.forEach((s, k) => (s.style.display = k === i ? "" : "none")); [...(nav.children ?? [])].forEach((b, k) => b.classList.toggle("on", k === i)); body.scrollTop = 0; };
  S.forEach((s, i) => { const b = document.createElement("button"); b.textContent = s.dataset.t; b.onclick = () => show(i); nav.append(b); body.append(s); }); show(0);
  g.addEventListener("click", e => { const b = e.target.closest?.("[data-go]"); if (b) b.dataset.go ? helpToggle(true, b.dataset.go) : helpToggle(false); }); document.body.appendChild(g);
  const st = document.createElement("style"); st.textContent = `
#menu #mHelp,#menu #mGuide{width:calc(50% - 4px);float:left}#menu #mGuide{float:right}#mGuide~*{clear:both}
.uiWin{background:#10161ff2!important;border-radius:16px!important;border:1px solid #ffffff24!important;scrollbar-width:thin;scrollbar-color:#5a6a7c transparent}
#guideWin{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(860px,94vw);height:min(600px,88vh);padding:16px 20px;color:#eef;font:14px/1.45 system-ui,sans-serif;z-index:40;box-shadow:0 10px 40px #000a;box-sizing:border-box}
.uiHead{display:flex;align-items:center;gap:8px;margin-bottom:12px}.uiHead h2{flex:1;margin:0;font-size:22px}.uiHead button,#helpClose,#goGuide{min-height:36px;padding:6px 13px!important;border-radius:9px;border:1px solid #ffffff30;background:#ffffff14;color:#fff;font:600 14px system-ui,sans-serif!important;cursor:pointer}.uiHead button:hover,#helpClose:hover,#goGuide:hover{background:#ffffff2a}
.gIn{display:flex;gap:16px;height:calc(100% - 52px)}.gIn nav{flex:0 0 200px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;scrollbar-width:thin}.gIn nav button{text-align:left;padding:8px 11px;border-radius:9px;border:0;background:transparent;color:#cfdae6;font:600 13.5px system-ui,sans-serif;cursor:pointer}.gIn nav button:hover{background:#ffffff14}.gIn nav button.on{background:#f0a030;color:#1b1b1b}
.gIn section{flex:1;min-width:0;overflow-y:auto;padding-right:8px;scrollbar-width:thin}.gIn section h3{margin:2px 0 10px!important;font-size:18px!important}.gIn td{padding:6px 10px 6px 0!important;border-bottom:1px solid #ffffff12}
@media (max-width:720px){.gIn{flex-direction:column;gap:8px}.gIn nav{flex:none;flex-direction:row;overflow-x:auto}.gIn nav button{white-space:nowrap}.gIn section{flex:1}}
body.touch #hudDock .guideB,body.touch .gIn{display:none}body.touch #guideWin{height:auto;max-height:88vh;overflow-y:auto}`; document.body.appendChild(st);
  const b = document.createElement("button"); b.className = "guideB"; b.textContent = "📖"; b.title = "Guide (F1)"; b.onclick = () => helpToggle(true, "guide"); PHONE.dock?.append(b);
  for (const [id, page] of [["goGuide", "guide"], ["mGuide", "guide"]]) { const e = document.getElementById(id); if (e) e.onclick = () => helpToggle(true, page); }
  HELP.toggle = helpToggle;
}
/* ==== GUIDEWIN END ==== */
