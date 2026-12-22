// Walkable bullring at its real position. Diameter, arena size and the roofed western stand were read from the PNOA orthophoto;
// wall design, gates, tiers and everything below the stands are an architectural approximation, not a survey.
import * as THREE from 'three';
import { Mesher } from './build3d.js';
import { addSegment } from './collide.js';
import { groundHeight, wrapPi } from './data.js';
const X = 71, Z = -1382, R0 = 24, RB = 24.6, R1 = 27, R2 = 41.4, R3 = 43, GATES = [Math.PI * .5, .15], GW = 2.4, STAIRS = [Math.PI * .3, -Math.PI * .3, Math.PI * .72, -Math.PI * .72], SW = 1.5, TIER = .82, RISE = .4;
const near = (a, L, w, r) => L.some(g => Math.abs(wrapPi(a - g)) * r < w);
export class Arena {
  constructor(W, scene) {
    W.buildings = W.buildings.filter(b => !(Math.hypot(b.x - X, b.z - Z) < 25)); let y0 = -1e9; for (let i = 0; i < 48; i++) for (const r of [0, 12, 24, 36, 43]) y0 = Math.max(y0, groundHeight(X + Math.cos(i * .131) * r, Z + Math.sin(i * .131) * r)); y0 += .06; this.x = X; this.z = Z; this.y = y0; this.r = R0;
    const H = (x, z) => { const dx = x - X, dz = z - Z, r = Math.hypot(dx, dz); if (r > 50) return null; const a = Math.atan2(dz, dx), g = groundHeight(x, z); if (r > R3 + .3) return y0 + (g - y0) * Math.min(1, (r - R3 - .3) / 6.4); if (r < R1 || near(a, GATES, GW, r)) return r > RB + .5 && r < R1 && near(a, STAIRS, SW, r) ? y0 + Math.max(0, r - RB - .5) * .63 : y0; return y0 + 1.2 + Math.floor((Math.min(r, R2) - R1) / TIER) * RISE; }; W.platforms = [...(W.platforms || []), H];
    const m = new Mesher(), sand = '#c9a468', wall = '#e6ded0', trim = '#b5602f', P = (a, r, y) => [X + Math.cos(a) * r, y0 + y, Z + Math.sin(a) * r], N = 96, D = Math.PI * 2 / N, q = (c, a, b, d, e) => m.quad(c, a, b, d, e), W1 = (a0, a1, r, ya, yb, c, inn) => { const p = [P(a0, r, ya), P(a1, r, ya), P(a1, r, yb), P(a0, r, yb)]; inn ? q(c, ...p) : q(c, p[1], p[0], p[3], p[2]); };
    const flat = (a0, a1, ra, rb, y, c, y2 = y) => { const A = P(a0, ra, y), B = P(a1, ra, y), C = P(a1, rb, y2), E = P(a0, rb, y2); m.quad(c, A, B, C, E); const n = m.N.length; if (m.N[n - 2] < 0) { m.P.length -= 18; m.N.length -= 18; m.C.length -= 18; m.quad(c, E, C, B, A); } };
    const S = (a0, a1, r, ya, yb) => { const p = P(a0, r, 0), s = P(a1, r, 0); addSegment(p[0], p[2], s[0], s[2], y0 + ya, y0 + yb); };
    for (let i = 0; i < N; i++) {
      const a = i * D, b = a + D, c = a + D / 2, gate = near(c, GATES, GW + 1.2, R3), st = near(c, STAIRS, SW + .5, R1), west = Math.abs(wrapPi(c - Math.PI)) < 1.05; flat(a, b, .4, 17.6, 0, sand); flat(a, b, 17.6, 17.75, .005, '#e9e2d2'); flat(a, b, 17.75, RB, 0, i % 2 ? sand : '#c5a064'); flat(a, b, RB, R1, .003, '#a89a80'); flat(a, b, R3, R3 + 6.6, 0, '#b9b2a3', groundHeight(...[P(c, R3 + 6.6, 0)].map(p => [p[0], p[2]])[0]) - y0 + .02);
      if (!gate) { // Barrera, tiers, outer wall with blind arches.
        const gap = near(c, GATES.concat(STAIRS), 1.1, RB); if (!gap) { W1(a, b, RB, 0, 1.35, '#8e2b22', 1); W1(a, b, RB + .12, 0, 1.35, '#8e2b22', 0); flat(a, b, RB, RB + .12, 1.35, '#e9e2d2'); S(a, b, RB + .06, -1, 1.35); } if (!st) { W1(a, b, R1, 0, 1.2, wall, 1); S(a, b, R1, -1, 1.15); } else flat(a, b, RB + .5, R1, 0, '#c9c2b2', 1.2);
        for (let k = 0, r = R1; r < R2 - .1; k++, r += TIER) { const y = 1.2 + k * RISE; flat(a, b, r, r + TIER, y, i % 12 === 0 ? '#cfc8b8' : k % 2 ? '#b9b2a3' : '#c4bdae'); if (r + TIER < R2) W1(a, b, r + TIER, y, y + RISE, i % 12 === 0 ? '#d9d2c2' : '#a49c8c', 1); }
        const top = 1.2 + Math.floor((R2 - R1) / TIER) * RISE; W1(a, b, R2 + .2, top, 9, wall, 1); W1(a, b, R3, -2, 9, wall, 0); flat(a, b, R2 + .2, R3, 9, trim); W1(a, b, R3 + .05, 8.1, 8.45, trim, 0); W1(a, b, R3 + .05, 0, .9, '#a4562c', 0); S(a, b, R3, -3, 9); S(a, b, R2 + .15, top - 1, 9); if (i % 3 === 1) { for (let t = 0; t < 6; t++) W1(a + D * .12, b - D * .12, R3 + .03, 2.2 + t * .55, 2.75 + t * .55, t > 4 ? '#7f4a2c' : '#3a322b', 0); W1(a, b, R3 + .06, 5.5, 5.8, trim, 0); }
        if (west) { flat(a, b, 33.4, R3 + .5, 11.1, '#a8552f', 12.2); W1(a, b, 33.4, 10.8, 11.12, '#6a3a22', 1); W1(a, b, R3 - .05, 9, 12, wall, 0); W1(a, b, R3 - .2, 9, 12, wall, 1); if (i % 4 === 0) { const p = P(a, 34, 0); m.cyl('#5a5e62', p[0], y0 + 4, p[2], .12, .12, 7, 8); } }
      }
    }
    for (const g of GATES) { // Open gateways with side walls through the stands.
      const w = (GW + 1.2) / 1; for (const s of [-1, 1]) { const a1 = g + s * w / R1 * 1.02, a3 = g + s * w / R3 * 1.02, p = P(a1, R1, 0), e = P(a3, R3, 0); for (let k = 0; k < 18; k++) { const t0 = k / 18, t1 = (k + 1) / 18, r = R1 + (R3 - R1) * t0, h = r > R2 ? 9 : 1.2 + Math.floor((r - R1) / TIER) * RISE + .9, A = [p[0] + (e[0] - p[0]) * t0, y0, p[2] + (e[2] - p[2]) * t0], B = [p[0] + (e[0] - p[0]) * t1, y0, p[2] + (e[2] - p[2]) * t1]; for (const f of [0, 1]) { const u = f ? A : B, v = f ? B : A; m.quad(wall, u, v, [v[0], y0 + h, v[2]], [u[0], y0 + h, u[2]]); } } addSegment(p[0], p[2], e[0], e[2], y0 - 2, y0 + 8.9); }
      const c = Math.cos(g), s = Math.sin(g), yaw = Math.atan2(c, s), at = (o, r, y) => [X + c * r - s * o, y0 + y, Z + s * r + c * o]; const L = at(0, R3 + .1, 7.4); m.box(wall, L[0], L[1], L[2], w * 2 + 1.4, 3.2, 1.2, yaw); const T = at(0, R3 + .1, 9.2); m.box(trim, T[0], T[1], T[2], w * 2 + 1.8, .4, 1.5, yaw); for (const o of [-1, 1]) { const p = at(o * (w + .5), R3 + .1, 3.4); m.box(wall, p[0], p[1], p[2], 1.1, 6.9, 1.2, yaw); const d = at(o * (w - .1), R3 + 1.6, 1.8); m.box('#8e2b22', d[0], d[1], d[2], .12, 3.4, 2.6, yaw); }
    }
    for (const a of [.6, 2.2, 3.9, 5.4]) { const p = P(a, RB - .9, .75); m.box('#8e2b22', p[0], p[1], p[2], 1.9, 1.5, .12, Math.atan2(Math.cos(a), Math.sin(a))); const t = [-Math.sin(a), Math.cos(a)]; addSegment(p[0] - t[0] * .95, p[2] - t[1] * .95, p[0] + t[0] * .95, p[2] + t[1] * .95, y0 - 1, y0 + 1.5); }
    const o = P(Math.PI, 31.5, 6.4); m.box('#e9e2d2', o[0], o[1] - .6, o[2], 5, 1.2, .3, Math.PI / 2).box('#8e2b22', o[0] + .2, o[1] - .5, o[2], 4.6, .8, .06, Math.PI / 2);
    this.group = new THREE.Group(); const mesh = new THREE.Mesh(m.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide })); mesh.castShadow = mesh.receiveShadow = true; this.group.add(mesh); scene.add(this.group);
  }
}
