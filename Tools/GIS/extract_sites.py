"""Places that the general pipeline treats as anonymous shapes: fountains, bus stops, pitches, gardens, playgrounds, public compounds and mapped signs.

Input:  Data/Geographic/osm_extract.json.gz (OpenStreetMap, ODbL)
Output: Data/Generated/sites.json, read by the game when it starts. Metres, +X east, -Z north, same frame as the world package.
Usage:  python Tools/GIS/extract_sites.py
"""
import gzip, json, os
from pyproj import Transformer
HERE = os.path.join(os.path.dirname(__file__), '..', '..'); E0, N0 = 403713, 4282700; TR = Transformer.from_crs(4326, 25830, always_xy=True)
src = json.load(gzip.open(os.path.join(HERE, 'Data/Geographic/osm_extract.json.gz')))

def pts(a):
    la, lo, out = a[0], a[1], [(a[0], a[1])]
    for i in range(2, len(a), 2): la += a[i]; lo += a[i + 1]; out.append((la, lo))
    r = []
    for la, lo in out: x, y = TR.transform(lo / 1e7, la / 1e7); r += [round(x - E0, 1), round(N0 - y, 1)]
    return r

items = [('w' + str(w[0]), w[1], w[2]) for w in src['ways']] + [('n' + str(n[0]), n[1], [n[2], n[3]]) for n in src['nodes']] + [('r' + str(r[0]), r[1], r[2][0][1]) for r in src['rels'] if r[2]]
S = dict(date=src['date'], source='OpenStreetMap contributors, ODbL', fountains=[], stops=[], pitches=[], gardens=[], playgrounds=[], parks=[], sites=[], signs=[], pools=[], rings=[])
for oid, t, g in items:
    p = pts(g); ring = len(p) > 6; n = t.get('name', '')
    if t.get('amenity') == 'fountain' or 'fuente' in n.lower() and (t.get('natural') == 'water' or t.get('historic')): S['fountains'].append(dict(id=oid, name=n, p=p, jet=t.get('fountain') == 'jet_water', drink=t.get('drinking_water') == 'yes'))
    elif t.get('natural') == 'water' and ring and max(p[::2]) - min(p[::2]) < 40: S['fountains'].append(dict(id=oid, name=n, p=p, pond=True))
    if n and (t.get('highway') == 'bus_stop' or t.get('public_transport') in ('platform', 'stop_position')) and t.get('bus', 'yes') == 'yes': S['stops'].append(dict(id=oid, name=n, x=p[0], z=p[1], road=t.get('public_transport') == 'stop_position', ref=t.get('ref', ''), shelter=t.get('shelter') == 'yes', bench=t.get('bench') == 'yes'))
    if t.get('leisure') == 'pitch' and ring: S['pitches'].append(dict(id=oid, sport=t.get('sport', ''), surface=t.get('surface', ''), p=p))
    if t.get('leisure') == 'garden' and ring: S['gardens'].append(dict(id=oid, p=p))
    if t.get('leisure') == 'playground' and ring: S['playgrounds'].append(dict(id=oid, p=p))
    if t.get('leisure') == 'park' and ring: S['parks'].append(dict(id=oid, name=n, p=p))
    if t.get('leisure') == 'swimming_pool' and ring: S['pools'].append(dict(id=oid, p=p))
    k = 'hospital' if t.get('amenity') == 'hospital' or t.get('building') == 'hospital' else 'fire' if t.get('amenity') == 'fire_station' else 'police' if t.get('amenity') == 'police' else 'stadium' if t.get('leisure') == 'stadium' else 'sports' if t.get('leisure') in ('sports_centre', 'sports_hall') and t.get('building') else 'church' if t.get('amenity') == 'place_of_worship' and n else None
    if k and ring: S['sites'].append(dict(id=oid, k=k, name=n, b=bool(t.get('building')), lv=t.get('building:levels', ''), p=p))
    if t.get('traffic_sign'): S['signs'].append(dict(id=oid, sign=t['traffic_sign'], x=p[0], z=p[1]))
json.dump(S, open(os.path.join(HERE, 'Data/Generated/sites.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print({k: len(v) for k, v in S.items() if isinstance(v, list)}, os.path.getsize(os.path.join(HERE, 'Data/Generated/sites.json')))
