// THE GREAT GOOSE CHASE: the rules of the hunt, in one place. The server runs them for a team; the page runs the same
// code for somebody playing alone (tools/hunt/build.mjs copies this file into it, so there is only one version).
// meta: one entry per clue, { p: how many parts it has, seq: parts go in order, win: [solo, team] seconds all parts must fall within }
// A game G: { status "play" | "over", won, round, order: clue ids in this game's order (the last clue is always the finale),
//   done: { clue: { by, slot, n } }, parts: { clue: { part: { by, slot, at } } } }
export function huntNew(meta, round = 1, rnd = Math.random) {
  const n = meta.length, mid = Array.from({ length: n - 2 }, (_, i) => i + 1);
  for (let i = mid.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [mid[i], mid[j]] = [mid[j], mid[i]]; }
  return { status: "play", won: false, round, order: [0, ...mid, n - 1], done: {}, parts: {} };      // (the warm-up first, the finale last, a new order every game)
}
export const huntNumber = (G, c) => G.order.indexOf(c) + 1;
// the open clues: one for everybody still standing, so a team can split up; alone it's one after the other
export function huntOpen(G, width) {
  if (!G || G.status !== "play") return [];
  const last = G.order[G.order.length - 1], left = G.order.filter(c => !G.done[c] && c !== last);
  return left.length ? left.slice(0, Math.max(1, width)) : G.done[last] ? [] : [last];
}
// somebody did part p of clue c. Returns null (not allowed or not new), or { part, solved, won }
export function huntPart(G, meta, c, p, who, width, now = Date.now()) {
  const m = meta[c];
  if (!m || !Number.isInteger(p) || p < 0 || p >= m.p || !huntOpen(G, width).includes(c)) return null;
  const got = G.parts[c] ??= {};
  if (m.win) { const s = m.win[width > 1 ? 1 : 0] * 1000; for (const k in got) if (now - got[k].at > s) delete got[k]; }   // (too slow: that half has to be done again)
  if (got[p] || (m.seq && p > 0 && !got[p - 1])) return null;
  got[p] = { by: who.name, slot: who.slot ?? 0, at: now };
  if (Object.keys(got).length < m.p) return { part: p, solved: false, won: false };
  G.done[c] = { by: who.name, slot: who.slot ?? 0, n: huntNumber(G, c) };
  delete G.parts[c];
  if (Object.keys(G.done).length >= meta.length) { G.status = "over"; G.won = true; }
  return { part: p, solved: true, won: G.won };
}
