/* ==== GEARS START ==== (made from tools/trucks/gears.js by tools/trucks/install.mjs: don't edit it here)
   The gearbox of whatever you drive: it changes up as you speed up and down as you slow (earlier when you ease off, later
   with your foot down or uphill), the pull fades for a moment while the clutch is out, and the engine's revs follow the
   road speed in each gear. Your right hand goes to the lever for every change. The sound and the dials read v.gb. */
const GEARS = (() => {
  // top speed of each gear as a share of the vehicle's own top speed; how long a change takes; idle and red line
  const BOX = {
    truck: { top: [0.09, 0.16, 0.25, 0.36, 0.49, 0.64, 0.81, 1.04], t: 0.62, idle: 600, red: 2300 }, van: { top: [0.17, 0.33, 0.53, 0.77, 1.06], t: 0.45, idle: 800, red: 4600 },
    pickup: { top: [0.16, 0.31, 0.49, 0.7, 1.06], t: 0.4, idle: 800, red: 5200 }, car: { top: [0.15, 0.29, 0.45, 0.63, 0.83, 1.08], t: 0.32, idle: 850, red: 6500 },
    sports: { top: [0.16, 0.29, 0.43, 0.59, 0.78, 1.08], t: 0.18, idle: 950, red: 8200 }, bike: { top: [0.17, 0.31, 0.46, 0.62, 0.8, 1.08], t: 0.2, idle: 1200, red: 10500 }, forklift: { top: [0.5, 1.1], t: 0.3, idle: 800, red: 2800 },
  };
  const boxOf = v => BOX[v.kind] ?? BOX.car, maxOf = v => v.spec?.max ?? 30;
  const of = v => v.gb ??= { g: 0, rpm: 800, t: 0, dur: 0.4, from: 0, to: 0, n: 0, since: 9 };
  function update(v, dt, thr, brk) {
    const b = of(v), B = boxOf(v), sp = v.drive.speed, a = Math.abs(sp), M = maxOf(v), load = v.dump?.full || v.trailer?.hooked || v.haul ? 1 : 0; b.since += dt;
    if (b.t > 0) { b.t -= dt; if (b.t <= 0) { b.t = 0; b.since = 0; } }
    else {
      let to = b.g; const f = a / M;
      if (sp < -0.3) to = -1; else if (a < 0.3 && !thr) to = 0; else if (b.g <= 0) to = 1; else {
        const up = thr ? 0.93 + 0.04 * load : 0.74, dn = brk ? 0.86 : 0.7;
        if (b.since > 0.35 && b.g < B.top.length && f > B.top[b.g - 1] * up && (thr || a > 1)) to = b.g + 1; else if (b.g > 1 && f < B.top[b.g - 2] * dn) { to = b.g - 1; while (to > 1 && f < B.top[to - 2] * dn * 0.8) to--; }
      }
      if (to !== b.g) { b.from = b.g; b.to = to; b.g = to; b.dur = b.t = B.t; b.n++; if (v === P.vehicle && to > 0 && b.from > 0) click(v, to > b.from); }
    }
    // the revs: tied to the wheels in gear, loose while the clutch is out
    const top = b.g > 0 ? B.top[b.g - 1] * M : b.g < 0 ? (v.spec?.rev ?? 5) * 1.15 : 0, tied = top ? B.idle + (B.red - B.idle) * Math.min(1.05, a / top) : B.idle + (thr ? 0.35 * (B.red - B.idle) : 0), slip = b.g === 1 && thr ? B.idle + (B.red - B.idle) * 0.34 : 0;
    const want = b.t > 0 ? Math.max(B.idle, tied * (b.to > b.from ? 0.86 : 1.12)) : Math.max(tied, slip); b.rpm += (want - b.rpm) * Math.min(1, dt * (b.t > 0 ? 7 : 11)); b.thr = thr;
    if (v.lever) poseLever(v, b);
    return b.t > 0 && b.from > 0 && b.to > b.from ? 0.15 : 1;                  // how much the engine pulls just now
  }
  // where the knob stands for each gear: an H (1 up-left, 2 below it, 3 up-middle, ...); upper gears repeat it
  const gate = g => g <= 0 ? [g < 0 ? -0.22 : 0, g < 0 ? -0.2 : 0] : [(((g - 1) >> 1) % 3 - 1) * 0.15, (g - 1) % 2 ? -0.24 : 0.24];
  function poseLever(v, b) { const k = b.dur ? 1 - b.t / b.dur : 1, A = gate(b.from), Z = gate(b.g), s = x => x * x * (3 - 2 * x), out = Math.min(1, k * 2), inn = Math.max(0, k * 2 - 1); const [x, z] = b.t > 0 ? [A[0] * (1 - s(out)) + Z[0] * s(out), A[1] * (1 - s(out)) + Z[1] * s(inn)] : Z; v.lever.rotation.set(z, 0, -x); }
  // the driver's right hand: on the wheel, off to the lever for a change, and back. 0..1 along the way
  const reach = v => { const b = v.gb; if (!b) return 0; if (b.t > 0) return Math.min(1, (b.dur - b.t) / (b.dur * 0.3)); return Math.max(0, 1 - b.since / 0.28); };
  const _h = new THREE.Vector3();
  function hand(v, wheelGrip) { const k = reach(v); if (!k) return wheelGrip; const e = k * k * (3 - 2 * k); v.g.updateWorldMatrix(true, false); if (v.lever) { v.lever.updateWorldMatrix(true, false); _h.set(0, 0.32, 0.02).applyMatrix4(v.lever.matrixWorld); } else { const side = Math.sign(v.eye.x) || 1; _h.set(v.eye.x - side * 0.34, v.eye.y - 0.72, v.eye.z + 0.22 + gate(v.gb.g)[1] * 0.25).applyMatrix4(v.g.matrixWorld); } return wheelGrip.clone().lerp(_h, e); }
  function click(v, up) {
    if (!audio) return; const { ctx, master } = audio, t = ctx.currentTime, big = v.kind === "truck";
    for (const [d, f, k] of [[0.02, up ? 210 : 180, 1], [boxOf(v).t * 0.62, up ? 260 : 220, 0.8]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(f * (big ? 0.7 : 1), t + d); o.frequency.exponentialRampToValueAtTime(70, t + d + 0.05); g.gain.setValueAtTime(0.0001, t); g.gain.setValueAtTime((big ? 0.09 : 0.045) * k, t + d); g.gain.exponentialRampToValueAtTime(0.0006, t + d + 0.07); o.connect(g); g.connect(master); o.start(t + d); o.stop(t + d + 0.09); }
    if (big && ctx.createBuffer && up) { const n = Math.floor(ctx.sampleRate * 0.22), bf = ctx.createBuffer(1, n, ctx.sampleRate), D = bf.getChannelData(0); for (let i = 0; i < n; i++) D[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ctx.createBufferSource(), g = ctx.createGain(), q = ctx.createBiquadFilter(); s.buffer = bf; q.type = "highpass"; q.frequency.value = 2600; g.gain.value = 0.035; s.connect(q); q.connect(g); g.connect(master); s.start(t + 0.05); }      // (the air shifter's hiss)
  }
  const text = v => { const g = v.gb?.g ?? 0; return g < 0 ? "R" : g ? String(g) : "N"; };
  // the engine's note in Hz: a diesel six turns over slowly, a bike screams
  const note = v => { const b = of(v); return b.rpm / 60 * ({ truck: 1.5, van: 1.3, forklift: 1.5, bike: 1, sports: 1.15 }[v.kind] ?? 1.1); };
  return { of, update, hand, reach, text, note, boxOf };
})();
/* ==== GEARS END ==== */
