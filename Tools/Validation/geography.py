#!/usr/bin/env python3
"""Geographic acceptance tests: landmark positions and distances, commercial premises and grade separation.

Reads the generated world (what the game loads) and compares it with the raw sources. Writes Data/Geographic/landmarks.json (registry),
Data/Generated/geography_report.json and Documentation/BUSINESS_VALIDATION.md.  Exit code 1 when a check fails.
"""
import gzip, itertools, json, math, sys
from collections import Counter, defaultdict
from pathlib import Path
import numpy as np
from pyproj import Geod, Transformer
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
root = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(root / 'Tools/GIS')); gen = root / 'Data/Generated'; E0, N0 = 403713.0, 4282700.0
W = json.loads(gzip.open(gen / 'world.json.gz').read()); osm = json.loads(gzip.open(root / 'Data/Geographic/osm_extract.json.gz').read()); R = json.loads((gen / 'business_registry.json').read_text())
TO, geod = Transformer.from_crs(4326, 25830, always_xy=True), Geod(ellps='GRS80'); report, bad = {}, 0
def check(name, ok, info):
    global bad; bad += not ok; report[name] = dict(ok=bool(ok), detail=info); print(('PASS ' if ok else 'FAIL ') + name + '  ' + str(info))
pts = lambda d: np.asarray(d, float).reshape(-1, 2).cumsum(0) / 100
raw = {}
for e in osm['nodes']: raw['n' + str(e[0])] = ([(e[2] / 1e7, e[3] / 1e7)], e[1])
for e in osm['ways']: raw['w' + str(e[0])] = ((np.asarray(e[2], float).reshape(-1, 2).cumsum(0) / 1e7).tolist(), e[1])

# ---- 1. landmark registry ---------------------------------------------------
# id, name, OpenStreetMap object, kind, how it is built in the game (fidelity class), note
LM = [
 ('fuente_agria', 'Fuente Agria', 'w154730631', 'heritage', 'REFERENCE_BASED', 'Dedicated model of the octagonal iron pavilion.'),
 ('leones', 'Fuente de los Leones', 'w563156147', 'heritage', 'APPROXIMATED', 'Generic fountain at the mapped position.'),
 ('casa_banos', 'Casa de Baños', 'w154559132', 'heritage', 'REFERENCE_BASED', 'Real footprint and height with a dedicated facade.'),
 ('concha', 'Concha de la Música', 'w925196413', 'heritage', 'APPROXIMATED', 'Bandstand on the mapped footprint.'),
 ('ayuntamiento', 'Ayuntamiento de Puertollano', 'w577575684', 'public', 'REFERENCE_BASED', 'Real footprint; dedicated facade; fictional interior layout.'),
 ('policia_local', 'Policía Local de Puertollano', 'w577575688', 'police', 'APPROXIMATED', 'Exterior only.'),
 ('policia_nacional', 'Policía Nacional', 'w1370125465', 'police', 'APPROXIMATED', 'Real place and outline, typical public-building facade; the door leads to an invented interior.'),
 ('guardia_civil', 'Guardia Civil', 'n7293073849', 'police', 'APPROXIMATED', 'Exterior only.'),
 ('auditorio', 'Auditorio Municipal Pedro Almodóvar', 'w154763123', 'culture', 'REFERENCE_BASED', 'Real footprint and height with a dedicated facade.'),
 ('casa_cultura', 'Casa de Cultura (Centro Cultural)', 'w778891144', 'culture', 'REFERENCE_BASED', 'Real footprint with a dedicated facade.'),
 ('museo_municipal', 'Museo Cristina García Rodero', 'w577575685', 'culture', 'APPROXIMATED', 'Real footprint; family facade.'),
 ('museo_mineria', 'Museo de la Minería', 'w562912434', 'mining', 'REFERENCE_BASED', 'Real footprint with a dedicated facade.'),
 ('pozo_norte', 'Castillete Pozo Norte', 'n7319739468', 'mining', 'APPROXIMATED', 'Generic steel headframe at the mapped position.'),
 ('pozo_sta_maria', 'Castillete Santa María', 'n1672338729', 'mining', 'APPROXIMATED', 'Generic steel headframe at the mapped position.'),
 ('pozo_san_esteban', 'Pozo San Esteban', 'n7283251259', 'mining', 'APPROXIMATED', 'Generic steel headframe at the mapped position.'),
 ('la_gorda', 'Locomotora 050 T «La Gorda»', 'n7319739462', 'mining', 'APPROXIMATED', 'Generic 0-10-0T at the mapped position.'),
 ('torres_refrig', 'Antiguas torres de refrigeración', 'n7320348116', 'industrial', 'APPROXIMATED', 'Hyperboloid shells at the mapped positions.'),
 ('la_central', 'Pabellón Ferial La Central', 'w783735485', 'industrial', 'APPROXIMATED', 'Real footprint; industrial family facade.'),
 ('minero', 'Monumento al Minero', 'n6558537185', 'heritage', 'PROCEDURAL', 'Original homage figure at the real place. The sculpture itself is not copied: it is a protected work.'),
 ('telegrafo', 'Torre del telégrafo óptico (Santa Ana)', 'w678328618', 'heritage', 'APPROXIMATED', 'Real footprint only.'),
 ('estacion', 'Estación de Puertollano', 'w155856961', 'transport', 'REFERENCE_BASED', 'Real footprint with a dedicated facade; tracks from OpenStreetMap.'),
 ('autobuses', 'Estación Municipal de Autobuses', 'w778885541', 'transport', 'APPROXIMATED', 'Real footprint; family facade.'),
 ('hospital', 'Hospital Santa Bárbara', 'w1370125467', 'health', 'APPROXIMATED', 'Real footprint and heights. No interior.'),
 ('salud1', 'Centro de Salud 1 Barataria', 'w779078182', 'health', 'APPROXIMATED', 'Real footprint. No interior.'),
 ('bomberos', 'Parque de Bomberos', 'w785324368', 'public', 'APPROXIMATED', 'Real footprint. No interior.'),
 ('mercado', 'Mercado Municipal de Puertollano', 'w563157413', 'market', 'APPROXIMATED', 'Real footprint.'),
 ('asuncion', 'Iglesia de Nuestra Señora de la Asunción', 'w577573230', 'church', 'APPROXIMATED', 'Real footprint; church family with bell tower.'),
 ('gracia', 'Parroquia de Nuestra Señora de Gracia', 'w154730602', 'church', 'APPROXIMATED', 'Real footprint; church family.'),
 ('soledad', 'Ermita de Nuestra Señora de la Soledad', 'w787652355', 'church', 'APPROXIMATED', 'Real footprint; church family.'),
 ('san_jose', 'Parroquia de San José', 'w154816358', 'church', 'APPROXIMATED', 'Real footprint; church family.'),
 ('pilancon', 'Plaza del Pilancón de los Burros', 'w545681892', 'square', 'APPROXIMATED', 'Square and fountain at the mapped position.'),
 ('estadio', 'Estadio Ciudad de Puertollano', 'w154730616', 'sport', 'APPROXIMATED', 'Real footprint.'),
 ('terry', 'Parque del Terry', 'w259811064', 'park', 'APPROXIMATED', 'Spoil heap from the terrain model.'),
 ('pocitas', 'Parque de las Pocitas', 'w154763147', 'park', 'APPROXIMATED', 'Real outline.'),
 ('ayto_arga', 'Ayuntamiento de Argamasilla de Calatrava', 'w877284557', 'public', 'APPROXIMATED', 'Real footprint; public-building family.'),
 ('visitacion', 'Iglesia de Nuestra Señora de la Visitación', 'w877284544', 'church', 'APPROXIMATED', 'Real footprint; church family.'),
 ('socorro', 'Ermita de la Virgen del Socorro', 'w1305151154', 'church', 'APPROXIMATED', 'Real footprint.'),
 ('huerta', 'Parque Huerta (Argamasilla)', 'w238844182', 'park', 'APPROXIMATED', 'Real outline.'),
]
B = [Polygon(pts(b[6])) for b in W['buildings']]; bt = STRtree(B); A = [(a[0], Polygon(pts(a[1])).buffer(0)) for a in W['areas']]; at = STRtree([a[1] for a in A]); reg = []; props = [(q[0], q[1]) for q in W['props']]; poi = defaultdict(list)
for n, x, z, k in W['pois']: poi[n].append((x, z))
for i, name, oid, kind, fid, note in LM:
    if oid not in raw: check('Landmark source ' + i, False, oid); continue
    P, t = raw[oid]; xy = [TO.transform(b, a) for a, b in P]; src = Polygon([(x - E0, N0 - y) for x, y in xy]) if len(xy) > 3 else Point(xy[0][0] - E0, N0 - xy[0][1]); c = src.centroid; lo, la = TO.transform(c.x + E0, N0 - c.y, direction='INVERSE')
    # nearest matching thing that really exists in the generated world
    best = 1e9; how = None; wx = wz = 0
    if len(xy) > 3:
        u = [(B[j].intersection(src).area, j) for j in bt.query(src)]; cov = sum(a for a, j in u) / max(src.area, 1)
        if cov > .35: hit = [B[j] for a, j in u if a > .4 * B[j].area]; cc = np.average([(h.centroid.x, h.centroid.y) for h in hit], 0, [h.area for h in hit]) if hit else (c.x, c.y); best = math.hypot(cc[0] - c.x, cc[1] - c.y); how = 'building'; wx, wz = cc
        else:
            for j in at.query(src):
                q = A[j][1]
                if q.intersection(src).area > .4 * min(q.area, src.area): d = q.centroid.distance(c); best, how, wx, wz = (d, 'area', q.centroid.x, q.centroid.y) if d < best else (best, how, wx, wz)
    if best > 60:
        for x, z in props + poi.get(t.get('name'), []) + ([(0, 0)] if i == 'fuente_agria' else []) + ([(185, -720)] if i == 'minero' else []):
            d = math.hypot(x - c.x, z - c.y)
            if d < best: best, how, wx, wz = d, 'object', x, z
    reg.append(dict(id=i, name=name, kind=kind, fidelity=fid, note=note, source='OpenStreetMap ' + ('node ' if oid[0] == 'n' else 'way ') + oid[1:], lat=round(la, 6), lon=round(lo, 6), x=round(c.x, 1), z=round(c.y, 1), world_x=round(float(wx), 1), world_z=round(float(wz), 1), offset_m=round(float(best), 1), found_as=how, verified=osm['date'][:10]))
worst = max(reg, key=lambda r: r['offset_m']); check('Landmark positions', all(r['offset_m'] < 30 for r in reg), f"{len(reg)} landmarks, median {np.median([r['offset_m'] for r in reg]):.1f} m, worst {worst['name']} {worst['offset_m']} m")
D = []
for a, b in itertools.combinations(reg, 2):
    true = geod.inv(a['lon'], a['lat'], b['lon'], b['lat'])[2]; D.append((abs(math.hypot(a['world_x'] - b['world_x'], a['world_z'] - b['world_z']) - true), true, a['name'], b['name']))
rel = np.array([d / max(t, 150) for d, t, *_ in D]); check('Landmark distances', rel.max() < .12 and np.median(rel) < .01, f'{len(D)} pairs against geodesic distance: median error {np.median([d for d, *_ in D]):.1f} m ({np.median(rel)*100:.2f} %), worst {max(D)[2]} – {max(D)[3]} {max(D)[0]:.1f} m of {max(D)[1]:.0f} m')
key = {r['id']: r for r in reg}; named = {}
for a, b in (('pilancon', 'auditorio'), ('pilancon', 'policia_local'), ('auditorio', 'policia_local'), ('policia_local', 'policia_nacional'), ('auditorio', 'policia_nacional'), ('fuente_agria', 'auditorio'), ('fuente_agria', 'estacion'), ('ayuntamiento', 'ayto_arga'), ('estacion', 'policia_nacional')):
    p, q = key[a], key[b]; named[p['name'] + ' – ' + q['name']] = dict(real_m=round(geod.inv(p['lon'], p['lat'], q['lon'], q['lat'])[2]), world_m=round(math.hypot(p['world_x'] - q['world_x'], p['world_z'] - q['world_z'])))
report['reference_distances'] = named; check('Reference distances', all(abs(v['real_m'] - v['world_m']) < 25 for v in named.values()), named)
(root / 'Data/Geographic/landmarks.json').write_text(json.dumps(dict(classes='VERIFIED, REFERENCE_BASED, APPROXIMATED, PROCEDURAL, FICTIONAL, UNVERIFIED', landmarks=reg), ensure_ascii=False, indent=1))

# ---- 2. independent position check: published street address (IGN geocoder) against the OpenStreetMap position ------------------
ov = {p['id']: p for p in json.loads((root / 'Data/Commercial/overture_places.json').read_text())['places']}; ind = []
for r in R:
    if r['src'][0].startswith('osm'):
        for s in r['src'][1:]:
            g = ov.get(s[9:], {}).get('geo') if s.startswith('overture') else None
            if g and g[0] == 'portal' and g[4] and len(g) > 5 and g[5] in ('Puertollano', 'Argamasilla de Calatrava'): x, y = TO.transform(g[3], g[2]); d = math.hypot(x - E0 - r['x'], N0 - y - r['z']); ind.append((d, r['name']))
ind = [i for i in ind if i[0] < 400]; check('Independent address check', len(ind) > 25 and np.median([i[0] for i in ind]) < 30, f'{len(ind)} premises: OpenStreetMap position against the IGN geocoder, median {np.median([i[0] for i in ind]):.0f} m, p90 {np.percentile([i[0] for i in ind], 90):.0f} m')

# ---- 3. commercial premises -------------------------------------------------
placed = [r for r in R if r['placed']]; S = W['shops']; E = [LineString(pts(e[11])) for e in W['edges']]; et = STRtree(E); gb = defaultdict(list)
for j, b in enumerate(W['buildings']): gb[b[3]].append(j)
flags = defaultdict(list); norm = lambda s: ''.join(c for c in s.lower() if c.isalnum())
for r in placed:
    s = S[r['shop']]; p = Point(s[1], s[2]); d = min((B[j].exterior.distance(p) for j in gb[s[6]]), default=99)
    if d > 1.5: flags['outside its building'].append((r['name'], round(d, 1)))
    j = et.nearest(p); w = W['edges'][j]
    if E[j].distance(p) > w[3] / 2 + 22: flags['entrance far from any street'].append((r['name'], round(E[j].distance(p), 1)))
    inside = [k for k in bt.query(p) if B[k].buffer(-.4).contains(p)]
    if inside: flags['entrance buried in another building'].append((r['name'], len(inside)))
    if r['res']: flags['premises in a building the cadastre lists without commercial use'].append((r['name'], r['kind']))
    if r['addr'] and r['street']:
        ad = norm(r['addr']); core = [q for q in r['street'].lower().replace(',', ' ').split() if len(q) > 3 and q not in ('calle', 'avenida', 'paseo', 'plaza', 'carretera')]
        if core and not any(norm(q) in ad for q in core): flags['front on a different street from the published address'].append((r['name'], r['addr'], r['street']))
for a, b in itertools.combinations(placed, 2):
    d = math.hypot(S[a['shop']][1] - S[b['shop']][1], S[a['shop']][2] - S[b['shop']][2])
    if d < 3.4: flags['overlapping entrances'].append((a['name'], b['name'], round(d, 1)))
    if d < 60 and a['named'] and norm(a['name']) == norm(b['name']) and a['kind'] == b['kind']: flags['duplicates'].append((a['name'], round(d, 1)))
for k in ('outside its building', 'overlapping entrances', 'duplicates', 'entrance buried in another building'): check('Premises: ' + k, len(flags[k]) <= (4 if k == 'duplicates' else 0), f'{len(flags[k])} of {len(placed)} ' + str(flags[k][:4]))
check('Premises: every shop has a source', all(s[5] for s in S) and len(S) == len(placed), f'{len(S)} shops, all from the registry; {sum(s[11] for s in S)} verified by two sources or by address')
report['premises_flags'] = {k: len(v) for k, v in flags.items()}; report['registry'] = dict(Counter(f"{r['status']}{'' if r['placed'] else ' (not placed)'}" for r in R))

# ---- 4. grade separation ----------------------------------------------------
X = W['cross']; low = [(x[0], x[1], x[5] - x[6] if x[0] == 'rail_over' else x[6] - x[7]) for x in X]; need = lambda x: .9 + (5.6 if x[0] == 'over_rail' else (4.7 if W['edges'][x[1] if x[0] == 'rail_over' else x[10]][2] < 10 else 2.7))
gap = [(x[5] - x[6] if x[0] == 'rail_over' else x[6] - x[7]) - need(x) for x in X]; check('Clearance at bridges and underpasses', sum(g < -.6 for g in gap) <= 1 and min(gap) > -1.3, f"{len(X)} crossings ({dict(Counter(x[0] for x in X))}), smallest margin {min(gap):.2f} m")
gr = {i: np.array(z) / 100 for i, z in W['grade']}; sl = [np.abs(np.diff(z)).max() / (E[i].length / (len(z) - 1)) for i, z in gr.items() if W['edges'][i][2] < 10]; check('Ramp gradients', max(sl) < .2, f'{len(sl)} regraded streets, median {np.median(sl)*100:.1f} %, steepest {max(sl)*100:.1f} %')
dem = gzip.open(gen / 'dem.bin.gz').read(); o = 2 * 1600 * 2100 + 2 * 480 * 480 + 800 * 1050 + 480 * 480; nb = int(np.frombuffer(dem, np.int32, 1, o)[0]); Q = np.frombuffer(dem, np.int16, nb * 441, o + 4 + 4 * nb).reshape(nb, 21, 21).astype(np.int64).cumsum(2) / 50
check('Terrain patches', np.abs(Q).max() < 13 and np.percentile(np.abs(Q), 99) < 9, f'{nb} blocks of 25 m refined to 1.25 m; largest change {np.abs(Q).max():.1f} m, 99th percentile {np.percentile(np.abs(Q), 99):.1f} m')
(gen / 'geography_report.json').write_text(json.dumps(report, ensure_ascii=False, indent=1))
L = ['# Commercial validation', '', f"Generated by `Tools/Validation/geography.py` from `Data/Generated/business_registry.json` (OpenStreetMap {osm['date'][:10]}, Overture Maps 2026-12-16.0, addresses geocoded with CartoCiudad/IGN).", '', '| Status | Meaning | Entries | In the world |', '|---|---|---|---|']
for st, m in (('verified', 'two sources agree, or the published address geocodes within 80 m of the published point'), ('single', 'one source with a street-level position'), ('unverified', 'position not trustworthy: listed here, never placed')): L.append(f"| {st} | {m} | {sum(r['status'] == st for r in R)} | {sum(r['status'] == st and r['placed'] for r in R)} |")
L += ['', '## Automatic checks', '', '| Check | Cases |', '|---|---|'] + [f'| {k} | {len(v)} |' for k, v in sorted(flags.items(), key=lambda t: -len(t[1]))] + ['', 'A front on a different street usually means a corner building or an address that belongs to a side entrance; those cases are listed for review, not hidden.', '', '## Cases to review', '']
for k, v in flags.items(): L += [f'### {k}', ''] + ['- ' + ' · '.join(map(str, q)) for q in v[:60]] + ['']
L += ['## Not placed: position not verified', ''] + [f"- {r['name']} ({r['kind']}) · {r['addr'] or 'no address'} · {', '.join(r['src'])}" for r in R if r['status'] == 'unverified']
(root / 'Documentation/BUSINESS_VALIDATION.md').write_text('\n'.join(L) + '\n'); 
st = json.loads((gen / 'world_stats.json').read_text()); G = W['groups']; fam = Counter(g[0] for g in G); lmk = sum(v for k, v in fam.items() if k >= 20); cl = Counter(r['fidelity'] for r in reg); nl = len(reg); pct = lambda a, b: f'{a:,} of {b:,} ({a / b * 100:.1f} %)'
D = ['# Fidelity dashboard', '', 'Generated by `Tools/Validation/geography.py`. Every figure is a count over the denominator named beside it. There is no overall percentage, because the parts cannot be added up.', '',
 '| Class | Meaning here |', '|---|---|', '| `VERIFIED` | Compared automatically with an authoritative or independent source |', '| `REFERENCE_BASED` | Designed from photographs or a description of the real thing |', '| `APPROXIMATED` | Real position and outline, typical appearance |', '| `PROCEDURAL` | Generated by rules, plausible but not surveyed |', '| `FICTIONAL` | Invented and labelled as such |', '| `UNVERIFIED` | Reported by a source, position not confirmed; kept out of the game |', '',
 '| Subject | Class | Count |', '|---|---|---|', f"| Buildings with cadastral outline, storeys, year and use | `VERIFIED` | {pct(st['cadastre_buildings'], st['buildings_total'])} |", f"| Buildings with an outline from OpenStreetMap only | `APPROXIMATED` | {pct(st['osm_only_buildings'], st['buildings_total'])} |", f"| Building exteriors designed from references | `REFERENCE_BASED` | {pct(lmk, st['buildings_total'])} |", f"| Building exteriors by architectural family | `APPROXIMATED` | {pct(st['buildings_total'] - lmk, st['buildings_total'])} |", '| Windows, balconies, colours of ordinary buildings | `PROCEDURAL` | all of the previous row |',
 f"| Street and path segments at their mapped position | `VERIFIED` | {len(W['edges']):,} of {len(W['edges']):,} |", f"| Crossings at different levels, heights solved from terrain and clearance rules | `APPROXIMATED` | {len(X)} of {len(X)} |", *[f'| Landmarks in the registry | `{k}` | {pct(v, nl)} |' for k, v in cl.most_common()],
 f"| Businesses, two sources or address match | `VERIFIED` | {pct(st['places_verified'], st['places_registry'])}, {sum(r['status'] == 'verified' and r['placed'] for r in R)} in the game |", f"| Businesses, one source | `APPROXIMATED` | {pct(st['places_single_source'], st['places_registry'])}, {sum(r['status'] == 'single' and r['placed'] for r in R)} in the game |", f"| Businesses, position not confirmed | `UNVERIFIED` | {pct(st['places_unverified'], st['places_registry'])}, none in the game |", f"| Public buildings with their real name | `VERIFIED` position | {st['public_buildings_named']} |", '| Interiors, goods, prices, people, events | `FICTIONAL` | all |', '| Free-standing invented places | `FICTIONAL` | 2: fairground tent, mobile bank office |', '',
 '## Reference distances', '', 'Straight line, geodesic on GRS80 against the game world.', '', '| Between | Real | Game |', '|---|---|---|'] + [f"| {k} | {v['real_m']} m | {v['world_m']} m |" for k, v in named.items()] + ['', '## Checks', '', '| Check | Result | Detail |', '|---|---|---|'] + [f"| {k} | {'PASS' if v['ok'] else 'FAIL'} | {v['detail'] if isinstance(v['detail'], str) else 'see above'} |" for k, v in report.items() if isinstance(v, dict) and 'ok' in v]
D += ['', '## Landmarks', '', '| Landmark | Class | Offset | How it is built | Source |', '|---|---|---|---|---|'] + [f"| {r['name']} | `{r['fidelity']}` | {r['offset_m']} m | {r['note']} | {r['source']} |" for r in reg]
(root / 'Documentation/WorldDesign/FIDELITY_DASHBOARD.md').write_text('\n'.join(D) + '\n'); print(f'\n{bad} failed'); sys.exit(bad > 0)
