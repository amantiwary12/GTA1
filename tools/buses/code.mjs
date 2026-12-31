// a source file of the buses, with the parts that live in files of their own put in (designs.js, inside.js)
import { readFileSync } from "node:fs";
const get = f => readFileSync(new URL("./" + f, import.meta.url), "utf8").replace(/\r/g, "");
export const busCode = f => get(f).replace("/*DESIGNS*/\n", () => get("designs.js")).replace("/*INSIDE*/\n", () => get("inside.js"));
