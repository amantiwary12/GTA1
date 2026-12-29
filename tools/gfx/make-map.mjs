// Draws the map's two pictures once, in Chrome, into assets/map/map.js (run it after changing the land, the roads or the towns):
//   node tools/gfx/make-map.mjs [page.html]
import { execFileSync } from "node:child_process"; import { mkdirSync, writeFileSync, renameSync, existsSync } from "node:fs"; import { fileURLToPath } from "node:url"; import { tmpdir } from "node:os";
const root = fileURLToPath(new URL("../../", import.meta.url)), page = (process.argv[2] ?? "factory3d.html") + "?drawmap", out = root + "assets/map/map.js", old = out + ".old";
mkdirSync(root + "assets/map", { recursive: true }); if (existsSync(out)) renameSync(out, old);        // (so the page draws the map itself)
const txt = execFileSync("node", [root + "tools/guns/page-check.mjs", page, tmpdir(), "savemap=1"], { cwd: root, maxBuffer: 1 << 28, encoding: "utf8" }), m = txt.match(/MAPFILE(\{.*?\})/);
if (!m) { if (existsSync(old)) renameSync(old, out); throw new Error("no map came back: " + txt.slice(-400)); }
writeFileSync(out, "window.__map=" + m[1] + ";\n"); console.log("map written,", Math.round(m[1].length / 1024), "KB");
