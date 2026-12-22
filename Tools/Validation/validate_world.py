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

# 1. Street positions. Vertices of wide streets must match the source; narrow streets may be recentred between their walls, never by more than 2 m.
drv = [e for e in edges if e['c'] < 10]; T = STRtree([e['L'] for e in drv]); classes = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'track'}; dev = []
for _, t, c in osm['ways']:
    if t.get('highway') in classes and t.get('area') != 'yes':
        a = np.array(c).reshape(-1, 2).cumsum(0); x, y = TO.transform(a[:, 1] / 1e7, a[:, 0] / 1e7)
        for q in zip(x - E0, N0 - y): p = Point(q); dev.append(p.distance(drv[T.nearest(p)]['L']))
dev = np.array(dev); check('Street positions', np.percentile(dev, 90) < .05 and dev.max() < 2.1, f'{len(dev)} source vertices, {(dev < .05).mean()*100:.1f} % within 5 cm, p99 {np.percentile(dev, 99)*100:.0f} cm, max {dev.max():.2f} m (narrow streets recentred between facades)')

# 2. Footprints and storeys against the cadastre.
cad = json.loads(gzip.open(root / 'Data/Geographic/cadastre_buildings.json.gz').read()); gen = [Polygon(pts(b[6]), [pts(h) for h in b[7:]]) for b in W['buildings']]; S = STRtree(gen); A, F, seen = [], [], 0
def cad_ring(r): return np.asarray(r, float).reshape(-1, 2).cumsum(0) / 100
for P in cad['P'][::23]:
    rings = [r for r in P[3] if r[0] == 0]                       # first value: 0 outer ring, 1 courtyard
    if not rings or P[1] < 1: continue
    p = Polygon(cad_ring(rings[0][1:]), [cad_ring(r[1:]) for r in P[3] if r[0]]).buffer(0)
    if p.area < 12: continue
    seen += 1; best = max(((p.intersection(gen[j].buffer(0)).area / p.union(gen[j].buffer(0)).area, j) for j in S.query(p)), default=(0, -1)); A.append(best[0]); F.append(best[0] > .8 and W['buildings'][best[1]][1] == P[1])
A, F = np.array(A), np.array(F); check('Building footprints', np.median(A) > .98 and (A > .8).mean() > .9, f'{len(A)} cadastral parts sampled, median overlap {np.median(A)*100:.1f} %, {(A > .8).mean()*100:.1f} % above 80 %'); check('Storeys', F[A > .8].mean() > .97, f'{F[A > .8].mean()*100:.1f} % of matched parts keep the cadastral number of floors')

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
h5, h25 = grid(1600, 2100), grid(480, 480); jj, ii = np.meshgrid(np.arange(130, 430), np.arange(30, 430)); x, y = 398000 + (jj + .5) * 25, 4290000 - (ii + .5) * 25; m = (x > 401010) & (x < 408990) & (y > 4279010) & (y < 4289490); r, c = ((4289500 - y[m]) / 5).astype(int), ((x[m] - 401000) / 5).astype(int); d = h5[r, c] - h25[ii[m], jj[m]]
check('Terrain elevations', np.sqrt((d ** 2).mean()) < 2.5, f'RMS difference MDT05-derived against MDT25 {np.sqrt((d**2).mean()):.2f} m, range {h25.min():.0f} to {h25.max():.0f} m')

# 7. Gradients and clear carriageways.
def H(x, z): c, r = (x + E0 - 401000) / 5 - .5, (4289500 - N0 + z) / 5 - .5; c, r = min(max(c, 0), 1598.9), min(max(r, 0), 2098.9); i, j = int(r), int(c); u, v = c - j, r - i; return h5[i, j]*(1-u)*(1-v) + h5[i, j+1]*u*(1-v) + h5[i+1, j]*(1-u)*v + h5[i+1, j+1]*u*v
g = np.array([abs(H(*e['p'][-1]) - H(*e['p'][0])) / e['L'].length for e in drv if e['c'] < 6 and e['L'].length > 60 and not e['f'] & 5]); check('Main-road gradients', np.percentile(g, 95) < .10, f'median {np.median(g)*100:.1f} %, p95 {np.percentile(g, 95)*100:.1f} %, steepest {g.max()*100:.1f} %')
tr = np.array(W['trees']).reshape(-1, 3)[:, :2] / 10; blk = 0
for q in tr[::1]:
    P0 = Point(q); i = T.nearest(P0); e = drv[i]; blk += e['L'].distance(P0) < e['w'] / 2 - .1
hit = sum(1 for b in gen[::3] for i in T.query(b) if drv[i]['c'] < 9 and not drv[i]['f'] & 5 and drv[i]['L'].intersection(b.buffer(-.5)).length > 2)
check('Clear carriageways', blk == 0, f'{blk} of {len(tr)} trees on a carriageway; {hit} sampled building/centreline overlaps (covered passages in the source)')

st = json.loads((root / 'Data/Generated/world_stats.json').read_text()); door = [Point(q[1] + math.sin(q[3]) * 1.15, q[2] + math.cos(q[3]) * 1.15) for q in W['shops']]; ins = sum(any(gen[j].contains(q) for j in S.query(q)) for q in door); check('Shop doors', ins / len(door) < .02, f'{ins} of {len(door)} doors open into another building')
rep = f"""# Geographic fidelity report

Generated by `Tools/Validation/validate_world.py`. OpenStreetMap extract dated {W['meta']['osm_date'][:10]}.

| Check | Result | Detail |
|---|---|---|
""" + '\n'.join(f'| {a} | {b} | {c} |' for a, b, c in rows) + f"""

## Classification of world elements

| Element | Class | Notes |
|---|---|---|
| Street network, roundabouts, names ({st['road_km']} km) | `GEOMETRICALLY_ACCURATE` | OpenStreetMap centrelines; {st['streets_recentred']} narrow streets recentred between their cadastral walls (up to 1.9 m) |
| Carriageway widths | `ARCHITECTURALLY_APPROXIMATED` | From lane counts, trimmed to the space between facades |
| Terrain | `GEOMETRICALLY_ACCURATE` | IGN MDT05 at its native 5 m, lightly smoothed; 25 m blocks refined to 1.25 m where streets pass over or under each other; MDT25 beyond the core area |
| {st['cadastre_buildings']:,} buildings, {st['cadastre_parts']:,} parts, storeys, year, use | `GEOMETRICALLY_ACCURATE` | Catastro INSPIRE; {st['parts_opened_for_streets']} parts opened where they straddled a street |
| {st['osm_only_buildings']:,} buildings missing in the cadastre | `GEOMETRICALLY_ACCURATE` footprint | OpenStreetMap |
| Storey height in metres | `ARCHITECTURALLY_APPROXIMATED` | By building type; no measured heights |
| Roof colour of {st['roofs_sampled_from_orthophoto']:,} parts | `REFERENCE_BASED` | Sampled from the PNOA orthophoto at 1 m |
| Roof slopes | `ARCHITECTURALLY_APPROXIMATED` | Two pitches along the main wall where the orthophoto shows tile |
| Facade family of each building | `ARCHITECTURALLY_APPROXIMATED` | From year, use, height, dwellings and district |
| Openings, balconies, awnings, colours | `PROCEDURALLY_GENERATED` | Deterministic per building; not surveyed |
| Auditorio, town hall, museum, Casa de Cultura, station, Casa de Baños (exteriors) | `REFERENCE_BASED` | From openly licensed photographs, see `ARCHITECTURAL_REFERENCES.md` |
| Bullring | `ARCHITECTURALLY_APPROXIMATED` | Plan and roofed stand from the orthophoto; walls and tiers designed |
| Fuente Agria | `REFERENCE_BASED` | From its heritage listing and photographs; heights estimated |
| Mining headframes, chimneys, cooling towers | `REFERENCE_BASED` position, `ARCHITECTURALLY_APPROXIMATED` shape | |
| Santa Ana hilltop figure | `REFERENCE_BASED` position, `FICTIONALIZED` shape | Original homage, not a copy of the sculpture |
| Refinery skyline | `FICTIONALIZED` | Invented silhouettes, no real plant layout |
| Business names and positions | `VERIFIED` or single source, see `Documentation/BUSINESS_VALIDATION.md` | OpenStreetMap and Overture Maps |
| All interiors, goods, prices, homes for sale, police station interior | `FICTIONALIZED` | Invented inside a real shell |
| Bridges, underpasses, ramps, stairs | `ARCHITECTURALLY_APPROXIMATED` | Which way passes over which: OpenStreetMap. Heights: solved from the terrain model and clearance rules, not surveyed. Three short railway covers are drawn as open cuts with bridges |
"""
(root / 'Documentation/WorldDesign/GEOGRAPHIC_FIDELITY.md').write_text(rep); sys.exit(1 if bad else 0)
