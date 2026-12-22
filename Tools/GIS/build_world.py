#!/usr/bin/env python3
"""Convert cached geographic sources into the game-ready world package.

Inputs  (Data/Geographic): osm_extract.json.gz, cadastre_buildings.json.gz, ortho/, dem5.npz, dem25.npz, ../Commercial/overture_places.json
Outputs (Data/Generated) : world.json.gz, dem.bin.gz, world_stats.json

World frame: right-handed, metres. +X east, +Y up, -Z north.
Projection : ETRS89 / UTM zone 30N (EPSG:25830). Origin: Fuente Agria.
"""
import argparse, collections, gzip, json, math, random, sys
from pathlib import Path

import numpy as np
from pyproj import Transformer
from scipy.ndimage import gaussian_filter
from shapely.geometry import LineString, Point, Polygon, MultiPolygon, box, MultiPoint
from shapely.ops import unary_union, polygonize
from shapely.strtree import STRtree
from shapely import contains_xy, prepare

sys.path.insert(0, str(Path(__file__).resolve().parent))
import architecture as arch
import grade, places

E0, N0 = 403713.0, 4282700.0            # world origin, EPSG:25830
INNER = (401000, 4279000, 409000, 4289500)   # 10 m terrain
OUTER = (398000, 4278000, 410000, 4290000)   # 25 m terrain
TO_UTM = Transformer.from_crs(4326, 25830, always_xy=True)
RNG = random.Random(7137700)

# class: (code, width per lane, default lanes two-way, default km/h, sidewalk)
ROADS = {
    'motorway': (0, 3.7, 2, 110, 0), 'motorway_link': (0, 4.2, 1, 60, 0),
    'trunk': (1, 3.6, 2, 80, 0), 'trunk_link': (1, 4.2, 1, 50, 0),
    'primary': (2, 3.5, 2, 50, 2.2), 'primary_link': (2, 4.0, 1, 40, 2),
    'secondary': (3, 3.4, 2, 50, 2.2), 'secondary_link': (3, 4.0, 1, 40, 2),
    'tertiary': (4, 3.4, 2, 50, 2.0), 'tertiary_link': (4, 4.0, 1, 40, 2),
    'unclassified': (5, 3.0, 2, 50, 0), 'residential': (6, 3.2, 2, 30, 1.8),
    'living_street': (7, 3.0, 2, 20, 1.5), 'service': (8, 2.6, 2, 20, 0),
    'track': (9, 1.7, 2, 30, 0),
}
FOOT = {'footway': 2.2, 'pedestrian': 5.0, 'path': 1.4, 'steps': 2.4, 'cycleway': 2.4}
FLAG_BRIDGE, FLAG_ROUNDABOUT, FLAG_TUNNEL, FLAG_URBAN = 1, 2, 4, 8

# land-cover classes shared with the runtime
DRY, FARM, OLIVE, URBAN, GRASS, INDUSTRY, SCRUB, ROCK, WATER, VINE, PLAZA, PITCH, PARKING, SAND = range(14)


def decode(c):
    a = np.array(c, dtype=np.int64).reshape(-1, 2).cumsum(0)
    x, y = TO_UTM.transform(a[:, 1] / 1e7, a[:, 0] / 1e7)
    return np.c_[x - E0, N0 - y], a


def poly(coords):
    if len(coords) < 4:
        return None
    p = Polygon(coords)
    if not p.is_valid:
        p = p.buffer(0)
    if isinstance(p, MultiPolygon):
        p = max(p.geoms, key=lambda g: g.area)
    return p if (not p.is_empty and p.area > 1) else None


def cover_class(t):
    lu, le, na, am = t.get('landuse'), t.get('leisure'), t.get('natural'), t.get('amenity')
    if am == 'fountain' and t.get('drinking_water') == 'yes': return PLAZA      # Fuente Agria: stone steps, not a pool
    if na == 'water' or am == 'fountain' or le == 'swimming_pool': return WATER
    if le == 'pitch': return PITCH
    if le == 'track': return SAND
    if le == 'playground': return SAND
    if am == 'parking': return PARKING
    if le in ('park', 'garden') or lu in ('grass', 'flowerbed', 'village_green', 'meadow') or na == 'grassland': return GRASS
    if t.get('highway') in ('pedestrian', 'footway') or t.get('place') == 'square': return PLAZA
    if lu == 'recreation_ground': return GRASS
    if lu in ('farmland', 'farmyard'): return FARM
    if lu == 'orchard': return OLIVE
    if lu == 'vineyard': return VINE
    if lu in ('industrial', 'retail', 'commercial', 'railway', 'brownfield', 'construction', 'garages'): return INDUSTRY
    if lu == 'residential': return URBAN
    if lu == 'forest' or na in ('wood', 'scrub', 'heath'): return SCRUB
    if na in ('bare_rock', 'scree') or lu == 'quarry': return ROCK
    if na == 'wetland': return GRASS
    return None


def num(v, d=None):
    try: return float(str(v).split(';')[0].replace(',', '.').replace('m', ''))
    except (TypeError, ValueError): return d


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--root', default=str(Path(__file__).resolve().parents[2]))
    root = Path(ap.parse_args().root); src, out = root / 'Data/Geographic', root / 'Data/Generated'
    out.mkdir(parents=True, exist_ok=True)
    osm = json.loads(gzip.open(src / 'osm_extract.json.gz').read())
    stats = collections.Counter()
    names, name_ix = [''], {'': 0}
    def nid(s):
        s = s or ''
        if s not in name_ix: name_ix[s] = len(names); names.append(s)
        return name_ix[s]

    # ---- terrain -------------------------------------------------------
    d5, d25 = np.load(src / 'dem5.npz'), np.load(src / 'dem25.npz')
    h5, h25 = gaussian_filter(d5['h'].astype(np.float64), 0.7), d25['h']
    def height(x, z):
        c = (x + E0 - INNER[0]) / 5 - .5; r = (INNER[3] - (N0 - z)) / 5 - .5
        c = min(max(c, 0), h5.shape[1] - 1.001); r = min(max(r, 0), h5.shape[0] - 1.001)
        i, j = int(r), int(c); fr, fc = r - i, c - j
        return float(h5[i, j]*(1-fr)*(1-fc) + h5[i, j+1]*(1-fr)*fc + h5[i+1, j]*fr*(1-fc) + h5[i+1, j+1]*fr*fc)

    # ---- collect features ----------------------------------------------
    raw_b, areas, walls, treerows, rails, streams = [], [], [], [], [], []
    ways = []
    for oid, t, c in osm['ways']:
        if len(c) < 4: continue
        xy, key = decode(c); closed = len(key) > 3 and tuple(key[0]) == tuple(key[-1])
        if 'building' in t and closed:
            p = poly(xy)
            if p is not None: raw_b.append((p, t, oid))
            continue
        hw = t.get('highway')
        if hw and not (closed and t.get('area') == 'yes'):
            ways.append((oid, t, xy, [tuple(k) for k in key])); continue
        if t.get('barrier') in ('wall', 'city_wall', 'retaining_wall', 'hedge', 'fence'):
            walls.append((xy, {'hedge': 1, 'fence': 2}.get(t['barrier'], 0)))
        if t.get('natural') == 'tree_row': treerows.append(xy); continue
        if t.get('railway') == 'rail': rails.append((xy, t)); continue
        if t.get('waterway') in ('river', 'stream', 'canal', 'drain'): streams.append((xy, 5 if t['waterway'] == 'river' else 2)); continue
        k = cover_class(t)
        if closed and k is not None:
            p = poly(xy)
            if p is not None: areas.append((k, p, t))
    for oid, t, members, missing in osm['rels']:
        lines_o = [LineString(decode(c)[0]) for r, c in members if r != 'inner' and len(c) >= 4]
        lines_i = [LineString(decode(c)[0]) for r, c in members if r == 'inner' and len(c) >= 4]
        if missing and 'building' not in t: stats['relations_clipped'] += 1
        for g in polygonize(unary_union(lines_o)) if lines_o else []:
            holes = [h for h in (polygonize(unary_union(lines_i)) if lines_i else []) if g.contains(h.representative_point())]
            p = Polygon(g.exterior, [h.exterior for h in holes])
            if not p.is_valid: p = p.buffer(0)
            if p.is_empty or p.area < 2 or isinstance(p, MultiPolygon): continue
            if 'building' in t: raw_b.append((p, t, -oid))
            else:
                k = cover_class(t)
                if k is not None: areas.append((k, p, t))

    # ---- buildings: cadastral massing, OpenStreetMap names -------------
    zones = []
    for oid, t, c in osm['ways']:
        if t.get('place') == 'neighbourhood' and 'Poblado' in t.get('name', ''): zones.append(('poblado', poly(decode(c)[0])))
    buildings = [dict(p=p, a=0) for i, f, bl, r in json.load(gzip.open(src / 'cadastre_buildings.json.gz'))['P'] if f for p in arch.polygons(r) if p.area > 3.5]

    # ---- road graph ----------------------------------------------------
    use = collections.Counter()
    for _, t, xy, keys in ways:
        if t['highway'] in ROADS or t['highway'] in FOOT:
            for k in keys: use[k] += 1
            use[keys[0]] += 1; use[keys[-1]] += 1
    btree = STRtree([b['p'] for b in buildings])
    towns = [p for k, p, t in areas if k == URBAN]
    node_ix, nodes, edges = {}, [], []
    def node(k, p):
        if k not in node_ix: node_ix[k] = len(nodes); nodes.append((p[0], p[1]))
        return node_ix[k]
    for oid, t, xy, keys in ways:
        hw = t['highway']; foot = hw in FOOT
        if hw not in ROADS and not foot: continue
        if t.get('access') in ('private', 'no') and hw == 'service': stats['private_service_skipped'] += 1; continue
        one = t.get('oneway') in ('yes', '1', 'true') or t.get('junction') == 'roundabout' or hw == 'motorway'
        rev = t.get('oneway') == '-1'
        if rev: xy, keys, one = xy[::-1], keys[::-1], True
        flags = (FLAG_BRIDGE if t.get('bridge') and t['bridge'] != 'no' else 0) | (FLAG_ROUNDABOUT if t.get('junction') == 'roundabout' else 0) | (FLAG_TUNNEL if t.get('tunnel') else 0)
        if foot: code, w, lanes, sp, sw = 10 + list(FOOT).index(hw), num(t.get('width'), FOOT[hw]), 0, 5, 0
        else:
            code, lw, dl, sp, sw = ROADS[hw]; lanes = int(num(t.get('lanes'), (dl if not one else (2 if code <= 1 and not hw.endswith('link') else 1))))
            w = max(lanes, 1) * lw + (1.2 if code <= 1 else 1.0 if lanes == 1 and code < 8 else 0.4)
            sp = num(t.get('maxspeed'), sp)
        s = 0
        for i in range(1, len(keys)):
            if use[keys[i]] > 1 or i == len(keys) - 1:
                seg = xy[s:i+1]; L = LineString(seg)
                if L.length > .3:
                    a, b = node(keys[s], xy[s]), node(keys[i], xy[i])
                    ww, ssw, urban, pk = w, sw, 0, 0
                    near = btree.query(L.buffer(14))
                    if len(near): urban = FLAG_URBAN
                    if not foot and code < 9 and len(near):
                        # Trim the carriageway where facades are closer than the nominal width.
                        inner = LineString([L.interpolate(.12, normalized=True), L.interpolate(.88, normalized=True)]) if L.length < 25 else L
                        dmin = min(buildings[q]['p'].distance(inner) for q in near)
                        if dmin > .8: ww = max(3.0, min(w, 2 * (dmin - .7)))
                        if code == 6 and dmin - 1.25 >= (w + 2.1) / 2 and not flags and L.length > 22: ww, pk = w + 2.1, 1   # kerbside parking lane
                        ssw = max(.7, min(max(sw, 1.4 if code >= 5 else sw), max(dmin - ww / 2, .7))) if sw or code in (5,) else sw
                    elif not foot and not len(near) and code >= 4: ssw = 0
                    if t.get('surface') in ('unpaved', 'gravel', 'dirt', 'ground', 'compacted', 'earth') and not foot: code = 9
                    edges.append(dict(a=a, b=b, c=code, w=round(ww, 2), sw=round(ssw, 2), o=int(one), n=nid(t.get('name') or t.get('ref')),
                                      v=int(sp), ln=lanes, pk=pk, f=flags | urban, p=seg, L=L, id=oid, t=t, i=len(edges)))
                s = i
    stats['road_edges'] = sum(e['c'] < 10 for e in edges); stats['foot_edges'] = sum(e['c'] >= 10 for e in edges); stats['nodes'] = len(nodes)
    stats['edges_with_kerb_parking'] = sum(e['pk'] for e in edges)
    stats['road_km'] = round(sum(e['L'].length for e in edges if e['c'] < 10) / 1000, 1)

    road_poly = [e['L'].buffer(e['w'] / 2 + .3, cap_style=1) for e in edges if e['c'] < 10]
    rtree = STRtree(road_poly)

    # ---- architecture, commerce and homes ------------------------------
    groups, parts, ptree, facade, brng = arch.build(root, [(p, t, i) for p, t, i in raw_b], edges, zones, E0, N0, stats)
    registry = places.merge(); shops = arch.businesses(groups, parts, ptree, facade, registry, stats); homes = arch.properties(groups, facade, brng); stats['homes_for_sale'] = len(homes)
    fam_count = collections.Counter(arch.FAMILY_NAMES[g['fam']] for g in groups); stats['families'] = dict(fam_count.most_common())
    LM_DOORS = {}
    for (px, pz), k in arch.LANDMARKS + [((0, 0), arch.LM_STATION)]:
        gi = next((i for i, g in enumerate(groups) if g['fam'] == k), None)
        if gi is None: continue
        hint = {arch.LM_AUDITORIUM: (-66, -458), arch.LM_TOWNHALL: (-330, 112), arch.LM_MUSEUM: (-300, 101), arch.LM_CULTURE: (-50, -532), arch.LM_BATHS: (12, 40), arch.LM_STATION: (-398, -398)}[k]; f = facade(gi, hint, 2.5)
        if f: LM_DOORS[k] = f
    TO = Transformer.from_crs(4326, 25830, always_xy=True); r1 = lambda v: round(float(v), 1)
    # Real names on real public buildings: exteriors only, except the few that lead to an invented interior.
    PUBK = {'police': 'police', 'hospital': 'health', 'clinic': 'health', 'school': 'school', 'kindergarten': 'school', 'childcare': 'school', 'library': 'culture', 'post_office': 'post', 'bus_station': 'transport', 'fire_station': 'fire', 'place_of_worship': 'church', 'cinema': 'culture', 'social_facility': 'social', 'conference_centre': 'culture', 'townhall': 'townhall', 'sports_centre': 'sport', 'sports_hall': 'sport', 'stadium': 'sport'}
    SHORT = [('Colegio de Educación Infantil y Primaria', 'CEIP'), ('Instituto de Educación Secundaria', 'IES'), ('Centro de Formación y Rehabilitación ', ''), ('Estación Municipal de Autobuses de Puertollano', 'Estación de Autobuses')]; pubs, done = [], set(fg for fg in LM_DOORS)
    pt2 = STRtree([q['p'] for q in parts]); etree_ = STRtree([e['L'] for e in edges]); lmg = {i for i, g in enumerate(groups) if g['fam'] >= 20}
    for kind_, items in (('node', osm['nodes']), ('way', osm['ways'])):
        for e in items:
            t = e[1]; k = PUBK.get(t.get('amenity') or t.get('leisure'))
            if not k or not t.get('name'): continue
            if kind_ == 'node': P = [TO.transform(e[3] / 1e7, e[2] / 1e7)]
            else: q = np.asarray(e[2], float).reshape(-1, 2).cumsum(0) / 1e7; P = [TO.transform(b, a) for a, b in q]
            shp = (Polygon([(x - E0, N0 - y) for x, y in P]).buffer(0) if len(P) > 3 else Point(P[0][0] - E0, N0 - P[0][1])); c = shp.centroid
            if abs(c.x) > 6000 or abs(c.y) > 8000: continue
            near = collections.Counter()
            for j in pt2.query(shp.buffer(12)): near[parts[j]['g']] += parts[j]['p'].intersection(shp.buffer(1)).area if len(P) > 3 else max(0, 12 - parts[j]['p'].distance(shp))
            gi = next((g for g, a in near.most_common(1) if a > 0), None)
            if gi is None or (gi, k) in done or gi in lmg: continue
            r = etree_.nearest(c); h = edges[r]['L'].interpolate(edges[r]['L'].project(c)); f = facade(gi, (h.x, h.y), 2.5)
            if not f:                                                  # set back behind a yard: the longest wall that faces the street and is not covered by another part
                best = None
                for pi in groups[gi]['parts']:
                    q = parts[pi]['p']; cs = list(q.exterior.coords)
                    for a, b in zip(cs, cs[1:]):
                        L = math.dist(a, b)
                        if L < 3: continue
                        mx, mz, nx, nz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[1] - a[1]) / L, -(b[0] - a[0]) / L
                        if q.contains(Point(mx + nx * .2, mz + nz * .2)): nx, nz = -nx, -nz
                        o = Point(mx + nx * 1.3, mz + nz * 1.3)
                        if any(parts[z]['p'].contains(o) for z in pt2.query(o)): continue
                        d = math.hypot(h.x - mx, h.y - mz); v = d - min(L, 12) * 1.2 - 6 * ((h.x - mx) * nx + (h.y - mz) * nz) / max(d, 1)
                        if best is None or v < best[0]: best = (v, mx, mz, math.atan2(nx, nz), L)
                f = best and best[1:]
            if not f or any(math.hypot(f[0] - b['x'], f[1] - b['z']) < 3.4 for b in shops): continue
            n = t['name']
            for a, b in SHORT: n = n.replace(a, b)
            if groups[gi]['fam'] in (arch.INDUSTRIAL, arch.RETAIL) and k not in ('sport', 'transport'):
                groups[gi]['fam'] = arch.PUBLIC
                for pi in groups[gi]['parts']: parts[pi]['fam'] = arch.PUBLIC
            done.add((gi, k)); pubs.append([k, r1(f[0]), r1(f[1]), round(f[2], 2), n.strip(), f'osm:{kind_}{e[0]}', r1(f[3])])
    stats['public_buildings_named'] = len(pubs)
    # Station platforms, open canopies and petrol-station forecourts.
    plats, roofs, ways_ = [], [], []
    for e in osm['ways']:
        t = e[1]
        if t.get('railway') == 'platform' or t.get('building') == 'roof' or t.get('amenity') == 'fuel':
            q = np.asarray(e[2], float).reshape(-1, 2).cumsum(0) / 1e7; P = [(x - E0, N0 - y) for x, y in (TO.transform(b, a) for a, b in q)]; ways_.append((t, P))
    for t, P in ways_:
        if t.get('railway') == 'platform': plats.append(P)
        elif t.get('building') == 'roof' and len(P) > 3: roofs.append((0, Polygon(P).buffer(0)))
    for t, P in ways_:
        if t.get('amenity') != 'fuel' or len(P) < 4: continue
        a = Polygon(P).buffer(0); own = [r for k, r in roofs if r.intersects(a) and r.area > 30]
        if own: roofs = [(1 if r is own[0] else k, r) for k, r in roofs]; continue
        box_ = np.array(a.minimum_rotated_rectangle.exterior.coords)[:4]; u = box_[1] - box_[0]; v = box_[2] - box_[1]; lu, lv = np.hypot(*u), np.hypot(*v)
        if lu < lv: u, v, lu, lv = v, u, lv, lu
        u, v = u / max(lu, 1e-6), v / max(lv, 1e-6); W_, D_ = min(16, lu * .7), min(9, lv * .7); best = None
        for r in range(0, 40, 3):
            for ang in range(0, 360, 30):
                c = np.array([a.centroid.x + r * math.cos(math.radians(ang)), a.centroid.y + r * math.sin(math.radians(ang))]); R = Polygon([c + u * W_ / 2 * i + v * D_ / 2 * j for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
                if R.within(a.buffer(3)) and not any(parts[j]['p'].intersects(R.buffer(1)) for j in pt2.query(R.buffer(1))) and not any(edges[j]['c'] < 8 and edges[j]['L'].distance(R) < edges[j]['w'] / 2 + .5 for j in etree_.query(R.buffer(7))): best = R; break
            if best is not None: break
        if best is not None: roofs.append((1, best))
    # The cadastre draws shelters over platforms and pumps as closed buildings. Turn those parts into open structures.
    def drop(j): parts[j]['p'] = Point(9e5 + j * 9, 9.4e5).buffer(2, 1)
    PL = [Polygon(P).buffer(0) if len(P) > 3 and math.dist(P[0], P[-1]) < .5 else LineString(P).buffer(2.4) for P in plats]; opened = 0
    for q in PL:
        for j in pt2.query(q):
            if parts[j]['p'].area > 8 and parts[j]['p'].intersection(q).area > .45 * parts[j]['p'].area: drop(j); opened += 1
    hosts = {b['g'] for b in shops}; keep_ = []; doorpts = MultiPoint([(b['x'], b['z']) for b in shops] + [(q[1], q[2]) for q in pubs])
    for k, r in roofs:
        ov = [j for j in pt2.query(r) if parts[j]['p'].area > 4 and parts[j]['p'].intersection(r).area > .35 * min(r.area, parts[j]['p'].area)]
        if any(parts[j]['g'] in hosts and len(groups[parts[j]['g']]['parts']) == 1 for j in ov): continue
        for j in ov:
            if parts[j]['p'].intersection(r).area > .5 * parts[j]['p'].area and parts[j]['p'].distance(doorpts) > 1.6: drop(j); opened += 1
        if any(parts[j]['p'].area < 8e3 and parts[j]['p'].centroid.x < 8e5 and parts[j]['p'].intersection(r).area > .5 * parts[j]['p'].area for j in ov): continue
        keep_.append((k, r))
    roofs = keep_; stats['closed_shelters_opened'] = opened
    stats['station_platforms'], stats['canopies'], stats['forecourts'] = len(plats), len(roofs), sum(k == 1 for k, r in roofs)
    buildings = parts
    btree = STRtree([b['p'] for b in buildings])
    # Mapped street centrelines often run closer to one facade than the other. Recentre narrow streets between the cadastral walls,
    # keep junction nodes fixed, and trim the carriageway to the space that is really there.
    moved = blocked = 0
    for e in edges:
        if not 2 <= e['c'] <= 8 or e['f'] & 5 or e['L'].length < 2: continue
        L, near = e['L'], [buildings[i]['p'] for i in btree.query(e['L'].buffer(7))]
        if not near: continue
        U = unary_union(near); n = max(3, int(L.length / 3)); S = np.linspace(0, L.length, n + 1); off = np.zeros(n + 1); P = []; N = []
        for i, q in enumerate(S):
            a, b = L.interpolate(max(q - .4, 0)), L.interpolate(min(q + .4, L.length)); dx, dy = b.x - a.x, b.y - a.y; k = math.hypot(dx, dy) or 1; nx, ny = -dy / k, dx / k; p = L.interpolate(q); P.append((p.x, p.y)); N.append((nx, ny)); D = []
            for sg in (1, -1):
                h = LineString([(p.x, p.y), (p.x + nx * sg * 7, p.y + ny * sg * 7)]).intersection(U); D.append(7.0 if h.is_empty else h.distance(p))
            if min(D) < 2.7 and max(D) < 7: off[i] = np.clip((D[0] - D[1]) / 2, -1.9, 1.9)
            elif min(D) < 2.2: off[i] = (2.4 - min(D)) * (1 if D[0] > D[1] else -1)
        if np.abs(off).max() > .25 and L.length >= 8 and not e['f'] & 2:
            k = np.ones(5) / 5; off = np.convolve(np.pad(off, 2, mode='edge'), k, 'valid') * np.minimum(1, np.minimum(S, L.length - S) / 4.5); q = [(p[0] + a[0] * o, p[1] + a[1] * o) for p, a, o in zip(P, N, off)]; g = LineString(q).simplify(.06); e['p'] = np.array(g.coords); e['L'] = g; moved += 1
        L = e['L']; inner = LineString([L.interpolate(.12, normalized=True), L.interpolate(.88, normalized=True)]) if 8 <= L.length < 25 else L; dm = min(p.distance(inner) for p in near)
        if dm < .3: blocked += 1
        if dm <= .8 and e['c'] >= 6: e['w'], e['pk'], e['sw'] = 2.8, 0, min(e['sw'], .3)
        if dm > .8 and 2 * (dm - .5) < e['w']: e['w'] = round(max(2.8, 2 * (dm - .5)), 2); e['pk'] = 0; e['sw'] = min(e['sw'], .6)
    # A few cadastral parts still straddle a public street (arches, stale footprints): open the passage in the part, not in the street.
    cut_parts = 0
    for e in edges:
        if not 2 <= e['c'] <= 7 or e['f'] & 5: continue
        lane = e['L'].buffer(1.35, cap_style=2)
        for i in btree.query(lane):
            q = buildings[i]['p']
            if not q.intersects(lane) or q.intersection(lane).area < .4: continue
            r = q.difference(lane); r = max(getattr(r, 'geoms', [r]), key=lambda g: g.area) if not r.is_empty else r
            if r.is_empty or r.geom_type != 'Polygon' or r.area < 4: r = Point(9e5 + i * 9, 9e5).buffer(2, 1)      # vanished: parked outside the map and dropped on export
            buildings[i]['p'] = r; cut_parts += 1
    parts = buildings = [b for b in buildings if b['p'].centroid.x < 8e5]
    stats['parts_opened_for_streets'] = cut_parts
    btree = STRtree([b['p'] for b in buildings])
    stats['streets_recentred'] = moved; stats['streets_still_blocked'] = blocked
    road_poly = [e['L'].buffer(e['w'] / 2 + .3, cap_style=1) for e in edges if e['c'] < 10]
    rtree = STRtree(road_poly)

    # ---- bridges, underpasses and rail profile --------------------------
    crossings, rail_prof = grade.build(edges, nodes, [(LineString(xy), t) for xy, t in rails if len(xy) > 1], height, stats)

    fine_blocks, decks, rwalls = grade.carve(edges, rail_prof, [(LineString(xy), t) for xy, t in rails if len(xy) > 1], crossings, np.round(h5 * 20) / 20, INNER[0] - E0, N0 - INNER[3], stats)

    # ---- land cover raster (10 m inner, 25 m outer) ---------------------
    def raster(x0, y0, x1, y1, cs):
        nc, nr = int((x1 - x0) / cs), int((y1 - y0) / cs); g = np.full((nr, nc), 255, np.uint8)
        X = x0 + (np.arange(nc) + .5) * cs - E0; Z = N0 - (y1 - (np.arange(nr) + .5) * cs)
        order = [FARM, SCRUB, OLIVE, VINE, ROCK, INDUSTRY, URBAN, GRASS, PITCH, PARKING, SAND, PLAZA, WATER]
        for k, p, t in sorted(areas, key=lambda a: (order.index(a[0]), -a[1].area)):
            bx0, bz0, bx1, bz1 = p.bounds; i0, i1 = np.searchsorted(X, [bx0, bx1]); j0, j1 = np.searchsorted(Z, [bz0, bz1])
            if i1 <= i0 or j1 <= j0: continue
            xx, zz = np.meshgrid(X[i0:i1], Z[j0:j1]); m = contains_xy(p, xx, zz); g[j0:j1, i0:i1][m] = k
        return g, X, Z
    c10, X10, Z10 = raster(*INNER, 10); c25, *_ = raster(*OUTER, 25)
    # Anything within reach of buildings is urban ground unless mapped otherwise.
    dens = np.zeros(c10.shape, np.float32)
    for b in buildings:
        q = b['p'].centroid; j = int((q.x - X10[0]) / 10 + .5); i = int((q.y - Z10[0]) / 10 + .5)
        if 0 <= i < dens.shape[0] and 0 <= j < dens.shape[1]: dens[i, j] += b['p'].area
    dens = gaussian_filter(dens, 2.6)
    c10[(c10 == 255) & (dens > 7)] = URBAN
    c10[(c10 == URBAN) & (dens < 3)] = DRY                       # zoned but still unbuilt plots
    # Steep, unmapped ground around Santa Ana reads as scrub; the rest as dry pasture.
    gy, gx = np.gradient(h5.reshape(1050, 2, 800, 2).mean((1, 3)), 10); sl = np.hypot(gx, gy)
    c10[(c10 == 255) & (sl > .16)] = SCRUB; c10[c10 == 255] = DRY
    gy, gx = np.gradient(h25, 25); c25[(c25 == 255) & (np.hypot(gx, gy) > .16)] = SCRUB; c25[c25 == 255] = DRY

    # ---- vegetation ----------------------------------------------------
    trees = []                               # x, z, kind (0 plane, 1 olive, 2 pine, 3 shrub, 4 cypress)
    def free(x, z, r=1.2):
        q = Point(x, z).buffer(r)
        return not any(road_poly[i].intersects(q) for i in rtree.query(q)) and not any(buildings[i]['p'].intersects(q) for i in btree.query(q))
    for oid, t, la, lo in osm['nodes']:
        if t.get('natural') == 'tree':
            x, y = TO_UTM.transform(lo / 1e7, la / 1e7); trees.append((x - E0, N0 - y, 0)); stats['trees_osm'] += 1
    for xy in treerows:
        L = LineString(xy); s = 0
        while s < L.length: q = L.interpolate(s); trees.append((q.x, q.y, 0)); s += 6.5; stats['trees_osm_rows'] += 1
    for k, p, t in areas:
        x0, z0, x1, z1 = p.bounds
        if k == OLIVE:
            step = 9; prepare(p); xs, zs = np.arange(x0, x1, step), np.arange(z0, z1, step); xx, zz = np.meshgrid(xs, zs); m = contains_xy(p, xx, zz)
            pts = [(a + RNG.uniform(-.6, .6), b + RNG.uniform(-.6, .6)) for a, b in zip(xx[m], zz[m])]
            if len(pts) > 1600: pts = [q for q in pts if RNG.random() < 1600 / len(pts)]
            trees += [(a, b, 1) for a, b in pts]
        elif k == GRASS and t.get('leisure') == 'park' or k == SCRUB and p.area < 3e6:
            park = k == GRASS; n = int(min(p.area / (110 if park else 260), 400 if park else 2500)); prepare(p)
            for _ in range(n):
                a, b = RNG.uniform(x0, x1), RNG.uniform(z0, z1)
                if contains_xy(p, a, b) and (not park or free(a, b)): trees.append((a, b, RNG.choice([0, 0, 2, 4]) if park else RNG.choice([1, 2, 3, 3, 3])))
    for k, p, t in areas:                                     # palms documented in photographs of the Paseo
        if 'Paseo de San Gregor' in t.get('name', ''):
            x0, z0, x1, z1 = p.bounds; prepare(p)
            for _ in range(int(p.area / 260)):
                a, b = RNG.uniform(x0, x1), RNG.uniform(z0, z1)
                if contains_xy(p, a, b) and free(a, b, 1.4) and math.hypot(a, b) > 8: trees.append((a, b, 5))
    # Holm-oak and shrub scatter over unmapped dry land and slopes.
    for i in range(0, c10.shape[0], 3):
        for j in range(0, c10.shape[1], 3):
            k = c10[i, j]
            if (k == SCRUB and RNG.random() < .5) or (k == DRY and RNG.random() < .035):
                a, b = X10[j] + RNG.uniform(-14, 14), Z10[i] + RNG.uniform(-14, 14)
                if free(a, b, 2): trees.append((a, b, 3 if RNG.random() < .72 else 1))
    trees = [t for t in trees if INNER[0] - E0 < t[0] < INNER[2] - E0 and N0 - INNER[3] < t[1] < N0 - INNER[1]]
    # Mapped tree rows and walls sometimes cross a carriageway; keep every drivable lane clear.
    def on_road(x, z, r=.45):
        q = Point(x, z).buffer(r)
        return any(road_poly[i].intersects(q) for i in rtree.query(q))
    n0 = len(trees); trees = [t for t in trees if not on_road(t[0], t[1])]; stats['trees_removed_from_roads'] = n0 - len(trees)
    cut = []
    for xy, k in walls:
        g = LineString(xy); hit = [road_poly[i] for i in rtree.query(g) if road_poly[i].intersects(g)]
        if hit: g = g.difference(unary_union(hit)); stats['walls_cut_at_roads'] += 1
        cut += [(np.array(q.coords), k) for q in getattr(g, 'geoms', [g]) if not q.is_empty and q.length > .4]
    walls = cut
    stats['trees_total'] = len(trees)

    # ---- street furniture ----------------------------------------------
    lamps = []
    for e in edges:
        if e['c'] > 7 or not e['f'] & FLAG_URBAN or e['f'] & 5 or e['L'].length < 14: continue
        L, s, sd = e['L'], 9.0, 1
        while s < L.length - 5:
            q, r = L.interpolate(s), L.interpolate(s + .5); dx, dy = r.x - q.x, r.y - q.y; n = math.hypot(dx, dy) or 1; o = (e['w'] / 2 + .45) * sd
            a, b = q.x - dy / n * o, q.y + dx / n * o; pt = Point(a, b)
            if not any(buildings[i]['p'].contains(pt) for i in btree.query(pt)) and not any(road_poly[i].contains(pt) for i in rtree.query(pt)):
                lamps.append((a, b, math.atan2((dy / n) * sd, -(dx / n) * sd)))      # yaw towards the carriageway
            sd = -sd; s += 27
    stats['lamps_procedural'] = len(lamps)
    line_tree = STRtree([e['L'] for e in edges if e['c'] < 9]); road_e = [e for e in edges if e['c'] < 9]
    props, pois = [], []                     # props: x, z, yaw, kind
    KIND = {'bench': 0, 'waste_basket': 1, 'bus_stop': 2, 'signal': 3, 'crossing': 4, 'chimney': 5, 'kiosk': 6, 'cooling': 7, 'castillete': 8, 'wagon': 9, 'loco': 10, 'stop': 11, 'yield': 12, 'fountain': 13, 'watertower': 14, 'memorial': 15}
    for oid, t, la, lo in osm['nodes']:
        x, y = TO_UTM.transform(lo / 1e7, la / 1e7); x, z = x - E0, N0 - y; k = None; nm = t.get('name', '')
        if t.get('highway') == 'crossing' or t.get('highway') == 'traffic_signals': k = 'signal' if t['highway'] == 'traffic_signals' or t.get('crossing') == 'traffic_signals' else 'crossing'
        elif t.get('highway') == 'bus_stop': k = 'bus_stop'
        elif t.get('highway') == 'stop': k = 'stop'
        elif t.get('highway') == 'give_way': k = 'yield'
        elif t.get('amenity') in ('bench', 'waste_basket'): k = t['amenity']
        elif t.get('amenity') == 'fountain' : k = 'fountain'
        elif t.get('shop') == 'kiosk': k = 'kiosk'
        elif t.get('man_made') == 'chimney': k = 'chimney'
        elif t.get('man_made') == 'water_tower': k = 'watertower'
        elif 'Torre de Refrig' in nm: k = 'cooling'
        elif 'astillete' in nm: k = 'castillete'
        elif 'agoneta' in nm: k = 'wagon'
        elif 'Locomotora' in nm: k = 'loco'
        elif t.get('historic') in ('memorial', 'monument') and nm and nm != 'El Minero': k = 'memorial'
        if k:
            yaw, wd = RNG.uniform(0, 6.28), 6
            pt = Point(x, z); i = line_tree.nearest(pt)
            if i is not None:
                e = road_e[i]; L = e['L']; s = L.project(pt)
                if pt.distance(L) < 25: q, r = L.interpolate(max(s - .5, 0)), L.interpolate(min(s + .5, L.length)); yaw = math.atan2(r.x - q.x, r.y - q.y); wd = e['w']
            props.append((x, z, yaw, KIND[k], wd)); stats['prop_' + k] += 1
        if nm and any(t.get(q) for q in ('shop', 'amenity', 'tourism', 'historic', 'railway', 'office', 'leisure')) or t.get('place') in ('town', 'village', 'neighbourhood'):
            kind = next((q for q in ('historic', 'railway', 'tourism', 'place', 'leisure', 'amenity', 'shop', 'office') if t.get(q)), 'poi'); pois.append((nm, x, z, kind + '=' + t.get(kind, '')))
    for oid, t, c in osm['ways']:
        if t.get('name') and any(t.get(q) for q in ('leisure', 'amenity', 'tourism', 'historic', 'place', 'shop')) or t.get('landuse') == 'industrial' and t.get('name'):
            xy, _ = decode(c); q = LineString(xy).centroid if len(xy) > 1 else Point(xy[0]); kind = next((q2 for q2 in ('historic', 'tourism', 'place', 'leisure', 'amenity', 'shop', 'landuse') if t.get(q2)), 'poi')
            pois.append((t['name'], q.x, q.y, kind + '=' + t.get(kind, '')))

    # ---- serialise -----------------------------------------------------
    def d(pts):                               # centimetre deltas
        a = np.round(np.asarray(pts) * 100).astype(int); q = np.vstack([a[:1], np.diff(a, axis=0)]); return q.reshape(-1).tolist()
    r1 = lambda v: round(float(v), 1)
    def ring_out(r): return list(r.simplify(.08).coords)[:-1]
    world = dict(
        meta=dict(title='Puertollano', crs='EPSG:25830', origin=[E0, N0], osm_date=osm['date'], inner=INNER, outer=OUTER,
                  attribution=['© OpenStreetMap contributors, ODbL 1.0', 'MDT05/MDT25 and PNOA CC BY 4.0 scne.es (Instituto Geográfico Nacional)', 'Dirección General del Catastro']),
        names=names, nodes=[[r1(a), r1(b)] for a, b in nodes],
        edges=[[e['a'], e['b'], e['c'], e['w'], e['sw'], e['o'], e['n'], e['v'], e['ln'], e['f'], e['pk'], d(e['p'])] for e in edges],
        groups=[[g['fam'], g['year'], g['dwell'], g['units'], g['com'], nid(g['name']), g['floors'], g['fid']] for g in groups],
        buildings=[[int(round(q['h'] * 10)), q['f'], q['fam'], q['g'], q['roof'], q['tile'], d(ring_out(q['p'].exterior))] + [d(ring_out(h)) for h in q['p'].interiors if Polygon(h).area > 3] for q in parts],
        shops=[[b['k'], r1(b['x']), r1(b['z']), round(b['yaw'], 2), b['n'], b['src'], b['g'], b['o'][0], b['o'][1], r1(b['L']), b['sub'], int(b['st'] == 'verified')] for b in shops],
        homes=[[h['t'], r1(h['x']), r1(h['z']), round(h['yaw'], 2), h['g'], h['m2'], h['price'], names[h['street']], h['year'], h['fam'], h['garage'], h['fl']] for h in homes],
        plats=[d(P) for P in plats], roofs=[[k, d(list(r.exterior.coords)[:-1])] for k, r in roofs], pubs=pubs, lmdoors=[[k, r1(f[0]), r1(f[1]), round(f[2], 2)] for k, f in LM_DOORS.items()],
        areas=[[k, d(list(p.simplify(.2).exterior.coords)[:-1])] for k, p, t in sorted(areas, key=lambda a: -a[1].area) if k in (GRASS, PLAZA, PITCH, PARKING, SAND, WATER) and p.area < 4e5],
        walls=[[k, d(LineString(xy).simplify(.1).coords)] for xy, k in walls], rails=[[[int(round(v * 100)) for v in q[0]]] + [[int(round(v * 100)) for v in b - a] for a, b in zip(q[:-1], q[1:])] for q in rail_prof],
        railt=[(1 if t.get('electrified') in ('contact_line', 'yes') else 0) | (8 if t.get('highspeed') == 'yes' else 0) for xy, t in rails if len(xy) > 1],
        grade=[[e['i'], [int(round(v * 100)) for v in e['z']]] for e in edges if 'z' in e],
        cross=[[x['kind'], x['e'], r1(x['s']), r1(x['p'][0]), r1(x['p'][1]), round(x.get('ry', x.get('y', 0)), 2), round(x.get('y', 0), 2), round(x.get('ly', 0), 2), r1(x['half']), x.get('r', -1), x.get('low', -1)] for x in crossings], decks=[[int(k == 'rail'), i, r1(a), r1(b)] for k, i, a, b in decks], rwalls=[[int(f) * 100] + [int(round(v * 100)) for q in w for v in q] for f, w in rwalls], streams=[[w, d(xy)] for xy, w in streams],
        trees=[v for t in trees for v in (int(t[0]*10), int(t[1]*10), t[2])], lamps=[v for t in lamps for v in (int(t[0]*10), int(t[1]*10), int(t[2]*100))],
        props=[[r1(x), r1(z), round(y, 2), k, r1(w)] for x, z, y, k, w in props], pois=[[n, r1(x), r1(z), k] for n, x, z, k in pois])
    for q in registry: q['street'] = names[q['street']] if isinstance(q.get('street'), int) else ''
    (out / 'business_registry.json').write_text(json.dumps([{k: q.get(k) for k in ('name', 'kind', 'cat', 'status', 'placed', 'why', 'addr', 'street', 'x', 'z', 'dx', 'res', 'src', 'date', 'named', 'shop', 'g')} for q in registry], ensure_ascii=False, indent=0))
    raw = json.dumps(world, ensure_ascii=False, separators=(',', ':')).encode(); (out / 'world.json.gz').write_bytes(gzip.compress(raw, 9, mtime=0))
    def pack(h):
        a = np.round(h * 20).astype(np.int32); q = np.diff(a, axis=1, prepend=0).astype(np.int16).view(np.uint16).reshape(-1); return (q & 255).astype(np.uint8).tobytes() + (q >> 8).astype(np.uint8).tobytes()
    blob = pack(h5) + pack(h25) + c10.tobytes() + c25.tobytes() + np.array([len(fine_blocks)], np.int32).tobytes() + np.array(list(fine_blocks), np.int16).tobytes() + b''.join(np.diff(w, axis=1, prepend=0).astype(np.int16).tobytes() for w in fine_blocks.values()); (out / 'dem.bin.gz').write_bytes(gzip.compress(blob, 9, mtime=0))
    stats['building_parts'] = len(parts); stats['buildings_total'] = len(groups); stats['areas'] = len(world['areas']); stats['pois'] = len(pois); stats['walls'] = len(walls)
    stats['terrain_min_m'], stats['terrain_max_m'] = round(float(h25.min()), 1), round(float(h25.max()), 1)
    (out / 'world_stats.json').write_text(json.dumps(dict(sorted(stats.items())), indent=1, ensure_ascii=False))
    print(json.dumps(stats, ensure_ascii=False)); print('world', len(raw), (out / 'world.json.gz').stat().st_size, 'dem', (out / 'dem.bin.gz').stat().st_size)


def re_first(v):
    return v.split(';')[0]


if __name__ == '__main__':
    main()
