// Groundwork for a later phase: invented groups, standing with each one and influence by area. Nothing of it is playable yet and nothing uses real
// neighbourhoods, people or organisations. Missions can already ask for a standing, dialogue can read it and saves keep it.
/** id → {es, en, rivals, allies}. The list stays empty until the groups are designed. */
export const FACTIONS = {};
export const freshFactions = () => ({ standing: {}, area: {} });
export const standing = (f, id) => Math.max(-100, Math.min(100, f?.standing?.[id] || 0));
/** Changes the standing with one group; allies follow a little and rivals move the other way. Returns what changed. */
export function shift(f, id, n, table = FACTIONS) { const T = table[id]; if (!T || !Number.isFinite(n)) return {}; const o = {}, add = (k, v) => { if (!table[k]) return; f.standing[k] = Math.max(-100, Math.min(100, (f.standing[k] || 0) + v)); o[k] = v; }; add(id, n); for (const k of T.allies || []) add(k, n * .3); for (const k of T.rivals || []) add(k, -n * .5); return o; }
/** Influence of a group over an area of the map, 0 to 1. Areas are cells of a grid, not real districts. */
export const areaOf = (x, z) => Math.floor(x / 400) + ',' + Math.floor(z / 400);
export function influence(f, x, z) { const a = f?.area?.[areaOf(x, z)]; if (!a) return null; const [id, v] = Object.entries(a).sort((p, q) => q[1] - p[1])[0] || []; return id ? { id, v } : null; }
/** need: {id, min}. */
export const factionOpen = (need, f) => standing(f, need.id) >= need.min;
