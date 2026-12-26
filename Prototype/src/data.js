// World package decoding, coordinate helpers and spatial queries.
export const E0 = 403713, N0 = 4282700;
export const INNER = { x0: 401000 - E0, z0: N0 - 4289500, cell: 5, nc: 1600, nr: 2100, cc: 800, cr: 1050 };
const BW = INNER.nc / 5, patches = new Map();                          // 25 m blocks refined to 1.25 m where streets are regraded
export const patchAt = (bc, br) => patches.get(br * BW + bc);
export const setPatch = (bc, br, h) => { h.soft = 1; patches.set(br * BW + bc, h); };
export const OUTER = { x0: 398000 - E0, z0: N0 - 4290000, cell: 25, nc: 480, nr: 480 };
export const COVER = { DRY: 0, FARM: 1, OLIVE: 2, URBAN: 3, GRASS: 4, INDUSTRY: 5, SCRUB: 6, ROCK: 7, WATER: 8, VINE: 9, PLAZA: 10, PITCH: 11, PARKING: 12, SAND: 13 };
export const FLAG = { BRIDGE: 1, ROUNDABOUT: 2, TUNNEL: 4, URBAN: 8 };

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrapPi = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

async function gunzip(b64) {
  const bin = atob(b64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

/** Undo the centimetre delta encoding into a flat [x,z,...] array in metres. */
function path(d) {
  const o = new Float32Array(d.length); let x = 0, z = 0;
  for (let i = 0; i < d.length; i += 2) { x += d[i]; z += d[i + 1]; o[i] = x / 100; o[i + 1] = z / 100; }
  return o;
}

export async function loadWorld(worldB64, demB64, fix = {}) {
  const [wj, dem] = await Promise.all([gunzip(worldB64), gunzip(demB64)]);
  const raw = JSON.parse(new TextDecoder().decode(wj));
  let p = 0;
  const grid = g => {
    const n = g.nc * g.nr, h = new Float32Array(n);
    for (let r = 0; r < g.nr; r++) {
      let q = 0;
      for (let c = 0; c < g.nc; c++) { const i = r * g.nc + c; q += (dem[p + i] | dem[p + n + i] << 8) << 16 >> 16; h[i] = q / 20; }
    }
    p += 2 * n; g.h = h;
  };
  grid(INNER); grid(OUTER);
  // The 5 m model fades into the 25 m one over its last 110 m, so that the ground has no ledge where they meet.
  { const M = 22, { nc, nr, h, x0, z0, cell } = INNER; for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) { const m = Math.min(c, r, nc - 1 - c, nr - 1 - r); if (m >= M) { c = Math.max(c, nc - 1 - M); continue; } const i = r * nc + c, x = x0 + (c + .5) * cell, z = z0 + (r + .5) * cell; h[i] = lerp(coarse(OUTER, clamp((x - OUTER.x0) / OUTER.cell - .5, 0, OUTER.nc - 1.001), clamp((z - OUTER.z0) / OUTER.cell - .5, 0, OUTER.nr - 1.001)), h[i], smooth(0, M, m)); } }
  INNER.cover = dem.subarray(p, p += INNER.cc * INNER.cr); OUTER.cover = dem.subarray(p, p += OUTER.nc * OUTER.nr);
  const dv = new DataView(dem.buffer, dem.byteOffset), nb = dv.getInt32(p, true); p += 4; const bk = p; p += nb * 4;
  for (let n = 0; n < nb; n++) {
    const r0 = dv.getInt16(bk + n * 4, true), c0 = dv.getInt16(bk + n * 4 + 2, true), h = new Float32Array(441);
    for (let r = 0; r < 21; r++) { let q = 0; for (let c = 0; c < 21; c++) { q += dv.getInt16(p, true); p += 2; h[r * 21 + c] = q / 50 + coarse(INNER, c0 * 5 + c / 4, r0 * 5 + r / 4); } }
    patches.set(r0 * BW + c0, h);
  }
  const W = { meta: raw.meta, names: raw.names, nodes: raw.nodes, pois: raw.pois.map(([name, x, z, kind]) => ({ name, x, z, kind })) };
  W.edges = raw.edges.map((e, i) => {
    const pts = fix[i] ? Float32Array.from(fix[i].flat()) : path(e[11]), n = pts.length / 2, cum = new Float32Array(n);
    for (let k = 1; k < n; k++) cum[k] = cum[k - 1] + Math.hypot(pts[2 * k] - pts[2 * k - 2], pts[2 * k + 1] - pts[2 * k - 1]);
    return { i, a: e[0], b: e[1], c: e[2], w: e[3], sw: e[4], one: e[5], name: raw.names[e[6]], v: e[7], ln: e[8], f: e[9], pk: e[10], pts, cum, len: cum[n - 1] };
  });
  roundRings(W, new Set([...raw.grade.map(g => g[0]), ...raw.decks.filter(d => !d[0]).map(d => d[1])]));
  W.buildings = raw.buildings.map((b, i) => {
    const ring = path(b[6]); let cx = 0, cz = 0; for (let k = 0; k < ring.length; k += 2) { cx += ring[k]; cz += ring[k + 1]; }
    return { i, h: b[0] / 10, l: b[1], t: b[2], g: b[3], roof: b[4], tile: b[5], ring, holes: b.slice(7).map(path), x: cx / (ring.length / 2), z: cz / (ring.length / 2) };
  });
  // The sources map a few outlines twice. Only the taller copy stays, or both would flicker in the same place.
  { const H = new Map(), size = r => { let a = 0; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) a += r[j] * r[i + 1] - r[i] * r[j + 1]; return Math.abs(a / 2); }, gone = new Set(); for (const b of W.buildings) { const a = size(b.ring), X = Math.round(b.x), Z = Math.round(b.z); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of H.get(X + i + ',' + (Z + j)) || []) if (!gone.has(o.b) && !gone.has(b) && Math.hypot(o.b.x - b.x, o.b.z - b.z) < .6 && Math.abs(o.a / a - 1) < .06) gone.add(o.b.h >= b.h ? b : o.b); const k = X + ',' + Z; (H.get(k) || H.set(k, []).get(k)).push({ b, a }); } W.buildings = W.buildings.filter(b => !gone.has(b)); }
  W.groups = raw.groups.map((g, i) => ({ i, fam: g[0], year: g[1], dwell: g[2], units: g[3], com: g[4], name: raw.names[g[5]], floors: g[6], fid: g[7] }));
  W.shops = raw.shops.map((s, i) => ({ i, kind: s[0], k: s[0], x: s[1], z: s[2], yaw: s[3], name: s[4], src: s[5], g: s[6], open: s[7], close: s[8], L: s[9], sub: s[10], ok: s[11] }));
  for (const s of W.shops) { const g = W.groups[s.g], n = s.name.toLowerCase(); if (g.fam === 15) g.accent ||= ['mercadona', 'carrefour', 'lidl', 'family cash', 'fripisa', 'aldi', 'la despensa', 'dia'].find(k => n === k || n.startsWith(k + ' ')); }
  W.homes = raw.homes.map((h, i) => ({ i, type: h[0], x: h[1], z: h[2], yaw: h[3], g: h[4], m2: h[5], price: h[6], street: h[7], year: h[8], fam: h[9], garage: h[10], floor: h[11] }));
  W.lmdoors = Object.fromEntries(raw.lmdoors.map(d => [d[0], { x: d[1], z: d[2], yaw: d[3] }]));
  W.pubs = raw.pubs; W.plats = raw.plats.map(path); W.canopies = raw.roofs.map(r => ({ fuel: r[0], ring: path(r[1]) })); W.areas = raw.areas.map(a => ({ k: a[0], ring: path(a[1]) }));
  W.walls = raw.walls.map(a => ({ k: a[0], pts: path(a[1]) }));
  W.rails = raw.rails.map((r, i) => { const n = r.length, pts = new Float32Array(2 * n), y = new Float32Array(n), cum = new Float32Array(n); let a = 0, b = 0, c = 0; for (let k = 0; k < n; k++) { a += r[k][0]; b += r[k][1]; c += r[k][2]; pts[2 * k] = a / 100; pts[2 * k + 1] = b / 100; y[k] = c / 100; if (k) cum[k] = cum[k - 1] + Math.hypot(pts[2 * k] - pts[2 * k - 2], pts[2 * k + 1] - pts[2 * k - 1]); } return { i, pts, y, cum, len: cum[n - 1], f: raw.railt[i] }; });
  for (const [i, z] of raw.grade) W.edges[i].prof = Float32Array.from(z, v => v / 100);
  W.cross = raw.cross; W.decks = raw.decks.map(([rail, i, s0, s1]) => { const w = rail ? W.rails[i] : W.edges[i], d = { rail, w, s0, s1, hw: rail ? 2.5 : w.w / 2 + w.sw + .5 }; (w.decks ||= []).push(d); return d; }); W.rwalls = raw.rwalls.map(r => r.map(v => v / 100)); buildDeckHash(W);
  W.streams = raw.streams.map(a => ({ w: a[0], pts: path(a[1]) }));
  W.trees = raw.trees; W.lamps = raw.lamps; W.props = raw.props.map(([x, z, yaw, k, w]) => ({ x, z, yaw, k, w }));
  buildEdgeHash(W);
  return W;
}

/**
 * Roundabouts are mapped with a handful of points, so they arrive as polygons. Draw each one as a smooth closed curve through those same points:
 * the radius changes gently with the angle, which keeps oval and irregular ones as they are and leaves every junction node in place.
 */
export function roundRings(W, skip) {
  const E = W.edges.filter(e => e.f & 2), by = new Map(), seen = new Set(); W.rings = []; for (const e of E) for (const n of [e.a, e.b]) { let l = by.get(n); if (!l) by.set(n, l = []); l.push(e); }
  for (const e0 of E) { if (seen.has(e0)) continue; const C = [], q = [e0]; seen.add(e0); while (q.length) { const e = q.pop(); C.push(e); for (const n of [e.a, e.b]) for (const o of by.get(n)) if (!seen.has(o)) { seen.add(o); q.push(o); } } let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const e of C) for (let i = 0; i < e.pts.length; i += 2) { x0 = Math.min(x0, e.pts[i]); x1 = Math.max(x1, e.pts[i]); z0 = Math.min(z0, e.pts[i + 1]); z1 = Math.max(z1, e.pts[i + 1]); } const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, P = []; for (const e of C) for (let i = 0; i < e.pts.length - 2; i += 2) P.push([Math.atan2(e.pts[i + 1] - cz, e.pts[i] - cx), Math.hypot(e.pts[i] - cx, e.pts[i + 1] - cz)]); P.sort((a, b) => a[0] - b[0]); const n = P.length, rm = P.reduce((a, p) => a + p[1], 0) / n; let gap = P[0][0] + 6.2832 - P[n - 1][0]; for (let i = 1; i < n; i++) gap = Math.max(gap, P[i][0] - P[i - 1][0]); const ring = { x: cx, z: cz, r: rm, rmin: Math.min(...P.map(p => p[1])), rmax: Math.max(...P.map(p => p[1])), n, edges: C.map(e => e.i), smooth: 0 }; W.rings.push(ring); if (n < 5 || gap > 1.7 || ring.rmin < rm * .45 || rm > 60) continue;
    const at = a => { let i = P.findIndex(p => p[0] > a); if (i < 0) i = n; const g = k => { const j = (k % n + n) % n; return [P[j][0] + 6.283185 * Math.floor(k / n), P[j][1]]; }, [a0, r0] = g(i - 1), [a1, r1] = g(i), rp = g(i - 2), rn = g(i + 1), h = a1 - a0 || 1, t = (a - a0) / h, m0 = (r1 - rp[1]) / (a1 - rp[0]) * h, m1 = (rn[1] - r0) / (rn[0] - a0) * h; return (2 * t ** 3 - 3 * t * t + 1) * r0 + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * r1 + (t ** 3 - t * t) * m1; };
    for (const e of C) { if (skip.has(e.i)) continue; const o = [], N = e.pts.length / 2; for (let k = 0; k < N - 1; k++) { const x = e.pts[2 * k], z = e.pts[2 * k + 1], X = e.pts[2 * k + 2], Z = e.pts[2 * k + 3], a = Math.atan2(z - cz, x - cx); let d = Math.atan2(Z - cz, X - cx) - a; d -= 6.283185 * Math.round(d / 6.283185); const m = Math.max(1, Math.ceil(Math.hypot(X - x, Z - z) / 2.5)); o.push(x, z); for (let j = 1; j < m; j++) { let q = a + d * j / m; if (q > Math.PI) q -= 6.283185; if (q < -Math.PI) q += 6.283185; const r = at(q); o.push(cx + Math.cos(q) * r, cz + Math.sin(q) * r); } } o.push(e.pts[2 * N - 2], e.pts[2 * N - 1]); e.pts = new Float32Array(o); e.cum = new Float32Array(o.length / 2); for (let k = 1; k < e.cum.length; k++) e.cum[k] = e.cum[k - 1] + Math.hypot(o[2 * k] - o[2 * k - 2], o[2 * k + 1] - o[2 * k - 1]); e.len = e.cum[e.cum.length - 1]; ring.smooth++; }
  }
}

function coarse(g, fx, fz) {
  const c = fx | 0, r = fz | 0, u = fx - c, v = fz - r, i = r * g.nc + c, h = g.h, a = h[i], b = h[i + 1], d = h[i + g.nc], e = h[i + g.nc + 1];
  return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
}
/** Terrain height using the same triangulation as the rendered mesh. */
export function groundHeight(x, z) {
  let g = INNER, fx = (x - g.x0) / g.cell - .5, fz = (z - g.z0) / g.cell - .5;
  if (fx < 0 || fz < 0 || fx >= g.nc - 1 || fz >= g.nr - 1) {
    g = OUTER; fx = clamp((x - g.x0) / g.cell - .5, 0, g.nc - 1.001); fz = clamp((z - g.z0) / g.cell - .5, 0, g.nr - 1.001);
  } else {
    const bc = fx / 5 | 0, br = fz / 5 | 0, h = patches.get(br * BW + bc);
    if (h) {
      const px = Math.min((fx - bc * 5) * 4, 19.9999), pz = Math.min((fz - br * 5) * 4, 19.9999), c = px | 0, r = pz | 0, u = px - c, v = pz - r, i = r * 21 + c, a = h[i], b = h[i + 1], d = h[i + 21], e = h[i + 22];
      return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
    }
  }
  return coarse(g, fx, fz);
}
export function coverAt(x, z) {
  const c = Math.floor((x - INNER.x0) / 10), r = Math.floor((z - INNER.z0) / 10);
  return c >= 0 && r >= 0 && c < INNER.cc && r < INNER.cr ? INNER.cover[r * INNER.cc + c] : 0;
}
export function normalAt(x, z, out) {
  const e = 1.5, hx = groundHeight(x + e, z) - groundHeight(x - e, z), hz = groundHeight(x, z + e) - groundHeight(x, z - e), l = Math.hypot(hx, hz, 2 * e);
  out[0] = -hx / l; out[1] = 2 * e / l; out[2] = -hz / l; return out;
}

export function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return [Math.hypot(px - ax - dx * t, pz - az - dz * t), t];
}
const EC = 40, edgeHash = new Map();
const key = (i, j) => i * 73856 + j;
function buildEdgeHash(W) { for (const e of W.edges) hashEdge(e); }
/** Adds one street or path to the spatial index. */
export function hashEdge(e) {
  for (let k = 0; k < e.pts.length - 2; k += 2) {
    const x0 = Math.min(e.pts[k], e.pts[k + 2]) - 8, x1 = Math.max(e.pts[k], e.pts[k + 2]) + 8, z0 = Math.min(e.pts[k + 1], e.pts[k + 3]) - 8, z1 = Math.max(e.pts[k + 1], e.pts[k + 3]) + 8;
    for (let i = Math.floor(x0 / EC); i <= Math.floor(x1 / EC); i++) for (let j = Math.floor(z0 / EC); j <= Math.floor(z1 / EC); j++) {
      const q = key(i, j); let l = edgeHash.get(q); if (!l) edgeHash.set(q, l = []); l.push(e, k);
    }
  }
}
/** Closest street edge around a point. filter(e) narrows the candidates. */
export function nearestEdge(x, z, filter, reach = 1) {
  let best = null, bd = 1e9; const ci = Math.floor(x / EC), cj = Math.floor(z / EC);
  for (let i = ci - reach; i <= ci + reach; i++) for (let j = cj - reach; j <= cj + reach; j++) {
    const l = edgeHash.get(key(i, j)); if (!l) continue;
    for (let n = 0; n < l.length; n += 2) {
      const e = l[n], k = l[n + 1]; if (filter && !filter(e)) continue;
      const [d, t] = segDist(x, z, e.pts[k], e.pts[k + 1], e.pts[k + 2], e.pts[k + 3]);
      if (d < bd) { bd = d; best = { e, d, s: e.cum[k / 2] + t * (e.cum[k / 2 + 1] - e.cum[k / 2]) }; }
    }
  }
  return best;
}
/** Nearby unique edges, used for spawning agents. */
export function edgesAround(x, z, radius, filter) {
  const s = new Set(), n = Math.ceil(radius / EC), ci = Math.floor(x / EC), cj = Math.floor(z / EC);
  for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) { const l = edgeHash.get(key(i, j)); if (l) for (let q = 0; q < l.length; q += 2) if (filter(l[q])) s.add(l[q]); }
  return [...s];
}
/** Position and heading at arc length s; off is the lateral offset to the right of travel. */
export function edgePoint(e, s, dir, off, out) {
  s = clamp(s, 0, e.len); let k = 0; const c = e.cum; while (k < c.length - 2 && c[k + 1] < s) k++;
  const L = c[k + 1] - c[k] || 1, t = (s - c[k]) / L, p = e.pts, dx = (p[2 * k + 2] - p[2 * k]) / L * dir, dz = (p[2 * k + 3] - p[2 * k + 1]) / L * dir;
  out.x = lerp(p[2 * k], p[2 * k + 2], t) - dz * off; out.z = lerp(p[2 * k + 1], p[2 * k + 3], t) + dx * off; out.dx = dx; out.dz = dz; return out;
}
/** Absolute height of a regraded street or track at arc length s (null when it simply follows the ground). */
export function profileY(w, s) {
  if (w.y) { let k = 0; const c = w.cum; while (k < c.length - 2 && c[k + 1] < s) k++; return lerp(w.y[k], w.y[k + 1], clamp((s - c[k]) / (c[k + 1] - c[k] || 1), 0, 1)); }
  if (!w.prof) return null; const n = w.prof.length - 1, t = clamp(s / w.len, 0, 1) * n, k = Math.min(t | 0, n - 1); return lerp(w.prof[k], w.prof[k + 1], t - k);
}
export const deckAt = (w, s) => { if (w.decks) for (const d of w.decks) if (s >= d.s0 && s <= d.s1) return d; return null; };
/** Height an agent travelling along edge e should have at arc length s: deck surface on bridges, ground elsewhere. */
const covers = []; export const addCover = o => { covers.push(o); };
export function edgeY(e, s, x, z) { if (!(e.f & 4)) for (const o of covers) { const dx = x - o.c[0], dz = z - o.c[1]; if (Math.abs(dx * o.a[0] + dz * o.a[1]) < o.hu && Math.abs(dx * o.b[0] + dz * o.b[1]) < o.hv) { const g = groundHeight(x, z), y = o.Y(x, z); if (y - g < 9) return Math.max(g, y); } } if (e.passage) return e.passage.floor(e.passage.project(x, z).s); return deckAt(e, s) ? profileY(e, s) + .04 : groundHeight(x, z); }
const DC = 24, deckHash = new Map();
export function buildDeckHash(W) {
  deckHash.clear();
  for (const d of W.decks) { const p = d.w.pts, c = d.w.cum; for (let k = 0; k < c.length - 1; k++) { if (c[k + 1] < d.s0 || c[k] > d.s1) continue; const r = d.hw + 1; for (let i = Math.floor((Math.min(p[2 * k], p[2 * k + 2]) - r) / DC); i <= Math.floor((Math.max(p[2 * k], p[2 * k + 2]) + r) / DC); i++) for (let j = Math.floor((Math.min(p[2 * k + 1], p[2 * k + 3]) - r) / DC); j <= Math.floor((Math.max(p[2 * k + 1], p[2 * k + 3]) + r) / DC); j++) { const q = key(i, j); let l = deckHash.get(q); if (!l) deckHash.set(q, l = []); l.push(d, k); } } }
}
/** Ground height, or the bridge deck above it when the reference altitude says the agent is up there. */
export function surfaceHeight(W, x, z, yRef) {
  let y = groundHeight(x, z);
  if (W.platforms) for (const f of W.platforms) { const h = f(x, z, yRef); if (h !== null) y = h; }
  const l = deckHash.get(key(Math.floor(x / DC), Math.floor(z / DC)));
  if (l) for (let n = 0; n < l.length; n += 2) {
    const d = l[n], k = l[n + 1], p = d.w.pts, [dist, t] = segDist(x, z, p[2 * k], p[2 * k + 1], p[2 * k + 2], p[2 * k + 3]); if (dist > d.hw) continue;
    const s = d.w.cum[k] + t * (d.w.cum[k + 1] - d.w.cum[k]); if (s < d.s0 || s > d.s1) continue; const dy = profileY(d.w, s) + .04; if (dy > y && yRef > dy - 1.6) y = dy;
  }
  return y;
}
/** 0 asphalt/paving, 1 dirt track, 2 open ground. */
export function surfaceType(x, z) {
  const n = nearestEdge(x, z, null, 0); 
  if (n && n.d < n.e.w / 2 + n.e.sw + .5) return n.e.c === 9 || n.e.c === 12 ? 1 : 0;
  const c = coverAt(x, z); return c === COVER.URBAN || c === COVER.INDUSTRY || c === COVER.PLAZA || c === COVER.PARKING ? 0 : 2;
}
