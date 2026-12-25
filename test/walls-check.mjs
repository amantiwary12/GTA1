export function wallsCheck(T, frame, check) {
  const { THREE, scene, POST_GRID, terrainHeight: H } = T, C = 4, seen = new Map(), v = new THREE.Vector3(), m = new THREE.Matrix4(), key = (x, z) => Math.floor(x / C) * 20011 + Math.floor(z / C);
  scene.updateMatrixWorld(true);
  const put = (x, y, z) => { const k = key(x, z); let l = seen.get(k); if (!l) seen.set(k, (l = [])); if (l.length < 24000) l.push(x, y, z); };
  const posts = [...POST_GRID.values()].flat(), near = new Set(); for (const p of posts) for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) near.add(key(p.x + i * C, p.z + j * C));
  const add = (x, y, z) => { if (near.has(key(x, z)) || near.has(key(x - 0.01, z - 0.01)) || near.has(key(x + 0.01, z + 0.01))) { const h = H(x, z); if (y > h + 0.2 && y < h + 14) put(x, y, z); } };
  scene.traverse(o => { if (!o.isMesh || o.userData.collider || o.material?.visible === false || !o.geometry?.attributes?.position) return;
    o.updateWorldMatrix(true, false); const P = o.geometry.attributes.position;      // (what is hidden far from you isn't kept up to date)
    if (o.isInstancedMesh) { const e = o.geometry; e.computeBoundingBox(); const c = e.boundingBox.getCenter(new THREE.Vector3()); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld); if (Math.abs(m.determinant()) < 1e-6) continue; v.setFromMatrixPosition(m); if (Math.abs(v.y - H(v.x, v.z)) < 1.5 + Math.cbrt(Math.abs(m.determinant())) * 0.6) add(v.x, H(v.x, v.z) + 1, v.z); v.copy(c).applyMatrix4(m); const top = v.y + (e.boundingBox.max.y - e.boundingBox.min.y) / 2 * Math.hypot(m.elements[4], m.elements[5], m.elements[6]), h = H(v.x, v.z); add(v.x, Math.min(top, h + 5), v.z); } return; }
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); add(v.x, v.y, v.z); } });
  const has = p => { for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const l = seen.get(key(p.x + i * C, p.z + j * C)); if (l) for (let k = 0; k < l.length; k += 3) if (Math.hypot(l[k] - p.x, l[k + 2] - p.z) < p.r + 1.4) return true; } return false; };
  const blocks = p => !p.ug, bad = posts.filter(p => blocks(p) && !has(p)), g = {}; for (const p of bad) { const k = Math.round(p.x / 150) * 150 + "," + Math.round(p.z / 150) * 150; (g[k] ??= []).push(p.r.toFixed(1)); }
  if (T.desEdge) { let A = 0, wet = 0, P0 = T.MON?.pit; for (let x = -3400; x < -900; x += 20) for (let z = -3400; z < -900; z += 20) if (T.desEdge(x, z) < 0) { A += 400; if (H(x, z) < -5) wet++; } console.log(`  desert ${(A / 1e6).toFixed(2)} km2, ${wet} spots under sea level (gorge or sea); pit edge ${P0 && T.desEdge(P0.x, P0.z).toFixed(0)}, height ${P0 && H(P0.x, P0.z).toFixed(1)}`); }
  console.log("  spans: " + (T.SPANS ?? []).map(q => q.title).join(", "));
  console.log("  " + Object.entries(g).sort((a, b) => b[1].length - a[1].length).slice(0, 25).map(([k, r]) => `(${k}) x${r.length} r${r[0]}`).join("; "));
  for (const p of bad.slice(0, 8)) { const l = []; scene.traverse(o => { if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld); v.setFromMatrixPosition(m); if (Math.hypot(v.x - p.x, v.z - p.z) < p.r + 1.5) l.push("inst y" + v.y.toFixed(1) + " det" + m.determinant().toFixed(1)); } }); console.log("   ", p.x.toFixed(1), p.z.toFixed(1), "r", p.r.toFixed(2), "ground", H(p.x, p.z).toFixed(1), l.slice(0, 4).join(", ")); }
  check(!bad.length, `every solid post on the land has something to see there (${posts.length} posts, ${bad.length} invisible)`);
}
