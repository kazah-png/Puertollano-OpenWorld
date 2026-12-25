// Save format and its history. Every save says which version of the format it uses; older ones are brought forward one step at a time, and a save made
// by a newer game is left alone instead of being half read. Pure, covered by Tests/unit.mjs.
export const SAVE_V = 3;
const num = (v, d) => Number.isFinite(v) ? v : d, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
/** from version n to n + 1. */
const STEP = {
  // Phase I saves had no shops, clothes or garage: the game fills them in when it loads.
  1: s => ({ ...s, v: 2, sys: s.sys && typeof s.sys === 'object' ? s.sys : { inv: undefined, garage: undefined, legacy: 1 } }),
  // Phase VI: defence gear with its condition, people met, Lika, jobs in progress. Nothing that existed is touched.
  2: s => { const y = { ...obj(s.sys) }; y.gear = { cond: {}, mag: 0, equip: null, ...obj(y.gear) }; y.lika = { met: 0, offers: [], seen: 0, ...obj(y.lika) }; y.life = { known: {}, ...obj(y.life) }; for (const k of ['mlog', 'sent']) if (!Array.isArray(y[k])) y[k] = []; y.mlast = obj(y.mlast); return { ...s, v: 3, sys: y, mission: s.mission ?? null }; }
};
/** Returns {ok, save, from} or {ok: false, why}. The save that was passed is never changed. */
export function migrate(s) {
  if (!s || typeof s !== 'object') return { ok: false, why: 'empty' }; if (!Number.isInteger(s.v) || s.v < 1) return { ok: false, why: 'bad' }; if (s.v > SAVE_V) return { ok: false, why: 'newer' }; const from = s.v; let c = JSON.parse(JSON.stringify(s)); try { while (c.v < SAVE_V) c = STEP[c.v](c); } catch { return { ok: false, why: 'bad' }; }
  if (!Array.isArray(c.p) || !c.p.every(Number.isFinite) || !Array.isArray(c.done) || !Number.isFinite(c.money)) return { ok: false, why: 'bad' }; c.hour = num(c.hour, 9); return { ok: true, save: c, from };
}
