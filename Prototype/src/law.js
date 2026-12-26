// Reputation on six axes and the fictional wanted system. Pure rules without rendering, covered by Tests/unit.mjs.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const AXES = ['civil', 'law', 'crime', 'trade', 'community', 'prof'];
export const freshRep = () => Object.fromEntries(AXES.map(a => [a, 0]));
// event: [heat, {axis: change}]
export const EVENTS = {
  hit: [7, { civil: -5, law: -3, community: -2 }], hitPolice: [30, { law: -8, crime: 4 }], theft: [18, { law: -5, civil: -2, crime: 4 }], shot: [16, { civil: -4, law: -5, crime: 3 }], robbery: [70, { law: -22, civil: -8, crime: 18, trade: -8 }], evade: [10, { law: -3, crime: 2 }], crashPolice: [12, { law: -3 }], reckless: [9, { law: -3, civil: -1 }], brandish: [9, { civil: -3, law: -2 }], brawl: [9, { civil: -4, law: -2 }], assault: [20, { civil: -6, law: -5, crime: 3 }],
  purchase: [0, { trade: .6 }], fare: [0, { prof: 1.2, civil: .4 }], delivery: [0, { prof: 1.2, trade: .5 }], bus: [0, { prof: 1.5, community: .6 }], photo: [0, { prof: 1, community: .8 }], story: [0, { community: 5, civil: 3 }], crimeStory: [0, { crime: 8, law: -4 }], donate: [0, { community: 4, civil: 1 }], culture: [0, { community: 1 }], escaped: [0, { crime: 5, law: -2 }], arrested: [0, { law: 3, crime: -3 }],
  community: [0, { community: 2.5, civil: 1.5 }], policeCall: [0, { law: 2.5, prof: 1.5, civil: 1, crime: -1 }], policeCalm: [0, { law: 1.5, prof: 2, civil: 2.5, community: 1 }], misconduct: [0, { law: -7, prof: -6, civil: -5 }]
};
export const LEVELS = [8, 24, 45, 68, 88];
export const levelOf = heat => LEVELS.filter(l => heat >= l).length;
/** Units sent for each level. Invented pacing for play, unrelated to any real force. */
export const UNITS = [0, 1, 2, 2, 3, 4];
export class Law {
  constructor() { this.rep = freshRep(); this.heat = 0; this.hidden = 0; this.log = []; }
  /** Apply an event. seen: somebody could report it. duty: police on duty are judged by conduct, not by the wanted meter. */
  event(k, { seen = true, duty = false } = {}) {
    const E = EVENTS[k]; if (!E) throw new Error('unknown event ' + k); const before = levelOf(this.heat); if (E[0] && seen && !duty) { this.heat = clamp(this.heat + E[0], 0, 100); this.hidden = 0; }
    const was = { ...this.rep }; for (const a in E[1]) { const d = E[1][a], v = this.rep[a]; this.rep[a] = Math.round(clamp(v + d * (Math.sign(d) === Math.sign(v) ? 1 - Math.abs(v) / 130 : 1), -100, 100) * 100) / 100; } this.log.push(k); if (this.log.length > 30) this.log.shift(); this.note(k, was); return levelOf(this.heat) - before;
  }
  /** Changes that are not events, such as a decision in a story. */
  add(axis, n, why = 'choice') { if (!(axis in this.rep) || !Number.isFinite(n)) return; const was = { ...this.rep }; this.rep[axis] = Math.round(clamp(this.rep[axis] + n, -100, 100) * 100) / 100; this.note(why, was); }
  /** Recent changes of standing, newest first, for the phone. Small ones of the same kind are added up. */
  note(k, was) { const c = {}; for (const a of AXES) { const d = this.rep[a] - was[a]; if (Math.abs(d) > .04) c[a] = Math.round(d * 100) / 100; } if (!Object.keys(c).length) return; const L = this.recent ||= [], o = L[0]; if (o && o.k === k) { o.n = (o.n || 1) + 1; for (const a in c) o.c[a] = Math.round(((o.c[a] || 0) + c[a]) * 100) / 100; } else L.unshift({ k, c, at: this.when?.() }); L.length = Math.min(L.length, 16); this.onChange?.(k, c); }
  /** Out of sight the search cools down: a short grace period, then faster for low levels. Returns true when it ends. */
  tick(dt, seen) { if (this.heat <= 0) return false; if (seen) { this.hidden = 0; return false; } this.hidden += dt; if (this.hidden < 4) return false; const was = levelOf(this.heat); this.heat = Math.max(0, this.heat - dt * (3 - was * .4)); if (levelOf(this.heat) === 0) { this.heat = 0; return was > 0; } return false; }
  get level() { return levelOf(this.heat); }
  clear() { this.heat = 0; this.hidden = 0; }
}
export const RANKS = [{ es: 'Agente en prácticas', en: 'Trainee officer', at: 0, pay: 38 }, { es: 'Agente', en: 'Officer', at: 5, pay: 52 }, { es: 'Oficial', en: 'Senior officer', at: 14, pay: 70 }, { es: 'Subinspectora', en: 'Sergeant', at: 28, pay: 95 }, { es: 'Inspectora', en: 'Inspector', at: 50, pay: 130 }];
export const rankOf = calls => { let r = 0; RANKS.forEach((q, i) => { if (calls >= q.at) r = i; }); return r; };
export const freshCareer = () => ({ state: 'none', calls: 0, warns: 0, until: 0, day: 0 });       // none, training, active, suspended
/** Three warnings suspend the badge for three in-game days; completed calls are lost with it. */
export function misconduct(c, day) { c.warns++; if (c.warns >= 3) { c.state = 'suspended'; c.until = day + 3; c.warns = 0; c.calls = Math.max(0, c.calls - 6); return 'suspended'; } return 'warned'; }
export function reinstate(c, day) { if (c.state === 'suspended' && day >= c.until) { c.state = 'active'; return true; } return false; }

export const AXIS_NAMES = { civil: ['Civismo', 'Civic standing'], law: ['Respeto a la ley', 'Respect for the law'], crime: ['Fama en los bajos fondos', 'Underworld fame'], trade: ['Comercio', 'Trade'], community: ['Barrio', 'Neighbourhood'], prof: ['Oficio', 'Professional'] };
export const EVENT_NAMES = { community: ['Ayuda a un vecino', 'Helped a neighbour'], hit: ['Atropello', 'Hit a pedestrian'], hitPolice: ['Agresión a un agente', 'Assault on an officer'], theft: ['Robo', 'Theft'], shot: ['Disparos', 'Shots fired'], robbery: ['Atraco', 'Robbery'], evade: ['Huida', 'Running away'], crashPolice: ['Golpe a una patrulla', 'Hit a patrol car'], reckless: ['Conducción peligrosa', 'Dangerous driving'], brandish: ['Arma a la vista', 'Weapon in plain sight'], brawl: ['Pelea', 'Fight'], assault: ['Agresión', 'Assault'], purchase: ['Compras', 'Shopping'], fare: ['Carrera de taxi', 'Taxi fare'], delivery: ['Reparto', 'Delivery'], bus: ['Autobús', 'Bus service'], photo: ['Fotografía', 'Photography'], story: ['Encargo cumplido', 'Job done'], crimeStory: ['Encargo turbio', 'Shady job'], donate: ['Donativo', 'Donation'], culture: ['Cultura', 'Culture'], escaped: ['Escapaste de la policía', 'Escaped the police'], arrested: ['Detención cumplida', 'Detention served'], policeCall: ['Aviso resuelto', 'Call solved'], policeCalm: ['Mediación', 'Mediation'], misconduct: ['Mala conducta de servicio', 'Misconduct on duty'], choice: ['Una decisión', 'A decision'] };
