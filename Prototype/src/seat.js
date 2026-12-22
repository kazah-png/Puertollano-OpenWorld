// Getting in and out of a vehicle as one continuous movement: walk up, reach for the handle, swing the door, step in, sit down and pull it shut.
// The body never jumps: each stage starts where the previous one ended, and the hand follows the handle while the door turns on its hinge.
import { clamp, lerp, wrapPi, surfaceHeight } from './data.js';
import { TYPES, doorOf } from './vehicles.js';
import { resolve } from './collide.js';
const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const SWING = 1.15;                                             // door angle when fully open, radians (same as the renderer)
/** Places that matter in the frame of a vehicle: [left, forward, up] in metres. */
export function places(type) {
  const T = TYPES[type], D = doorOf(T); if (T.bike) return { bike: 1, door: [T.W / 2 + .42, -.1], seat: [0, -.32, -.05], bar: [.3, T.wb / 2 - .42, 1.02] };
  if (!D) return { front: 1, door: [-(T.W / 2 + .55), T.L / 2 - .95], seat: [T.W * .2, T.L / 2 - 1.1, .55], handle: [-(T.W / 2 + .02), T.L / 2 - .7, 1.15] };
  const sill = T.wr * .62 + .09; return { door: [T.W / 2 + .6, D.z0 + .1], seat: [T.W * .21, D.z0 + .34, sill - .22], sill, handle: [T.W / 2 + .03, D.z0 + .13, T.belt - .1], hinge: [D.x, D.z1] };
}
export const world = (c, [l, f]) => ({ x: c.x + Math.cos(c.yaw) * l + Math.sin(c.yaw) * f, z: c.z - Math.sin(c.yaw) * l + Math.cos(c.yaw) * f });
/** Handle position with the door open by k (0..1). in: the inner side, used to pull it shut from the seat. */
export function handleAt(L, k, inn = 0) { if (!L.hinge) return L.handle || L.bar; const a = k * SWING, x = L.handle[0] - L.hinge[0] - inn * .1, z = L.handle[1] - L.hinge[1] + inn * .22; return [L.hinge[0] + x * Math.cos(a) - z * Math.sin(a), L.hinge[1] + x * Math.sin(a) + z * Math.cos(a), L.handle[2] - inn * .06]; }
export class Seat {
  constructor(h) { this.h = h; this.on = null; }                    // h: {P, W, sound(kind), take(c), board(c)}
  /** Free standing room beside the driver's door? */
  room(c, W) { const p = world(c, places(c.type).door), q = { ...p }; resolve(q, .3, c.y, 1.7); return Math.hypot(q.x - p.x, q.z - p.z) < .35 && Math.abs(surfaceHeight(W, p.x, p.z, c.y + .5) - c.y) < .9; }
  start(c) { const { P, W } = this.h; if (this.on || !this.room(c, W)) return false; this.on = { m: 'in', s: 0, t: 0, c, L: places(c.type) }; return true; }
  leave(c) { const { P, W } = this.h; if (this.on || !this.room(c, W)) return false; this.on = { m: 'out', s: 0, t: 0, c, L: places(c.type) }; P.v = 0; return true; }
  stop() { if (this.on) this.on.c.door = 0; this.on = null; this.h.P.pose = null; }
  /** 0 on foot, 1 seated: the camera moves with it. */
  get blend() { const S = this.on; if (!S) return 0; if (S.m === 'in') return S.s < 2 ? 0 : S.s === 2 ? ease(S.k || 0) : 1; return S.s === 0 ? 1 : S.s === 1 ? 1 - ease(S.k || 0) : 0; }
  hand(L, c, k, inn, w) { const [l, f, u] = handleAt(L, k, inn), p = world(c, [l, f]); return { [inn || L.front ? 'L' : 'R']: [p.x, c.y + u, p.z], k: w }; }
  tick(dt) {
    const S = this.on, { P, W } = this.h; if (!S) return; const c = S.c, L = S.L, T = TYPES[c.type], side = Math.sign(L.door[0]), door = world(c, L.door), face = c.yaw - Math.PI / 2 * side, ground = () => surfaceHeight(W, P.x, P.z, P.y + .5), turn = (a, r) => { const d = wrapPi(a - P.yaw); P.yaw = wrapPi(P.yaw + clamp(d * Math.min(1, dt * 11), -r * dt, r * dt)); }; S.t += dt;
    // Standing place to seat: over the sill, turning to face forward and lowering the head under the roof.
    const step = k => { S.k = k; const e = ease(k), m = [side * (T.W / 2 + .12), lerp(L.door[1], L.seat[1], .75)], q = 1 - e, l = q * q * L.door[0] + 2 * q * e * m[0] + e * e * L.seat[0], f = q * q * L.door[1] + 2 * q * e * m[1] + e * e * L.seat[1], w = world(c, [l, f]); P.x = w.x; P.z = w.z; const g = surfaceHeight(W, door.x, door.z, c.y + .5); P.y = lerp(g, c.y + L.seat[2], ease((k - .2) / .7)); P.yaw = wrapPi(face + wrapPi(c.yaw - face) * ease((k - .12) / .6)); const duck = Math.sin(Math.PI * clamp(k * 1.05, 0, 1)); P.v = 0; P.pose = L.bike ? { ride: k > .55 ? 1 : 0, crouch: duck * .2 } : { sit: ease((k - .3) / .6), crouch: duck * (T.roof < 1.6 ? .75 : .4), headPitch: duck * (T.roof < 1.6 ? .35 : .12) }; };
    if (S.m === 'in') {
      if (S.s === 0) {
        // Walk round the corners of the vehicle, slow down on arrival and end up facing the handle.
        let tx = door.x, tz = door.z; const l = (P.x - c.x) * Math.cos(c.yaw) - (P.z - c.z) * Math.sin(c.yaw), f = (P.x - c.x) * Math.sin(c.yaw) + (P.z - c.z) * Math.cos(c.yaw); let last = true; if (l * side < T.W / 2 + .12) { last = false; const e = f > 0 ? 1 : -1, w = world(c, [Math.abs(f) > T.L / 2 + .3 ? side * (T.W / 2 + .75) : (Math.sign(l) || 1) * (T.W / 2 + .5), e * (T.L / 2 + .55)]); tx = w.x; tz = w.z; }
        const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz), vt = last ? Math.min(2.9, Math.sqrt(2 * 3.4 * Math.max(0, d - .03)) + .12) : 2.9; P.v += (vt - P.v) * Math.min(1, dt * 9); const mv = Math.min(d, P.v * dt); if (d > .004) { P.x += dx / d * mv; P.z += dz / d * mv; } const w = last ? ease((d - .15) / .75) : 1, move = Math.atan2(dx, dz); turn(w > .01 && d > .05 ? face + wrapPi(move - face) * w : face, 7.5); P.y = lerp(P.y, ground(), Math.min(1, dt * 18)); P.pose = null; if (Math.abs(c.v || c.vx || 0) > 1.5) return this.stop();
        if (last && d < .05 && Math.abs(wrapPi(face - P.yaw)) < .2 || S.t > 5) { S.s = 1; S.t = 0; S.c = this.h.take(c) || c; P.v = 0; } return;
      }
      if (S.s === 1) {
        if (L.bike) { S.s = 2; S.t = 0; return; } P.v = 0; turn(face, 6); const k = clamp((S.t - .2) / .42, 0, 1), o = ease(k); if (k > 0 && !S.snd) { S.snd = 1; this.h.sound('open'); } c.door = o; const back = world(c, [L.door[0] + Math.sin(o * Math.PI) * .07 * side, L.door[1] - Math.sin(o * Math.PI) * .14]); P.x += (back.x - P.x) * Math.min(1, dt * 12); P.z += (back.z - P.z) * Math.min(1, dt * 12); P.pose = { reach: this.hand(L, c, o, 0, ease(S.t / .2) * (1 - ease((k - .75) / .25) * .5)) }; if (k >= 1) { S.s = 2; S.t = 0; S.from = { x: P.x - door.x, z: P.z - door.z }; } return;
      }
      if (S.s === 2) { const k = clamp(S.t / (L.bike ? .5 : .78), 0, 1); step(k); if (S.from) { const q = 1 - ease(k * 3); P.x += S.from.x * q; P.z += S.from.z * q; } if (!L.bike && !L.front) P.pose.reach = this.hand(L, c, 1, 1, ease((k - .55) / .4)); if (k >= 1) { S.s = 3; S.t = 0; } return; }
      const k = clamp(S.t / (L.bike ? .05 : .4), 0, 1); step(1); c.door = L.bike ? 0 : 1 - ease(k); if (!L.bike && !L.front) P.pose.reach = this.hand(L, c, c.door, 1, 1 - ease((k - .8) / .2)); if (k >= 1) { c.door = 0; if (!L.bike) this.h.sound('close'); this.on = null; P.pose = null; this.h.board(c); } return;
    }
    if (S.s === 0) { step(1); const k = clamp((S.t - .08) / (L.bike ? .05 : .36), 0, 1); if (k > 0 && !S.snd && !L.bike) { S.snd = 1; this.h.sound('open'); } c.door = L.bike ? 0 : ease(k); if (!L.bike && !L.front) P.pose.reach = this.hand(L, c, c.door, 1, ease(S.t / .1)); if (k >= 1) { S.s = 1; S.t = 0; } return; }
    if (S.s === 1) { const k = clamp(S.t / (L.bike ? .45 : .74), 0, 1); step(1 - k); if (k >= 1) { S.s = 2; S.t = 0; P.pose = null; } return; }
    // Outside: push the door shut with the near hand, then hand control back without turning the body round.
    const k = clamp(S.t / (L.bike ? .05 : .4), 0, 1); c.door = L.bike ? 0 : 1 - ease(k); P.v = 0; P.pose = L.bike ? null : { reach: this.hand(L, c, c.door, 0, Math.sin(Math.PI * clamp(k * 1.1, 0, 1))) }; if (k >= 1) { c.door = 0; if (!L.bike) this.h.sound('close'); this.on = null; P.pose = null; }
  }
}
