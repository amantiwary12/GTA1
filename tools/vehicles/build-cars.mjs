// node tools/vehicles/build-cars.mjs [in.html] [out.html]: puts (or replaces) the cars (cars.js + shell.js + cabin.js + styles.js) in the game
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), rd = f => fs.existsSync(`${HERE}/${f}`) ? fs.readFileSync(`${HERE}/${f}`, "utf8").replace(/\r/g, "").trimEnd() + "\n" : "";
export const carsCode = () => rd("cars.js").replace("//@CABIN@\n", () => rd("shell.js") + rd("cabin.js")).replace("//@STYLES@\n", () => rd("styles.js").replace("//@LOOKS@\n", () => rd("looks.js"))) + "/* ==== CARS END ==== */\n";
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , a = "factory3d.html", b = a] = process.argv, H = "/* ==== CARS START ====", E = "/* ==== CARS END ==== */\n"; let s = fs.readFileSync(a, "utf8");
  if (!s.includes(H) || !s.includes(E)) throw new Error("no CARS block in " + a);
  s = s.slice(0, s.indexOf(H)) + carsCode() + s.slice(s.indexOf(E) + E.length); fs.writeFileSync(b, s); console.log("ok", b);
}
