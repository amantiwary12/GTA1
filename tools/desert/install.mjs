// Puts the bone desert and the flyovers into a page:   node tools/desert/install.mjs <in.html> <out.html>
// Works on any version of the page: a page that has them already gets the blocks replaced, a page without gets the hooks too.
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, src = f => readFileSync(new URL("./" + f, import.meta.url), "utf8").replace(/\r/g, "").replace("  /*KINGTRICKS*/\n", () => readFileSync(new URL("./kingtricks.js", import.meta.url), "utf8").replace(/\r/g, ""));
let s = readFileSync(inn, "utf8"); const crlf = s.includes("\r\n"); s = s.replace(/\r/g, "");
const START = k => `/* ==== ${k} START (made from tools/desert by install.mjs: edit it there) ==== */\n`, END = k => `/* ==== ${k} END ==== */\n`;
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const block = (key, file, before, last) => {
  const body = START(key) + src(file).trimEnd() + "\n" + END(key), i = s.indexOf(START(key));
  if (i >= 0) { const j = s.indexOf(END(key), i); s = s.slice(0, i) + body + s.slice(j + END(key).length); return; }
  const k = last ? s.lastIndexOf(before) : s.indexOf(before); if (k < 0 || (!last && s.indexOf(before, k + 1) >= 0)) throw new Error("anchor: " + before);
  s = s.slice(0, k) + body + s.slice(k);
};
const hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
block("DESERT LAND", "land.js", "function baseHeight(x, z) {\n");
block("SPANS LAYOUT", "spans-layout.js", "  // ---- houses ----\n");
import("./hooks.mjs").then(m => { m.default({ hook, once, block, has: t => s.includes(t) }); writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("installed into", out); });
