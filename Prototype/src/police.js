// Fictional law enforcement as a state machine. The rules (Response) are pure and covered by Tests/unit.mjs; PoliceMixin moves cars and
// officers according to the state. Everything is paced for play and has no relation to how any real force works.
import { TYPES, typeIndex } from './vehicles.js';
import { clamp, lerp, wrapPi, groundHeight, surfaceHeight, edgePoint, edgesAround } from './data.js';
import { resolve, clearRay } from './collide.js';

/** Weight of each offence: 1 minor, 2 serious, 3 violent or major. fine in euros, only for offences that carry one. */
export const OFFENCES = {
  hit: { sev: 1, fine: 60, es: 'Atropello', en: 'Hitting a pedestrian' }, crashPolice: { sev: 1, fine: 40, es: 'Golpe a un coche patrulla', en: 'Hitting a patrol car' }, reckless: { sev: 1, fine: 50, es: 'Conducción peligrosa', en: 'Dangerous driving' }, brandish: { sev: 1, fine: 30, es: 'Llevar un arma a la vista', en: 'Carrying a weapon in plain sight' }, brawl: { sev: 1, fine: 35, es: 'Pelea en la calle', en: 'Street fight' },
  theft: { sev: 2, es: 'Robo de un vehículo', en: 'Vehicle theft' }, shot: { sev: 2, es: 'Disparos', en: 'Shots fired' }, evade: { sev: 1, es: 'Huir', en: 'Running away' }, assault: { sev: 2, es: 'Agresión', en: 'Assault' }, hitPolice: { sev: 3, es: 'Agresión a un agente', en: 'Assault on an officer' }, robbery: { sev: 3, es: 'Atraco', en: 'Robbery' }
};
/** Tunable pacing, in seconds and metres. */
export const TUNE = { same: 12, comply: 1.4, near: 2.2, fleeTime: 3.2, fleeDist: 15, grab: .5, grabDist: 1.2, lost: 6, tired: 170, calm: 25, detain: 18, perLevel: 8, detainMax: 50 };
export const STATES = ['patrol', 'observe', 'investigate', 'approach', 'stop', 'pursuit', 'arrest', 'transport', 'detention', 'resolved'];

export class Response {
  constructor(tune = {}) { this.k = { ...TUNE, ...tune }; this.reset(); }
  reset() { this.state = 'patrol'; this.t = 0; this.total = 0; this.list = []; this.resisted = false; this.still = 0; this.away = 0; this.grab = 0; this.warned = false; this.calm = 0; this.lostT = 0; this.log = ['patrol']; }
  to(s) { if (s === this.state) return; if (!STATES.includes(s)) throw new Error('unknown state ' + s); this.state = s; this.t = 0; this.still = this.away = this.grab = this.lostT = 0; this.log.push(s); if (this.log.length > 24) this.log.shift(); }
  get severity() { return this.list.reduce((m, o) => Math.max(m, OFFENCES[o.k].sev), 0); }
  /** Register an offence. The same thing within a few seconds is one incident, so it cannot be punished twice. */
  report(k, now) { const o = OFFENCES[k]; if (!o) return null; const last = [...this.list].reverse().find(q => q.k === k); if (last && now - last.at < this.k.same) { last.at = now; return null; } const r = { k, at: now, fined: false }; this.list.push(r); return r; }
  /** What happens to somebody who cooperates: a word, a fine, or detention. Reputation softens only minor cases. */
  outcome(rep = {}) { if (this.resisted || this.severity >= 2) return 'arrest'; const F = this.list.filter(o => OFFENCES[o.k].fine); if (!F.length) return 'warning'; return (rep.law || 0) > 20 && F.length === 1 && F[0].k !== 'hit' ? 'warning' : 'fine'; }
  /** Fines still to be paid, each once. Detention never adds money of its own. */
  bill() { const F = this.list.filter(o => OFFENCES[o.k].fine && !o.fined); F.forEach(o => { o.fined = true; }); return F.map(o => ({ k: o.k, a: OFFENCES[o.k].fine })); }
  detainFor(level) { return Math.min(this.k.detainMax, this.k.detain + this.k.perLevel * Math.max(0, level - 1)); }
  /** Whoever sees nothing left to do goes back to patrol. A quiet spell follows, so that officers do not start again at once. */
  resolve() { this.to('resolved'); this.calm = this.k.calm; }
  /**
   * c: {level, seen, dist, los, v, car, carV, hands, inside, duty, rep}. dist: nearest officer on foot (or car while nobody is out).
   * Returns what the world has to do: say:*, spawn, outcome:*, cuff, orderOut, giveUp.
   */
  step(dt, c) {
    const K = this.k, A = []; this.t += dt; this.calm = Math.max(0, this.calm - dt); const S = this.state, comply = c.hands || (c.car ? Math.abs(c.carV) < .6 : c.v < .4);
    if (S === 'arrest' || S === 'transport' || S === 'detention') return A;
    if (c.duty || !c.level) { if (S !== 'patrol' && S !== 'resolved') this.resolve(); if (this.state === 'resolved' && this.t > 4) { this.list = []; this.resisted = false; this.warned = false; this.total = 0; this.to('patrol'); } return A; }
    this.total += dt; const serious = this.severity >= 2 || this.resisted;
    if (S === 'patrol' || S === 'resolved' || S === 'observe') { this.to(serious ? c.seen ? 'pursuit' : 'investigate' : c.seen ? c.car ? 'stop' : 'approach' : 'investigate'); return A; }
    if (S === 'investigate') { if (c.seen) this.to(serious ? 'pursuit' : c.car ? 'stop' : 'approach'); return A; }
    if (S === 'approach' || S === 'stop') {
      if (S === 'approach' && c.car) { this.to('stop'); return A; } if (S === 'stop' && !c.car) { this.to('approach'); return A; }
      if (!this.warned && c.seen && c.dist < 26) { this.warned = true; this.warnAt = this.total; A.push(c.car ? 'say:stopCar' : 'say:stop'); } if (!c.seen) { this.lostT += dt; if (this.lostT > K.lost) this.to('investigate'); return A; } this.lostT = 0;
      // Running off after having been told to stop is what turns a minor matter into a chase. Being told while already walking away is not.
      const flees = this.warned && this.total - this.warnAt > 1.6 && (c.car ? Math.abs(c.carV) > 6 : c.v > 3.2) && c.dist > (c.car ? 12 : 5); this.away = flees ? this.away + dt : Math.max(0, this.away - dt * 2); if (this.away > K.fleeTime || this.warned && c.dist > K.fleeDist * (c.car ? 4 : 2.2)) { this.resisted = true; A.push('resist'); this.to('pursuit'); return A; }
      this.still = comply ? this.still + dt : 0; if (this.still > K.comply && c.dist < K.near && c.los) { const o = this.outcome(c.rep); if (o === 'arrest') { if (c.car) A.push('orderOut'); else { this.to('arrest'); A.push('cuff'); } } else { A.push('outcome:' + o); this.resolve(); } } return A;
    }
    if (S === 'pursuit') {
      if (!c.seen) { this.lostT += dt; if (this.lostT > K.lost) { this.to('investigate'); return A; } } else this.lostT = 0;
      this.still = comply ? this.still + dt : 0; if (c.car) { if (this.still > 1.6 && c.dist < 10 && c.los) { this.warned = false; this.to('stop'); } } else { const touch = c.los && c.dist < K.grabDist; this.grab = touch ? this.grab + dt : Math.max(0, this.grab - dt); if (this.grab > K.grab || c.hands && c.dist < K.near && c.los) { this.to('arrest'); A.push('cuff'); } else if (c.hands && c.dist < 14 && !this.warned) { this.warned = true; A.push('say:stay'); } }
      if (this.total > K.tired && !(this.t % 20 > 20 - dt)) return A; if (this.total > K.tired) A.push('giveUp'); return A;
    } return A;
  }
}

const SAY = {
  stop: [['Buenas. Quieto un momento, por favor.', 'Hello. Stay there a moment, please.'], ['¡Oiga! Espere, que tenemos que hablar.', 'Excuse me! Wait, we need to talk.']], stopCar: [['Pare el coche a un lado y no se baje todavía.', 'Pull over and stay in the car for now.']], stay: [['Tranquilo. Las manos donde las vea y no se mueva.', 'Easy. Hands where I can see them and do not move.']],
  out: [['Apague el motor y baje despacio, por favor.', 'Switch the engine off and step out slowly, please.']], cuff: [['Queda detenido. Venga conmigo y sin tonterías.', 'You are under arrest. Come with me, nice and easy.']], warn: [['Por esta vez se queda en un aviso. Tenga cuidado.', 'Just a warning this time. Be careful.'], ['Que no se repita. Hala, buen día.', 'Do not let it happen again. Have a good day.']], fine: [['Le tengo que poner la denuncia. Le llega al móvil.', 'I have to write you a fine. It will reach your phone.']]
};
export const policeMixin = {
  setupPolice() { this.resp = new Response(); this.cuff = null; this.jail = null; },
  resetPolice() { this.resp.reset(); if (this.cuff) this.freeHands(); this.jail = null; this.busted = 0; },
  freeHands() { const P = this.x.P; this.cuff = null; P.hold = null; this.x.G.lock = 0; },
  offence(k, seen) {
    const G = this.x.G; if (G.duty) return this.onDuty(k); if (this.cuff || this.jail) return; const now = this.x.G.time, rec = this.resp.report(k, now), saw = seen ?? this.witnessed(); if (!rec && k !== 'robbery') return; rec.seen = saw; const up = this.law.event(k, { seen: saw }); if (!saw) { rec.fined = true; }
    // Somebody took down what happened: the fine arrives on its own, whether or not there is an arrest later.
    if (saw && k === 'hit') this.fineFor(this.resp.bill().filter(b => b.k === 'hit')); if (up > 0) { this.grace = 26; this.last = { x: this.x.P.x, z: this.x.P.z }; this.x.audio.ui('bad'); }
  },
  /** Charge fines with their reason. What the balance does not cover stays pending in the bank application. */
  fineFor(B) {
    const x = this.x, G = x.G; for (const b of B) { const o = OFFENCES[b.k]; if (G.money >= b.a) { this.money(-b.a, `Multa: ${o.es}`, `Fine: ${o.en}`); this.msg('Tráfico y Convivencia', `Multa de ${x.eur(b.a)} por: ${o.es.toLowerCase()}. Pagada desde tu saldo. No hay más cargos por este incidente.`, `Fine of ${x.eur(b.a)} for: ${o.en.toLowerCase()}. Paid from your balance. No further charge for this incident.`); x.toast(this.L('Multa', 'Fine'), `−${x.eur(b.a)} · ${this.L(o.es, o.en)}`, true); } else { (G.fines ||= []).push({ k: b.k, a: b.a, d: G.day }); this.msg('Tráfico y Convivencia', `Multa de ${x.eur(b.a)} por: ${o.es.toLowerCase()}. No te llega el saldo: queda pendiente en la aplicación del Banco, sin recargo.`, `Fine of ${x.eur(b.a)} for: ${o.en.toLowerCase()}. Your balance does not cover it: it is pending in the Bank app, with no surcharge.`); x.toast(this.L('Multa pendiente', 'Fine pending'), `${x.eur(b.a)} · ${this.L(o.es, o.en)}`, true); } }
  },
  payFine(i) { const G = this.x.G, f = G.fines?.[i]; if (!f || !this.afford(f.a)) return false; G.fines.splice(i, 1); this.money(-f.a, `Multa: ${OFFENCES[f.k].es}`, `Fine: ${OFFENCES[f.k].en}`); return true; },
  line(k) { const L = SAY[k], q = L[(this.sayN = (this.sayN || 0) + 1) % L.length]; this.x.say([{ who: this.L('Agente', 'Officer'), es: q[0], en: q[1] }]); },
  /** Driving far above the limit in front of an officer. */
  speedCheck(dt) { const { P, G } = this.x, c = P.car; if (!c || G.duty || G.room || c.siren) { this.fast = 0; return; } this.fast = Math.abs(c.vx) > 25 && this.patrol.sees() ? (this.fast || 0) + dt : 0; if (this.fast > 1.2) { this.fast = 0; this.offence('reckless', true); } },
  /** Give up: hands in the air on foot, or a promise to stay put in a stopped car. */
  surrender() { const { P, G } = this.x; if (this.cuff || G.room || !this.law.level) return false; G.hands = G.hands ? 0 : 1; if (P.car && Math.abs(P.car.vx) > 2) G.hands = 0; return true; },
  hudPolice() {
    const L = (a, b) => this.L(a, b), S = this.resp.state, f = t => `${Math.floor(t / 60)}:${String(Math.ceil(t % 60) % 60).padStart(2, '0')}`; if (this.jail) return { h: L('En el calabozo', 'In the cell'), t: this.jail.t > 0 ? L('Sales cuando acabe el tiempo. No cuesta dinero.', 'You leave when the time is up. It costs nothing.') : L('Puedes salir por la puerta', 'You may leave by the door'), m: this.jail.t > 0 ? f(this.jail.t) : '' }; if (!this.law.level || this.x.G.duty) return null; const key = this.x.keyFor?.('KeyU') || 'U';
    if (S === 'approach' || S === 'stop') return { h: this.x.P.car ? L('Control policial', 'Traffic stop') : L('Un agente quiere hablar contigo', 'An officer wants a word'), t: this.x.P.car ? L('Para a un lado y espera', 'Pull over and wait') : L('Quédate quieto y se resolverá', 'Stay still and it will be settled') }; if (S === 'pursuit') return { h: L('Te persiguen', 'You are being chased'), t: L(`Despístalos, o entrégate con ${key}`, `Lose them, or give up with ${key}`) }; if (S === 'investigate') return { h: L('Te están buscando', 'They are looking for you'), t: L('Mantente fuera de la vista', 'Stay out of sight') }; return null;
  },
  /** Patrol cars that take part, driven towards what they know. Officers get out, walk up and only then can touch anybody. */
  pursuit(dt) {
    const x = this.x, P = x.P, G = x.G, R = this.resp; if (this.jail) return this.jailTick(dt); if (this.cuff) return this.cuffTick(dt); const lv = this.law.level;
    if (!lv || G.duty) { G.hands = 0; R.step(dt, { level: 0, duty: G.duty }); if (this.units.length) { for (const u of this.units) { u.siren = 0; u.out = (u.out || 0) + dt; } for (const a of this.actors) if (a.cop) { const u = a.cop, q = Math.hypot(u.x - a.x, u.z - a.z); if (q < 2.3) { a.gone = 1; u.crew = 0; } else this.move(a, Math.atan2(u.x - a.x, u.z - a.z), 1.6, dt); a.halt = 0; } this.actors = this.actors.filter(a => !a.gone); this.units = this.units.filter(u => u.out < 25 && Math.hypot(u.x - P.x, u.z - P.z) < 200); this.actors = this.actors.filter(a => !a.cop || this.units.includes(a.cop)); for (const u of this.units) if (!this.actors.some(a => a.cop === u)) { u.v = Math.min(9, u.v + dt * 2.5); this.cruise(u, dt); } } return; }
    const inside = !!G.room, minor = R.severity < 2 && !R.resisted, want = minor ? 1 : [0, 1, 2, 2, 3, 4][lv]; if (this.units.length < want && (this.ut = (this.ut || 0) - dt) < 0) { this.ut = 3.5; this.spawnUnit(); } let seen = false; for (const u of this.units) if (!inside && this.canSee(u)) seen = true; const cops = this.actors.filter(a => a.cop); for (const a of cops) if (!inside && this.canSee(a)) seen = true; if (!inside && this.patrol.sees()) seen = true; if (seen) this.last = { x: P.x, z: P.z }; this.seen = seen; this.grace = Math.max(0, (this.grace || 0) - dt); if (this.units.some(u => Math.hypot(u.x - P.x, u.z - P.z) < 60)) this.grace = 0; const T = this.last ||= { x: P.x, z: P.z };
    const close = this.units.some(u => Math.hypot(u.x - P.x, u.z - P.z) < 32); if (this.law.tick(dt * (close ? .35 : this.units.length && R.total < 75 && Math.hypot(P.x - T.x, P.z - T.z) < 60 ? .3 : 1), seen || this.grace > 0)) { x.toast(this.L('Has despistado a la policía', 'You lost the police')); this.law.event('escaped'); R.resolve(); return; }
    // The nearest officer on foot decides; a car that nobody has left yet counts only for being seen.
    let best = null, bd = 1e9; for (const a of cops) if (!(a.down > 0) && !(a.exit > 0)) { const q = P.car ? this.doorOfCar(P.car) : P, d = Math.hypot(q.x - a.x, q.z - a.z) + Math.abs(P.y - a.y) * 1.5; if (d < bd) { bd = d; best = a; } } const ud = this.units.reduce((m, u) => Math.min(m, Math.hypot(u.x - P.x, u.z - P.z)), 1e9), los = best ? clearRay(best.x, best.y + 1.1, best.z, P.x, P.y + 1.1, P.z) > .97 : ud < 14;
    if (G.hands && (P.v > 1 || P.car && Math.abs(P.car.vx) > 2)) G.hands = 0; P.hold = G.hands && !P.car ? { hands: 1 } : null;
    const acts = R.step(dt, { level: lv, seen, dist: best ? bd : ud < 1e8 ? Math.max(ud - 2, 4) : 1e9, los, v: P.v, car: !!P.car || !!x.seat?.().on, carV: P.car ? P.car.vx : 0, hands: !!G.hands, inside, duty: G.duty, rep: this.law.rep }), W = R.state;
    for (const a of acts) { if (a.startsWith('say:')) this.line(a.slice(4)); else if (a === 'resist') this.law.event('evade'); else if (a === 'giveUp') { this.law.heat = Math.max(0, this.law.heat - 22); if (!this.law.level) { x.toast(this.L('Han dejado de buscarte', 'They stopped looking for you')); R.resolve(); this.law.clear(); return; } } else if (a === 'orderOut') { if (!this.ordered) { this.ordered = 1; this.line('out'); this.orderT = 1.6; } else if ((this.orderT -= dt) < 0) { this.ordered = 0; x.alight(); } } else if (a === 'cuff') return this.startCuff(best); else if (a.startsWith('outcome:')) { this.line(a.endsWith('fine') ? 'fine' : 'warn'); if (a.endsWith('fine')) this.fineFor(R.bill()); else { R.bill(); x.toast(this.L('Todo queda en un aviso', 'Just a warning')); } this.law.clear(); G.hands = 0; P.hold = null; return; } } if (!P.car) this.ordered = 0;
    const calm = W === 'approach' || W === 'stop'; for (const u of this.units) {
      const d = Math.hypot(P.x - u.x, P.z - u.z); if (d > 330) { u.gone = 1; continue; } let tx = T.x, tz = T.z, near = seen && d < 52 && clearRay(u.x, u.y + 1, u.z, P.x, u.y + 1, P.z) > .97; if (near) { tx = P.x; tz = P.z; u.route = null; } else { if ((u.rt -= dt) < 0) { u.rt = 2.4 + Math.random(); u.route = x.nav.route(u.x, u.z, T.x, T.z); u.ri = 0; } const Q = u.route; if (Q?.pts?.length) { while (u.ri < Q.pts.length - 1 && Math.hypot(Q.pts[u.ri].x - u.x, Q.pts[u.ri].z - u.z) < 7 + u.v * .3) u.ri++; tx = Q.pts[u.ri].x; tz = Q.pts[u.ri].z; } }
      const slow = P.car ? Math.abs(P.car.vx) < 1.2 : true, hold = u.crew || slow && !inside && d < (P.car ? 11 : 20) && near, a = wrapPi(Math.atan2(tx - u.x, tz - u.z) - u.yaw), w = hold ? 0 : near ? P.car ? clamp(Math.abs(P.car.vx) + (d - 9) * .5, 0, 27) : 9 : lerp(calm ? 19 : 24, 6, clamp(Math.abs(a) / 1.1, 0, 1)); this.steer(u, a, slow && near && !inside ? Math.min(w, Math.sqrt(11 * Math.max(0, d - 8))) : w, dt); const y = u.stuck > 2.5; if (y) { if (d > 60) u.gone = 1; else { u.yaw += Math.PI * .6; u.stuck = 0; } }
      if (!inside && hold && u.v < .5 && !u.crew && d < 24) { u.crew = 1; const s = this.doorOfCar(u), o = this.actor(u.x + Math.cos(u.yaw) * .4, u.z - Math.sin(u.yaw) * .4, u.yaw, this.copLook(this.units.indexOf(u)), { cop: u, exit: .95, from: [u.x + Math.cos(u.yaw) * .4, u.z - Math.sin(u.yaw) * .4], to: [s.x, s.z] }); o.y = u.y; }
    } this.units = this.units.filter(u => !u.gone);
    for (const a of cops) {
      if (a.exit > 0) { a.exit -= dt; const k = clamp(1 - a.exit / .95, 0, 1), e = k * k * (3 - 2 * k); a.x = lerp(a.from[0], a.to[0], e); a.z = lerp(a.from[1], a.to[1], e); a.sit = 1 - clamp((k - .3) / .6, 0, 1); a.cop.door = Math.sin(Math.min(1, k * 1.15) * Math.PI); a.v = 0; if (a.exit <= 0) { a.sit = 0; a.cop.door = 0; } continue; } const q = P.car ? this.doorOfCar(P.car) : P, d = Math.hypot(q.x - a.x, q.z - a.z), D = Math.hypot(P.x - a.x, P.z - a.z); if (a.down > 0) { a.down -= dt; a.fall = lerp(a.fall || 0, a.down > .6 ? 1 : 0, Math.min(1, dt * 6)); continue; } a.fall = 0;
      const back = P.car && Math.abs(P.car.vx) > 4 || inside || D > 60; a.halt = calm && D < 12 && D > 2.4 && R.t < 6 ? 1 : 0; if (back) { const u = a.cop, r = Math.hypot(u.x - a.x, u.z - a.z); if (r < 2.4 || D > 90) { a.gone = 1; u.crew = 0; } else this.move(a, Math.atan2(u.x - a.x, u.z - a.z), 4.6, dt); }
      else if (W === 'investigate') this.seek(a, T.x, T.z, Math.hypot(T.x - a.x, T.z - a.z) > 2 ? 2.2 : 0, dt); else { const stopAt = calm ? 1.5 : .95, still = P.car ? true : P.v < 1; this.seek(a, q.x, q.z, d > stopAt ? calm ? still ? 1.75 : 2.9 : G.hands || still ? 3 : 5.35 : 0, dt); if (d <= stopAt + .2) a.yaw += wrapPi(Math.atan2(P.x - a.x, P.z - a.z) - a.yaw) * Math.min(1, dt * 6); }
    } this.actors = this.actors.filter(a => !a.gone);
  },
  doorOfCar(c) { const w = TYPES[c.type].W / 2 + .75; return { x: c.x + Math.cos(c.yaw) * w, z: c.z - Math.sin(c.yaw) * w }; },
  steer(u, a, want, dt) {
    const x = this.x; u.v += clamp(want - u.v, -9 * dt, 4.6 * dt); u.steer = clamp(a, -.55, .55); u.yaw = wrapPi(u.yaw + clamp(a, -1, 1) * Math.min(1, dt * (1 + u.v * .22)) * Math.min(1, u.v / 2)); const ox = u.x, oz = u.z; u.x += Math.sin(u.yaw) * u.v * dt; u.z += Math.cos(u.yaw) * u.v * dt; if (resolve(u, 1.05, u.y + .3, 1)) u.v *= 1 - dt * 2.5; for (const o of [...x.traffic().cars, ...this.units]) if (o !== u) { const dx = u.x - o.x, dz = u.z - o.z, q = Math.hypot(dx, dz); if (q < 2.7 && q > .1) { u.x += dx / q * (2.7 - q) * .6; u.z += dz / q * (2.7 - q) * .6; u.v *= 1 - dt * 2; } } u.spin += u.v * dt / .34; u.stuck = Math.hypot(u.x - ox, u.z - oz) < u.v * dt * .3 && want > 3 ? u.stuck + dt : Math.max(0, u.stuck - dt);
    const y1 = surfaceHeight(x.W, u.x + Math.sin(u.yaw) * 1.2, u.z + Math.cos(u.yaw) * 1.2, u.y + .5), y0 = surfaceHeight(x.W, u.x - Math.sin(u.yaw) * 1.2, u.z - Math.cos(u.yaw) * 1.2, u.y + .5); u.y = lerp(u.y, (y0 + y1) / 2, Math.min(1, dt * 14)); u.pitch = -Math.atan((y1 - y0) / 2.4);
  },
  /** Leave without a hurry once there is nothing left to do. */
  cruise(u, dt) { if (!u.route || (u.rt -= dt) < 0) { u.rt = 30; const L = edgesAround(u.x, u.z, 260, e => e.c < 7 && !(e.f & 5) && e.len > 20), e = L[Math.random() * L.length | 0]; if (!e) return; const q = edgePoint(e, e.len / 2, 1, 1, {}); u.route = this.x.nav.route(u.x, u.z, q.x, q.z); u.ri = 0; } const Q = u.route?.pts; if (!Q?.length) return; while (u.ri < Q.length - 1 && Math.hypot(Q[u.ri].x - u.x, Q[u.ri].z - u.z) < 7) u.ri++; const p = Q[u.ri], a = wrapPi(Math.atan2(p.x - u.x, p.z - u.z) - u.yaw); this.steer(u, a, lerp(9, 4, clamp(Math.abs(a), 0, 1)), dt); },
  spawnUnit() { const { P } = this.x, L = edgesAround(P.x, P.z, 230, e => e.c < 7 && !(e.f & 5)); for (let i = 0; i < 12; i++) { const e = L[Math.random() * L.length | 0]; if (!e) return; const q = edgePoint(e, Math.random() * e.len, 1, 1, {}), d = Math.hypot(q.x - P.x, q.z - P.z); if (d < 90 || d > 190) continue; const R = this.x.nav.route(q.x, q.z, P.x, P.z); if (i < 11 && (!R || R.len > 420)) continue; this.units.push({ x: q.x, z: q.z, y: groundHeight(q.x, q.z), yaw: Math.atan2(q.dx, q.dz), v: 6, type: typeIndex('police'), color: this.K('#eef0f0'), siren: 1, spin: 0, rt: 0, stuck: 0, len: 4.6, n: -5, pitch: 0, roll: 0 }); return; } },
  // ---- arrest: walk behind, hands down and back, a few steps, then the cell ---------------------------------------------------------------
  startCuff(a) { const { P, G } = this.x; if (!a || P.car) return; G.lock = 1; G.hands = 0; P.v = 0; this.cuff = { a, t: 0 }; this.line('cuff'); for (const o of this.actors) o.halt = 0; },
  cuffTick(dt) {
    const C = this.cuff, { P } = this.x, a = C.a; C.t += dt; P.v = 0; const bx = P.x - Math.sin(P.yaw) * .62, bz = P.z - Math.cos(P.yaw) * .62, d = Math.hypot(bx - a.x, bz - a.z);
    if (C.t < 3.4 && d > .12 && !C.on) { P.hold = { hands: 1 }; const k = Math.min(d, 1.9 * dt); a.v = 1.4; a.x += (bx - a.x) / d * k; a.z += (bz - a.z) / d * k; a.y = surfaceHeight(this.x.W, a.x, a.z, a.y + .5); a.yaw += wrapPi(Math.atan2(P.x - a.x, P.z - a.z) - a.yaw) * Math.min(1, dt * 8); return; }
    C.on ??= C.t; const k = C.t - C.on; a.v = 0; a.yaw += wrapPi(P.yaw - a.yaw) * Math.min(1, dt * 10); a.grip = 1; P.hold = k < .7 ? { hands: 1 - k / .7 } : { cuffed: 1, headPitch: .22 }; if (k > .75 && !C.snd) { C.snd = 1; this.x.audio.burst(2600, .05, .4); } if (k > 2) { a.grip = 0; this.resp.to('transport'); this.toCell(); }
  },
  toCell() {
    const x = this.x, G = x.G, lv = Math.max(1, this.law.level), kept = []; this.cuff = null; const T = this.resp.detainFor(lv);
    x.fade(() => {
      if (G.mission) x.fail(this.L('Te han detenido.', 'You were arrested.')); this.endJob(true); const bills = this.resp.bill(); this.units = []; this.foes = []; this.actors = []; this.law.clear(); this.law.event('arrested'); G.loot = 0; for (const k of ['pistola', 'machete', 'navaja', 'cuchillo', 'puno', 'palo']) if (G.inv[k] && this.drawn?.(k)) { kept.push(k); delete G.inv[k]; } if (G.equip && !G.inv[G.equip]) G.equip = null;
      x.P.hold = null; const d = this.doors.station, R = this.rooms.get('cell', 0); R.door = d; R.locked = 1; this.go(R, null, true); G.lock = 0; this.jail = { t: T, all: T, lv, kept }; this.resp.to('detention'); if (bills.length) this.fineFor(bills);
      x.toast(this.L('Detenido', 'Arrested'), this.L(`Sales en ${Math.round(T)} segundos. La detención no cuesta dinero.`, `Out in ${Math.round(T)} seconds. Being detained costs nothing.`)); if (kept.length) this.msg('Comisaría', 'El arma que llevabas en la mano queda retenida. El resto de tus cosas sigue contigo.', 'The weapon you were holding has been kept. Everything else is still with you.');
    });
  },
  jailTick(dt) { const J = this.jail; if (!J || !this.x.G.room) return; if (J.t > 0) { J.t = Math.max(0, J.t - dt * (J.sit ? 2.5 : 1)); this.x.G.hour = (this.x.G.hour + dt * (1.5 + J.lv * .5) / J.all) % 24; if (J.t <= 0) { this.x.G.room.locked = 0; this.x.audio.ui('ok'); this.x.toast(this.L('Puedes irte', 'You are free to go'), this.L('La puerta está abierta', 'The door is open')); } } },
  /** Out on the pavement in front of the station, with controls, belongings and the player's own car close by. */
  release() { const x = this.x, o = x.own(); if (this.jail?.t > 0) return false; this.jail = null; this.resp.resolve(); this.resp.list = []; this.resp.resisted = false; this.leave(); const d = this.doors.station; if (o && !o.job && o.vid >= 0 && d) { const q = x.roadside(d.dx, d.dz); Object.assign(o, { x: q.x, z: q.z, yaw: q.yaw, y: groundHeight(q.x, q.z), vx: 0, vy: 0, r: 0 }); x.toast(this.L('En la calle otra vez', 'Back on the street'), this.L('Tu coche está aparcado en la puerta', 'Your car is parked outside')); } x.save('auto', true); return true; }
};
