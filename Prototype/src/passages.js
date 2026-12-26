// Covered ways that people walk through: the pedestrian underpass with the coloured canopy and the arcade between Calle Ancha and the Paseo.
// A passage is a line of points with a width, a floor and a clear height. The terrain is cut down to its floor, the buildings above it are opened,
// and the ground that the cut removed is laid again on top, so that streets and gardens over it stay where they were.
import { sod, hole } from './cuts.js';
import { groundHeight, edgePoint, nearestEdge, segDist, hashEdge, profileY } from './data.js';

export class Passage {
  constructor(o) {
    Object.assign(this, { hw: 2, H: 2.7, lid: 'none' }, o); const P = this.pts, n = P.length; this.cum = [0]; for (let i = 1; i < n; i++) this.cum[i] = this.cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); this.len = this.cum[n - 1];
    // Corners are mitred, so walls stay parallel on both sides of a turn.
    this.nrm = P.map((p, i) => { const d = k => { const a = P[k], b = P[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, u = d(Math.max(0, i - 1)), v = d(Math.min(n - 2, i)), x = u[0] + v[0], z = u[1] + v[1], l = Math.hypot(x, z), c = (x * u[0] + z * u[1]) / l; return [x / l / c, z / l / c]; });
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } const m = this.hw + 6; this.bb = [x0 - m, z0 - m, x1 + m, z1 + m];
  }
  /** Nearest point of the axis: distance along it, signed offset (positive to the left of the direction of travel). */
  project(x, z) { const P = this.pts; let b = null; for (let i = 0; i < P.length - 1; i++) { const [d, t] = segDist(x, z, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1]); if (!b || d < b.d - 1e-6) { const L = this.cum[i + 1] - this.cum[i], dx = (P[i + 1][0] - P[i][0]) / L, dz = (P[i + 1][1] - P[i][1]) / L; b = { d, s: this.cum[i] + t * L, i, t, v: (x - P[i][0]) * -dz + (z - P[i][1]) * dx, u: (x - P[i][0]) * dx + (z - P[i][1]) * dz }; } } return b; }
  /** Point of the axis at distance s, moved sideways by v. */
  point(s, v = 0) { const P = this.pts; let i = 0; while (i < P.length - 2 && this.cum[i + 1] < s) i++; const t = (s - this.cum[i]) / (this.cum[i + 1] - this.cum[i]), n = [0, 1].map(k => this.nrm[i][k] + (this.nrm[i + 1][k] - this.nrm[i][k]) * t), e = 1e-3; void e; return [P[i][0] + (P[i + 1][0] - P[i][0]) * t + n[0] * v, P[i][1] + (P[i + 1][1] - P[i][1]) * t + n[1] * v]; }
  floor(s) { const K = this.prof; if (s <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (s <= K[i][0]) return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * (s - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return K[K.length - 1][1]; }
  within(x, z, m = 0) { const q = this.bb; if (x < q[0] || z < q[1] || x > q[2] || z > q[3]) return null; const p = this.project(x, z), L = this.cum[p.i + 1] - this.cum[p.i]; if (p.d > this.hw + m || p.i === 0 && p.u < -.02 || p.i === this.pts.length - 2 && p.u > L + .02) return null; return p; }
}

/** Reads the passages of the overrides, fixes their floors and cuts the terrain. Called by the placement pass before anything is drawn. */
/** Ground put back over a tunnel where the source model left an open trench. Runs before the walls beside it are measured. */
export function coverPassages(W, list, carve) { for (const o of list) if (o.cover) { const p = new Passage(o), K = o.cover, y = s => { let i = 0; while (i < K.length - 2 && K[i + 1][0] < s) i++; return K[i][1] + (K[i + 1][1] - K[i][1]) * Math.min(1, Math.max(0, (s - K[i][0]) / (K[i + 1][0] - K[i][0]))); }, a = K[0][0], b = K[K.length - 1][0], c = p.point((a + b) / 2); carve(c[0], c[1], (b - a) / 2 + p.hw + 8, (x, z, h) => { const q = p.project(x, z); if (q.s < a || q.s > b || q.d > p.hw + 6) return h; const n = nearestEdge(x, z, e => e.c < 9 && !(e.f & 5), 1), r = n && n.d < n.e.w / 2 + n.e.sw + 1.6 ? profileY(n.e, n.s) : null; return r !== null && Math.abs(r - h) < 6 && r > y(q.s) - 1.2 ? r - .02 : Math.max(h, y(q.s) - Math.max(0, q.d - p.hw - 3) * .7); }); } }
export function digPassages(W, list, carve) {
  W.passages = list.map(o => new Passage(o)); for (const p of W.passages) {
    if (p.level) p.prof = p.level.map(q => [...q]); else if (p.slope) { const K = [], [f, to] = p.slope; for (let s = 0; s < f; s += 1.5) K.push([s, groundHeight(...p.point(s)) + .03]); const y0 = groundHeight(...p.point(f)) + .03; K.push([f, y0], [p.len, to]); p.prof = K; } else { const n = Math.max(2, Math.round(p.len / 4)), K = []; for (let i = 0; i <= n; i++) { const s = p.len * i / n; let y = -1e9; for (const v of [-p.hw * .8, 0, p.hw * .8]) y = Math.max(y, groundHeight(...p.point(s, v))); K.push([s, y + .03]); } for (let k = 0; k < 3; k++) for (let i = 1; i < K.length - 1; i++) K[i][1] = Math.max(K[i][1], (K[i - 1][1] + K[i + 1][1]) / 2); K[0][1] = groundHeight(...p.point(0)) + .02; K[n][1] = groundHeight(...p.point(p.len)) + .02; p.prof = K; }
    // Ground beside and above the cut, kept from before it was dug.
    if (p.lid !== 'none' || p.slope || p.cut) { const S = 1.2, R = p.hw + (p.lid === 'ground' ? 3.7 : 3); p.top = []; for (let s = 0; s <= p.len; s += S) { const row = []; for (let k = 0; k <= 8; k++) row.push(groundHeight(...p.point(s, -R + 2 * R * k / 8))); p.top.push(row); } p.topS = S; p.topR = R; }
  }
  for (const p of W.passages) {   // every height is read before the first cut, so neighbouring cuts do not see each other
    // Where the ground over a tunnel is thick enough it is left alone; the slope that joins it to the open cut is taken out and turf closes the gap.
    if (p.lid === 'ground') { const ok = i => Math.min(...p.top[i].slice(5, 8)) - p.floor(i * p.topS) - p.H > .38; let a = -1, b = -1; for (let i = 0; i < p.top.length; i++) if (ok(i) && i * p.topS > (p.mouth || 0)) { if (a < 0) a = i; b = i; } else if (a >= 0) break; if (b - a > 4) { p.keep = [a * p.topS + .6, b * p.topS - .6]; const [u, v] = p.keep, D = p.doors; hole(W, p.bb, (x, z) => { const q = p.project(x, z), s = q.s; if (groundHeight(x, z) < p.floor(s) - .03) return false; return s > u - 1.9 && s < v + 1.9 && q.d < p.hw + (s < u + 1.3 || s > v - 1.3 ? 2.4 : .6) || D && s > D[0] - 1.2 && s < D[1] + 1.2 && q.d < p.hw + 2.4; }); } }
    const c = p.point(p.len / 2); carve(c[0], c[1], p.len / 2 + p.hw + 7, (x, z, h) => { const q = p.project(x, z); if (q.d > p.hw + (p.lid === 'ground' ? 1.8 : 1.25) || q.s <= .4 || q.s >= p.len - .4 || p.keep && q.s > p.keep[0] && q.s < p.keep[1]) return h; return Math.min(h, p.floor(q.s) - .14); });
    for (const i of p.edges || []) { const e = W.edges[i]; e.passage = p; const n = Math.max(2, Math.ceil(e.len / 3)); e.prof = Float32Array.from({ length: n + 1 }, (_, k) => { const q = edgePoint(e, e.len * k / n, 1, 0, {}); return p.floor(p.project(q.x, q.z).s); }); }
    if (p.path) addPath(W, p);
  }
  // Streets that run between walls below the tracks: the band behind the walls is cut to street level, so no slope of the terrain model spills over the pavement.
  for (const c of W.cutWalls || []) { const e = W.edges[c.edge], m = edgePoint(e, (c.s0 + c.s1) / 2, 1, 0, {}), R = e.w / 2 + e.sw + 1.7; carve(m.x, m.z, (c.s1 - c.s0) / 2 + 8, (x, z, h) => { let b = null; for (let i = 0; i < e.pts.length - 2; i += 2) { const [d, t] = segDist(x, z, e.pts[i], e.pts[i + 1], e.pts[i + 2], e.pts[i + 3]); if (!b || d < b.d) b = { d, s: e.cum[i / 2] + t * (e.cum[i / 2 + 1] - e.cum[i / 2]) }; } if (b.d > R + (b.s > 24 && b.s < 52 ? 1.6 : 0) || b.s < c.s0 || b.s > c.s1) return h; const y = profileY(e, b.s); return Math.min(h, y); }); }
  // Openings in the buildings: any wall inside the plan of the passage starts above its ceiling.
  W.opening = (x, z, m = 0) => { for (const p of W.passages) { if (!p.open) continue; const q = p.within(x, z, m); if (q) return p.floor(q.s) + p.H; } return null; };
}
/** Adds the passage to the network of footpaths, joined to the nearest existing node of a footway at each end. */
function addPath(W, p) {
  const P = p.pts, node = (x, z) => { let b = -1, bd = 3; for (const e of W.edges) { if (e.c < 10) continue; for (const [n, k] of [[e.a, 0], [e.b, e.pts.length - 2]]) { const d = Math.hypot(e.pts[k] - x, e.pts[k + 1] - z); if (d < bd) { bd = d; b = n; } } } if (b >= 0) return b; W.nodes.push([x, z]); return W.nodes.length - 1; };
  const pts = Float32Array.from(P.flatMap(q => [q[0], q[1]])), cum = Float32Array.from(p.cum), e = { ...W.edges.find(q => q.c === 10), i: W.edges.length, c: 10, w: Math.min(3, p.hw * 1.3), sw: 0, f: 8, name: p.name || '', pts, cum, len: p.len, prof: null, decks: undefined, ramp: undefined, passage: p }; e.a = node(...P[0]); e.b = node(...P[P.length - 1]); W.edges.push(e); hashEdge(e); p.edge = e;
}
/** Walking heights: the floor below, the kept ground above. */
export const passageFloor = p => (x, z, ref) => {
  const R = p.topR || p.hw, b = p.bb; if (x < b[0] || z < b[1] || x > b[2] || z > b[3]) return null; const q = p.project(x, z); if (q.d > R || q.u < -.3 && q.i === 0 || q.i === p.pts.length - 2 && q.u > p.cum[q.i + 1] - p.cum[q.i] + .3) return null; const f = p.floor(q.s); if (q.d <= p.hw + .1 && ref < f + p.H - .4) return f; const t = p.lidAt ? p.lidAt(q.s, q.v) : null; return t !== null && ref > t - 1.2 ? t : null;
};
/** Ground kept over a passage at distance s and offset v, or null where it is open. */
export function lidHeight(p, s, v) { if (!p.top) return null; const R = p.topR, i = Math.min(p.top.length - 1.001, Math.max(0, s / p.topS)), k = Math.min(7.999, Math.max(0, (v + R) / (2 * R) * 8)), a = i | 0, b = k | 0, g = (m, n) => p.top[Math.min(p.top.length - 1, m)][n], y0 = g(a, b) + (g(a, b + 1) - g(a, b)) * (k - b), y1 = g(a + 1, b) + (g(a + 1, b + 1) - g(a + 1, b)) * (k - b); return y0 + (y1 - y0) * (i - a); }
/** Turf over a passage or beside an open cut, between two offsets. */
export function turf(W, p, a, b, v0, v1, y) { for (let s = a; s < b - .01; s += 1) for (let i = 0; i < 2; i++) { const t = Math.min(b, s + 1), u = v0 + (v1 - v0) * i / 2, w = v0 + (v1 - v0) * (i + 1) / 2, q = (S, v) => { const [x, z] = p.point(S, v); return [x, y(S, v), z]; }; sod(W, q(s, u), q(s, w), q(t, w), q(t, u)); } }
export const onDeck = (x, z) => { const n = nearestEdge(x, z, e => e.c < 9 && !(e.f & 1) || e.decks?.length > 0, 0); return !!n && n.d < n.e.w / 2 + n.e.sw + .4; };
