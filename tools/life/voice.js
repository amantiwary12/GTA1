/* ==== VOICES START ==== (made from tools/life/voice.js by tools/life/install.mjs: don't edit it here)
   People say things out loud: the driver you throw out, the shopkeeper you rob, witnesses, police officers, the soldiers at a base (in place
   of the written warning). VOICE.say(kind, where, who, rank) speaks one line with the browser's speech, louder the nearer; who (a number)
   keeps a person's own voice; a higher rank may interrupt a lower one, and a phone call is never interrupted. */
const VOICE = (() => {
  const LINES = {
    carjack: ["Hey! What are you doing?", "Help! Somebody help me!", "Get out of my car!", "No, no, please! Not my car!", "Are you crazy? Let go of me!", "Somebody call the police!"],
    chase: ["Stop! That's my car!", "Come back here!", "Thief! Stop that thief!", "Give me back my car!"],
    robbed: ["Please, don't shoot! Take the money!", "Okay, okay! Take it all!", "Don't hurt me, I have a family!", "Please! Just take it and go!"],
    office: ["Stay calm, everybody. I'm opening the safe.", "Please, put the gun down. I'll do what you say.", "Don't shoot! I know the code!"],
    staff: ["Oh my god, that's a gun!", "Everybody, get down!", "Please, I just work here!"],
    witness: ["Help! Somebody call the police!", "Oh my god! Did you see that?", "Run! Run!", "What is wrong with you?", "Somebody, help!"],
    aimed: ["Whoa! Don't shoot!", "Please, put that down!", "What do you want from me?", "Take my wallet, just don't shoot!"],
    bump: ["Hey, watch it!", "Look where you're going!", "Excuse me!", "What's your problem?"],
    police: ["Police! Stop right there!", "Put your hands up!", "You're under arrest! Don't move!", "Stop, or I'll shoot!"],
    halt: ["Halt! This is a military area. Go away!", "You there! Stop! You can't be here!", "Stop right there! Restricted area!"],
    warn: ["Go away! Go away! I'm warning you!", "Turn around and leave, now!", "I said get out of here! I'm not joking!"],
    final: ["Last warning! Leave now, or we shoot!", "This is your final warning! Get out!"],
    fire: ["Open fire! Open fire!", "Intruder! Take them down!"],
    bus: ["हट जा भोसड़ी के!", "अबे हट जा भोसड़ी के!", "हट जा भोसड़ी के! अंधा है क्या?"]      // (the bus drivers: Hindi, with an Indian voice)
  }, last = {}, log = []; let cur = null, hindi = null, rank = 0, busy = 0, voices = null, bumpT = 0, polT = 0, stage = 0;
  const LATIN = ["Hut jaa, bhosdi kay!", "Abay, hut jaa, bhosdi kay!", "Hut jaa, bhosdi kay! Undha hai kyaa?"];      // (a device without a Hindi voice: spelled so that an English one says it)
  const pick = k => { const L = LINES[k]; let i = Math.floor(Math.random() * L.length); if (i === last[k]) i = (i + 1) % L.length; last[k] = i; return L[i]; };
  // somebody in the team is talking (V): the game's people keep quiet, or they'd talk over them and into your microphone
  const teamTalk = () => TALK.on || TALK.want || (NET.on && [...NET.members.values()].some(talking));
  function say(kind, at, who = 0, r = 1) {
    if (teamTalk()) return false;
    const ear = P.active ? P.root.position : camera.position, d = Math.hypot(at.x - ear.x, at.z - ear.z); if (d > 60 || (busy > 0 && r <= rank)) return false; if (SPEECH?.speaking && !cur) return false;      // (somebody is on the phone)
   
    const text = pick(kind); log.push([kind, text]); if (log.length > 40) log.shift(); rank = r; busy = 1.2 + text.length * 0.06;
    if (!SPEECH) return true; try { voices = voices?.length ? voices : SPEECH.getVoices().filter(v => /^en/i.test(v.lang)); if (cur) SPEECH.cancel(); const u = cur = new SpeechSynthesisUtterance(text), n = Math.abs(Math.floor(who)) || 0; if (voices.length) u.voice = voices[n % voices.length]; const army = /halt|warn|final|fire|police/.test(kind);
      if (kind === "bus") { const A = SPEECH.getVoices(), q = l => A.filter(v => l.test(v.lang)), man = L => L.find(v => /male|hemant|madhur|prabhat|ravi/i.test(v.name) && !/female/i.test(v.name)) ?? L[0]; hindi = man(q(/^hi/i)); if (hindi) { u.voice = hindi; u.lang = hindi.lang; } else { const e = man(q(/^en[-_]IN/i)); u.text = LATIN[LINES.bus.indexOf(text)]; if (e) { u.voice = e; u.lang = e.lang; } } }
      u.pitch = kind === "bus" ? 0.62 + (n % 4) * 0.07 : army ? 0.55 + (n % 4) * 0.08 : 0.8 + (n % 7) * 0.1; u.rate = kind === "bus" ? 1.18 : army ? 1.1 : 1.12 + (n % 3) * 0.06; u.volume = Math.max(0.15, Math.min(1, 1.15 - d / 55)); u.onend = u.onerror = () => { if (cur === u) { cur = null; busy = Math.min(busy, 0.3); } }; SPEECH.speak(u); } catch { cur = null; }
    return true;
  }
  const people = function* () { for (const f of townFolk) if (f.p.g.visible) yield f.p.g; if (typeof walkers !== "undefined") for (const w of walkers) if (w.pos ?? w.g?.position) yield w.g ?? { position: w.pos, id: 3 }; };
  const nearest = (r, ok = () => true) => { const p = P.root.position; let b = null, bd = r; for (const g of people()) { const d = Math.hypot(g.position.x - p.x, g.position.z - p.z); if (d < bd && Math.abs(g.position.y - p.y) < 3 && ok(g)) { bd = d; b = g; } } return b; };
  const witness = () => { if (busy > 0 || Math.random() < 0.35) return; const g = nearest(32); if (g) say("witness", g.position, g.id, 1); };
  const soldier = () => { const p = playerPos(); let b = null, bd = 90; for (const s of milSoldiers) { const q = s.p.g.position, d = Math.hypot(q.x - p.x, q.z - p.z); if (s.p.g.visible && d < bd) { bd = d; b = q; } } return b ? { x: p.x + (b.x - p.x) * Math.min(1, 25 / bd), z: p.z + (b.z - p.z) * Math.min(1, 25 / bd) } : { x: p.x + 14, z: p.z }; };
  function update(dt) {
    if (cur && teamTalk()) { SPEECH?.cancel(); cur = null; busy = 0; }
    busy -= dt; if (busy <= 0) rank = 0; if (!P.active) return;
    // a base: halt, go away, last warning, fire
    const t = WANT.inBase && !WANT.peace && WANT.level < 4 ? WANT.baseT : 0, s = WANT.inBase && WANT.level >= 4 ? 5 : t <= 0 ? 0 : t < 4 ? 1 : t < 8 ? 2 : t < BASE_GRACE - 3.5 ? 3 : 4; if (s > stage) say(["", "halt", "warn", "warn", "final", "fire"][s], soldier(), 40 + s, 3 + s); stage = s;      // (each more urgent than the one before: it may interrupt it)
    if (WANT.level > 0 && WANT.level < 4 && (polT -= dt) <= 0) { polT = 7 + Math.random() * 6; const p = playerPos(); for (const u of policeUnits) { const o = u.officer?.g; if (o?.visible && Math.hypot(o.position.x - p.x, o.position.z - p.z) < 38) { say("police", o.position, 20 + o.id % 5, 2); break; } } }
    if (onFootNow() && (bumpT -= dt) <= 0) { bumpT = 0.25; if (armed() && WPN.aim) { const a = P.camYaw ?? 0, p = P.root.position, g = nearest(8, q => { const x = q.position.x - p.x, z = q.position.z - p.z, l = Math.hypot(x, z) || 1; return Math.abs((x * Math.sin(P.root.rotation.y) + z * Math.cos(P.root.rotation.y)) / l) > 0.9; }); if (g && say("aimed", g.position, g.id, 1)) bumpT = 6; } else if (Math.hypot(P.vel.x, P.vel.z) > 3.4) { const g = nearest(1.25); if (g && say("bump", g.position, g.id, 0)) bumpT = 5; } }
  }
  // (the driver you threw out: with "carjack" five lines in all, and only while they still run after you)
  const chase = (e, dt) => { const g = e.holder, v = e.v; if ((e.said ?? 0) >= 4 || !g || (e.sayT = (e.sayT ?? 1) - dt) > 0 || P.vehicle !== v || Math.hypot(v.g.position.x - g.position.x, v.g.position.z - g.position.z) > CHASE_R) return; if (say("chase", g.position, g.id, 1)) { e.said = (e.said ?? 0) + 1; e.sayT = 4 + Math.random() * 3; } else e.sayT = 0.4; };
  return { say, update, witness, chase, LINES, log, get spoken() { return !!SPEECH; } };
})();
/* ==== VOICES END ==== */
