// serves the project on 8011 and keeps one headless Chrome open on 9334 until it's stopped
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { spawn } from "node:child_process"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os";
const ROOT = process.argv[2], T = { ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html", ".png": "image/png", ".glb": "model/gltf-binary" };
http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("content-type", T[path.extname(f)] ?? "application/octet-stream"); s.setHeader("cache-control", "no-store"); s.end(d); }); }).listen(8011, "127.0.0.1");
const c = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", "--remote-debugging-port=9334", `--user-data-dir=${mkdtempSync(path.join(tmpdir(), "cdp-"))}`, "--window-size=1280,760", "--no-first-run", "--disable-extensions", "--ignore-gpu-blocklist", "about:blank"], { stdio: "ignore" });
const end = () => { c.kill(); process.exit(0); }; process.on("SIGINT", end); process.on("SIGTERM", end); c.on("exit", () => process.exit(0));
console.log("up, chrome pid", c.pid, "node pid", process.pid);
