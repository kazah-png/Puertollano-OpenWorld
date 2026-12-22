// Light street furniture with weight: terrace chairs and tables can be pushed, tipped and hit by a car. Small rigid bodies that sleep when they stop,
// are simulated only near the player, and go back to their place once nobody is there to see it.
import * as THREE from 'three';
import { groundHeight, clamp } from './data.js';
import { resolve } from './collide.js';
import { TYPES } from './vehicles.js';
/** half size [x, y, z], mass kg, height of the centre, friction */
export const SHAPES = { chair: { h: [.21, .43, .21], m: 3.4, cy: .43, mu: .55, r: .27 }, table: { h: [.34, .36, .34], m: 11, cy: .36, mu: .6, r: .38 } };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), G = 9.81, H = 1 / 120, up = V(0, 1, 0), a = V(), b = V(), c = V(), q = new THREE.Quaternion(), M = new THREE.Matrix4(), ONE = V(1, 1, 1);
export class Body {
  constructor(kind, x, z, yaw, y = groundHeight(x, z)) { this.k = kind; this.S = SHAPES[kind]; this.home = [x, y, z, yaw]; this.p = V(x, y + this.S.cy, z); this.q = new THREE.Quaternion().setFromAxisAngle(up, yaw); this.v = V(); this.w = V(); this.awake = false; this.still = 0; this.moved = false; const [i, j, k] = this.S.h; this.I = this.S.m * (4 * (i * i + j * j + k * k)) / 12 * 1.15; }
  reset() { const [x, y, z, yaw] = this.home; this.p.set(x, y + this.S.cy, z); this.q.setFromAxisAngle(up, yaw); this.v.set(0, 0, 0); this.w.set(0, 0, 0); this.awake = this.moved = false; this.still = 0; }
  hit(vx, vy, vz, rx = 0, ry = 0, rz = 0) { this.awake = this.moved = true; this.still = 0; this.v.set(vx, vy, vz); this.w.add(a.set(rx, ry, rz)).clampLength(0, 11); }
  get upright() { return c.copy(up).applyQuaternion(this.q).y > .9; }
  /** One fixed step. ground(x, z) gives the height under a corner. */
  step(ground) {
    const { h, m, mu } = this.S; this.v.y -= G * H; this.p.addScaledVector(this.v, H); const wl = this.w.length(); if (wl > 1e-5) this.q.premultiply(q.setFromAxisAngle(a.copy(this.w).divideScalar(wl), wl * H)).normalize(); let hits = 0;
    for (let i = 0; i < 8; i++) { a.set(i & 1 ? h[0] : -h[0], i & 2 ? h[1] : -h[1], i & 4 ? h[2] : -h[2]).applyQuaternion(this.q); const y = this.p.y + a.y, pen = ground(this.p.x + a.x, this.p.z + a.z) - y; if (pen <= 0) continue; hits++; b.crossVectors(this.w, a).add(this.v); const rn = a.x * a.x + a.z * a.z, k = 1 / m + rn / this.I, jn = Math.max(0, (-(b.y < -1.2 ? 1.18 : 1) * b.y + Math.min(.6, pen * 9)) / k) * .5; this.v.y += jn / m; this.w.x -= a.z * jn / this.I; this.w.z += a.x * jn / this.I; const vt = Math.hypot(b.x, b.z); if (vt > 1e-3) { const jt = Math.min(mu * jn, vt / (1 / m + (a.y * a.y + rn) / this.I) * .5), fx = -b.x / vt * jt, fz = -b.z / vt * jt; this.v.x += fx / m; this.v.z += fz / m; this.w.x += a.y * fz / this.I; this.w.z -= a.y * fx / this.I; this.w.y += (a.z * fx - a.x * fz) / this.I; } }
    const d = hits ? .985 : .999; this.v.x *= d; this.v.z *= d; this.w.multiplyScalar(hits ? .975 : .997); if (this.v.length() + this.w.length() * .25 < .14 && hits > 2) { if ((this.still += H) > .5) { this.awake = false; this.v.set(0, 0, 0); this.w.set(0, 0, 0); } } else this.still = 0; if (!Number.isFinite(this.p.x + this.p.y + this.p.z) || this.p.y < ground(this.p.x, this.p.z) - 1.5) this.reset();
  }
}
export class Loose {
  constructor() { this.all = []; this.cells = new Map(); this.on = new Set(); this.max = 26; this.acc = 0; }
  key(x, z) { return Math.floor(x / 20) * 9973 + Math.floor(z / 20); }
  add(kind, x, z, yaw, o = {}) { const B = new Body(kind, x, z, yaw); Object.assign(B, o); B.i = this.all.length; this.all.push(B); this.put(B); return B; }
  put(B) { const k = this.key(B.p.x, B.p.z); if (B.cell === k) return; if (B.cell !== undefined) { const l = this.cells.get(B.cell); l.splice(l.indexOf(B), 1); } let l = this.cells.get(k); if (!l) this.cells.set(k, l = []); l.push(B); B.cell = k; }
  /** All instances of one kind: im is an InstancedMesh, B.slot the index in it. */
  paint(B) { B.im.setMatrixAt(B.slot, M.compose(a.copy(B.p).addScaledVector(b.set(0, -B.S.cy, 0).applyQuaternion(B.q), 1), B.q, ONE)); B.im.instanceMatrix.needsUpdate = true; }
  wake(B) { if (this.on.has(B)) return; if (this.on.size >= this.max) { const o = [...this.on].find(o => !o.awake) || [...this.on][0]; o.awake = false; this.on.delete(o); } this.on.add(B); if (B.post) B.post.off = true; if (B.seat) { B.seat.off = 1; B.seat.by?.act === 'sit' && (B.seat.by.T = 0); } }
  near(x, z, r, f) { for (let i = Math.floor((x - r) / 20); i <= Math.floor((x + r) / 20); i++) for (let j = Math.floor((z - r) / 20); j <= Math.floor((z + r) / 20); j++) for (const B of this.cells.get(i * 9973 + j) || []) if (Math.abs(B.p.x - x) < r && Math.abs(B.p.z - z) < r) f(B); }
  /** P: the player on foot (or null). cars: everything with wheels near by. bang(force): sound. */
  update(dt, P, F, cars, bang) {
    this.F = F; const loud = f => { if (f > 1.2) bang?.(f); }; for (const C of cars) { const T = TYPES[C.type]; if (!T || Math.abs(C.x - F.x) > 90 || Math.abs(C.z - F.z) > 90) continue; const v = C.vx !== undefined ? C.vx : C.v || 0; if (Math.abs(v) < .3) continue; const s = Math.sin(C.yaw), k = Math.cos(C.yaw), R = T.L / 2 + 1.2 + Math.abs(v) * .12; this.near(C.x, C.z, R + 3, B => { if (B.post && !B.moved) { B.post.off = true; (this.lift ||= new Set()).add(B); } const dx = B.p.x - C.x, dz = B.p.z - C.z, l = dx * k - dz * s, f = dx * s + dz * k, r = B.S.r; if (Math.abs(l) > T.W / 2 + r || Math.abs(f) > T.L / 2 + r || Math.abs(B.p.y - (C.y ?? B.p.y)) > 1.6) return; const wx = s * v, wz = k * v, side = clamp(l / (T.W / 2 + r), -1, 1); if (B.v.x * wx + B.v.z * wz > v * v * .92) return; this.wake(B); const g = Math.min(Math.abs(v), 16); B.hit(wx * 1.12 + k * side * g * .35, .5 + g * .16, wz * 1.12 - s * side * g * .35, k * v * .55, side * 2.4, -s * v * .55); if (C.vx !== undefined) C.vx *= 1 - B.S.m / 900; loud(g); }); }
    if (this.lift) for (const B of this.lift) if (B.moved || !cars.some(C => Math.abs(C.x - B.p.x) < 9 && Math.abs(C.z - B.p.z) < 9)) { if (!B.moved) B.post.off = false; this.lift.delete(B); }
    if (P) this.near(P.x, P.z, 1.2, B => { if (B.seat?.by) return; const dx = B.p.x - P.x, dz = B.p.z - P.z, d = Math.hypot(dx, dz) || .01, r = B.S.r + .27; if (d > r || B.p.y > P.y + 1.4 || B.p.y < P.y - .6) return; const heavy = B.S.m > 6 && !B.moved && P.v < 4; const nx = dx / d, nz = dz / d, vn = Math.max(0, (Math.sin(P.yaw) * nx + Math.cos(P.yaw) * nz) * P.v); if (heavy) return; if (vn < .15) return; this.wake(B); const kick = P.v > 4 ? 1 : .55, m = 3.4 / B.S.m; B.awake = B.moved = true; B.still = 0; B.v.x += (nx * vn * 1.1 - B.v.x) * .6 * Math.sqrt(m); B.v.z += (nz * vn * 1.1 - B.v.z) * .6 * Math.sqrt(m); if (P.v > 4) { B.v.y = Math.max(B.v.y, .9); B.w.add(c.set(nz * vn * kick, (Math.random() - .5) * 2, -nx * vn * kick)).clampLength(0, 9); loud(vn * .7); } P.x -= nx * (r - d) * .35; P.z -= nz * (r - d) * .35; });
    this.acc = Math.min(.05, this.acc + dt); for (; this.acc >= H; this.acc -= H) for (const B of this.on) if (B.awake) B.step(groundHeight);
    for (const B of this.on) { if (B.awake) { const r = { x: B.p.x, z: B.p.z }; if (resolve(r, B.S.r * .8, B.p.y - .3, .6, false)) { B.v.x += (r.x - B.p.x) * 12; B.v.z += (r.z - B.p.z) * 12; B.p.x = r.x; B.p.z = r.z; } this.put(B); this.paint(B); } else if (Math.hypot(B.p.x - F.x, B.p.z - F.z) > 120) this.restore(B); }
  }
  restore(B) { B.reset(); this.put(B); this.paint(B); this.on.delete(B); if (B.post) B.post.off = false; if (B.seat) B.seat.off = 0; }
  restoreAll() { for (const B of [...this.on]) this.restore(B); }
}
