// node tools/guns/view.mjs out.jpg "pistol:0:0.6:0.15|rifle:1:-1.57:0" [cols] [zoom]      gun:look:azimuth:elevation, on their own in real Chrome
// PICS=1 node tools/guns/view.mjs tools/guns/pics.json    draws every look's side view (transparent webp), which install.mjs puts in the page for the wheel, the panel and the shop
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), GAME = path.resolve(HERE, "../.."), [out, list = "", cols = "2", zoom = "1"] = process.argv.slice(2), PICS = !!process.env.PICS, L = fs.readFileSync(GAME + "/factory3d.html", "utf8").replace(/\r/g, "").split("\n");
const i0 = L.findIndex(l => l.startsWith("const ENV = (() =>")), i1 = L.findIndex((l, k) => k > i0 && l === "})();"), rd = f => fs.readFileSync(path.join(HERE, f), "utf8").replace(/\r/g, "");
const html = `<!DOCTYPE html><meta charset="utf-8"><body style="margin:0"><script type="importmap">{"imports":{"three":"/test/node_modules/three/build/three.module.js"}}</script><script type="module">
import * as THREE from "three";
try {
${L.slice(i0, i1 + 1).join("\n")}
${rd("kit.js")}${rd("designs.js").replace("/*QUAD*/", () => rd("drone.js"))}
const PICS = ${PICS}, scene = new THREE.Scene(), W = 1280, defs = ${JSON.stringify(list.split("|"))}, C = ${cols}, R = Math.ceil(defs.length / C), cw = PICS ? 480 : Math.floor(W / C), ch = PICS ? 212 : Math.floor(cw * 0.56);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: PICS }); r.setSize(PICS ? cw : W, PICS ? ch : ch * R); document.body.append(r.domElement); r.setScissorTest(!PICS);
r.toneMapping = THREE.ACESFilmicToneMapping; r.debug.onShaderError = (gl, p, v, f) => { window.DONE = "ERROR shader " + gl.getShaderInfoLog(f) + gl.getShaderInfoLog(v); };
const sun = new THREE.DirectionalLight(0xfff4e6, 2.2); sun.position.set(4, 9, 3); scene.add(sun, new THREE.HemisphereLight(0xcfe4ff, 0x6b6a55, 1)); if (!PICS) scene.background = new THREE.Color(0xc4c9cd); const log = [], pics = {};
const shoot = (key, i, a, e, x, y) => {
  const t0 = performance.now(), g = key === "drone" ? ARMS.drone() : key === "radio" ? ARMS.radio() : ARMS.make(key, i), ms = performance.now() - t0; let tri = 0; g.traverse(o => { if (o.isMesh) tri += o.geometry.attributes.position.count / 3; }); scene.add(g); if (PICS) sun.position.set(a > 0 ? 5 : -5, 8, 4);
  const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), q = Math.max(Math.abs(Math.sin(a)) * s.z + Math.abs(Math.cos(a)) * s.x, s.y * cw / ch) * (PICS ? 1.04 : 1.12) / ${zoom}, cam = PICS ? new THREE.OrthographicCamera(-q / 2, q / 2, q / 2 * ch / cw, -q / 2 * ch / cw, 0.01, 20) : new THREE.PerspectiveCamera(20, cw / ch, 0.02, 30), D = PICS ? 4 : q / 2 / Math.tan(Math.PI / 18) / (cw / ch);
  cam.position.set(c.x + Math.sin(a) * Math.cos(e) * D, c.y + Math.sin(e) * D, c.z + Math.cos(a) * Math.cos(e) * D); cam.lookAt(c); r.setViewport(x, y, cw, ch); if (!PICS) r.setScissor(x, y, cw, ch); r.render(scene, cam); scene.remove(g); log.push(key + i + " tris " + Math.round(tri) + " " + Math.round(ms) + " ms length " + s.z.toFixed(2));
};
if (PICS) { for (const k in ARMS.LOOKS) for (let i = 0; i < ARMS.LOOKS[k].length; i++) { shoot(k, i, -Math.PI / 2, 0, 0, 0); const c = document.createElement("canvas"); c.width = 240; c.height = 106; const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(r.domElement, 0, 0, 240, 106); pics[k + i] = c.toDataURL("image/webp", 0.8); } window.PICSOUT = JSON.stringify(pics); }
else for (const [n, d] of defs.entries()) { const [k, i = 0, a = 0.7, e = 0.15] = d.split(":"); shoot(k, +i, +a, +e, n % C * cw, (R - 1 - Math.floor(n / C)) * ch); }
window.DONE ??= log.join("\\n");
} catch (e) { window.DONE = "ERROR " + e.stack; }
</script><script>addEventListener("error", e => window.DONE ??= "ERROR " + e.message + " " + e.lineno)</script>`;
const srv = http.createServer((q, s) => { const p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") { s.setHeader("content-type", "text/html"); return s.end(html); } fs.readFile(GAME + p, (e, d) => { s.setHeader("content-type", "text/javascript"); e ? (s.statusCode = 404, s.end()) : s.end(d); }); }).listen(0, "127.0.0.1", async () => {
  const port = srv.address().port, dp = 9400 + Math.floor(Math.random() * 300), ch = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${dp}`, `--user-data-dir=${path.join(os.tmpdir(), "gunprev")}`, "--no-first-run", "--disable-extensions", "--window-size=1300,1400", `http://127.0.0.1:${port}/`], { stdio: "ignore" });
  const end = c => { ch.kill(); srv.close(); process.exit(c); }; setTimeout(() => { console.log("timeout"); end(1); }, 100000);
  let ws; for (let i = 0; i < 100 && !ws; i++) { try { const pg = (await (await fetch(`http://127.0.0.1:${dp}/json`)).json()).find(x => x.type === "page" && x.url.includes(String(port))); if (pg) ws = new WebSocket(pg.webSocketDebuggerUrl); } catch {} if (!ws) await new Promise(r => setTimeout(r, 200)); }
  await new Promise(r => ws.onopen = r); let id = 0; const wait = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); wait.get(d.id)?.(d.result); }; const ev = e => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression: e, returnByValue: true } })); }).then(d => d.result?.value);
  let d; while (!(d = await ev("window.DONE"))) await new Promise(r => setTimeout(r, 250)); console.log(d.slice(0, 3000));
  if (PICS) { const p = await ev("window.PICSOUT"); if (p) { fs.writeFileSync(out, p); console.log("pictures", p.length, "bytes"); } }
  else { const url = await ev("document.querySelector('canvas')?.toDataURL('image/jpeg',0.9)"); if (url && url.length > 100) fs.writeFileSync(out, Buffer.from(url.split(",")[1], "base64")); }
  end(d.startsWith("ERROR") ? 1 : 0);
});
