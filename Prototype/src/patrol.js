// Everyday police and ambulance presence: a patrol car in the traffic now and then, a pair of officers on foot, a roadside incident they attend.
// Everything is dealt out by chance around the player. Frequencies, routes and places are invented and have no relation to any real force.
import { hash, groundHeight, edgePoint, edgesAround } from './data.js';
import { TYPES, typeIndex } from './vehicles.js';

export const FORCES = {
  national: { es: 'Policía Nacional', en: 'National Police', car: 'police', top: '#1d3557', jacket: '#1a2c48', legs: '#141b26', cap: '#1d3557' },
  local: { es: 'Policía Local', en: 'Local Police', car: 'police_local', top: '#2a4d86', jacket: '#c9cf3a', legs: '#1c2740', cap: '#24406e', vest: 1 },
  civil: { es: 'Guardia Civil', en: 'Civil Guard', car: 'police_civil', top: '#4b5b3a', jacket: '#3f4d31', legs: '#39452d', cap: '#2f3a25' }
};
/** Limits that keep the streets calm: never more than these at once near the player. */
export const LIMITS = { cars: 1, pairs: 1, incidents: 1, ambulances: 1 };
/** Which force shows up. Built-up streets of the city: local or national; villages and open road: mostly the Civil Guard. A game rule, not a map of real beats. */
export function pickForce(urban, village, r) { return village ? r < .6 ? 'civil' : 'local' : urban ? r < .58 ? 'local' : 'national' : r < .85 ? 'civil' : 'national'; }

const TALK = [
  { es: 'Buenas. Hoy está todo tranquilo por aquí.', en: 'Hello. All quiet around here today.' }, { es: 'Si ve usted algo raro, avísenos. Y cruce por el paso, que luego vienen los sustos.', en: 'If you see anything odd, tell us. And use the crossing, please.' },
  { es: '¿Se ha perdido? El Paseo queda siempre cuesta abajo, no tiene pérdida.', en: 'Lost? The Paseo is always downhill, you cannot miss it.' }, { es: 'Con este calor, agua y sombra. Se lo digo a todo el mundo.', en: 'In this heat, water and shade. I tell everyone.' },
  { es: 'Venimos de separar a dos por una plaza de aparcamiento. Lo de siempre.', en: 'We just split up two people over a parking space. The usual.' }, { es: 'Aparque bien el coche, por favor, que en esta calle no cabe un alfiler.', en: 'Park properly, please; this street is packed.' }
];
const PAIR = [['Paso por casa a las tres y comemos.', 'I get home at three and we eat.'], ['¿Tú viste el partido de anoche?', 'Did you watch the match last night?'], ['Luego nos toca el papeleo.', 'Then it is paperwork for us.'], ['En la fuente dicen que el agua sale más agria.', 'They say the water at the spring tastes sharper.'], ['Mi suegra hace unas migas que no veas.', 'My mother-in-law makes amazing migas.']];

export class Patrol {
  constructor(sys) { this.s = sys; this.next = 14; this.walk = 20; this.inc = 150; this.amb = 90; this.incident = null; this.stats = { cars: 0, pairs: 0, incidents: 0, ambulances: 0 }; }
  reset() { this.incident = null; this.next = 14; this.walk = 20; this.inc = 150; this.amb = 90; }
  get cars() { return this.incident ? this.incident.cars : []; }
  dress(L, force) { const F = FORCES[force], K = this.s.K; for (const k of ['jacket', 'glasses', 'bag', 'skirt', 'hat', 'scarf', 'cane', 'shopL', 'shopR', 'phone', 'cup']) L[k] = null; L.top = K(F.top); L.jacket = K(F.jacket); L.sleeve = K(F.vest ? F.top : F.jacket); L.legs = L.shin = K(F.legs); L.cap = K(F.cap); L.shoe = K('#15181a'); L.cop = force; return L; }
  force(x, z, e) { return pickForce(!!(e?.f & 8), Math.hypot(x - 2500, z + 4450) < 900, Math.random()); }
  /** One more vehicle in the ordinary traffic. It drives like everybody else; the siren is on only during a call. */
  addCar(type, siren, P) {
    const T = this.s.x.traffic(), E = edgesAround(P.x, P.z, 330, e => e.c < 8 && !(e.f & 7) && e.len > 20); for (let i = 0; i < 20 && E.length; i++) { const e = E[Math.random() * E.length | 0], s = 8 + Math.random() * (e.len - 16), dir = e.one ? 1 : Math.random() < .5 ? 1 : -1, q = edgePoint(e, s, dir, 0, {}), d = Math.hypot(q.x - P.x, q.z - P.z); if (d < 120 || d > 320 || T.cars.some(c => Math.hypot(c.x - q.x, c.z - q.z) < 16)) continue; const n = T.seed++, o = T.lane(e, 0, dir), F = type === 'ambulance' ? null : this.force(q.x, q.z, e), id = F ? FORCES[F].car : 'ambulance'; const c = { e, s: dir > 0 ? s : e.len - s, dir, lane: 0, x: q.x - q.dz * o, z: q.z + q.dx * o, y: groundHeight(q.x, q.z), yaw: Math.atan2(q.dx, q.dz), v: 7, type: typeIndex(id), color: this.s.K('#f1f2f0'), n, wait: 0, k: siren ? 1.35 : .92, spin: 0, next: null, patrol: F || 'ambulance', siren: siren ? 1 : 0 }; T.cars.push(c); return c; } return null;
  }
  addPair(P) {
    const C = this.s.x.crowd(), E = (C.E || []).filter(e => e.len > 18 && (e.c <= 6 || e.c === 10)); for (let i = 0; i < 24 && E.length; i++) { const e = E[Math.random() * E.length | 0], s = Math.random() * e.len, k = Math.random() < .5 ? 1 : -1, q = edgePoint(e, s, 1, C.side(e, k), {}), d = Math.hypot(q.x - P.x, q.z - P.z), y = groundHeight(q.x, q.z); if (d < 34 || d > 120 || C.visible(q.x, y, q.z) || this.s.x.city.at(q.x, q.z)) continue; const f = this.force(q.x, q.z, e), a = C.add(q.x, q.z, { e, s, k, y }, 'adult'), b = C.add(q.x + .5, q.z + .4, { e, s, k, y }, 'adult'); b.buddy = a; b.off = .62; a.pal = b; for (const p of [a, b]) { this.dress(p.L, f); p.cop5 = f; p.dog = null; p.vt = 1.15; } this.stats.pairs++; return [a, b]; } return null;
  }
  /** A broken-down car, cones, a patrol car with its lights on and two officers. Players can lend a hand. */
  addIncident(P) {
    const S = this.s, q = S.spotNear(70, 230); if (!q || S.x.crowd().visible?.(q.x, groundHeight(q.x, q.z), q.z)) return null; const r = S.x.roadside(q.x, q.z), s = Math.sin(r.yaw), c = Math.cos(r.yaw), at = (u, v) => [r.x + s * u - c * v, r.z + c * u + s * v], f = this.force(q.x, q.z, { f: 8 }), mk = (u, type, color, siren) => { const [x, z] = at(u, 0); return { x, z, y: groundHeight(x, z), yaw: r.yaw, v: 0, type, color, siren, spin: 0, pitch: 0, roll: 0, len: 4.6, n: -9, fixed: 1 }; }; const I = this.incident = { x: r.x, z: r.z, f, street: q.street, helped: 0, t: 240, cars: [mk(4.2, 1 + Math.floor(Math.random() * 6), S.K(['#7d1f1b', '#8b9094', '#1f3a5c'][Math.random() * 3 | 0]), 0), mk(-4.6, typeIndex(FORCES[f].car), S.K('#f1f2f0'), 1)], cones: [[-8.4, .4], [-9.8, -.4], [7.6, .4], [8.8, -.3]].map(([u, v]) => { const [x, z] = at(u, v); return [x, groundHeight(x, z), z]; }), who: [] };
    for (const [u, v, yaw, talk] of [[1.2, 1.7, r.yaw + 1.9, 1], [2.3, 2.3, r.yaw - 1.3, 1], [-7.4, .2, r.yaw + Math.PI, 0]]) { const [x, z] = at(u, v), n = I.who.length, a = S.actor(x, z, yaw, 640 + (S.x.G.day * 7 + n * 13) % 90, { talk, patrol: 1 }); if (n !== 1) this.dress(a.L, f); I.who.push(a); } this.stats.incidents++; return I;
  }
  endIncident() { const I = this.incident; if (!I) return; this.s.actors = this.s.actors.filter(a => !I.who.includes(a)); this.incident = null; this.inc = 260 + Math.random() * 240; }
  tick(dt) {
    const x = this.s.x, P = x.P, G = x.G; if (G.room) return; const T = x.traffic(), C = x.crowd(); const near = T.cars.filter(c => c.patrol), pol = near.filter(c => c.patrol !== 'ambulance').length, am = near.length - pol;
    if ((this.next -= dt) < 0) { this.next = 25 + Math.random() * 35; if (pol < LIMITS.cars && T.cars.length > 4 && Math.random() < .55 && this.addCar('patrol', 0, P)) this.stats.cars++; } if ((this.amb -= dt) < 0) { this.amb = 70 + Math.random() * 110; if (am < LIMITS.ambulances && T.cars.length > 4 && Math.random() < .6 && this.addCar('ambulance', Math.random() < .4, P)) this.stats.ambulances++; }
    if ((this.walk -= dt) < 0) { this.walk = 22 + Math.random() * 45; if (C.list.filter(p => p.cop5).length < LIMITS.pairs * 2 && G.hour > 7 && Math.random() < .5) this.addPair(P); }
    if (this.incident) { const I = this.incident, d = Math.hypot(P.x - I.x, P.z - I.z); I.t -= dt; if (d > 330 || I.t < 0 && d > 60) this.endIncident(); } else if ((this.inc -= dt) < 0) { this.inc = 40; if (!this.s.job && !G.mission) this.addIncident(P); }
  }
  /** Officers on the street see what happens near them. */
  sees() { const P = this.s.x.P; return this.s.x.crowd().list.some(p => p.cop5 && !p.down && Math.hypot(p.x - P.x, p.z - P.z) < 28) || !!this.incident && Math.hypot(this.incident.x - P.x, this.incident.z - P.z) < 34; }
  prompt(hit) {
    const x = this.s.x, P = x.P, L = (a, b) => this.s.L(a, b), I = this.incident; if (I && Math.hypot(P.x - I.x, P.z - I.z) < 6.5 && !I.helped) { x.offer(L('Echar una mano con el coche averiado', 'Lend a hand with the broken-down car')); if (hit()) { I.helped = 1; const n = L(FORCES[I.f].es, FORCES[I.f].en); x.say([{ who: n, es: 'Gracias. Entre todos lo apartamos y que venga la grúa.', en: 'Thanks. We will push it aside together and call the tow truck.' }]); this.s.law.event('story'); P.use = .6; I.t = 40; I.cars[1].siren = 0; } return true; }
    let b = null, bd = 2.1; for (const p of x.crowd().list) if (p.cop5 && !p.down) { const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; b = p; } } if (!b) return false; const F = FORCES[b.cop5], n = L(F.es, F.en); x.offer(`${L('Hablar', 'Talk')} · ${n}`); if (hit()) { const l = b.buddy ? [b.buddy, b] : [b, b.pal].filter(Boolean); for (const p of l) { if (p.act === 'sit') continue; p.act = 'stand'; p.sub = ''; p.T = 7; p.v = 0; } const t = TALK[(this.said = (this.said ?? Math.floor(hash(b.id) * TALK.length)) + 1) % TALK.length], q = PAIR[(this.said * 7) % PAIR.length]; x.say(this.said % 3 ? [{ who: n, ...t }] : [{ who: n, es: q[0], en: q[1] }, { who: n, ...t }]); } return true;
  }
}
export const patrolTypes = () => Object.values(FORCES).map(f => TYPES[typeIndex(f.car)]);
