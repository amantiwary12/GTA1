// the whole truck block, from its parts
import { readFileSync } from "node:fs";
const R = f => readFileSync(new URL("./" + f, import.meta.url), "utf8").replace(/\r/g, "");
export const trucksCode = () => R("trucks.js").replace("//@CAB@", () => R("cab.js")).replace("//@BODIES@", () => R("bodies.js")).replace("//@WRAP@", () => R("wrap.js")) .replace(/\n*$/, "\n");
