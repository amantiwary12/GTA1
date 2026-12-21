  const PI = Math.PI, D2R = PI / 180, sgn = v => v < 0 ? -1 : 1, lerp = (a, b, t) => a + (b - a) * t;
  let seed = 7; const rr = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const canvas = (w, h = w) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
  const ctex = (cv, srgb = true, wrap = true) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  // a small painted sky and ground: what paint, glass and bare metal reflect
  const ENV = (() => {
    const W = 256, H = 128, d = new Uint8Array(W * H * 4), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const e = (y / (H - 1) - 0.5) * PI, az = x / W * PI * 2, ridge = 0.05 + 0.03 * Math.sin(az * 3) + 0.02 * Math.sin(az * 11 + 1);
      let c = e > ridge ? mix([226, 232, 236], [70, 118, 176], Math.min(1, (e - ridge) / 0.95) ** 0.6) : e > 0 ? [74, 80, 70] : mix([128, 122, 108], [58, 55, 48], Math.min(1, -e / 0.7));
      const cloud = e > 0.12 ? Math.max(0, Math.sin(az * 5 + e * 9) * Math.sin(az * 2 - e * 14 + 2) - 0.25) : 0; c = mix(c, [250, 250, 250], Math.min(1, cloud * 1.3));
      const sd = Math.acos(Math.min(1, Math.cos(e) * Math.cos(0.75) * Math.cos(az - 1.1) + Math.sin(e) * Math.sin(0.75))); c = mix(c, [255, 252, 240], Math.max(0, 1 - sd / 0.32) ** 1.5);
      d.set([c[0], c[1], c[2], 255], (y * W + x) * 4);
    }
    const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  })();
  // ---- paint: panel lines, rivets, hatches, grime (tiles every `tile` metres; drawn near-white and tinted by the colour) ----
  function panels(N, cells, { rivet = true, grime = 0.5, armour = false, camo = null, corr = false } = {}) {
    const [cm, m] = canvas(N), [cb, b] = canvas(N), wrap = f => { for (const ox of [0, -N, N]) for (const oy of [0, -N, N]) { m.save(); m.translate(ox, oy); f(m); m.restore(); } };
    m.fillStyle = camo ? camo[0] : "#f4f4f2"; m.fillRect(0, 0, N, N); b.fillStyle = "#808080"; b.fillRect(0, 0, N, N);
    if (camo) for (let i = 0; i < 15 * (camo.length - 1); i++) {            // big soft-cornered camouflage shapes
      const x = rr() * N, y = rr() * N, col = camo[1 + i % (camo.length - 1)], R = N * (0.05 + rr() * 0.085), k = 9, pts = [], st = rr() * 6, el = 0.45 + rr() * 0.4;
      for (let j = 0; j < k; j++) { const a = j / k * PI * 2, r = R * (0.65 + rr() * 0.75), px = Math.cos(a) * r * 1.5, py = Math.sin(a) * r * el; pts.push([x + px * Math.cos(st) - py * Math.sin(st), y + px * Math.sin(st) + py * Math.cos(st)]); }
      const md = j => { const p = pts[j % k], q = pts[(j + 1) % k]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; };
      wrap(c => { c.fillStyle = col; c.beginPath(); c.moveTo(...md(0)); for (let j = 1; j <= k; j++) c.quadraticCurveTo(...pts[j % k], ...md(j)); c.fill(); });
    }
    for (let i = 0; i < 90; i++) { const x = rr() * N, y = rr() * N, r = N * (0.03 + rr() * 0.11), k = rr() < 0.55 ? "0,0,0" : "255,250,235"; wrap(c => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${k},${0.07 * grime})`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }); }
    const line = (x0, y0, x1, y1, w = N / 620) => { m.strokeStyle = `rgba(20,22,26,${armour ? 0.5 : 0.42})`; m.lineWidth = w; m.beginPath(); m.moveTo(x0, y0); m.lineTo(x1, y1); m.stroke(); m.strokeStyle = "rgba(255,255,255,0.22)"; m.lineWidth = w * 0.7; m.beginPath(); m.moveTo(x0 + w, y0 + w); m.lineTo(x1 + w, y1 + w); m.stroke(); b.strokeStyle = "#3a3a3a"; b.lineWidth = w * 1.5; b.beginPath(); b.moveTo(x0, y0); b.lineTo(x1, y1); b.stroke(); };
    const rivets = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0), st = N / (armour ? 26 : 95), n = Math.floor(L / st), r = N / (armour ? 260 : 900); for (let i = 1; i < n; i++) { const x = lerp(x0, x1, i / n), y = lerp(y0, y1, i / n); m.fillStyle = "rgba(15,16,20,0.30)"; m.beginPath(); m.arc(x, y, r, 0, 7); m.fill(); if (armour) { m.fillStyle = "rgba(255,255,255,0.20)"; m.beginPath(); m.arc(x - r * 0.3, y - r * 0.3, r * 0.6, 0, 7); m.fill(); } b.fillStyle = armour ? "#e8e8e8" : "#a0a0a0"; b.beginPath(); b.arc(x, y, r, 0, 7); b.fill(); } };
    if (corr) for (let y = 0; y < N; y += N / 64) { const g = m.createLinearGradient(0, y, 0, y + N / 64); g.addColorStop(0, "rgba(0,0,0,0.30)"); g.addColorStop(0.5, "rgba(255,255,255,0.14)"); g.addColorStop(1, "rgba(0,0,0,0.30)"); m.fillStyle = g; m.fillRect(0, y, N, N / 64); const h = b.createLinearGradient(0, y, 0, y + N / 64); h.addColorStop(0, "#303030"); h.addColorStop(0.5, "#d0d0d0"); h.addColorStop(1, "#303030"); b.fillStyle = h; b.fillRect(0, y, N, N / 64); }
    const split = (x, y, w, h, d) => {
      if (d <= 0 || w < N / 9 && h < N / 9) {
        if (!corr) { m.fillStyle = `rgba(${rr() < 0.5 ? "0,0,0" : "255,255,255"},${rr() * 0.05})`; m.fillRect(x, y, w, h); }
        if (rivet) { const i = N / 150; rivets(x + i, y + i, x + w - i, y + i); if (rr() < 0.7) rivets(x + i, y + i, x + i, y + h - i); }
        if (!corr && rr() < 0.3 && w > N / 10 && h > N / 10) {                   // an access hatch
          const hw = w * (0.25 + rr() * 0.3), hh = h * (0.25 + rr() * 0.3), hx = x + w * 0.2, hy = y + h * 0.25, round = rr() < 0.3; m.strokeStyle = "rgba(20,22,26,0.4)"; m.lineWidth = N / 750; b.strokeStyle = "#484848"; b.lineWidth = N / 500;
          for (const c of [m, b]) { c.beginPath(); if (round) c.arc(hx + hw / 2, hy + hh / 2, Math.min(hw, hh) * 0.45, 0, 7); else c.rect(hx, hy, hw, hh); c.stroke(); }
          if (rivet && !round) { rivets(hx, hy + 2, hx + hw, hy + 2); rivets(hx, hy + hh - 2, hx + hw, hy + hh - 2); }
        }
        if (rr() < grime * 0.6) { const sx = x + rr() * w, L = h * (0.5 + rr()), ww = N * (0.004 + rr() * 0.012), g = m.createLinearGradient(0, y, 0, y + L); g.addColorStop(0, "rgba(30,24,18,0.20)"); g.addColorStop(1, "rgba(30,24,18,0)"); m.fillStyle = g; m.fillRect(sx, y, ww, L); }
        return;
      }
      const k = 0.35 + rr() * 0.3;
      if (w > h * (0.8 + rr() * 0.5)) { const c = w * k; line(x + c, y, x + c, y + h); split(x, y, c, h, d - 1); split(x + c, y, w - c, h, d - 1); }
      else { const c = h * k; line(x, y + c, x + w, y + c); split(x, y, w, c, d - 1); split(x, y + c, w, h - c, d - 1); }
    };
    line(0, 0, N, 0); line(0, 0, 0, N); split(0, 0, N, N, cells);
    if (armour) for (let i = 0; i < 260; i++) { const x = rr() * N, y = rr() * N; m.fillStyle = rr() < 0.5 ? "rgba(60,45,30,0.16)" : "rgba(235,225,200,0.16)"; m.fillRect(x, y, 1 + rr() * N / 90, 1 + rr() * N / 300); b.fillStyle = rr() < 0.5 ? "#747474" : "#8c8c8c"; b.beginPath(); b.arc(x, y, N / 160 * rr(), 0, 7); b.fill(); }
    return { map: ctex(cm), bumpMap: ctex(cb, false) };
  }
  const AIRP = panels(1024, 7, { grime: 0.7 }), ARMP = panels(1024, 5, { armour: true, grime: 1 });
  const envM = [];
  const mat = (color, tex, o = {}, tile = 0, env = 0.8) => { const m = new THREE.MeshStandardMaterial({ color, ...(tex || {}), bumpScale: tex ? 1.2 : 1, envMap: ENV, envMapIntensity: env, ...o }); m.userData.env = env; if (tile) m.userData.tile = tile; envM.push(m); return m; };
  const air = (c, r = 0.42, me = 0.25, o = {}) => mat(c, AIRP, { roughness: r, metalness: me, ...o }, 6), arm = (c, o = {}) => mat(c, ARMP, { roughness: 0.72, metalness: 0.18, bumpScale: 2, ...o }, 3.2, 0.45);
  const camo = (cols, tile, armour, o = {}) => mat(0xffffff, panels(1024, armour ? 5 : 7, { armour, camo: cols, grime: 0.9 }), { roughness: armour ? 0.74 : 0.5, metalness: 0.15, bumpScale: armour ? 2 : 1.2, ...o }, tile, 0.45);
  const A = {
    grey: air(0x8f9aa3), lgrey: air(0xb4bdc4), dgrey: air(0x59626b), black: air(0x2b2c2f, 0.34, 0.45), stealth: air(0x4b5158, 0.5, 0.3), white: air(0xf2f4f6, 0.22, 0.05), olive: air(0x545d3d, 0.55, 0.15), blue: air(0x5d6d88, 0.3, 0.6),
    silver: air(0xc9ced3, 0.26, 0.85), belly: air(0x9fabb9, 0.45, 0.15), bronze: air(0x4c4640, 0.3, 0.55), red: air(0xb5201f, 0.3, 0.1), orange: air(0xe0701c, 0.35, 0.1), yellow: air(0xe2a417, 0.4, 0.1), cream: air(0xcfc4a6, 0.5, 0.1), b2: air(0x3c444d, 0.48, 0.35), navy: air(0x1d3566, 0.25, 0.15), lime: air(0xb9d532, 0.25, 0.05),
    green: arm(0x5d6647), tan: arm(0xbda783), brown: arm(0x6f6349), agrey: arm(0x7d8478),
    nato: camo(["#5b6a45", "#3a3d33", "#7a6450"], 6.5, true), wood: camo(["#4d5a3c", "#2f332b", "#66704c"], 7, true), mgs: camo(["#6d7d5c", "#8d7a69", "#454b3d"], 8, true), raf: camo(["#5b6342", "#3c4632", "#6e5f45"], 7, false),
    corr: mat(0x5f6650, panels(1024, 4, { corr: true, rivet: false }), { roughness: 0.5, metalness: 0.35, bumpScale: 3 }, 5),
    rub: mat(0x1c1c1d, null, { roughness: 0.92, metalness: 0 }, 0, 0.3), steel: mat(0x3b3e42, null, { roughness: 0.5, metalness: 0.7 }), gun: mat(0x232528, null, { roughness: 0.42, metalness: 0.75 }), chrome: mat(0xd5d9dd, null, { roughness: 0.14, metalness: 1 }, 0, 1), dark: mat(0x0c0d0f, null, { roughness: 0.85, metalness: 0.1 }, 0, 0.25),
    glass: mat(0x0d141a, null, { roughness: 0.06, metalness: 0.85 }, 0, 1.15), canopy: mat(0x7f9aa8, null, { roughness: 0.03, metalness: 0.5, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide }, 0, 1.4), gold: mat(0xb38a4a, null, { roughness: 0.04, metalness: 0.7, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }, 0, 1.4),
    cloth: mat(0x7c6f4e, null, { roughness: 1, metalness: 0 }, 0, 0.2), suit: mat(0x4d5638, null, { roughness: 0.95, metalness: 0 }, 0, 0.25), lens: mat(0x2a1730, null, { roughness: 0.02, metalness: 0.9 }, 0, 1.4), int: mat(0x4a4f52, null, { roughness: 0.8, metalness: 0.1, side: THREE.DoubleSide }, 0, 0.3),
    run: mat(0xffffff, null, { roughness: 0.62, metalness: 0.35, vertexColors: true }, 0, 0.5),
    amber: new THREE.MeshStandardMaterial({ color: 0xff8a1a, emissive: 0xff7a00, emissiveIntensity: 0.4, roughness: 0.3 }), tail: new THREE.MeshStandardMaterial({ color: 0x8a1010, emissive: 0xff1a10, emissiveIntensity: 0.35, roughness: 0.3 }), navR: new THREE.MeshBasicMaterial({ color: 0xff3020 }), navG: new THREE.MeshBasicMaterial({ color: 0x30ff60 }),
  };
  // ---- markings: one atlas for every number, badge, shark's mouth, grille and window line ----
  const ATLAS = new Map(), [acv, actx] = canvas(2048, 2048); let ax = 4, ay = 4, ah = 0;
  function art(name, w, h, draw) { if (ax + w > 2044) { ax = 4; ay += ah + 8; ah = 0; } actx.save(); actx.translate(ax, ay); actx.beginPath(); actx.rect(0, 0, w, h); actx.clip(); draw(actx, w, h); actx.restore(); ATLAS.set(name, [ax / 2048, 1 - (ay + h) / 2048, w / 2048, h / 2048, w / h]); ax += w + 8; ah = Math.max(ah, h); }
  function word(text, col = "#16181a", h = 64) { const key = text + col, font = `800 ${h * 0.82}px "Arial Narrow",Arial,sans-serif`; actx.font = font; const w = Math.min(1000, Math.max(24, Math.ceil(+actx.measureText(text).width || text.length * h * 0.5) + 12)); art(key, w, h, c => { c.font = font; c.fillStyle = col; c.textBaseline = "middle"; c.textAlign = "center"; c.fillText(text, w / 2, h * 0.54); }); }
  const star = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r * 0.4 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); };
  const disc = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  art("tri", 128, 128, c => { disc(c, 64, 64, 63, "#e8802a"); disc(c, 64, 64, 43, "#f2f2ee"); disc(c, 64, 64, 22, "#2c7a3c"); });
  art("ringR", 128, 128, c => { disc(c, 64, 64, 63, "#1d3a72"); disc(c, 64, 64, 44, "#eeeeea"); disc(c, 64, 64, 24, "#b3261e"); });
  art("lowvis", 160, 96, c => { c.globalAlpha = 0.75; c.strokeStyle = "#2b3036"; c.lineWidth = 5; c.beginPath(); c.arc(80, 48, 36, 0, 7); c.stroke(); star(c, 80, 48, 32, "#2b3036"); c.strokeRect(6, 36, 36, 24); c.strokeRect(118, 36, 36, 24); });
  art("starW", 160, 160, c => { c.strokeStyle = "#e6e4da"; c.lineWidth = 9; c.beginPath(); c.arc(80, 80, 72, 0, 7); c.stroke(); star(c, 80, 80, 66, "#e6e4da"); });
  art("shark", 512, 256, c => {                                        // nose at the left
    c.beginPath(); c.moveTo(10, 118); c.quadraticCurveTo(190, 74, 400, 92); c.quadraticCurveTo(300, 150, 440, 226); c.quadraticCurveTo(180, 236, 10, 150); c.closePath(); c.fillStyle = "#8d1414"; c.fill(); c.lineWidth = 9; c.strokeStyle = "#101010"; c.stroke();
    const top = t => [10 + 390 * t, 118 - 32 * Math.sin(t * 2.2) - 2], bot = t => [10 + 425 * t, 150 + 78 * Math.sin(t * 1.55)];
    c.fillStyle = "#f4f1e8";
    for (let i = 0; i < 11; i++) { const a = top((i + 0.1) / 11), b = top((i + 0.95) / 11), L = 22 + 22 * Math.sin((i + 0.5) / 11 * PI), d = bot((i + 0.1) / 11), e = bot((i + 0.95) / 11); c.beginPath(); c.moveTo(a[0], a[1] + 4); c.lineTo(b[0], b[1] + 4); c.lineTo((a[0] + b[0]) / 2 + 4, (a[1] + b[1]) / 2 + L); c.fill(); c.beginPath(); c.moveTo(d[0], d[1] - 4); c.lineTo(e[0], e[1] - 4); c.lineTo((d[0] + e[0]) / 2 + 4, (d[1] + e[1]) / 2 - L * 0.85); c.fill(); }
    disc(c, 262, 44, 25, "#101010"); disc(c, 262, 44, 20, "#f4f1e8"); disc(c, 254, 47, 9, "#101010");
  });
  art("pod", 128, 128, c => { disc(c, 64, 64, 64, "#3a3f43"); disc(c, 64, 64, 58, "#50575c"); for (const [n, r] of [[1, 0], [6, 24], [12, 46]]) for (let i = 0; i < n; i++) { const a = i / n * PI * 2, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r; disc(c, x, y, 9.5, "#15171a"); disc(c, x, y, 5, "#6b5a3a"); } });
  art("grille", 128, 128, c => { c.fillStyle = "#0e0f10"; c.fillRect(0, 0, 128, 128); for (let y = 4; y < 128; y += 12) { c.fillStyle = "#4a4d4a"; c.fillRect(0, y, 128, 5); c.fillStyle = "#7a7d78"; c.fillRect(0, y, 128, 1.5); } c.strokeStyle = "#2c2f2d"; c.lineWidth = 8; c.strokeRect(0, 0, 128, 128); });
  art("mesh", 128, 128, c => { c.fillStyle = "#0b0c0d"; c.fillRect(0, 0, 128, 128); c.strokeStyle = "#5a5e62"; c.lineWidth = 2; for (let i = -128; i < 256; i += 11) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 128, 128); c.moveTo(i + 128, 0); c.lineTo(i, 128); c.stroke(); } });
  art("door", 128, 256, c => { c.strokeStyle = "rgba(12,14,16,0.85)"; c.lineWidth = 4; c.beginPath(); c.roundRect?.(6, 6, 116, 244, 18); c.stroke(); c.fillStyle = "rgba(12,14,16,0.7)"; c.fillRect(96, 128, 16, 7); });
  art("hatch", 128, 128, c => { c.strokeStyle = "rgba(12,14,16,0.8)"; c.lineWidth = 4; c.strokeRect(5, 5, 118, 118); for (const [x, y] of [[14, 14], [114, 14], [14, 114], [114, 114], [64, 14], [64, 114]]) disc(c, x, y, 3.5, "rgba(12,14,16,0.8)"); });
  art("haz", 256, 48, c => { c.fillStyle = "#e0a818"; c.fillRect(0, 0, 256, 48); c.fillStyle = "#16181a"; for (let x = -48; x < 256; x += 44) { c.beginPath(); c.moveTo(x, 48); c.lineTo(x + 22, 48); c.lineTo(x + 70, 0); c.lineTo(x + 48, 0); c.fill(); } });
  art("warn", 96, 84, c => { c.fillStyle = "#c22a1e"; c.beginPath(); c.moveTo(48, 4); c.lineTo(92, 80); c.lineTo(4, 80); c.fill(); c.fillStyle = "#f0efe8"; c.font = "800 40px Arial"; c.textAlign = "center"; c.fillText("!", 48, 72); });
  art("exh", 128, 128, c => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, "rgba(12,10,8,0.85)"); g.addColorStop(1, "rgba(12,10,8,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  art("plate", 160, 40, c => { c.fillStyle = "#1a1c1a"; c.fillRect(0, 0, 160, 40); c.fillStyle = "#e8e6da"; c.font = "800 28px Arial"; c.textAlign = "center"; c.fillText("38 KG 64", 80, 31); });
  art("cross", 96, 96, c => { c.fillStyle = "#f2f2ee"; c.fillRect(0, 0, 96, 96); c.fillStyle = "#c8201c"; c.fillRect(38, 12, 20, 72); c.fillRect(12, 38, 72, 20); });
  for (const [n, col] of [["solid", "#17191b"], ["solidW", "#eceae2"], ["solidY", "#e2a417"], ["solidR", "#b5201f"], ["solidN", "#1d3566"]]) art(n, 16, 16, c => { c.fillStyle = col; c.fillRect(0, 0, 16, 16); });
  const WH = "#eceae2";                                                   // word(text) is black, text + WH white
  for (const t of ["ARMY", "NAVY", "RESCUE", "AIR FORCE", "NO STEP", "SFOR", "407", "641", "187", "59", "19", "ZYD", "PP", "733", "021", "LAB-01", "FROST 6", "21", "72", "05"]) { word(t); word(t, WH); }
  const K1 = t => t + "#16181a", K2 = t => t + WH;
  const MK = mat(0xffffff, null, { map: ctex(acv, true, false), transparent: true, depthWrite: false, roughness: 0.6, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, 0, 0.35);
  const auv = (name, u, v) => { const r = ATLAS.get(name) ?? ATLAS.get("solid"), p = 0.004; return [r[0] + r[2] * (p + u * (1 - 2 * p)), r[1] + r[3] * (p + v * (1 - 2 * p))]; };
  // ---- surfaces ----
  // a grid of points fn(i, j) (i 0..nu, j 0..nv) as a smooth mesh; out: turned to face away from its own middle, or along a given direction
  function grid(g, nu, nv, fn, m, { out = "mid", uv = null, metric = false } = {}) {
    const ps = [], us = [], idx = [], W = nv + 1;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { ps.push(fn(i, j)); us.push(...(uv ? uv(i, j) : [i / nu, j / nv])); }
    let flip = 0; const e1 = V(0, 0, 0), e2 = V(0, 0, 0), c = V(0, 0, 0), n = V(0, 0, 0);
    for (let i = 0; i < nu; i++) {
      if (out === "mid") { c.set(0, 0, 0); for (let j = 0; j <= nv; j++) c.add(ps[i * W + j]); c.multiplyScalar(1 / W); }
      for (let j = 0; j < nv; j++) { const a = ps[i * W + j]; n.crossVectors(e1.subVectors(ps[i * W + j + 1], a), e2.subVectors(ps[(i + 1) * W + j], a)); flip += out === "mid" ? n.dot(e1.subVectors(a, c)) : n.dot(out); }
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * W + j, b = a + 1, d = a + W, e = d + 1; flip >= 0 ? idx.push(a, b, d, d, b, e) : idx.push(a, d, b, d, e, b); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(ps.flatMap(p => [p.x, p.y, p.z]), 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(us, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    geo.userData.metric = metric; return addMesh(g, geo, m, 0, 0, 0);
  }
  // a body lofted through sections [z, half width, bottom y, top y, top squareness (2 = round, 4 = boxy), bottom squareness, y of the widest point]
  function skin(secs) {
    const S = secs.map(([z, w, b, t, nt = 2, nb = nt, ym = (b + t) / 2]) => [z, w, b, t, nt, nb, ym]).sort((a, b) => a[0] - b[0]), n = S.length, M = S.map(() => [0]);
    for (let c = 1; c < 7; c++) { const d = []; for (let i = 0; i < n - 1; i++) d.push((S[i + 1][c] - S[i][c]) / Math.max(1e-4, S[i + 1][0] - S[i][0])); for (let i = 0; i < n; i++) M[i][c] = i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]); }
    const z0 = S[0][0], z1 = S[n - 1][0];
    const ev = z => { z = Math.max(z0, Math.min(z1, z)); let i = 0; while (i < n - 2 && z > S[i + 1][0]) i++; const h = S[i + 1][0] - S[i][0] || 1e-4, t = (z - S[i][0]) / h, t2 = t * t, t3 = t2 * t, r = [z]; for (let c = 1; c < 7; c++) r.push((2 * t3 - 3 * t2 + 1) * S[i][c] + (t3 - 2 * t2 + t) * h * M[i][c] + (-2 * t3 + 3 * t2) * S[i + 1][c] + (t3 - t2) * h * M[i + 1][c]); return r; };
    const pt = (z, a) => { const q = ev(z), c = Math.cos(a * D2R), s = Math.sin(a * D2R), e = 2 / (s >= 0 ? q[4] : q[5]); return V(q[1] * sgn(c) * Math.abs(c) ** e, q[6] + (s >= 0 ? q[3] - q[6] : q[6] - q[2]) * sgn(s) * Math.abs(s) ** e, q[0]); };
    const nrm = (z, a) => { const h = 0.01, za = Math.max(z0, Math.min(z1 - h, z)), A0 = pt(za, a - 1), A1 = pt(za, a + 1), Z0 = pt(za, a), Z1 = pt(za + h, a); return A1.sub(A0).cross(Z1.sub(Z0)).normalize(); };
    return { S, ev, z0, z1, nrm, at: (z, a, off = 0) => { const p = pt(z, a); return off ? p.addScaledVector(nrm(z, a), off) : p; } };
  }
  function loft(g, K, m, { seg = 28, k = 4, caps = true, a0 = -90, a1 = 270, off = 0 } = {}) {
    const zs = []; for (let i = 0; i < K.S.length - 1; i++) for (let j = 0; j < k; j++) zs.push(lerp(K.S[i][0], K.S[i + 1][0], j / k)); zs.push(K.z1);
    const per = Math.max(...K.S.map(s => PI * (s[1] + (s[3] - s[2]) / 2) * 1.05)), full = a1 - a0 >= 359, tl = m.userData.tile;
    const me = grid(g, zs.length - 1, seg, (i, j) => K.at(zs[i], lerp(a0, a1, j / seg), off), m, { out: full ? "mid" : K.nrm((K.z0 + K.z1) / 2, (a0 + a1) / 2), metric: true, uv: tl ? (i, j) => [zs[i] / tl, j / seg * per * (a1 - a0) / 360 / tl] : (i, j) => [(zs[i] - K.z0) / (K.z1 - K.z0), (lerp(a0, a1, j / seg) + 90) / 360] });
    if (full && caps) for (const e of [0, 1]) {                                  // close blunt ends
      const z = e ? K.z1 : K.z0, q = K.ev(z); if (q[1] < 0.07) continue;
      const c = V(0, q[6], z), ring = Array.from({ length: seg + 1 }, (_, j) => K.at(z, lerp(a0, a1, j / seg)));
      grid(g, 1, seg, (i, j) => i ? ring[j].clone() : c.clone(), m, { out: V(0, 0, e ? 1 : -1) }).castShadow = false;
    }
    return me;
  }
  // a patch lying on a skin: corners [[z, angle] x 4]; art = a marking from the atlas
  const quad = q => (u, v) => [lerp(lerp(q[0][0], q[1][0], u), lerp(q[3][0], q[2][0], u), v), lerp(lerp(q[0][1], q[1][1], u), lerp(q[3][1], q[2][1], u), v)];
  function patch(g, K, q, m, { off = 0.012, n = 6, k = 6, art: name = null } = {}) { const f = quad(q); return grid(g, n, k, (i, j) => K.at(...f(i / n, j / k), off), m, { out: K.nrm(...f(0.5, 0.5)), metric: true, uv: name ? (i, j) => auv(name, i / n, j / k) : null }); }
  const mir = (s, q) => s > 0 ? q : q.map(([z, a]) => [z, 180 - a]);
  // a marking on a skin, centred at (z, angle), `len` metres long, reading the right way round on side s (+1 = the craft's left, +x)
  function mark(g, K, s, z, a, len, name, { off = 0.014, hgt = null, n = 8, k = 5 } = {}) {
    const r = ATLAS.get(name) ?? [0, 0, 0, 0, 1], h = hgt ?? len / r[4], da = h / 2 / Math.max(0.005, K.at(z, a - 2).distanceTo(K.at(z, a + 2)) / 4), zl = z + len / 2, zr = z - len / 2;
    return patch(g, K, s > 0 ? [[zl, a - da], [zr, a - da], [zr, a + da], [zl, a + da]] : [[zr, 180 - a + da], [zl, 180 - a + da], [zl, 180 - a - da], [zr, 180 - a - da]], MK, { off, n, k, art: name });
  }
  function tag(g, name, w, x, y, z, rx = 0, ry = 0, rz = 0, h = null) { const r = ATLAS.get(name) ?? [0, 0, 0, 0, 1], geo = new THREE.PlaneGeometry(w, h ?? w / r[4]), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, ...auv(name, uv.getX(i), uv.getY(i))); geo.userData.metric = true; const m = addMesh(g, geo, MK, x, y, z); m.rotation.set(rx, ry, rz, "YXZ"); m.castShadow = false; return m; }
  const tube = (g, pts, r, m, seg = 5, k = 3, closed = false) => addMesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, "catmullrom", 0.05), Math.max(1, (pts.length - (closed ? 0 : 1)) * k), r, seg, closed), m, 0, 0, 0);
  const rod = (g, a, b, r, m, seg = 7, r2 = r) => { const d = b.clone().sub(a), o = addMesh(g, new THREE.CylinderGeometry(r2, r, d.length(), seg), m, 0, 0, 0); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
  // a line drawn on a skin through [z, angle] points (frames, seals, pipes)
  function seam(g, K, pts, r, m, closed = false, off = 0.01) { const o = []; for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; for (let t = 0; t < 4; t++) o.push(K.at(lerp(a[0], b[0], t / 4), lerp(a[1], b[1], t / 4), off)); } if (!closed) o.push(K.at(...pts.at(-1), off)); return tube(g, o, r, m, 4, 1, closed); }
  // a window in a skin with its frame
  function win(g, K, q, { m = A.glass, fr = A.dark, r = 0.018, n = 5, k = 5, off = 0.012 } = {}) { patch(g, K, q, m, { n, k, off }); if (fr) seam(g, K, q, r, fr, true, off); }
  // an aerofoil surface through stations [x, y, leading-edge z, chord, thickness]: wings, tailplanes and (v: true) fins
  function foil(g, st, m, { n = 8, tip = true, camber = 0.15, v = false } = {}) {
    st = st.map(s => [...s]); if (tip) { const a = st.at(-2), b = st.at(-1), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = b[4] * 0.8; st.push([b[0] + (b[0] - a[0]) / L * e, b[1] + (b[1] - a[1]) / L * e, b[2] - b[3] * 0.06, b[3] * 0.88, b[4] * 0.25]); }
    const N = st.length, nx = st.map((s, i) => { const a = st[Math.max(0, i - 1)], b = st[Math.min(N - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, x = -dy / l, y = dx / l; return (v ? x < 0 : y < 0) ? [-x, -y] : [x, y]; });
    const th = c => 5 * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1015 * c ** 4), cam = v ? 0 : camber * 0.6;
    const P0 = (i, c, side) => { const s = st[i], t = s[4] * (th(c) * side + cam * Math.sin(PI * c)); return V(s[0] + nx[i][0] * t, s[1] + nx[i][1] * t, s[2] - s[3] * c); };
    const top = N - (tip ? 2 : 1);
    const at = (f, c, side = 1, off = 0) => { const q = Math.min(top - 1e-4, Math.max(0, f)), i = Math.floor(q), p = P0(i, c, side).lerp(P0(i + 1, c, side), q - i); if (off) { p.x += nx[i][0] * side * off; p.y += nx[i][1] * side * off; } return p; };
    const span = [0]; for (let i = 1; i < N; i++) span.push(span[i - 1] + Math.hypot(st[i][0] - st[i - 1][0], st[i][1] - st[i - 1][1])); const tl = m.userData.tile || 1;
    grid(g, N - 1, 2 * n, (i, j) => P0(i, (Math.abs(j - n) / n) ** 2, j < n ? 1 : -1), m, { metric: true, uv: (i, j) => [span[i] / tl, (st[i][2] - st[i][3] * (Math.abs(j - n) / n) ** 2) / tl + (j < n ? 0 : 0.37)] });
    return { at, top, st };
  }
  const foils = (g, st, m, o) => [1, -1].map(s => foil(g, st.map(([x, ...r]) => [s * x, ...r]), m, o));
  // lines and panels on an aerofoil: points as [station, chord fraction]
  const fline = (g, F, pts, side = 1, r = 0.012, m = A.dark) => tube(g, pts.map(p => F.at(p[0], p[1], side, 0.004)), r, m, 4, 1);
  function fpatch(g, F, q, m, side = 1, { n = 6, k = 5, off = 0.012, art: name = null } = {}) { const f = quad(q), o = F.at(...f(0.5, 0.5), 1).sub(F.at(...f(0.5, 0.5), -1)).multiplyScalar(side); return grid(g, n, k, (i, j) => F.at(...f(i / n, j / k), side, off), m, { out: o, metric: true, uv: name ? (i, j) => auv(name, i / n, j / k) : null }); }
  // faceted armour: [z, [[x, y], ...]] outlines joined by flat plates, ends closed
  function facet(g, secs, m) {
    const ps = [], tri = (a, b, c) => ps.push(a, b, c), ctr = V(0, 0, 0); let n = 0; const R = secs.map(([z, o]) => o.map(([x, y]) => { const p = V(x, y, z); ctr.add(p); n++; return p; })); ctr.multiplyScalar(1 / n);
    for (let i = 0; i < R.length - 1; i++) for (let j = 0, L = R[i].length; j < L; j++) { const a = R[i][j], b = R[i][(j + 1) % L], c = R[i + 1][j], d = R[i + 1][(j + 1) % L]; tri(a, b, c); tri(c, b, d); }
    for (const o of [R[0], R.at(-1)]) for (let j = 1; j < o.length - 1; j++) tri(o[0], o[j], o[j + 1]);
    const e1 = V(0, 0, 0), e2 = V(0, 0, 0), q = [];
    for (let i = 0; i < ps.length; i += 3) { const a = ps[i], b = ps[i + 1], c = ps[i + 2]; e1.subVectors(b, a).cross(e2.subVectors(c, a)); if (e1.lengthSq() < 1e-10) continue; const mid = a.clone().add(b).add(c).multiplyScalar(1 / 3).sub(ctr); e1.dot(mid) >= 0 ? q.push(a, b, c) : q.push(a, c, b); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(q.flatMap(p => [p.x, p.y, p.z]), 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(q.length * 2), 2)); geo.computeVertexNormals(); return addMesh(g, geo, m, 0, 0, 0);
  }
  const sym = o => [...o, ...[...o].reverse().map(([x, y]) => [-x, y])];       // mirror a half outline (x >= 0, bottom to top) into a whole one
  const block = (g, rings, m) => { const t = sub(g); facet(t, rings.map(([y, o]) => [y, o.map(([x, z]) => [x, -z])]), m); t.rotation.x = -PI / 2; return t; };   // plan outlines [[x, z]...] at heights y
  const rb = (g, w, h, d, m, x = 0, y = 0, z = 0, r = 0.03) => addMesh(g, new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), m, x, y + h / 2, z);
  const zc = (g, r1, r0, len, m, x = 0, y = 0, z = 0, seg = 14) => addMesh(g, new THREE.CylinderGeometry(r1, r0, len, seg).rotateX(PI / 2), m, x, y, z);
  const xc = (g, r, len, m, x = 0, y = 0, z = 0, seg = 14) => addMesh(g, new THREE.CylinderGeometry(r, r, len, seg).rotateZ(PI / 2), m, x, y, z);
  const zl = (g, pts, m, x = 0, y = 0, z = 0, seg = 20, sx = 1, sy = 1) => addMesh(g, new THREE.LatheGeometry(pts.map(([r, zz]) => new THREE.Vector2(Math.max(r, 0.0001), zz)), seg).rotateX(PI / 2).scale(sx, sy, 1), m, x, y, z);   // [radius, z] from tail to nose
  const ball = (g, r, m, x, y, z, sx = 1, sy = 1, sz = 1, s = 14) => addMesh(g, new THREE.SphereGeometry(r, s, Math.round(s * 0.7)).scale(sx, sy, sz), m, x, y, z);
  // ---- vertex-coloured parts (one mesh, one material) for things that turn ----
  const vc = (geo, hex) => { const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); geo.setAttribute("color", new THREE.BufferAttribute(a, 3)); return geo; };
  const join = parts => { const g = mergeGeometries(parts.map(p => { const q = p.index ? p.toNonIndexed() : p; for (const k of Object.keys(q.attributes)) if (!["position", "normal", "uv", "color"].includes(k)) q.deleteAttribute(k); return q; }), false); g.userData.metric = true; return g; };
  const GEO = new Map(), cached = (k, f) => GEO.get(k) ?? (GEO.set(k, f()), GEO.get(k));
  const B3 = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), CX = (r, w, s = 18, x = 0) => new THREE.CylinderGeometry(r, r, w, s).rotateZ(PI / 2).translate(x, 0, 0);
  // an off-road wheel (axle along x, unit radius, unit width): chunky lugs, a dished steel hub with bolts
  const tyreGeo = (hi, hub) => cached(`tyre${hi}${hub}`, () => {
    const s = hi ? 26 : 14, L = (pts, c) => vc(new THREE.LatheGeometry(pts.map(([r, x]) => new THREE.Vector2(r, x)), s).rotateZ(-PI / 2), c), p = [];
    p.push(L([[0.56, -0.44], [0.62, -0.5], [0.86, -0.49], [0.95, -0.4], [0.955, 0], [0.95, 0.4], [0.86, 0.49], [0.62, 0.5], [0.56, 0.44]], 0x1d1d1e), L([[0.001, -0.3], [0.2, -0.3], [0.24, -0.18], [0.46, -0.2], [0.54, -0.42], [0.58, -0.44]], hub), L([[0.58, 0.44], [0.54, 0.42], [0.46, 0.2], [0.24, 0.18], [0.2, 0.3], [0.001, 0.3]], hub));
    if (hi) { for (let k = 0; k < 20; k++) for (const e of [-1, 1]) p.push(vc(B3(0.46, 0.06, 0.15, e * 0.25, 0.965, 0).rotateX((k + (e > 0 ? 0.5 : 0)) / 20 * PI * 2), 0x202021)); for (let k = 0; k < 10; k++) for (const e of [-1, 1]) p.push(vc(CX(0.035, 0.06, 5).translate(e * 0.24, 0.36, 0).rotateX(k / 10 * PI * 2), 0x8a8a84)); }
    return join(p);
  });
  const roadGeo = (hi, hub) => cached(`road${hi}${hub}`, () => { const s = hi ? 22 : 12, p = []; for (const e of [-0.27, 0.27]) p.push(vc(CX(1, 0.36, s, e), 0x242425), vc(CX(0.82, 0.385, s, e), hub), vc(CX(0.6, 0.39, s, e), 0x2c2d2a), vc(CX(0.5, 0.44, s, e), hub)); p.push(vc(CX(0.26, 1.06, hi ? 12 : 8), 0x55574f)); if (hi) for (let k = 0; k < 8; k++) p.push(vc(CX(0.05, 1.0, 5).translate(0, 0.39, 0).rotateX(k / 8 * PI * 2), 0x7c7d74)); return join(p); });
  const linkGeo = hi => cached(`link${hi}`, () => join(hi ? [vc(B3(1, 0.045, 0.78, 0, 0.022, 0), 0x3a3834), vc(B3(0.4, 0.03, 0.6, -0.26, -0.012, 0), 0x1f1f1f), vc(B3(0.4, 0.03, 0.6, 0.26, -0.012, 0), 0x1f1f1f), vc(B3(0.07, 0.1, 0.36, 0, 0.09, 0), 0x5c574e), ...[-0.5, 0.5].map(x => vc(B3(0.06, 0.07, 1.0, x, 0.02, 0), 0x6a645a))] : [vc(B3(1.05, 0.06, 0.8, 0, 0.02, 0), 0x35332f)]));
  const gearIM = (u, hi, lo, n) => { const im = new THREE.InstancedMesh(hi, A.run, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.userData = { dynamic: true }; u.body.add(im); (u.ims ??= []).push(im); (u.lod ??= []).push([hi, lo]); return im; };
  // tracks: a belt of separate links round the road wheels, sprocket and idler (they really run; see rollGear)
  function runTracks(u, o) {
    const circ = [...o.wheels.map(z => [z, o.r, o.r]), o.front, o.rear], pts = [], hub = o.hub ?? 0x5d6647;
    for (const [z, y, r] of circ) for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2; pts.push([z + Math.cos(a) * (r + 0.02), y + 0.05 + Math.sin(a) * (r + 0.02)]); }
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), half = ps => { const h = []; for (const p of ps) { while (h.length > 1 && cr(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
    const hull = [...half(pts), ...half([...pts].reverse())].reverse(), cum = [0];         // (so that it runs rearward along the bottom)
    for (let i = 0; i < hull.length; i++) { const a = hull[i], b = hull[(i + 1) % hull.length]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const L = cum.at(-1), n = Math.round(L / 0.17), wh = circ.map(([z, y, r]) => ({ y: y + 0.07, z, r: r - 0.01 })); for (const z of o.rollers ?? []) wh.push({ y: o.ry, z, r: 0.13 });
    u.run = { kind: "track", x: o.x, w: o.w, hull, cum, L, n, wh, links: gearIM(u, linkGeo(true), linkGeo(false), n * 2), im: gearIM(u, roadGeo(true, hub), roadGeo(false, hub), wh.length * 2), last: null };
    u.wheels.push({ p: new THREE.Object3D(), r: o.r });
  }
  // wheels: [z, steer factor] per axle
  function runWheels(u, x, axles, r, w, hub = 0x5d6647) { u.run = { kind: "wheel", x, axles, r, w, im: gearIM(u, tyreGeo(true, hub), tyreGeo(false, hub), axles.length * 2), last: null, steer: 0, yaw: null, D: 0 }; u.wheels.push({ p: new THREE.Object3D(), r }); }
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = V(0, 0, 0), _s = V(0, 0, 0);
  const put = (im, i, x, y, z, rx, ry, sx, sy, sz) => im.setMatrixAt(i, _m4.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, 0, "YXZ")), _s.set(sx, sy, sz)));
  function rollGear(u) {
    const R = u.run, w0 = u.wheels[0], D = w0.p.rotation.x * w0.r, yaw = u.g.rotation.y;
    if (R.kind === "wheel") {
      const dD = D - R.D; if (R.yaw !== null && Math.abs(dD) > 1e-4) { const k = Math.atan2(Math.sin(yaw - R.yaw), Math.cos(yaw - R.yaw)) / dD * (R.axles[0][0] - R.axles.at(-1)[0]) * 0.6; R.steer += (Math.max(-0.55, Math.min(0.55, k)) - R.steer) * 0.15; }
      R.yaw = yaw; R.D = D; const key = D + R.steer * 10; if (R.last === key) return; R.last = key;
      R.axles.forEach(([z, s], i) => { for (const e of [0, 1]) put(R.im, i * 2 + e, (e ? 1 : -1) * R.x, R.r, z, D / R.r, R.steer * s, R.w, R.r, R.r); }); R.im.instanceMatrix.needsUpdate = true; return;
    }
    const key = D * 31 + yaw; if (R.last === key) return; R.last = key;
    const step = R.L / R.n;
    for (const e of [0, 1]) {
      const s = e ? 1 : -1, d = D - s * yaw * R.x; let k = 0, o = ((d % step) + step) % step;
      for (let i = 0; i < R.n; i++, o += step) { while (k < R.hull.length - 1 && o > R.cum[k + 1]) k++; const a = R.hull[k], b = R.hull[(k + 1) % R.hull.length], t = (o - R.cum[k]) / (R.cum[k + 1] - R.cum[k] || 1); put(R.links, e * R.n + i, s * R.x, lerp(a[1], b[1], t), lerp(a[0], b[0], t), Math.atan2(b[1] - a[1], -(b[0] - a[0])), 0, R.w, 1, step); }
      R.wh.forEach((w, i) => put(R.im, e * R.wh.length + i, s * R.x, w.y, w.z, d / w.r, 0, R.w * 0.72, w.r, w.r));
    }
    R.links.instanceMatrix.needsUpdate = R.im.instanceMatrix.needsUpdate = true;
  }
  // merge a group's still parts by material, keeping shared vertices; panel paint gets its UVs in metres
  function mergeParts(root) {
    root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), gone = [];
    root.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; for (let p = o; p && p !== root; p = p.parent) if (p.userData.dynamic) return; if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); gone.push(o); });
    for (const [m, list] of by) {
      const geos = list.map(o => {
        const g = o.geometry.clone(), n = g.attributes.position.count; for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", ...(m.vertexColors ? ["color"] : [])].includes(k)) g.deleteAttribute(k);
        if (!g.index) g.setIndex([...Array(n).keys()]); if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
        g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); g.morphAttributes = {}; g.clearGroups();
        const tl = m.userData.tile; if (tl && !o.geometry.userData.metric) { const p = g.attributes.position, N = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < n; i++) { const x = Math.abs(N.getX(i)), y = Math.abs(N.getY(i)), z = Math.abs(N.getZ(i)); y >= x && y >= z ? uv.setXY(i, p.getX(i) / tl, p.getZ(i) / tl) : x >= z ? uv.setXY(i, p.getZ(i) / tl, p.getY(i) / tl) : uv.setXY(i, p.getX(i) / tl, p.getY(i) / tl); } }
        return g;
      });
      const me = new THREE.Mesh(mergeGeometries(geos, false), m); geos.forEach(g => g.dispose()); me.castShadow = !(m.transparent || m === A.navR || m === A.navG); me.receiveShadow = !m.transparent; root.add(me);
    }
    for (const o of gone) o.parent.remove(o);
  }
  // ---- a machine is built once per kind and paint; the rest are copies sharing its geometry ----
  const PROTO = new Map(), BASEK = new Set(["g", "body", "home", "vel", "yaw", "pitch", "roll", "speed", "vy", "thr", "yawRate", "ground", "cool", "cool2", "turretYaw", "lift", "type", "name", "wheels", "run", "ims"]);
  function kit(key, u0, v0, yaw, type, name, o, build) {
    const P0 = PROTO.get(key), u = newUnit(type, name, u0, v0, yaw, o);
    if (!P0) {
      u.fine = dynamic(sub(u.body)); u.crewG = dynamic(sub(u.body)); build(u, u.body);
      const mv = []; u.body.traverse(q => { if (q !== u.body && q.userData.dynamic) mv.push(q); }); for (const q of mv.reverse()) if (!q.isMesh) mergeParts(q); mergeParts(u.body);
      for (const q of [u.fine, u.crewG]) q.traverse(m => { if (m.isMesh) m.castShadow = false; });
      if (u.barrel) u.barrel0 = u.barrel.rotation.x; u.keys0 = Object.keys(u); PROTO.set(key, u);
    } else {
      scene.remove(u.g); u.g = P0.g.clone(true); scene.add(u.g);
      const from = [], to = []; P0.g.traverse(q => from.push(q)); u.g.traverse(q => to.push(q)); const mp = new Map(from.map((q, i) => [q, to[i]]));
      const tr = v => v?.isObject3D ? mp.get(v) ?? v : Array.isArray(v) ? v.map(tr) : v?.isVector3 ? v.clone() : v && v.constructor === Object ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, tr(q)])) : v;
      u.body = mp.get(P0.body); for (const k of P0.keys0) if (!BASEK.has(k)) u[k] = tr(P0[k]);
      u.ims = P0.ims?.map(tr); if (P0.run) { u.run = { ...P0.run, links: tr(P0.run.links), im: tr(P0.run.im), last: null, yaw: null }; u.wheels = P0.wheels.map(w => ({ p: new THREE.Object3D(), r: w.r })); }
      for (const s of [...milSpin]) if (s.unit === P0) milSpin.push({ ...s, o: mp.get(s.o), unit: u });
    }
    if (u.run) rollGear(u); resetUnit(u); return u;
  }
  // ---- shared fittings ----
  const antenna = (g, x, y, z, h, lean = 0.06) => { cyl(g, 0.035, 0.12, A.gun, x, y, z, 6); rod(g, V(x, y + 0.1, z), V(x, y + h, z - h * lean), 0.013, A.gun, 4, 0.005); };
  const lug = (g, x, y, z, ry = 0) => { const t = addMesh(g, new THREE.TorusGeometry(0.075, 0.022, 5, 10), A.steel, x, y, z); t.rotation.y = ry; return t; };
  const lampBox = (g, x, y, z, guard = true) => { rb(g, 0.34, 0.2, 0.14, A.steel, x, y, z); for (const e of [-0.08, 0.08]) zc(g, 0.062, 0.062, 0.03, M.lamp, x + e, y + 0.1, z + 0.08, 10); if (guard) { for (const e of [-0.2, 0.2]) tube(g, [V(x + e, y - 0.02, z + 0.02), V(x + e, y + 0.28, z + 0.02), V(x + e, y + 0.28, z + 0.2), V(x + e, y - 0.02, z + 0.2)], 0.011, A.gun, 4, 2); for (const h of [0.12, 0.28]) rod(g, V(x - 0.2, y + h, z + 0.2), V(x + 0.2, y + h, z + 0.2), 0.011, A.gun, 4); } };
  const smokes = (g, x, y, z, s, n = 4, rows = 2) => { for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = s * (0.25 + i * 0.2), d = V(Math.sin(a), 0.5, Math.cos(a)).normalize(), p = V(x + Math.sin(a) * 0.12, y + j * 0.15, z + Math.cos(a) * 0.12 - i * 0.05); rod(g, p, p.clone().addScaledVector(d, 0.26), 0.05, A.gun, 8); } rb(g, 0.1, 0.3, 0.4, A.steel, x - s * 0.02, y - 0.05, z - 0.05); };
  const hatch = (g, r, x, y, z, m) => { cyl(g, r, 0.07, m, x, y, z, 18); cyl(g, r * 0.82, 0.05, m, x, y + 0.07, z, 18); tube(g, [V(x - 0.1, y + 0.11, z + r * 0.4), V(x - 0.1, y + 0.17, z + r * 0.4), V(x + 0.1, y + 0.17, z + r * 0.4), V(x + 0.1, y + 0.11, z + r * 0.4)], 0.012, A.gun, 4, 2); };
  const peris = (g, x, y, z, r, n, a0 = 0, a1 = PI * 2) => { for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), p = sub(g, x + Math.sin(a) * r, y, z + Math.cos(a) * r, a); rb(p, 0.17, 0.1, 0.09, A.steel, 0, 0, 0); box(p, 0.13, 0.06, 0.02, A.glass, 0, 0.02, 0.045); } };
  const hmg = (g, x, y, z) => { const t = sub(g, x, y, z); rb(t, 0.11, 0.14, 0.55, A.gun, 0, -0.04, 0); zc(t, 0.032, 0.032, 0.6, A.gun, 0, 0.05, 0.55, 8); zc(t, 0.018, 0.018, 0.6, A.gun, 0, 0.05, 1.0, 6); zc(t, 0.026, 0.026, 0.09, A.gun, 0, 0.05, 1.3, 6); rb(t, 0.17, 0.18, 0.28, A.green, 0.15, -0.08, 0.02); for (const e of [-0.05, 0.05]) rod(t, V(e, 0.02, -0.28), V(e * 1.6, 0.0, -0.4), 0.014, A.gun, 4); return t; };
  const jerry = (g, x, y, z, m = A.green) => { rb(g, 0.17, 0.44, 0.34, m, x, y, z); rb(g, 0.05, 0.05, 0.2, m, x, y + 0.43, z); };
  const bag = (g, w, h, d, x, y, z, m = A.cloth) => ball(g, 0.5, m, x, y + h / 2, z, w, h, d, 10);
  const cable = (g, pts, r = 0.028) => tube(g, pts.map(p => V(...p)), r, A.steel, 5, 5);
  const podG = (g, x, y, z, r = 0.2, L = 1.5, m = A.dgrey) => { zl(g, [[r * 0.55, -L / 2], [r * 0.95, -L / 2 + 0.12], [r, -L / 2 + 0.3], [r, L / 2 - 0.05], [r * 0.97, L / 2], [0, L / 2]], m, x, y, z, 14); tag(g, "pod", r * 1.95, x, y, z + L / 2 + 0.006); };
  const tank = (g, x, y, z, r, L, m) => zl(g, [[0, -L / 2], [r * 0.4, -L * 0.42], [r * 0.85, -L * 0.28], [r, -L * 0.05], [r, L * 0.18], [r * 0.82, L * 0.34], [r * 0.4, L * 0.45], [0, L / 2]], m, x, y, z, 16);
  const msl = (g, L, r, x, y, z, m = A.lgrey, tip = A.dark) => { zc(g, r, r, L * 0.8, m, x, y, z - L * 0.05, 10); zl(g, [[r, 0], [r * 0.8, L * 0.07], [r * 0.45, L * 0.12], [0, L * 0.15]], tip, x, y, z + L * 0.35, 10); for (const [dz, k] of [[-0.38, 2.4], [0.16, 1.7]]) for (const a of [0.785, 2.356]) addMesh(g, B3(r * 2 * k, 0.012, L * 0.09), m, x, y, z + L * dz).rotation.z = a; zc(g, r * 0.7, r * 0.7, 0.04, A.dark, x, y, z - L * 0.46, 8); };
  // a seated crew member: helmet, visor, mask, straps (only there while someone's flying or driving)
  function crewman(g, x, y, z, { helmet = A.dgrey, mask = false, vis = A.lens, s = 1, lean = 0.12 } = {}) {
    const t = sub(g, x, y, z); t.scale.setScalar(s); const b = sub(t, 0, 0.1, 0); b.rotation.x = -lean;
    const cap = (p, r, L, m, a, c) => { const A0 = V(...a), d = V(...c).sub(A0), o = addMesh(p, new THREE.CapsuleGeometry(r, L, 3, 8), m, 0, 0, 0); o.position.copy(A0).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); };
    ball(b, 0.2, A.suit, 0, 0.3, 0, 1, 1.35, 0.72, 12); ball(b, 0.17, A.suit, 0, 0.08, 0.02, 1.05, 0.9, 0.9, 10);
    for (const e of [-1, 1]) { box(b, 0.05, 0.4, 0.02, A.cloth, e * 0.09, 0.12, 0.145); cap(b, 0.058, 0.2, A.suit, [e * 0.22, 0.44, 0], [e * 0.27, 0.2, 0.12]); cap(b, 0.048, 0.2, A.suit, [e * 0.27, 0.2, 0.12], [e * 0.12, 0.16, 0.38]); ball(b, 0.05, A.rub, e * 0.11, 0.16, 0.42, 1, 1, 1.2, 8); cap(t, 0.085, 0.34, A.suit, [e * 0.11, 0.12, 0.06], [e * 0.14, 0.18, 0.5]); cap(t, 0.065, 0.34, A.suit, [e * 0.14, 0.18, 0.52], [e * 0.12, -0.22, 0.66]); rb(t, 0.1, 0.1, 0.26, A.rub, e * 0.12, -0.34, 0.72); }
    const h = sub(b, 0, 0.71, 0.03); h.rotation.x = lean; ball(h, 0.145, helmet, 0, 0.01, 0, 0.95, 1, 1.1, 16); ball(h, 0.135, vis, 0, 0.0, 0.035, 0.93, 0.66, 1.06, 14);
    if (mask) { rb(h, 0.1, 0.1, 0.1, A.rub, 0, -0.13, 0.08, 0.03); tube(h, [V(0, -0.11, 0.15), V(0.03, -0.22, 0.17), V(0.07, -0.34, 0.12), V(0.16, -0.4, 0.04)], 0.02, A.rub, 6, 4); } else rod(h, V(0.12, -0.04, 0.03), V(0.03, -0.1, 0.13), 0.008, A.gun, 4);
  }
