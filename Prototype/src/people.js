// Articulated low-poly people rendered with one instanced mesh per body part.
import * as THREE from 'three';
import { clamp, lerp, hash } from './data.js';
import { Mesher } from './build3d.js';
import { LEG, HIP, SOLE, cycleLen, runBlend, footAt, pelvis } from './gait.js';
export { cycleLen };
const W1 = [1, 1, 1], DK = [.05, .04, .04];
const lathe = (pts, sx = 1, sz = 1, n = 14) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n).scale(sx, 1, sz);
// part: geometry factory, colour slot, parent, joint offset
const thigh = () => new Mesher().geo(lathe([[.0, -.46], [.052, -.44], [.062, -.38], [.074, -.2], [.084, -.08], [.08, -.02], [.055, .025], [.0, .04]], 1, 1.06), W1).build();
const shin = () => new Mesher().geo(lathe([[.0, -.42], [.04, -.4], [.046, -.32], [.064, -.12], [.06, -.03], [.0, .05]], 1, 1.08), W1).build();
const upper = () => new Mesher().geo(lathe([[.0, -.31], [.044, -.29], [.048, -.2], [.06, -.06], [.066, .0], [.05, .05], [.0, .07]], 1, 1.05, 10), W1).build();
const fore = () => new Mesher().geo(lathe([[.0, -.27], [.031, -.25], [.036, -.16], [.045, -.05], [.043, .0], [.0, .04]], 1, 1, 10), W1).build();
const hand = () => new Mesher().ball(W1, 0, -.045, .004, .042, 1.35, .62, .95, 9).ball(W1, 0, -.03, .042, .017, 1.7, .9, .9, 6).build();
const shoe = () => new Mesher().ball(W1, 0, -.02, .0, .052, .95, .86, 1.15).ball(W1, 0, -.036, .1, .05, .72, .95, 1.75).box([.55, .55, .55], 0, -.062, .062, .088, .02, .27).build();
const PARTS = [
  ['hips', () => new Mesher().geo(lathe([[.0, -.118], [.07, -.115], [.125, -.095], [.158, -.045], [.161, .01], [.152, .07], [0, .1]], 1.05, .72, 18), W1).ball(W1, .068, -.066, -.034, .082, .86, .98, .98, 14).ball(W1, -.068, -.066, -.034, .082, .86, .98, .98, 14).build(), 'legs', -1, [0, .93, 0]],
  ['torso', () => new Mesher().geo(lathe([[.155, -.108], [.176, -.105], [.174, -.05], [.158, .03], [.158, .16], [.182, .3], [.19, .39], [.172, .46], [.11, .505], [.06, .53], [.0, .54]], 1.05, .765, 18), W1).ball(W1, .195, .432, 0, .072).ball(W1, -.195, .432, 0, .072).build(), 'top', 0, [0, .06, 0]],
  ['head', () => { const m = new Mesher(); m.cyl(W1, 0, -.12, -.005, .056, .05, .15, 10).ball(W1, 0, .1, .005, .106, 1.2, .9, 1.02, 16).ball(W1, 0, .03, .03, .07, .8, .95, .95, 12).ball(W1, 0, .078, .113, .017, 1.3, .9, 1.1, 8); for (const s of [-1, 1]) m.ball([.9, .9, .88], s * .038, .108, .088, .0155, .72, 1.1, .7, 8).ball(DK, s * .037, .108, .099, .008, 1, 1, .6, 6).box([.12, .09, .07], s * .039, .134, .099, .034, .007, .012, 0, 0, -s * .08).ball(W1, s * .097, .09, 0, .024, 1.35, .45, .9, 8); m.box([.62, .38, .34], 0, .038, .1, .042, .007, .012); return m.build(); }, 'skin', 1, [0, .59, 0]],
  ['hair', () => new Mesher().ball(W1, 0, .142, -.018, .116, 1.02, .97, 1.02, 16).ball(W1, 0, .075, -.05, .094, 1.15, .98, .76, 12).build(), 'hair', 2, [0, 0, 0]],
  ['armL', upper, 'upper', 1, [.232, .43, 0]], ['foreL', fore, 'sleeve', 4, [0, -.27, 0]], ['armR', upper, 'upper', 1, [-.232, .43, 0]], ['foreR', fore, 'sleeve', 6, [0, -.27, 0]],
  ['legL', thigh, 'legs', 0, [.085, -.03, 0]], ['shinL', shin, 'shin', 8, [0, -LEG, 0]], ['footL', shoe, 'shoe', 9, [0, -LEG, 0]], ['legR', thigh, 'legs', 0, [-.085, -.03, 0]], ['shinR', shin, 'shin', 11, [0, -LEG, 0]], ['footR', shoe, 'shoe', 12, [0, -LEG, 0]],
  ['handL', hand, 'skin', 5, [0, -.25, 0]], ['handR', hand, 'skin', 7, [0, -.25, 0]],
  // Optional garments: drawn only when the look carries that slot.
  ['jacket', () => new Mesher().geo(lathe([[.186, -.17], [.186, -.04], [.178, .1], [.194, .28], [.2, .38], [.182, .455], [.12, .505], [.085, .545]], 1.06, .76, 18), W1).geo(lathe([[.186, -.17], [.0, -.12]], 1.06, .76, 18), [.4, .4, .4]).box([.12, .12, .12], 0, .14, .146, .012, .5, .02, 0, -.06).ball(W1, .197, .43, 0, .08).ball(W1, -.197, .43, 0, .08).build(), 'jacket', 1, [0, 0, 0]],
  ['cap', () => new Mesher().geo(lathe([[.122, .0], [.122, .035], [.108, .08], [.06, .112], [0, .12]], .96, 1.04, 16), W1).geo(new THREE.CylinderGeometry(.1, .1, .012, 14, 1, false, -1.5, 3), W1, 0, .008, .062, .12, 0, 0, .9, 1, 1.25).build(), 'cap', 2, [0, .135, -.012]],
  ['glasses', () => { const m = new Mesher(); for (const s of [-1, 1]) m.box(W1, s * .04, .107, .11, .052, .032, .006).box(W1, s * .088, .113, .05, .005, .006, .12); return m.box(W1, 0, .115, .113, .03, .006, .005).build(); }, 'glasses', 2, [0, 0, 0]],
  ['hairlong', () => new Mesher().ball(W1, 0, .03, -.06, .1, 1.7, 1.05, .62, 14).ball(W1, .075, .04, -.01, .05, 2.1, .7, .8, 8).ball(W1, -.075, .04, -.01, .05, 2.1, .7, .8, 8).build(), 'hairL', 2, [0, 0, 0]],
  ['bun', () => new Mesher().ball(W1, 0, .19, -.12, .052, 1, 1, 1, 10).build(), 'bun', 2, [0, 0, 0]],
  ['beard', () => new Mesher().ball(W1, 0, .02, .055, .066, .75, 1, .72, 10).build(), 'beard', 2, [0, 0, 0]],
  ['hat', () => new Mesher().geo(lathe([[.17, .0], [.17, .012], [.115, .02], [.112, .075], [.09, .105], [0, .11]], .95, 1.05, 18), W1).build(), 'hat', 2, [0, .15, -.012]],
  ['skirt', () => new Mesher().geo(lathe([[.23, -.5], [.2, -.3], [.168, -.08], [.155, .05]], 1.0, .78, 16), W1).build(), 'skirt', 0, [0, 0, 0]],
  ['scarf', () => new Mesher().geo(new THREE.TorusGeometry(.075, .028, 8, 16), W1, 0, .5, .0, Math.PI / 2, 0, 0).box(W1, .04, .38, .13, .06, .22, .025, 0, -.12).build(), 'scarf', 1, [0, 0, 0]],
  ['shopR', () => new Mesher().box(W1, 0, -.3, 0, .1, .3, .26).bar(W1, [0, -.16, -.07], [0, -.05, -.03], .006).bar(W1, [0, -.16, .07], [0, -.05, .03], .006).build(), 'shopR', 7, [0, -.27, 0]],
  ['shopL', () => new Mesher().box(W1, 0, -.28, 0, .09, .26, .23).bar(W1, [0, -.16, -.06], [0, -.05, -.03], .006).bar(W1, [0, -.16, .06], [0, -.05, .03], .006).build(), 'shopL', 5, [0, -.27, 0]],
  ['phone', () => new Mesher().box([.08, .08, .09], 0, 0, 0, .072, .15, .009).box([.5, .62, .75], 0, 0, .0052, .062, .132, .002).build(), 'phone', 7, [0, -.31, .045]],
  ['cup', () => new Mesher().cyl(W1, 0, -.05, 0, .03, .037, .1, 12).cyl([.25, .16, .1], 0, .044, 0, .034, .034, .006, 12).build(), 'cup', 7, [0, -.31, .05]],
  ['bottle', () => new Mesher().cyl(W1, 0, -.1, 0, .032, .032, .16, 12).cyl(W1, 0, .06, 0, .032, .012, .05, 12).cyl([.2, .4, .8], 0, .11, 0, .014, .014, .02, 10).build(), 'bottle', 7, [0, -.31, .05]],
  ['snack', () => new Mesher().ball(W1, 0, 0, 0, .05, .7, 1.35, .8, 10).build(), 'snack', 7, [0, -.32, .05]],
  ['cane', () => new Mesher().bar(W1, [0, 0, .02], [0, -.72, .1], .011).bar(W1, [0, 0, -.05], [0, 0, .06], .013).build(), 'cane', 7, [0, -.3, 0]],
  ['bag', () => new Mesher().box(W1, 0, .22, -.2, .28, .38, .14).box([.6, .6, .6], 0, .14, -.275, .2, .16, .03).box(W1, .11, .3, .13, .035, .34, .02).box(W1, -.11, .3, .13, .035, .34, .02).build(), 'bag', 1, [0, 0, 0]]
];
const SKIN = ['#c98e6b', '#b97a58', '#dba37f', '#8a5a3f', '#e0ad8a', '#a86d4c'], HAIR = ['#1d1613', '#2c1f18', '#4a3222', '#8c8781', '#c7c2ba', '#6a4427'], TOP = ['#30465c', '#8c2f28', '#d8d2c4', '#3e4a3a', '#1f2327', '#b98a3f', '#5b6f7c', '#7a5a68', '#e6e3dc', '#46607a', '#a45536', '#27424a'], LEGC = ['#26303d', '#1c1d20', '#4a4338', '#3a4d66', '#6b6250', '#2b2b2f'], SHOE = ['#1a1715', '#e4e2dc', '#4d3524', '#2a2d33'];
const col = (a, h) => new THREE.Color(a[Math.floor(h * a.length) % a.length]);
const LIGHT = ['#f0ece2', '#dfe6ea', '#e8dfc8', '#cfd8d2'], WARM = ['#7a2f2a', '#c08a3c', '#a4553a', '#8c6a4a', '#5a3044'], COOL = ['#2f4b66', '#3a5a52', '#4a4f66', '#24323f', '#5c7a8c', '#6a7f5a'], COAT = ['#2a2d33', '#4a3a2e', '#59616a', '#6e5b45', '#33403a', '#7a6f60', '#1f2a3a', '#5a2f34'];
export const TYPES_P = ['everyday', 'elder', 'sport', 'office', 'student', 'worker', 'smart'];
/** Deterministic look of a passer-by. Everything is drawn from independent hashes, so two people rarely share more than a couple of traits. */
export const look = (n, type, cold = 0) => {
  const h = k => hash(n * k + k * .37), f = h(83) < .5, t = type || (h(89) < .4 ? 'everyday' : h(89) < .58 ? 'elder' : h(89) < .68 ? 'office' : h(89) < .8 ? 'student' : h(89) < .9 ? 'smart' : 'worker'), pal = [TOP, LIGHT, WARM, COOL][Math.floor(h(97) * 4)], old = t === 'elder';
  const o = { type: t, f, skin: col(SKIN, h(3)), hair: old ? col(['#b9b5ae', '#d8d5cf', '#8f8b86', '#a59c90'], h(5)) : col(['#17110f', '#241912', '#3a2618', '#5a3a22', '#7a5230', '#a27a44', '#6b2f1c', '#8c8781'], h(5)), top: col(pal, h(7)), legs: col(LEGC, h(11)), shoe: col(SHOE, h(13)), k: (f ? .885 : .95) + h(17) * .12 - (old ? .035 : 0), wide: .88 + h(19) * .16 + (h(23) < .22 ? .13 : 0) };
  o.sleeve = h(37) < .45 + cold * .5 ? o.top : o.skin; o.shin = h(41) < .8 + cold * .2 ? o.legs : o.skin;
  if (f) { if (h(101) < .52) o.hairL = o.hair; else if (h(101) < .7) o.bun = o.hair; if (h(103) < .26 && t !== 'sport' && t !== 'worker') { o.skirt = col(h(107) < .5 ? COAT : WARM, h(109)); o.shin = h(113) < .5 + cold * .4 ? new THREE.Color('#1d1b1e') : o.skin; } } else if (h(101) < .3) o.beard = o.hair;
  if (h(43) < .2 + cold * .65 && t !== 'sport') { o.jacket = col(h(47) < .6 ? COAT : pal, h(127)); o.sleeve = o.jacket; } if (h(131) < cold * .5) o.scarf = col(WARM, h(137));
  if (h(53) < .09 && t !== 'office') o.cap = col(TOP, h(59)); else if (old && !f && h(53) < .4) o.hat = col(COAT, h(59)); if (h(61) < (old ? .5 : .2)) o.glasses = new THREE.Color(h(61) < .1 ? '#15181a' : '#4a3a2c');
  if (t === 'student' && h(67) < .8 || h(67) < .1) o.bag = col(TOP, h(71)); if (t === 'sport') { o.top = col(['#d8d43a', '#e0573a', '#3a8fd0', '#e9e9e4', '#2a2d33'], h(7)); o.sleeve = h(37) < .5 ? o.top : o.skin; o.legs = new THREE.Color(h(11) < .6 ? '#17191c' : '#33405a'); o.shin = h(41) < .5 ? o.legs : o.skin; o.shoe = col(['#e8e6e0', '#d9532f', '#3aa0c0'], h(13)); }
  if (t === 'office' || t === 'smart') { o.jacket = col(COAT, h(127)); o.sleeve = o.jacket; o.legs = col(['#1c1d20', '#26303d', '#3a3633'], h(11)); o.shin = o.skirt ? o.shin : o.legs; o.shoe = new THREE.Color('#1a1512'); } if (t === 'worker') { o.top = col(['#2f4b66', '#3f5a3f', '#5a5f66'], h(7)); o.sleeve = o.top; o.legs = o.shin = new THREE.Color('#33383f'); if (h(139) < .4) { o.jacket = new THREE.Color('#cfd02e'); } }
  if (old && h(149) < .3) o.cane = new THREE.Color('#4a2f1c'); return o;
};
/** How alike two looks are, 0 to 1. Used to keep near neighbours apart. */
export const similarity = (a, b) => { const d = (x, y) => !x && !y ? 1 : !x || !y ? 0 : Math.abs(x.r - y.r) + Math.abs(x.g - y.g) + Math.abs(x.b - y.b) < .12 ? 1 : 0; return (d(a.jacket || a.top, b.jacket || b.top) * 3 + d(a.legs, b.legs) + d(a.hair, b.hair) + (a.f === b.f) + (!!a.hairL === !!b.hairL) + (!!a.jacket === !!b.jacket) + (!!a.skirt === !!b.skirt) + d(a.cap || a.hat, b.cap || b.hat)) / 10; };

export class People {
  constructor(scene, cap = 170) {
    this.cap = cap; const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, side: THREE.DoubleSide }); this.im = PARTS.map((p, i) => { const m = new THREE.InstancedMesh(p[1](), mat, cap); m.count = 0; m.frustumCulled = false; m.castShadow = i < 17; m.receiveShadow = true; scene.add(m); return m; }); this.J = PARTS.map(() => new THREE.Matrix4()); this.n = 0; this.opt = PARTS.map(() => 0); this.hand = PARTS.findIndex(p => p[0] === 'handR');
  }
  begin() { this.n = 0; this.opt.fill(0); }
  /** pose: {phase (cycles), v (m/s), sit, drive, ride, wave, crouch, air, fall, use, talk, aim, lean, cuffed} */
  add(o, L, p) {
    const n = this.n; if (n >= this.cap) return; this.n++; const v = p.v || 0, ph = p.phase || 0, run = runBlend(v), amp = clamp(v / .7, 0, 1), cr = p.crouch || 0, air = p.air || 0, sit = p.sit || 0, R = {}, br = Math.sin((p.t || 0) * 1.6 + n) * .012, w2 = 2 * Math.PI * ph, sw = Math.cos(w2);
    const lean = run * (.07 + v * .012) + cr * .5 + clamp(p.slope || 0, -.3, .7) * .16 * amp, hy = pelvis(ph, v) - cr * .3 - Math.min(.09, Math.abs(p.slope || 0) * .11) * amp; R.hips = [lean * .35, sw * amp * lerp(.07, .13, run), Math.sin(w2) * amp * .035];
    R.torso = [lean * .65 + br, -sw * amp * lerp(.13, .3, run), -Math.sin(w2) * amp * .02]; R.head = [-lean * .82 + (p.headPitch || 0), sw * amp * lerp(.06, .17, run) + (p.headYaw || 0), 0];
    // Two-bone inverse kinematics from pelvis to the planted or swinging foot.
    for (const [s, k] of [['L', 0], ['R', .5]]) {
      const f = footAt(ph + k, v, F1), z = f.z * amp, y = lerp(SOLE, f.y, amp) + clamp(z * (p.slope || 0), -.2, .3), th = f.th * amp, dz = z - (s === 'L' ? 1 : -1) * -.0, dy = y - (HIP + hy), d = Math.min(LEG * 2 - .003, Math.hypot(dz, dy)), a = Math.acos(d / (2 * LEG)), q = -Math.atan2(dz, -dy) - a; let t1 = q, t2 = 2 * a, t3 = th - q - 2 * a;
      if (air) { const A = s === 'L' ? [-.75, 1.05, .35] : [-.05, .75, .5]; t1 = lerp(t1, A[0], air); t2 = lerp(t2, A[1], air); t3 = lerp(t3, A[2], air); } if (sit) { t1 = lerp(t1, -1.5, sit); t2 = lerp(t2, 1.45, sit); t3 = lerp(t3, .05, sit); } if (p.ride) { t1 = -1.15; t2 = 1.45; t3 = -.15; }
      R['leg' + s] = [t1 - R.hips[0], -R.hips[1], (s === 'L' ? 1 : -1) * (p.ride ? .28 : .015) - R.hips[2]]; R['shin' + s] = [t2, 0, 0]; R['foot' + s] = [t3, 0, 0];
    }
    const A = amp * lerp(.4, .82, run), el = lerp(.2, 1.5, run) + amp * .12; R.armL = [A * sw - run * .12 - air * .7 - lean * .3, 0, .1 + run * .05 + air * .5 + br]; R.armR = [-A * sw - run * .12 - air * .7 - lean * .3, 0, -.1 - run * .05 - air * .5 - br]; R.foreL = [-el - Math.max(0, -sw) * amp * .3, -run * .3, 0]; R.foreR = [-el - Math.max(0, sw) * amp * .3, run * .3, 0];
    if (L.shopR && !p.use) R.armR[2] -= .06; if (L.shopL) R.armL[2] += .06; if (p.phone) { R.armR = [-.62, .1, -.12]; R.foreR = [-1.55, .25, 0]; R.head = [.38, -.12, 0]; } if (p.call) { R.armR = [-.7, .2, -.5]; R.foreR = [-2.35, .3, 0]; } if (p.drink) { const k = Math.sin(clamp(p.drink, 0, 1) * Math.PI); R.armR = [-.55 - k * .75, .15, -.18]; R.foreR = [-1.2 - k * 1.05, .3, 0]; R.head = [-.22 * k, 0, 0]; } if (p.eat) { const k = .5 + .5 * Math.sin(p.eat * 12); R.armR = [-.95 - k * .2, .2, -.12]; R.foreR = [-1.75 - k * .35, .3, 0]; R.head = [.1 * (1 - k), 0, 0]; } if (p.arms) { R.armL = [-.5, 0, .1]; R.armR = [-.5, 0, -.1]; R.foreL = [-1.5, 0, -1.15]; R.foreR = [-1.42, 0, 1.15]; } if (p.hips) { R.armL = [.25, 0, .75]; R.foreL = [-.1, 0, -1.55]; } if (p.lean2) { R.hips[0] = -.1; } if (p.wave) { R.armR = [-.2, 0, -2.5 + Math.sin(p.t * 7) * .15]; R.foreR = [0, 0, -.4 + Math.sin(p.t * 7) * .35]; } if (p.drive || p.ride) { R.armL = [-1.1, .1, 0]; R.armR = [-1.1, -.1, 0]; R.foreL = R.foreR = [-.4, 0, 0]; } if (p.ride) { R.torso = [.28, 0, 0]; R.head = [-.25, 0, 0]; } if (p.use) { R.armR = [-1.25, 0, 0]; R.foreR = [-.5, 0, 0]; } if (p.talk) { R.foreR = [-1.0 + Math.sin(p.t * 3.1) * .3, 0, 0]; R.armR = [-.35, 0, -.12]; } if (p.aim) { R.armR = [-1.5, .12, 0]; R.foreR = [-.08, 0, 0]; R.armL = [-1.35, -.45, 0]; R.foreL = [-.4, 0, 0]; } if (p.cuffed) { R.armL = [.5, .35, -.1]; R.armR = [.5, -.35, .1]; R.foreL = [-.4, .5, 0]; R.foreR = [-.4, -.5, 0]; } if (p.sing) { R.armR = [-.9, 0, -.2]; R.foreR = [-1.9, 0, 0]; R.armL = [-.6 + Math.sin(p.t * 1.3) * .4, 0, .5 + Math.sin(p.t * 1.7) * .25]; } if (p.guitar) { R.armR = [-.35, 0, -.25]; R.foreR = [-1.35 + Math.sin(p.t * 9) * .12, .7, 0]; R.armL = [-.75, 0, .25]; R.foreL = [-1.1, -.55, 0]; }
    if (p.rag) for (const n in p.rag.q) { const A = R[n], q = p.rag.q[n], w = p.rag.k; if (A) { A[0] = lerp(A[0], q.x, w); A[1] = lerp(A[1], 0, w); A[2] = lerp(A[2] || 0, q.z, w); } }
    // A hand on something in the world: two-bone arm from the shoulder to the target.
    if (p.reach) for (const [h, sx] of [['L', .232], ['R', -.232]]) { const t = p.reach[h]; if (!t) continue; const up = 1.42 + hy * (1 - sit) - sit * .46, dx = (t[0] - o.x) / L.k, dz = (t[2] - o.z) / L.k, c = Math.cos(o.yaw), q = Math.sin(o.yaw), x = dx * c - dz * q - sx, y = (t[1] - o.y) / L.k - up, z = dx * q + dz * c, d = Math.min(.535, Math.max(.12, Math.hypot(x, y, z))), D = Math.hypot(x, y, z) || 1, b = Math.acos(clamp(d / .54, 0, 1)), rz = Math.asin(clamp(x / D, -.98, .98)), rx = Math.atan2(-z, -y), w = p.reach.k ?? 1, A = R['arm' + h], B = R['fore' + h]; A[0] = lerp(A[0], rx + b - R.torso[0], w); A[1] = lerp(A[1], 0, w); A[2] = lerp(A[2], rz, w); B[0] = lerp(B[0], -2 * b, w); B[1] = lerp(B[1], 0, w); B[2] = lerp(B[2], 0, w); }
    root.compose(V.set(o.x, o.y + (hy * (1 - sit) * (1 - air) - sit * .46 - (p.ride ? .06 : 0)) * L.k, o.z), Q.setFromEuler(E.set(-(p.fall || 0) * 1.5, o.yaw, p.lean || 0, 'YXZ')), S.set(L.k * L.wide, L.k, L.k)); if (p.fall) root.elements[13] += .14 * Math.min(1, Math.abs(p.fall));
    for (let i = 0; i < PARTS.length; i++) { const q = PARTS[i], c = q[2] === 'upper' ? L.jacket && L.sleeve === L.jacket ? L.jacket : L.top : q[2] === 'legs' && L.skirt || L[q[2]]; let slot = n; if (i >= 16) { if (!c) continue; slot = this.opt[i]++; } const r = R[q[0]], J = this.J[i]; J.makeRotationFromEuler(E.set(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0, 'XYZ')).setPosition(q[4][0], q[4][1], q[4][2]); J.premultiply(q[3] < 0 ? root : this.J[q[3]]); this.im[i].setMatrixAt(slot, J); this.im[i].setColorAt(slot, c || (q[2] === 'sleeve' ? L.top : L.legs)); }
  }
  end() { this.im.forEach((m, i) => { m.count = i >= 16 ? this.opt[i] : this.n; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }); }
}
const root = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), F1 = {};
