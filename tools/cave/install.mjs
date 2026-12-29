// node tools/cave/install.mjs <in.html> <out.html>: the cave's crystals and stalagmites (after tools/cine). Safe to run again: then only the block is replaced.
import fs from "node:fs"; const [, , a, b = a] = process.argv; let s = fs.readFileSync(a, "utf8").replace(/\r\n/g, "\n"); const H = "/* ==== CRYSTALS START ====", E = "/* ==== CRYSTALS END ==== */\n", code = fs.readFileSync(new URL("./crystals.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const hook = (done, x, y) => { if (s.includes(done)) return; const n = s.split(x).length - 1; if (n !== 1) throw new Error(`${n} times: ${x.slice(0, 90)}`); s = s.replace(x, () => y); };
const at = "// stalactites from the roof, stalagmites from the floor, and columns in the cavern\n";
if (s.includes(H)) s = s.slice(0, s.indexOf(H)) + code + s.slice(s.indexOf(E) + E.length); else hook(H, at, code + at);
hook("downGeo = CRYS.drip(1)", 'const downGeo = new THREE.ConeGeometry(1, 1, 7).rotateX(Math.PI).translate(0, -0.5, 0), upGeo = new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0);', "const downGeo = CRYS.drip(1).rotateX(Math.PI), upGeo = CRYS.drip(2);");
hook('std(0x8f8578, { roughness: 0.62', 'const stoneMat = detailMat(std(0x8a8074, { roughness: 0.9, metalness: 0, flatShading: true }), "cave");\n  const downGeo', 'const stoneMat = detailMat(std(0x8f8578, { roughness: 0.62, metalness: 0 }), "cave"); CRYS.stone = stoneMat;\n  const downGeo');
if (!s.includes("const mats = CRYS.mats;")) { const i = s.indexOf("  const prism = k => {\n    const tip = 0.26"), z = s.indexOf("  const lists = [[], [], [], []], up = V(0, 1, 0)", i); if (i < 0 || z < 0) throw new Error("the old crystals"); s = s.slice(0, i) + "  const mats = CRYS.mats;\n" + s.slice(z); }
hook("CRYS.skirt(at, dir", "  const cluster = (at, dir, n, s0, s1, kind, l0 = 2, l1 = 4) => {\n", "  const cluster = (at, dir, n, s0, s1, kind, l0 = 2, l1 = 4) => {\n    CRYS.skirt(at, dir, s1, kind);\n");
{ const i = s.indexOf("  lists.forEach((list, k) => shapes.forEach((geo, sh) => {"); if (i >= 0) { const z = s.indexOf("  }));\n", i) + 7; s = s.slice(0, i) + "  lists.forEach((list, k) => CRYS.put(list, k, caveGroup)); CRYS.finish(caveGroup, CRYS.stone);\n" + s.slice(z); } }
hook("inLab ? 0.5 : 0.15)", "hemi.intensity += ((inLab ? 0.5 : 0.04) - hemi.intensity) * ugK;", "hemi.intensity += ((inLab ? 0.5 : 0.15) - hemi.intensity) * ugK;");      // (you can make out the rock, and what stands in front of it)
// (the ones on the walls grew into the rock: only their feet showed)
hook("dir = ax.clone().sub(p)", "dir = p.clone().sub(ax).normalize().lerp(up, 0.45).normalize();", "dir = ax.clone().sub(p).normalize().lerp(up, 0.35).normalize();");
hook("> 0.2 ? 2 : 0), 1.1, 2.1);", "+ (Math.sin(p.x * 3.1 + p.z * 1.7) > 0.2 ? 2 : 0));", "+ (Math.sin(p.x * 3.1 + p.z * 1.7) > 0.2 ? 2 : 0), 1.1, 2.1);");
fs.writeFileSync(b, s); console.log("the cave installed into " + b);
