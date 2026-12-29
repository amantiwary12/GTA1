// used by gfx-only.mjs (tools/gfx)
export function gfxCheck(T, frame, run, check) {
  const { GFX, TREELOD, HUMANS, SKY, sun, WORLD, scene } = T, count = () => TREELOD.kinds.reduce((n, K) => n + (K.leafy ? K.near.count + K.far.count + (K.thin?.count ?? 0) : 0), 0), near = () => TREELOD.kinds.reduce((n, K) => n + (K.leafy ? K.near.count : 0), 0);
  const tiles = () => scene.children.filter(o => o.name === "terrainTile").length, t0 = tiles(), seen = [];
  T.placePlayer(1, 262, Math.PI); run(0.5);
  for (const k of GFX.ORDER) { GFX.set(k, false); run(0.3); const c = GFX.c; seen.push({ k, trees: count(), near: near(), fog: scene.fog.far });
    check(GFX.key === k && sun.shadow.mapSize.x === c.sh && HUMANS.max === c.ppl && SKY.u.uSteps.value === c.sky && scene.fog.far === c.fog && scene.children.filter(o => o.name === "grassNear").every(o => o.visible === c.grass), `${c.name}: its shadows, people, clouds, grass and view distance (${scene.fog.far} m) are in use; ${count()} trees drawn, ${near()} in full`); }
  check(seen.every((s, i) => !i || (s.trees >= seen[i - 1].trees && s.near >= seen[i - 1].near)) && seen[0].trees < seen[4].trees / 2, "each level draws at least as many trees as the one below it");
  GFX.set("nonsense", false); check(GFX.pick === "auto" && !!GFX.LEVELS[GFX.key], "an unknown level falls back to Auto");
  check(TREELOD.n > 10000 && !scene.children.some(o => o.name === "trees"), `all ${TREELOD.n} trees are in the distance table`);
  GFX.set("high", false); let worst = 0, hole = 0;
  for (const [x, z] of [[4600, 590], [-4500, 4560], [-2050, 1900]]) { T.placePlayer(x, z, 0.3); run(1); const c = T.camera.position, h = T.terrainHeight(c.x, c.z); if (!Number.isFinite(h)) hole++;
    if (!scene.children.some(o => o.name === "terrainTile" && o.geometry.boundingSphere && Math.hypot(o.geometry.boundingSphere.center.x - c.x, o.geometry.boundingSphere.center.z - c.z) < 290)) hole++; worst = Math.max(worst, Math.abs(T.P.root.position.y - T.terrainHeight(T.P.root.position.x, T.P.root.position.z))); }
  check(!hole && tiles() > t0 && worst < 3, `far places have their ground as soon as you arrive (${t0} tiles of land grew to ${tiles()}, you stand within ${worst.toFixed(2)} m of it)`);
}
