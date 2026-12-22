// Articulated low-poly people rendered with one instanced mesh per body part.
import * as THREE from 'three';
import { clamp, lerp, hash, wrapPi, surfaceHeight, edgePoint, edgesAround, FLAG } from './data.js';
import { Mesher } from './build3d.js';
import { resolve } from './collide.js';
const W1 = [1, 1, 1];
// part: geometry factory, colour slot, parent, joint offset
const cap = (r0, r1, l, sx = 1) => { const m = new Mesher(); m.geo(new THREE.CylinderGeometry(r0, r1, l, 9), W1, 0, -l / 2, 0, 0, 0, 0, sx, 1, 1).ball(W1, 0, 0, 0, r0 * 1.0, 1, sx, 1, 8).ball(W1, 0, -l, 0, r1, 1, sx, 1, 8); return m.build(); };
const PARTS = [
  ['hips', () => new Mesher().ball(W1, 0, -.045, 0, .152, .62, 1.0, .6).build(), 'legs', -1, [0, .93, 0]],
  ['torso', () => { const m = new Mesher(); m.geo(new THREE.CylinderGeometry(.19, .162, .54, 14), W1, 0, .22, 0, 0, 0, 0, 1.05, 1, .66).ball(W1, 0, .47, 0, .2, .5, 1.05, .68).ball(W1, .2, .45, 0, .078).ball(W1, -.2, .45, 0, .078); return m.build(); }, 'top', 0, [0, .02, 0]],
  ['head', () => { const m = new Mesher(); m.cyl(W1, 0, -.12, 0, .055, .055, .14, 8).ball(W1, 0, .1, .005, .108, 1.18, .92, 1.02, 14).ball(W1, 0, .085, .112, .02, 1.2).box([.05, .04, .04], -.04, .115, .1, .022, .012, .014).box([.05, .04, .04], .04, .115, .1, .022, .012, .014); return m.build(); }, 'skin', 1, [0, .62, 0]],
  ['hair', () => new Mesher().ball(W1, 0, .135, -.02, .118, 1.02, .97, 1.02, 14).ball(W1, 0, .06, -.055, .092, 1.2, .95, .75, 10).build(), 'hair', 2, [0, 0, 0]],
  ['armL', () => cap(.058, .046, .27), 'top', 1, [.235, .45, 0]], ['foreL', () => new Mesher().geo(cap(.043, .034, .25), W1).ball(W1, 0, -.3, .01, .045, 1.35, .7, 1).build(), 'skin', 4, [0, -.27, 0]],
  ['armR', () => cap(.058, .046, .27), 'top', 1, [-.235, .45, 0]], ['foreR', () => new Mesher().geo(cap(.043, .034, .25), W1).ball(W1, 0, -.3, .01, .045, 1.35, .7, 1).build(), 'skin', 6, [0, -.27, 0]],
  ['legL', () => cap(.088, .064, .42), 'legs', 0, [.09, -.03, 0]], ['shinL', () => cap(.062, .046, .4), 'legs', 8, [0, -.42, 0]], ['footL', () => new Mesher().box(W1, 0, -.035, .055, .09, .075, .25).build(), 'shoe', 9, [0, -.42, 0]],
  ['legR', () => cap(.088, .064, .42), 'legs', 0, [-.09, -.03, 0]], ['shinR', () => cap(.062, .046, .4), 'legs', 11, [0, -.42, 0]], ['footR', () => new Mesher().box(W1, 0, -.035, .055, .09, .075, .25).build(), 'shoe', 12, [0, -.42, 0]]
];
const SKIN = ['#c98e6b', '#b97a58', '#dba37f', '#8a5a3f', '#e0ad8a', '#a86d4c'], HAIR = ['#1d1613', '#2c1f18', '#4a3222', '#8c8781', '#c7c2ba', '#6a4427'], TOP = ['#30465c', '#8c2f28', '#d8d2c4', '#3e4a3a', '#1f2327', '#b98a3f', '#5b6f7c', '#7a5a68', '#e6e3dc', '#46607a', '#a45536', '#27424a'], LEG = ['#26303d', '#1c1d20', '#4a4338', '#3a4d66', '#6b6250', '#2b2b2f'], SHOE = ['#1a1715', '#e4e2dc', '#4d3524', '#2a2d33'];
const col = (a, h) => new THREE.Color(a[Math.floor(h * a.length) % a.length]);
export const look = n => ({ skin: col(SKIN, hash(n * 3)), hair: col(HAIR, hash(n * 5)), top: col(TOP, hash(n * 7)), legs: col(LEG, hash(n * 11)), shoe: col(SHOE, hash(n * 13)), k: .92 + hash(n * 17) * .14, wide: .92 + hash(n * 19) * .22 });

export class People {
  constructor(scene, cap = 110) {
    this.cap = cap; const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 }); this.im = PARTS.map(p => { const m = new THREE.InstancedMesh(p[1](), mat, cap); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene.add(m); return m; }); this.J = PARTS.map(() => new THREE.Matrix4()); this.n = 0;
  }
  begin() { this.n = 0; }
  /** pose: {phase, amp, run, sit, drive, wave, crouch, air, fall} */
  add(o, L, p) {
    const n = this.n; if (n >= this.cap) return; this.n++; const s = Math.sin(p.phase || 0), c = Math.cos(p.phase || 0), a = p.amp || 0, run = p.run || 0, cr = p.crouch || 0, R = {}, sit = p.sit || 0, br = Math.sin((p.t || 0) * 1.6 + n) * .012;
    const leg = q => q * a * lerp(.55, .95, run), knee = q => Math.max(0, -q) * a * lerp(.75, 1.7, run) + a * .08; const bob = Math.abs(c) * a * lerp(.02, .06, run);
    R.hips = [run * a * .1, 0, s * a * .03]; R.torso = [run * a * .16 + cr * .55 + br, -s * a * .12, 0]; R.head = [-(run * a * .16 + cr * .5), p.headYaw || 0, 0];
    R.legL = [-leg(s) - cr * 1.05 - sit * 1.5 - (p.air || 0) * .5, 0, .02]; R.legR = [leg(s) - cr * .85 - sit * 1.5 + (p.air || 0) * .15, 0, -.02]; R.shinL = [knee(Math.cos((p.phase || 0) + .5)) * 1 + cr * 1.6 + sit * 1.45 + (p.air || 0) * .8, 0, 0]; R.shinR = [knee(-Math.cos((p.phase || 0) + .5)) + cr * 1.5 + sit * 1.45 + (p.air || 0) * .5, 0, 0]; R.footL = [leg(s) * .25 - cr * .5, 0, 0]; R.footR = [-leg(s) * .25 - cr * .5, 0, 0];
    R.armL = [leg(s) * .8 - run * a * .1 - (p.air || 0) * .5, 0, .09 + run * .06 + br]; R.armR = [-leg(s) * .8 - run * a * .1 - (p.air || 0) * .5, 0, -.09 - run * .06 - br]; R.foreL = [-.16 - run * a * 1.25, 0, 0]; R.foreR = [-.16 - run * a * 1.25, 0, 0];
    if (p.wave) { R.armR = [-.2, 0, -2.5 + Math.sin(p.t * 7) * .15]; R.foreR = [0, 0, -.4 + Math.sin(p.t * 7) * .35]; } if (p.drive) { R.armL = [-1.15, .1, 0]; R.armR = [-1.15, -.1, 0]; R.foreL = R.foreR = [-.35, 0, 0]; } if (p.use) { R.armR = [-1.25, 0, 0]; R.foreR = [-.5, 0, 0]; } if (p.talk) { R.foreR = [-1.0 + Math.sin(p.t * 3.1) * .3, 0, 0]; R.armR = [-.35, 0, -.12]; }
    root.compose(V.set(o.x, o.y + (bob - cr * .33 - sit * .46) * L.k, o.z), Q.setFromEuler(E.set(-(p.fall || 0) * 1.5, o.yaw, 0, 'YXZ')), S.set(L.k * L.wide, L.k, L.k * L.wide)); if (p.fall) root.elements[13] += .14 * p.fall;
    PARTS.forEach((q, i) => { const r = R[q[0]], J = this.J[i]; J.makeRotationFromEuler(E.set(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0, 'XYZ')).setPosition(q[4][0], q[4][1], q[4][2]); J.premultiply(q[3] < 0 ? root : this.J[q[3]]); this.im[i].setMatrixAt(n, J); this.im[i].setColorAt(n, L[q[2]]); });
  }
  end() { for (const m of this.im) { m.count = this.n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
}
const root = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();

/** Fictional passers-by following pavements and footpaths. */
export class Crowd {
  constructor(W) { this.W = W; this.list = []; this.max = 46; this.id = 1; this.out = new Map(); this.ok = e => (e.c >= 2 && e.c <= 7 && e.f & FLAG.URBAN && e.sw > .6 && !(e.f & 3) || e.c === 10 || e.c === 11) && !(e.f & 5); for (const e of W.edges) if (this.ok(e)) for (const [n, d] of [[e.a, 1], [e.b, -1]]) { let l = this.out.get(n); if (!l) this.out.set(n, l = []); l.push([e, d]); } }
  side(e, k) { return e.c >= 10 ? k * e.w * .22 : k * (e.w / 2 + Math.min(e.sw * .5, .85)); }
  update(dt, P, density, cars, rain) {
    if ((this.t = (this.t || 0) - dt) < 0) { this.t = 1.2; this.E = edgesAround(P.x, P.z, 130, this.ok); } const want = Math.round(this.max * density), q = {}; if (this.list.length < want && this.E?.length) for (let i = 0; i < 2; i++) { const e = this.E[Math.random() * this.E.length | 0], s = Math.random() * e.len, k = Math.random() < .5 ? 1 : -1; edgePoint(e, s, 1, this.side(e, k), q); const d = Math.hypot(q.x - P.x, q.z - P.z); if (d > (this.warm ? 45 : 8) && d < 130) { const id = this.id++, idle = hash(id * 23) < .16; this.list.push({ id, e, s, dir: Math.random() < .5 ? 1 : -1, k, x: q.x, z: q.z, y: 0, yaw: Math.random() * 6, v: 0, vt: 1.05 + hash(id * 29) * .55, L: look(id), ph: Math.random() * 6, idle, fall: 0, flee: 0, talk: idle && hash(id * 31) < .5 }); } } if (this.list.length >= want * .8) this.warm = true;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i], D = Math.hypot(p.x - P.x, p.z - P.z); if (D > 150) { this.list.splice(i, 1); continue; }
      if (p.down > 0) { p.down -= dt; p.fall = lerp(p.fall, p.down > .8 ? 1 : 0, Math.min(1, dt * 6)); p.x += (p.kx || 0) * dt; p.z += (p.kz || 0) * dt; p.kx *= 1 - dt * 3; p.kz *= 1 - dt * 3; const r = { x: p.x, z: p.z }; resolve(r, .3, p.y, 1.6); p.x = r.x; p.z = r.z; p.y = surfaceHeight(this.W, p.x, p.z, p.y || 1e4); continue; } p.fall = 0;
      for (const c of cars) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz); if (d > 11 || c.v < 1.5) continue; const f = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw), l = dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw); if (c.player && f > -2.4 && f < 2.5 && Math.abs(l) < 1.15 && c.v > 2.5) { p.down = 3.4; p.kx = Math.sin(c.yaw) * c.v * .55; p.kz = Math.cos(c.yaw) * c.v * .55; c.onHit?.(p); break; } if (f > 0 && f < c.v * 1.1 + 2 && Math.abs(l) < 2) { p.flee = 1; p.fx = Math.cos(c.yaw) * (l > 0 ? 1 : -1); p.fz = -Math.sin(c.yaw) * (l > 0 ? 1 : -1); } }
      if (p.flee > 0) { p.flee -= dt; p.v = lerp(p.v, 4.4, dt * 8); p.yaw += wrapPi(Math.atan2(p.fx, p.fz) - p.yaw) * Math.min(1, dt * 12); const r = { x: p.x + p.fx * p.v * dt, z: p.z + p.fz * p.v * dt }; resolve(r, .3, p.y, 1.6); p.x = r.x; p.z = r.z; }
      else if (p.idle) { p.v = 0; if (D < 5) p.yaw += wrapPi(Math.atan2(P.x - p.x, P.z - p.z) - p.yaw) * dt * 2; }
      else { const T = p.vt * (rain > .3 ? 1.6 : 1); p.s += p.dir * p.v * dt; if (p.s < 0 || p.s > p.e.len) { const n = p.dir > 0 ? p.e.b : p.e.a, l = (this.out.get(n) || []).filter(([e]) => e !== p.e); if (!l.length) { p.dir *= -1; p.s = clamp(p.s, 0, p.e.len); } else { const [e, d] = l[Math.random() * l.length | 0]; p.k *= d === p.dir ? 1 : -1; p.e = e; p.dir = d; p.s = d > 0 ? 0 : e.len; } } edgePoint(p.e, p.s, 1, this.side(p.e, p.k), q); const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); p.v = lerp(p.v, T, dt * 3); if (d > .02) { const mv = Math.min(d, (p.v + Math.min(d, 2) * .5) * dt * 1.15); const r = { x: p.x + dx / d * mv, z: p.z + dz / d * mv }; resolve(r, .22, p.y, 1.6); p.x = r.x; p.z = r.z; p.yaw += wrapPi(Math.atan2(dx, dz) - p.yaw) * Math.min(1, dt * 7); } if (d > 7) { p.s -= p.dir * p.v * dt; p.stuck = (p.stuck || 0) + dt; if (p.stuck > 5) this.list.splice(i, 1); } else p.stuck = 0; }
      p.y = surfaceHeight(this.W, p.x, p.z, p.y || 1e4); p.ph += p.v * dt * 4.1;
    }
  }
  draw(R, t) { for (const p of this.list) R.add(p, p.L, { phase: p.ph, amp: clamp(p.v / 1.3, 0, 1.15), run: clamp((p.v - 2) / 3, 0, 1), t: t + p.id, fall: p.fall, talk: p.talk }); }
}
