// Map categories, grouping and label rules without any drawing, covered by Tests/unit.mjs.
export const CATS = [
  ['fav', 'Favoritos', 'Favourites', '#d9a21b'], ['mission', 'Misiones', 'Missions', '#c9552c'], ['work', 'Empleo', 'Work', '#8a5a2a'], ['shop', 'Comercios', 'Shops', '#7a5cc0'], ['food', 'Alimentación', 'Food shops', '#3f8a4a'], ['leisure', 'Ocio y restaurantes', 'Eating and going out', '#b8432a'],
  ['transport', 'Transporte', 'Transport', '#4a5560'], ['public', 'Servicios públicos', 'Public services', '#1f3f7a'], ['home', 'Viviendas', 'Homes', '#5f8f3a'], ['car', 'Vehículos', 'Vehicles', '#3c6f9c'], ['fuel', 'Gasolineras', 'Petrol stations', '#b3702a'], ['culture', 'Monumentos y cultura', 'Landmarks and culture', '#a8742a'], ['sport', 'Deportes', 'Sports', '#2f8f8a'], ['fiction', 'Lugares inventados', 'Invented places', '#8d2f4a']];
const KIND = { amb: 'public', bar: 'leisure', restaurant: 'leisure', hotel: 'leisure', bakery: 'food', super: 'food', pharmacy: 'public', optician: 'shop', garage: 'car', dealer: 'car', fuel: 'fuel', bank: 'shop', police: 'public', fire: 'public', post: 'public', townhall: 'public', social: 'public', health: 'public', school: 'public', culture: 'culture', church: 'culture', sport: 'sport', gym: 'sport', transport: 'transport', auditorium: 'culture', museum: 'culture', station: 'transport', baths: 'culture', ambbase: 'public', passage: 'culture', landmark: 'culture', stop: 'transport' };
export const categoryOf = (kind, t) => t === 'home' ? 'home' : t === 'bar' || t === 'fict' ? 'fiction' : KIND[kind] || 'shop';
/** Homes and invented places start hidden, so that the first look at the map is about the city. */
export const DEFAULT_OFF = ['home'];
/** Reads the saved filters. Those of older versions used other categories and are replaced by the defaults. */
export const readFilters = opt => { if (opt.mapV !== 6) { opt.mapV = 6; opt.mapOff = [...DEFAULT_OFF]; } opt.mapOff = (opt.mapOff || []).filter(k => CATS.some(c => c[0] === k)); opt.favs = Array.isArray(opt.favs) ? opt.favs : []; return opt.mapOff; };
export const favKey = p => `${Math.round(p.x)},${Math.round(p.z)}`;
/** How far one has to zoom in to see something. Big things first; stops and homes last. scale: screen pixels for each metre. */
export function minScale(p) { if (p.cat === 'fav' || p.cat === 'mission') return 0; if (p.big) return .1; if (p.cat === 'culture' || p.cat === 'sport') return .22; if (p.minor) return 1.1; return .14; }
/**
 * Groups markers that would overlap on screen. Pinned ones (favourites, missions, great landmarks) are never absorbed. Greedy and stable: the same
 * points at the same zoom always give the same groups. Returns [{x, y, l, cats}], in screen pixels.
 */
export function cluster(P, gap) {
  const out = [], cell = new Map(), key = (x, y) => Math.floor(x / gap) + ',' + Math.floor(y / gap); for (const p of [...P].sort((a, b) => (b.pin || 0) - (a.pin || 0))) { let hit = null, bd = gap; if (!p.pin) { const i = Math.floor(p.sx / gap), j = Math.floor(p.sy / gap); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const c of cell.get(a + ',' + b) || []) { if (c.pin) continue; const d = Math.hypot(c.x - p.sx, c.y - p.sy); if (d < bd) { bd = d; hit = c; } } } if (hit) { hit.l.push(p); hit.cats[p.cat] = (hit.cats[p.cat] || 0) + 1; continue; } const c = { x: p.sx, y: p.sy, l: [p], pin: p.pin, cats: { [p.cat]: 1 } }; out.push(c); const k = key(p.sx, p.sy); let l = cell.get(k); if (!l) cell.set(k, l = []); l.push(c); } return out;
}
/** Keeps a list of the boxes already taken on screen, so that no text covers an icon or another text. */
export class Boxes { constructor() { this.l = []; } hit(x, y, w, h) { return this.l.some(b => Math.abs(b[0] - x) < b[2] + w && Math.abs(b[1] - y) < b[3] + h); } add(x, y, w, h) { this.l.push([x, y, w, h]); } place(x, y, w, h) { if (this.hit(x, y, w, h)) return false; this.add(x, y, w, h); return true; } }
export const isOpen = (o, c, h) => o === undefined || c === undefined ? null : c > 24 ? h >= o || h < c - 24 : h >= o && h < c;
