// usage: node preview.mjs out.png "makeTank(0,0,MM.olive)|makeJeep(0,0)" [cols] [az] [el] [extra js]
// serves the project + this folder, renders each machine in a grid with headless Chrome, writes one PNG
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { spawn } from "node:child_process"; import os from "node:os";
const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/([A-Z]:)/, "$1")), GAME = path.resolve(HERE, "../..").replace(/\\/g, "/");
const [out, list, cols = "3", az = "0.7", el = "0.28", pre = ""] = process.argv.slice(2);
const game = fs.readFileSync(GAME + "/factory3d.html", "utf8"), L = game.split("\n");
const parts = ["kit", "ground", "heli", "jets", "cockpit"].map(f => { try { return fs.readFileSync(`${HERE}/${f}.js`, "utf8"); } catch { return ""; } }).join("\n");
const grab = (a, b) => { const i = L.findIndex(l => l.startsWith(a)), j = L.findIndex((l, k) => k >= i && l.startsWith(b)); return L.slice(i, j + 1).join("\n"); };
const html = `<!DOCTYPE html><body style="margin:0;background:#9aa4ad"><script type="importmap">{"imports":{"three":"/game/test/node_modules/three/build/three.module.js","three/addons/":"/game/test/node_modules/three/examples/jsm/"}}</script><script type="module">
import * as THREE from "three"; import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"; import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
try {
const V = (x, y, z) => new THREE.Vector3(x, y, z), std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.1, ...extra });
const M = { lamp: new THREE.MeshStandardMaterial({ color: 0xfff1c0, emissive: 0xfff1c0, emissiveIntensity: 0.8 }), dark: std(0x2b2f35) };
const scene = new THREE.Scene(), BASE = { x: 0, y: 0, z: 0 }, milSpin = [], terrainHeight = () => 0, camera0 = null;
${grab("function addMesh", "}")}\n${grab("function box(", "function cyl(")}\n${grab("function sub(", "}")}
const dynamic = o => ((o.userData.dynamic = true), o);
${grab("function newUnit", "}")}\n${grab("function resetUnit", "}")}
${grab("function camoTex", "}")}\n${grab("const MM = {", "};")}
${grab("const PLANE = {", "};")}
${parts}
const W = ${cols === "1" ? 900 : 1290}, defs = ${JSON.stringify(list.split("|"))}, C = ${cols}, R = Math.ceil(defs.length / C), cw = Math.floor(W / C), ch = Math.floor(cw * 0.62);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, ch * R); document.body.append(r.domElement); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.setScissorTest(true);
const sun = new THREE.DirectionalLight(0xfff0dd, 1.6 * 1.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); scene.add(sun, sun.target, new THREE.HemisphereLight(0xcfe4ff, 0x6b6a55, 0.9)); scene.background = new THREE.Color(0xa9bccb);
const gr = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), std(0x8a8c88, { roughness: 0.95 })); gr.receiveShadow = true; scene.add(gr); const cam = new THREE.PerspectiveCamera(30, cw / ch, 0.1, 900), log = [];
for (const [i, d] of defs.entries()) {
  const u = eval(d); u.g.position.set(0, 0, 0); u.g.rotation.set(0, 0, 0); ${pre}; scene.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(u.body), c = bb.getCenter(V(0, 0, 0)), D = bb.getSize(V(0, 0, 0)).length(); let tri = 0, dc = 0; u.g.traverse(o => { if (o.isMesh) { dc++; const g = o.geometry; tri += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.count ?? 1); } });
  log.push(d.slice(0, 26) + " tris " + (tri / 1000).toFixed(1) + "k draws " + dc + " box " + bb.getSize(V(0, 0, 0)).toArray().map(v => v.toFixed(1)));
  const dist = D * (window.Z ?? 1.28), a = ${az}, e = ${el}; cam.position.set(c.x + Math.sin(a) * Math.cos(e) * dist, c.y + Math.sin(e) * dist, c.z + Math.cos(a) * Math.cos(e) * dist); cam.lookAt(c); if (window.CAM) window.CAM(cam, u);
  sun.position.set(c.x + D * 0.9, D * 1.3, c.z + D * 0.8); sun.target.position.copy(c); sun.target.updateMatrixWorld(); Object.assign(sun.shadow.camera, { left: -D * 0.7, right: D * 0.7, top: D * 0.7, bottom: -D * 0.7, near: 0.1, far: D * 5 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = 0.03;
  const x = i % C * cw, y = (R - 1 - Math.floor(i / C)) * ch; r.setViewport(x, y, cw, ch); r.setScissor(x, y, cw, ch); r.render(scene, cam); scene.remove(u.g);
}
window.DONE = log.join("\\n");
} catch (e) { window.DONE = "ERROR " + e.stack; }
</script>`;
const types = { ".js": "text/javascript", ".html": "text/html" };
const srv = http.createServer((q, s) => { const p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") { s.setHeader("content-type", "text/html"); return s.end(html); } const f = GAME + p.replace("/game", ""); fs.readFile(f, (e, d) => { s.setHeader("content-type", types[path.extname(f)] ?? "application/octet-stream"); e ? (s.statusCode = 404, s.end()) : s.end(d); }); }).listen(0, "127.0.0.1", async () => {
  const port = srv.address().port, dir = path.join(os.tmpdir(), "kitprev"), dp = 9400 + Math.floor(Math.random() * 300);
  const ch = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${dp}`, `--user-data-dir=${dir}`, "--no-first-run", "--disable-extensions", "--window-size=1300,1400", `http://127.0.0.1:${port}/`], { stdio: "ignore" });
  const end = c => { ch.kill(); srv.close(); process.exit(c); }; setTimeout(() => { console.log("timeout"); end(1); }, 100000);
  let ws; for (let i = 0; i < 100 && !ws; i++) { try { const t = await (await fetch(`http://127.0.0.1:${dp}/json`)).json(); const pg = t.find(x => x.type === "page" && x.url.includes(String(port))); if (pg) ws = new WebSocket(pg.webSocketDebuggerUrl); } catch {} if (!ws) await new Promise(r => setTimeout(r, 200)); }
  await new Promise(r => ws.onopen = r); let id = 0; const wait = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); wait.get(d.id)?.(d.result); }; const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }), ev = async e => (await send("Runtime.evaluate", { expression: e, returnByValue: true })).result?.value;
  let d; while (!(d = await ev("window.DONE"))) await new Promise(r => setTimeout(r, 250)); console.log(d);
  const url = await ev("document.querySelector('canvas')?.toDataURL('image/jpeg',0.86)"); if (url && url.length > 100) fs.writeFileSync(out, Buffer.from(url.split(",")[1], "base64")); end(d.startsWith("ERROR") ? 1 : 0);
});
