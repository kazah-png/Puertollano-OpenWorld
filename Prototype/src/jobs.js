// Extra jobs and the progression shared by all of them.
import { typeIndex, paintFor } from './vehicles.js';
import { edgePoint, edgesAround } from './data.js';
import * as E from './economy.js';

/** Stops of the guided walk. Positions come from OpenStreetMap; the explanations are general and safe to check on site. */
export const TOUR = [
  ['Fuente Agria', 'Fuente Agria', 4, -7, 'Una fuente de agua con mucho hierro, bajo un templete.', 'A spring of iron-rich water under a pavilion.'],
  ['Concha de la Música', 'Concha de la Música', -26, -47, 'Un templete para conciertos al aire libre.', 'A bandstand for open-air concerts.'],
  ['Auditorio Pedro Almodóvar', 'Auditorio Pedro Almodóvar', -66, -452, 'El teatro municipal, con nombre de cineasta manchego.', 'The municipal theatre, named after a film director from La Mancha.'],
  ['Monumento al Minero', 'Miners’ Monument', 178, -712, 'El homenaje a quienes trabajaron bajo tierra, en lo alto del cerro.', 'The tribute to those who worked underground, on top of the hill.'],
  ['Castillete de Santa María', 'Santa María headframe', 104, -1132, 'La torre metálica que sostenía las poleas de un pozo.', 'The steel tower that carried the pulleys of a mine shaft.'],
  ['Museo de la Minería', 'Mining Museum', 478, 1212, 'Donde se cuenta cómo se sacaba el carbón.', 'Where they explain how the coal was raised.'],
  ['Locomotora «La Gorda»', '“La Gorda” locomotive', 470, 1140, 'Una máquina de vapor que arrastraba vagones de carbón.', 'A steam engine that hauled coal wagons.']
];
export const JOBS = {
  courier: { es: 'Reparto urgente', en: 'Express courier' }, food: { es: 'Reparto de comida', en: 'Food delivery' }, bus: { es: 'Línea de autobús', en: 'Bus route', need: ['courier', 2] }, photo: { es: 'Encargo de fotografía', en: 'Photography job' }, guide: { es: 'Visita guiada', en: 'Guided walk', need: ['photo', 1] }
};
/** Level 0 to 5 after n finished jobs of one kind; each level adds 7 % to the pay. */
export const level = n => Math.min(5, Math.floor((Math.sqrt(8 * (n || 0) + 1) - 1) / 2));
export const toNext = n => { const l = level(n); return l >= 5 ? 0 : (l + 1) * (l + 2) / 2 - (n || 0); };
export const unlocked = (k, done) => { const q = JOBS[k]?.need; return !q || (done?.[q[0]] || 0) >= q[1]; };

export const jobMixin = {
  foodJob() {
    const x = this.x, P = x.P, L = (a, b) => this.L(a, b), at = x.G.room ? x.G.door : P, ax = at.dx ?? at.x, az = at.dz ?? at.z, lv = level(x.G.jobs.food), from = this.doors.list.filter(d => d.t === 'shop' && d.kind === 'restaurant' && E.isOpen(d.o, d.c, Math.max(13, x.G.hour))).sort((a, b) => Math.hypot(a.dx - ax, a.dz - az) - Math.hypot(b.dx - ax, b.dz - az))[0]; if (!from) return x.toast(L('Ahora no hay cocinas abiertas', 'No kitchens open now'), '', true);
    const drop = r => { const S = edgesAround(from.dx, from.dz, r, e => (e.c === 6 || e.c === 5 || e.c === 4) && e.sw > .8 && e.f & 8 && e.len > 40); for (let i = 0; i < 60; i++) { const e = S[Math.random() * S.length | 0]; if (!e) break; const q = edgePoint(e, 12 + Math.random() * (e.len - 24), 1, (e.w / 2 + e.sw * .5) * (Math.random() < .5 ? 1 : -1), {}), D = Math.hypot(q.x - from.dx, q.z - from.dz); if (D > r * .35 && D < r) return { x: q.x, z: q.z, street: e.name || L('sin nombre', 'unnamed') }; } return { x: from.dx + 60, z: from.dz, street: '' }; };
    const S = Array.from({ length: 3 + (lv > 2 ? 1 : 0) }, () => drop(520 + lv * 120)), rt = x.roadside(from.dx, from.dz), leg = (a, b) => (x.nav.route(a.x, a.z, b.x, b.z)?.len || Math.hypot(a.x - b.x, a.z - b.z) * 1.4) / 7 + 26; const loan = this.borrow(typeIndex('scooter'), rt, paintFor(3)); const J = this.job = { k: 'food', i: -1, t: 0, tips: 0, title: () => L('Reparto de comida', 'Food delivery'), text: () => J.i < 0 ? L(`Recoge los pedidos en ${from.name}`, `Collect the orders at ${from.name}`) : L(`Pedido ${J.i + 1} de ${S.length}: ${S[J.i].street}`, `Order ${J.i + 1} of ${S.length}: ${S[J.i].street}`), time: () => J.i < 0 ? null : J.t, target: () => J.i < 0 ? { x: from.dx, z: from.dz, r: 1.6 } : { x: S[J.i].x, z: S[J.i].z, r: 1.8 }, end: () => this.giveBack(loan),
      tick: dt => { if (J.i < 0) return; J.t -= dt; if (J.t < -45) { this.job = null; J.end(); x.clearDest('job'); x.toast(L('El cliente ha cancelado', 'The customer cancelled'), J.i ? L(`Cobras ${J.i} pedidos`, `You are paid for ${J.i} orders`) : '', true); if (J.i) this.money(J.i * 6, 'Reparto parcial', 'Partial deliveries'); } },
      interact: hit => { const T = J.target(); if (Math.hypot(P.x - T.x, P.z - T.z) > 2.5) return false; x.offer(J.i < 0 ? L('Recoger los pedidos', 'Collect the orders') : L('Entregar la comida', 'Hand over the food')); if (hit()) { P.use = .7; x.audio.item('bag'); if (J.i >= 0) J.tips += Math.max(0, Math.min(4, J.t * .08)); J.i++; if (J.i >= S.length) return this.win('delivery', 14 + S.length * 9 + J.tips, 'Pedidos entregados', 'Orders delivered'), true; J.t = leg(J.i ? S[J.i - 1] : { x: from.dx, z: from.dz }, S[J.i]) * (1.15 - lv * .03); x.setDest(S[J.i].x, S[J.i].z, 'job'); } return true; } }; x.setDest(from.dx, from.dz, 'job');
  },
  guideJob() {
    const x = this.x, P = x.P, L = (a, b) => this.L(a, b), S = [...TOUR].sort(() => Math.random() - .5).slice(0, 4).sort((a, b) => a[3] - b[3]); const J = this.job = { k: 'guide', i: 0, ok: 0, title: () => L('Visita guiada', 'Guided walk'), text: () => L(`Parada ${J.i + 1} de ${S.length}: ${S[J.i][0]}`, `Stop ${J.i + 1} of ${S.length}: ${S[J.i][1]}`), time: () => null, target: () => ({ x: S[J.i][2], z: S[J.i][3], r: 4 }), tick() {}, end() {},
      interact: hit => { const T = J.target(); if (P.car || Math.hypot(P.x - T.x, P.z - T.z) > 7) return false; x.offer(L('Explicar el lugar al grupo', 'Tell the group about this place')); if (!hit()) return true; const me = S[J.i], opts = [me, ...TOUR.filter(q => q !== me).sort(() => Math.random() - .5).slice(0, 2)].sort(() => Math.random() - .5); this.sheet.open(() => ({ title: L(me[0], me[1]), sub: L('El grupo pregunta: ¿qué estamos viendo?', 'The group asks: what are we looking at?'), rows: opts.map(o => ({ t: L(o[4], o[5]), btn: [{ t: L('Decir esto', 'Say this'), main: 1, fn: () => { const good = o === me; J.ok += good; x.audio.ui(good ? 'step' : 'bad'); x.toast(good ? L('El grupo asiente', 'The group nods') : L('Alguien del grupo te corrige', 'Someone in the group corrects you'), good ? '' : L(me[4], me[5]), !good); this.sheet.close(); this.advance(.4); if (++J.i >= S.length) this.win('culture', 18 + J.ok * 14, 'Visita terminada', 'Walk finished'); else x.setDest(S[J.i][2], S[J.i][3], 'job'); } }] })), side: [{ kv: [L('Aciertos', 'Right answers'), `${J.ok}/${S.length}`] }], back: L('Pensarlo mejor', 'Think it over') })); return true; } }; x.setDest(S[0][2], S[0][3], 'job');
  }
};
