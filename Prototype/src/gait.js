// Phase-based human gait. Pure maths, shared by the renderer and by Tests/unit.mjs.
export const LEG = .42, HIP = .90, BALL = .13, SOLE = .07;       // thigh and shin length, hip height, ankle-to-ball distance, ankle height
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;

/** Ground covered by one full gait cycle (two steps) at speed v, metres. */
export const cycleLen = v => .66 + .46 * Math.max(0, v) + .01 * v * v;
export const runBlend = v => { const x = clamp((v - 2.1) / 1.5, 0, 1); return x * x * (3 - 2 * x); };
/** Animation follows the feet: speed and phase come from the distance really covered, so a body that is blocked or waiting stands still instead of walking on the spot. */
export function track(p, dt) { if (dt <= 0) return p.av || 0; const d = p.tx_ === undefined ? 0 : Math.hypot(p.x - p.tx_, p.z - p.tz_); p.tx_ = p.x; p.tz_ = p.z; const v = d / dt; if (v < 12) { p.av = (p.av || 0) + (v - (p.av || 0)) * Math.min(1, dt * 9); if (p.av < .06) p.av = 0; p.ph = (p.ph || 0) + d / cycleLen(p.av); } return p.av || 0; }
/** Ankle pose for one leg. p: cycle phase 0..1 with heel strike at 0. The ball of the foot stays fixed to the ground through stance. */
export function footAt(p, v, out = {}) {
  p -= Math.floor(p); const run = runBlend(v), C = cycleLen(v), D = lerp(.61, .27, run), half = D * C / 2, bias = lerp(.02, -.03, run); let z, y, th;
  const stance = s => { th = s < .18 ? lerp(-.26 + run * .2, 0, s / .18) : s < .5 ? 0 : Math.pow((s - .5) / .5, 1.6) * lerp(1.02, .95, run); const c = Math.cos(th), n = Math.sin(th), zb = bias + half + BALL - 2 * half * s; if (th >= 0) { z = zb - (BALL * c - SOLE * n); y = BALL * n + SOLE * c; } else { z = zb - BALL; y = SOLE * c - .045 * n; } };
  if (p < D) stance(p / D); else {
    const s = (p - D) / (1 - D); stance(1); const z0 = z, y0 = y, t0 = th; stance(0); const m = s * s * (3 - 2 * s), lift = lerp(.07, .3, run) * Math.min(1, C / 1.2); const zz = lerp(z0, z, m) - run * .12 * Math.sin(Math.PI * Math.min(1, s * 1.5)); y = lerp(y0, y, m) + lift * Math.pow(Math.sin(Math.PI * Math.pow(s, .82)), 1.25); z = zz; th = lerp(t0, th, Math.min(1, m * 1.25)) + run * .35 * Math.sin(Math.PI * s) * (1 - s);
  } out.z = z; out.y = y; out.th = th; out.stance = p < D; return out;
}
/** Vertical pelvis motion for the same phase: walking vaults over the stance leg, running compresses into it. */
const vault = (p, v) => { const run = runBlend(v), D = lerp(.61, .27, run), w = Math.cos(4 * Math.PI * (p - D / 2)); return lerp(-.026 + .017 * w, -.075 - .036 * w, run) * clamp(v / .7, 0, 1); };
/** Pelvis height that both planted legs can actually reach, so a stance foot is never lifted or dragged by a short leg. */
export function pelvis(p, v) { let h = vault(p, v); for (const k of [0, .5]) { const f = footAt(p + k, v, F), R = 2 * LEG - .004; if (f.stance) h = Math.min(h, f.y - HIP + Math.sqrt(Math.max(.01, R * R - f.z * f.z))); } return h; }
const F = {};
