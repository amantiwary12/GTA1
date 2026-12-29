/* ==== ICONS START ==== */
/* ---- every emoji is drawn as a vector icon (tools/ui): the texts in the code keep their emoji as short names ("🚁 Your helicopter"), and
   just before anything is shown they become SVG shapes, the same on every device. In the page an observer swaps them in each new text
   (before the browser paints it); on canvases (the maps, the signs) fillText and measureText draw the shape. Shapes: Material Design Icons
   (Apache 2.0, tools/ui/LICENSE.txt); a new emoji needs a line in tools/ui/map.txt, then make.mjs and install.mjs. ---- */
const ICON = /*DATA*/, ICON_RE = new RegExp(`(?:${Object.keys(ICON).join("|")})\\ufe0f?`, "gu"), ICON_ONE = new RegExp(ICON_RE.source, "u"), ICON_P = new Map();
const iconOf = t => ICON[t.replace("\ufe0f", "")], iconSvg = t => { const [d, c] = iconOf(t); return `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"${c ? ` style="--ic:${c}"` : ""}><path fill="currentColor" d="${d}"/></svg>`; };
function iconText(p, t) {                                  // a text inside a drawing (the weapon wheel's prices): the icon goes before what's left of it
  const rest = t.replace(ICON_RE, "").trim(), z = +(p.getAttribute("font-size") ?? 12), x = +(p.getAttribute("x") ?? 0), y = +(p.getAttribute("y") ?? 0), w = rest.length * z * 0.56, g = document.createElementNS("http://www.w3.org/2000/svg", "path"), tr = p.getAttribute("transform");
  g.setAttribute("d", iconOf(t.match(ICON_ONE)[0])[0]); g.setAttribute("fill", p.getAttribute("fill") ?? "currentColor"); g.setAttribute("transform", `${tr ?? ""} translate(${x - w / 2 - z * 0.6} ${y - z * 0.92}) scale(${z * 1.1 / 24})`); p.textContent = rest; if (rest) p.setAttribute("x", x + z * 0.6); p.before(g);
}
function iconize(root) {                                    // the texts under root (or root itself, a text)
  const L = []; if (root.nodeType === 3) L.push(root); else if (root.nodeType === 1 && ICON_ONE.test(root.textContent)) { const w = document.createTreeWalker(root, 4); while (w.nextNode()) L.push(w.currentNode); }
  for (const n of L) {
    const t = n.nodeValue, p = n.parentElement; if (!p || !ICON_ONE.test(t)) continue; if (p.tagName === "text") { iconText(p, t); continue; }
    if (p.closest("svg,script,style,textarea,option,title")) continue;
    const f = document.createElement("template"); let i = 0, h = ""; const esc = s => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
    for (const m of t.matchAll(ICON_RE)) { h += esc(t.slice(i, m.index)) + iconSvg(m[0]); i = m.index + m[0].length; } f.innerHTML = h + esc(t.slice(i)); n.replaceWith(f.content);
  }
}
if (globalThis.MutationObserver && document.createTreeWalker) {
  const st = document.createElement("style"); st.textContent = `.ic{display:inline-block;width:1.2em;height:1.2em;vertical-align:-.24em;color:var(--ic,currentColor);flex:none;pointer-events:none}button .ic,.tp-b .ic,#playTop .ic,#quest .ic{color:currentColor}#hudDock button .ic{width:24px;height:24px}`; document.head.appendChild(st);
  iconize(document.body); new MutationObserver(L => { for (const m of L) if (m.type === "characterData") iconize(m.target); else for (const n of m.addedNodes) if (n.isConnected) iconize(n); }).observe(document.body, { childList: true, subtree: true, characterData: true });
}
if (globalThis.CanvasRenderingContext2D?.prototype?.fillText && globalThis.Path2D) {
  const C = CanvasRenderingContext2D.prototype, fill = C.fillText, stroke = C.strokeText, measure = C.measureText, path = t => { const d = iconOf(t)[0]; let p = ICON_P.get(d); if (!p) ICON_P.set(d, p = new Path2D(d)); return p; };
  const px = c => +(/([\d.]+)px/.exec(c.font)?.[1] ?? 10), parts = t => { const o = []; let i = 0; for (const m of t.matchAll(ICON_RE)) { if (m.index > i) o.push([0, t.slice(i, m.index)]); o.push([1, m[0]]); i = m.index + m[0].length; } if (i < t.length) o.push([0, t.slice(i)]); return o; };
  const wide = (c, P, s) => P.reduce((w, [k, t]) => w + (k ? s * 1.15 : measure.call(c, t).width), 0);
  C.measureText = function (t) { t = String(t); return ICON_ONE.test(t) ? { width: wide(this, parts(t), px(this)) } : measure.call(this, t); };
  const draw = (line, plain) => function (t, x, y, max) {
    t = String(t); if (!ICON_ONE.test(t)) return max === undefined ? plain.call(this, t, x, y) : plain.call(this, t, x, y, max);
    const s = px(this), P = parts(t), w = wide(this, P, s), a = this.textAlign, b = this.textBaseline, lw = this.lineWidth, k = s * 1.1 / 24, only = P.length === 1; this.save(); this.translate(x, y); if (max < w) this.scale(max / w, 1);
    let q = a === "center" ? -w / 2 : a === "right" || a === "end" ? -w : 0; const mid = b === "middle" ? 0 : b === "top" || b === "hanging" ? s * 0.5 : b === "bottom" || b === "ideographic" ? -s * 0.5 : -s * 0.35; this.textAlign = "left";
    for (const [icon, v] of P) { if (!icon) { plain.call(this, v, q, 0); q += measure.call(this, v).width; continue; } this.save(); this.translate(q + s * 0.025, mid - s * 0.55); this.scale(k, k); if (line) { this.lineWidth = lw / k; this.stroke(path(v)); } else { if (only && iconOf(v)[1]) this.fillStyle = iconOf(v)[1]; this.fill(path(v)); } this.restore(); q += s * 1.15; }
    this.restore();
  };
  C.fillText = draw(false, fill); C.strokeText = draw(true, stroke);
}
/* ==== ICONS END ==== */
