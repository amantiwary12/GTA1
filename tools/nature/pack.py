# The land's photo-scanned layers (Poly Haven, CC0):   python tools/nature/pack.py <cache dir>      writes assets/real/land.js and land-s.js (phones)
import sys, os, io, json, base64, urllib.request
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
CACHE, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/real")
# name, scan, metres a copy covers (the order is the one land.js counts by)
LAYERS = [("grass", "forrest_ground_01", 2.6), ("lush", "leafy_grass", 2), ("leaves", "forest_leaves_02", 3), ("mud", "brown_mud_03", 1.9), ("earth", "dry_ground_rocks", 4),
  ("sand", "gravelly_sand", 2.5), ("pan", "mud_cracked_dry_03", 2.2), ("gravel", "rocks_ground_02", 2.4), ("rock", "rock_face_03", 5), ("snow", "snow_02", 3)]
# the trees' bark: pictures of their own (colour and bumps)
BARK = [("bark", "bark_brown_02", 0), ("pine", "pine_bark", 0), ("palm", "palm_tree_bark", 0)]
def get(url, path):
    if os.path.exists(path): return open(path, "rb").read()
    d = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "texture-pack/1.0"}), timeout=50).read(); open(path, "wb").write(d); return d
def fetch(l):
    n, i, t = l; m = json.loads(get(f"https://api.polyhaven.com/files/{i}", f"{CACHE}/{i}.json")); r = {}
    for k, x in {"c": "Diffuse", "n": "nor_gl", "r": "Rough", "a": "AO"}.items():
        if x in m: r[k] = Image.open(io.BytesIO(get(m[x]["1k"]["jpg"]["url"], f"{CACHE}/{i}_{k}.jpg"))).convert("RGB")
    return n, t, r
lin = lambda a: np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
srgb = lambda a: np.where(a <= 0.0031308, a * 12.92, 1.055 * np.clip(a, 1e-9, None) ** (1 / 2.4) - 0.055)
os.makedirs(CACHE, exist_ok=True)
with ThreadPoolExecutor(8) as ex: got = list(ex.map(fetch, LAYERS)); woods = list(ex.map(fetch, BARK))
for name, C, N, q in [("land.js", 768, 512, 74), ("land-s.js", 384, 256, 68)]:
    o = {"size": [C, N], "layers": []}
    for n, t, r in got:
        c = lin(np.asarray(r["c"], np.float32) / 255)
        if "a" in r: c = c * (0.4 + 0.6 * np.asarray(r["a"].resize(r["c"].size), np.float32)[..., :1] / 255)
        nn = np.asarray(r["n"], np.float32).copy(); nn[..., 2] = np.asarray(r["r"].resize(r["n"].size), np.float32)[..., 0]      # (blue: the roughness)
        def enc(a, s):
            b = io.BytesIO(); Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((s, s), Image.LANCZOS).save(b, "WEBP", quality=q, method=6); return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
        o["layers"].append({"k": n, "t": t, "mean": [round(float(x), 4) for x in c.reshape(-1, 3).mean(0)], "c": enc(srgb(c) * 255, C), "n": enc(nn, N)})
    jpg = lambda im, s: (lambda b: (im.resize((s, s), Image.LANCZOS).save(b, "WEBP", quality=q, method=6), "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode())[1])(io.BytesIO())
    o["pics"] = {n: [jpg(r["c"], N), jpg(r["n"], N)] for n, t, r in woods}
    s = "window.__land=" + json.dumps(o, separators=(",", ":")); open(os.path.join(OUT, name), "w").write(s); print(name, len(s) // 1024, "KB", [(l["k"], l["mean"]) for l in o["layers"]] if C > 500 else "")
