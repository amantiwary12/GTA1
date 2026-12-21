// Packs every .glb under assets/ into a .glb.js beside it, so the game can load its people even when
// factory3d.html is opened straight from disk (double-clicked: a file:// page may not fetch files, but it may run
// <script src>). Each .glb.js just hands the model, base64-encoded, to window.__glb (see loadGLB in the page).
// Run it again whenever a .glb changes:   node tools/pack-models.mjs
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const walk = d => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
let n = 0, bytes = 0;
for (const f of walk(join(root, "assets")).filter(f => f.endsWith(".glb"))) {
  const key = relative(root, f).split("\\").join("/"), b64 = readFileSync(f).toString("base64");
  writeFileSync(f + ".js", `// ${key}, packed by tools/pack-models.mjs (for opening the page from disk)\nwindow.__glb(${JSON.stringify(key)}, "${b64}");\n`);
  n++; bytes += b64.length;
}
console.log(`packed ${n} models (${(bytes / 1048576).toFixed(1)} MB of base64)`);
