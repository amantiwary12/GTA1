/* ==== MATES START ==== */
/* ---- where your team is (tools/voice/mates.js): on both maps a disc in the teammate's colour with their initial, which way they face and a
   pulse, held at the rim when they're off the map, with their names on the big one; in the world a ring round their feet, their shape seen
   through walls, their name at any distance, and an arrow at the edge of the picture when they're out of it. In a deathmatch none of this
   shows: there the names and the map only speak in a reveal (dmShows). ---- */
const MATES = { mats: new Map(), ring: null, rings: new Map(), taken: [], view: V(0, 0, 0), n: V(0, 1, 0), up: V(0, 1, 0) };
function mateBlip(ctx, b, x, y, s, rot) {
  const m = b.mate, k = (performance.now() / 1300 + m.slot * 0.17) % 1, r = 8 * s;
  ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.arc(0, 0, r + 11 * s * k, 0, 6.283); ctx.globalAlpha = 0.75 * (1 - k); ctx.lineWidth = 2.5 * s; ctx.strokeStyle = b.col; ctx.stroke(); ctx.globalAlpha = 1;
  ctx.save(); ctx.rotate(rot); ctx.beginPath(); ctx.moveTo(0, -r - 7 * s); ctx.lineTo(6 * s, -r + 1.5 * s); ctx.lineTo(-6 * s, -r + 1.5 * s); ctx.closePath(); ctx.fillStyle = b.col; ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6 * s; ctx.stroke(); ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fillStyle = m.cur?.d ? "#5a626c" : b.col; ctx.fill(); ctx.lineWidth = 2 * s; ctx.strokeStyle = "#fff"; ctx.stroke();
  ctx.fillStyle = "#10151c"; ctx.font = `800 ${11 * s}px "Segoe UI",sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(m.cur?.d ? "💀" : [...m.name][0]?.toUpperCase() ?? "?", 0, 0.7 * s); ctx.restore();
}
function mateMini(ctx, b, x, y, R, s, rot) {                // the minimap: held at its rim, pointing the way, with how far it is
  const dx = x - R, dy = y - R, d = Math.hypot(dx, dy), lim = R - 13 * s; if (d <= lim) return mateBlip(ctx, b, x, y, s, rot);
  const ex = R + dx * lim / d, ey = R + dy * lim / d; mateBlip(ctx, b, ex, ey, s * 0.85, Math.atan2(dx, -dy));
  if (NET.members.size > 5) return; const p = playerPos(), t = netDist(Math.hypot(b.x - p.x, b.z - p.z)), q = lim - 21 * s; ctx.font = `700 ${10 * s}px "Segoe UI",sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineWidth = 3 * s; ctx.strokeStyle = "rgba(0,0,0,.8)"; ctx.fillStyle = "#fff"; ctx.strokeText(t, R + dx * q / d, R + dy * q / d); ctx.fillText(t, R + dx * q / d, R + dy * q / d);
}
function mateBig(ctx, b, x, y, S, s) {                      // the big map: with the name, never on top of another teammate's
  const e = 18 * s, cx = Math.max(e, Math.min(S - e, x)), cy = Math.max(e, Math.min(S - e, y)), off = cx !== x || cy !== y, p = playerPos(), t = `${b.mate.name} · ${netDist(Math.hypot(b.x - p.x, b.z - p.z))}`;
  mateBlip(ctx, b, cx, cy, s * 1.15, off ? Math.atan2(x - cx, cy - y) : b.yaw != null ? Math.PI - b.yaw : 0);
  ctx.font = `700 ${13 * s}px "Segoe UI",sans-serif`; const w = (ctx.measureText(t)?.width ?? t.length * 7 * s) + 14 * s, h = 20 * s, lx = cx + 20 * s + w > S ? cx - 20 * s - w : cx + 20 * s; let ly = cy - h / 2;
  for (let i = 0; i < 15 && MATES.taken.some(q => lx < q[0] + q[2] && lx + w > q[0] && ly < q[1] + h && ly + h > q[1]); i++) ly += (cy > S / 2 ? -1 : 1) * (h + 2 * s);
  MATES.taken.push([lx, ly, w]); ctx.fillStyle = "rgba(8,12,18,.88)"; ctx.fillRect(lx, ly, w, h); ctx.lineWidth = 1.8 * s; ctx.strokeStyle = b.col; ctx.strokeRect(lx, ly, w, h); ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(t, lx + 7 * s, ly + h / 2 + 0.5 * s);
}
// the name over a teammate: v (the spot over their head) becomes the place on the screen (-1 to 1); false: not shown
function matePlace(m, v, d, el) {
  const q = MATES.view.copy(v).applyMatrix4(camera.matrixWorldInverse), front = q.z < -0.1; v.project(camera);
  const k = DM.on ? 1.05 : 0.96, on = front && Math.abs(v.x) < k && Math.abs(v.y) < k, edge = !on && !DM.on;
  if (el._e !== edge) { el._e = edge; el.classList.toggle("edge", edge); }
  if (on) return DM.on ? d < 3000 : true;
  if (!edge || (SPEC.on && m.id === SPEC.id)) return false;
  let closer = 0; for (const o of NET.members.values()) if (o !== m && o.online && o.cur && (o.far ?? 1e9) < d) closer++; if (closer > 5) return false;      // (the six nearest)
  let x = front ? v.x * camera.aspect : q.x, y = front ? v.y : -Math.abs(q.z) * 0.6; const l = Math.hypot(x, y) || 1; x /= l; y /= l;
  el._ar ??= mkEl2("u", "", el); const a = Math.round(Math.atan2(x, y) * 57.3); if (el._a !== a) { el._a = a; el._ar.style.transform = `rotate(${a}deg)`; }
  v.x = x * 0.56; v.y = y * 0.62; return true;      // (inside the lists and panels along the edges)
}
// a teammate in the world: the ring and the shape behind walls. The shape is drawn where something stands in front of it; every point is
// moved 0.8 m towards you first, so the body itself (an arm before the chest) doesn't count as something
function mateMat(col) {
  let t = MATES.mats.get(col); if (t) return t;
  t = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45, depthWrite: false, depthFunc: THREE.GreaterDepth, fog: false, toneMapped: false });
  t.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nmvPosition.xyz *= 1.0 - min(0.5, 0.8 / max(0.8, -mvPosition.z)); gl_Position = projectionMatrix * mvPosition;"); };
  t.customProgramCacheKey = () => "mate"; MATES.mats.set(col, t); return t;
}
function mateGlow(m, c) {
  const av = m.av, show = !DM.on;
  if (!av.glow) {
    const col = netColor(m), L = []; av.model.traverse(o => { if (o.isSkinnedMesh && !(o.material?.alphaTest > 0)) L.push(o); });
    av.glow = L.map(o => { const x = new THREE.SkinnedMesh(o.geometry, mateMat(col)); x.bind(o.skeleton, o.bindMatrix); x.position.copy(o.position); x.quaternion.copy(o.quaternion); x.scale.copy(o.scale); x.renderOrder = 5; x.castShadow = false; x.frustumCulled = false; o.parent.add(x); return x; });
    let rm = MATES.rings.get(col); if (!rm) MATES.rings.set(col, rm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    av.ring = new THREE.Mesh(MATES.ring ??= new THREE.RingGeometry(0.52, 0.66, 40).rotateX(-Math.PI / 2), rm); av.ring.renderOrder = 4; av.ring.position.y = 0.05; av.root.add(av.ring);
  }
  for (const x of av.glow) if (x.visible !== show) x.visible = show;
  av.ring.visible = show && !c.d && !c.sw; if (!av.ring.visible) return;
  const h = terrainHeight(c.x, c.z), n = MATES.n.set(0, 1, 0); if (Math.abs(h - c.y) < 0.4) { n.set(terrainHeight(c.x - 0.5, c.z) - terrainHeight(c.x + 0.5, c.z), 1, terrainHeight(c.x, c.z - 0.5) - terrainHeight(c.x, c.z + 0.5)).normalize(); n.applyAxisAngle(MATES.up, -c.yaw); }
  av.ring.quaternion.setFromUnitVectors(MATES.up, n); const p = 1 + 0.08 * Math.sin(performance.now() / 260); av.ring.scale.set(p, 1, p);
}
{
  const st = document.createElement("style"); st.textContent = `
.mpTag b{border-width:1.5px;box-shadow:0 0 9px -1px var(--c)}
.mpTag.talk b{background:var(--c);color:#10151c;text-shadow:none}
.mpTag u{display:none}.mpTag.edge i,.mpTag.edge:after{display:none}.mpTag.edge b{font-size:12px;padding:1px 7px}
.mpTag.edge u{display:block;order:-1;width:24px;height:24px;text-decoration:none}
.mpTag.edge u:before{content:"";display:block;margin:0 auto;width:0;height:0;border:8px solid transparent;border-top-width:0;border-bottom:14px solid var(--c);filter:drop-shadow(0 0 2px #000)}
@media (max-height:780px) and (min-width:900px){body:not(.touch) #mpTeam{left:374px;top:62px;width:172px;transform:none}}`;      // (a laptop's low screen: beside the messages, not under the chat)
  document.body.appendChild(st);
}
/* ==== MATES END ==== */
