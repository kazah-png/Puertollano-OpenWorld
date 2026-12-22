// World package decoding, coordinate helpers and spatial queries.
export const E0 = 403713, N0 = 4282700;
export const INNER = { x0: 401000 - E0, z0: N0 - 4289500, cell: 10, nc: 800, nr: 1050 };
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

export async function loadWorld(worldB64, demB64) {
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
  INNER.cover = dem.subarray(p, p += INNER.nc * INNER.nr); OUTER.cover = dem.subarray(p, p + OUTER.nc * OUTER.nr);
  const W = { meta: raw.meta, names: raw.names, nodes: raw.nodes, pois: raw.pois.map(([name, x, z, kind]) => ({ name, x, z, kind })) };
  W.edges = raw.edges.map((e, i) => {
    const pts = path(e[11]), n = pts.length / 2, cum = new Float32Array(n);
    for (let k = 1; k < n; k++) cum[k] = cum[k - 1] + Math.hypot(pts[2 * k] - pts[2 * k - 2], pts[2 * k + 1] - pts[2 * k - 1]);
    return { i, a: e[0], b: e[1], c: e[2], w: e[3], sw: e[4], one: e[5], name: raw.names[e[6]], v: e[7], ln: e[8], f: e[9], pk: e[10], pts, cum, len: cum[n - 1] };
  });
  W.buildings = raw.buildings.map((b, i) => {
    const ring = path(b[6]); let cx = 0, cz = 0; for (let k = 0; k < ring.length; k += 2) { cx += ring[k]; cz += ring[k + 1]; }
    return { i, h: b[0] / 10, l: b[1], t: b[2], g: b[3], roof: b[4], tile: b[5], ring, holes: b.slice(7).map(path), x: cx / (ring.length / 2), z: cz / (ring.length / 2) };
  });
  W.groups = raw.groups.map((g, i) => ({ i, fam: g[0], year: g[1], dwell: g[2], units: g[3], com: g[4], name: raw.names[g[5]], floors: g[6], fid: g[7] }));
  W.shops = raw.shops.map((s, i) => ({ i, kind: s[0], k: s[0], x: s[1], z: s[2], yaw: s[3], name: s[4], src: s[5], g: s[6], open: s[7], close: s[8], L: s[9], sub: s[10] }));
  W.homes = raw.homes.map((h, i) => ({ i, type: h[0], x: h[1], z: h[2], yaw: h[3], g: h[4], m2: h[5], price: h[6], street: h[7], year: h[8], fam: h[9], garage: h[10], floor: h[11] }));
  W.lmdoors = Object.fromEntries(raw.lmdoors.map(d => [d[0], { x: d[1], z: d[2], yaw: d[3] }]));
  W.areas = raw.areas.map(a => ({ k: a[0], ring: path(a[1]) }));
  W.walls = raw.walls.map(a => ({ k: a[0], pts: path(a[1]) }));
  W.rails = raw.rails.map(path); W.streams = raw.streams.map(a => ({ w: a[0], pts: path(a[1]) }));
  W.trees = raw.trees; W.lamps = raw.lamps; W.props = raw.props.map(([x, z, yaw, k, w]) => ({ x, z, yaw, k, w }));
  W.bridges = W.edges.filter(e => e.f & FLAG.BRIDGE && e.c < 13);
  for (const e of W.bridges) { e.y0 = groundHeight(e.pts[0], e.pts[1]); e.y1 = groundHeight(e.pts.at(-2), e.pts.at(-1)); }
  buildEdgeHash(W);
  return W;
}

/** Terrain height using the same triangulation as the rendered mesh. */
export function groundHeight(x, z) {
  let g = INNER, fx = (x - g.x0) / g.cell - .5, fz = (z - g.z0) / g.cell - .5;
  if (fx < 0 || fz < 0 || fx >= g.nc - 1 || fz >= g.nr - 1) {
    g = OUTER; fx = clamp((x - g.x0) / g.cell - .5, 0, g.nc - 1.001); fz = clamp((z - g.z0) / g.cell - .5, 0, g.nr - 1.001);
  }
  const c = fx | 0, r = fz | 0, u = fx - c, v = fz - r, i = r * g.nc + c, h = g.h;
  const a = h[i], b = h[i + 1], d = h[i + g.nc], e = h[i + g.nc + 1];
  return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
}
export function coverAt(x, z) {
  const c = Math.floor((x - INNER.x0) / 10), r = Math.floor((z - INNER.z0) / 10);
  return c >= 0 && r >= 0 && c < INNER.nc && r < INNER.nr ? INNER.cover[r * INNER.nc + c] : 0;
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
function buildEdgeHash(W) {
  for (const e of W.edges) for (let k = 0; k < e.pts.length - 2; k += 2) {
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
/** Ground height including bridge decks close to the reference altitude. */
export function surfaceHeight(W, x, z, yRef) {
  let y = groundHeight(x, z);
  if (W.platforms) for (const f of W.platforms) { const h = f(x, z); if (h !== null) y = h; }
  for (const e of W.bridges) {
    const p = e.pts, n = p.length; if (Math.abs(p[0] - x) + Math.abs(p[1] - z) > e.len + 60) continue;
    for (let k = 0; k < n - 2; k += 2) {
      const [d, t] = segDist(x, z, p[k], p[k + 1], p[k + 2], p[k + 3]);
      if (d < e.w / 2 + 1) { const s = (e.cum[k / 2] + t * (e.cum[k / 2 + 1] - e.cum[k / 2])) / e.len, dy = lerp(e.y0, e.y1, s) + .08; if (dy > y && yRef > dy - 1.6) y = dy; }
    }
  }
  return y;
}
/** 0 asphalt/paving, 1 dirt track, 2 open ground. */
export function surfaceType(x, z) {
  const n = nearestEdge(x, z, null, 0); 
  if (n && n.d < n.e.w / 2 + n.e.sw + .5) return n.e.c === 9 || n.e.c === 12 ? 1 : 0;
  const c = coverAt(x, z); return c === COVER.URBAN || c === COVER.INDUSTRY || c === COVER.PLAZA || c === COVER.PARKING ? 0 : 2;
}
