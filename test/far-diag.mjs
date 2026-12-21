console.warn = () => {}; const oe = console.error; console.error = () => {};
await import("./page.generated.mjs"); console.error = oe;
const T = globalThis.__T, S = T.SEA, W = T.WORLD;
const tiles = T.scene.children.filter(o => o.name === "terrainTile" || o.name === "houseLots"); let n = 0, sd = 11;
for (let k = 0; k < 400 && n < 120; k++) { sd = (sd * 16807) % 2147483647; const x = (sd / 2147483647 - 0.5) * 6000; sd = (sd * 16807) % 2147483647; const z = (sd / 2147483647 - 0.5) * 6000;
  if (Math.max(Math.abs(x), Math.abs(z)) < 1300 || T.TROADS.some(R => R.at(x, z).d < 40)) continue; const g = T.terrainHeight(x, z); if (g < S.y) continue;
  const hit = T.rayHit(x, g + 50, z, 0, -1, 0, 200, tiles); n++;
  if (!hit || Math.abs(hit.point.y - g) > 0.05) {
    let hd = 1e9, lot = null; for (const h of W.houses) { const d = Math.hypot(h.x - x, h.z - z); if (d < hd) { hd = d; lot = h.lot; } }
    console.log(`(${x.toFixed(0)}, ${z.toFixed(0)}) ground ${g.toFixed(2)} tile ${hit ? hit.point.y.toFixed(2) : "none"} | nearest house ${hd.toFixed(0)} m, lot ${lot ? JSON.stringify(lot).slice(0, 90) : "-"} | nearest road ${Math.min(...T.TROADS.map(R => R.at(x, z).d)).toFixed(0)} m`);
  } }
process.exit(0);
