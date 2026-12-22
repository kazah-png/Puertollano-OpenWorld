"""Cadastral buildings: massing by parts, architectural family, roof colour from the orthophoto, commerce and doors."""
import collections, gzip, json, math, random
from pathlib import Path
import cv2
import numpy as np
from shapely.geometry import LineString, Point, Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely.strtree import STRtree

# Architectural families. The runtime mirrors these codes in Prototype/src/arch.js.
WORKER, HISTORIC, MID_HOUSE, MID_BLOCK, BRICK_BLOCK, HOUSE80, BLOCK90, MODERN, ROW_PAU, COLONY, INDUSTRIAL, RETAIL, PUBLIC, AGRI, CHURCH = range(15)
LM_AUDITORIUM, LM_TOWNHALL, LM_MUSEUM, LM_MUSEUM_ANNEX, LM_CULTURE, LM_STATION, LM_BATHS = range(20, 27)
FAMILY_NAMES = {WORKER: 'traditional low-rise house', HISTORIC: 'historic residential', MID_HOUSE: 'mid-century house', MID_BLOCK: 'mid-century block', BRICK_BLOCK: 'brick apartment block', HOUSE80: 'brick house 1970-1989', BLOCK90: 'late-century block', MODERN: 'contemporary block', ROW_PAU: 'PAU terraced house', COLONY: 'mining colony', INDUSTRIAL: 'industrial', RETAIL: 'commercial', PUBLIC: 'public building', AGRI: 'agricultural', CHURCH: 'church',
                LM_AUDITORIUM: 'landmark: auditorium', LM_TOWNHALL: 'landmark: town hall', LM_MUSEUM: 'landmark: museum', LM_MUSEUM_ANNEX: 'landmark: museum annex', LM_CULTURE: 'landmark: culture centre', LM_STATION: 'landmark: railway station', LM_BATHS: 'landmark: bath house'}
# Landmark footprints by a point inside them, metres from the world origin.
LANDMARKS = [((-62, -483), LM_AUDITORIUM), ((-349, 114), LM_TOWNHALL), ((-310, 85), LM_MUSEUM), ((-76, -525), LM_CULTURE), ((33, 37), LM_BATHS)]
STOREY = {WORKER: 3.3, HISTORIC: 3.7, MID_HOUSE: 3.0, COLONY: 3.0, INDUSTRIAL: 6.2, RETAIL: 4.6, PUBLIC: 3.6, AGRI: 4.4, MODERN: 3.05, CHURCH: 9.0, LM_AUDITORIUM: 5.4, LM_TOWNHALL: 3.7, LM_MUSEUM: 4.4, LM_CULTURE: 3.7, LM_BATHS: 5.2, LM_STATION: 5.0}
ORTHO = [(402100, 4281300), (404148, 4281300), (402100, 4283348), (404148, 4283348), (405300, 4286100)]


def ring(r): return np.array(r[1:], float).reshape(-1, 2).cumsum(0) / 100


def polygons(rings):
    out = []
    for r in rings:
        if len(r) < 7: continue
        if r[0] == 0: out.append([ring(r), []])
        elif out: out[-1][1].append(ring(r))
    res = []
    for e, h in out:
        p = Polygon(e, [q for q in h if len(q) > 2])
        if not p.is_valid: p = p.buffer(0)
        for g in (p.geoms if isinstance(p, MultiPolygon) else [p]):
            if g.area > 1.5: res.append(g)
    return res


def family(year, use, floors, dwell, units, area, zone):
    if use == '2_agriculture': return AGRI
    if use == '3_industrial': return INDUSTRIAL if area > 90 or floors > 1 else (WORKER if year < 1950 else MID_HOUSE)
    if use == '4_2_retail': return RETAIL if area > 450 and floors <= 2 else (MODERN if year >= 2000 else BLOCK90 if year >= 1986 else MID_BLOCK if floors > 2 else RETAIL)
    if use in ('4_3_publicServices', '4_1_office'): return PUBLIC
    if zone == 'poblado' and 1938 <= year <= 1965 and floors <= 3: return COLONY
    y = year or 1955
    if floors >= 3 or dwell >= 5:
        if y < 1945: return HISTORIC
        if y < 1968: return MID_BLOCK
        if y < 1986: return BRICK_BLOCK if floors >= 4 else MID_BLOCK
        return BLOCK90 if y < 2000 else MODERN
    if y < 1945: return HISTORIC if floors >= 2 else WORKER
    if y < 1970: return MID_HOUSE
    if y < 1990: return HOUSE80
    return ROW_PAU


class Ortho:
    def __init__(self, folder):
        self.t = [(x, y, cv2.cvtColor(cv2.imread(str(folder / f'orto{i}.jpg')), cv2.COLOR_BGR2RGB)) for i, (x, y) in enumerate(ORTHO)]

    def sample(self, p, E0, N0):
        c = p.centroid; e, n = c.x + E0, N0 - c.y
        for x, y, im in self.t:
            if x + 1 < e < x + 2047 and y + 1 < n < y + 2047:
                pts = np.array(p.exterior.coords); q = np.c_[pts[:, 0] + E0 - x, 2048 - (N0 - pts[:, 1] - y)]; a = np.clip(np.floor(q.min(0)).astype(int) - 1, 0, 2047); b = np.clip(np.ceil(q.max(0)).astype(int) + 2, 1, 2048)
                m = np.zeros((b[1] - a[1], b[0] - a[0]), np.uint8); cv2.fillPoly(m, [np.round((q - a - .5) * 16).astype(np.int32)], 1, shift=4)
                k = cv2.erode(m, np.ones((3, 3), np.uint8)) if p.area > 30 else m; v = im[a[1]:b[1], a[0]:b[0]][(k if k.any() else m) > 0]
                if len(v) < 3: return None
                lum = v.sum(1); v = v[lum >= np.percentile(lum, 35)]; return np.median(v, axis=0)          # ignore the shaded slope
        return None


def build(root, osm_tagged, edges, zones, E0, N0, stats):
    """osm_tagged: (polygon, tags, id). Returns groups, parts, businesses, properties."""
    rng = random.Random(13500); C = json.load(gzip.open(root / 'Data/Geographic/cadastre_buildings.json.gz')); ortho = Ortho(root / 'Data/Geographic/ortho')
    raw = collections.defaultdict(list)
    for i, f, below, r in C['P']:
        if f == 0: continue
        for p in polygons(r):
            if p.area > 3.5: raw[i].append((p, f))
    groups, parts = [], []; lm_pts = [(Point(p), k) for p, k in LANDMARKS]
    for i, (year, use, cond, units, dwell, area, town, rings) in enumerate(C['B']):
        ps = raw.get(i)
        if not ps:
            ps = [(p, 2 if use.startswith('1') else 1) for p in polygons(rings) if p.area > 12]
            if not ps: continue
        fl = max(f for p, f in ps if p.area > max(8, .12 * max(q.area for q, _ in ps))) if any(p.area > 8 for p, _ in ps) else ps[0][1]; foot = sum(p.area for p, _ in ps); c = max(ps, key=lambda a: a[0].area)[0].representative_point()
        zone = next((k for k, z in zones if z.contains(c)), '')
        fam = family(year, use, fl, dwell, units, foot, zone)
        for q, k in lm_pts:
            if any(p.distance(q) < .5 for p, _ in ps): fam = k
        if cond == 'r' or cond == 'd' and foot < 60: continue                                 # ruins of small sheds
        groups.append(dict(year=year, use=use, units=units, dwell=dwell, fam=fam, floors=fl, town=town, name='', com=max(0, units - dwell) if use.startswith('1') and fl >= 3 else (1 if use == '4_2_retail' else 0), foot=foot, tags={}, parts=[], fid=1)); g = len(groups) - 1
        for p, f in ps: groups[g]['parts'].append(len(parts)); parts.append(dict(p=p, f=f, g=g))
    stats['cadastre_buildings'], stats['cadastre_parts'] = len(groups), len(parts)
    tree = STRtree([q['p'] for q in parts])
    # Attach OpenStreetMap names and uses; keep OSM buildings that the cadastre does not draw.
    for p, t, oid in osm_tagged:
        hit = tree.query(p, predicate='intersects'); best, ba = None, 0
        for j in hit:
            a = parts[j]['p'].intersection(p).area
            if a > ba: ba, best = a, j
        if best is not None and ba > .12 * p.area:
            g = groups[parts[best]['g']]
            if t.get('name') and not g['name']: g['name'] = t['name']
            for k in ('shop', 'amenity', 'tourism', 'leisure', 'office', 'healthcare'):
                if k in t: g['tags'].setdefault(k, t[k])
            if t.get('amenity') == 'place_of_worship' and p.area < 2500 and g['foot'] < 2500: g['fam'] = CHURCH
        elif p.area > 14 and not len(tree.query(p, predicate='intersects')):
            lv = 1
            try: lv = int(float(t.get('building:levels', 1)))
            except ValueError: pass
            big = p.area > 260; groups.append(dict(year=0, use='', units=1, dwell=0, fam=INDUSTRIAL if big else CHURCH if t.get('amenity') == 'place_of_worship' else MID_HOUSE, floors=lv, town='', name=t.get('name', ''), com=0, foot=p.area, tags=dict(t), parts=[len(parts)], fid=0)); parts.append(dict(p=p, f=max(1, lv), g=len(groups) - 1)); stats['osm_only_buildings'] += 1
    # Railway station footprint is mapped as a node: nearest building to the platform side.
    st = Point(403297 - E0 + 6, N0 - 4283106); j = min(range(len(parts)), key=lambda q: parts[q]['p'].distance(st) + (0 if parts[q]['p'].area > 200 else 400)); groups[parts[j]['g']].update(fam=LM_STATION, name='Estación de tren')
    for q in parts:
        if groups[q['g']]['fam'] == LM_MUSEUM and q['p'].centroid.distance(Point(-310, 85)) > 14: q['fam'] = LM_MUSEUM_ANNEX
    tiles = sampled = 0
    for q in parts:
        g = groups[q['g']]; fam = q.get('fam', g['fam']); q['fam'] = fam; h = STOREY.get(fam, 3.0); f = q['f']
        if f == 1 and g['floors'] > 1 and fam not in (INDUSTRIAL, RETAIL, PUBLIC, AGRI) and fam < 20: h = 2.9
        q['h'] = round(f * h + (.6 if fam in (BRICK_BLOCK, MID_BLOCK, BLOCK90, MODERN) and f > 2 else .25), 2)
        c = ortho.sample(q['p'], E0, N0); q['roof'], q['tile'] = 0, -1
        if c is not None:
            r, gg, b = c; sampled += 1; s = (max(c) - min(c)) / max(max(c), 1); q['tile'] = int(r > gg > b * .92 and r - b > 17 and s > .115); tiles += q['tile']; m = c.mean(); k, lum = (2.3, .84) if q['tile'] else (1.2, .9); v = np.clip((m + (c - m) * k) * lum, 0, 255)   # undo aerial haze; v = (v / 8).astype(int); q['roof'] = int(v[0] << 10 | v[1] << 5 | v[2])
    stats['roofs_sampled_from_orthophoto'], stats['roofs_tiled'] = sampled, tiles

    # ---- street-facing facades, doors ------------------------------------
    walk = [e for e in edges if e['c'] < 9 or e['c'] == 11]; rt = STRtree([e['L'] for e in walk])
    def facade(gi, near=None, minlen=3.0):
        """Best street-facing wall of a building: (door point, yaw, wall length)."""
        g = groups[gi]; cand = []
        for pi in g['parts']:
            p = parts[pi]['p']; cs = list(p.exterior.coords)
            if p.area < 12 and len(g['parts']) > 1: continue
            for a, b in zip(cs, cs[1:]):
                L = math.dist(a, b)
                if L < minlen: continue
                mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; nx, nz = (b[1] - a[1]) / L, -(b[0] - a[0]) / L
                if p.contains(Point(mx + nx * .2, mz + nz * .2)): nx, nz = -nx, -nz
                t = .5
                if near is not None: t = min(max(((near[0] - a[0]) * (b[0] - a[0]) + (near[1] - a[1]) * (b[1] - a[1])) / L / L, 1.4 / L), 1 - 1.4 / L)
                dx, dz = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; q = Point(dx + nx * 1.3, dz + nz * 1.3)
                if any(parts[k]['p'].contains(q) for k in tree.query(q)): continue
                k = rt.nearest(q); e = walk[k]; d = e['L'].distance(q) - e['w'] / 2
                if d > 14: continue
                foot = e['L'].interpolate(e['L'].project(q)); sight = LineString([q, foot])
                if any(parts[k2]['p'].intersects(sight) for k2 in tree.query(sight)): continue
                cand.append(((0 if near is None else math.hypot(near[0] - dx, near[1] - dz)) + max(d, 0) * .8 - min(L, 9) * .25, dx, dz, math.atan2(nx, nz), L, e))
        if not cand: return None
        return min(cand, key=lambda c: c[0])[1:]
    return groups, parts, tree, facade, rng


KINDS = {  # OSM tag value -> game category
    'restaurant': 'restaurant', 'fast_food': 'restaurant', 'bar': 'bar', 'pub': 'bar', 'cafe': 'bar', 'ice_cream': 'bakery', 'nightclub': 'bar', 'pharmacy': 'pharmacy', 'bank': 'bank', 'supermarket': 'super', 'convenience': 'super', 'greengrocer': 'super', 'frozen_food': 'super', 'bakery': 'bakery', 'pastry': 'bakery', 'clothes': 'clothes', 'fabric': 'clothes', 'sports': 'clothes', 'shoes': 'clothes', 'variety_store': 'bazaar', 'toys': 'bazaar', 'electronics': 'electronics', 'telecommunication': 'electronics', 'mobile_phone': 'electronics', 'video_games': 'electronics', 'hearing_aids': 'electronics', 'optician': 'optician', 'books': 'books', 'hairdresser': 'hair', 'furniture': 'furniture', 'hardware': 'hardware', 'trade': 'hardware', 'repair': 'garage', 'car_repair': 'garage', 'tyres': 'garage', 'car_parts': 'garage', 'car': 'dealer', 'jewelry': 'clothes', 'pet': 'bazaar', 'lottery': 'books', 'tobacco': 'books', 'kiosk': None, 'travel_agency': 'agency', 'insurance': 'agency', 'fitness_centre': 'gym', 'laundry': 'bazaar', 'wholesale': 'super'}
A = ['Santa Ana', 'del Terri', 'Ojailén', 'Valle de Alcudia', 'La Jaula', 'El Pilancón', 'Calatrava', 'Las Pocitas', 'Pozo Hondo', 'La Rincona', 'El Candil', 'La Lampistería', 'El Relevo', 'Agua Dulce', 'La Escombrera', 'San Gregorio Chico', 'Los Raíles', 'El Barreno', 'La Vagoneta', 'Tercer Turno', 'La Noria', 'El Carburo', 'Sierra Alta', 'La Galería', 'El Entibador', 'Doña Manuela', 'Hermanos Quero', 'La Comarca', 'El Botijo', 'La Bellota']
FMT = {'bar': ['Bar {}', 'Cafetería {}', 'Taberna {}', 'Cervecería {}'], 'restaurant': ['Mesón {}', 'Restaurante {}', 'Casa {}', 'Asador {}'], 'super': ['Supermercado {}', 'Alimentación {}', 'Ultramarinos {}', 'Frutería {}'], 'bakery': ['Panadería {}', 'Horno {}', 'Confitería {}'], 'clothes': ['Modas {}', 'Boutique {}', 'Vaqueros {}', 'Calzados {}'], 'bazaar': ['Bazar {}', 'Todo Hogar {}', 'Bazar Gran {}'], 'electronics': ['Electro {}', 'Telefonía {}', 'Informática {}'], 'pharmacy': ['Farmacia {}'], 'bank': ['Caja {}'], 'optician': ['Óptica {}'], 'books': ['Librería {}', 'Papelería {}'], 'hair': ['Peluquería {}', 'Barbería {}'], 'furniture': ['Muebles {}'], 'hardware': ['Ferretería {}', 'Suministros {}'], 'garage': ['Taller {}', 'Neumáticos {}'], 'dealer': ['Automoción {}'], 'agency': ['Gestoría {}', 'Seguros {}'], 'gym': ['Gimnasio {}']}
OPEN = {'bar': (7, 24), 'restaurant': (12.5, 24), 'super': (9, 21.5), 'bakery': (7.5, 20.5), 'pharmacy': (9.5, 21), 'bank': (8.5, 14.5), 'garage': (8.5, 19.5), 'gym': (7, 22.5), 'dealer': (9.5, 20), 'bazaar': (9.5, 21.5)}


def businesses(groups, facade, osm_points, rng, stats):
    """Real categories at their mapped position with invented names, plus generated premises in mixed-use buildings."""
    out, used, names = [], [], set()
    def name(k):
        for _ in range(60):
            n = rng.choice(FMT[k]).format(rng.choice(A)).replace('de El ', 'del ')
            if n not in names: names.add(n); return n
        return rng.choice(FMT[k]).format(rng.choice(A) + ' II')
    def add(k, d, src, g, sub=''):
        if any(math.hypot(d[0] - x, d[1] - z) < 3.4 for x, z in used): return False
        used.append((d[0], d[1])); h = OPEN.get(k, (10, 20.5)); out.append(dict(k=k, x=d[0], z=d[1], yaw=d[2], n=name(k), src=src, g=g, o=h, L=d[3], sub=sub)); return True
    known = placed = 0
    for x, z, v, src, near in osm_points:
        k = KINDS.get(v)
        if k is None: continue
        known += 1
        for gi in near:
            f = facade(gi, (x, z), 2.6)
            if f and math.hypot(f[0] - x, f[1] - z) < 45: placed += add(k, f, src, gi, v); break
    stats['businesses_known_osm'], stats['businesses_placed_from_osm'] = known, placed
    weights = [('bar', 17), ('restaurant', 6), ('clothes', 13), ('super', 8), ('bakery', 6), ('bazaar', 6), ('hair', 9), ('electronics', 5), ('pharmacy', 2), ('books', 5), ('hardware', 3), ('furniture', 3), ('optician', 2), ('agency', 6), ('bank', 2), ('gym', 1), ('garage', 2)]
    order = [i for i, g in enumerate(groups) if g['com'] > 0 and g['fam'] < 20 and g['fam'] not in (INDUSTRIAL, AGRI)]; rng.shuffle(order); n = 0
    for gi in order:
        if n >= 330: break
        for _ in range(min(3, 1 + groups[gi]['com'] // 3)):
            f = facade(gi, None if _ == 0 else (used[-1][0] + rng.choice((-7, 7)), used[-1][1] + rng.choice((-7, 7))), 3.4)
            if f: n += add(rng.choices([w[0] for w in weights], [w[1] for w in weights])[0], f, 'generated', gi)
    stats['businesses_generated'] = n; return out


def properties(groups, facade, rng):
    """Homes for sale: real buildings chosen by type and district; layouts are invented."""
    want = [('studio', BRICK_BLOCK, 8, 38), ('flat1', MID_BLOCK, 4, 52), ('flat2', BRICK_BLOCK, 6, 74), ('flat2', MID_BLOCK, 4, 68), ('flat3', BRICK_BLOCK, 8, 96), ('flat3', BLOCK90, 4, 102), ('flat3', MODERN, 4, 98), ('flat4', BLOCK90, 5, 128), ('house', WORKER, 1, 82), ('house', HISTORIC, 2, 138), ('house', MID_HOUSE, 2, 112), ('duplex', ROW_PAU, 2, 145), ('duplex', ROW_PAU, 2, 160), ('colony', COLONY, 1, 78), ('loft', MODERN, 4, 64), ('house', HOUSE80, 2, 130)]
    per = {BRICK_BLOCK: 720, MID_BLOCK: 560, BLOCK90: 980, MODERN: 1350, WORKER: 430, HISTORIC: 640, MID_HOUSE: 560, HOUSE80: 760, ROW_PAU: 1080, COLONY: 600}; out, seen = [], set(); idx = list(range(len(groups))); rng.shuffle(idx)
    for i, (t, fam, minf, m2) in enumerate(want):
        town = 'A' if i in (10,) else 'P'
        for gi in idx:
            g = groups[gi]
            if gi in seen or g['fam'] != fam or g['floors'] < minf or g['town'] != town or not g['use'].startswith('1'): continue
            f = facade(gi, None, 3.2)
            if not f or f[4]['c'] > 8 or not f[4]['n']: continue
            seen.add(gi); out.append(dict(t=t, x=f[0], z=f[1], yaw=f[2], g=gi, m2=m2, price=int(round(m2 * per[fam] / 500) * 500 / 10), street=f[4]['n'], year=g['year'], fam=fam, garage=int(t in ('duplex', 'house', 'flat4')), fl=0 if t in ('house', 'duplex', 'colony') else rng.randint(1, g['floors'] - 1))); break
    return out
