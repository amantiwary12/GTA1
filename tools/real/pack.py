# Packs the photo-scanned surfaces (Poly Haven, CC0) into assets/real/real.js (computers) and real-s.js (phones):   python tools/real/pack.py <download cache>
# LAYERS: name, Poly Haven id, metres one picture covers. Each becomes two pictures: colour with its hollows darkened (sRGB), and
# normal x, normal y, roughness. mean: the colour's average (linear), so a surface can be tinted to exactly the colour asked for.
import base64, io, json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "../../assets/real"); CACHE = sys.argv[1]
LAYERS = [("plaster", "painted_plaster_wall", 2), ("oldwall", "concrete_wall_003", 3), ("conc", "concrete_wall_008", 2.7), ("brick", "brick_wall_006", 3), ("brick2", "red_bricks_04", 2.5),
  ("block", "sandstone_blocks_05", 3), ("ashlar", "medieval_blocks_03", 2), ("rubble", "castle_wall_slates", 2.5), ("asphalt", "asphalt_02", 3), ("pave", "concrete_pavement", 1.8), ("slab", "large_floor_tiles_02", 3),
  ("clay", "clay_roof_tiles_02", 2.5), ("slate", "grey_roof_tiles_02", 1.5), ("shake", "roof_slates_02", 3), ("corr", "corrugated_iron_02", 2.7), ("clad", "factory_wall", 3), ("rust", "rusty_painted_metal", 2.2),
  ("plank", "wood_planks_grey", 1.5), ("grass", "leafy_grass", 2), ("floor", "concrete_floor_worn_001", 3), ("cliff", "rock_face_03", 2.7)]
def get(url, path=None):
    if path and os.path.exists(path): return open(path, "rb").read()
    d = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "texture-pack/1.0"}), timeout=60).read()
    if path: open(path, "wb").write(d)
    return d
def fetch(l):
    n, i, t = l; m = json.loads(get(f"https://api.polyhaven.com/files/{i}", f"{CACHE}/{i}.json")); r = {}
    for k, names in {"c": ["Diffuse"], "n": ["nor_gl"], "r": ["Rough"], "a": ["AO"]}.items():
        q = next((m[x] for x in names if x in m), None)
        if q: f = q["1k"]["jpg"]; r[k] = Image.open(io.BytesIO(get(f["url"], f"{CACHE}/{i}_{k}.jpg"))).convert("RGB")
    return n, t, r
def lin(a): return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
def srgb(a): return np.where(a <= 0.0031308, a * 12.92, 1.055 * np.clip(a, 1e-9, None) ** (1 / 2.4) - 0.055)
os.makedirs(CACHE, exist_ok=True)
with ThreadPoolExecutor(8) as ex: got = list(ex.map(fetch, LAYERS))
for name, C, N, q in [("real.js", 768, 512, 78), ("real-s.js", 384, 256, 72)]:
    o = {"size": [C, N], "layers": []}
    for n, t, r in got:
        c = lin(np.asarray(r["c"], np.float32) / 255); ao = np.asarray(r["a"].resize(r["c"].size), np.float32)[..., :1] / 255 if "a" in r else 1
        c = c * (0.35 + 0.65 * ao); nn = np.asarray(r["n"], np.float32).copy(); nn[..., 2] = np.asarray(r["r"].resize(r["n"].size), np.float32)[..., 0]
        enc = lambda a, s: (lambda b: (Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((s, s), Image.LANCZOS).save(b, "WEBP", quality=q, method=6), "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode())[1])(io.BytesIO())
        o["layers"].append({"k": n, "t": t, "mean": [round(float(x), 4) for x in c.reshape(-1, 3).mean(0)], "c": enc(srgb(c) * 255, C), "n": enc(nn, N)})
    s = "window.__real=" + json.dumps(o, separators=(",", ":")); open(os.path.join(OUT, name), "w").write(s); print(name, len(s) // 1024, "KB", [(l["k"], l["mean"], len(l["c"]) // 1024) for l in o["layers"]][:21] if C > 400 else "")
