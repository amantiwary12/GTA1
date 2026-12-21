// node tools/vehicles/scripts/swap-cockpit.mjs <in> <out>: puts (or replaces) cockpit.js in the game
import fs from "node:fs"; const [a, b] = process.argv.slice(2); let s = fs.readFileSync(a, "utf8"); const C = fs.readFileSync("tools/vehicles/cockpit.js", "utf8").trimEnd() + "\n", H = "  /* ---- cockpit interiors (the C view)", E = "  return { KITTED, rollGear, ";
const rep = (x, y) => { if (s.split(x).length !== 2) throw new Error(s.split(x).length - 1 + " x " + x); s = s.replace(x, () => y); };
if (s.includes(H)) s = s.slice(0, s.indexOf(H)) + C + s.slice(s.indexOf(E)); else { rep(E, C + E + "cockpit, "); rep("flying = new Set(milFlights.map(f => f.u));", "flying = new Set(milFlights.map(f => f.u));\n  MILKIT.cockpit(P.mil, !!P.mil && P.cockpit);"); }
fs.writeFileSync(b, s); fs.writeFileSync(process.env.CHK, s.slice(s.indexOf('<script type="module">') + 22, s.lastIndexOf("</script>"))); console.log("ok");
