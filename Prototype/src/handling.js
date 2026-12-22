// Vehicle rules without rendering: steering, tyres, engine, damage and fuel. Tested in Node by Tests/handling.mjs.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, G = 9.81;
/** lat: how much of the grip full lock asks for. assist: how fast the car takes the requested turn. couple: front grip kept under full throttle. */
export const PRESETS = {
  arcade: { grip: 1.28, lat: 1.12, assist: 9, couple: .97, rate: 5.4, hand: .3, slide: .75 },
  balanced: { grip: 1.12, lat: 1.08, assist: 5, couple: .9, rate: 4.4, hand: .24, slide: .45 },
  sim: { grip: 1, lat: 1.02, assist: .8, couple: .78, rate: 3.2, hand: .22, slide: .1 }
};
export const PARTS = ['eng', 'body', 'tyre', 'susp'], WEIGHT = { eng: .4, body: .25, tyre: .17, susp: .18 };
export const fresh = () => ({ eng: 100, body: 100, tyre: 100, susp: 100 });
export const overall = c => PARTS.reduce((a, k) => a + c[k] * WEIGHT[k], 0);
/** Spread d points of damage over the parts. zone: 1 nose, -1 tail, 0 side or underside. */
export function hurt(c, d, zone = 0) { const k = zone > 0 ? { eng: .62, body: 1.2, tyre: .2, susp: .4 } : zone < 0 ? { eng: .12, body: 1.3, tyre: .2, susp: .35 } : { eng: .2, body: .9, tyre: .55, susp: .75 }; for (const p of PARTS) c[p] = clamp(c[p] - d * k[p], 0, 100); return c; }
/** What the damage does to the way the vehicle drives. Light damage changes nothing. */
export function effects(c) {
  const f = (v, from, low) => v >= from ? 1 : lerp(low, 1, v / from);
  return { power: c.eng <= 3 ? 0 : f(c.eng, 70, .3), top: f(c.eng, 45, .5), grip: f(c.tyre, 60, .68), steer: f(c.susp, 65, .6), brake: f((c.tyre + c.susp + c.body) / 3, 60, .62), pull: c.tyre < 35 ? (35 - c.tyre) / 35 * .035 : 0, smoke: c.eng < 45 ? (45 - c.eng) / 45 : 0, dead: c.eng <= 3 };
}
/** Price of putting each part back to 100 for a vehicle worth `price`. */
export const repairCost = (c, price) => { const k = clamp((price || 1200) / 1500, .5, 3); return Math.ceil(((100 - c.eng) * .45 + (100 - c.body) * .25 + (100 - c.tyre) * .18 + (100 - c.susp) * .22) * k); };

/** Litres. The game burns fuel five times faster than the road figure, so a tank lasts about two hours of driving. */
export const BURN = 5, tankOf = T => T.cls === 'bus' ? 180 : T.bike === 1 ? 7 : T.bike ? 16 : T.m > 1700 ? 70 : T.m > 1250 ? 52 : 40;
export const thirst = T => T.cls === 'bus' ? 30 : T.bike === 1 ? 2.6 : T.bike ? 4.6 : 2.6 + T.m / 420 + T.P / 95;      // litres per 100 km
export const burn = (T, v, thr, dt) => (Math.abs(v) * dt / 1e5 * thirst(T) * (.55 + .95 * thr) + dt / 3600 * (.35 + T.P / 220)) * BURN;

/** Full lock in radians at speed v. At low speed the front wheels turn 35 degrees; higher up, full lock asks for just about all the grip there is. */
export const lockAt = (v, wb, mu, P) => Math.min(.61, Math.atan(wb * P.lat * mu * G / Math.max(v * v, 1)) + .035 + .05 * clamp(1 - v / 30, 0, 1));
/** Move the steering towards the driver's input. Going back to centre is quicker than turning in. */
export function steerTo(cur, input, v, wb, mu, P, st, dt) { const lock = lockAt(v, wb, mu, P), want = input * lock, back = Math.abs(want) < Math.abs(cur) || want * cur < 0, r = lock * P.rate * st * (back ? 1.7 : 1) + (back ? .25 : 0); return cur + clamp(want - cur, -r * dt, r * dt); }

const sat = x => Math.sin(1.45 * Math.atan(x * 8.5));
/**
 * One fixed step of the planar motion. c: vx forward, vy sideways, r yaw rate, steer, gear, rpm, parts and fuel. E: grip mu factors, slope, bank.
 * Changes c in place and returns the longitudinal force divided by the mass.
 */
export function motion(c, T, inp, E, P, dt) {
  const L = T.wb, v = Math.abs(c.vx), fx = effects(c), mu = T.gr * E.mu * P.grip * fx.grip * (1 + .05 * (c.mods?.tyre || 0)), empty = c.fuel <= 0, run = !fx.dead && !empty; c.running = run;
  c.steer = steerTo(c.steer, clamp(inp.steer + fx.pull * Math.sign(Math.sin(c.odo * .05 + 1)) * 6 * Math.min(1, v / 10), -1, 1), v, L, mu, P, T.st * fx.steer, dt);
  const thr = run ? inp.throttle : 0, brk = inp.brake, g = T.g, share = T.drv === 'a' ? .98 : T.bike ? .74 : T.drv === 'r' ? .6 : .57; let F = 0, drive = 0;
  if (c.vx > -.5 && !(brk > 0 && c.vx < .6)) {
    c.gear = clamp(c.gear, 1, T.n); const wr = v / T.wr * T.fd * g[c.gear - 1] * 9.55; if (wr > T.red * .86 && c.gear < T.n) c.gear++; else if (wr < T.red * .34 && c.gear > 1) c.gear--;
    c.rpm += ((run ? Math.min(T.red * 1.02, Math.max(T.red * .15 + thr * T.red * .26, wr)) : wr * .6) - c.rpm) * Math.min(1, dt * 9);
    const pw = T.P * 1000 * (1 + .12 * (c.mods?.eng || 0)) * fx.power * clamp(c.rpm / (T.red * .72), .35, 1) * (wr > T.red * 1.03 && c.gear === T.n ? 0 : 1) * (v > T.vmax * fx.top ? 0 : 1);
    drive = thr * Math.min(pw / Math.max(v, 2.5), T.m * G * share * mu); F += drive; if (brk) F -= brk * T.m * G * Math.min(1.1, (.92 + .07 * (c.mods?.brake || 0)) * fx.brake) * mu * Math.min(1, v / .8);
  } else {
    c.gear = 1; c.rpm += ((run ? T.red * .17 + brk * T.red * .28 + v * 160 : 0) - c.rpm) * Math.min(1, dt * 8); if (brk && run) F -= v < (T.bike ? 1.5 : 9) ? brk * T.m * 3.6 : 0; if (inp.throttle) F += inp.throttle * T.m * G * .9 * mu;
  }
  F -= c.vx * v * T.cd + c.vx * (E.loose ? 95 * (1 - T.off * .7) : 13) * T.m / 1300; if (!thr && !brk) F -= clamp(c.vx * 400, -T.m * .5, T.m * .5); F -= T.m * G * E.slope / Math.hypot(1, E.slope);
  if (inp.hand) F -= Math.sign(c.vx) * T.m * G * .42 * mu * Math.min(1, v);
  // Tyres: driving takes some grip away from turning, never most of it.
  const lf = L * .5, vv = Math.max(v, 2.2), sg = c.vx < 0 ? -1 : 1, af = Math.atan2(c.vy + c.r * lf, vv) - c.steer * sg, ar = Math.atan2(c.vy - c.r * lf, vv), N = T.m * G * .5, circ = d => lerp(P.couple, 1, Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(d) / (N * mu)) ** 2)));
  const kf = T.drv === 'f' ? circ(drive) : T.drv === 'a' ? circ(drive * .5) : 1, kr = T.drv === 'r' ? circ(drive * .8) : T.drv === 'a' ? circ(drive * .5) : 1, Ff = -sat(af) * N * mu * kf, Fr = -sat(ar) * N * mu * (inp.hand ? P.hand : 1.06) * kr, I = T.m * (T.L * T.L + T.W * T.W) / 12 * .9;
  c.vx += (F / T.m + c.vy * c.r - Math.abs(Ff * Math.sin(c.steer)) / T.m * Math.sign(c.vx) * .5) * dt; c.vy += ((Ff * Math.cos(c.steer) + Fr) / T.m - c.vx * c.r - G * E.bank * .5) * dt; c.r += (Ff * lf * Math.cos(c.steer) - Fr * lf) / I * dt;
  // Assistance: take the turn that was asked for, as far as the grip allows, and tidy up the slide.
  if (v > .5) { const cap = P.lat * mu * G / vv, want = clamp(c.vx * Math.tan(c.steer) / L, -cap, cap), k = 1 - Math.exp(-P.assist * (inp.hand ? .02 : 1) * dt); c.r += (want - c.r) * k; if (!inp.hand) c.vy += (clamp(c.vy, -v * .12, v * .12) - c.vy) * Math.min(1, dt * P.slide * 10); }
  if (v < 4) { const k = 1 - v / 4, kr2 = c.vx * Math.tan(c.steer) / L; c.r = lerp(c.r, kr2, Math.min(1, k * dt * 14)); c.vy *= 1 - Math.min(1, k * dt * 12); } if (v < .15 && !thr && !brk && Math.abs(E.slope) < .3) { c.vx *= .8; c.r *= .8; }
  c.slip = Math.max(Math.abs(af), Math.abs(ar)) * Math.min(1, v / 6);
  if (run && (inp.on ?? 1)) c.fuel = Math.max(0, c.fuel - burn(T, c.vx, thr, dt));
  return F / T.m;
}
/** Head-on share of a collision between two bodies along the normal (nx, nz), pointing from B to A. Returns the speed changes of each. */
export function impulse(mA, vA, mB, vB, nx, nz, e = .15) { const rel = (vA[0] - vB[0]) * nx + (vA[1] - vB[1]) * nz; if (rel >= 0) return null; const j = -(1 + e) * rel / (1 / mA + 1 / mB); return { a: j / mA, b: -j / mB, rel: -rel }; }
