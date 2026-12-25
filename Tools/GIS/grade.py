"""Grade-separated crossings: absolute rail profiles, road ramps, trenches, decks and stairs.

OpenStreetMap says which way passes over which (bridge, tunnel, layer). The 5 m terrain model says how high the ground is, but it has no
bridges: under a deck it shows the lower road, and over a tunnel the upper surface. This module rebuilds the missing separation:
  * rails get a smooth absolute profile that ignores the ground right at each crossing;
  * where clearance is missing, a road under a railway is lowered and a road over anything is raised, with ramps spread over the street graph.
"""
import heapq, math
import numpy as np
from shapely.geometry import LineString, Point
from shapely.strtree import STRtree
from scipy import sparse
from scipy.ndimage import grey_opening, maximum_filter
from scipy.sparse.linalg import spsolve

CLEAR = dict(rail=5.6, road=4.7, foot=2.7); DECK = 0.9; SLOPE = 0.075; REACH = 230


def layer(t):
    try: return int(float(str(t.get('layer', '0')).split(';')[0]))
    except ValueError: return 0


def rail_profiles(rails, crossings, height):
    """rails: list of (LineString, tags). Returns list of arrays [[x, z, y], ...] sampled every 6 m or less."""
    out = []
    for k, (L, t) in enumerate(rails):
        n = max(2, int(L.length / 6) + 1); S = np.linspace(0, L.length, n); P = [L.interpolate(s) for s in S]; y = np.array([height(p.x, p.y) for p in P]); ok = np.ones(n, bool)
        for s0 in crossings.get(k, []): ok &= np.abs(S - s0) > 20
        if t.get('tunnel') == 'yes': ok[1:-1] = False
        if ok.sum() >= 2: y = np.interp(S, S[ok], y[ok])
        w = min(9, n if n % 2 else n - 1); y = np.convolve(np.pad(y, w // 2, mode='edge'), np.ones(w) / w, 'valid') if w > 2 else y
        out.append(np.c_[[p.x for p in P], [p.y for p in P], y])
    return out


def build(edges, nodes, rail_ways, height, stats):
    """edges: dicts with a, b, c, w, f, L (LineString), t (OSM tags). Adds 'z' (absolute surface heights) to every regraded edge."""
    rL = [L for L, t in rail_ways]; EL = [e['L'] for e in edges]; te, tr = STRtree(EL), STRtree(rL); X, atr = [], {}
    kind = lambda e: 'road' if e['c'] < 10 else 'foot'
    for i, e in enumerate(edges):                                   # road or path against rail
        for r in tr.query(e['L'], 'intersects'):
            g = e['L'].intersection(rL[r])
            for p in getattr(g, 'geoms', [g]):
                if p.geom_type != 'Point': continue
                le, lr = layer(e['t']), layer(rail_ways[r][1])
                if le == lr: stats['level_crossings_or_untagged'] += 1; continue
                s, q = e['L'].project(p), rL[r].project(p); X.append(dict(kind='rail_over' if lr > le else 'over_rail', e=i, s=s, r=int(r), q=q, p=(p.x, p.y))); atr.setdefault(int(r), []).append(q)
    prof = rail_profiles(rail_ways, atr, height)
    def rail_y(r, q):
        P = prof[r]; d = np.r_[0, np.hypot(np.diff(P[:, 0]), np.diff(P[:, 1])).cumsum()]; return float(np.interp(q, d, P[:, 2]))
    for i, e in enumerate(edges):                                   # road against road or path
        for j in te.query(e['L'], 'intersects'):
            if j <= i: continue
            f = edges[j]; a, b = layer(e['t']), layer(f['t'])
            if a == b or {e['a'], e['b']} & {f['a'], f['b']}: continue
            g = e['L'].intersection(f['L'])
            for p in getattr(g, 'geoms', [g]):
                if p.geom_type != 'Point': continue
                u, v = (i, int(j)) if a > b else (int(j), i); X.append(dict(kind='over_road', e=u, s=EL[u].project(p), low=v, sl=EL[v].project(p), p=(p.x, p.y)))
    # ---- one least-squares network over every street near a crossing: follow the ground, stay smooth, respect slope limits and clearances
    inc = {}
    for e in edges: inc.setdefault(e['a'], []).append(e); inc.setdefault(e['b'], []).append(e)
    D, q = {}, []
    for x in X:
        for i in [x['e']] + ([x['low']] if 'low' in x else []): q += [(0.0, edges[i]['a']), (0.0, edges[i]['b'])]
    heapq.heapify(q)
    while q:
        d, n = heapq.heappop(q)
        if n in D or d > REACH: continue
        D[n] = d
        for f in inc[n]: heapq.heappush(q, (d + f['L'].length, f['b'] if f['a'] == n else f['a']))
    near = [i for i, e in enumerate(edges) if e['a'] in D and e['b'] in D]; var = {}; V = lambda k: var.setdefault(k, len(var)); smp = {}
    for i in near:
        e = edges[i]; n = max(2, int(e['L'].length / 4) + 1); S = np.linspace(0, e['L'].length, n); g = np.array([height(*e['L'].interpolate(s).coords[0]) for s in S])
        smp[i] = (S, g, np.array([V(('n', e['a']))] + [V((i, k)) for k in range(1, n - 1)] + [V(('n', e['b']))]))
    N = len(var); G = np.zeros(N); w0 = np.full(N, 1.0); inside = set(near)
    for i in near: S, g, v = smp[i]; G[v] = g
    for n in D:
        if any(f['i'] not in inside for f in inc[n]) and ('n', n) in var: w0[var[('n', n)]] = 1e4
    pair, cap = [], []
    def at(i, s): S, g, v = smp[i]; k = min(int(np.searchsorted(S, s, 'right')) - 1, len(S) - 2); t = (s - S[k]) / (S[k + 1] - S[k]); return [(v[k], 1 - t), (v[k + 1], t)]
    for x in X:
        i = x['e']; S, g, v = smp[i]; half = edges[x['low']]['w'] / 2 + 1.5 if 'low' in x else 5; tun = 'low' in x and edges[x['low']]['t'].get('tunnel') and not edges[i]['t'].get('bridge')
        if x['kind'] == 'rail_over': cap.append((at(i, x['s']), None, rail_y(x['r'], x['q']) - DECK - CLEAR[kind(edges[i])], -1)); x['half'] = 3.2; continue
        x['half'] = half
        if tun:                                                     # a tunnel under untouched ground: the lower street has to dig
            S2, g2, v2 = smp[x['low']]; w0[v2[1:-1][np.abs(S2[1:-1] - x['sl']) < half + 8]] = 1e-4
        else:                                                       # the terrain model shows the lower way here, so it says nothing about the deck
            m = np.abs(S - x['s']) < half + 9; w0[v[m]] = np.minimum(w0[v[m]], 1e-4)
            for n, d in ((edges[i]['a'], x['s']), (edges[i]['b'], edges[i]['L'].length - x['s'])):
                if d < half + 9:
                    for f in inc[n]:
                        if f['i'] in smp and f['i'] != i and kind(f) == kind(edges[i]): S2, g2, v2 = smp[f['i']]; dd = (S2 if f['a'] == n else S2[-1] - S2) + d; m2 = dd < half + 9; w0[v2[m2]] = np.minimum(w0[v2[m2]], 1e-4)
        if x['kind'] == 'over_rail': cap.append((at(i, x['s']), None, rail_y(x['r'], x['q']) + CLEAR['rail'] + DECK, 1))
        else: cap.append((at(i, x['s']), at(x['low'], x['sl']), CLEAR[kind(edges[x['low']])] + DECK, 1))
    seg = [(v[k], v[k + 1], S[k + 1] - S[k], .55 if e['t'].get('highway') == 'steps' else .11 if e['c'] >= 10 else .06 if e['c'] <= 1 else SLOPE) for i in near for e in [edges[i]] for S, g, v in [smp[i]] for k in range(len(S) - 1)]
    sa, sb, sl, sm = (np.array(c) for c in zip(*seg)); cur = [(v[k - 1], v[k], v[k + 1], 5.0 if edges[i]["c"] < 10 else .1) for i in near for S, g, v in [smp[i]] for k in range(1, len(S) - 1)]
    for n in D:                                                      # keep the main street straight through each junction
        fs = [f for f in inc[n] if f['i'] in smp and kind(f) == 'road']
        for a in range(len(fs)):
            for b in range(a):
                u, v = [smp[f['i']][2][1 if f['a'] == n else -2] for f in (fs[a], fs[b])]
                if ('n', n) in var and len(fs) < 4: cur.append((u, var[('n', n)], v, .5))
    ca, cb, cc, cw = (np.array(c) for c in zip(*cur)); z = G.copy(); sw = np.zeros(len(sa)); act = np.zeros(len(cap)); natural = np.abs(G[sb] - G[sa]) / sl; limit = np.maximum(sm, np.minimum(natural, .16))
    for it in range(60):
        r = z - G; w = w0 / (1 + (r / 2.5) ** 2 * (w0 < 1e3)); I, J, K, B = [], [], [], []; row = 0
        def eq(rows, cols, vals, rhs): nonlocal row; I.append(np.repeat(np.arange(rows) + row, len(cols))); J.append(np.stack(cols, 1).ravel()); K.append(np.stack(vals, 1).ravel()); B.append(rhs); row += rows
        q = np.sqrt(w); eq(N, [np.arange(N)], [q], q * G); eq(len(ca), [ca, cb, cc], [cw, -2 * cw, cw], np.zeros(len(ca)))
        d = (z[sb] - z[sa]) / sl; over = np.abs(d) > limit; sw = np.where(over, np.minimum(sw + 3, np.where(sm < .1, 90, 30)), sw * .85); eq(len(sa), [sa, sb], [-sw, sw], sw * np.sign(d) * np.minimum(np.abs(d), limit) * sl)
        for n, (hi, lo, c, sg) in enumerate(cap):
            val = sum(z[k] * t for k, t in hi) - (sum(z[k] * t for k, t in lo) if lo else 0); act[n] = min(act[n] + 3, 60) if (val - c) * sg < .02 else act[n] * .6
            if act[n] > .05: C = hi + ([(k, -t) for k, t in lo] if lo else []); I.append(np.full(len(C), row)); J.append(np.array([k for k, t in C])); K.append(np.array([t for k, t in C]) * act[n]); B.append(np.array([c * act[n]])); row += 1
        A = sparse.csr_matrix((np.concatenate(K), (np.concatenate(I), np.concatenate(J))), shape=(row, N)); z = spsolve((A.T @ A + 1e-9 * sparse.eye(N)).tocsc(), A.T @ np.concatenate(B))
    done = 0
    for i in near:
        S, g, v = smp[i]
        if np.abs(z[v] - g).max() > .12: edges[i]['z'] = z[v]; edges[i]['gz'] = g; done += 1
    for i, e in enumerate(edges):                                    # neighbours meet the regraded node heights
        if 'z' in e or i not in smp: continue
        S, g, v = smp[i]; da, db = z[v[0]] - g[0], z[v[-1]] - g[-1]
        if max(abs(da), abs(db)) > .03 : e['z'] = z[v]; e['gz'] = g; done += 1
    for i, e in enumerate(edges):                                    # long streets that leave the graded area ease into it instead of ending in a step
        if i in smp: continue
        S = np.linspace(0, e['L'].length, max(2, int(e['L'].length / 4) + 1)); g = None; z2 = 0
        for n, d in ((e['a'], S), (e['b'], S[-1] - S)):
            if ('n', n) not in var: continue
            if g is None: g = np.array([height(*e['L'].interpolate(s).coords[0]) for s in S])
            off = z[var[('n', n)]] - (g[0] if d is S else g[-1])
            if abs(off) > .12: D2 = min(max(60, abs(off) / .045), S[-1]); m = d <= D2; far = g[m][np.argmax(d[m])]; line = z[var[('n', n)]] + (far - z[var[('n', n)]]) * d[m] / d[m].max(); t = np.clip(d[m] / D2, 0, 1); z2 = z2 + 0 * g; z2[m] += (line - g[m]) * (1 - t * t * (3 - 2 * t))
        if g is not None and np.abs(z2).max() > .1: e['z'] = g + z2; e['gz'] = g; done += 1; stats['long_streets_eased'] = stats.get('long_streets_eased', 0) + 1
    ev = lambda i, s: float(np.interp(s, smp[i][0], edges[i]['z'] if 'z' in edges[i] else smp[i][1])); short = 0
    for x in X:
        x['y'] = ev(x['e'], x['s'])
        if x['kind'] == 'rail_over': x['ry'] = rail_y(x['r'], x['q']); gap = x['ry'] - x['y'] - DECK; want = CLEAR[kind(edges[x['e']])]
        else: x['ly'] = rail_y(x['r'], x['q']) if x['kind'] == 'over_rail' else ev(x['low'], x['sl']); gap = x['y'] - x['ly'] - DECK; want = CLEAR['rail'] if x['kind'] == 'over_rail' else CLEAR[kind(edges[x['low']])]
        x['gap'] = gap; x['want'] = want; short += gap < want - .35
    stats['crossings_below_clearance'] = short; stats['steepest_regraded_street'] = round(float(max(np.abs(np.diff(e['z']) / np.diff(np.linspace(0, e['L'].length, len(e['z'])))).max() for e in edges if 'z' in e and e['c'] < 10)), 3)
    stats['crossings_rail_over_road'] = sum(x['kind'] == 'rail_over' for x in X); stats['crossings_road_over_rail'] = sum(x['kind'] == 'over_rail' for x in X); stats['crossings_road_over_road'] = sum(x['kind'] == 'over_road' for x in X); stats['regraded_edges'] = done
    return X, prof


# ---- terrain patches ----------------------------------------------------
# The 5 m grid cannot hold a 9 m wide trench with walls. Blocks of 25 m touched by a ramp, trench or embankment get a 1.25 m grid instead.
FINE, BLOCK = 1.25, 20


def _seg(X, Z, P, reach):
    """Distance, height and arc length of the closest point of polyline P [[x, z, y, s], ...] for grid points closer than reach."""
    D = np.full(X.shape, 1e9, np.float32); Y = np.zeros_like(D); A = np.zeros_like(D); x0, z0 = X[0, 0], Z[0, 0]; nr, nc = X.shape
    for (ax, az, ay, sa), (bx, bz, by, sb) in zip(P[:-1], P[1:]):
        c0, c1 = max(int((min(ax, bx) - reach - x0) / FINE), 0), min(int((max(ax, bx) + reach - x0) / FINE) + 2, nc); r0, r1 = max(int((min(az, bz) - reach - z0) / FINE), 0), min(int((max(az, bz) + reach - z0) / FINE) + 2, nr)
        if c0 >= c1 or r0 >= r1: continue
        x, z = X[r0:r1, c0:c1], Z[r0:r1, c0:c1]; dx, dz = bx - ax, bz - az; t = np.clip(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz + 1e-9), 0, 1); d = np.hypot(x - ax - dx * t, z - az - dz * t); m = d < D[r0:r1, c0:c1]
        D[r0:r1, c0:c1][m] = d[m]; Y[r0:r1, c0:c1][m] = (ay + (by - ay) * t)[m]; A[r0:r1, c0:c1][m] = (sa + (sb - sa) * t)[m]
    return D, Y, A


def carve(edges, prof, rail_ways, X, h5, x0, z0, stats, urban=8):
    """h5: quantised height rows (north first). Returns ({(block row, block col): int16[21, 21] offsets in 2 cm}, decks, walls)."""
    nr, nc = h5.shape; T = 250; items = []
    for i, e in enumerate(edges):
        n = len(e['z']) if 'z' in e else max(2, int(e['L'].length / 8) + 1); S = np.linspace(0, e['L'].length, n); C = np.array([e['L'].interpolate(s).coords[0] for s in S]); items.append(dict(P=np.c_[C, e['z'] if 'z' in e else np.zeros(n), S], hc=e['w'] / 2 + e['sw'] + .5, g='z' in e, k=(12.0 if e['f'] & urban or e['c'] >= 10 else .8), up=[], kind='edge', id=i))
    ne = len(items)
    for r, P in enumerate(prof):
        S = np.r_[0, np.hypot(np.diff(P[:, 0]), np.diff(P[:, 1])).cumsum()]; items.append(dict(P=np.c_[P[:, :2], P[:, 2] - .3, S], hc=2.7, g=True, k=.75, up=[], kind='rail', id=r))
    for x in X:
        if x['kind'] == 'rail_over': items[ne + x['r']]['up'].append((x['q'], x['e'], x['p']))
        elif x['kind'] == 'over_rail': items[x['e']]['up'].append((x['s'], ne + x['r'], x['p']))
        else: items[x['e']]['up'].append((x['s'], x['low'], x['p']))
    # A crossing close to the end of a way also concerns the next way of the same street or track.
    at = {}
    for i, e in enumerate(edges): at.setdefault(('n', e['a']), []).append((i, 0)); at.setdefault(('n', e['b']), []).append((i, 1))
    for r, P in enumerate(prof): at.setdefault((round(P[0, 0]), round(P[0, 1])), []).append((ne + r, 0)); at.setdefault((round(P[-1, 0]), round(P[-1, 1])), []).append((ne + r, 1))
    for n, it in enumerate(items):
        ends = (('n', edges[n]['a']), ('n', edges[n]['b'])) if n < ne else ((round(it['P'][0, 0]), round(it['P'][0, 1])), (round(it['P'][-1, 0]), round(it['P'][-1, 1])))
        for s0, low, p in list(it['up']):
            for k, dist in ((0, s0), (1, it['P'][-1, 3] - s0)):
                if dist > 42: continue
                for j, side in at.get(ends[k], []):
                    if j != n and j != low: items[j].setdefault('extra', []).append((0.0 if side == 0 else float(items[j]['P'][-1, 3]), low, p))
    for it in items: it['up'] += it.pop('extra', [])
    for it in items: u = sorted(q[0] for q in it['up']); it['span'] = [(a, b) for a, b in zip(u[:-1], u[1:]) if .5 < b - a < 16]
    B = [(i['P'][:, 0].min(), i['P'][:, 1].min(), i['P'][:, 0].max(), i['P'][:, 1].max()) for i in items]; B = np.array(B); full = {}
    G = np.array([i['g'] for i in items]); N = int(T / FINE)
    for tj in range(nr // 50 + 1):
        for ti in range(nc // 50 + 1):
            tx, tz = x0 + 2.5 + ti * T, z0 + 2.5 + tj * T; hit = (B[:, 0] < tx + T + 16) & (B[:, 2] > tx - 16) & (B[:, 1] < tz + T + 16) & (B[:, 3] > tz - 16)
            if not (hit & G).any(): continue
            xs, zs = tx + np.arange(N + 1) * FINE, tz + np.arange(N + 1) * FINE; XX, ZZ = np.meshgrid(xs, zs); f = np.arange(N + 1) / 4; cj = np.minimum(ti * 50 + f.astype(int), nc - 2); ci = np.minimum(tj * 50 + f.astype(int), nr - 2); u, v = np.meshgrid(np.minimum(ti * 50 + f, nc - 1) - cj, np.minimum(tj * 50 + f, nr - 1) - ci); I, J = np.meshgrid(ci, cj, indexing='ij'); a, b, c, d = h5[I, J], h5[I, J + 1], h5[I + 1, J], h5[I + 1, J + 1]
            base = np.where(u + v <= 1, a + (b - a) * u + (c - a) * v, d + (c - d) * (1 - u) + (b - d) * (1 - v)).astype(np.float32); own = np.full(base.shape, 1e9, np.float32); ws = np.zeros(base.shape); zs = np.zeros(base.shape); cut = np.full(base.shape, 1e9, np.float32); fill = -cut
            for n in np.flatnonzero(hit):
                it = items[n]; reach = it['hc'] + (14 if it['g'] else 0); D, Y, A = _seg(XX, ZZ, it['P'], reach); ok = D < reach
                if not ok.any(): continue
                for s0, low, p in it['up']:
                    if not (tx - 60 < p[0] < tx + T + 60 and tz - 60 < p[1] < tz + T + 60): continue
                    L = items[low]; d2, _, a2 = _seg(XX, ZZ, L['P'], L['hc'] + 3.3); ok &= ~((d2 < L['hc'] + 3.1) & (np.abs(A - s0) < 45))
                for a, b in it['span']: ok &= ~((A > a) & (A < b))                      # median between two lower ways: one opening, not two
                m = ok & (D < it['hc']); own[m] = np.minimum(own, D / it['hc'])[m]; ww = (1.0001 - np.minimum(D / it['hc'], 1)) ** 4 * (.15 if it['kind'] == 'rail' else .02 if edges[it['id']]['c'] >= 10 else 1); ws[m] += ww[m]; zs[m] += (ww * (Y if it['g'] else base))[m]
                if it['g']: m = ok & (D >= it['hc']); w = np.maximum(D - it['hc'] - (1.9 if it['k'] > 1 else 0), 0) * it['k']; cut[m] = np.minimum(cut, Y + w)[m]; fill[m] = np.maximum(fill, Y - w)[m]
            oz = np.where(ws > 0, zs / np.maximum(ws, 1e-30), base).astype(np.float32); H = np.minimum(np.maximum(base, fill), cut); near = maximum_filter(cut < 1e8, 5); H = np.where(near, np.minimum(H, grey_opening(np.where(own < 1, oz, H), 5)), H); H = np.where(own < 1, oz, H); q = np.round((H - base) * 50).astype(np.int32); full[(tj, ti)] = (base, q, own)
    blocks = {}
    for (tj, ti), (base, q, own) in full.items():
        for r in range(10):
            for c in range(10):
                w = q[r * BLOCK:(r + 1) * BLOCK + 1, c * BLOCK:(c + 1) * BLOCK + 1]
                if np.abs(w).max() > 2 and tj * 10 + r < nr // 5 - 1 and ti * 10 + c < nc // 5 - 1: blocks[(tj * 10 + r, ti * 10 + c)] = w
    for (r, c) in list(blocks):                                      # both sides of a block border must agree
        for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)):
            k = (r + dr, c + dc); t = (k[0] // 10, k[1] // 10)
            if k not in blocks and t in full and k[0] >= 0 and k[1] >= 0:
                w = full[t][1][k[0] % 10 * BLOCK:(k[0] % 10 + 1) * BLOCK + 1, k[1] % 10 * BLOCK:(k[1] % 10 + 1) * BLOCK + 1]
                if np.abs(w).max() > 0: blocks[k] = w
    def H(x, z):
        tx, tz = (x - x0 - 2.5) / T, (z - z0 - 2.5) / T; k = (int(tz), int(tx))
        if k in full: b, q, _ = full[k]; i, j = min(int(round((tz - k[0]) * N)), N), min(int(round((tx - k[1]) * N)), N); return float(b[i, j] + q[i, j] / 50)
        fx, fz = (x - x0) / 5 - .5, (z - z0) / 5 - .5; j, i = int(np.clip(fx, 0, nc - 2)), int(np.clip(fz, 0, nr - 2)); u, v = fx - j, fz - i; return float((h5[i, j] * (1 - u) + h5[i, j + 1] * u) * (1 - v) + (h5[i + 1, j] * (1 - u) + h5[i + 1, j + 1] * u) * v)
    def owner(x, z):
        tx, tz = (x - x0 - 2.5) / T, (z - z0 - 2.5) / T; k = (int(tz), int(tx)); return float(full[k][2][min(int(round((tz - k[0]) * N)), N), min(int(round((tx - k[1]) * N)), N)]) if k in full else 9
    decks, walls = [], []
    for it in items:
        if not it['g'] or not (it['up'] or it['kind'] == 'rail'): continue
        P = it['P']; S = P[:, 3]; n = max(2, int(S[-1]) + 1); s = np.linspace(0, S[-1], n); x, z, y = (np.interp(s, S, P[:, k]) for k in range(3)); dx, dz = np.gradient(x), np.gradient(z); L = np.hypot(dx, dz) + 1e-9; hw = it['hc'] - .6
        low = np.array([min(H(x[k] - dz[k] / L[k] * o, z[k] + dx[k] / L[k] * o) for o in (-hw, 0, hw)) for k in range(n)]); op = (y - low > (.2 if it['kind'] == 'edge' else .9)) & (x > x0 + 20) & (x < x0 + nc * 5 - 20) & (z > z0 + 20) & (z < z0 + nr * 5 - 20)
        k = 0
        while k < n:
            if not op[k]: k += 1; continue
            j = k
            while j + 1 < n and (op[j + 1] or (op[j + 1:j + 5]).any()): j += 1
            if j - k >= 2: decks.append((it['kind'], it['id'], max(0, s[k] - 1.6), min(S[-1], s[j] + 1.6)))
            k = j + 1
    dk = {}
    for k, i, a, b in decks: dk.setdefault((k, i), []).append((a, b))
    RL = STRtree([L for L, t in rail_ways]); spans = [(edges[i]['L'], a, b, edges[i]['w'] / 2 + edges[i]['sw'] + 1.0, items[i]['P'], i) for k, i, a, b in decks if k == 'edge']; ST = STRtree([q[0] for q in spans]) if spans else None
    def deck_above(x, z, own):                                       # height of a street deck over this point, if any
        p = Point(x, z); best = None
        for j in (ST.query(p.buffer(9)) if ST else []):
            L, a, b, hw, P, i = spans[j]; s = L.project(p)
            if i != own and a - 1 < s < b + 1 and L.distance(p) < hw: best = float(np.interp(s, P[:, 3], P[:, 2]))
        return best
    byrail = lambda x, z: len(RL.query(Point(x, z).buffer(3), 'intersects')) > 0
    for it in items[:ne]:                                            # retaining walls and parapets along ramps
        if not it['g'] or it['k'] < 1: continue
        P = it['P']; S = P[:, 3]; n = max(2, int(S[-1] / 2.5) + 1); s = np.linspace(0, S[-1], n); x, z, y = (np.interp(s, S, P[:, k]) for k in range(3)); dx, dz = np.gradient(x), np.gradient(z); L = np.hypot(dx, dz) + 1e-9
        for sd in (-1, 1):
            run = []
            for k in range(n + 1):
                good = False
                if k < n and not any(a - .5 < s[k] < b + .5 for a, b in dk.get(('edge', it['id']), [])):
                    nx, nz = -dz[k] / L[k] * sd, dx[k] / L[k] * sd; o = it['hc'] + 3.9; out = H(x[k] + nx * o, z[k] + nz * o); o2 = it['hc'] + .9; good = abs(out - y[k]) > .85 and owner(x[k] + nx * o2, z[k] + nz * o2) >= 1 and owner(x[k] + nx * (o2 + .9), z[k] + nz * (o2 + .9)) >= 1
                if good:
                    o3 = it['hc'] + .35; wx, wz = x[k] + nx * o3, z[k] + nz * o3; up = deck_above(wx, wz, it['id']); fl = byrail(wx, wz) or up is not None and up > y[k] + 1.5; cap = up - 1.1 if up is not None and up > y[k] + 1.5 else 1e9
                    if run and fl != flag: last = run[-1]; walls.append((flag, run)) if len(run) > 1 else None; run = [last]
                    flag = fl; run.append((x[k] + nx * o3, z[k] + nz * o3, min(out, y[k]), min(max(out, y[k]), cap)))
                else:
                    if len(run) > 1: walls.append((flag, run))
                    run = []
    stats['terrain_patches_25m'] = len(blocks); stats['deck_spans_road'] = sum(d[0] == 'edge' for d in decks); stats['deck_spans_rail'] = sum(d[0] == 'rail' for d in decks); stats['retaining_wall_m'] = int(sum(np.hypot(*np.diff(np.array(w[1])[:, :2], axis=0).T).sum() for w in walls))
    return blocks, decks, walls
