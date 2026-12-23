// node tools/vehicles/scripts/swap-private.mjs <in> <out>: puts tools/vehicles/private.js (the private helicopter's model) in the game
import fs from "node:fs"; const [a, b] = process.argv.slice(2); let s = fs.readFileSync(a, "utf8"); const E = "const heli = makeHeli();\n";
const st = ["/* ---- your private helicopter (", "/* ---- the helicopter: a light police-style"].map(t => s.indexOf(t)).find(i => i >= 0), e = s.indexOf(E);
if (!(st > 0 && e > st)) throw new Error("can't find the helicopter in the page"); s = s.slice(0, st) + fs.readFileSync(new URL("../private.js", import.meta.url), "utf8").replace(/\r\n/g, "\n").trimEnd() + "\n" + s.slice(e); fs.writeFileSync(b, s); console.log("ok");
