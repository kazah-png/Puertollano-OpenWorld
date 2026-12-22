// Stamina of the player: running spends it, an empty bar forces a slow pace, and it comes back after a short rest.
export const REST = .9, EXHAUST = 2.2, BACK = 30;                   // seconds before recovery, longer when empty; level at which running is allowed again
/** s: {st, tired, rest}. want: run key held while moving. moving: 0..1. drain: points per second. Returns true while the player really runs. */
export function stamina(s, want, moving, dt, drain = 11, gain = 17) {
  if (s.tired && s.st >= BACK) s.tired = 0; const run = !!want && !s.tired && s.st > 0;
  if (run) { s.st = Math.max(0, s.st - drain * dt); s.rest = REST; if (s.st <= 0) { s.tired = 1; s.rest = EXHAUST; return false; } } else if ((s.rest = Math.max(0, (s.rest || 0) - dt)) <= 0) s.st = Math.min(100, s.st + gain * (moving > .1 ? .55 : 1) * dt);
  return run;
}
/** Top speed on foot in metres per second. */
export const pace = (run, s, slow, aim) => slow ? 1.3 : aim ? 1.9 : run ? 6.1 : s.tired ? 1.9 : 2.9;
/** A single effort, such as a jump. Refused without enough left. */
export function spend(s, n) { if (s.st < n || s.tired) return false; s.st -= n; s.rest = REST; return true; }
