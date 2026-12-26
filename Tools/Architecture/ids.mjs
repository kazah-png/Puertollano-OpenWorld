// Persistent building identifiers. A building keeps its identifier for as long as something stands on the same spot with a similar size,
// whatever index the world package gives it. Numbers of vanished buildings are never used again.
const key = (x, z) => Math.floor(x / 8) + ',' + Math.floor(z / 8);
/** prev: rows with id, x, z, area. now: footprints with x, z, area, mun. Returns { ids, fresh, gone }. */
export function assignIds(prev, now) {
  const H = new Map(); prev.forEach((p, i) => { const k = key(p.x, p.z); (H.get(k) || H.set(k, []).get(k)).push(i); });
  const pairs = []; now.forEach((n, j) => { const cx = Math.floor(n.x / 8), cz = Math.floor(n.z / 8); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const i of H.get(cx + a + ',' + (cz + b)) || []) { const p = prev[i], d = Math.hypot(p.x - n.x, p.z - n.z), r = p.area / Math.max(1, n.area); if (d < 4 && r > .6 && r < 1.67) pairs.push([d + Math.abs(Math.log(r)) * 3, i, j]); } });
  pairs.sort((a, b) => a[0] - b[0]); const ids = new Array(now.length), used = new Set(); for (const [, i, j] of pairs) { if (ids[j] || used.has(i)) continue; ids[j] = prev[i].id; used.add(i); }
  const next = {}; for (const p of prev) { const [m, , n] = p.id.split('-'); next[m] = Math.max(next[m] || 0, +n); } const fresh = [];
  now.forEach((n, j) => { if (ids[j]) return; next[n.mun] = (next[n.mun] || 0) + 1; ids[j] = `${n.mun}-BLD-${String(next[n.mun]).padStart(6, '0')}`; fresh.push(ids[j]); });
  return { ids, fresh, gone: prev.filter((p, i) => !used.has(i)).map(p => p.id) };
}
export const parseCsv = s => { const L = s.trim().split('\n'), cut = l => { const o = []; let q = false, c = ''; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { o.push(c); c = ''; } else c += ch; } o.push(c); return o; }, H = cut(L[0]); return L.slice(1).map(l => { const v = cut(l); return Object.fromEntries(H.map((h, i) => [h, v[i]])); }); };
export const csv = (head, rows) => [head.join(','), ...rows.map(r => head.map(h => { const v = String(r[h] ?? ''); return /[",]/.test(v) ? `"${v.replaceAll('"', "'")}"` : v; }).join(','))].join('\n') + '\n';
