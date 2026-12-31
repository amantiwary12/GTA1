// just the trucks, the gearbox, the hauliers and the towns' daily life:   node trucks-only.mjs   (PAGE=other.html for another page; PART=gears, freight or daily for one part of it)
import { readFileSync, writeFileSync } from "node:fs";
const tag = process.env.PART ? "-" + process.env.PART : "", s = readFileSync(new URL("./run-test.mjs", import.meta.url), "utf8"), c = s.indexOf("\nconst check = "), end = s.lastIndexOf("\nif (errors.length)") + 1, w = s.indexOf("\nfor (const h of T.villageHomes) {");
let head = s.slice(0, w + 1) + s.slice(s.indexOf("\n}\n", w) + 3, s.indexOf("\n", c + 1) + 1);
if (!head.includes("FREIGHT,")) head = head.replace("globalThis.__T = { ", 'globalThis.__T = { RIVERS, TRUCKS, GEARS, FREIGHT, DAILY: typeof DAILY === "undefined" ? null : DAILY, setHour: h => { dayHour = h; updateDayNight(0); }, ');
const need = s.match(/^const local = .*$/m)?.[0] ?? "", checks = readFileSync(new URL(process.env.CHECK ?? "./trucks-check.mjs", import.meta.url), "utf8");
writeFileSync(new URL(`./trucks${tag}.generated.mjs`, import.meta.url), head.split("page.generated.mjs").join(`trucks${tag}-page.generated.mjs`) + need + "\n" + checks + "\n" + s.slice(end));
await import(`./trucks${tag}.generated.mjs`);
