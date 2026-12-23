// pictures of the private helicopter on its own: node tools/vehicles/private-preview.mjs out.jpg ["x,y,z,tx,ty,tz,fov[,door[,rpm]]|..."] [cols] [width]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { spawn } from "node:child_process"; import os from "node:os";
const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/([A-Z]:)/, "$1")), GAME = path.resolve(HERE, "../..");
const [out, views = "6.5,2.6,7,0,1.7,-1.6,34", cols = "2", width = "1400"] = process.argv.slice(2), L = fs.readFileSync(GAME + "/factory3d.html", "utf8").split("\n");
const grab = (a, b) => { const i = L.findIndex(l => l.startsWith(a)), j = L.findIndex((l, k) => k >= i && l.startsWith(b)); return L.slice(i, j + 1).join("\n"); };
const html = `<!DOCTYPE html><body style="margin:0"><script type="importmap">{"imports":{"three":"/game/test/node_modules/three/build/three.module.js","three/addons/":"/game/test/node_modules/three/examples/jsm/"}}</script><script type="module">
import * as THREE from "three"; import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"; import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
try {
const V = (x, y, z) => new THREE.Vector3(x, y, z), smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, scene = new THREE.Scene(), MAPX = { H: 1200 };
${grab("const ENV = (", "})();")}\n${grab("const std = ", "const std")}\n${grab("function addMesh", "}")}\n${grab("function box(", "function cyl(")}\n${grab("function strut(", "}")}\n${grab("function sub(", "}")}\n${grab("function mergeStatic(", "}")}\n${grab("function decal(", "}")}\n${grab("function radialTexture(", "}")}
const dynamic = o => ((o.userData.dynamic = true), o), JM = { lens: new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0xfff1cc, emissiveIntensity: 0.6 }) }, pGeo = {}, BEAM_GEO = new THREE.BufferGeometry(), beamMat = new THREE.ShaderMaterial({ uniforms: { op: { value: 0 } } });
const makePerson = b => { const g = new THREE.Group(); b.add(g); return { g }; }, seatPerson = () => {}, legsTo = () => {};
${fs.readFileSync(HERE + "/private.js", "utf8")}
const h = makeHeli(), VW = ${JSON.stringify(views.split("|"))}, C = ${cols}, W = ${width}, cw = Math.floor(W / C), ch = Math.floor(cw * 0.6), R = Math.ceil(VW.length / C);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, ch * R); document.body.append(r.domElement); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.setScissorTest(true);
const sun = new THREE.DirectionalLight(0xfff0dd, 2.4); sun.position.set(9, 14, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 50 }); sun.shadow.normalBias = 0.03; scene.add(sun, new THREE.HemisphereLight(0xcfe4ff, 0x6b6a55, 0.9)); scene.background = new THREE.Color(0xa9bccb);
const gr = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), std(0x8a8c88, { roughness: 0.95 })); gr.receiveShadow = true; scene.add(gr); const cam = new THREE.PerspectiveCamera(30, cw / ch, 0.04, 900);
h.rpm = 1; h.n1 = 1; h.pitch = 0.06; h.roll = 0.1; for (let i = 0; i < 5; i++) h.draw(h, { kmh: 186, alt: 142, hdg: 47, vs: 2.4, tq: 0.62, x: 0, z: 0, fuel: 0.86, clock: "12:41" }, null);
let tri = 0, dc = 0; h.g.traverse(o => { if (o.isMesh) { dc++; const q = o.geometry; tri += q.attributes.position ? (q.index ? q.index.count : q.attributes.position.count) / 3 : 0; } });
VW.forEach((v, i) => { const [x, y, z, a, b, c, f, door = 0, rpm = 0] = v.split(",").map(Number), inside = Math.hypot(x, z - 0.8) < 1.2 && y > 0.8 && y < 2.4; h.doors.forEach(d => (d.rotation.y = -d.userData.side * door)); h.blur.material.opacity = h.tailBlur.material.opacity = rpm; h.arms.forEach(q => (q.visible = !rpm)); h.tail.visible = !rpm; for (const q of h.glass) q.opacity = inside ? 0.1 : 0.5;
  cam.position.set(x, y, z); cam.lookAt(a, b, c); cam.fov = f; cam.updateProjectionMatrix(); scene.updateMatrixWorld(true); const X = i % C * cw, Y = (R - 1 - Math.floor(i / C)) * ch; r.setViewport(X, Y, cw, ch); r.setScissor(X, Y, cw, ch); r.render(scene, cam); });
window.DONE = "tris " + (tri / 1000).toFixed(1) + "k draws " + dc;
} catch (e) { window.DONE = "ERROR " + e.stack; }
</script>`;
const srv = http.createServer((q, s) => { const p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") { s.setHeader("content-type", "text/html"); return s.end(html); } const f = path.join(GAME, p.replace("/game", "")); fs.readFile(f, (e, d) => { s.setHeader("content-type", "text/javascript"); if (e) { s.statusCode = 404; s.end(); } else s.end(d); }); }).listen(0, "127.0.0.1", async () => {
  const port = srv.address().port, dp = 9400 + Math.floor(Math.random() * 300), ch = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${dp}`, `--user-data-dir=${path.join(os.tmpdir(), "kitprev2")}`, "--no-first-run", "--disable-extensions", "--window-size=1500,1400", `http://127.0.0.1:${port}/`], { stdio: "ignore" });
  const end = c => { ch.kill(); srv.close(); process.exit(c); }; setTimeout(() => { console.log("timeout"); end(1); }, 100000);
  let ws; for (let i = 0; i < 100 && !ws; i++) { try { const pg = (await (await fetch(`http://127.0.0.1:${dp}/json`)).json()).find(x => x.type === "page" && x.url.includes(String(port))); if (pg) ws = new WebSocket(pg.webSocketDebuggerUrl); } catch {} if (!ws) await new Promise(r => setTimeout(r, 200)); }
  await new Promise(r => (ws.onopen = r)); let id = 0; const wait = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); wait.get(d.id)?.(d.result); };
  const ev = async e => (await new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression: e, returnByValue: true } })); })).result?.value;
  let d; while (!(d = await ev("window.DONE"))) await new Promise(r => setTimeout(r, 250)); console.log(d);
  const url = await ev("document.querySelector('canvas')?.toDataURL('image/jpeg',0.88)"); if (url?.length > 100) fs.writeFileSync(out, Buffer.from(url.split(",")[1], "base64")); end(d.startsWith("ERROR") ? 1 : 0);
});
