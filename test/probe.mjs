import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";
await import("./page.generated.mjs");
const T = globalThis.__T;
try { T.routeTo?.(0, 0); } catch {}
const N = 600, S = 8, img = Buffer.alloc(N * N * 3);
const set = (px, pz, r, g, b) => { if (px < 0 || pz < 0 || px >= N || pz >= N) return; const i = (pz * N + px) * 3; img[i] = r; img[i + 1] = g; img[i + 2] = b; };
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = i * S - 2400, z = j * S - 2400, h = T.terrainHeight(x, z);
  if (h < -5.5 && Math.hypot(x, z) > 1700) { set(i, j, 40, 80, 160); continue; }
  const v = Math.max(0, Math.min(255, 70 + h * 1.1));
  set(i, j, v * 0.8, v, v * 0.7);
  if ((x % 400 === 0) || (z % 400 === 0)) set(i, j, 255, 255, 255);
}
const G = T.MAPX.G ?? [];
for (const n of G) for (const [k] of n.adj) { const m = G[k]; const steps = Math.ceil(Math.hypot(m.x - n.x, m.z - n.z) / 4); for (let s = 0; s <= steps; s++) { const t = s / steps; set(Math.round((n.x + (m.x - n.x) * t + 2400) / S), Math.round((n.z + (m.z - n.z) * t + 2400) / S), 230, 30, 30); } }
for (const T2 of T.TOWNS) for (let a = -12; a <= 12; a++) for (let b = -12; b <= 12; b++) set(Math.round((T2.x + 2400) / S) + a, Math.round((T2.z + 2400) / S) + b, 255, 160, 0);
const P2=(x,z)=>[Math.round((x+2400)/S),Math.round((z+2400)/S)];
for (const p of T.PADS ?? []) for (let x=p.x0-(p.blend??0);x<=p.x1+(p.blend??0);x+=4) for (let z=p.z0-(p.blend??0);z<=p.z1+(p.blend??0);z+=4) { const [i,j]=P2(x,z); if ((i+j)%3===0) set(i,j,220,40,40); }
for (const s2 of T.RIVER?.S ?? []) { const [i,j]=P2(s2.x,s2.z); for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)set(i+a,j+b,0,220,255); }
if (T.RIVER) for (const W of [T.RIVER.lake,T.RIVER.pond]) for(let a=0;a<6.28;a+=0.01){const [i,j]=P2(W.x+Math.cos(a)*W.r,W.z+Math.sin(a)*W.r);set(i,j,0,220,255);}
for (const A of T.AIRPORTS ?? []) { const [i,j]=P2(A.x,A.z); for(let a=-10;a<=10;a++)for(let b=-10;b<=10;b++)set(i+a,j+b,255,0,255); }
const raw = Buffer.alloc((N * 3 + 1) * N); for (let j = 0; j < N; j++) { raw[j * (N * 3 + 1)] = 0; img.copy(raw, j * (N * 3 + 1) + 1, j * N * 3, (j + 1) * N * 3); }
const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(N, 0); ih.writeUInt32BE(N, 4); ih[8] = 8; ih[9] = 2;
writeFileSync(process.argv[2], Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
console.log("graph nodes", G.length, "towns", T.TOWNS.map(t => `${t.name}:${t.x},${t.z}`).join(" "));
process.exit(0);
