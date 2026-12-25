// Photo surfaces, building fronts with depth, natural light and colour:   node tools/real/install.mjs <in.html> <out.html>      (then tools/world, and tools/touch last)
import { readFileSync, writeFileSync } from "node:fs";
const [, , inn, out] = process.argv, raw = readFileSync(inn, "utf8"), crlf = raw.includes("\r\n"); let s = raw.replace(/\r/g, "");
const file = n => readFileSync(new URL("./" + n, import.meta.url), "utf8").replace(/\r/g, "");
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`anchor found ${n} times: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const hook = (done, a, b) => { if (!s.includes(done)) once(a, b); };
const block = (name, f, anchor) => { const A = `/* ==== ${name} START ====`, Z = `/* ==== ${name} END ==== */\n`, code = file(f), i = s.indexOf(A); if (i >= 0) s = s.slice(0, i) + code + s.slice(s.indexOf(Z, i) + Z.length); else once(anchor, code + anchor); };
block("REAL", "real.js", 'await bootStep("Shaping the land", 0.04);');
block("REALWORLD", "world.js", 'await bootStep("Building the village", 0.21);');
// the houses' surfaces and the village's: the scans in place of the drawings, as bright as those were
hook("REAL.into(c, HN, k, tex[k])", "c.drawImage(tex[k].image, 0, 0, HN, HN);", "c.drawImage(tex[k].image, 0, 0, HN, HN); REAL.into(c, HN, k, tex[k]);");
hook("REAL.village(VT);", "function vtm(tex, color = 0xffffff, o = {}) {", "REAL.village(VT);\nfunction vtm(tex, color = 0xffffff, o = {}) {");
hook("REAL.u.uWet.value = wet;", "  const wet = Math.round(k * 20) / 20; if (wet !== WX.wetSet) {", "  const wet = Math.round(k * 20) / 20; REAL.u.uWet.value = wet; if (wet !== WX.wetSet) {");
// (the eye opens up in the dark)
hook("renderer.toneMappingExposure = 1.2 +", "REAL.u.uWet.value = wet;", "REAL.u.uWet.value = wet; renderer.toneMappingExposure = 1.2 + 0.75 * (1 - Math.min(1, Math.max(0, (sun.intensity - 0.16) / 1.44)));");
// Maplewood's towers and flats
hook("REAL.front(frame, tile)", "function facadeMat(frame, pane, tile = 3.5) {\n", "function facadeMat(frame, pane, tile = 3.5) {\n  if (REAL.ok) return REAL.front(frame, tile);\n");
// the open land's grass and rock, close to
hook("tC, vec3(vDW.xz / 2.3", "#include <color_fragment>\\n\" + DETAIL_GLSL[mode])", "#include <color_fragment>\\n\" + DETAIL_GLSL[mode] + (mode === \"land\" ? REAL.land : \"\"))      // (samples tC, vec3(vDW.xz / 2.3, ...)\n      ");
hook("uniform highp sampler2DArray tC; uniform vec4 uLand;", 'sh.fragmentShader = "uniform sampler2D uDetail;\\n', 'Object.assign(sh.uniforms, REAL.landU());\n    sh.fragmentShader = "uniform highp sampler2DArray tC; uniform vec4 uLand; uniform vec3 uGm, uCm; uniform sampler2D uDetail;\\n');
hook('l === "ashlar" ? 0xcfc8ba', 'l === "longbrick" ? 0xf2e8dc : null, x === b.color', 'l === "longbrick" ? 0xf2e8dc : l === "ashlar" ? 0xcfc8ba : l === "trav" ? 0xe4ddd0 : null, x === b.color');
writeFileSync(out, crlf ? s.replace(/\n/g, "\r\n") : s); console.log("the photo surfaces installed into", out);
