// Writes the architectural registry: one row per building and one per street front, with persistent identifiers, and the progress report.
// Usage: node Tools/Architecture/registry.mjs [--check]     --check compares and writes nothing.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { root, openWorld } from './world.mjs'; import { assignIds, parseCsv, csv } from './ids.mjs';
const DIR = join(root, 'Data/Architecture'), J = p => JSON.parse(readFileSync(join(root, p), 'utf8')), r1 = v => Math.round(v * 10) / 10;
export const CLASSES = ['UNREVIEWED', 'REFERENCE_UNAVAILABLE', 'REFERENCE_IDENTIFIED', 'INDIVIDUALLY_REVIEWED', 'PROCEDURALLY_APPROXIMATED', 'REFERENCE_BASED_RECONSTRUCTION', 'HANDCRAFTED_RECONSTRUCTION', 'IN_GAME_VERIFIED'];
const DONE = new Set(CLASSES.slice(5)), HEAD = ['id', 'municipality', 'neighbourhood', 'street', 'x', 'z', 'utm_e', 'utm_n', 'area', 'asset', 'category', 'floors', 'height', 'year', 'units', 'fronts', 'street_fronts', 'references', 'reference_date', 'reference_state', 'class', 'collision', 'access', 'verified', 'version', 'issues'];
const FHEAD = ['id', 'building', 'street', 'x', 'z', 'yaw', 'length', 'height', 'class'];
const inside = (R, x, z) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > z) !== (R[j][1] > z) && x < (R[j][0] - R[i][0]) * (z - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
/** Rows for the world in memory. prev: rows of the registry that is already published. */
export function survey({ M, W, city }, prev = []) {
  const A = J('Data/Architecture/areas.json'), REC = J('Data/Architecture/reconstructions.json').buildings, REV = existsSync(join(DIR, 'reviews.json')) ? J('Data/Architecture/reviews.json').reviews : [], REF = J('Data/References/reference_registry.json').places, FR = J('Data/References/facade_registry.json').premises, by = new Map(); for (const b of W.buildings) (by.get(b.g) || by.set(b.g, []).get(b.g)).push(b);
  const lim = x => { const L = A.limit; if (x <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (x <= L[i][0]) { const a = L[i - 1], b = L[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / Math.max(.01, b[0] - a[0]); } return L[L.length - 1][1]; };
  const S = [...by].map(([g, parts]) => { let X = 0, Z = 0, area = 0; for (const p of parts) { const a = city.area(p.ring); X += p.x * a; Z += p.z * a; area += a; } X /= area; Z /= area; return { g, parts, x: X, z: Z, area, mun: Z < lim(X) ? 'ARG' : 'PTL' }; }).sort((a, b) => a.g - b.g);
  const R = assignIds(prev, S), at = (x, z) => city.at(x, z)?.g, recs = new Map(REC.map(r => [at(...r.at), r])), revs = new Map(REV.map(r => [at(...r.at), r])), refs = new Map(); for (const p of [...REF, ...FR.filter(p => p.front === 'PARTIALLY_RECONSTRUCTED')]) { if (p.class === 'REFERENCE_REQUIRED') continue; const g = at(...p.at); if (g !== undefined) refs.set(g, p); }
  const rows = [], fronts = [], FN = Object.fromEntries(Object.entries(M.FAM).map(([k, v]) => [v, k])), wrong = []; S.forEach((s, i) => { const G = W.groups[s.g], F = M.frontsOf(city, s.parts), str = F.filter(f => f.street), id = R.ids[i], rec = recs.get(s.g), rev = revs.get(s.g), ref = refs.get(s.g), hood = A.neighbourhoods.find(n => n.ring ? inside(n.ring, s.x, s.z) : Math.hypot(n.at[0] - s.x, n.at[1] - s.z) < n.r)?.name || '', street = rec?.street || rev?.street || str.find(f => f.name)?.name || M.nearestEdge(s.x, s.z, e => !!e.name, 2)?.e.name || '', cls = rec ? rec.verified ? 'IN_GAME_VERIFIED' : 'REFERENCE_BASED_RECONSTRUCTION' : rev?.class || (ref ? 'HANDCRAFTED_RECONSTRUCTION' : 'UNREVIEWED'), h = Math.max(...s.parts.map(p => p.h));
    if (rec && rec.id !== id) wrong.push(`${rec.id} is ${id}`); rows.push({ id, municipality: s.mun === 'ARG' ? A.north : A.south, neighbourhood: hood, street, x: r1(s.x), z: r1(s.z), utm_e: r1(s.x + W.meta.origin[0]), utm_n: r1(W.meta.origin[1] - s.z), area: r1(s.area), asset: 'g' + s.g, category: FN[G.fam] || '', floors: Math.max(...s.parts.map(p => p.l)), height: r1(h), year: G.year || '', units: G.dwell || '', fronts: F.length, street_fronts: str.length, references: (rec?.refs || rev?.refs || ref?.sources || []).length || '', reference_date: rec?.photo_date || rev?.photo_date || '', reference_state: rec || ref ? 'USED' : rev ? rev.class === 'REFERENCE_UNAVAILABLE' ? 'NONE' : 'SEEN' : 'NOT_SEARCHED', class: cls, collision: 'FOOTPRINT', access: str.length ? 'STREET' : 'NO_STREET_FRONT', verified: rec?.verified?.date || '', version: rec?.verified?.version || '', issues: rec?.gaps || rev?.note || '' });
    str.forEach((f, k) => fronts.push({ id: `${id}-F${k + 1}`, building: id, street: f.name, x: r1(f.o[0] + f.r[0] * f.L / 2), z: r1(f.o[1] + f.r[1] * f.L / 2), yaw: Math.round(f.yaw * 100) / 100, length: r1(f.L), height: r1(Math.max(...f.parts.map(p => p.top)) - Math.min(...f.parts.map(p => p.base))), class: rec ? cls : cls === 'UNREVIEWED' ? 'UNREVIEWED' : cls })); });
  const num = r => r.id.slice(0, 4) + r.id.slice(-6); rows.sort((a, b) => num(a) < num(b) ? -1 : 1); const o = new Map(rows.map((r, i) => [r.id, i])); fronts.sort((a, b) => o.get(a.building) - o.get(b.building)); return { rows, fronts, fresh: R.fresh, gone: R.gone, wrong, idOf: new Map(S.map((s, i) => [s.g, R.ids[i]])) };
}
export const published = () => existsSync(join(DIR, 'buildings.csv')) ? parseCsv(readFileSync(join(DIR, 'buildings.csv'), 'utf8')).map(p => ({ ...p, x: +p.x, z: +p.z, area: +p.area })) : [];
export function report(rows, fronts, missing, version) {
  const cnt = (L, k = 'class') => { const o = {}; for (const r of L) o[r[k]] = (o[r[k]] || 0) + 1; return o; }, pc = (a, b) => `${(a / b * 100).toFixed(2)} %`, done = L => L.filter(r => DONE.has(r.class)).length, seen = L => L.filter(r => r.class !== 'UNREVIEWED').length, group = k => { const m = new Map(); for (const r of rows) { const n = r[k] || '(none)'; (m.get(n) || m.set(n, []).get(n)).push(r); } return m; }, line = (n, L) => `| ${n} | ${L.length} | ${seen(L)} | ${done(L)} | ${L.filter(r => r.class === 'IN_GAME_VERIFIED').length} | ${pc(done(L), L.length)} |`, C = cnt(rows), H = '| Buildings | Seen one by one | Rebuilt | Checked in game | Rebuilt share |\n|---|---|---|---|---|---|';
  const st = [...group('street')].map(([n, L]) => [n, L]).filter(([, L]) => seen(L)).sort((a, b) => done(b[1]) - done(a[1])), mun = [...group('municipality')], hood = [...group('neighbourhood')].sort((a, b) => b[1].length - a[1].length);
  return `# Architectural progress

Written by \`node Tools/Architecture/registry.mjs\` from the world, the reconstruction records and the review records. Every number is counted; nothing is estimated. Version ${version}.

- Unique buildings: **${rows.length}**${missing ? ` (${missing} more entries of the world package have no geometry left, because they repeated a neighbour)` : ''}. Building parts are not counted as buildings.
- Fronts that face a street: **${fronts.length}**. Fronts of rebuilt buildings: **${fronts.filter(f => DONE.has(f.class)).length}**.
- Buildings rebuilt from references: **${done(rows)}** (${pc(done(rows), rows.length)}). Everything else still has a front composed by rules from cadastral data. It is an approximation, not a portrait.

| Class | Buildings | Meaning |
|---|---|---|
${[['UNREVIEWED', 'Nobody has compared it with a reference yet'], ['REFERENCE_UNAVAILABLE', 'Looked for, no usable reference'], ['REFERENCE_IDENTIFIED', 'A reference exists, not used yet'], ['INDIVIDUALLY_REVIEWED', 'Compared one by one, front left as it is'], ['PROCEDURALLY_APPROXIMATED', 'Rule-based front adjusted to what the reference shows'], ['REFERENCE_BASED_RECONSTRUCTION', 'Rebuilt from a reference, not yet checked in the game'], ['HANDCRAFTED_RECONSTRUCTION', 'Landmark modelled by hand in earlier versions'], ['IN_GAME_VERIFIED', 'Rebuilt from a reference and compared with it inside the game']].map(([k, v]) => `| \`${k}\` | ${C[k] || 0} | ${v} |`).join('\n')}

## By municipality

| Municipality ${H}
${mun.map(m => line(...m)).join('\n')}

## By neighbourhood

Areas from OpenStreetMap. Buildings outside them are in the last lines.

| Neighbourhood ${H}
${hood.map(([n, L]) => line(n === '(none)' ? 'Outside the mapped neighbourhoods' : n, L)).join('\n')}

## Streets with work done

| Street ${H}
${st.map(s => line(...s)).join('\n')}
`;
}
if (process.argv[1]?.endsWith('registry.mjs')) {
  const w = await openWorld(), prev = published(), s = survey(w, prev), ver = J('Desktop/package.json').version, B = csv(HEAD, s.rows), F = csv(FHEAD, s.fronts), missing = w.W.groups.length - s.rows.length, P = report(s.rows, s.fronts, missing, ver); const files = [['Data/Architecture/buildings.csv', B], ['Data/Architecture/fronts.csv', F], ['Documentation/WorldDesign/ARCHITECTURE_PROGRESS.md', P]];
  if (w.W.reconLost?.length) { console.error('Records without a building:', w.W.reconLost.join(', ')); process.exitCode = 1; }
  if (s.wrong.length) { console.error('Records with another identifier:', s.wrong.join(', ')); process.exitCode = 1; }
  if (process.argv.includes('--check')) { for (const [f, t] of files) if (!existsSync(join(root, f)) || readFileSync(join(root, f), 'utf8') !== t) { console.error('Out of date: ' + f + '. Run node Tools/Architecture/registry.mjs'); process.exitCode = 1; } } else for (const [f, t] of files) writeFileSync(join(root, f), t);
  console.log(`${s.rows.length} buildings, ${s.fronts.length} street fronts, ${s.fresh.length} new identifiers, ${s.gone.length} retired`);
}
