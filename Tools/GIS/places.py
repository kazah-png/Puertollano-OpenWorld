#!/usr/bin/env python3
"""Merge OpenStreetMap and Overture places into one business registry and grade the evidence for each entry.

status  verified   two independent sources agree on name and place, or the published address geocodes to the published point (80 m)
        single     one source with a street-level position
        unverified name known, position not trustworthy; kept in the registry, never placed in the world
"""
import difflib, gzip, json, math, re, unicodedata
from pathlib import Path
from pyproj import Transformer
root = Path(__file__).resolve().parents[2]; TO = Transformer.from_crs(4326, 25830, always_xy=True); E0, N0 = 403713.0, 4282700.0
OSM = {'restaurant': 'restaurant', 'fast_food': 'restaurant', 'bar': 'bar', 'pub': 'bar', 'cafe': 'bar', 'nightclub': 'bar', 'ice_cream': 'bakery', 'pharmacy': 'pharmacy', 'bank': 'bank', 'supermarket': 'super', 'convenience': 'super', 'greengrocer': 'super', 'frozen_food': 'super', 'butcher': 'super', 'wholesale': 'super', 'bakery': 'bakery', 'pastry': 'bakery', 'clothes': 'clothes', 'fabric': 'clothes', 'sports': 'clothes', 'shoes': 'clothes', 'variety_store': 'bazaar', 'toys': 'bazaar', 'electronics': 'electronics', 'telecommunication': 'electronics', 'mobile_phone': 'electronics', 'video_games': 'electronics', 'optician': 'optician', 'hearing_aids': 'optician', 'books': 'books', 'kiosk': 'kiosk', 'tobacco': 'books', 'lottery': 'books', 'hairdresser': 'hair', 'furniture': 'furniture', 'hardware': 'hardware', 'trade': 'hardware', 'car_repair': 'garage', 'car_parts': 'garage', 'tyres': 'garage', 'motorcycle_repair': 'garage', 'repair': 'garage', 'car': 'dealer', 'travel_agency': 'agency', 'insurance': 'agency', 'jewelry': 'jewelry', 'hotel': 'hotel', 'fuel': 'fuel', 'florist': 'florist', 'fitness_centre': 'gym', 'marketplace': 'super'}
LABEL = {'bar': 'Bar', 'restaurant': 'Restaurante', 'pharmacy': 'Farmacia', 'bank': 'Banco', 'super': 'Alimentación', 'bakery': 'Panadería', 'kiosk': 'Quiosco', 'garage': 'Taller', 'books': 'Lotería y prensa', 'fuel': 'Gasolinera', 'electronics': 'Electrónica', 'clothes': 'Moda', 'hair': 'Peluquería', 'dealer': 'Concesionario', 'hardware': 'Suministros', 'hotel': 'Hotel', 'bazaar': 'Bazar', 'optician': 'Óptica', 'furniture': 'Muebles', 'agency': 'Agencia', 'jewelry': 'Joyería'}
STOP = set('bar cafe cafeteria restaurante hotel farmacia tienda puertollano argamasilla calatrava de del la el los las y sl s l cb c b en taller talleres supermercado supermercados'.split())
# Overture categories mislabel some records: names win over categories.
FIX = [(r'joyer', 'jewelry'), (r'farmacia', 'pharmacy'), (r'peluquer|barber', 'hair'), (r'ferreter', 'hardware'), (r'zapater|calzados', 'clothes'), (r'\bbar\b|taberna|cervecer|cafeter', 'bar'), (r'mes[oó]n|restaurante|asador|pizzer|kebab', 'restaurant'), (r'mercadona|carrefour|\blidl\b|\bdia\b|family cash|supermercado|fruter|carnicer|pescader', 'super'), (r'panader|pasteler|churrer|confiter', 'bakery'), (r'taller|neum[aá]ticos', 'garage'), (r'muebles|colchon', 'furniture'), (r'[oó]ptica|opticalia', 'optician'), (r'bazar', 'bazaar'), (r'florist|flores', 'florist'), (r'librer|papeler|estanco', 'books'), (r'\bbbva\b|santander|caixabank|unicaja|eurocaja|globalcaja', 'bank')]
BAD = re.compile(r'indomables|h[ií]pico|rehab|construcc|asociaci|federaci|punto de recarga|cajero|\bs\.?l\.?u?\.?$|\bc\.? ?b\.?$|recinto|parking|escuela|colegio|hermandad|cofrad|murió|\bmurio\b', re.I)
norm = lambda s: re.sub(r'[^a-z0-9]+', ' ', unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode()).strip()
core = lambda s: ' '.join(w for w in norm(s).split() if w not in STOP) or norm(s)
def alike(a, b):
    a, b = core(a), core(b)
    return a == b or (len(a) > 4 and len(b) > 4 and (a in b or b in a)) or difflib.SequenceMatcher(None, a, b).ratio() > .8
def local(lon, lat): x, y = TO.transform(lon, lat); return x - E0, N0 - y


FIRST = set('antonio jose manuel francisco juan pedro luis felix angel miguel rafael fernando carlos javier maria carmen ana isabel rosa vidal alfonso eduardo ramon jesus enrique vicente pablo santiago andres julian emilio julio mariano'.split())
def tidy(p):
    """Trade names stay as published. A bare personal name is replaced by the category, because the game does not name private people."""
    n = p['name']; w = norm(n).split()
    if w and w[0] in FIRST and 2 <= len(w) <= 4 and not re.search(r'bar|taller|moda|calzad|casa|mueble', n, re.I) or re.search(r', ?[A-Z]\.( ?[A-Z]\.?)?$', n): p['anon'] = True; return LABEL.get(p['kind'], 'Comercio')
    n = re.sub(r'\s*\|.*$', '', n); n = re.sub(r'\s+-\s+.*$', '', n) if len(n) > 30 else n
    return n.title() if n.islower() or (n.isupper() and len(n) > 6) else n


def merge():
    osm = json.loads(gzip.open(root / 'Data/Geographic/osm_extract.json.gz').read()); ov = json.loads((root / 'Data/Commercial/overture_places.json').read_text()); L = []
    for k, items in (('node', osm['nodes']), ('way', osm['ways'])):
        for e in items:
            t = e[1]; v = t.get('shop') or t.get('amenity') or t.get('leisure') or t.get('office') or (t.get('tourism') if t.get('tourism') == 'hotel' else None); kind = OSM.get(v)
            if not kind: continue
            if k == 'node': lat, lon = e[2] / 1e7, e[3] / 1e7
            else:
                a, b, X, Y = 0, 0, [], []
                for i in range(0, len(e[2]), 2): a += e[2][i]; b += e[2][i + 1]; X.append(a); Y.append(b)
                lat, lon = sum(X) / len(X) / 1e7, sum(Y) / len(Y) / 1e7
            x, z = local(lon, lat); L.append(dict(name=t.get('name') or '', kind=kind, x=x, z=z, addr=' '.join(filter(None, [t.get('addr:street'), t.get('addr:housenumber')])), src=[f'osm:{k}{e[0]}'], date=osm['date'][:10], building=k == 'way' and 'building' in t, pos='osm', cat=v))
    L = [p for i, p in enumerate(L) if not any(q is not p and p['name'] and alike(p['name'], q['name']) and q['kind'] == p['kind'] and math.hypot(p['x'] - q['x'], p['z'] - q['z']) < 35 for q in L[:i])]
    for o in ov['places']:
        n = re.sub(r'\s+', ' ', o['name']).strip(' ,.-'); n = re.sub(r'\s*[-,]?\s*\(?Puertollano\)?$', '', n) if len(core(n).split()) else n; kind = next((k for r, k in FIX if re.search(r, n, re.I)), o['kind'])
        if BAD.search(n) or len(n) < 3 or len(n) > 46: continue
        x, z = local(o['lon'], o['lat']); g = o.get('geo'); gp = None; st = 'unverified'
        if g and (len(g) < 6 or g[5] not in ('Puertollano', 'Argamasilla de Calatrava') or math.hypot(local(g[3], g[2])[0] - x, local(g[3], g[2])[1] - z) > 400): g = None      # the geocoder answered with another town or street
        if g and g[0] == 'portal' and g[4]:
            gp = local(g[3], g[2]); d = math.hypot(gp[0] - x, gp[1] - z); st = 'verified' if d < 80 else 'single' if o['conf'] >= .6 else 'unverified'
        elif o['conf'] >= .9 and o['src'] in ('AllThePlaces', 'Uberall', 'PinMeTo'): st = 'single'
        m = next((q for q in L if q['name'] and alike(q['name'], n) and math.hypot(q['x'] - (gp or (x, z))[0], q['z'] - (gp or (x, z))[1]) < (150 if q['src'][0].startswith('osm') else 60)), None)
        if m:
            m['src'].append('overture:' + o['id']); m['status'] = 'verified'; m['addr'] = m['addr'] or (g[1] if gp else o['addr']); continue
        q = gp or (x, z); L.append(dict(name=n, kind=kind, x=q[0], z=q[1], addr=g[1] if gp else o['addr'], src=['overture:' + o['id']] + (['cartociudad'] if gp else []), date=ov['retrieved'], building=False, pos='portal' if gp else 'point', status=st, cat=o['cat'], conf=o['conf']))
    # The same supermarket mapped once as a node and once as a building, or once per entrance, is one shop.
    order = {'verified': 0, 'single': 1, 'unverified': 2}; L.sort(key=lambda p: (order[p.get('status', 'single')], -p['building'], -len(p['src']))); keep = []
    for p in L:
        r = 140 if p['kind'] == 'super' else 45; q = next((q for q in keep if p['name'] and q['name'] and alike(q['name'], p['name']) and q['kind'] == p['kind'] and p['kind'] != 'pharmacy' and math.hypot(p['x'] - q['x'], p['z'] - q['z']) < r), None)
        if q: q['src'] += [s for s in p['src'] if s not in q['src']]; q['addr'] = q['addr'] or p['addr']
        else: keep.append(p)
    L = keep
    for p in L: p.setdefault('status', 'single'); p['named'] = bool(p['name']); p['name'] = p['name'] or LABEL.get(p['kind'], 'Comercio'); p['name'] = tidy(p); p['x'], p['z'] = round(p['x'], 1), round(p['z'], 1)
    return L


if __name__ == '__main__':
    from collections import Counter
    L = merge(); print(len(L), Counter(p['status'] for p in L), Counter((p['kind'], p['status']) for p in L).most_common(60)); [print(p['status'][:6], p['kind'], '|', p['name'], '|', p['addr'], p['x'], p['z'], p['pos'], len(p['src'])) for p in L if p['z'] < -3700 or p['kind'] == 'super' or re.search('Pilanc|Viena|Canela', p['name'])]
