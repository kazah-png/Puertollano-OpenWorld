// Falls. The body goes from its animation to damped joints and back, so nobody turns to jelly or stands up in one frame. Pure maths: Tests/unit.mjs runs it in Node.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// joint: [stiffness, damping, rest while lying (x, z), limits of x, how much the fall throws it]
const J = { armL: [26, 5, -.5, .75, -2.6, .9, 1.1], armR: [26, 5, -.35, -.85, -2.6, .9, 1], foreL: [30, 6, -.55, 0, -2.1, 0, .7], foreR: [30, 6, -.8, 0, -2.1, 0, .8], legL: [34, 6, -.32, .16, -1.5, .5, .7], legR: [34, 6, -.12, -.2, -1.5, .5, .9], shinL: [38, 7, .55, 0, 0, 2, -.8], shinR: [38, 7, .22, 0, 0, 2, -.7], torso: [60, 9, .04, 0, -.5, .6, .35], head: [48, 8, .12, .25, -.7, .7, .5] };
export const JOINTS = Object.keys(J);
export class Ragdoll {
  /** vx, vz: push in m/s. yaw: where the body faces. A push from the front lays it on its back, one from behind on its face. */
  constructor(vx, vz, yaw, seed = 0) { this.vx = vx; this.vz = vz; const v = Math.hypot(vx, vz), f = vx * Math.sin(yaw) + vz * Math.cos(yaw), s = vx * Math.cos(yaw) - vz * Math.sin(yaw); this.dir = f > .4 * Math.abs(s) && f > .3 ? -1 : 1; this.side = clamp(s / Math.max(v, .1), -1, 1); this.a = .06; this.w = 1.4 + Math.min(3.2, v * .28); this.t = 0; this.k = 0; this.down = false; this.rest = .55 + Math.min(1.5, v * .09); this.up = 0; this.done = false; this.q = {}; let i = 0; for (const n of JOINTS) this.q[n] = { x: 0, z: 0, u: Math.sin(seed * 7 + i++ * 2.3) * 1.5, w: Math.cos(seed * 3 + i * 1.7) }; }
  /** Advances one frame. slide(dx, dz) moves the body and returns nothing; the caller owns collisions and ground height. */
  step(dt, slide) {
    if (this.done) return; this.t += dt; const drag = this.down ? 3.4 : .9, k = Math.max(0, 1 - drag * dt); this.vx *= k; this.vz *= k; slide?.(this.vx * dt, this.vz * dt);
    if (!this.down) { this.w += 9.2 * Math.sin(this.a * 1.5 + .12) * dt; this.a += this.w * dt; if (this.a >= 1) { this.a = 1; if (this.w > 2.2) this.w *= -.16; else { this.w = 0; this.down = true; } this.hit = this.w; } else if (this.a < .9 && this.hit !== undefined && this.w < 0 && this.a < .94) this.w = 0; }
    this.k = Math.min(1, this.k + dt * 7); for (let h = Math.min(dt, .05); h > 1e-6; h -= 1 / 120) { const s = Math.min(h, 1 / 120), spin = this.down ? 0 : this.w; for (const n of JOINTS) { const [K, D, rx, rz, lo, hi, thr] = J[n], q = this.q[n]; q.u += (K * (rx - q.x) - D * q.u + spin * thr * (n[0] === 's' ? 6 : 7) * this.dir) * s; q.x += q.u * s; if (q.x < lo) { q.x = lo; q.u *= -.2; } if (q.x > hi) { q.x = hi; q.u *= -.2; } q.w += (K * (rz + this.side * .15 - q.z) - D * q.w) * s; q.z = clamp(q.z + q.w * s, -1.4, 1.4); } }
    if (this.down && (this.rest -= dt) <= 0) { this.up += dt / 1.25; if (this.up >= 1) this.done = true; }
  }
  /** Pose for the character renderer. The last stage goes through a crouch, one hand on the ground. */
  pose() { const u = this.up, r = 1 - ease(u / .45); return { fall: this.dir * this.a * (1 - ease(u / .62)), rag: { k: this.k * r, q: this.q }, crouch: u > 0 ? Math.sin(Math.PI * clamp(u * 1.02, 0, 1)) * 1.15 : 0, lean: this.side * .35 * this.a * (1 - ease(u / .5)) }; }
}
