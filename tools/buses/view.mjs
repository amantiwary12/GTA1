// The buses on their own:   node tools/buses/view.mjs out.jpg "double:x:0.65:0.2|coach:x:in:0:-0.2" [cols] [zoom]      design[*open]:x:azimuth:elevation[:tx,ty,tz]
// (after) node tools/trucks/view.mjs out.jpg "euro:0xd6d9dc:0.65:0.2|hauler+ribbed:0xf2f2f2:0.65:0.2" [cols] [zoom]      design[+trailer][*open]:colour:azimuth:elevation[:tx,ty,tz]; "in" for the driver's view (design:colour:in:yaw:pitch)
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url"; import { busCode } from "./code.mjs"; import { carsCode } from "../vehicles/build-cars.mjs"; import { trucksCode } from "../trucks/build.mjs";
const HERE = path.dirname(fileURLToPath(import.meta.url)), GAME = path.resolve(HERE, "../.."), [out, list, cols = "2", zoom = "1"] = process.argv.slice(2), L = fs.readFileSync(GAME + "/factory3d.html", "utf8").split("\n");
const grab = (a, b) => { const i = L.findIndex(l => l.startsWith(a)), j = L.findIndex((l, k) => k >= i && l.startsWith(b)); return L.slice(i, j + 1).join("\n"); };
const html = `<!DOCTYPE html><meta charset="utf-8"><body style="margin:0"><script type="importmap">{"imports":{"three":"/test/node_modules/three/build/three.module.js","three/addons/":"/test/node_modules/three/examples/jsm/"}}</script><script type="module">
import * as THREE from "three"; import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
try {
const V = (x, y, z) => new THREE.Vector3(x, y, z), std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.1, ...extra }), M = { dark: std(0x2b2f35) }, scene = new THREE.Scene();
${grab("function addMesh", "}")}\n${grab("function box(", "function cyl(")}\n${grab("function sub(", "}")}
const dynamic = o => ((o.userData.dynamic = true), o);
${carsCode()}
const glow = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1 });
${trucksCode()}
const HANDHELD = false, seatPerson = p => p, legsTo = () => {}, makePerson = g => { const q = new THREE.Group(); g.add(q); return { g: q }; };
${grab("function steeringWheel", "}")}
${busCode("coaches.js")}
${grab("const _rA = V", "function poseDumpBed").replace(/\n[^\n]*$/, "")}
${grab("function poseDumpBed", "}")}
const W = 1280, defs = ${JSON.stringify(list.split("|"))}, C = ${cols}, R = Math.ceil(defs.length / C), cw = Math.floor(W / C), ch = Math.floor(cw * 0.6);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, ch * R); document.body.append(r.domElement); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setScissorTest(true);
const sun = new THREE.DirectionalLight(0xfff4e6, 1.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.1, far: 40 }); sun.shadow.normalBias = 0.03; sun.position.set(5, 9, 6); scene.add(sun, sun.target, new THREE.HemisphereLight(0xcfe4ff, 0x6b6a55, 0.9)); scene.background = new THREE.Color(0xb9c9d6);
const gr = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), std(0x77797a, { roughness: 0.95 })); gr.receiveShadow = true; scene.add(gr); const log = [];
for (const [i, d] of defs.entries()) {
  const [K, col, a, e, pp] = d.split(":"), open = K.includes("*"), [key, tr] = K.replace("*open", "").split("+"), t0 = performance.now(), u = COACH.make(key, { no: 11, to: "MERIDIAN CITY" }), ms = performance.now() - t0; if (open) for (const d of u.leaves) { d.position.x -= 0.07; d.position.z += d.userData.s * d.userData.w * 0.92; } scene.add(u.g); u.lod.far.forEach(m => m.visible = false); scene.updateMatrixWorld(true);
  const T = {}; for (const c of u.g.children) { let n = 0; if (c.name !== "far") c.traverse(o => { if (o.isMesh && o.visible) n += o.geometry.attributes.position.count / 3; }); if (n > 1500) T[c.name || c.material?.color?.getHexString?.() || "?"] = (T[c.name || c.material?.color?.getHexString?.() || "?"] ?? 0) + Math.round(n); } if (location.hash) log.push(JSON.stringify(T)); let tri = 0, dc = 0; u.g.traverse(o => { if (o.isMesh && o.visible) { dc++; tri += o.geometry.attributes.position.count / 3; } }); log.push(d + " tris " + (tri / 1000).toFixed(1) + "k draws " + dc + " " + ms.toFixed(0) + "ms");
  const tx0 = d.split(":")[5]?.split(",").map(Number), inn = a === "in", cam = new THREE.PerspectiveCamera(inn ? 75 : 24, cw / ch, 0.05, 900), len = u.len;
  if (inn) { cam.position.copy(tx0 ? V(...tx0) : u.eye); cam.lookAt(cam.position.clone().add(V(Math.sin(+e) * Math.cos(+pp), Math.sin(+pp), Math.cos(+e) * Math.cos(+pp)))); }
  else { const D = len * 2.35 / ${zoom}, tx = pp ? pp.split(",").map(Number) : [0, 0.6, 0]; cam.position.set(tx[0] + Math.sin(+a) * Math.cos(+e) * D, tx[1] + Math.sin(+e) * D, tx[2] + Math.cos(+a) * Math.cos(+e) * D); cam.lookAt(...tx); }
  const x = i % C * cw, y = (R - 1 - Math.floor(i / C)) * ch; r.setViewport(x, y, cw, ch); r.setScissor(x, y, cw, ch); r.render(scene, cam); scene.remove(u.g);
}
window.DONE = log.join("\\n");
} catch (e) { window.DONE = "ERROR " + e.stack; }
</script><script>addEventListener("error", e => window.DONE ??= "ERROR " + e.message + " " + e.lineno)</script>`;
const types = { ".js": "text/javascript" };
const srv = http.createServer((q, s) => { const p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") { s.setHeader("content-type", "text/html"); return s.end(html); } fs.readFile(GAME + p, (e, d) => { s.setHeader("content-type", types[path.extname(p)] ?? "application/octet-stream"); e ? (s.statusCode = 404, s.end()) : s.end(d); }); }).listen(0, "127.0.0.1", async () => {
  const port = srv.address().port, dp = 9400 + Math.floor(Math.random() * 300), ch = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${dp}`, `--user-data-dir=${path.join(os.tmpdir(), "busprev")}`, "--no-first-run", "--disable-extensions", "--window-size=1300,1400", `http://127.0.0.1:${port}/${process.env.TRIS ? "#t" : ""}`], { stdio: "ignore" });
  const end = c => { ch.kill(); srv.close(); process.exit(c); }; setTimeout(() => { console.log("timeout"); end(1); }, 100000);
  let ws; for (let i = 0; i < 100 && !ws; i++) { try { const pg = (await (await fetch(`http://127.0.0.1:${dp}/json`)).json()).find(x => x.type === "page" && x.url.includes(String(port))); if (pg) ws = new WebSocket(pg.webSocketDebuggerUrl); } catch {} if (!ws) await new Promise(r => setTimeout(r, 200)); }
  await new Promise(r => ws.onopen = r); let id = 0; const wait = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); wait.get(d.id)?.(d.result); }; const ev = e => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression: e, returnByValue: true } })); }).then(d => d.result?.value);
  let d; while (!(d = await ev("window.DONE"))) await new Promise(r => setTimeout(r, 250)); console.log(d);
  const url = await ev("document.querySelector('canvas')?.toDataURL('image/jpeg',0.88)"); if (url && url.length > 100) fs.writeFileSync(out, Buffer.from(url.split(",")[1], "base64")); end(d.startsWith("ERROR") ? 1 : 0);
});
