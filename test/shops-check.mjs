export function shopsCheck(T, frame, run, check) {
  const { GUNSTORES: D, P, PL, townRoadD, nearestGuns, leadToGuns, MAPX, TROADS } = T, L = D.list; T.WANT.peace = true;
  let worst = 0, at = null; for (const R of TROADS) for (const p of (R.P ?? R.pts ?? []).filter((_, i) => i % 6 === 0)) { const d = nearestGuns(p).d; if (d > worst) { worst = d; at = p; } }
  check(L.length >= 30, `${L.length} depots: ${L.slice(0, 12).map(d => d.name).join(", ")}...`); check(worst < 1600, `nowhere on the roads is over 1.6 km from a gun shop (worst ${worst.toFixed(0)} m at ${at?.x.toFixed(0)}, ${at?.z.toFixed(0)})`);
  const bad = L.filter(d => townRoadD(d.x, d.z) < 11); check(!bad.length, "none stands on a road");
  let ok = 0, no = []; const [k, m] = (process.env.SHARD ?? "0/1").split("/").map(Number), mine = L.filter((_, i) => i % m === k); for (const d of mine) { T.placePlayer(d.front.x + Math.sin(d.yaw) * 4, d.front.z + Math.cos(d.yaw) * 4, d.yaw + Math.PI); P.camYaw = d.yaw; frame(); T.keys.add("w"); for (let i = 0; i < 170 && Math.hypot(P.root.position.x - d.front.x, P.root.position.z - d.front.z) > 0.6; i++) { P.camYaw = d.yaw; frame(); } T.keys.delete("w"); const it = T.nearestInteraction(); if (/guns and ammo/.test(it?.label ?? "")) ok++; else no.push(d.name + ":" + it?.label + ":" + Math.hypot(P.root.position.x - d.front.x, P.root.position.z - d.front.z).toFixed(1)); }
  check(ok === mine.length, `you can walk up to the counter of ${ok} of ${mine.length} ${no.slice(0, 4).join(" | ")}`);
  leadToGuns(); check(!!MAPX.wp && Math.hypot(MAPX.wp.x - nearestGuns().x, MAPX.wp.z - nearestGuns().z) < 1, "Y shows the way to the nearest"); T.nearestInteraction()?.act(); check(T.SHOPUI.open, "F opens the shop");
}
