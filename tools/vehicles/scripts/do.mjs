// node do.mjs load            (re)load the game and wait until it's ready, then start playing
// node do.mjs <steps.js> <prefix>     steps.js: an async body with g (window.__game), w(ms), shot(name) available
import fs from "node:fs";
const [what, prefix = ""] = process.argv.slice(2), sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 80; i++) { try { tabs = await (await fetch("http://127.0.0.1:9334/json")).json(); break; } catch { await sleep(250); } }
const ws = new WebSocket(tabs.find(t => t.type === "page").webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r));
let id = 0; const pend = new Map(), send = (method, params = {}) => new Promise(r => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const seen = new Map(), T0 = Date.now();
ws.addEventListener("message", async e => { const m = JSON.parse(e.data);
  if (m.id) { pend.get(m.id)?.(m.result ?? m.error); pend.delete(m.id); return; }
  let t = null;
  if (m.method === "Runtime.exceptionThrown") t = "[exception] " + m.params.exceptionDetails.exception?.description?.slice(0, 500);
  if (m.method === "Runtime.consoleAPICalled") { const a = m.params.args.map(a => a.value ?? a.description ?? "").join(" "); if (a.startsWith("@shot ") && m.params.timestamp > T0) { const r = await send("Page.captureScreenshot", { format: "jpeg", quality: 82 }); fs.writeFileSync(`${prefix}${a.slice(6)}.jpg`, Buffer.from(r.data, "base64")); await send("Runtime.evaluate", { expression: "window.__shot?.()" }); return; } if (/error|warn/.test(m.params.type) || /Start-up/.test(a)) t = `[${m.params.type}] ${a.slice(0, 420)}`; }
  if (t) { const n = (seen.get(t) ?? 0) + 1; seen.set(t, n); if (n === 1) console.log(t); } });
const ev = async ex => { const r = await send("Runtime.evaluate", { expression: ex, awaitPromise: true, returnByValue: true }); return r.exceptionDetails ? "THROWN " + (r.exceptionDetails.exception?.description ?? r.exceptionDetails.text).slice(0, 600) : r.result?.value; };
if (what === "load") {
  await send("Page.enable"); await send("Page.navigate", { url: "about:blank" }); await sleep(300); await send("Runtime.enable"); await send("Page.navigate", { url: `http://127.0.0.1:8011/${process.argv[3] ?? "factory3d.html"}?${Date.now()}#debug` }); await sleep(300);
  const t0 = Date.now(); let ok = false;
  while (!ok && Date.now() - t0 < 170000) { await sleep(500); ok = await ev("!!(window.__game && (b => !b || b.classList.contains('done'))(document.getElementById('boot')))"); }
  console.log(ok ? "ready" : "NOT READY", ((Date.now() - t0) / 1000).toFixed(1), "s");
} else {
  await send("Runtime.enable"); await send("Page.enable");
  console.log(JSON.stringify(await ev(`(async () => { const g = window.__game, w = ms => new Promise(r => setTimeout(r, ms)), shot = n => new Promise(r => { window.__shot = r; console.log("@shot " + n); });
${fs.readFileSync(what, "utf8")} })()`), null, 1));
}
ws.close(); process.exit(0);
