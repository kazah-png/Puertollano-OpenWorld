// Vehicle bodies, player driving model, traffic and parked cars.
import * as THREE from 'three';
import { clamp, lerp, hash, wrapPi, groundHeight, surfaceHeight, surfaceType, edgePoint, edgesAround, FLAG } from './data.js';
import { Mesher, rgb } from './build3d.js';
import { resolve } from './collide.js';

// Original body shapes. Lengths in metres; z runs forward.
export const TYPES = [
  { id: 'hatch', name: 'Calatrava', L: 3.95, W: 1.74, belt: .95, roof: 1.47, hood: .82, cab: [-1.78, 1.02], top: [-1.35, .22], wb: 2.5, m: 1120, P: 74, wr: .31 },
  { id: 'sedan', name: 'Almagre', L: 4.55, W: 1.8, belt: .93, roof: 1.43, hood: .84, cab: [-1.55, 1.12], top: [-.95, .25], wb: 2.7, m: 1400, P: 110, wr: .33 },
  { id: 'suv', name: 'Sierra', L: 4.4, W: 1.86, belt: 1.08, roof: 1.66, hood: 1.0, cab: [-2.02, 1.12], top: [-1.72, .35], wb: 2.66, m: 1560, P: 105, wr: .36 },
  { id: 'van', name: 'Jarrilla', L: 4.6, W: 1.84, belt: 1.12, roof: 1.86, hood: 1.04, cab: [-2.2, 1.5], top: [-2.16, .72], wb: 2.8, m: 1480, P: 78, wr: .32, van: 1 },
  { id: 'coupe', name: 'Bocamina', L: 4.35, W: 1.84, belt: .86, roof: 1.29, hood: .78, cab: [-1.62, .92], top: [-.75, .1], wb: 2.6, m: 1290, P: 195, wr: .34 }
];
const PAINT = ['#e9e9e6', '#dfe1e0', '#8b9094', '#5b6166', '#1c1f22', '#22262b', '#7d1f1b', '#1f3a5c', '#9aa3a8', '#c9c2b2', '#3f4a3c', '#a8431f'];

function body(T) {
  const paint = new Mesher(), dark = new Mesher(), glass = new Mesher(), h = T.L / 2, w = T.W / 2, W = [1, 1, 1], bot = .24, ST = 11;
  // Lower shell: rounded sections lofted from tail to nose.
  const sect = i => { const t = i / (ST - 1), z = lerp(-h, h, t), e = Math.pow(Math.abs(t * 2 - 1), 5), nose = Math.pow(clamp((t - .72) / .28, 0, 1), 2), tail = Math.pow(clamp((.12 - t) / .12, 0, 1), 2), k = 1 - .10 * e - .05 * nose, yt = t > .62 ? lerp(T.belt, T.hood - .16 * nose, clamp((t - .62) / .14, 0, 1)) : T.belt - (T.van ? 0 : .05 * tail), yb = bot + .06 * e; const ym = lerp(yb, yt, .55), ww = w * k; return [[-ww * .92, yb], [-ww, lerp(yb, yt, .22)], [-ww, ym], [-ww * .965, yt - .06], [-ww * .88, yt], [0, yt + .035], [ww * .88, yt], [ww * .965, yt - .06], [ww, ym], [ww, lerp(yb, yt, .22)], [ww * .92, yb]].map(([x, y]) => [x, y, z]); };
  const S = [...Array(ST)].map((_, i) => sect(i)); for (let i = 0; i < ST - 1; i++) for (let j = 0; j < 10; j++) paint.quad(W, S[i][j], S[i][j + 1], S[i + 1][j + 1], S[i + 1][j]); for (const [s, f] of [[S[0], 1], [S[ST - 1], 0]]) for (let j = 1; j < 10; j++) f ? paint.quad(W, s[0], s[j + 1], s[j], s[0]) : paint.quad(W, s[0], s[j], s[j + 1], s[0]);
  // Greenhouse.
  const [c0, c1] = T.cab, [t0, t1] = T.top, bw = w * .885, rw = w * (T.van ? .84 : .72), yb = T.belt - .005, yr = T.roof; const a = [[-bw, yb, c0], [bw, yb, c0], [bw, yb, c1], [-bw, yb, c1]], b = [[-rw, yr, t0], [rw, yr, t0], [rw, yr, t1], [-rw, yr, t1]];
  const mid = (t0 + t1) / 2; paint.quad(W, b[3], b[2], [rw, yr + .05, mid], [-rw, yr + .05, mid]).quad(W, [-rw, yr + .05, mid], [rw, yr + .05, mid], b[1], b[0]).quad(W, b[3], [-rw, yr + .05, mid], b[0], b[0]).quad(W, b[2], b[1], [rw, yr + .05, mid], b[2]);
  const sides = [[a[0], a[1], b[1], b[0]], [a[1], a[2], b[2], b[1]], [a[2], a[3], b[3], b[2]], [a[3], a[0], b[0], b[3]]], L3 = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  sides.forEach((s, i) => { const f = (p, q, r, t, m, u0, u1, v0, v1, o, col) => { const at = (u, v) => L3(L3(p, q, u), L3(t, r, u), v), n = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]][i]; m.quad(col, ...[at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)].map(e => e.map((x, k) => x + n[k] * o)).reverse()); }; const [p, q, r, t] = s; f(p, q, r, t, paint, 0, 1, 0, 1, 0, W); const G = [.012, .016, .02]; if (i % 2 === 0) f(p, q, r, t, glass, .05, .95, .08, .93, .012, G); else if (T.van) f(p, q, r, t, glass, i === 1 ? .66 : .05, i === 1 ? .95 : .34, .1, .9, .012, G); else { f(p, q, r, t, glass, .05, .475, .08, .9, .012, G); f(p, q, r, t, glass, .52, .95, .08, .9, .012, G); } });
  // Details.
  const k = '#121314', y0 = T.belt * .66; dark.box(k, 0, .33, h - .03, T.W * .84, .2, .12).box(k, 0, .33, -h + .03, T.W * .84, .2, .12).box('#0b0c0d', 0, .54, h - .015, T.W * .42, .13, .05).box(k, 0, .22, 0, T.W * .9, .1, T.L * .86).box('#d9d9d2', 0, .5, -h - .0, .5, .11, .03).box('#d9d9d2', 0, .36, h + .03, .5, .11, .03);
  for (const s of [-1, 1]) { dark.box('#cfd8dc', s * w * .7, y0, h - .06, .36, .13, .16).box('#5e0f0b', s * w * .78, y0 + .04, -h + .035, .26, .16, .1).box(k, s * (w + .07), T.belt + .05, c1 - .32, .17, .12, .09); for (const e of [-1, 1]) dark.geo(new THREE.CylinderGeometry(T.wr + .065, T.wr + .065, .05, 18), '#08090a', s * (w - .012), T.wr + .01, e * T.wb / 2, 0, 0, Math.PI / 2); dark.box('#1a1b1c', s * (w + .002), y0 - .02, 0, .02, .05, T.wb - T.wr * 2.4); if (!T.van) dark.box('#1a1c1d', s * (w * .985), T.belt - .12, -.45, .02, .03, .18); }
  const lamps = new Mesher(); for (const s of [-1, 1]) { lamps.box([1.6, 1.5, 1.25], s * w * .7, y0, h + .01, .32, .1, .06); lamps.box([1.1, .03, .02], s * w * .78, y0 + .04, -h - .008, .22, .11, .03); }
  return { paint: paint.build(), dark: dark.build(), glass: glass.build(), lamps: lamps.build() };
}
function wheel(r) { const m = new Mesher(); m.geo(new THREE.CylinderGeometry(r, r, .2, 20), '#101112', 0, 0, 0, 0, 0, Math.PI / 2).geo(new THREE.CylinderGeometry(r * .66, r * .66, .21, 16), '#8f9496', 0, 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 5; i++) { const a = i * 1.2566; m.geo(Mesher.B, '#2a2c2e', 0, Math.sin(a) * r * .4, Math.cos(a) * r * .4, -a, 0, 0, .222, .05, r * .26); } return m.build(); }

export class CarModels {
  constructor(scene, cap = 120) {
    this.scene = scene; this.mats = { paint: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .38, metalness: .25, clearcoat: .8, clearcoatRoughness: .12, side: THREE.DoubleSide }), dark: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .06, metalness: .6, side: THREE.DoubleSide }), lamps: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }) };
    this.geo = TYPES.map(T => ({ ...body(T), wheel: wheel(T.wr) })); this.sets = TYPES.map((T, i) => { const o = {}; for (const k of ['paint', 'dark', 'glass', 'lamps', 'wheel']) { const im = new THREE.InstancedMesh(this.geo[i][k], this.mats[k === 'wheel' ? 'dark' : k], cap * (k === 'wheel' ? 4 : 1)); im.count = 0; im.frustumCulled = false; im.castShadow = k === 'paint' || k === 'wheel'; im.receiveShadow = k !== 'lamps'; scene.add(im); o[k] = im; } return o; }); this.cap = cap;
  }
  begin() { for (const s of this.sets) for (const k in s) s[k].count = 0; }
  add(c, lights) {
    const s = this.sets[c.type], n = s.paint.count; if (n >= this.cap) return; const T = TYPES[c.type]; M.makeRotationFromEuler(EU.set(c.pitch || 0, c.yaw, c.roll || 0, 'YXZ')).setPosition(c.x, c.y, c.z);
    for (const k of ['paint', 'dark', 'glass']) { s[k].setMatrixAt(n, M); s[k].count = n + 1; } s.paint.setColorAt(n, c.color); if (lights) { const q = s.lamps.count; s.lamps.setMatrixAt(q, M); s.lamps.count = q + 1; }
    for (let i = 0; i < 4; i++) { const f = i < 2 ? 1 : -1, sd = i % 2 ? 1 : -1; M2.makeRotationFromEuler(EU.set(c.spin || 0, f > 0 ? (c.steer || 0) : 0, 0, 'YXZ')).setPosition(sd * (T.W / 2 - .1), T.wr, f * T.wb / 2); s.wheel.setMatrixAt(s.wheel.count++, M2.premultiply(M)); }
  }
  end() { for (const s of this.sets) for (const k in s) { s[k].instanceMatrix.needsUpdate = true; if (s[k].instanceColor) s[k].instanceColor.needsUpdate = true; s[k].visible = s[k].count > 0; } }
}
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), EU = new THREE.Euler();
export const paintFor = n => new THREE.Color(PAINT[Math.floor(hash(n) * PAINT.length)]);

/** Player-driven car: planar bicycle model with load-independent tyre saturation, run at a fixed step. */
export class Car {
  constructor(type, x, z, yaw, color) { Object.assign(this, { type, x, z, yaw, color, y: groundHeight(x, z), vx: 0, vy: 0, r: 0, steer: 0, spin: 0, pitch: 0, roll: 0, gear: 1, rpm: 900, health: 100, vyaw: 0, slip: 0, hit: 0, odo: 0, surf: 0, hand: 0, bp: 0, br: 0, lights: true }); }
  step(dt, inp, W) {
    const T = TYPES[this.type], g = 9.81, L = T.wb, v = Math.abs(this.vx); if ((this.tick = (this.tick || 0) + 1) % 12 === 0) this.surf = surfaceType(this.x, this.z);
    const mu = [1.0, .68, .56][this.surf] * (1 - .28 * (inp.wet || 0)), max = lerp(.62, .075, clamp(v / 42, 0, 1) ** .55); this.steer += clamp(inp.steer * max - this.steer, -dt * 2.6, dt * 2.6);
    const cs = Math.cos(this.yaw), sn = Math.sin(this.yaw), a = 1.2, hF = surfaceHeight(W, this.x + sn * a, this.z + cs * a, this.y), hB = surfaceHeight(W, this.x - sn * a, this.z - cs * a, this.y), hR = surfaceHeight(W, this.x + cs * .7, this.z - sn * .7, this.y), hL = surfaceHeight(W, this.x - cs * .7, this.z + sn * .7, this.y);
    const slope = (hF - hB) / (2 * a), bank = (hR - hL) / 1.4;
    // Drivetrain with automatic five-speed box.
    let F = 0; const thr = inp.throttle, brk = inp.brake, dmg = .55 + .45 * this.health / 100; const G = [3.6, 2.1, 1.42, 1.05, .82], FD = 4.1; 
    if (this.vx > -.5 && !(brk > 0 && this.vx < .6)) { const wr = v / T.wr * FD * G[this.gear - 1] * 9.55; if (wr > 5300 && this.gear < 5) this.gear++; else if (wr < 2000 && this.gear > 1) this.gear--; this.rpm += (Math.max(850 + thr * 1500, wr) - this.rpm) * Math.min(1, dt * 9); const pw = T.P * 1000 * dmg * clamp(this.rpm / 4200, .35, 1); F += thr * Math.min(pw / Math.max(v, 2.5), T.m * g * .62 * mu); if (brk) F -= brk * T.m * g * .92 * mu * Math.min(1, v / .8); }
    else { this.gear = 1; this.rpm += (1100 + brk * 1600 + v * 160 - this.rpm) * Math.min(1, dt * 8); if (brk) F -= v < 9 ? brk * T.m * 3.1 : 0; if (thr) F += thr * T.m * g * .9 * mu; }
    F -= this.vx * v * .42 + this.vx * (this.surf ? 95 : 13); if (!thr && !brk) F -= clamp(this.vx * 400, -T.m * .5, T.m * .5); F -= T.m * g * slope / Math.hypot(1, slope);
    if (inp.hand) F -= Math.sign(this.vx) * T.m * g * .42 * mu * Math.min(1, v); this.hand = inp.hand;
    // Lateral tyre forces.
    const lf = L * .5, vv = Math.max(v, 2.2), sgn = this.vx < 0 ? -1 : 1, af = Math.atan2(this.vy + this.r * lf, vv) - this.steer * sgn, ar = Math.atan2(this.vy - this.r * lf, vv), N = T.m * g * .5, sat = x => Math.sin(1.45 * Math.atan(x * 8.5)); const Ff = -sat(af) * N * mu, Fr = -sat(ar) * N * mu * (inp.hand ? .42 : 1.04), I = T.m * 1.55;
    this.vx += (F / T.m + this.vy * this.r - Math.abs(Ff * Math.sin(this.steer)) / T.m * Math.sign(this.vx) * .6) * dt; this.vy += ((Ff * Math.cos(this.steer) + Fr) / T.m - this.vx * this.r - g * bank * .5) * dt; this.r += (Ff * lf * Math.cos(this.steer) - Fr * lf) / I * dt;
    if (v < 4) { const k = 1 - v / 4, kr = this.vx * Math.tan(this.steer) / L; this.r = lerp(this.r, kr, Math.min(1, k * dt * 14)); this.vy *= 1 - Math.min(1, k * dt * 12); } if (v < .15 && !thr && !brk && Math.abs(slope) < .3) { this.vx *= .8; this.r *= .8; }
    this.slip = Math.max(Math.abs(af), Math.abs(ar)) * Math.min(1, v / 6);
    this.yaw = wrapPi(this.yaw + this.r * dt); const c2 = Math.cos(this.yaw), s2 = Math.sin(this.yaw); this.x += (s2 * this.vx + c2 * this.vy) * dt; this.z += (c2 * this.vx - s2 * this.vy) * dt; this.odo += v * dt; this.spin += this.vx / T.wr * dt;
    const yt = (hF + hB + hR + hL) / 4; this.vyaw += -g * 1.6 * dt; this.y += this.vyaw * dt; if (this.y <= yt) { if (this.vyaw < -6) this.damage((-this.vyaw - 6) * 4); this.y = yt; this.vyaw = Math.max(this.vyaw, 0); } else if (this.y < yt + .25) { this.y += (yt - this.y) * Math.min(1, dt * 12); this.vyaw *= .8; }
    const ax = F / T.m; this.bp += (clamp(-ax * .006, -.05, .05) - this.bp) * dt * 7; this.br += (clamp(this.vx * this.r * .006, -.07, .07) - this.br) * dt * 7; this.pitch += (-Math.atan(slope) + this.bp - this.pitch) * Math.min(1, dt * 14); this.roll += (Math.atan(bank) + this.br - this.roll) * Math.min(1, dt * 14);
    // Contacts along three body circles.
    for (const o of [T.L * .32, 0, -T.L * .32]) { const p = { x: this.x + s2 * o, z: this.z + c2 * o }, px = p.x, pz = p.z, h = resolve(p, T.W / 2 + .02, this.y + .25, 1.1); if (h) this.bounce(p.x - px, p.z - pz, h.x, h.z, o, .18); }
  }
  bounce(dx, dz, nx, nz, o, e) {
    this.x += dx; this.z += dz; const c = Math.cos(this.yaw), s = Math.sin(this.yaw); let wx = s * this.vx + c * this.vy, wz = c * this.vx - s * this.vy; const vn = wx * nx + wz * nz; if (vn < 0) { wx -= nx * vn * (1 + e); wz -= nz * vn * (1 + e); this.vx = (s * wx + c * wz) * .985; this.vy = c * wx - s * wz; this.r += clamp(o * (nx * c - nz * s) * -vn * .12, -1.5, 1.5); if (-vn > 2.5) { this.hit = -vn; this.damage((-vn - 2.5) * 2.1); } }
  }
  damage(d) { this.health = Math.max(0, this.health - d); }
}

/** Lane-following traffic with car-following, priority, roundabout yielding and signals. */
export class Traffic {
  constructor(W, props) { this.W = W; this.props = props; this.cars = []; this.parked = new Map(); this.seed = 1; this.max = 34; this.out = new Map(); W.edges.forEach(e => { if (e.c > 8 || e.f & FLAG.TUNNEL && e.c > 6) return; const p = (n, d) => { let l = this.out.get(n); if (!l) this.out.set(n, l = []); l.push([e, d]); }; p(e.a, 1); if (!e.one) p(e.b, -1); });
    for (const s of props.signals) { let best = null, bd = 22; for (const [n, l] of this.out) { const q = W.nodes[n], d = Math.hypot(q[0] - s.px, q[1] - s.pz); if (d < bd && l.length > 1) { bd = d; best = n; } } if (best !== null) (this.sig ||= new Set()).add(best); } this.sig ||= new Set(); }
  lane(e, lane, d = 1) { const w = e.w - (e.pk ? 2.1 : 0), c = e.pk ? -1.05 * d : 0; if (e.one) { const n = Math.max(1, Math.min(e.ln, Math.floor(w / 2.7))); return c - w / 2 + w * (Math.min(lane, n - 1) + .5) / n; } return e.w < 4.6 ? .3 : c + w / 4 * (e.ln >= 4 ? (lane ? 1.5 : .5) : 1); }
  spawn(px, pz, r0, r1) {
    const E = this.edgeCache; if (!E?.length) return; const e = E[Math.random() * E.length | 0], s = Math.random() * e.len, dir = e.one ? 1 : Math.random() < .5 ? 1 : -1, q = edgePoint(e, s, dir, 0, {}); const d = Math.hypot(q.x - px, q.z - pz); if (d < r0 || d > r1) return; for (const c of this.cars) if (Math.hypot(c.x - q.x, c.z - q.z) < 14) return;
    const n = this.seed++, lane = Math.random() * 2 | 0, o = this.lane(e, lane, dir), t = hash(n * 3); this.cars.push({ e, s: dir > 0 ? s : e.len - s, dir, lane, x: q.x - q.dz * o, z: q.z + q.dx * o, y: groundHeight(q.x, q.z), yaw: Math.atan2(q.dx, q.dz), v: e.v / 3.6 * .6, type: t < .4 ? 0 : t < .62 ? 1 : t < .84 ? 2 : t < .96 ? 3 : 4, color: paintFor(n), n, wait: 0, k: .85 + hash(n * 7) * .25, spin: 0, next: null });
  }
  choose(c) { const n = c.dir > 0 ? c.e.b : c.e.a, l = (this.out.get(n) || []).filter(([e, d]) => e !== c.e); if (!l.length) return this.out.get(n)?.find(([e]) => e === c.e) || null; const w = l.map(([e, d]) => { const q = edgePoint(e, d > 0 ? 0 : e.len, d, 0, {}), a = Math.abs(wrapPi(Math.atan2(q.dx, q.dz) - c.yaw)); return (e.c === 8 ? .15 : 1.4 - e.c * .1) * (a < .6 ? 2.2 : a < 2 ? 1 : .05); }); let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((r -= w[i]) <= 0) return l[i]; return l[0]; }
  update(dt, P, density, time, hazards) {
    if ((this.t = (this.t || 0) - dt) < 0) { this.t = 1; this.edgeCache = edgesAround(P.x, P.z, 330, e => e.c < 8 && !(e.f & FLAG.TUNNEL)); } const want = Math.round(this.max * density); if (this.cars.length < want) for (let i = 0; i < 3; i++) this.spawn(P.x, P.z, this.warm ? 130 : 25, 320); if (this.cars.length >= want * .8) this.warm = true;
    for (let i = this.cars.length - 1; i >= 0; i--) { const c = this.cars[i]; if (Math.hypot(c.x - P.x, c.z - P.z) > 380 || c.dead) this.cars.splice(i, 1); }
    const q = {}; for (const c of this.cars) {
      if (!c.next) c.next = this.choose(c); let T = c.e.v / 3.6 * c.k; const left = c.e.len - c.s, node = c.dir > 0 ? c.e.b : c.e.a; const sx = Math.sin(c.yaw), cz = Math.cos(c.yaw);
      if (c.next && left < 28) { const [e, d] = c.next, k = edgePoint(e, d > 0 ? Math.min(3, e.len) : Math.max(e.len - 3, 0), d, 0, q), turn = Math.abs(wrapPi(Math.atan2(k.dx, k.dz) - c.yaw)), vt = lerp(Math.min(T, e.v / 3.6), 3.2, clamp(turn / 1.3, 0, 1)); T = Math.min(T, Math.sqrt(vt * vt + 2 * 1.9 * Math.max(0, left - 3))); }
      let stop = 1e9; if (this.sig.has(node) && left > 3 && left < 40) { const st = this.props.signalFor(c.yaw, time); if (st === 2 || st === 1 && left > 12) stop = left - 5; }
      if (c.next && left < 16 && left > 2.5 && (c.next[0].f & FLAG.ROUNDABOUT && !(c.e.f & FLAG.ROUNDABOUT) || c.next[0].c + 1 < c.e.c)) { const N = this.W.nodes[node]; for (const o of [...this.cars, ...hazards]) if (o !== c && o.v > .8 && o.e !== c.e && Math.hypot(o.x - N[0], o.z - N[1]) < 17 && (o.car || o.e?.f & FLAG.ROUNDABOUT || (o.e?.c ?? 9) < c.e.c)) { const dx = N[0] - o.x, dz = N[1] - o.z; if (dx * Math.sin(o.yaw) + dz * Math.cos(o.yaw) > -2) { stop = Math.min(stop, left - 3); break; } } }
      const look = 7 + c.v * 2.1; const see = (o, r) => { const dx = o.x - c.x, dz = o.z - c.z, f = dx * sx + dz * cz; if (f < .5 || f > look + 4) return; const l = Math.abs(dx * cz - dz * sx); if (l < r + f * .03) { const same = Math.cos((o.yaw ?? c.yaw) - c.yaw); if (same < -.5 && o.e && l > 1.1) return; stop = Math.min(stop, f - (o.len || 4.6) - .6 + Math.max(0, (o.v || 0) * same) * .8); } };
      for (const o of this.cars) if (o !== c && !(c.wait > 7 && o.n > c.n)) see(o, 1.55); for (const h of hazards) see(h, h.len ? 1.35 : 1.75);
      const acc = stop < 1e8 ? Math.min(c.v < T ? 2 : -2.5, stop <= .3 ? -8 : clamp((Math.sqrt(2 * 2.8 * stop) - c.v) * 2, -8, 2)) : (T - c.v) * (T > c.v ? .7 : 1.6); c.v = clamp(c.v + clamp(acc, -8, 2.4) * dt, 0, 40); c.wait = c.v < .3 ? c.wait + dt : 0; if (c.wait > 25) c.dead = Math.hypot(c.x - P.x, c.z - P.z) > 90; c.braking = acc < -1;
      // Pursue a point ahead on the lane so corners are taken smoothly.
      const la = 3 + c.v * .35; let e = c.e, d = c.dir, s = c.s + la, ln = c.lane; if (s > e.len && c.next) { s -= e.len; [e, d] = c.next; s = Math.min(s, e.len); } edgePoint(e, d > 0 ? s : e.len - s, d, this.lane(e, ln, d), q); const want = Math.atan2(q.x - c.x, q.z - c.z), dy = wrapPi(want - c.yaw); c.steer = clamp(dy, -.5, .5); c.yaw = wrapPi(c.yaw + clamp(dy, -.9, .9) * Math.min(1, dt * (1.2 + c.v * .55))); const mv = c.v * dt; c.x += Math.sin(c.yaw) * mv; c.z += Math.cos(c.yaw) * mv; c.spin += mv / .32;
      edgePoint(c.e, c.dir > 0 ? c.s : c.e.len - c.s, c.dir, this.lane(c.e, ln, c.dir), q); c.s += mv * clamp(1 + ((c.x - q.x) * q.dx + (c.z - q.z) * q.dz) * .25, .3, 1.8); if (Math.hypot(c.x - q.x, c.z - q.z) > 9) { c.x = lerp(c.x, q.x, dt * 2); c.z = lerp(c.z, q.z, dt * 2); }
      if (c.s >= c.e.len) { if (!c.next) { c.dead = 1; continue; } c.s -= c.e.len; [c.e, c.dir] = c.next; c.next = null; c.s = Math.min(c.s, c.e.len); }
      const f = 1.2, hF = surfaceHeight(this.W, c.x + sx * f, c.z + cz * f, c.y), hB = surfaceHeight(this.W, c.x - sx * f, c.z - cz * f, c.y); c.y = lerp(c.y, (hF + hB) / 2, Math.min(1, dt * 14)); c.pitch = -Math.atan((hF - hB) / (2 * f)); c.roll = Math.atan((groundHeight(c.x + cz * .7, c.z - sx * .7) - groundHeight(c.x - cz * .7, c.z + sx * .7)) / 1.4);
    }
  }
  /** Deterministic kerbside parking for the streets around the player. */
  parkedNear(x, z, r) {
    if (this.pc && Math.hypot(this.pc.x - x, this.pc.z - z) < 40) return this.pc.l; const l = []; for (const e of edgesAround(x, z, r, e => e.pk)) { let a = this.parked.get(e.i); if (!a) { a = []; for (let s = 11.6; s < e.len - 11; s += 5.2) { const n = e.i * 41 + s * 7; if (hash(n) > .74) continue; const q = edgePoint(e, s, 1, e.w / 2 - 1.05, {}), f = 1.2; a.push({ x: q.x, z: q.z, yaw: Math.atan2(q.dx, q.dz) + (hash(n + 1) - .5) * .05 + (e.one || hash(n + 9) > .15 ? 0 : Math.PI), y: groundHeight(q.x, q.z), pitch: 0, type: [0, 0, 0, 1, 1, 2, 2, 3][Math.floor(hash(n + 2) * 8)], color: paintFor(n + 3), v: 0, parked: 1, id: e.i + ':' + Math.round(s) }); const c = a.at(-1), sx = Math.sin(c.yaw), cz = Math.cos(c.yaw); c.pitch = -Math.atan((groundHeight(c.x + sx * f, c.z + cz * f) - groundHeight(c.x - sx * f, c.z - cz * f)) / 2 / f); c.roll = Math.atan((groundHeight(c.x + cz * .7, c.z - sx * .7) - groundHeight(c.x - cz * .7, c.z + sx * .7)) / 1.4); } this.parked.set(e.i, a); } for (const c of a) if (!c.gone) l.push(c); } this.pc = { x, z, l }; return l;
  }
}
/** Separate a driven car from another car treated as two circles. */
export function carHitsCar(A, B) {
  const TA = TYPES[A.type], TB = TYPES[B.type], sa = Math.sin(A.yaw), ca = Math.cos(A.yaw), sb = Math.sin(B.yaw), cb = Math.cos(B.yaw); if (Math.hypot(A.x - B.x, A.z - B.z) > 6) return 0; let h = 0; for (const oa of [TA.L * .3, 0, -TA.L * .3]) for (const ob of [TB.L * .3, 0, -TB.L * .3]) { const dx = A.x + sa * oa - B.x - sb * ob, dz = A.z + ca * oa - B.z - cb * ob, d = Math.hypot(dx, dz), R = (TA.W + TB.W) / 2 - .06; if (d < R && d > .01) { const nx = dx / d, nz = dz / d, p = R - d, before = A.hit; A.hit = 0; const bv = B.v || 0; A.bounce(nx * p, nz * p, nx, nz, oa, .1); h = Math.max(h, A.hit, bv * .2); if (!A.hit) A.hit = before; B.v = bv * .6; if (!B.parked) { B.x -= nx * p * .4; B.z -= nz * p * .4; } } } return h;
}
