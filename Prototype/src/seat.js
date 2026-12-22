// Getting in and out: walk to the door, open it, sit down, close it. The same steps run backwards on the way out.
import { clamp, lerp, wrapPi, surfaceHeight } from './data.js';
import { TYPES, doorOf } from './vehicles.js';
import { resolve } from './collide.js';
const ease = t => t * t * (3 - 2 * t);
/** Places that matter in the frame of a vehicle: [left, forward, up] in metres. */
export function places(type) { const T = TYPES[type], D = doorOf(T); if (T.bike) return { bike: 1, door: [T.W / 2 + .42, -.1], seat: [0, -.32, -.05] }; if (!D) return { front: 1, door: [-(T.W / 2 + .55), T.L / 2 - .95], seat: [T.W * .2, T.L / 2 - 1.1, .55] }; const sill = T.wr * .62 + .09; return { door: [T.W / 2 + .62, (D.z0 + D.z1) / 2 - .34], seat: [T.W * .21, D.z0 + .34, sill - .22] }; }
export const world = (c, [l, f]) => ({ x: c.x + Math.cos(c.yaw) * l + Math.sin(c.yaw) * f, z: c.z - Math.sin(c.yaw) * l + Math.cos(c.yaw) * f });
export class Seat {
  constructor(h) { this.h = h; this.on = null; }                    // h: {P, W, sound(kind), take(c), board(c)}
  /** Free standing room beside the driver's door? */
  room(c, W) { const p = world(c, places(c.type).door), q = { ...p }; resolve(q, .3, c.y, 1.7); return Math.hypot(q.x - p.x, q.z - p.z) < .35 && Math.abs(surfaceHeight(W, p.x, p.z, c.y + .5) - c.y) < .9; }
  start(c) { const { P, W } = this.h; if (this.on || !this.room(c, W)) return false; this.on = { m: 'in', s: 0, t: 0, c, L: places(c.type) }; P.v = 0; return true; }
  leave(c) { const { P, W } = this.h; if (this.on || !this.room(c, W)) return false; this.on = { m: 'out', s: 0, t: 0, c, L: places(c.type) }; P.v = 0; return true; }
  stop() { if (this.on) this.on.c.door = 0; this.on = null; this.h.P.pose = null; }
  tick(dt) {
    const S = this.on, { P, W } = this.h; if (!S) return; const c = S.c, L = S.L; S.t += dt; const door = world(c, L.door), seat = world(c, L.seat), face = c.yaw - Math.PI / 2 * (L.front ? -1 : 1), turn = (a, k) => { P.yaw = wrapPi(P.yaw + wrapPi(a - P.yaw) * Math.min(1, dt * k)); };
    const blend = (k, sit) => { const e = ease(clamp(k, 0, 1)), g = surfaceHeight(W, door.x, door.z, c.y + .5); P.x = lerp(door.x, seat.x, e); P.z = lerp(door.z, seat.z, e); P.y = lerp(g, c.y + L.seat[2], e); P.yaw = wrapPi(face + wrapPi(c.yaw - face) * ease(clamp(k * 1.5 - .4, 0, 1))); P.pose = L.bike ? { ride: e > .55 ? 1 : 0, use: 0 } : { sit: sit ? e : 0, crouch: Math.sin(e * Math.PI) * .7 }; P.v = 0; };
    if (S.m === 'in') {
      if (S.s === 0) { let tx = door.x, tz = door.z; const T = TYPES[c.type], side = Math.sign(L.door[0]), l = (P.x - c.x) * Math.cos(c.yaw) - (P.z - c.z) * Math.sin(c.yaw), f = (P.x - c.x) * Math.sin(c.yaw) + (P.z - c.z) * Math.cos(c.yaw); if (l * side < T.W / 2 + .15) { const e = f > 0 ? 1 : -1, w = world(c, [Math.abs(f) > T.L / 2 + .3 ? side * (T.W / 2 + .75) : (Math.sign(l) || 1) * (T.W / 2 + .5), e * (T.L / 2 + .55)]); tx = w.x; tz = w.z; } const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz); P.v = lerp(P.v, 2.7, Math.min(1, dt * 8)); const mv = Math.min(d, P.v * dt); if (d > .01) { P.x += dx / d * mv; P.z += dz / d * mv; turn(Math.atan2(dx, dz), 12); } P.y = surfaceHeight(W, P.x, P.z, P.y + .5); P.pose = null; if (Math.hypot(P.x - door.x, P.z - door.z) < .08 || S.t > 4.5) { S.s = 1; S.t = 0; S.c = this.h.take(c) || c; P.v = 0; if (!L.bike) this.h.sound('open'); } if (Math.abs(c.v || c.vx || 0) > 1.5) this.stop(); return; }
      if (S.s === 1) { P.v = 0; turn(face, 14); const k = S.t / (L.bike ? .15 : .42); P.x = lerp(P.x, door.x, Math.min(1, dt * 10)); P.z = lerp(P.z, door.z, Math.min(1, dt * 10)); P.pose = { use: 1 }; c.door = clamp(k, 0, 1); if (k >= 1) { S.s = 2; S.t = 0; } return; }
      if (S.s === 2) { const k = S.t / .62; blend(k, 1); if (k >= 1) { S.s = 3; S.t = 0; } return; }
      const k = S.t / (L.bike ? .05 : .3); blend(1, 1); c.door = L.bike ? 0 : 1 - clamp(k, 0, 1); if (k >= 1) { c.door = 0; if (!L.bike) this.h.sound('close'); this.on = null; P.pose = null; this.h.board(c); } return;
    }
    if (S.s === 0) { blend(1, 1); const k = S.t / (L.bike ? .05 : .3); c.door = L.bike ? 0 : clamp(k, 0, 1); if (k >= 1) { S.s = 1; S.t = 0; if (!L.bike) this.h.sound('open'); } return; }
    if (S.s === 1) { const k = S.t / .6; blend(1 - k, 1); if (k >= 1) { S.s = 2; S.t = 0; P.yaw = face + Math.PI; } return; }
    const k = S.t / (L.bike ? .05 : .3); P.pose = null; c.door = L.bike ? 0 : 1 - clamp(k, 0, 1); if (k >= 1) { c.door = 0; if (!L.bike) this.h.sound('close'); this.on = null; }
  }
}
