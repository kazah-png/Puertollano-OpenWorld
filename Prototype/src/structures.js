// Civil works: railway track and overhead line, bridge decks, viaducts, retaining walls and stairs.
import * as THREE from 'three';
import { groundHeight, nearestEdge, profileY, deckAt, edgeY, rng } from './data.js';
import { addSegment, addCircle } from './collide.js';

const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const COL = { ballast: lin('#746d63'), sleeper: lin('#7a7268'), rail: lin('#a7a29c'), asphalt: [.088, .087, .088], walk: [.375, .35, .315], kerb: [.5, .49, .47], conc: lin('#b3aca0'), dark: lin('#8f897e'), stone: lin('#a99c84'), iron: [.05, .07, .065], galv: lin('#8d9395'), white: lin('#d8d5cc'), brick: lin('#9a5b43') };

class Chunks {                                                        // geometry grouped in 500 m squares so far ones are culled
  constructor() { this.m = new Map(); }
  /** Same as quad, with texture coordinates (used by the track bed). */
  tquad(a, b, c, d, v0, v1) { const g = this.at(a[0], a[2]), v = g.P.length / 3; (g.U ||= []).push(0, v0, 1, v0, 1, v1, 0, v1); g.P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { g.N.push(0, 1, 0); g.C.push(1, 1, 1); } g.I.push(v, v + 1, v + 2, v, v + 2, v + 3); }
  at(x, z) { const k = Math.floor(x / 500) + ',' + Math.floor(z / 500); let c = this.m.get(k); if (!c) this.m.set(k, c = { P: [], N: [], C: [], I: [] }); return c; }
  quad(a, b, c, d, col, n) { const g = this.at(a[0], a[2]), v = g.P.length / 3; if (!n) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2]; n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l); } g.P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { g.N.push(...n); g.C.push(...col); } g.I.push(v, v + 1, v + 2, v, v + 2, v + 3); }
  /** Prism between two cross-sections given as lists of points in the same order (closed loop). */
  loft(A, B, col, caps = true) { const n = A.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.quad(A[i], B[i], B[j], A[j], col); } if (caps && n === 4) { this.quad(A[0], A[1], A[2], A[3], col); this.quad(B[3], B[2], B[1], B[0], col); } }
  bar(a, b, r, col) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], h = Math.hypot(dx, dz); let ux = h > 1e-3 ? -dz / h : 1, uz = h > 1e-3 ? dx / h : 0; const L = Math.hypot(dx, dy, dz) || 1, wx = -dy / L * uz * 1, wy = (dz / L) * ux * -1 + (dx / L) * uz, wz = dy / L * ux; const q = p => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [p[0] + ux * s * r + wx * t * r, p[1] + wy * t * r, p[2] + uz * s * r + wz * t * r]); this.loft(q(a), q(b), col); }
  box(x, y, z, w, h, d, yaw, col) { const c = Math.cos(yaw), s = Math.sin(yaw), q = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c], K = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(k => q(...k)), A = K.map(k => [k[0], y, k[1]]), B = K.map(k => [k[0], y + h, k[1]]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(A[i], B[i], B[j], A[j], col); } this.quad(B[0], B[3], B[2], B[1], col); this.quad(A[0], A[1], A[2], A[3], col); }
  build(group, mat, cast = true) { for (const c of this.m.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(c.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c.C, 3)); if (c.U) g.setAttribute('uv', new THREE.Float32BufferAttribute(c.U, 2)); g.setIndex(c.I); const o = new THREE.Mesh(g, mat); o.castShadow = cast; o.receiveShadow = true; o.matrixAutoUpdate = false; group.add(o); } }
}
const line = (w, s) => { let k = 0; const c = w.cum; while (k < c.length - 2 && c[k + 1] < s) k++; const L = c[k + 1] - c[k] || 1, t = (s - c[k]) / L, p = w.pts, dx = (p[2 * k + 2] - p[2 * k]) / L, dz = (p[2 * k + 3] - p[2 * k + 1]) / L; return { x: p[2 * k] + (p[2 * k + 2] - p[2 * k]) * t, z: p[2 * k + 1] + (p[2 * k + 3] - p[2 * k + 1]) * t, dx, dz }; };

/** Ballast with concrete sleepers every 60 cm: 3.2 m across, 2.4 m along. */
function trackTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(4); g.fillStyle = '#7d756a'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) { const v = 78 + r() * 92 | 0; g.fillStyle = `rgb(${v + 8},${v},${v - 9})`; g.fillRect(r() * 256, r() * 256, 1.5 + r() * 3, 1.5 + r() * 3); }
  for (let i = 0; i < 4; i++) { const y = i * 64 + 22; g.fillStyle = 'rgba(30,26,22,.45)'; g.fillRect(26, y - 2, 204, 25); g.fillStyle = '#a9a398'; g.fillRect(28, y, 200, 20); g.fillStyle = '#8c857a'; g.fillRect(96, y + 2, 64, 16); g.fillStyle = '#4a4038'; for (const x of [55, 71, 184, 200]) g.fillRect(x - 3, y + 5, 6, 10); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

export class Structures {
  constructor(W, group) {
    this.W = W; this.S = new Chunks(); this.B = new Chunks(); this.stats = { decks: 0, piers: 0, stairs: 0, masts: 0, walls: 0 };
    this.tracks(); for (const d of W.decks) this.deck(d); for (const r of W.rwalls) this.wall(r); for (const e of W.edges) if (e.c >= 10) this.stairs(e);
    for (const p of W.plats) this.platform(p); for (const c of W.canopies) this.canopy(c);
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, side: THREE.DoubleSide }); this.S.build(group, this.mat); this.B.build(group, new THREE.MeshStandardMaterial({ map: trackTexture(), roughness: .95 }), false); this.S = this.B = null;
  }
  tracks() {
    for (const r of this.W.rails) {
      if (r.f & 2) continue; const S = this.S, n = Math.max(1, Math.round(r.len / 8)); let P = null, sm = 0;
      for (let i = 0; i <= n; i++) {
        const s = r.len * i / n, q = line(r, s), y = profileY(r, s), hid = groundHeight(q.x, q.z) > y + 1.5, c = o => [q.x - q.dz * o, q.z + q.dx * o], K = [[-2.3, -.32], [-1.6, .02], [1.6, .02], [2.3, -.32]].map(([o, h]) => { const [x, z] = c(o); return [x, y + h, z]; }), T = [-.86, -.80, .80, .86].map(o => { const [x, z] = c(o); return [x, y + .17, z]; }), Z = [-1.6, 1.6].map(o => { const [x, z] = c(o); return [x, y + .025, z]; });
        if (P && !hid && !P.hid) { for (const k of [0, 2]) S.quad(P.K[k], P.K[k + 1], K[k + 1], K[k], COL.ballast, [0, 1, 0]); this.B.tquad(P.Z[0], P.Z[1], Z[1], Z[0], P.s / 2.4, s / 2.4); S.quad(P.T[0], P.T[1], T[1], T[0], COL.rail, [0, 1, 0]); S.quad(P.T[2], P.T[3], T[3], T[2], COL.rail, [0, 1, 0]); }
        if (r.f & 1 && !hid && s - sm > 52 && Math.abs(q.x) < 5000 && Math.abs(q.z) < 7000) { const [mx, mz] = c(3.1), n2 = nearestEdge(mx, mz, e => e.c < 9, 0); if ((!n2 || n2.d > n2.e.w / 2 + 1.5) && groundHeight(mx, mz) > y - 2.2) { const g = Math.max(groundHeight(mx, mz), y - 1), [ax, az] = c(-.3); S.bar([mx, g - .5, mz], [mx, y + 7.6, mz], .11, COL.galv); S.bar([mx, y + 7, mz], [ax, y + 6.7, az], .045, COL.galv); S.bar([mx, y + 5.9, mz], [ax, y + 6.7, az], .035, COL.galv); sm = s; this.stats.masts++; addCircle(mx, mz, .15, g - 1, g + 7); if (P && P.w) { S.bar([P.w[0], P.w[1] + 5.6, P.w[2]], [q.x, y + 5.6, q.z], .012, COL.iron); S.bar([P.w[0], P.w[1] + 6.7, P.w[2]], [q.x, y + 6.7, q.z], .012, COL.iron); } P = P || {}; P.nw = [q.x, y, q.z]; } }
        P = { K, T, Z, s, hid, w: P && (P.nw || P.w) };
      }
    }
  }
  deck(d) {
    const { w, s0, s1, hw, rail } = d, S = this.S, L = s1 - s0, n = Math.max(1, Math.ceil(L / 3)), foot = !rail && w.c >= 10, th = foot ? .32 : .85, ph = rail ? .55 : foot ? 1.05 : .95, top = foot ? COL.walk : rail ? COL.ballast : COL.asphalt; let P = null; this.stats.decks++; const mid = line(w, (s0 + s1) / 2), side = o => rail && this.W.rails.some(r => r !== w && Math.abs(r.pts[0] - mid.x) < r.len + 30 && this.dRail(r, mid.x - mid.dz * o, mid.z + mid.dx * o) < 2.6), skL = side(-4.4), skR = side(4.4);
    for (let i = 0; i <= n; i++) {
      const s = s0 + L * i / n, q = line(w, s), y = profileY(w, s) + (rail ? -.34 : .04), c = (o, h) => [q.x - q.dz * o, y + h, q.z + q.dx * o], R = w.w ? w.w / 2 : hw;
      const V = { e: c(-hw, 0), f: c(hw, 0), a: c(-R, 0), b: c(R, 0), lo: c(-hw + .1, -th), lp: c(hw - .1, -th), pl: [c(-hw, 0), c(-hw, ph), c(-hw + .22, ph), c(-hw + .22, 0)], pr: [c(hw - .22, 0), c(hw - .22, ph), c(hw, ph), c(hw, 0)], ta: c(-hw, 0), y };
      if (P) {
        S.quad(P.a, P.b, V.b, V.a, top, [0, 1, 0]); if (R < hw - .01) { S.quad(P.e, P.a, V.a, V.e, COL.walk, [0, 1, 0]); S.quad(P.b, P.f, V.f, V.b, COL.walk, [0, 1, 0]); }
        S.quad(P.e, V.e, V.lo, P.lo, COL.conc); S.quad(P.f, P.lp, V.lp, V.f, COL.conc); S.quad(P.lo, V.lo, V.lp, P.lp, COL.dark, [0, -1, 0]);
        if (foot) for (const [a, b] of [[P.pl, V.pl], [P.pr, V.pr]]) { S.bar(a[1], b[1], .035, COL.iron); S.bar([a[1][0], a[1][1] - .5, a[1][2]], [b[1][0], b[1][1] - .5, b[1][2]], .02, COL.iron); S.bar(a[0], a[1], .03, COL.iron); }
        const gap = o => { if (rail) return false; const m = line(w, s - L / n / 2), x = m.x - m.dz * o, z = m.z + m.dx * o, q = nearestEdge(x, z, e => e !== w && e.c < 10, 0); return !!q && q.d < q.e.w / 2 + .6 && Math.abs(edgeY(q.e, q.s, x, z) - y) < 1.3; }, gl = gap(-hw + .1), gr = gap(hw - .1);
        if (foot) ;
        else { if (!skL && !gl) S.loft(P.pl, V.pl, COL.conc, i === 1 || i === n); if (!skR && !gr) S.loft(P.pr, V.pr, COL.conc, i === 1 || i === n); if (!rail) for (const k of [gl ? 0 : 'pl', gr ? 0 : 'pr']) if (k) S.bar([P[k][1][0], P[k][1][1] + .25, P[k][1][2]], [V[k][1][0], V[k][1][1] + .25, V[k][1][2]], .04, COL.galv); }
        const lo = Math.min(P.y, V.y), hi = Math.max(P.y, V.y); if (!gl) addSegment(P.pl[0][0], P.pl[0][2], V.pl[0][0], V.pl[0][2], lo - .3, hi + 1.4); if (!gr) addSegment(P.pr[3][0], P.pr[3][2], V.pr[3][0], V.pr[3][2], lo - .3, hi + 1.4);
      }
      P = V;
    }
    const step = foot ? 14 : 17, np = Math.max(0, Math.round(L / step) - 1);             // piers stand clear of the street or track below
    for (let i = 1; i <= np; i++) for (const sh of [0, 3, -3, 5.5, -5.5]) {
      const s = s0 + L * i / (np + 1) + sh, q = line(w, s), y = profileY(w, s) - th, g = groundHeight(q.x, q.z); if (y - g < 2) break; const near = nearestEdge(q.x, q.z, e => e !== w && e.a !== w.a && e.b !== w.b && e.c < 13, 1); if (near && near.d < near.e.w / 2 + near.e.sw * .5 + 1.4) continue; if (!rail && this.W.rails.some(r => Math.abs(r.pts[0] - q.x) < r.len + 50 && this.dRail(r, q.x, q.z) < 3.4)) continue;
      const yaw = Math.atan2(q.dx, q.dz); if (foot) { S.box(q.x, g - .5, q.z, .5, y - g + .5, .5, yaw, COL.conc); addCircle(q.x, q.z, .35, g - 1, y); } else { S.box(q.x, y - .9, q.z, hw * 2 - .6, .9, 1.3, yaw, COL.conc); S.box(q.x, g - .8, q.z, Math.min(hw * 1.3, 6), y - g, 1.0, yaw, COL.dark); const r = Math.min(hw * 1.3, 6) / 2; addSegment(q.x - q.dz * r, q.z + q.dx * r, q.x + q.dz * r, q.z - q.dx * r, g - 1, y); } this.stats.piers++; break;
    }
  }
  prism(ring, y0, y1, side, top) { const S = this.S, n = ring.length / 2, V = []; let ar = 0; for (let i = 0, j = n - 1; i < n; j = i++) ar += ring[2 * j] * ring[2 * i + 1] - ring[2 * i] * ring[2 * j + 1]; for (let i = 0; i < n; i++) V.push(new THREE.Vector2(ring[2 * i], ring[2 * i + 1])); for (let i = 0; i < n; i++) { const a = V[i], b = V[(i + 1) % n], q = [[a.x, y0, a.y], [b.x, y0, b.y], [b.x, y1, b.y], [a.x, y1, a.y]]; S.quad(...(ar > 0 ? q.reverse() : q), side); } let f = []; try { f = THREE.ShapeUtils.triangulateShape(V, []); } catch { return; } for (const t of f) { let [a, b, c] = t.map(i => V[i]); if ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0) [b, c] = [c, b]; const T = (p, q, r, y, col, u) => S.quad([p.x, y, p.y], [q.x, y, q.y], [r.x, y, r.y], [r.x, y, r.y], col, [0, u, 0]); T(a, b, c, y1, top, 1); T(a, c, b, y0, side, -1); } }
  /** Station platform: height from the nearest track, kerb line, shelter over the middle, walkable. */
  platform(p) {
    const n = p.length / 2, closed = Math.hypot(p[0] - p[2 * n - 2], p[1] - p[2 * n - 1]) < .5; let ring = p; if (!closed) { const L = [], R = []; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = p[2 * b] - p[2 * a], dz = p[2 * b + 1] - p[2 * a + 1], l = Math.hypot(dx, dz) || 1; L.push(p[2 * i] - dz / l * 2.2, p[2 * i + 1] + dx / l * 2.2); R.unshift(p[2 * i] + dz / l * 2.2, p[2 * i + 1] - dx / l * 2.2); } ring = [...L, ...R]; } else ring = Array.from(p).slice(0, 2 * n - 2);
    const m = ring.length / 2; let cx = 0, cz = 0; for (let i = 0; i < m; i++) { cx += ring[2 * i] / m; cz += ring[2 * i + 1] / m; } let r = null, bd = 60; for (const q of this.W.rails) { if (Math.abs(q.pts[0] - cx) > q.len + 80) continue; const D = this.dRail(q, cx, cz); if (D < bd) { bd = D; r = q; } } if (!r) return; let bs = 0, b = 1e9; for (let s = 0; s < r.len; s += 5) { const q = line(r, s), D = Math.hypot(q.x - cx, q.z - cz); if (D < b) { b = D; bs = s; } } const y = profileY(r, bs) + .72; this.prism(ring, y - 1.8, y, COL.conc, COL.walk); this.stats.platforms = (this.stats.platforms || 0) + 1;
    let ux = 1, uz = 0, lo = 0, hi = 0, wd = 0; { let L = 0; for (let i = 0; i < m; i++) { const j = (i + 1) % m, x = ring[2 * j] - ring[2 * i], z = ring[2 * j + 1] - ring[2 * i + 1], l = Math.hypot(x, z); if (l > L) { L = l; ux = x / l; uz = z / l; } } for (let i = 0; i < m; i++) { const x = ring[2 * i] - cx, z = ring[2 * i + 1] - cz, u = x * ux + z * uz; lo = Math.min(lo, u); hi = Math.max(hi, u); wd = Math.max(wd, Math.abs(-x * uz + z * ux)); } }
    const inside = (x, z) => { let c = false; for (let i = 0, j = m - 1; i < m; j = i++) if ((ring[2 * i + 1] > z) !== (ring[2 * j + 1] > z) && x < (ring[2 * j] - ring[2 * i]) * (z - ring[2 * i + 1]) / (ring[2 * j + 1] - ring[2 * i + 1]) + ring[2 * i]) c = !c; return c; }, half = Math.min(32, (hi - lo) * .3), at = (u, v) => [cx + ux * u - uz * v, cz + uz * u + ux * v], w = Math.min(2.6, Math.max(1.4, wd * .7)), yaw = Math.atan2(ux, uz);
    let any = 0; for (let u = -half; u < half; u += 8) { const [x, z] = at(u, 0), [x2, z2] = at(u + 8, 0); if (!inside(x, z)) continue; any = 1; this.S.box(x, y, z, .22, 3.4, .22, yaw, COL.iron); addCircle(x, z, .18, y - .5, y + 3); if (inside(x2, z2)) { const mx = (x + x2) / 2, mz = (z + z2) / 2; this.S.box(mx, y + 3.4, mz, w * 2, .16, 8.05, yaw, COL.galv); this.S.box(mx, y, mz, .5, .45, 2, yaw, COL.brick); } }
    (this.W.platforms ||= []).push((x, z, ref) => ref > y - 1.6 && Math.abs(x - cx) + Math.abs(z - cz) < (hi - lo) + 20 && inside(x, z) ? y : null);
  }
  /** Open canopy on columns; over a forecourt it also gets pumps. */
  canopy(c) {
    const r = c.ring, n = r.length / 2; let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += r[2 * i] / n; cz += r[2 * i + 1] / n; } const g = groundHeight(cx, cz), y = g + (c.fuel ? 5.1 : 3.4), F = [[.55, .12, .08], [.10, .26, .42], [.62, .60, .56], [.12, .34, .22]][Math.floor(Math.abs(cx * 7.3 + cz)) % 4]; this.prism(r, y, y + (c.fuel ? .85 : .25), c.fuel ? F : COL.galv, COL.white); let ux = 1, uz = 0, L = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, x = r[2 * j] - r[2 * i], z = r[2 * j + 1] - r[2 * i + 1], l = Math.hypot(x, z); if (l > L) { L = l; ux = x / l; uz = z / l; } } const yaw = Math.atan2(ux, uz);
    for (let i = 0; i < n; i++) { if (n > 6 && i % 2) continue; const x = cx + (r[2 * i] - cx) * .72, z = cz + (r[2 * i + 1] - cz) * .72, b = groundHeight(x, z); this.S.box(x, b - .3, z, .3, y - b + .35, .3, yaw, COL.white); addCircle(x, z, .25, b - .5, y); }
    if (c.fuel) for (const u of L > 11 ? [-L * .24, L * .24] : [0]) { const x = cx + ux * u, z = cz + uz * u, b = groundHeight(x, z); this.S.box(x, b - .1, z, 1.3, .26, 4.4, yaw, COL.kerb); for (const v of [-1.1, 1.1]) { const px = x + ux * v, pz = z + uz * v; this.S.box(px, b + .15, pz, .55, 1.55, .95, yaw, COL.white); this.S.box(px, b + 1.2, pz, .57, .3, .7, yaw, COL.iron); this.S.box(px, b + 1.7, pz, .58, .22, .98, yaw, F); addCircle(px, pz, .6, b - .5, b + 2); } this.stats.pumps = (this.stats.pumps || 0) + 2; }
  }
  dRail(r, x, z) { let b = 1e9; const p = r.pts; for (let k = 0; k < p.length - 2; k += 2) { const dx = p[k + 2] - p[k], dz = p[k + 3] - p[k + 1], t = Math.max(0, Math.min(1, ((x - p[k]) * dx + (z - p[k + 1]) * dz) / (dx * dx + dz * dz || 1))); b = Math.min(b, Math.hypot(x - p[k] - dx * t, z - p[k + 1] - dz * t)); } return b; }
  wall(r) {
    const S = this.S, plain = r[0]; r = r.slice(1); this.stats.walls++;
    for (let k = 0; k + 4 < r.length; k += 4) {
      const [ax, az, a0, a1, bx, bz, b0, b1] = r.slice(k, k + 8), L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L * .14, nz = (bx - ax) / L * .14, sec = (x, z, lo, hi) => [[x - nx, lo - .5, z - nz], [x - nx, hi + .12, z - nz], [x + nx, hi + .12, z + nz], [x + nx, lo - .5, z + nz]];
      S.loft(sec(ax, az, a0, a1), sec(bx, bz, b0, b1), COL.stone); if (plain) { addSegment(ax, az, bx, bz, Math.min(a0, b0) - .5, Math.max(a1, b1) - .3); continue; } const p = (x, z, y) => [x, y, z]; for (const h of [.55, 1.02]) S.bar(p(ax, az, a1 + h), p(bx, bz, b1 + h), .025, COL.iron); S.bar(p(ax, az, a1), p(ax, az, a1 + 1.02), .03, COL.iron); if (k + 8 >= r.length) S.bar(p(bx, bz, b1), p(bx, bz, b1 + 1.02), .03, COL.iron);
      addSegment(ax, az, bx, bz, Math.min(a0, b0) - .5, Math.max(a1, b1) + 1.3);
    }
  }
  stairs(e) {
    const steps = e.c === 13, Y = (s, q) => deckAt(e, s) ? profileY(e, s) + .04 : groundHeight(q.x, q.z), n0 = Math.max(1, Math.round(e.len / 2)); let any = false;
    for (let i = 0; i < n0; i++) {
      const s = e.len * i / n0, t = e.len * (i + 1) / n0, a = line(e, s), b = line(e, t), ya = Y(s, a), yb = Y(t, b), sl = Math.abs(yb - ya) / (t - s); if (sl < (steps ? .1 : .3)) continue; any = true;
      const n = Math.max(1, Math.round(Math.abs(yb - ya) / .165)), h = e.w / 2, S = this.S;
      for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n, y = Math.max(ya + (yb - ya) * u0, ya + (yb - ya) * u1) + .02, A = [a.x + (b.x - a.x) * u0, a.z + (b.z - a.z) * u0], B = [a.x + (b.x - a.x) * u1, a.z + (b.z - a.z) * u1], c = (p, o, v) => [p[0] - a.dz * o, v, p[1] + a.dx * o]; S.loft([c(A, -h, y - .45), c(A, -h, y), c(A, h, y), c(A, h, y - .45)], [c(B, -h, y - .45), c(B, -h, y), c(B, h, y), c(B, h, y - .45)], k % 2 ? COL.walk : COL.kerb); }
      if (!deckAt(e, (s + t) / 2)) for (const o of [-h, h]) { const p = (q, y) => [q.x - a.dz * o, y, q.z + a.dx * o]; S.bar(p(a, ya + .95), p(b, yb + .95), .03, COL.iron); S.bar(p(a, ya), p(a, ya + .95), .025, COL.iron); }
    }
    if (any) this.stats.stairs++;
  }
}
