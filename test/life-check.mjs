// the cities' life (tools/life): people driving, people's day, the business offices
export function lifeCheck(T, frame, check) {
  const { LIFE, TRAFFIC, OUTER, P, PL, WANT, WPN } = T, part = process.env.PART;
  const run = s => { for (let i = 0; i < s * 60; i++) frame(); }, few = L => JSON.stringify(L.slice(0, 5));
  WANT.peace = true; if (P.vehicle) T.exitVehicle(); PL.hp = 250;
  const R = OUTER.find(o => o.key === "rosehill");
  // really call the police off (clearWanted does nothing at no stars), and out of any arrest
  function calm() { if (PL.arrest || PL.dead) console.log("  calm: " + (PL.arrest ? "was being arrested" : "was down")); WANT.level = Math.max(1, WANT.level); T.clearWanted(true); PL.arrest = PL.dead = null; PL.hp = 250; }
  if (part !== "people" && part !== "voices" && part !== "town") cars();
  if (part === "town" || !part) town();
  if (part === "voices") for (let i = 0; i < 3; i++) voices(); else if (!part) voices();
  if (part !== "cars" && part !== "voices" && part !== "town") { day(); offices(); }

  function cars() {
    T.setHour(11); T.placePlayer(R.x - 233, R.z - 121, 0); run(2);
    const near = () => TRAFFIC.cars.filter(c => !c.away), A = near();
    check(TRAFFIC.cars.length > 30 && A.length >= 5, `${TRAFFIC.cars.length} people drive round the cities, ${A.length} of them near you`);
    check(A.every(c => c.crew?.visible), "every one of them has a driver at the wheel");
    const p0 = new Map(A.map(c => [c, c.g.position.clone()])); let hit = 0, off = 0, worst = 0;
    for (let i = 0; i < 60 * 40; i++) {
      frame(); if (i % 30) continue;
      for (const c of near()) {
        const p = c.g.position, y = p.y - R.y; if (y < -0.6 || y > 7.4) off++;
        for (const o of T.drivables) {
          if (o === c || o.away || o.g.visible === false || !o.fwd) continue; const q = o.g.position; if (Math.abs(q.x - p.x) + Math.abs(q.z - p.z) > 12 || Math.abs(q.y - p.y) > 2) continue;
          const d = T.rectOverlap(p.x, p.z, c.fwd.x, c.fwd.z, c.len / 2 - 0.15, 0.8, q.x, q.z, o.fwd.x, o.fwd.z, o.len / 2 - 0.15, 0.8); if (d > 0.1) { hit++; worst = Math.max(worst, d); }
        }
      }
    }
    const moved = A.filter(c => c.away || c.g.position.distanceTo(p0.get(c)) > 40).length;
    check(moved >= A.length * 0.7, `${moved} of ${A.length} got on their way in 40 s`);
    check(hit <= 2, `nobody drives into anybody (${hit} overlaps, worst ${worst.toFixed(2)})`);
    check(!off, `they all stay on the road surface (${off} off it)`);
    const v = near().find(c => c.v > 0) ?? near()[0]; T.placePlayer(v.g.position.x + 2, v.g.position.z, 0); T.enterVehicle(v); run(1);
    check(P.vehicle === v && !v.ai, "you can take one of their cars"); T.exitVehicle(); run(1); WANT.level = 0;
    const F = TRAFFIC.routes.find(r => r.name === "Maplewood tour"); let bad = 0, n = 0; const where = [];
    for (let u = 0; u < 1; u += 4 / F.length) { const p = F.curve.getPointAt(u), y = Math.max(T.terrainHeight(p.x, p.z), T.deckY(p.x, p.z, p.y + 0.4)); n++; if (Math.abs(y - p.y) > 0.6) { bad++; where.push([Math.round(p.x), Math.round(p.z), +(y - p.y).toFixed(1)]); } }
    check(bad < n * 0.02, `the Maplewood tour runs on streets and over the flyover (${bad} of ${n} spots off the surface ${few(where)})`);
  }

  function day() {
    const folk = () => LIFE.cities.get("rosehill")?.folk ?? [], st = () => { const c = {}; for (const f of folk()) { const k = f.life.path ? "walking" : f.life.st; c[k] = (c[k] ?? 0) + 1; } return c; };
    T.setHour(2); T.placePlayer(R.x, R.z + 40, 0); run(3); let c = st();
    check(folk().length >= 15 && c.sleep >= folk().length * 0.95, `at two in the morning Rosehill sleeps (${folk().length} people: ${JSON.stringify(c)}, ${folk().filter(f => f.life.lies).length} in beds you can see)`);
    for (const f of folk()) if (!f.life.st) console.log("  idle: " + JSON.stringify({ i: f.i, job: f.job, seen: f.life.seen, vis: f.p.g.visible, down: f.p.down, dead: f.dead, keys: Object.keys(f), n: f.life.n, at: f.p.g.position.toArray().map(Math.round), town: f.town.key }));
    T.setHour(5.9); let walk = 0, tot = 0; const wall = [];
    for (let i = 0; i < 60 * 55; i++) {
      frame(); if (i % 60) continue; const W = folk().filter(f => f.life.path); walk = Math.max(walk, W.length);
      for (const f of W) { if (f.life.i < 2 || f.life.i > f.life.path.length - 2) continue; const p = f.p.g.position, g = T.groundUnder(p.x, p.y + 2.2, p.z); tot++; if (g > p.y + 0.6) wall.push([Math.round(p.x - R.x), Math.round(p.z - R.z), +(g - p.y).toFixed(1)]); }
    }
    check(walk >= 5, `in the morning they walk to work (${walk} at once on the pavements)`);
    check(wall.length <= tot * 0.05, `they walk along the pavements, not through things (${wall.length} of ${tot} spots ${few(wall)})`);
    T.setHour(12); run(40); c = st(); check((c.work ?? 0) >= folk().length * 0.7, `at noon they're at work (${JSON.stringify(c)})`);
    T.setHour(23.6); run(80); c = st(); check((c.sleep ?? 0) >= folk().length * 0.7, `and at night they're back in bed (${JSON.stringify(c)})`);
  }

  function offices() {
    const act = () => { const it = T.nearestInteraction(); it?.act?.(); return it?.label; }, label = () => T.nearestInteraction()?.label ?? "";
    const stand = (F, q, d) => { T.placePlayer(q[0] + Math.sin(F.D.r) * d, q[2] + Math.cos(F.D.r) * d, 0); P.root.position.y = q[1] + 0.02; };
    const F = LIFE.OFFICES.find(o => o.D.o === "downtown") ?? LIFE.OFFICES[0];
    check(LIFE.OFFICES.length >= 10, `${LIFE.OFFICES.length} business offices`);
    T.setHour(11); WPN.cur = 0; stand(F, F.D.safe, 1.2); run(2);
    check(F.boss.p.g.visible && Math.abs(P.root.position.y - F.D.safe[1]) < 0.4, "the manager is in the office");
    check(/watching/.test(label()), `without a gun the safe is out of bounds (${label()})`);
    PL.guns.pistol = { own: true, ammo: 60 }; WPN.cur = 1; stand(F, F.D.boss, 2.6); run(0.5); const cash = PL.cash; let l = act();
    check(l === "Rob the office", `with a gun: "${l}"`); run(5.6); check(F.phase === 2, "the manager opens the safe");
    stand(F, F.D.safe, 1.2); run(0.3); l = act(); run(6.5); check(PL.cash >= cash + 2900, `"${l}": $${PL.cash - cash} in the bag`);
    run(5); check(F.bell > 0, "the alarm rings"); check(/emptied/.test(label()), "the safe is empty afterwards");
    const G = LIFE.OFFICES.find(o => o !== F && o.D.o === "rosehill") ?? LIFE.OFFICES.find(o => o !== F); WANT.peace = false; WANT.level = 0;
    T.setHour(1); stand(G, G.D.safe, 1.2); run(1); const c1 = PL.cash; check(!G.boss.p.g.visible, "at night nobody is there"); l = act(); let stars = 0;
    for (let i = 0; i < 60 * 21; i++) { frame(); PL.hp = 250; stars = Math.max(stars, WANT.level); }
    check(l === "Crack the safe" && G.phase === 2 && stars >= 2, `at night: "${l}", and the motion alarm brings the police (${stars} stars)`);
    act(); run(6.5); check(PL.cash > c1 + 2000, `and $${PL.cash - c1} from the safe`); WANT.peace = true;
  }

  // what people say, and when (the lines are kept in VOICE.log, also where the browser can't speak)
  function voices() {
    const { VOICE } = T, said = k => VOICE.log.some(l => l[0] === k), clear = () => { VOICE.log.length = 0; run(5); VOICE.log.length = 0; };
    calm(); LIFE.reset(); WANT.peace = false; WANT.level = 0; T.setHour(11); T.placePlayer(R.x - 233, R.z - 121, 0); run(2); clear();
    const v = TRAFFIC.cars.find(c => !c.away); T.placePlayer(v.g.position.x + 2, v.g.position.z, 0); T.enterVehicle(v); run(0.5); check(said("carjack"), `a driver you throw out shouts (${few(VOICE.log)})`); PL.hp = 250; run(9); check(said("chase"), "and runs after their car shouting"); { const at = v.g.position, e = { v, holder: { position: { x: at.x + 3, y: at.y, z: at.z }, id: 5 } }, keep = P.vehicle; VOICE.log.length = 0; let n = 0; P.vehicle = v; for (let i = 0; i < 60 * 90; i++) { VOICE.update(1 / 60); const k = VOICE.log.length; VOICE.chase(e, 1 / 60); if (VOICE.log.length > k || (k === 40 && VOICE.log.at(-1)?.[0] === "chase" && e.said !== n)) n = e.said; } check(e.said === 4, `four times, then they're quiet for good (${e.said} in 90 s)`); const f = { v, holder: { position: { x: at.x + 400, y: at.y, z: at.z }, id: 6 } }; for (let i = 0; i < 600; i++) { VOICE.update(1 / 60); VOICE.chase(f, 1 / 60); } check(!f.said, "and quiet once you've got away"); P.vehicle = keep; } if (P.vehicle) T.exitVehicle(); run(2);
    calm(); WANT.peace = true; clear(); const F = LIFE.OFFICES.find(o => o.D.o === "rosehill") ?? LIFE.OFFICES[0]; PL.guns.pistol = { own: true, ammo: 60 }; WPN.cur = 1; T.placePlayer(F.D.boss[0] + Math.sin(F.D.r) * 2.6, F.D.boss[2] + Math.cos(F.D.r) * 2.6, 0); P.root.position.y = F.D.boss[1] + 0.02; run(1); const it = T.nearestInteraction(); console.log("  at the manager: " + JSON.stringify({ label: it?.label, act: !!it?.act, gun: WPN.cur, own: PL.guns.pistol, office: F.i, phase: F.phase, cool: F.cool, near: F.near, dead: F.boss.dead, seen: F.boss.p.g.visible, boss: F.boss.p.g.position.toArray().map(Math.round), me: P.root.position.toArray().map(Math.round), veh: !!P.vehicle, alight: !!P.alight, board: !!P.board, hp: PL.hp, arrest: !!PL.arrest, down: !!PL.dead })); it?.act?.(); run(0.3); check(said("office"), `the manager answers when you rob the office (${few(VOICE.log)})`);
    WPN.cur = 0; calm(); run(2); WANT.level = 0; WANT.peace = false; T.placePlayer(R.x - 233, R.z - 121, 0); clear(); WANT.baseT = 0; T.placePlayer(862, 60, 0); let shot = 0; for (let i = 0; i < 60 * 19; i++) { frame(); PL.hp = 250; if (WANT.level >= 4) shot++; } const order = VOICE.log.map(l => l[0]).filter(k => /halt|warn|final|fire/.test(k)); check(order[0] === "halt" && order.includes("warn") && order.includes("final") && order.includes("fire") && shot > 0, `the base's soldiers shout before they shoot (${order.join(", ")})`); WANT.peace = true; calm();
  }

  // part 7: red lights, buses, guests in the cafés
  function town() {
    const { BUS, CITIES } = T; WANT.peace = true; T.setHour(11); const H = TRAFFIC.routes.map(r => TRAFFIC.holdsOf(r).length); check(CITIES.signals.length > 12 && H.reduce((a, b) => a + b, 0) > 25, `${CITIES.signals.length} crossings with signals, the drivers know ${H.reduce((a, b) => a + b, 0)} stop lines`);
    const M = OUTER.find(o => o.key === "meridian"); let ran = 0, over = 0, waits = new Set(), hit = 0; const bad = [];
    for (const [x, z] of [[R.x - 100, R.z - 121], [M.x + 20, M.z + 170]]) { T.placePlayer(x, z, 0); run(4); const was = new Map();
      for (let i = 0; i < 60 * 45; i++) { frame(); const now = TRAFFIC.cars.concat(BUS.buses).filter(c => !c.away && c.ai); for (const c of now) { const L = c.route.length, f = c.u * L + c.len / 2, w = was.get(c); if (c.red && c.v < 0.3) waits.add(c); if (w !== undefined) for (const h of c.route.holds) { const g0 = ((h.at - w) % L + L) % L, g1 = ((h.at - f) % L + L) % L; if (g0 < 5 && g1 > L - 5) { over++; const q = (CITIES.sig.value / 26 + h.ph) % 1; if (q > 0.55 && q < 0.98) { ran++; bad.push([c.name, +q.toFixed(2), +c.v.toFixed(1)]); } } } was.set(c, f); if (i % 30 === 0) for (const o of now) if (o !== c && T.rectOverlap(c.g.position.x, c.g.position.z, c.fwd.x, c.fwd.z, c.len / 2 - 0.15, 0.8, o.g.position.x, o.g.position.z, o.fwd.x, o.fwd.z, o.len / 2 - 0.15, 0.8) > 0.15 && Math.abs(o.g.position.y - c.g.position.y) < 2) hit++; } } }
    check(over >= 8 && waits.size >= 2, `${over} cars drove past a green light, ${waits.size} waited at a red one`); check(ran === 0, `nobody runs a red light (${ran} ${few(bad)})`); check(hit <= 2, `and nobody hits anybody (${hit})`);
    check(BUS.buses.length === 5 && BUS.stops.length >= 8, `${BUS.buses.length} buses, ${BUS.stops.length} stops`); const b = BUS.buses[0], s0 = b.route.busStops[1]; b.away = false; b.halt = b.open = 0; b.done = null; b.slow = 0; b.g.visible = true; b.u = (s0.at - 30) / b.route.length; b.v = 0; b.place(); T.placePlayer(s0.x, s0.z, 0); let opened = false, t = 0; for (; t < 60 * 25 && !(opened = b.halt > 0 && b.open > 0.9); t++) frame();
    const gap = Math.hypot(b.g.position.x - s0.x, b.g.position.z - s0.z); check(opened && gap < 9, `the bus halts at ${s0.name} and opens its doors (${(t / 60).toFixed(0)} s, ${gap.toFixed(1)} m from the sign)`);
    const f = b.fwd, c = b.g.position; T.placePlayer(c.x - f.z * 2.4, c.z + f.x * 2.4, 0); run(0.1); const cash = PL.cash; T.rideKey(); check(P.ride === b && PL.cash === cash - 2, "you get on for $2"); const from = c.clone(); let next = false; for (let i = 0; i < 60 * 70 && !next; i++) { frame(); next = b.halt > 0 && c.distanceTo(from) > 100; } check(P.ride === b && next, `and ride to the next stop (${c.distanceTo(from).toFixed(0)} m on)`); T.rideKey(); run(0.5); check(!P.ride && Math.abs(P.root.position.y - R.y) < 1.2, "you get off on the street"); T.placePlayer(c.x + f.z * 2, c.z - f.x * 2, 0); T.enterVehicle(b); T.keys?.add("KeyW"); run(4); T.keys?.delete("KeyW"); check(P.vehicle === b, "you can take the bus yourself"); T.exitVehicle(); run(1);
    const D = LIFE.CAFES.find(d => d.o === "rosehill"); T.placePlayer(D.a[0], D.a[2], 0); run(3); const G = LIFE.GUESTS.filter(g => g.seat); check(G.length >= 3 && G.every(g => g.p.g.visible && g.p.knees), `${G.length} guests sit in the cafés near you`); T.setHour(3); run(3); check(!LIFE.GUESTS.some(g => g.seat), "at three in the morning the cafés are empty");
  }
}
