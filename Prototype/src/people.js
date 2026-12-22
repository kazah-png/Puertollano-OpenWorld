// Articulated low-poly people rendered with one instanced mesh per body part.
import * as THREE from 'three';
import { clamp, lerp, hash, wrapPi, surfaceHeight, edgePoint, edgesAround, FLAG } from './data.js';
import { Mesher } from './build3d.js';
import { resolve } from './collide.js';
import { LEG, HIP, SOLE, cycleLen, runBlend, footAt, pelvis } from './gait.js';
export { cycleLen };
const W1 = [1, 1, 1], DK = [.05, .04, .04];
const lathe = (pts, sx = 1, sz = 1, n = 14) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n).scale(sx, 1, sz);
// part: geometry factory, colour slot, parent, joint offset
const thigh = () => new Mesher().geo(lathe([[.0, -.46], [.052, -.44], [.062, -.38], [.075, -.2], [.09, -.04], [.088, .03], [.0, .07]], 1, 1.06), W1).build();
const shin = () => new Mesher().geo(lathe([[.0, -.42], [.04, -.4], [.046, -.32], [.064, -.12], [.06, -.03], [.0, .05]], 1, 1.08), W1).build();
const upper = () => new Mesher().geo(lathe([[.0, -.31], [.044, -.29], [.048, -.2], [.06, -.06], [.066, .0], [.05, .05], [.0, .07]], 1, 1.05, 10), W1).build();
const fore = () => new Mesher().geo(lathe([[.0, -.27], [.031, -.25], [.036, -.16], [.045, -.05], [.043, .0], [.0, .04]], 1, 1, 10), W1).build();
const hand = () => new Mesher().ball(W1, 0, -.045, .004, .042, 1.35, .62, .95, 9).ball(W1, 0, -.03, .042, .017, 1.7, .9, .9, 6).build();
const shoe = () => new Mesher().ball(W1, 0, -.02, .0, .052, .95, .86, 1.15).ball(W1, 0, -.036, .1, .05, .72, .95, 1.75).box([.55, .55, .55], 0, -.062, .062, .088, .02, .27).build();
const PARTS = [
  ['hips', () => new Mesher().geo(lathe([[.0, -.16], [.1, -.13], [.158, -.06], [.158, .02], [.148, .08], [0, .1]], 1.02, .7), W1).build(), 'legs', -1, [0, .93, 0]],
  ['torso', () => new Mesher().geo(lathe([[.0, -.12], [.156, -.115], [.157, -.04], [.151, .04], [.158, .16], [.182, .3], [.19, .39], [.172, .46], [.11, .505], [.06, .53], [.0, .54]], 1.06, .66, 16), W1).ball(W1, .195, .432, 0, .072).ball(W1, -.195, .432, 0, .072).build(), 'top', 0, [0, .06, 0]],
  ['head', () => { const m = new Mesher(); m.cyl(W1, 0, -.12, -.005, .056, .05, .15, 10).ball(W1, 0, .1, .005, .106, 1.2, .9, 1.02, 16).ball(W1, 0, .03, .03, .07, .8, .95, .95, 12).ball(W1, 0, .078, .113, .017, 1.3, .9, 1.1, 8); for (const s of [-1, 1]) m.ball([.9, .9, .88], s * .038, .108, .088, .0155, .72, 1.1, .7, 8).ball(DK, s * .037, .108, .099, .008, 1, 1, .6, 6).box([.12, .09, .07], s * .039, .134, .099, .034, .007, .012, 0, 0, -s * .08).ball(W1, s * .097, .09, 0, .024, 1.35, .45, .9, 8); m.box([.62, .38, .34], 0, .038, .1, .042, .007, .012); return m.build(); }, 'skin', 1, [0, .59, 0]],
  ['hair', () => new Mesher().ball(W1, 0, .142, -.018, .116, 1.02, .97, 1.02, 16).ball(W1, 0, .075, -.05, .094, 1.15, .98, .76, 12).build(), 'hair', 2, [0, 0, 0]],
  ['armL', upper, 'top', 1, [.232, .43, 0]], ['foreL', fore, 'sleeve', 4, [0, -.27, 0]], ['armR', upper, 'top', 1, [-.232, .43, 0]], ['foreR', fore, 'sleeve', 6, [0, -.27, 0]],
  ['legL', thigh, 'legs', 0, [.09, -.03, 0]], ['shinL', shin, 'shin', 8, [0, -LEG, 0]], ['footL', shoe, 'shoe', 9, [0, -LEG, 0]], ['legR', thigh, 'legs', 0, [-.09, -.03, 0]], ['shinR', shin, 'shin', 11, [0, -LEG, 0]], ['footR', shoe, 'shoe', 12, [0, -LEG, 0]],
  ['handL', hand, 'skin', 5, [0, -.25, 0]], ['handR', hand, 'skin', 7, [0, -.25, 0]],
  // Optional garments: drawn only when the look carries that slot.
  ['jacket', () => new Mesher().geo(lathe([[.176, -.15], [.18, -.02], [.176, .1], [.194, .28], [.2, .38], [.182, .455], [.12, .505], [.085, .545]], 1.06, .7, 16), W1).geo(lathe([[.176, -.15], [.0, -.1]], 1.06, .7, 16), [.4, .4, .4]).box([.12, .12, .12], 0, .14, .136, .012, .5, .02, 0, -.06).ball(W1, .197, .43, 0, .08).ball(W1, -.197, .43, 0, .08).build(), 'jacket', 1, [0, 0, 0]],
  ['cap', () => new Mesher().geo(lathe([[.122, .0], [.122, .035], [.108, .08], [.06, .112], [0, .12]], .96, 1.04, 16), W1).geo(new THREE.CylinderGeometry(.1, .1, .012, 14, 1, false, -1.5, 3), W1, 0, .008, .062, .12, 0, 0, .9, 1, 1.25).build(), 'cap', 2, [0, .135, -.012]],
  ['glasses', () => { const m = new Mesher(); for (const s of [-1, 1]) m.box(W1, s * .04, .107, .11, .052, .032, .006).box(W1, s * .088, .113, .05, .005, .006, .12); return m.box(W1, 0, .115, .113, .03, .006, .005).build(); }, 'glasses', 2, [0, 0, 0]],
  ['bag', () => new Mesher().box(W1, 0, .22, -.2, .28, .38, .14).box([.6, .6, .6], 0, .14, -.275, .2, .16, .03).box(W1, .11, .3, .13, .035, .34, .02).box(W1, -.11, .3, .13, .035, .34, .02).build(), 'bag', 1, [0, 0, 0]]
];
const SKIN = ['#c98e6b', '#b97a58', '#dba37f', '#8a5a3f', '#e0ad8a', '#a86d4c'], HAIR = ['#1d1613', '#2c1f18', '#4a3222', '#8c8781', '#c7c2ba', '#6a4427'], TOP = ['#30465c', '#8c2f28', '#d8d2c4', '#3e4a3a', '#1f2327', '#b98a3f', '#5b6f7c', '#7a5a68', '#e6e3dc', '#46607a', '#a45536', '#27424a'], LEGC = ['#26303d', '#1c1d20', '#4a4338', '#3a4d66', '#6b6250', '#2b2b2f'], SHOE = ['#1a1715', '#e4e2dc', '#4d3524', '#2a2d33'];
const col = (a, h) => new THREE.Color(a[Math.floor(h * a.length) % a.length]);
export const look = n => { const o = { skin: col(SKIN, hash(n * 3)), hair: col(HAIR, hash(n * 5)), top: col(TOP, hash(n * 7)), legs: col(LEGC, hash(n * 11)), shoe: col(SHOE, hash(n * 13)), k: .92 + hash(n * 17) * .14, wide: .92 + hash(n * 19) * .2 }; o.sleeve = hash(n * 37) < .55 ? o.top : o.skin; o.shin = hash(n * 41) < .84 ? o.legs : o.skin; if (hash(n * 43) < .34) { o.jacket = col(TOP, hash(n * 47)); o.sleeve = o.jacket; } if (hash(n * 53) < .1) o.cap = col(TOP, hash(n * 59)); if (hash(n * 61) < .2) o.glasses = new THREE.Color('#15181a'); if (hash(n * 67) < .14) o.bag = col(TOP, hash(n * 71)); return o; };

export class People {
  constructor(scene, cap = 110) {
    this.cap = cap; const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, side: THREE.DoubleSide }); this.im = PARTS.map((p, i) => { const m = new THREE.InstancedMesh(p[1](), mat, cap); m.count = 0; m.frustumCulled = false; m.castShadow = i < 17; m.receiveShadow = true; scene.add(m); return m; }); this.J = PARTS.map(() => new THREE.Matrix4()); this.n = 0; this.opt = PARTS.map(() => 0);
  }
  begin() { this.n = 0; this.opt.fill(0); }
  /** pose: {phase (cycles), v (m/s), sit, drive, ride, wave, crouch, air, fall, use, talk, aim, lean, cuffed} */
  add(o, L, p) {
    const n = this.n; if (n >= this.cap) return; this.n++; const v = p.v || 0, ph = p.phase || 0, run = runBlend(v), amp = clamp(v / .7, 0, 1), cr = p.crouch || 0, air = p.air || 0, sit = p.sit || 0, R = {}, br = Math.sin((p.t || 0) * 1.6 + n) * .012, w2 = 2 * Math.PI * ph, sw = Math.cos(w2);
    const lean = run * (.07 + v * .012) + cr * .5, hy = pelvis(ph, v) - cr * .3; R.hips = [lean * .35, sw * amp * lerp(.07, .13, run), Math.sin(w2) * amp * .035];
    R.torso = [lean * .65 + br, -sw * amp * lerp(.13, .3, run), -Math.sin(w2) * amp * .02]; R.head = [-lean * .82 + (p.headPitch || 0), sw * amp * lerp(.06, .17, run) + (p.headYaw || 0), 0];
    // Two-bone inverse kinematics from pelvis to the planted or swinging foot.
    for (const [s, k] of [['L', 0], ['R', .5]]) {
      const f = footAt(ph + k, v, F1), z = f.z * amp, y = lerp(SOLE, f.y, amp), th = f.th * amp, dz = z - (s === 'L' ? 1 : -1) * -.0, dy = y - (HIP + hy), d = Math.min(LEG * 2 - .003, Math.hypot(dz, dy)), a = Math.acos(d / (2 * LEG)), q = -Math.atan2(dz, -dy) - a; let t1 = q, t2 = 2 * a, t3 = th - q - 2 * a;
      if (air) { const A = s === 'L' ? [-.75, 1.05, .35] : [-.05, .75, .5]; t1 = lerp(t1, A[0], air); t2 = lerp(t2, A[1], air); t3 = lerp(t3, A[2], air); } if (sit) { t1 = lerp(t1, -1.5, sit); t2 = lerp(t2, 1.45, sit); t3 = lerp(t3, .05, sit); } if (p.ride) { t1 = -1.15; t2 = 1.45; t3 = -.15; }
      R['leg' + s] = [t1 - R.hips[0], -R.hips[1], (s === 'L' ? 1 : -1) * (p.ride ? .28 : .015) - R.hips[2]]; R['shin' + s] = [t2, 0, 0]; R['foot' + s] = [t3, 0, 0];
    }
    const A = amp * lerp(.4, .82, run), el = lerp(.2, 1.5, run) + amp * .12; R.armL = [A * sw - run * .12 - air * .7 - lean * .3, 0, .1 + run * .05 + air * .5 + br]; R.armR = [-A * sw - run * .12 - air * .7 - lean * .3, 0, -.1 - run * .05 - air * .5 - br]; R.foreL = [-el - Math.max(0, -sw) * amp * .3, -run * .3, 0]; R.foreR = [-el - Math.max(0, sw) * amp * .3, run * .3, 0];
    if (p.wave) { R.armR = [-.2, 0, -2.5 + Math.sin(p.t * 7) * .15]; R.foreR = [0, 0, -.4 + Math.sin(p.t * 7) * .35]; } if (p.drive || p.ride) { R.armL = [-1.1, .1, 0]; R.armR = [-1.1, -.1, 0]; R.foreL = R.foreR = [-.4, 0, 0]; } if (p.ride) { R.torso = [.28, 0, 0]; R.head = [-.25, 0, 0]; } if (p.use) { R.armR = [-1.25, 0, 0]; R.foreR = [-.5, 0, 0]; } if (p.talk) { R.foreR = [-1.0 + Math.sin(p.t * 3.1) * .3, 0, 0]; R.armR = [-.35, 0, -.12]; } if (p.aim) { R.armR = [-1.5, .12, 0]; R.foreR = [-.08, 0, 0]; R.armL = [-1.35, -.45, 0]; R.foreL = [-.4, 0, 0]; } if (p.cuffed) { R.armL = [.5, .35, -.1]; R.armR = [.5, -.35, .1]; R.foreL = [-.4, .5, 0]; R.foreR = [-.4, -.5, 0]; } if (p.sing) { R.armR = [-.9, 0, -.2]; R.foreR = [-1.9, 0, 0]; R.armL = [-.6 + Math.sin(p.t * 1.3) * .4, 0, .5 + Math.sin(p.t * 1.7) * .25]; } if (p.guitar) { R.armR = [-.35, 0, -.25]; R.foreR = [-1.35 + Math.sin(p.t * 9) * .12, .7, 0]; R.armL = [-.75, 0, .25]; R.foreL = [-1.1, -.55, 0]; }
    root.compose(V.set(o.x, o.y + (hy * (1 - sit) * (1 - air) - sit * .46 - (p.ride ? .06 : 0)) * L.k, o.z), Q.setFromEuler(E.set(-(p.fall || 0) * 1.5, o.yaw, p.lean || 0, 'YXZ')), S.set(L.k * L.wide, L.k, L.k)); if (p.fall) root.elements[13] += .14 * p.fall;
    for (let i = 0; i < PARTS.length; i++) { const q = PARTS[i], c = L[q[2]]; let slot = n; if (i >= 16) { if (!c) continue; slot = this.opt[i]++; } const r = R[q[0]], J = this.J[i]; J.makeRotationFromEuler(E.set(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0, 'XYZ')).setPosition(q[4][0], q[4][1], q[4][2]); J.premultiply(q[3] < 0 ? root : this.J[q[3]]); this.im[i].setMatrixAt(slot, J); this.im[i].setColorAt(slot, c || (q[2] === 'sleeve' ? L.top : L.legs)); }
  }
  end() { this.im.forEach((m, i) => { m.count = i >= 16 ? this.opt[i] : this.n; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }); }
}
const root = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), F1 = {};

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
      p.y = surfaceHeight(this.W, p.x, p.z, p.y || 1e4); p.ph += Math.hypot(p.x - (p.lx ?? p.x), p.z - (p.lz ?? p.z)) / (cycleLen(p.v) * p.L.k); p.lx = p.x; p.lz = p.z;
    }
  }
  draw(R, t) { for (const p of this.list) R.add(p, p.L, { phase: p.ph, v: p.v, t: t + p.id, fall: p.fall, talk: p.talk }); }
}
