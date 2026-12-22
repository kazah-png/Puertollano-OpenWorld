"""Tree canopy and bare ground read from the public aerial photograph (PNOA, IGN, CC BY 4.0), 1 m per pixel.

canopy: one bit per 4 m cell, set where the photo shows dark green crowns. The game keeps generated trees only where a crown exists and adds missing ones.
ground: outlines of paving and bare earth inside mapped parks, so that squares and fairgrounds are not painted as lawn.
Output: Data/Generated/vegetation.json.   Usage: python Tools/GIS/vegetation.py  (after extract_sites.py)
"""
import base64, json, os, zlib
import cv2, numpy as np
HERE = os.path.join(os.path.dirname(__file__), '..', '..'); E0, N0 = 403713, 4282700
ORTHO = [(402100, 4281300), (404148, 4281300), (402100, 4283348), (404148, 4283348), (405300, 4286100)]; S = 2048
sites = json.load(open(os.path.join(HERE, 'Data/Generated/sites.json'))); out = dict(source='PNOA, Instituto Geográfico Nacional, CC BY 4.0', cell=4, tiles=[], ground=[])
for i, (ex, ny) in enumerate(ORTHO):
    im = cv2.imread(os.path.join(HERE, f'Data/Geographic/ortho/orto{i}.jpg')).astype(np.int16); B, G, R = im[..., 0], im[..., 1], im[..., 2]; V = im.max(2); x0, z0 = ex - E0, N0 - (ny + S)
    green = (2 * G - R - B) > 6; crown = green & (V < 128) & (G >= R - 2); crown = cv2.morphologyEx(crown.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    c = crown.reshape(S // 4, 4, S // 4, 4).mean((1, 3)) > .4; out['tiles'].append(dict(x=x0, z=z0, n=S // 4, bits=base64.b64encode(zlib.compress(np.packbits(c).tobytes(), 9)).decode())); share = c.mean()
    # Bare ground in parks: neither green nor in the shade of a crown.
    soft = cv2.GaussianBlur(((~((2 * G - R - B) > 0)) & (V > 105)).astype(np.float32), (0, 0), 2.2); lawn = np.zeros((S, S), np.uint8)
    for p in sites['parks']:
        q = np.array(p['p']).reshape(-1, 2) - [x0, z0]
        if q.max(0)[0] < 0 or q.max(0)[1] < 0 or q.min(0)[0] > S or q.min(0)[1] > S: continue
        cv2.fillPoly(lawn, [np.round(q).astype(np.int32)], 1)
    m = ((soft > .56) & (lawn > 0)).astype(np.uint8); m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((4, 4), np.uint8)), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); C, H = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE); n = 0
    for k, a in enumerate(C):
        if H[0][k][3] >= 0 or cv2.contourArea(a) < 90: continue
        q = cv2.approxPolyDP(a, 1.3, True).reshape(-1, 2)
        if len(q) < 4: continue
        mk = np.zeros((S, S), np.uint8); cv2.drawContours(mk, C, k, 1, -1); px = im[mk > 0].mean(0); earth = px[2] - px[0] > 26; out['ground'].append(dict(k=13 if earth else 10, p=[round(float(v), 1) for r in np.vstack([q, q[:1]]) for v in (r[0] + x0, r[1] + z0)])); n += 1
    print(i, 'crown share %.3f' % share, 'bare outlines', n)
json.dump(out, open(os.path.join(HERE, 'Data/Generated/vegetation.json'), 'w'), separators=(',', ':')); print(os.path.getsize(os.path.join(HERE, 'Data/Generated/vegetation.json')))
