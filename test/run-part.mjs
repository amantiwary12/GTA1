// part of run-test.mjs on its own (less time and memory):   node run-part.mjs "from this section title" ["up to this one"]
// (a title is the start of a section's // comment, for example "money, weapons" or "the airports"; without the second it runs to the end)
import { readFileSync, writeFileSync } from "node:fs";
const s = readFileSync(new URL("./run-test.mjs", import.meta.url), "utf8"), at = t => { const i = s.indexOf("\n// " + t); if (i < 0) throw new Error("no section starts with: " + t); return i + 1; };
const c = s.indexOf("\nconst check = "), head = s.slice(0, s.indexOf("\n", c + 1) + 1), end = s.lastIndexOf("\nif (errors.length)") + 1, [, , from, to] = process.argv;
writeFileSync(new URL(`./part${process.env.TAG ?? ""}.generated.mjs`, import.meta.url), head.split("page.generated.mjs").join(`part${process.env.TAG ?? ""}-page.generated.mjs`) + s.slice(at(from), to ? at(to) : end) + s.slice(end));
await import(`./part${process.env.TAG ?? ""}.generated.mjs`);
