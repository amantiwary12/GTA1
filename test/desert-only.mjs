// just the helicopter-on-water-and-slopes checks (PART=heli) or the bone desert and its bridges (PART=desert, the default):   node desert-only.mjs   (QUICK=1 skips the drives; PAGE=other.html for another page)
import { readFileSync, writeFileSync } from "node:fs";
const PART = process.env.PART ?? "desert";
const s = readFileSync(new URL("./run-test.mjs", import.meta.url), "utf8"), c = s.indexOf("\nconst check = "), end = s.lastIndexOf("\nif (errors.length)") + 1;
const block = t => { const i = s.lastIndexOf("\n{\n", s.indexOf(t)) + 1; return s.slice(i, s.indexOf("\n}\n", i) + 3); };
const w = s.indexOf("\nfor (const h of T.villageHomes) {"), head = s.slice(0, w + 1) + s.slice(s.indexOf("\n}\n", w) + 3, s.indexOf("\n", c + 1) + 1);      // (without the walk into every home)
const need = s.match(/^const local = .*$/m)?.[0] ?? "";
writeFileSync(new URL(`./desert.${PART}.generated.mjs`, import.meta.url), head.split("page.generated.mjs").join(`desert-page.${PART}.generated.mjs`) + need + "\nconst wait = ms => new Promise(r => setTimeout(r, ms)), run = s => { for (let i = 0; i < s * 60; i++) frame(); };\n" + block(PART === "heli" ? "T.RIVER.lake; put(" : "T.SPANS.length >= 12") + s.slice(end));
await import(`./desert.${PART}.generated.mjs`);
