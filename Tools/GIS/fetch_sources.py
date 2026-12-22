#!/usr/bin/env python3
"""Download the geographic sources into Data/Geographic. Needs network access to openstreetmap.org and servicios.idee.es.

The committed cache was acquired with these same requests. Run this only to refresh it: the OSM API is a shared
service, so requests are few, sequential and paced.
"""
import gzip, json, re, time, urllib.error, urllib.request
from datetime import datetime, timezone
from pathlib import Path
import numpy as np
OUT = Path(__file__).resolve().parents[2] / 'Data/Geographic'; OUT.mkdir(parents=True, exist_ok=True)
UA = {'User-Agent': 'Puertollano-OpenWorld world pipeline (github.com/kazah-png/Puertollano-OpenWorld)'}
BOXES = [(-4.150, 38.655, -4.1125, 38.6825), (-4.1125, 38.655, -4.075, 38.6825), (-4.150, 38.6825, -4.1125, 38.710), (-4.1125, 38.6825, -4.075, 38.710), (-4.075, 38.655, -4.040, 38.710), (-4.150, 38.710, -4.095, 38.750), (-4.095, 38.710, -4.040, 38.750)]
DROP = re.compile(r'^(source|note|fixme|ref:|catastro|addr:(country|postcode|city|state|province|housenumber|street)|created_by|import|website|phone|contact|email|opening_hours|wikidata|wikipedia|description|survey|start_date|fax|operator:|url|check_date|mapillary|image|inscription)', re.I)
def get(url): return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180).read()
def osm():
    E = {}
    def tile(b, depth=0):
        try: data = json.loads(get('https://api.openstreetmap.org/api/0.6/map.json?bbox=' + ','.join(f'{v:.5f}' for v in b)))
        except urllib.error.HTTPError as err:
            if err.code != 400 or depth > 4: raise
            mx, my = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2       # over the 50,000 node limit: split the longer side
            for q in ([(b[0], b[1], mx, b[3]), (mx, b[1], b[2], b[3])] if (b[2] - b[0]) * .78 > b[3] - b[1] else [(b[0], b[1], b[2], my), (b[0], my, b[2], b[3])]): tile(q, depth + 1)
            return
        for e in data['elements']: E[e['type'][0] + str(e['id'])] = e
        time.sleep(1.5)
    for b in BOXES: tile(b)
    tags = lambda t: {k: v for k, v in t.items() if not DROP.match(k)}; pt = lambda n: (round(E[n]['lat'] * 1e7), round(E[n]['lon'] * 1e7))
    def enc(ns):
        o, a = [], (0, 0)
        for n in ns:
            if f'n{n}' in E: p = pt(f'n{n}'); o += [p[0] - a[0], p[1] - a[1]]; a = p
        return o
    ways, nodes, rels = [], [], []
    for e in E.values():
        t = e.get('tags', {}); skip = 'power' in t or 'pipeline' in t.get('man_made', '')          # utilities are deliberately left out
        if skip: continue
        if e['type'] == 'relation' and t.get('type') == 'multipolygon':
            ms = [m for m in e['members'] if m['type'] == 'way']; have = [m for m in ms if f"w{m['ref']}" in E]; rels.append([e['id'], tags(t), [[m['role'], enc(E[f"w{m['ref']}"]['nodes'])] for m in have], len(ms) - len(have)])
        elif e['type'] == 'way' and t and 'boundary' not in t: ways.append([e['id'], tags(t), enc(e['nodes'])])
        elif e['type'] == 'node' and t and 'pipeline' not in t and tags(t): nodes.append([e['id'], tags(t), *pt(f"n{e['id']}")])
    (OUT / 'osm_extract.json.gz').write_bytes(gzip.compress(json.dumps(dict(date=datetime.now(timezone.utc).isoformat(), bbox=[38.655, -4.150, 38.750, -4.040], ways=ways, nodes=nodes, rels=rels), ensure_ascii=False, separators=(',', ':')).encode(), 9))
def dem(cov, x0, x1, y0, y1, cell, step, name):
    t = get(f'https://servicios.idee.es/wcs-inspire/mdt?service=WCS&version=2.0.1&request=GetCoverage&coverageId={cov}&format=ArcGrid&subset=x({x0},{x1})&subset=y({y0},{y1})').decode('latin1'); nc, nr = int(re.search(r'ncols\s+(\d+)', t)[1]), int(re.search(r'nrows\s+(\d+)', t)[1]); body = t[t.index('\n', t.index('cellsize')) + 1:].split('\n--wcs')[0]
    h = np.array(body.split()[:nc * nr], np.float32).reshape(nr, nc)[:nr // step * step, :nc // step * step]; h = h.reshape(h.shape[0] // step, step, -1, step).mean((1, 3)); np.savez_compressed(OUT / f'{name}.npz', h=np.round(h * 20) / 20, x0=x0, y0=y0, cell=cell * step)
if __name__ == '__main__':
    osm(); dem('Elevacion25830_5', 401000, 409000, 4279000, 4289500, 5, 2, 'dem10'); dem('Elevacion25830_25', 398000, 410000, 4278000, 4290000, 25, 1, 'dem25'); print('Sources refreshed in', OUT)
