# Finds the ways of the island's rivers, from the hills to the sea, round everything that stands there:
#   python tools/rivers/plan.py <world.json> <out layout.js> <picture.jpg>     (world.json is what test/rivers-dump.mjs writes)
import json, sys, heapq, math, numpy as np
from PIL import Image, ImageDraw
w = json.load(open(sys.argv[1]))
for q in w['roads']: q['name'] = q.get('name') or 'town road'; q['closed'] = q.get('closed', False)
n = w['n']; H = 5600; ST = 25; h = np.array(w['h'], float).reshape(n, n) / 10
X = -H + np.arange(n) * float(ST); gx, gz = np.meshgrid(X, X); edge = np.maximum(abs(gx), abs(gz)); ed = np.where(True, (np.abs(gx) ** 8 + np.abs(gz) ** 8) ** (1 / 8), 0)
def near(pts, r):      # which nodes lie within r of any of the points
    m = np.zeros((n, n), bool); k = int(r // ST) + 1
    for x, z in pts:
        i, j = (x + H) / ST, (z + H) / ST; i0, i1, j0, j1 = max(0, int(i) - k), min(n, int(i) + k + 2), max(0, int(j) - k), min(n, int(j) + k + 2)
        if i0 < i1 and j0 < j1: m[j0:j1, i0:i1] |= (gx[j0:j1, i0:i1] - x) ** 2 + (gz[j0:j1, i0:i1] - z) ** 2 < r * r
    return m
def dens(P, st=20):
    o = []
    for a, b in zip(P, P[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); k = max(1, int(L / st)); o += [(a[0] + (b[0] - a[0]) * t / k, a[1] + (b[1] - a[1]) * t / k) for t in range(k)]
    return o + [tuple(P[-1])]
no = np.hypot(gx, gz) < 800
for x0, x1, z0, z1, *_ in w['pads']: no |= (gx > x0 - 75) & (gx < x1 + 75) & (gz > z0 - 75) & (gz < z1 + 75)
for x0, x1, z0, z1 in [b for b in w["misc"]["shells"] if None not in b]:
    if x1 - x0 < 500 and z1 - z0 < 500 and max(abs(x0), abs(z0)) > 600: no |= (gx > x0 - 50) & (gx < x1 + 50) & (gz > z0 - 50) & (gz < z1 + 50)
for x, z, r in w['houses']: no |= (gx - x) ** 2 + (gz - z) ** 2 < (r + 48) ** 2
for _, x, z in w['towns']: no |= np.hypot(gx - x, gz - z) < 330
F = w['misc']['far']; V = w['misc']['volc']
no |= np.hypot(gx - V['x'], gz - V['z']) < 520; no |= np.hypot(gx + 4100, gz - 4100) < 640
no |= near([(p[0], p[2]) for s in w['spans'] for p in s], 75) | near(w['yards'], 85) | near(dens(w['misc']['jr']), 80) | near(dens(w['misc']['mil']), 80)
D = F['desert']; no |= np.hypot(gx - D['x'], gz - D['z']) < 620; no |= (gx < -2300) & (gz < -2300) & (ed < 5000)
no |= (gx > -1500) & (gx < -230) & (gz > -1420) & (gz < -720)
open_ = [r for r in w['roads'] if r.get('reach') != 0 and not (r['name'] or '').endswith('cutting')]
for r in open_:
    if any(k in r['name'] for k in ('Summit', 'Lookout', 'airport', 'Track', 'Avenue', 'cam')): no |= near(dens([(p[0], p[2]) for p in r['pts']]), 70)
near1 = np.zeros((n, n), bool); near2 = near1.copy()
for r in open_:
    P = dens([(p[0], p[2]) for p in r['pts']]); near1 |= near(P, 34); near2 |= near(P, 95)
for r in open_:      # no crossing where a road ends or meets another
    for p in (r['pts'][0], r['pts'][-1]):
        if not r['closed']: no |= np.hypot(gx - p[0], gz - p[2]) < 150
gy_, gx_ = np.gradient(h, ST); steep = np.hypot(gx_, gy_)
cost0 = 1 + np.clip(h - 12, 0, None) / 16 + np.clip(h - 60, 0, None) ** 2 / 900 + steep * 2 + near2 * 1.2 + near1 * 3
used = np.zeros((n, n), bool)
def route(src, ang):
    global used
    dist = np.full((n, n), np.inf); prev = {}; q = [(0, src)]; dist[src] = 0
    while q:
        d, (j, i) = heapq.heappop(q)
        if d > dist[j, i]: continue
        if ed[j, i] > 5400: 
            P = [(j, i)]
            while P[-1] in prev: P.append(prev[P[-1]])
            return d, P[::-1]
        for dj in (-1, 0, 1):
            for di in (-1, 0, 1):
                a, b = j + dj, i + di
                if (dj or di) and 0 <= a < n and 0 <= b < n and not no[a, b] and not used[a, b]:
                    e = d + math.hypot(dj, di) * (cost0[a, b] + max(0, h[a, b] - h[j, i]) * 0.25)
                    if e < dist[a, b]: dist[a, b] = e; prev[(a, b)] = (j, i); heapq.heappush(q, (e, (a, b)))
    return None
NAMES = json.loads(open(__file__.replace('plan.py', 'names.json')).read())
out = []; img = Image.fromarray(np.uint8(np.clip(np.stack([h * 1.2 + 90, h * 1.1 + 110, h + 70], -1), 0, 255))).resize((n * 2, n * 2)); dr = ImageDraw.Draw(img); T = lambda x, z: ((x + H) / ST * 2, (z + H) / ST * 2)
red = Image.fromarray(np.uint8(no * 70)).resize((n * 2, n * 2)); img.paste((150, 60, 60), (0, 0), red)
for r in open_: dr.line([T(p[0], p[2]) for p in r['pts']], fill=(40, 40, 40), width=1)
def smooth(P, k):
    P = np.array(P, float)
    for _ in range(k): P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    return P
def crossings(P):
    c = []
    for r in open_:
        Q = r['pts']; m = len(Q)
        for a in range(0, m - (0 if r['closed'] else 1)):
            p, q = Q[a], Q[(a + 1) % m]
            for i in range(len(P) - 1):
                u, v = P[i], P[i + 1]
                if abs(u[0] - p[0]) > 60 or abs(u[1] - p[2]) > 60: continue
                d1 = (q[0] - p[0], q[2] - p[2]); d2 = (v[0] - u[0], v[1] - u[1]); cr = d1[0] * d2[1] - d1[1] * d2[0]
                if abs(cr) < 1e-6: continue
                t = ((u[0] - p[0]) * d2[1] - (u[1] - p[2]) * d2[0]) / cr; s = ((u[0] - p[0]) * d1[1] - (u[1] - p[2]) * d1[0]) / cr
                if 0 <= t < 1 and 0 <= s < 1: c.append((i, r['name'], p[1] + (q[1] - p[1]) * t, abs(cr) / math.hypot(*d1) / math.hypot(*d2)))
    return sorted(c)
for name, x, z in NAMES:
    cand = np.where(~no & ~used & (np.hypot(gx - x, gz - z) < 330)); 
    if not len(cand[0]): print(name, 'no source'); continue
    k = np.argmin(np.hypot(gx[cand] - x, gz[cand] - z)); r = route((int(cand[0][k]), int(cand[1][k])), 0)
    if not r: print(name, 'no way'); continue
    P = smooth([(X[i], X[j]) for j, i in r[1]], 14)
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; L = d[-1]; m = int(L // 12) + 1; s = np.linspace(0, L, m); P = np.c_[np.interp(s, d, P[:, 0]), np.interp(s, d, P[:, 1])]
    hw = 9 + 19 * np.clip(s / L, 0, 1) ** 0.7
    at = lambda x, z: h[min(n - 1, max(0, round((z + H) / ST))), min(n - 1, max(0, round((x + H) / ST)))]
    lo = np.array([min(at(px + a, pz + b) for a in (-30, 0, 30) for b in (-30, 0, 30)) for px, pz in P]); cs = crossings(P); lim = lo - 2.2
    for i, _, y, _ in cs:
        for t in range(max(0, i - 5), min(m, i + 6)): lim[t] = min(lim[t], y - 6.5)
    y = np.minimum.accumulate(lim); y = np.maximum(y, -6.0)
    for _ in range(60): y[1:-1] = np.minimum.accumulate((y[:-2] + 2 * y[1:-1] + y[2:]) / 4)
    y = np.maximum(np.minimum.accumulate(y), -6.0); cut = np.array([at(*p) for p in P]) - y
    print(f"{name}: {L / 1000:.1f} km, from {y[0]:.0f} m, crossings {len(cs)} [" + '; '.join(f"{c[1]} {c[2] - y[c[0]]:.0f}m {c[3]:.2f}" for c in cs) + f"], cut max {cut.max():.0f} mean {cut.mean():.0f}")
    top = np.array([max(at(px + a, pz + b) for a in (-60, 0, 60) for b in (-60, 0, 60)) for px, pz in P]) - y; re = np.clip(28 + top * 1.05, 45, 190); re = np.array([re[max(0, i - 6):i + 7].max() for i in range(m)])
    for _ in range(12): re[1:-1] = (re[:-2] + 2 * re[1:-1] + re[2:]) / 4
    for i in range(m): 
        for q in w['houses']:
            d_ = math.hypot(q[0] - P[i, 0], q[1] - P[i, 1]) - q[2] - hw[i]
            if d_ < re[i]: re[i] = max(30, d_)
    used |= near([tuple(p) for p in P], 260); out.append({'name': name, 'S': [[round(a, 1), round(b, 1), round(c, 1), round(e, 2), round(f)] for (a, b), c, e, f in zip(P, hw, y, re)][::2]}); dr.line([T(*p) for p in P], fill=(20, 110, 235), width=4)
    for c in cs: q = T(*P[c[0]]); dr.ellipse([q[0] - 4, q[1] - 4, q[0] + 4, q[1] + 4], fill=(255, 220, 0))
json.dump(out, open(sys.argv[2], 'w')); img.save(sys.argv[3], quality=82)
# ---- the six-lane highway: coast to coast, over the rivers and the roads
no = np.hypot(gx, gz) < 960
for x0, x1, z0, z1, *_ in w['pads']: no |= (gx > x0 - 45) & (gx < x1 + 45) & (gz > z0 - 45) & (gz < z1 + 45)
for x0, x1, z0, z1 in [b for b in w['misc']['shells'] if None not in b]:
    if x1 - x0 < 500 and z1 - z0 < 500 and max(abs(x0), abs(z0)) > 600: no |= (gx > x0 - 35) & (gx < x1 + 35) & (gz > z0 - 35) & (gz < z1 + 35)
for x, z, r in w['houses']: no |= (gx - x) ** 2 + (gz - z) ** 2 < (r + 42) ** 2
for _, x, z in w['towns']: no |= np.hypot(gx - x, gz - z) < 330
no |= np.hypot(gx - V['x'], gz - V['z']) < 480; no |= np.hypot(gx + 4100, gz - 4100) < 640; no |= np.hypot(gx - D['x'], gz - D['z']) < 620; no |= (gx < -2300) & (gz < -2300) & (ed < 5000); no |= (gx > -1500) & (gx < -230) & (gz > -1420) & (gz < -720)
no |= near([(p[0], p[2]) for s in w['spans'] for p in s], 60) | near(w['yards'], 70) | near(dens(w['misc']['jr']), 70) | near(dens(w['misc']['mil']), 70)
for r in open_:
    if any(k in r['name'] for k in ('Summit', 'Lookout', 'airport', 'Track', 'Avenue', 'cam')): no |= near(dens([(p[0], p[2]) for p in r['pts']]), 45)
wet = near([(s[0], s[1]) for q in out for s in q['S']], 70); cost0 = 1 + np.clip(h - 20, 0, None) ** 2 / 700 + steep * 6 + near2 * 1.5 + near1 * 4 + wet * 5; used[:] = False
def way(A, B):
    k = lambda P: (min(n - 1, round((P[1] + H) / ST)), min(n - 1, round((P[0] + H) / ST))); a, b = k(A), k(B); 
    for q in (a, b): no[max(0, q[0] - 5):q[0] + 6, max(0, q[1] - 5):q[1] + 6] = False
    dist = np.full((n, n), np.inf); prev = {}; q = [(0, a)]; dist[a] = 0
    while q:
        d, u = heapq.heappop(q)
        if u == b:
            P = [b]
            while P[-1] in prev: P.append(prev[P[-1]])
            return [(X[i], X[j]) for j, i in P[::-1]]
        if d > dist[u]: continue
        for dj in (-1, 0, 1):
            for di in (-1, 0, 1):
                v = (u[0] + dj, u[1] + di)
                if (dj or di) and 0 <= v[0] < n and 0 <= v[1] < n and not no[v]:
                    e = d + math.hypot(dj, di) * (cost0[v] + abs(h[v] - h[u]) * 0.3)
                    if e < dist[v]: dist[v] = e; prev[v] = u; heapq.heappush(q, (e, v))
CO = [r for r in w['roads'] if r['name'] == 'Coast Road'][0]['pts']; on = lambda x, z: min(((p[0], p[2]) for p in CO), key=lambda p: math.hypot(p[0] - x, p[1] - z))
legs = json.loads(open(__file__.replace('plan.py', 'highway.json')).read()); full = []
for a, b in zip(legs, legs[1:]):
    p = way(on(*a[1:]) if a[0] else a[1:], on(*b[1:]) if b[0] else b[1:])
    if not p: print('no highway', a, b); break
    full += p[(1 if full else 0):]
P = smooth(full, 60); cs = crossings(P); d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; print(f"highway {d[-1] / 1000:.1f} km, over", [(c[1], round(c[3], 2), int(d[c[0]])) for c in cs])
s = np.arange(0, d[-1], 110); K = np.c_[np.interp(s, d, P[:, 0]), np.interp(s, d, P[:, 1])]; K = np.r_[K[:-1], P[-1:]]; hh = np.array([at(*p) for p in K]); print('land along it', hh.min(), hh.max(), 'steepest 110 m', np.abs(np.diff(hh)).max())
json.dump({'rivers': out, 'highway': [[round(a), round(b)] for a, b in K]}, open(sys.argv[2], 'w')); dr.line([T(*p) for p in P], fill=(255, 90, 0), width=5); img.save(sys.argv[3], quality=82)
# ---- the ramps: from a stretch of the highway that lies on the ground to a road it crosses: [highway x, z, road's name, x, z]
E_ = [tuple(p) for p in P]; near3 = near(E_, 45); ramps = []; base = no.copy()
def pick(name, x, z): return min(((p[0], p[2]) for r in w['roads'] if (r['name'] == name) for p in r['pts']), key=lambda p: math.hypot(p[0] - x, p[1] - z))
for hx, hz, name, x, z in json.loads(open(__file__.replace('plan.py', 'ramps.json')).read()):
    a = min(E_, key=lambda p: math.hypot(p[0] - hx, p[1] - hz)); b = pick(name, x, z)
    no = base | (near3 & (np.hypot(gx - a[0], gz - a[1]) > 130)) | (near([(s[0], s[1]) for q in out for s in q['S']], 60)); q = way(a, b)
    if not q: print('no ramp', name, hx, hz); continue
    q = [a] + q[1:-1] + [b]; q = smooth(q, 14); d = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; s = np.linspace(0, d[-1], max(4, int(d[-1] // 70) + 1)); k = [[round(np.interp(v, d, q[:, 0])), round(np.interp(v, d, q[:, 1]))] for v in s]
    ramps.append({'to': name, 'pts': k}); dr.line([T(*p) for p in k], fill=(255, 0, 200), width=3); print('ramp', name, f"{d[-1]:.0f} m", k[0], k[-1], [round(at(*p)) for p in k])
o = json.load(open(sys.argv[2])); o['ramps'] = ramps; json.dump(o, open(sys.argv[2], 'w')); img.save(sys.argv[3], quality=82)
