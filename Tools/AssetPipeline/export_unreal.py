#!/usr/bin/env python3
"""Export the world package for Unreal Engine: a Landscape heightmap and one binary city file.

Unreal frame: left-handed centimetres, +X east, +Y south, +Z up. Origin at Fuente Agria, Z = 0 at 600 m above sea level.
Landscape: 1009 x 1009 samples, 10 m spacing.
"""
import gzip, json, struct
from pathlib import Path
import numpy as np
root = Path(__file__).resolve().parents[2]; gen = root / 'Data/Generated'; out = gen / 'Unreal'; out.mkdir(exist_ok=True)
W = json.loads(gzip.open(gen / 'world.json.gz').read()); raw = gzip.open(gen / 'dem.bin.gz').read(); E0, N0 = W['meta']['origin']; p = 0
def grid(nc, nr):
    global p; n = nc * nr; b = np.frombuffer(raw, np.uint8, 2 * n, p); p += 2 * n
    return (b[:n].astype(np.uint16) | b[n:].astype(np.uint16) << 8).view(np.int16).reshape(nr, nc).astype(np.int64).cumsum(1) / 20
h10, h25 = grid(800, 1050), grid(480, 480)
def bil(h, c, r):
    c = np.clip(c, 0, h.shape[1] - 1.001); r = np.clip(r, 0, h.shape[0] - 1.001); i, j = r.astype(int), c.astype(int); u, v = c - j, r - i
    return h[i, j]*(1-u)*(1-v) + h[i, j+1]*u*(1-v) + h[i+1, j]*(1-u)*v + h[i+1, j+1]*u*v
def height(e, n):
    e, n = np.atleast_1d(np.asarray(e, float)), np.atleast_1d(np.asarray(n, float)); a = bil(h25, (e - 398000) / 25 - .5, (4290000 - n) / 25 - .5); m = (e > 401005) & (e < 408995) & (n > 4279005) & (n < 4289495)
    return np.where(m, bil(h10, (e - 401000) / 10 - .5, (4289500 - n) / 10 - .5), a)
S, X0, Y0, BASE = 1009, 400000.0, 4289090.0, 600.0
ee, nn = np.meshgrid(X0 + np.arange(S) * 10.0, Y0 - np.arange(S) * 10.0); H = height(ee, nn)
# Landscape encoding: world_z_cm = (value - 32768) / 128 * scale_z
scale_z = 200.0; val = np.round((H - BASE) * 100 / scale_z * 128 + 32768); assert val.min() >= 0 and val.max() <= 65535, 'height range exceeds the 16-bit landscape encoding'
val.astype('<u2').tofile(out / 'heightmap_1009.r16')
pts = lambda d: np.asarray(d, float).reshape(-1, 2).cumsum(0) / 100
with open(out / 'city.bin', 'wb') as f:
    f.write(b'PTOW' + struct.pack('<III', 1, len(W['buildings']), len(W['edges'])))
    for b in W['buildings']:        # height cm, floors, facade family, approximated flag (always 0 now), commercial premises
        q = pts(b[6]); z = height(q[:, 0] + E0, N0 - q[:, 1]); f.write(struct.pack('<fffBBBB', (z.min() - BASE - 1) * 100, (z.max() - BASE) * 100, b[0] * 10, min(b[1], 255), b[2], 0, int(W['groups'][b[3]][4] > 0))); f.write(struct.pack('<I', len(q)) + (q * 100).astype('<f4').tobytes())
    for e in W['edges']:
        q = pts(e[11]); z = (height(q[:, 0] + E0, N0 - q[:, 1]) - BASE) * 100; n = W['names'][e[6]].encode(); f.write(struct.pack('<IIBBBBff', e[0], e[1], e[2], e[5], e[9], e[8] & 255, e[3] * 100, float(e[7]))); f.write(struct.pack('<I', len(n)) + n + struct.pack('<I', len(q)) + np.c_[q * 100, z].astype('<f4').tobytes())
loc = dict(x=(X0 - E0) * 100, y=(N0 - Y0) * 100, z=0.0); (out / 'landscape.json').write_text(json.dumps(dict(file='heightmap_1009.r16', size=S, location_cm=loc, scale=dict(x=1000, y=1000, z=scale_z), datum_m=BASE, attribution=W['meta']['attribution']), indent=1))
print('heightmap', val.min(), val.max(), 'city.bin', (out / 'city.bin').stat().st_size)
