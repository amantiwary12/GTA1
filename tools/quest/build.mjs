// node tools/quest/build.mjs [in.html] [out.html]: puts (or replaces) the adventure in the game and rewrites the guide
import fs from "node:fs"; import { CHAPTERS } from "./clues.mjs"; import "./guide.mjs";
const [, , a = "factory3d.html", b = a] = process.argv, H = "/* ==== ADVENTURE START ==== */\n", E = "/* ==== ADVENTURE END ==== */\n"; let s = fs.readFileSync(a, "utf8");
const data = CHAPTERS.map(c => ({ ...c, clues: c.clues.map(([t, r, k, p, , h]) => [t, r, k, p, "", h]) })), code = H + "const QUEST_DATA = " + JSON.stringify(data) + ";\n" + fs.readFileSync("tools/quest/quest.js", "utf8") + E;
const rep = (x, y) => { const n = s.split(x).length - 1; if (n !== 1) throw new Error(n + " x " + x); s = s.replace(x, () => y); };
if (s.includes(H)) s = s.slice(0, s.indexOf(H)) + code + s.slice(s.indexOf(E) + E.length);
else {
  rep("const GUNS_FREE = true; ", "const GUNS_FREE = false;"); rep("ammoPrice: 60, pack: 36 }", "price: 400, ammoPrice: 60, pack: 36 }");
  rep("const START = { cash: PL.cash,", "for (const [k, g] of Object.entries(PL.guns)) if (k !== \"none\") { g.own = false; g.ammo = 0; }   // you start with nothing but $500: guns are bought, found or robbed\nWPN.cur = 0;\nconst START = { cash: PL.cash,");
  rep("function resetWorld() {\n", "function resetWorld() {\n  questReset();\n"); rep("  if (P.climb) return null;\n  const lad = ladderNear(p);", "  if (P.climb) return null;\n  const quest = questInteraction(p); if (quest) return quest;      // (the open clue comes first, also beside a ladder)\n  const lad = ladderNear(p);");
  rep("  if (dmg <= 0) return;\n  if (kind === \"player\")", "  if (dmg <= 0) return;\n  if (kind === \"beast\") { beastHurt(dmg); return; }\n  if (kind === \"mark\") { Q.did = \"mark\"; return; }\n  if (kind === \"player\")");
  { const i = s.indexOf("function warBodies() {"), j = s.indexOf("  return _bodies;", i); s = s.slice(0, j) + "  questBodies(_bodies);                                        // (the Guardian in the crystal cavern, the mark of a shooting clue)\n" + s.slice(j); }
  for (const [f, d] of [["clubSlots", "slots"], ["clubDrink", "drink"], ["startBull", "bull"], ["startSlide", "slide"]]) { const m = new RegExp(`function ${f}\\([^)]*\\) \\{`).exec(s); if (!m) throw new Error(f); s = s.slice(0, m.index + m[0].length) + ` Q.did = "${d}";` + s.slice(m.index + m[0].length); }
  rep("holedWall(S, -hu, hu, -hv, 0.6, 0, Hc, [], LM.wall);", "holedWall(S, -hu, hu, -hv, 0.6, 0, Hc, [[1.5, 3.5, 0, 3]], LM.wall);");
  { const m = /\n  updateNPCs\(dt\);[^\n]*\n/.exec(s); s = s.slice(0, m.index + m[0].length) + "  updateQuest(dt, time);\n" + s.slice(m.index + m[0].length); }
  // underground the land is overhead: rounds must not "hit" it, nor the crosshair
  rep("if (!hit && p.y <= terrainHeight(p.x, p.z) + 0.2)", "if (!hit && !undergroundAt(p.x, p.y, p.z) && p.y <= terrainHeight(p.x, p.z) + 0.2)");
  rep("  for (let t = minT; t < best; t += 4) if (o.y + _wd.y * t < terrainHeight", "  if (!undergroundAt(o.x, o.y, o.z)) for (let t = minT; t < best; t += 4) if (o.y + _wd.y * t < terrainHeight");
  rep("<kbd>Tab</kbd>map · walk up to a door", "<kbd>J</kbd>clues · <kbd>Tab</kbd>map · walk up to a door"); rep("<b>Tab</b> map · <b>U</b> phone<br>", "<b>J</b> clues · <b>Tab</b> map · <b>U</b> phone<br>");
  rep('  sec("Map and GPS", [', '  sec("The adventure", [["J", "The clue journal: the open clue, your answer, hints, the letters you have"], ["F", "Take what you find, or ask somebody about Dr. Voss"]]);\n  sec("Map and GPS", [');
  rep("white-space: nowrap;\n  }\n  #playPad", "max-width: max(320px, calc(100vw - 620px)); text-align: center; line-height: 1.9;      /* (clear of the minimap and the weapon panel) */\n  }\n  #playPad");
  rep("grenades (guns are free at Iron Sights Guns)", "grenades (buy them at Iron Sights Guns; you start with none)"); rep("// for now every gun and every box of ammo in the gun shops is free", "// (true: every gun and every box of ammo in the gun shops is free)");
  rep("window.__game = { THREE,", "window.__game = { Q, BEAST, BUNK, LAB, GEMS, townFolk, questToggle, THREE,");
  const m = /\nfunction frame\([^)]*\) \{/.exec(s); if (!m) throw new Error("frame"); s = s.slice(0, m.index + 1) + code + s.slice(m.index + 1);
}
fs.writeFileSync(b, s); if (process.env.CHK) fs.writeFileSync(process.env.CHK, s.slice(s.indexOf('<script type="module">') + 22, s.lastIndexOf("</script>"))); console.log("adventure in " + b);
