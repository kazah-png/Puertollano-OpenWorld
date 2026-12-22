// Static 2D collision: walls as height-limited segments, posts and trunks as circles.
import { clamp } from './data.js';
const C = 16, segs = [], hashS = new Map(), circ = [], hashC = new Map();
const key = (i, j) => i * 73856 + j;
const put = (h, k, v) => { let l = h.get(k); if (!l) h.set(k, l = []); l.push(v); };
export function addSegment(ax, az, bx, bz, y0, y1, set = 0) {
  const n = segs.length; segs.push({ ax, az, bx, bz, y0, y1, set, m: 0 });
  // Walk the cells that the segment really crosses (diagonal walls would otherwise flood the grid).
  const L = Math.hypot(bx - ax, bz - az), steps = Math.max(1, Math.ceil(L / 5)); let last = null;
  for (let s = 0; s <= steps; s++) { const k = key(Math.floor((ax + (bx - ax) * s / steps) / C), Math.floor((az + (bz - az) * s / steps) / C)); if (k !== last) { put(hashS, k, n); last = k; } }
}
export function addCircle(x, z, r, y0, y1) { const c = { x, z, r, y0, y1, off: false }; circ.push(c); put(hashC, key(Math.floor(x / C), Math.floor(z / C)), c); return c; }
let stamp = 0;
function* near(x, z, r) {
  stamp++;
  for (let i = Math.floor((x - r - 3) / C); i <= Math.floor((x + r + 3) / C); i++) for (let j = Math.floor((z - r - 3) / C); j <= Math.floor((z + r + 3) / C); j++) {
    const l = hashS.get(key(i, j)); if (l) for (const n of l) { const s = segs[n]; if (s.m !== stamp) { s.m = stamp; yield s; } }
  }
}
/** Push a vertical cylinder out of walls. Returns the accumulated contact normal or null. */
export function resolve(p, r, y, height, circles = true) {
  let hit = null;
  for (let it = 0; it < 2; it++) {
    for (const s of near(p.x, p.z, r)) {
      if (y > s.y1 - .35 || y + height < s.y0) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az, t = clamp(((p.x - s.ax) * dx + (p.z - s.az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      const nx = p.x - s.ax - dx * t, nz = p.z - s.az - dz * t, d = Math.hypot(nx, nz);
      if (d < r && d > 1e-5) { const q = (r - d) / d; p.x += nx * q; p.z += nz * q; hit = hit || { x: 0, z: 0, d: 0 }; hit.x += nx / d; hit.z += nz / d; hit.d = Math.max(hit.d, r - d); }
    }
    if (circles) for (let i = Math.floor((p.x - r - 2) / C); i <= Math.floor((p.x + r + 2) / C); i++) for (let j = Math.floor((p.z - r - 2) / C); j <= Math.floor((p.z + r + 2) / C); j++) {
      const l = hashC.get(key(i, j)); if (l) for (const c of l) {
        if (c.off || y > c.y1 || y + height < c.y0) continue; const nx = p.x - c.x, nz = p.z - c.z, d = Math.hypot(nx, nz), R = r + c.r;
        if (d < R && d > 1e-5) { const q = (R - d) / d; p.x += nx * q; p.z += nz * q; hit = hit || { x: 0, z: 0, d: 0 }; hit.x += nx / d; hit.z += nz / d; hit.d = Math.max(hit.d, R - d); }
      }
    }
  }
  if (hit) { const l = Math.hypot(hit.x, hit.z) || 1; hit.x /= l; hit.z /= l; }
  return hit;
}
/** Fraction of the segment a->b that is free of walls (used by the camera). */
export function clearRay(ax, ay, az, bx, by, bz) {
  let best = 1; const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 8)); 
  for (let k = 0; k <= n; k++) for (const s of near(ax + (bx - ax) * k / n, az + (bz - az) * k / n, .1)) {
    const rx = bx - ax, rz = bz - az, sx = s.bx - s.ax, sz = s.bz - s.az, den = rx * sz - rz * sx; if (Math.abs(den) < 1e-6) continue;
    const t = ((s.ax - ax) * sz - (s.az - az) * sx) / den, u = ((s.ax - ax) * rz - (s.az - az) * rx) / den;
    if (t >= 0 && t < best && u >= 0 && u <= 1) { const y = ay + (by - ay) * t; if (y < s.y1 && y > s.y0) best = t; }
  }
  return best;
}
export const removeSet = set => { for (const s of segs) if (s.set === set) { s.y0 = 1e9; s.y1 = 1e9; } };

/** Obstacles around a point, for tests and debugging. */
export function nearby(x, z, r) { const o = [...near(x, z, r)].map(s => ['seg', +s.ax.toFixed(1), +s.az.toFixed(1), +s.bx.toFixed(1), +s.bz.toFixed(1), +s.y0.toFixed(1), +s.y1.toFixed(1)]); for (const c of circ) if (Math.hypot(c.x - x, c.z - z) < r + c.r) o.push(['post', +c.x.toFixed(1), +c.z.toFixed(1), +c.r.toFixed(2), +c.y0.toFixed(1), +c.y1.toFixed(1)]); return o; }
