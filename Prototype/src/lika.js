// Lika: an original recurring character. Pink trousers, brown T-shirt and enormous yellow bird slippers of our own design. She runs everywhere, talks
// faster than anybody can follow and sends the real instructions by phone. There is never more than one of her in the world.
import * as THREE from 'three';
import { clamp, wrapPi, surfaceHeight, groundHeight, nearestEdge, edgePoint, edgesAround } from './data.js';
import { Mesher } from './build3d.js';
import { track } from './gait.js';

export const NAME = 'Lika';
export const COOLDOWN = 45;
/** Reasons why she cannot be called right now. Pure, covered by Tests/unit.mjs. */
export const blocked = c => c.active ? 'here' : c.room ? 'inside' : c.car ? 'car' : c.wanted ? 'police' : c.busy ? 'busy' : c.cool > 0 ? 'soon' : null;

// [what the ear catches, readable version, readable English]. The first is what she really shouts, run together.
const RAP = {
  hello: [
    ['¡Ay-ay-ay-que-te-estaba-buscando-que-llevo-tres-calles-y-un-susto-y-una-señora-que-no-eras-tú!', '¡Te estaba buscando! He recorrido tres calles y he saludado a una señora que no eras tú.', 'I was looking for you! Three streets, and I waved at a lady who was not you.'],
    ['¡Menos-mal-menos-mal-que-me-he-dejado-el-fuego-no-el-fuego-no-la-cabeza-bueno-escucha!', '¡Menos mal que apareces! Creí que me había dejado el fuego puesto, pero era la cabeza. Escucha.', 'Thank goodness! I thought I had left the stove on, but it was my head. Listen.'],
    ['¡Quieto-parao-que-traigo-noticias-y-las-zapatillas-puestas-que-eso-ya-es-noticia!', '¡Espera ahí, que traigo noticias! Y las zapatillas puestas, que eso ya es noticia.', 'Hold it, I bring news! And I have my slippers on, which is news in itself.'],
    ['¡Uf-qué-cuesta-esta-ciudad-tiene-más-cuestas-que-un-piano-y-ninguna-baja!', '¡Uf, qué cuesta! En esta ciudad todo sube y nada baja.', 'Phew, what a hill! In this town everything goes up and nothing comes down.'],
    ['¡Hola-hola-no-me-digas-nada-que-si-me-paro-se-me-olvida-y-si-se-me-olvida-me-paro!', '¡Hola! No me digas nada, que si me paro se me olvida.', 'Hi! Do not say anything: if I stop, I forget.']
  ],
  mid: [
    ['Total-que-la-prima-de-la-del-quiosco-dijo-que-sí-y-la-otra-que-no-y-el-loro-que-depende.', 'Resulta que una dijo que sí, otra que no, y el loro que depende.', 'So one said yes, another said no, and the parrot said it depends.'],
    ['Y-entonces-yo-pensé-esto-lo-arreglamos-en-un-pispás-o-en-dos-pispases-como-mucho.', 'Y pensé: esto lo arreglamos en un momento.', 'And I thought: we can fix this in no time.'],
    ['Que-no-es-difícil-eh-que-es-raro-que-no-es-lo-mismo-pero-casi.', 'No es difícil. Es raro, que no es lo mismo.', 'It is not hard. It is odd, which is not the same.'],
    ['Lo-tengo-apuntado-aquí-no-aquí-no-en-la-mano-se-me-ha-borrado-da-igual.', 'Lo tenía apuntado en la mano y se me ha borrado.', 'I had it written on my hand and it washed off.']
  ],
  bye: [
    ['¡Te-lo-mando-al-móvil-que-hablando-no-me-entiendo-ni-yo-hala-adiós!', '¡Te lo mando al móvil, que hablando no me entiendo ni yo! ¡Adiós!', 'I will text you, not even I can follow myself! Bye!'],
    ['¡Mensaje-mensaje-lo-importante-va-en-el-mensaje-y-corro-que-llego-tarde-a-llegar-pronto!', '¡Lo importante va en el mensaje! Me voy, que llego tarde a llegar pronto.', 'The important part is in the message! I must run: I am late for being early.'],
    ['¡Mira-el-teléfono-pero-no-ahora-bueno-sí-ahora-adiós-adiós-adiós!', '¡Mira el teléfono! Ahora mismo. ¡Adiós!', 'Check your phone! Right now. Bye!']
  ],
  none: [
    ['¡Nada-nada-que-hoy-no-tengo-nada-que-venía-a-decirte-que-no-tengo-nada!', '¡Hoy no tengo nada para ti! Venía a decírtelo.', 'I have nothing for you today! I came to tell you so.'],
    ['¡Todavía-tienes-lo-otro-lo-otro-lo-del-mensaje-ese-termínalo-y-te-cuento-lo-siguiente!', 'Aún tienes un encargo mío pendiente en el móvil. Termínalo y te cuento el siguiente.', 'You still have one of my jobs on your phone. Finish it and I will tell you the next.']
  ],
  street: [['¡Paso-paso-que-voy-con-prisa-y-sin-frenos!', '¡Paso, que voy con prisa!', 'Mind out, I am in a hurry!'], ['¡Buenos-días-buenas-tardes-lo-que-toque!', '¡Buenas, a la hora que sea!', 'Good whatever-time-it-is!'], ['¡Qué-bonito-está-el-Paseo-qué-pena-no-poder-pararme!', '¡Qué bonito está el Paseo! Qué pena no poder pararme.', 'The Paseo looks lovely! A pity I cannot stop.'], ['¡No-era-aquí-era-allí-no-allí-tampoco!', '¡No era aquí! Era allí. Allí tampoco.', 'It was not here! It was there. Not there either.']]
};
const K = c => new THREE.Color(c);
export const likaLook = () => ({ type: 'everyday', f: true, skin: K('#d9a07c'), hair: K('#5a2b1c'), hairL: null, bun: K('#5a2b1c'), top: K('#6b4428'), sleeve: K('#d9a07c'), legs: K('#ff6fae'), shin: K('#ff6fae'), shoe: K('#f4c81e'), k: .965, wide: .95, glasses: null, scarf: null, cap: null, bag: null, lika: 1 });

/** One slipper: a round yellow chick with a crest, big sleepy eyes, orange beak and stubby wings. Drawn from scratch. */
const slipper = () => { const y = '#f7cf22', d = '#e6b412', o = '#ef7d1a', m = new Mesher(); m.ball(d, 0, -.045, .03, .085, .62, 1.05, 1.75, 14).ball(y, 0, .02, .115, .088, .95, 1.05, 1, 16).ball(y, 0, .0, -.01, .072, .8, 1, 1.25, 12); for (const s of [-1, 1]) m.ball('#fbfaf4', s * .036, .052, .186, .027, 1.15, 1, .6, 10).ball('#1a1613', s * .034, .046, .2, .0125, 1.2, 1, .6, 8).box(y, s * .036, .071, .19, .056, .014, .03, 0, .15, s * -.15).ball(d, s * .09, .0, .02, .04, .55, .4, 1.3, 8); m.cyl(o, 0, .018, .215, .03, .002, .05, 8, Math.PI / 2 + .15).cyl(o, 0, .006, .206, .024, .004, .034, 8, Math.PI / 2 + .45); for (const [x, r] of [[-.02, .35], [0, 0], [.02, -.35]]) m.cyl(d, x, .1, .1, .011, .002, .07, 6, -.25, 0, r); return m.box('#8a4a22', 0, -.088, .03, .15, .018, .3).build(); };

export class Lika {
  constructor(sys) { this.s = sys; this.a = null; this.cool = 0; this.next = 70; this.log = []; const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }); this.sl = new THREE.InstancedMesh(slipper(), mat, 8); this.sl.castShadow = true; this.sl.frustumCulled = false; this.sl.count = 0; sys.x.scene.add(this.sl); }
  look() { return likaLook(); }
  get missions() { return this.s.x.story.all.filter(m => m.lika); }
  reset(d) { this.a = null; this.cool = 0; this.next = 70; const G = this.s.x.G; G.lika = { met: 0, offers: [], said: [], seen: 0, ...(d && typeof d === 'object' ? { met: d.met || 0, offers: Array.isArray(d.offers) ? d.offers.filter(i => this.missions.some(m => m.id === i)) : [], seen: d.seen || 0 } : {}) }; }
  snapshot() { const l = this.s.x.G.lika || {}; return { met: l.met || 0, offers: l.offers || [], seen: l.seen || 0 }; }
  /** A line that has not been heard lately. */
  line(k) { const L = RAP[k], G = this.s.x.G, last = this.log.slice(-4); let i = Math.floor(Math.random() * L.length); for (let n = 0; n < L.length && last.includes(k + i); n++) i = (i + 1) % L.length; this.log.push(k + i); const [raw, es, en] = L[i], clear = this.s.x.opt.likaClear, o = { who: NAME, es: clear ? es : raw, en: clear ? en : en.replace(/[.,]? /g, '-'), fast: clear ? .032 : .017 }; void G; return o; }
  state() { const x = this.s.x, G = x.G; return blocked({ active: !!this.a, room: !!G.room, car: !!x.P.car || !!this.s.ride, wanted: this.s.law.level > 0 || this.s.cuff || this.s.jail, busy: !!this.s.job || !!G.taxi || G.mission && !G.mission.m.lika, cool: this.cool }); }
  /** The encounter key. */
  call() {
    const x = this.s.x, L = (a, b) => this.s.L(a, b), why = this.state(); if (why === 'here') return x.toast(L('¡Ya está aquí!', 'She is already here!'), L('Lika anda cerca. Ve a su encuentro.', 'Lika is close by. Go and meet her.')); if (why) { x.audio.ui('bad'); return x.toast(L('Lika no aparece', 'Lika does not show up'), { inside: L('Sal a la calle: dentro no entra.', 'Go outside: she does not come in.'), car: L('Bájate del vehículo.', 'Get out of the vehicle.'), police: L('Con la policía detrás, ni loca.', 'Not with the police after you.'), busy: L('Termina antes lo que tienes entre manos.', 'Finish what you are doing first.'), soon: L(`Dale un respiro: ${Math.ceil(this.cool)} s.`, `Give her a break: ${Math.ceil(this.cool)} s.`) }[why], true); }
    if (!this.spawn(22, 60, 'come')) { x.audio.ui('bad'); return x.toast(L('Lika no encuentra el camino', 'Lika cannot find the way'), L('Prueba en una calle o un parque.', 'Try in a street or a park.'), true); } this.cool = COOLDOWN; x.toast(L('Se oyen unas zapatillas…', 'You hear slippers…'), L('Lika viene corriendo.', 'Lika is running over.')); return true;
  }
  /** Out of sight, on a pavement or footpath, never in a wall. */
  spawn(r0, r1, mode) {
    if (this.a) return null; const x = this.s.x, P = x.P, C = x.crowd(), E = edgesAround(P.x, P.z, r1, e => C.ok(e) && !e.shut); if (!E.length) return null; for (let i = 0; i < 90; i++) { const e = E[Math.random() * E.length | 0], s = Math.random() * e.len, q = edgePoint(e, s, 1, C.side(e, Math.random() < .5 ? 1 : -1), {}), d = Math.hypot(q.x - P.x, q.z - P.z), y = surfaceHeight(x.W, q.x, q.z, P.y + 2); if (d < r0 || d > r1 || Math.abs(y - P.y) > 7 || x.city.at(q.x, q.z) || C.visible(q.x, y, q.z) && i < 70) continue; if (i >= 70 && d < r1 * .75) continue; this.a = { x: q.x, z: q.z, y, yaw: 0, v: 0, ph: 0, L: this.look(), mode, t: 0, e, s, dir: 1, k: 1, stuck: 0 }; return this.a; } return null;
  }
  talk(lines, fn) { this.s.x.say(lines, fn); if (this.a) { this.a.gab = lines.length * 1.6 + 2; } }
  /** Face to face: greeting, the avalanche, and either a new job or a shrug. */
  meet() {
    const a = this.a, x = this.s.x, G = x.G, l = G.lika; if (!a || a.met) return; a.met = 1; a.mode = 'talk'; l.met++; const has = l.offers.length || G.mission?.m.lika, m = has ? null : this.missions.find(m => !G.done.includes(m.id) && x.story.available().includes(m)); this.talk(m ? [this.line('hello'), this.line('mid'), this.line('mid'), this.line('bye')] : [this.line('hello'), { ...this.line('none'), ...(has ? pick(1, x) : pick(0, x)) }], () => { if (m) this.offer(m); if (this.a) { this.a.mode = 'leave'; this.a.t = 0; } });
  }
  offer(m) { const x = this.s.x, G = x.G; if (G.lika.offers.includes(m.id)) return; G.lika.offers.push(m.id); this.s.msg(NAME, `${m.title.es}. ${m.brief.es}`, `${m.title.en}. ${m.brief.en}`, { mission: m.id }); x.ping?.(this.s.L('Nuevo mensaje de Lika', 'New message from Lika')); x.toast(this.s.L('Nuevo mensaje de Lika', 'New message from Lika'), this.s.L('Ábrelo en el móvil, en Mensajes.', 'Open it on your phone, under Messages.')); x.save?.('auto', true); }
  accept(id) { const x = this.s.x, G = x.G, m = x.story.byId(id); if (!m || G.mission || this.s.job || G.taxi || G.room && !m.inside) return false; G.lika.offers = G.lika.offers.filter(i => i !== id); x.story.start(m); return true; }
  decline(id) { const G = this.s.x.G; G.lika.offers = G.lika.offers.filter(i => i !== id); this.s.msg(NAME, 'Vale-vale-no-pasa-nada-ya-te-lo-vuelvo-a-contar. (Puedes pedírselo otra vez cuando la veas.)', 'Fine-fine-no-problem-I-will-tell-you-again. (You can ask her again when you see her.)'); }
  /** While one of her missions uses her as an actor she is not anywhere else. */
  inMission() { return this.s.x.story.cast.some(a => a.L.lika); }
  tick(dt) {
    const x = this.s.x, P = x.P, G = x.G; if (x.press.F8 || x.press.KeyLika) { x.press.F8 = 0; this.call(); } this.cool = Math.max(0, this.cool - dt); if (G.room) return; if (this.a && this.inMission()) { this.a = null; return; }
    if (!this.a) { if ((this.next -= dt) < 0) { this.next = 150 + Math.random() * 210; if (!this.inMission() && G.hour > 7.5 && G.hour < 23 && !this.s.law.level && !this.s.jail && !P.car) { if (this.spawn(35, 85, 'stroll')) G.lika.seen++; } } return; }
    const a = this.a, d = Math.hypot(P.x - a.x, P.z - a.z); a.t += dt; a.gab = Math.max(0, (a.gab || 0) - dt); const ox = a.x, oz = a.z;
    if (a.mode === 'come') { if (P.car || d > 140) a.mode = 'stroll'; else if (d < 2.3) this.meet(); else this.go(P.x, P.z, d > 9 ? 5.4 : 3.6, dt); if (a.t > 40 && a.mode === 'come') { a.mode = 'leave'; a.t = 0; } }
    else if (a.mode === 'talk') { this.s.move(a, Math.atan2(P.x - a.x, P.z - a.z) + Math.sin(a.t * 5) * .12, 0, dt); if (a.t > 60 && !a.gab || d > 25) { a.mode = 'leave'; a.t = 0; } }
    else if (a.mode === 'leave' || a.mode === 'stroll') {
      const v = a.mode === 'leave' ? 5.2 : a.pause > 0 ? 0 : 3.9; if (a.pause > 0) { a.pause -= dt; this.s.move(a, a.yaw + Math.sin(a.t * 3) * dt * 2, 0, dt); } else { a.s += a.dir * v * dt; const C = x.crowd(); if (a.s < 0 || a.s > a.e.len) { const n = a.dir > 0 ? a.e.b : a.e.a, l = (C.out.get(n) || []).filter(([e]) => e !== a.e); if (!l.length) { a.dir *= -1; a.s = clamp(a.s, 0, a.e.len); } else { const [e, dr] = l.reduce((b, c) => { const m = c[0], q = edgePoint(m, c[1] > 0 ? m.len : 0, 1, 0, {}), r = Math.hypot(q.x - P.x, q.z - P.z) * (a.mode === 'leave' ? 1 : -.2) + Math.random() * 40; return !b || r > b[2] ? [...c, r] : b; }, null); a.e = e; a.dir = dr; a.s = dr > 0 ? 0 : e.len; if (a.mode === 'stroll' && Math.random() < .35) a.pause = 2 + Math.random() * 3; } } const q = edgePoint(a.e, a.s, 1, C.side(a.e, a.k), {}); this.go(q.x, q.z, v, dt); }
      if (a.mode === 'stroll') { if (d < 11 && !a.yell && Math.random() < dt * .5 && !x.talking()) { a.yell = 1; this.talk([this.line('street')]); } if (d < 3 && !P.car && !G.mission && !x.talking()) { x.offer(this.s.L('Parar a Lika', 'Stop Lika')); if (x.press.KeyE) { x.press.KeyE = 0; this.meet(); } } } if (d > 95 && !x.crowd().visible(a.x, a.y, a.z) || d > 150 || a.t > 200 && d > 40) this.a = null;
    }
    if (!this.a) return; a.stuck = a.v > 1 && Math.hypot(a.x - ox, a.z - oz) < a.v * dt * .15 ? a.stuck + dt : 0; if (a.stuck > 2.5) { a.stuck = 0; const n = nearestEdge(a.x, a.z, x.crowd().ok, 1); if (n) { a.e = n.e; a.s = n.s; a.k *= -1; } if (!x.crowd().visible(a.x, a.y, a.z)) this.a = null; } if (this.a) { a.y = surfaceHeight(x.W, a.x, a.z, a.y + .5); track(a, dt); }
  }
  go(tx, tz, v, dt) { this.s.seek(this.a, tx, tz, v, dt); }
  /** Pose: arms in the air and small hops when she runs, wild hands when she talks. */
  pose(a, t) { const talk = a.mode === 'talk' || a.gab > 0 || this.s.x.G.speaker === NAME && this.s.x.talking(); return { phase: a.ph, v: a.av || 0, t: t * 1.7 + 3, talk, lika: a.av > 2.2 ? 1 : 0, rant: talk && !(a.av > 1) ? 1 : 0, wave: a.wave && !talk }; }
  draw(people, t) { const o = [], S = this.s.x.story; if (this.a) o.push(this.a); for (const c of S.cast) if (c.L.lika) o.push(c); this.sl.count = 0; for (const a of o) { if (a === this.a) people.add(a, a.L, this.pose(a, t)); } }
  /** Slippers go on both feet. Called with the joints right after she has been added to the list. */
  feet(J) { for (const k of ['footL', 'footR']) if (this.sl.count < 8) { M.copy(J[k]).multiply(OFF); this.sl.setMatrixAt(this.sl.count++, M); } this.sl.instanceMatrix.needsUpdate = true; }
}
const pick = (i, x) => { const [raw, es, en] = RAP.none[i]; return { es: x.opt.likaClear ? es : raw, en: x.opt.likaClear ? en : en.replace(/[.,]? /g, '-') }; };
const M = new THREE.Matrix4(), OFF = new THREE.Matrix4().makeScale(1.22, 1.22, 1.22).setPosition(0, .04, .02);
