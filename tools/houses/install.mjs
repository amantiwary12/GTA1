// Puts the realistic houses into a page:   node tools/houses/install.mjs <in.html> <out.html>
// Works on a page that has them already (the block is replaced) and on one that doesn't (the hooks go in too).
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const src = f => readFileSync(new URL("./" + f, import.meta.url), "utf8").replace(/\r/g, "");
export const block = () => src("kit.js").trimEnd() + "\n" + src("looks.js").replace("  //PLACES\n", () => src("places.js").trimEnd() + "\n").trimEnd() + "\n";
export function apply(s) {
  s = s.replace(/\r/g, "");
  const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 100)}`); s = s.replace(a, () => b); };
  const hook = (a, b) => { if (!s.includes(b)) once(a, b); };
  const A = "  /* ==== HOUSES START ====", Z = "  /* ==== HOUSES END ==== */\n", i = s.indexOf(A);
  if (i >= 0) s = s.slice(0, i) + block() + s.slice(s.indexOf(Z, i) + Z.length); else once("  // ---- building it all\n", block() + "  // ---- building it all\n");
  // the shell kit: one material for every opaque surface (HL: texture -> layer), texture coordinates in the house's own frame
  hook('  const use = k => (S = CH[k] ??= { p: [], n: [], c: [], u: [], k });\n', `  const HL = {}; let KC = "plain", HR = null;                  // the texture array's layers; the surface in use; a kind's better surfaces (RESKIN)
  const use = k => { if (HR && k === "roof") k = HR.roof ?? k; KC = k; const a = HL[k] != null ? "all" : k; return (S = CH[a] ??= { p: [], n: [], c: [], u: [], k: a }); };\n`);
  hook("    const Tt = tex[S.k]?.userData.tile ?? 2, ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);\n    for (const p of [a, b, c]) { S.p.push(...p); S.n.push(nx, ny, nz); S.u.push(...(ay > ax && ay > az ? [p[0] / Tt, p[2] / Tt] : ax > az ? [p[2] / Tt, p[1] / Tt] : [p[0] / Tt, p[1] / Tt])); }\n",
    `    const Tt = tex[KC]?.userData.tile ?? 2, lnx = nx * cs - nz * sn, lnz = nx * sn + nz * cs, hl = Math.hypot(lnx, lnz), flat = hl < 0.05, hx = flat ? 1 : lnz / hl, hz = flat ? 0 : -lnx / hl;
    for (const p of [a, b, c]) { S.p.push(...p); S.n.push(nx, ny, nz); const dx = p[0] - ox, dz = p[2] - oz, lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;       // across the face, and up it
      S.u.push((lx * hx + lz * hz) / Tt, (flat ? lz : (p[1] - oy) * hl - (lx * lnx + lz * lnz) / hl * ny) / Tt); if (S.k === "all") S.u.push(HL[KC]); }\n`);
  hook('slab: o.slab ?? false, mids', 'bare: o.bare ?? false, round: o.round ?? 0, slab: o.slab ?? false, mids');
  hook('const s = { x0, x1, z0, z1, y0, y1, col, k, holes: []', 'const s = { x0, x1, z0, z1, y0, y1, col, k: HR?.[k] ?? k, holes: []');
  hook('L0 = along ? s.x0 : s.z0 + T, L1 = along ? s.x1 : s.z1 - T, hs =', 'rd = s.round ? s.round - (along ? 0 : T) : 0, L0 = (along ? s.x0 : s.z0 + T) + rd, L1 = (along ? s.x1 : s.z1 - T) - rd, hs =');
  hook('    use("plain"); for (const [x, z] of [[s.x0, s.z0], [s.x1, s.z0], [s.x0, s.z1], [s.x1, s.z1]]) bx(x - 0.09,', '    use("plain"); if (!s.bare) for (const [x, z] of [[s.x0, s.z0], [s.x1, s.z0], [s.x0, s.z1], [s.x1, s.z1]]) bx(x - 0.09,');
  hook('    band(s, s.y1 - 0.22, s.y1, 0.07, s.trim);\n', '    if (!s.bare) band(s, s.y1 - 0.22, s.y1, 0.07, s.trim);\n');
  hook('    else { bx(s.x0, s.x1, FY, s.y0, s.z0, s.z1, 0xcfc8bc, "stone"); bx(ix0,', `    else if (s.round) { const q = s.round - T; for (const r of [[ix0, ix1, iz0 + q, iz1 - q], [ix0 + q, ix1 - q, iz0, iz0 + q], [ix0 + q, ix1 - q, iz1 - q, iz1]]) bx(r[0], r[1], s.y0, s.y0 + 0.03, r[2], r[3], s.fl, s.flK); solid(s.x0, s.x1, FY, s.y0 + 0.03, s.z0, s.z1); }
    else { bx(s.x0, s.x1, FY, s.y0, s.z0, s.z1, 0xcfc8bc, "stone"); bx(ix0,`);
  hook('wallC = 0xffffff, o = 0.55, k = "roof") => {\n', 'wallC = 0xffffff, o = 0.55, k = "roof") => { wallK = HR?.[wallK] ?? wallK; k = HR?.[k] ?? k;\n');
  hook('        use("plaster"); quad([X0, Y0, Z0], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z0], s.inC', '        use(s.bare ? "stucco" : "plaster"); quad([X0, Y0, Z0], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z0], s.inC');
  hook('bx(...B6, c, "plaster"); solid(...B6);', 'bx(...B6, c, LH?.look ? "stucco" : "plaster"); solid(...B6);');
  // building them
  hook('    const m = new THREE.Mesh(geo, MATS[t.k]); m.castShadow = t.k !== "glass" && t.k !== "lamp";', `    if (t.k === "all") { geo.setAttribute("hUv", new THREE.Float32BufferAttribute(t.u, 3)); geo.deleteAttribute("uv"); }
    const m = new THREE.Mesh(geo, MATS[t.k]); m.castShadow = !NOSHADOW.has(t.k);`);
  hook('    ox = h.x; oy = h.y; oz = h.z; cs =', '    LH = h; ox = h.x; oy = h.y; oz = h.z; cs =');
  hook('  for (const h of WORLD.houses) {\n    begin(h, 0);\n    const ck = Math.floor(h.x / 1200) * 100 + Math.floor(h.z / 1200);', '  for (const h of ALLH) {\n    begin(h, 0);\n    const ck = Math.floor(h.x / 600) * 100 + Math.floor(h.z / 600);');
  hook('    (B[h.kind] ?? B.cabin)();\n    for (const s of SH) flushShell(s);\n', '    if (h.look) LOOK[h.look].b(); else { HR = RESKIN[h.kind] ?? null; (B[h.kind] ?? B.cabin)(); }\n    for (const s of SH) flushShell(s); HR = null;\n');
  hook('    FIT[h.kind]?.();\n', '    if (h.look) { LOOK[h.look].f(); dress(h); } else FIT[h.kind]?.();\n');
  hook('const near = []; for (const h of WORLD.houses) { const d = Math.hypot(h.x - focus.x', 'const near = []; for (const h of ALLH) { const d = Math.hypot(h.x - focus.x');
  // the towns' homes are built with these too (WORLD_BUILD picks WORLD.townHomes up)
  hook('    if (kind === "house") vHome(x - VC.x, z - VC.z, ry, { name: `House, ${T.name}`', `    { const L = T.style === "brick" ? ["slate", "frames", "travertine", "nordic"] : T.style === "timber" ? ["logs", "siding", "stonecot", "logs"] : ["apex", "bungalow", "frames", "travertine"], n = plan.homes.findIndex(q => q[0] === u && q[1] === v);
      if (L) { (WORLD.townHomes ??= []).push({ x, z, y: Y + 0.15, ymin: Y - 1, yaw: ry, r: 8, kind: "town", look: L[n % L.length], seed: 100 + ti * 40 + n * 7, town: T.key }); continue; } }
    if (kind === "house") vHome(x - VC.x, z - VC.z, ry, { name: \`House, \${T.name}\``);
  // a page from before the logs: Pine Ridge's homes
  s = s.replace('T.style === "timber" ? ["siding", "stonecot", "siding", "nordic"]', 'T.style === "timber" ? ["logs", "siding", "stonecot", "logs"]');
  // the farmhouse is a house of its own now, the barn stays
  hook('      const s1 = shell(2, 10, -1, 6, 0, 5.6, c, "wood"', '      if (!RESKIN.farm) { const s1 = shell(2, 10, -1, 6, 0, 5.6, c, "wood"');
  hook('      const s2 = shell(-20, -8, -6, 4, 0, 5, bc, "wood"', '      } const s2 = shell(-20, -8, -6, 4, 0, 5, bc, "wood"');
  hook("    farm: () => { stairZ(2.2, 3.2", "    farm: () => { if (!RESKIN.farm) { stairZ(2.2, 3.2");
  hook("      BY = 0; for (let i = 0; i < 4; i++) U.bale(-18.6", "      } BY = 0; for (let i = 0; i < 4; i++) U.bale(-18.6");
  // Green Valley (the round huts and the old places stay)
  if (!s.includes("const vNew = ")) { once("// homes along the street (the west side faces east", `const vNew = (u, w, yaw, look, seed) => { let y = -1e9, lo = 1e9; for (const a of [-5, 0, 5]) for (const b of [-5, 0, 5]) { const q = vy(u + a, w + b); y = Math.max(y, q); lo = Math.min(lo, q); } (WORLD.townHomes ??= []).push({ x: VC.x + u, z: VC.z + w, y: y + 0.16, ymin: lo - 0.6, yaw, r: 8, kind: "village", look, seed }); };
// homes along the street (the west side faces east`);
    for (const [a, b] of [['vHome(-12, -38, E, { name: "Cottage" }', 'vNew(-12.5, -38, E, "stonecot", 7);'], ['vHome(12, -36, W, { name: "Cottage" }', 'vNew(12.5, -36, W, "siding", 9);'], ['vHome(-12.5, -18, E, { name: "House"', 'vNew(-13.5, -18, E, "frames", 7);'], ['vHome(-12, 14, E, { name: "Cottage" }', 'vNew(-12.5, 14, E, "nordic", 9);'], ['vHome(12.5, 16, W, { name: "House"', 'vNew(13.8, 16, W, "bungalow", 8);'], ['vHome(12, 31, W, { name: "Cottage" }', 'vNew(12.5, 31, W, "siding", 12);']]) {
      const i = s.indexOf(a), j = s.indexOf("\n", i); if (i < 0) throw new Error("no " + a); s = s.slice(0, i) + b + s.slice(j); } }
  hook("    TREES.plant(x, y - 0.1, z, i % 4 === 0 ? 3 : 1, s * 0.78);", '    if (WORLD.townHomes?.some(h => h.kind === "village" && Math.abs(h.x - x) < 9.5 && Math.abs(h.z - z) < 9.5)) return;      // (not against a house)\n    TREES.plant(x, y - 0.1, z, i % 4 === 0 ? 3 : 1, s * 0.78);');
  s = s.replace("[16, 25], [15, 22], [-26, 12]", "[16, 25], [20.5, 24], [-26, 12]");
  // the towns' shops get real fronts
  hook("hh => (keeper = shopBuild(hh, S)));\n", 'hh => (keeper = shopBuild(hh, S)));\n    (WORLD.townHomes ??= []).push({ x, z, y: Y, ymin: Y - 0.5, yaw: ry, r: 6, kind: "shop", look: "shop" + T.style, seed: 30 + ti * 50 + i });\n');
  // Maple Heights
  hook("      if (f > 0) {                                  // a flat:", "      if (f > 0) { /* (furnished by tools/houses: LOOK.heights) */ } else if (f > 9) {      // a flat:");
  hook("  cSolid(cx, cy, cz, 0, g => {\n    const W = A.u1 - A.u0, D = A.v1 - A.v0,", '  (WORLD.townHomes ??= []).push({ x: cx + 94, z: cz - 24, y: cy, ymin: cy - 0.5, yaw: 0, r: 11, kind: "flats", look: "heights", seed: 11 });\n  cSolid(cx, cy, cz, 0, g => {\n    const W = A.u1 - A.u0, D = A.v1 - A.v0,');
  return s;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) { const [, , inn, out] = process.argv, s = readFileSync(inn, "utf8"), crlf = s.includes("\r\n"), r = apply(s); writeFileSync(out, crlf ? r.replace(/\n/g, "\r\n") : r); console.log("houses installed into", out); }
