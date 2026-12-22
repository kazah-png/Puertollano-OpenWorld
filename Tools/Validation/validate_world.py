#!/usr/bin/env python3
"""Compare the generated world with its sources and write a fidelity report."""
import gzip, heapq, json, math, sys
from collections import Counter
from pathlib import Path
import numpy as np
from pyproj import Geod, Transformer
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree

root = Path(__file__).resolve().parents[2]
W = json.loads(gzip.open(root / 'Data/Generated/world.json.gz').read()); osm = json.loads(gzip.open(root / 'Data/Geographic/osm_extract.json.gz').read())
E0, N0 = W['meta']['origin']; TO, BACK = Transformer.from_crs(4326, 25830, always_xy=True), Transformer.from_crs(25830, 4326, always_xy=True); G = Geod(ellps='GRS80')
rows, bad = [], 0
def check(name, ok, detail):
    global bad; bad += not ok; rows.append((name, 'PASS' if ok else 'FAIL', detail)); print('PASS' if ok else 'FAIL', name, '|', detail)
pts = lambda d: np.asarray(d, float).reshape(-1, 2).cumsum(0) / 100
edges = [dict(a=e[0], b=e[1], c=e[2], w=e[3], one=e[5], n=W['names'][e[6]], v=e[7], f=e[9], p=pts(e[11])) for e in W['edges']]
for e in edges: e['L'] = LineString(e['p'])

# 1. Street positions: every source vertex of a drivable way must lie on the generated network.
drv = [e for e in edges if e['c'] < 10]; T = STRtree([e['L'] for e in drv]); classes = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'track'}; dev = []
for _, t, c in osm['ways']:
    if t.get('highway') in classes and t.get('area') != 'yes':
        a = np.array(c).reshape(-1, 2).cumsum(0); x, y = TO.transform(a[:, 1] / 1e7, a[:, 0] / 1e7)
        for q in zip(x - E0, N0 - y): p = Point(q); dev.append(p.distance(drv[T.nearest(p)]['L']))
dev = np.array(dev); check('Street positions', np.percentile(dev, 99.5) < .05, f'{len(dev)} source vertices, p99.5 deviation {np.percentile(dev, 99.5)*100:.1f} cm, max {dev.max():.2f} m')

# 2. Footprint area kept after simplification and quantisation.
src = {i: c for i, t, c in osm['ways'] if 'building' in t and len(c) >= 8}; A = []
gen = [Polygon(pts(b[6]), [pts(h) for h in b[7:]]) for b in W['buildings']]; S = STRtree(gen); keys = list(src)[::9]
for k in keys:
    a = np.array(src[k]).reshape(-1, 2).cumsum(0); x, y = TO.transform(a[:, 1] / 1e7, a[:, 0] / 1e7); p = Polygon(np.c_[x - E0, N0 - y]).buffer(0)
    if p.area < 10: continue
    A.append(max((p.intersection(gen[j].buffer(0)).area / p.union(gen[j].buffer(0)).area for j in S.query(p)), default=0))
A = np.array(A); check('Building footprints', np.median(A) > .99 and (A > .9).mean() > .95, f'{len(A)} sampled, median overlap {np.median(A)*100:.1f} %, {(A > .9).mean()*100:.1f} % above 90 %')

# 3. Distances: local frame against the ellipsoid.
N = {'Fuente Agria': (0, 0), 'Estación': (403297 - E0, N0 - 4283106), 'Santa Ana': (403898 - E0, N0 - 4283420), 'Argamasilla': (406184 - E0, N0 - 4287018)}; o = N['Fuente Agria']; worst = 0
for k, p in N.items():
    if k == 'Fuente Agria': continue
    l1, l2 = BACK.transform(o[0] + E0, N0 - o[1]), BACK.transform(p[0] + E0, N0 - p[1]); d = G.inv(*l1, *l2)[2]; worst = max(worst, abs(math.dist(o, p) / d - 1))
check('Distances between places', worst < 5e-4, f'projected against ellipsoidal distance differs by at most {worst*100:.3f} % (UTM scale factor)')

# 4. Connectivity and the Argamasilla route.
adj = {}
for i, e in enumerate(edges):
    if e['c'] > 8: continue
    c = e['L'].length / max(e['v'], 12) * 3.6; adj.setdefault(e['a'], []).append((e['b'], c, i))
    if not e['one']: adj.setdefault(e['b'], []).append((e['a'], c, i))
nd = W['nodes']; near = lambda x, z: min(adj, key=lambda n: math.dist(nd[n], (x, z)))
def dijkstra(a, b=None):
    D, P, q = {a: 0}, {}, [(0, a)]
    while q:
        d, n = heapq.heappop(q)
        if n == b: break
        if d > D[n]: continue
        for m, c, i in adj.get(n, []):
            if d + c < D.get(m, 1e18): D[m] = d + c; P[m] = (n, i); heapq.heappush(q, (d + c, m))
    return D, P
A0 = near(0, 110); D, _ = dijkstra(A0); tot = sum(1 for n in adj); check('Road connectivity', len(D) / tot > .93, f'{len(D)} of {tot} drivable nodes reachable by car from the Paseo')
def route(a, b):
    _, P = dijkstra(a, b); L, names, n = 0, [], b
    while n != a: n, i = P[n]; L += edges[i]['L'].length; names.append(edges[i]['n'] or '(unnamed)')
    return L, [k for j, k in enumerate(names[::-1]) if j == 0 or names[::-1][j-1] != k]
B0 = near(*N['Argamasilla']); L, nm = route(A0, B0); check('Puertollano to Argamasilla', 5000 < L < 6800 and any('N-420' in q for q in nm), f'{L/1000:.2f} km via ' + ', '.join(dict.fromkeys(nm)))
L2, nm2 = route(near(404051 - E0, N0 - 4285013), B0); check('PAU roundabout to Argamasilla', 3000 < L2 < 4500, f'{L2/1000:.2f} km via ' + ', '.join(dict.fromkeys(nm2)))
L3, _ = route(B0, A0); check('Return journey', 4800 < L3 < 7200, f'{L3/1000:.2f} km')

# 5. Roundabouts are one-way and closed.
R = [e for e in edges if e['f'] & 2]; ends = Counter(e['a'] for e in R) - Counter(e['b'] for e in R); check('Roundabouts', all(e['one'] for e in R) and len(ends) <= 4, f'{len(R)} edges, all one-way, {len(ends)} open ends')

# 6. Terrain against the coarser independent product.
raw = gzip.open(root / 'Data/Generated/dem.bin.gz').read(); p = 0
def grid(nc, nr):
    global p; n = nc * nr; b = np.frombuffer(raw, np.uint8, 2 * n, p); p += 2 * n; q = (b[:n].astype(np.uint16) | b[n:].astype(np.uint16) << 8).view(np.int16).reshape(nr, nc); return q.astype(np.int64).cumsum(1) / 20
h10, h25 = grid(800, 1050), grid(480, 480); jj, ii = np.meshgrid(np.arange(130, 430), np.arange(30, 430)); x, y = 398000 + (jj + .5) * 25, 4290000 - (ii + .5) * 25; m = (x > 401010) & (x < 408990) & (y > 4279010) & (y < 4289490); r, c = ((4289500 - y[m]) / 10).astype(int), ((x[m] - 401000) / 10).astype(int); d = h10[r, c] - h25[ii[m], jj[m]]
check('Terrain elevations', np.sqrt((d ** 2).mean()) < 2.5, f'RMS difference MDT05-derived against MDT25 {np.sqrt((d**2).mean()):.2f} m, range {h25.min():.0f} to {h25.max():.0f} m')

# 7. Gradients and clear carriageways.
def H(x, z): c, r = (x + E0 - 401000) / 10 - .5, (4289500 - N0 + z) / 10 - .5; c, r = min(max(c, 0), 798.9), min(max(r, 0), 1048.9); i, j = int(r), int(c); u, v = c - j, r - i; return h10[i, j]*(1-u)*(1-v) + h10[i, j+1]*u*(1-v) + h10[i+1, j]*(1-u)*v + h10[i+1, j+1]*u*v
g = np.array([abs(H(*e['p'][-1]) - H(*e['p'][0])) / e['L'].length for e in drv if e['c'] < 6 and e['L'].length > 60 and not e['f'] & 5]); check('Main-road gradients', np.percentile(g, 95) < .10, f'median {np.median(g)*100:.1f} %, p95 {np.percentile(g, 95)*100:.1f} %, steepest {g.max()*100:.1f} %')
tr = np.array(W['trees']).reshape(-1, 3)[:, :2] / 10; blk = 0
for q in tr[::1]:
    P0 = Point(q); i = T.nearest(P0); e = drv[i]; blk += e['L'].distance(P0) < e['w'] / 2 - .1
hit = sum(1 for b in gen[::3] for i in T.query(b) if drv[i]['c'] < 9 and not drv[i]['f'] & 5 and drv[i]['L'].intersection(b.buffer(-.5)).length > 2)
check('Clear carriageways', blk == 0, f'{blk} of {len(tr)} trees on a carriageway; {hit} sampled building/centreline overlaps (covered passages in the source)')

st = json.loads((root / 'Data/Generated/world_stats.json').read_text()); nb = st['buildings_total']; ap = st['buildings_approximated_argamasilla']; hs = st['buildings_height_from_source']; osmb = st['buildings_osm']
rep = f"""# Geographic fidelity report

Generated by `Tools/Validation/validate_world.py`. Source extract dated {W['meta']['osm_date'][:10]}.

| Check | Result | Detail |
|---|---|---|
""" + '\n'.join(f'| {a} | {b} | {c} |' for a, b, c in rows) + f"""

## Classification of world elements

| Element | Class | Notes |
|---|---|---|
| Street network, roundabouts, names ({st['road_km']} km) | `SOURCE_ACCURATE` | OpenStreetMap centrelines at source precision |
| Carriageway widths | `PROCEDURALLY_APPROXIMATED` | From lane counts, trimmed where facades are closer |
| Terrain | `SOURCE_ACCURATE` | IGN MDT05 resampled to 10 m and lightly smoothed; MDT25 beyond the core area |
| Footprints of {osmb:,} buildings | `SOURCE_ACCURATE` | OpenStreetMap |
| Heights of {hs:,} buildings | `REFERENCE_BASED` | Storeys tagged in OpenStreetMap at 3.1 m each |
| Heights of {osmb - hs:,} buildings | `PROCEDURALLY_APPROXIMATED` | Typology estimate |
| {ap:,} houses in Argamasilla de Calatrava | `PROCEDURALLY_APPROXIMATED` | Real streets; plots generated because footprints are missing in the source |
| Facades, roofs, balconies, shop signs | `PROCEDURALLY_APPROXIMATED` | Regional typology, not surveyed |
| Fuente Agria | `REFERENCE_BASED` | Modelled from its heritage declaration text (DOCM 2024/2362); heights estimated |
| Mining headframes, chimneys, cooling towers | `REFERENCE_BASED` position, `PROCEDURALLY_APPROXIMATED` shape | |
| Santa Ana hilltop figure | `REFERENCE_BASED` position, `FICTIONALIZED` shape | Original homage, not a copy of the sculpture |
| Refinery skyline | `FICTIONALIZED` | Invented silhouettes, no real plant layout |
| Bar La Bocamina and its interior | `FICTIONALIZED` | Behind a real footprint |
| Road tunnels and underpasses | `UNDER_DEVELOPMENT` | Drawn at surface level for now |
"""
(root / 'Documentation/WorldDesign/GEOGRAPHIC_FIDELITY.md').write_text(rep); sys.exit(1 if bad else 0)
