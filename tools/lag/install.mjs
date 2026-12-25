// Takes the stutters out of a page:   node tools/lag/install.mjs <in.html> <out.html>
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n");
let s = raw.replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
// The mirrors: drawing into an off-screen picture normally makes three.js build a second set of shaders for everything in
// view (no tone mapping, linear colours): 3 to 5 seconds of freeze the first time C was pressed. Marked like this, the
// picture is drawn with the very shaders the screen uses; it then holds finished colours, which the glass shows as they are.
hook("rt.isXRRenderTarget = true;", "Math.round(320 * Math.min(1, h / w)));\n", "Math.round(320 * Math.min(1, h / w)));\n  rt.isXRRenderTarget = true; rt.texture.colorSpace = THREE.SRGBColorSpace; rt.texture.internalFormat = \"RGBA8\";      // (the same shaders as on the screen: tools/lag)\n");
hook("live.onBeforeCompile", "const live = new THREE.MeshBasicMaterial({ map: rt.texture });\n", "const live = new THREE.MeshBasicMaterial({ map: rt.texture, toneMapped: false, fog: false });\n  live.onBeforeCompile = s => (s.fragmentShader = s.fragmentShader.replace(\"#include <map_fragment>\", \"#include <map_fragment>\\n  diffuseColor.rgb = pow(diffuseColor.rgb, vec3(2.2));\"));\n");
// The map picture's tiles: the pixels are handed back while the game goes on (a pixel buffer and a fence) instead of the game
// standing still until the graphics card has them, which took 6 of the first 10 seconds of a first visit.
if (!s.includes("function mapPaint(")) {
  once("function mapTile(t) {\n", `function mapGot(wait) {                                        // the tile whose pixels are on their way: true once there's none
  const q = MAPX.pend; if (!q) return true; const { gl, pbo, sync, t } = q, st = gl.clientWaitSync(sync, 0, 0);
  if (!wait && st !== gl.ALREADY_SIGNALED && st !== gl.CONDITION_SATISFIED && performance.now() - q.at < 3000) return false;
  MAPX.pend = null; gl.deleteSync(sync); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, MAPX.buf); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); mapPaint(t, MAPX.buf); return true;
}
function mapTile(t, soon) {
`);
  once("      gl.readPixels(0, 0, T, T, gl.RGBA, gl.UNSIGNED_BYTE, buf);\n", `      if (soon && gl.fenceSync && gl.getBufferSubData) {
        const pbo = (MAPX.pbo ??= (() => { const b = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.bufferData(gl.PIXEL_PACK_BUFFER, T * T * 4, gl.STREAM_READ); return b; })());
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.readPixels(0, 0, T, T, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        MAPX.pend = { gl, pbo, t, sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), at: performance.now() }; gl.flush();
      } else gl.readPixels(0, 0, T, T, gl.RGBA, gl.UNSIGNED_BYTE, buf);
`);
  once("  // a muted, slightly darker version of the view from above, so the roads", "  if (!MAPX.pend) mapPaint(t, buf);\n}\nfunction mapPaint(t, buf) {\n  const T = MAP_TILE;\n  // a muted, slightly darker version of the view from above, so the roads");
  once("  if (!MAPX.tiles.length) return;\n  const t0 = performance.now();\n", "  if (!MAPX.tiles.length && !MAPX.pend) return;\n  const t0 = performance.now(); if (!mapGot()) return;\n");
  once("    if (t0 - (MAPX.lastT ?? -1e9) < 100) return;\n    MAPX.lastT = t0; mapTile(MAPX.tiles.shift());\n  } else do mapTile(MAPX.tiles.shift()); while (MAPX.tiles.length && performance.now() - t0 < 14);", "    if (MAPX.tiles.length && t0 - (MAPX.lastT ?? (MAPX.lastT = t0)) < 1500) return;\n    MAPX.lastT = t0; if (MAPX.tiles.length) mapTile(MAPX.tiles.shift(), true);\n  } else if (MAPX.tiles.length) mapTile(MAPX.tiles.shift(), true);");
  once("  if (!MAPX.tiles.length) { MAPX.rt?.dispose();", "  if (!MAPX.tiles.length && !MAPX.pend) { MAPX.rt?.dispose();");
  once("while (MAPX.tiles.length) mapTile(MAPX.tiles.shift()); }", "if (MAPX.pend) mapGot(true); while (MAPX.tiles.length) mapTile(MAPX.tiles.shift()); }");
}
// the bar at the top never wraps over the messages
hook("#playTop button{white-space:nowrap}", "#mpTeam{position:absolute;", "#playTop button{white-space:nowrap}#playWhere{display:inline-block;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle}#playClock{white-space:nowrap}\n#mpTeam{position:absolute;");
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("stutter fixes installed into", out);
