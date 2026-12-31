# Keeps the highway and its ramps off the houses. plan.py smooths its ways after finding them, and a smoothed bend can cut back over a house.
#   python tools/rivers/nudge.py <world.json> tools/rivers/layout.json      (after plan.py; only moves points near a house)
import json, math, sys
w = json.load(open(sys.argv[1])); L = json.load(open(sys.argv[2]))
def curve(K):                                   # the game's own curve through the points, near enough: Catmull-Rom, 8 steps a stretch
    o = []; n = len(K)
    for i in range(n - 1):
        a, b, c, d = K[max(0, i - 1)], K[i], K[i + 1], K[min(n - 1, i + 2)]
        for s in range(8):
            t = s / 8; o.append((i + t, *[0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)]))
    return o + [(n - 1, *K[-1])]
def clear(name, K, room):
    K = [list(p) for p in K]; n = len(K); was = [p[:] for p in K]
    for _ in range(400):
        C = curve(K); worst = None
        for x, z, r in w['houses']:
            t, px, pz = min(C, key=lambda c: (c[1] - x) ** 2 + (c[2] - z) ** 2); d = math.hypot(px - x, pz - z); need = r + room
            if d < need and 0.3 < t < n - 1.3 and (worst is None or need - d > worst[0]): worst = (need - d, x, z, t)
        if not worst: break
        lack, x, z, t = worst; i = min(range(len(C)), key=lambda k: abs(C[k][0] - t)); a, b = C[max(0, i - 2)], C[min(len(C) - 1, i + 2)]; l = math.hypot(b[1] - a[1], b[2] - a[2]) or 1; nx, nz = -(b[2] - a[2]) / l, (b[1] - a[1]) / l
        if (C[i][1] - x) * nx + (C[i][2] - z) * nz < 0: nx, nz = -nx, -nz
        for k in range(1, n - 1):
            g = math.exp(-((k - t) / 1.5) ** 2) * min(lack + 1, 6); K[k][0] += nx * g; K[k][1] += nz * g
    left = [(round(x), round(z)) for x, z, r in w['houses'] if min(math.hypot(c[1] - x, c[2] - z) for c in curve(K)) < r + room - 1]
    print(name, 'moved at most', round(max(math.dist(a, b) for a, b in zip(K, was))), 'm; still too close:', left); return [[round(p[0]), round(p[1])] for p in K]
L['highway'] = clear('highway', L['highway'], 32)
for i, q in enumerate(L['ramps']): q['pts'] = clear(f"ramp {i + 1}", q['pts'], 26)
json.dump(L, open(sys.argv[2], 'w'))
