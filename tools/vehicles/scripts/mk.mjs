import fs from "node:fs"; const [html, out] = process.argv.slice(2), L = fs.readFileSync("run-test.mjs", "utf8").split("\n");
const end = L.findIndex((l, i) => i > 40 && /^(\{|check\(|for |run\(|startPlay|T\.startPlay)/.test(l)); let pre = L.slice(0, end).join("\n");
pre = pre.replace(/HUMANS, HUMAN_FIGS, NPC_MODELS, humanModel, /, "").replaceAll("page.generated.mjs", out + ".page.mjs").replace('join(here, "..", "factory3d.html")', `join(here, ${JSON.stringify(html)})`);
// close any block left open by the cut
let depth = 0; for (const c of pre.replace(/`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|\/\/.*$/gm, "")) depth += c === "{" ? 1 : c === "}" ? -1 : 0;
fs.writeFileSync(out + ".mjs", pre + `
{ const rr = [], Pl = T.P, go = s => { for (let i = 0; i < s * 60; i++) frame(); };
  for (let k = 0; k < 8; k++) { if (!k) T.startPlay(); T.restoreVehicles(); go(k ? 14 : 2); const b = T.RIVER_BOATS.find(x => x.ai && x.kind === "speedboat"); if (!b) { rr.push("none"); continue; }
    const p0 = b.g.position.clone(), q = T.riverQ(p0.x, p0.z); T.placePlayer(p0.x + 1, p0.z, 0); go(0.2); T.enterBoat(b); T.keys.clear(); T.keys.add("w"); go(3); T.keys.clear(); go(0.5);
    rr.push((Pl.boat === b ? "" : "not aboard ") + b.g.position.distanceTo(p0).toFixed(0) + " m (" + (q?.s === -1 ? "lake" : "river") + " " + q?.sd.toFixed(0) + ")"); T.playAction?.(); if (Pl.boat) Pl.boat = null; }
  console.log("SPEEDBOAT ${out}:", rr.join(", ")); process.exit(0); }
` + "}".repeat(Math.max(0, depth)));
console.log(out, "cut at line", end, "open blocks", depth);
