// Measures the old map's ground once, in Chrome, into assets/map/land.js (run it after changing the land, the roads or the towns; under a minute):
//   node tools/boot/make-land.mjs [page.html]          (PAGE_FILE=<path> for a page outside the project)
import http from "node:http"; import { readFile, writeFileSync, mkdtempSync, rmSync, readFileSync } from "node:fs"; import path from "node:path"; import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url"; import { tmpdir } from "node:os"; import { gzipSync } from "node:zlib";
const root = fileURLToPath(new URL("../../", import.meta.url)), page = process.argv[2] ?? "factory3d.html", prof = mkdtempSync(path.join(tmpdir(), "land-")), sleep = ms => new Promise(r => setTimeout(r, ms));
const T = { ".html": "text/html", ".js": "text/javascript", ".glb": "model/gltf-binary" };
const srv = http.createServer((q, s) => { const f = decodeURIComponent(q.url.split("?")[0]); readFile(process.env.PAGE_FILE && f === "/" + page ? process.env.PAGE_FILE : root + f.slice(1), (e, d) => { s.setHeader("content-type", T[path.extname(f)] ?? "application/octet-stream"); if (e) s.statusCode = 404; s.end(e ? undefined : d); }); });
await new Promise(r => srv.listen(0, "127.0.0.1", r)); const port = srv.address().port, dp = 9900 + Math.floor(Math.random() * 90);
const ch = spawn(process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${dp}`, `--user-data-dir=${prof}`, "--no-first-run", "--disable-extensions", `http://127.0.0.1:${port}/robots.txt`], { stdio: "ignore" });
const stop = async (c, t) => { console.log(t); ch.kill(); srv.close(); await sleep(800); try { rmSync(prof, { recursive: true, force: true }); } catch {} process.exit(c); }; setTimeout(() => stop(1, "gave up after 200 s"), 200000);
let ws; while (!ws) { try { const p = (await (await fetch(`http://127.0.0.1:${dp}/json`)).json()).find(x => x.type === "page" && x.url.includes(String(port))); if (p) ws = new WebSocket(p.webSocketDebuggerUrl); } catch {} await sleep(200); }
if (ws.readyState !== 1) await Promise.race([new Promise(r => ws.onopen = r), sleep(8000)]);
let id = 0; const W = new Map(), send = (method, params = {}) => new Promise(r => { W.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
ws.onmessage = async m => { const d = JSON.parse(m.data); if (d.id) { W.get(d.id)?.(d.result); W.delete(d.id); return; }
  if (d.method === "Runtime.exceptionThrown") console.log("EXCEPTION", d.params.exceptionDetails.exception?.description?.slice(0, 300));
  if (d.method === "Runtime.consoleAPICalled" && /DEPOTS READY/.test(d.params.args[0]?.value ?? "")) {
    const r = await send("Runtime.evaluate", { expression: `(() => { const L = window.__landOut; let t = ""; for (let i = 0; i < L.bytes.length; i += 32768) t += String.fromCharCode(...L.bytes.subarray(i, i + 32768)); return JSON.stringify({ key: L.key, n: L.n, at: L.at, depots: L.depots, data: btoa(t) }); })()`, returnByValue: true }), L = JSON.parse(r.result.value);
    const raw = Buffer.from(L.data, "base64"), z = gzipSync(raw, { level: 9 }); writeFileSync(root + "assets/map/land.js", `window.__land={key:"${L.key}",n:${L.n},at:[${L.at}],depots:${JSON.stringify(L.depots)},data:"${z.toString("base64")}"};\n`);
    stop(0, `land written: ${raw.length} bytes, ${Math.round(z.length * 4 / 3 / 1024)} KB as a file, key ${L.key}`); } };
await send("Runtime.enable"); await send("Page.enable"); send("Page.navigate", { url: `http://127.0.0.1:${port}/${page}?bakeland` });
