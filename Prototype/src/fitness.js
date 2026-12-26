// Physical condition of the player: what it is, how training changes it, and the training itself.
// Everything rests on the stamina bar that already exists; nothing here keeps a second one.
import * as THREE from 'three';
import { clamp, lerp } from './data.js';
import { setCarry } from './economy.js';
const PI = Math.PI;
/** Three qualities from 0 to 100. General condition is their mean and is never stored. */
export const QUALITIES = { str: ['Fuerza', 'Strength'], sta: ['Resistencia', 'Stamina'], end: ['Fondo físico', 'Endurance'] };
export const RANKS = [['Sin entrenar', 'Untrained'], ['Principiante', 'Beginner'], ['En forma', 'Fit'], ['Muy en forma', 'Very fit'], ['Atleta', 'Athlete'], ['Élite', 'Elite']];
/** mode reps: press in time. mode pace: hold the pace. T: seconds of one repetition. free: can be done anywhere. */
export const EXERCISES = {
  bench: { es: 'Press de banca', en: 'Bench press', mode: 'reps', n: 10, T: 2.5, g: { str: 2.4 }, cost: 4, fat: 13, tip: ['Empuja al subir la barra', 'Push as the bar goes up'] },
  curl: { es: 'Mancuernas', en: 'Dumbbells', mode: 'reps', n: 12, T: 2, g: { str: 1.7 }, cost: 3, fat: 9, tip: ['Aprieta al final de la subida', 'Squeeze at the top'] },
  squat: { es: 'Sentadillas con barra', en: 'Barbell squats', mode: 'reps', n: 10, T: 2.6, g: { str: 1.6, sta: .6 }, cost: 4.5, fat: 14, tip: ['Empuja con las piernas al subir', 'Drive up with your legs'] },
  pullup: { es: 'Dominadas', en: 'Pull-ups', mode: 'reps', n: 8, T: 2.5, g: { str: 2, end: .2 }, cost: 5.5, fat: 13, tip: ['Tira cuando empieces a subir', 'Pull as you start to rise'] },
  pushup: { es: 'Flexiones', en: 'Push-ups', mode: 'reps', n: 12, T: 1.8, g: { str: 1.1, end: .5 }, cost: 3.2, fat: 8, free: 1, tip: ['Empuja al subir', 'Push on the way up'] },
  airsquat: { es: 'Sentadillas', en: 'Squats', mode: 'reps', n: 15, T: 1.7, g: { str: .7, sta: .7 }, cost: 2.6, fat: 8, free: 1, tip: ['Empuja con las piernas al subir', 'Drive up with your legs'] },
  jacks: { es: 'Saltos de tijera', en: 'Jumping jacks', mode: 'reps', n: 20, T: 1.05, g: { end: 1.2, sta: .6 }, cost: 2, fat: 8, free: 1, tip: ['Marca el ritmo en cada palmada', 'Keep time with every clap'] },
  tread: { es: 'Cinta de correr', en: 'Treadmill', mode: 'pace', secs: 40, g: { sta: 1.5, end: 1.6 }, cost: 1.35, fat: 13, tip: ['Mantén el ritmo en la zona verde', 'Hold the pace in the green zone'] },
  bike: { es: 'Bicicleta estática', en: 'Exercise bike', mode: 'pace', secs: 40, g: { sta: 1.9, end: 1.1 }, cost: 1.2, fat: 11, tip: ['Mantén la cadencia en la zona verde', 'Hold the cadence in the green zone'] }
};
export const DAY_RATE = 6, MONTH = 28, MONTH_DAYS = 30, COOL = 1, TIRED = 88;                  // invented prices; hours before repeating an exercise; fatigue that refuses training
const REPEAT = [1, .7, .45, .25, .1];                                                          // worth of the first, second, third… session of a quality in the same day
export const freshFitness = (old = 0) => ({ str: Math.min(60, old * 6), sta: Math.min(60, old * 6), end: Math.min(60, old * 5), fat: 0, at: 0, day: 0, today: { str: 0, sta: 0, end: 0 }, last: {}, pass: {}, hist: [] });
export const condition = f => (f.str + f.sta + f.end) / 3;
export const rank = v => Math.min(5, Math.floor(v / 100 * 5.999));
/** Fatigue goes down with every hour of the game, faster for a trained body. */
export function recover(f, now, sleep = 0) { const h = Math.max(0, now - (f.at || now)); f.fat = Math.max(0, f.fat - h * (4 + f.end * .03) - sleep * 5); f.at = now; const d = Math.floor(now / 24); if (d !== f.day) { f.day = d; f.today = { str: 0, sta: 0, end: 0 }; } return f; }
/** What a session adds. quality 0..1. The higher the level, the more tired, or the more sessions today, the less it adds. */
export function gains(f, id, quality) { const E = EXERCISES[id], o = {}; for (const k in E.g) o[k] = E.g[k] * (.35 + .65 * quality) * Math.pow(1 - f[k] / 100, .9) * (REPEAT[f.today[k]] ?? .05) * (1 - f.fat / 100 * .55) * (E.free ? .8 : 1); return o; }
export function apply(f, id, quality, now, where = '') { recover(f, now); const E = EXERCISES[id], g = gains(f, id, quality); for (const k in g) { f[k] = Math.min(100, f[k] + g[k]); f.today[k]++; } f.fat = Math.min(100, f.fat + E.fat * (1 - f.end * .004)); f.last[id] = now; f.hist.unshift({ d: Math.floor(now / 24), h: +(now % 24).toFixed(2), k: id, q: Math.round(quality * 100), g: Object.fromEntries(Object.entries(g).map(([k, v]) => [k, +v.toFixed(2)])), w: where }); f.hist.length = Math.min(f.hist.length, 30); return g; }
/** Why a session cannot start now, or null. */
export function refusal(f, id, now, st = 100) { recover(f, now); if (f.fat >= TIRED) return ['Estás agotado. Descansa o duerme antes de seguir', 'You are worn out. Rest or sleep first']; const l = f.last[id]; if (l !== undefined && now - l < COOL && now >= l) return ['Descansa una hora antes de repetir este ejercicio', 'Rest for an hour before repeating this exercise']; if (st < 20) return ['Recupera el aliento primero', 'Catch your breath first']; return null; }
/** Effects on the rest of the game. */
export const effects = f => ({ drain: 1 - f.sta * .0036, gain: 1 + f.end * .0055, melee: 1 + f.str * .0035, carry: Math.floor(f.str / 20), effort: 1 - f.str * .003, heal: 1 + condition(f) * .008 });

const L_ = .27, LEG = .42;                                                                      // arm and leg segment of the figure
/** Skeleton of an exercise. u: 0 rest … 1 the hardest point. R: rotations of the figure. Returns lift, pitch and the height of the hands. */
export function posture(k, u, R, t = 0) {
  const arms = (rx, d, z = 0) => { const b = Math.acos(clamp(d / .54, 0, 1)); R.armL = [rx + b, 0, z]; R.armR = [rx + b, 0, -z]; R.foreL = [-2 * b, 0, 0]; R.foreR = [-2 * b, 0, 0]; }, legs = (a, b, c = 0, z = 0) => { R.legL = [a, 0, z]; R.legR = [a, 0, -z]; R.shinL = [b, 0, 0]; R.shinR = [b, 0, 0]; R.footL = [c, 0, 0]; R.footR = [c, 0, 0]; }, knees = a => { legs(-a, 2 * a, -a); return -2 * LEG * (1 - Math.cos(a)); };
  R.hips = [0, 0, 0]; R.torso = [0, 0, 0]; R.head = [0, 0, 0];
  if (k === 'pushup') { const a = lerp(.3, .1, u), h = 1.42 * Math.sin(a) + .09; arms(-PI / 2 - a, Math.min(.535, h / Math.cos(a)), .1 + u * .25); legs(0, 0, -.35); R.head = [-.35, 0, 0]; return { y: .09, pitch: PI / 2 - a }; }
  if (k === 'airsquat') { const y = knees(1.05 * u); R.hips = [.3 * u, 0, 0]; R.torso = [.3 * u, 0, 0]; R.head = [-.45 * u, 0, 0]; R.legL[0] -= .3 * u; R.legR[0] -= .3 * u; arms(-1.45 * u - .1, .5, .05); return { y, pitch: 0 }; }
  if (k === 'squat') { const y = knees(1.05 * u); R.hips = [.26 * u, 0, 0]; R.torso = [.26 * u, 0, 0]; R.head = [-.4 * u, 0, 0]; R.legL[0] -= .26 * u; R.legR[0] -= .26 * u; R.armL = [.35, 0, .8]; R.armR = [.35, 0, -.8]; R.foreL = [-2.35, 0, .2]; R.foreR = [-2.35, 0, -.2]; const l = .52 * u; return { y, pitch: 0, bar: 1.44 * Math.cos(l) + y - .87 * Math.cos(l) + .87, fwd: Math.sin(l) * .55 - .09 }; }
  if (k === 'bench') { const d = lerp(.52, .24, u); arms(-PI / 2, d, .28); legs(.12, 1.42, .1, .12); return { y: .43, pitch: -PI / 2 + .02, bar: .43 + .1 + d, along: -1.42 }; }
  if (k === 'pullup') { const d = lerp(.525, .14, u); arms(-PI, d, .12); legs(-.12, .5 + .2 * u, .2); return { y: 2.24 - 1.42 - d, pitch: 0 }; }
  if (k === 'curl') { const a = .5 - .5 * Math.cos(PI * u), b = 1 - a; R.armL = [-.08, 0, .1]; R.armR = [-.08, 0, -.1]; R.foreL = [-.15 - 2.15 * a, 0, 0]; R.foreR = [-.15 - 2.15 * b * (u > .01 ? 1 : 0), 0, 0]; legs(-.05, .1, -.05, .05); return { y: 0, pitch: 0 }; }
  if (k === 'jacks') { const z = .38 * u; legs(0, .06, 0, z); R.armL = [0, 0, .15 + 2.55 * u]; R.armR = [0, 0, -.15 - 2.55 * u]; R.foreL = [0, 0, .25 * u]; R.foreR = [0, 0, -.25 * u]; return { y: Math.sin(PI * u) * .05 - .86 * (1 - Math.cos(z)), pitch: 0 }; }
  if (k === 'bike') { const w = t; for (const [s, q] of [['L', 0], ['R', PI]]) { const a = -1.02 - .42 * Math.sin(w + q), b = 1.32 + .42 * Math.sin(w + q - .7); R['leg' + s] = [a - .3, 0, s === 'L' ? .05 : -.05]; R['shin' + s] = [b, 0, 0]; R['foot' + s] = [-.1, 0, 0]; } R.hips = [.3, 0, 0]; R.torso = [.18, 0, 0]; R.head = [-.35, 0, 0]; R.armL = [-1.25, 0, .02]; R.armR = [-1.25, 0, -.02]; R.foreL = R.foreR = [-.35, 0, 0]; return { y: .06, pitch: 0 }; }
  return { y: 0, pitch: 0 };
}
/** A barbell in the hands, along the x axis of the figure. */
function barbell(big) { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#c3c7c9', metalness: .8, roughness: .3 }), b = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: .7 }), add = (geo, mat, x) => { const o = new THREE.Mesh(geo, mat); o.rotation.z = PI / 2; o.position.x = x; o.castShadow = true; g.add(o); }; if (big) { add(new THREE.CylinderGeometry(.014, .014, 1.9, 10), m, 0); for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(.21, .21, .05, 24), b, s * .74); add(new THREE.CylinderGeometry(.15, .15, .04, 24), b, s * .8); } } else { add(new THREE.CylinderGeometry(.013, .013, .3, 8), m, 0); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(.06, .06, .08, 16), b, s * .12); } return g; }

export class Fitness {
  /** x: what Systems receives; sys: Systems. */
  constructor(x, sys) { this.x = x; this.sys = sys; this.on = null; this.fx = null; }
  get f() { const G = this.x.G; return G.fitness ||= freshFitness(G.fit); }
  now() { const G = this.x.G; return G.day * 24 + G.hour; }
  reset(d, old) { this.stop(true); const f = freshFitness(old); this.x.G.fitness = d ? { ...f, ...d, today: { ...f.today, ...d.today }, last: { ...d.last }, pass: { ...d.pass }, hist: [...(d.hist || [])] } : f; }
  snapshot() { const f = this.f; return JSON.parse(JSON.stringify(f)); }
  effects() { return effects(this.f); }
  slept(h) { recover(this.f, this.now(), h); }
  // ---- paying ---------------------------------------------------------------------------------------------------------------
  key(D) { return D?.src || D?.name || 'gym'; }
  paid(D) { const p = this.f.pass[this.key(D)]; return p !== undefined && p >= this.x.G.day; }
  reception(D) {
    const { G, eur } = this.x, L = this.sys.L.bind(this.sys), S = this.sys.sheet; S.open(() => { const p = this.f.pass[this.key(D)], ok = this.paid(D); return { title: D.name || L('Gimnasio', 'Gym'), sub: L(`Abierto de ${this.x.clock(D.o)} a ${this.x.clock(D.c)}. Precios del juego.`, `Open from ${this.x.clock(D.o)} to ${this.x.clock(D.c)}. Game prices.`), side: [{ kv: [L('Dinero', 'Money'), eur(G.money)], big: 1 }, { kv: [L('Tu acceso', 'Your access'), ok ? p === G.day ? L('Hoy', 'Today') : L(`Hasta el día ${p}`, `Until day ${p}`) : L('Sin acceso', 'None')] }, { bar: [L('Fatiga', 'Fatigue'), this.f.fat] }],
      rows: [{ t: L('Entrada de un día', 'Day pass'), d: L('Todas las máquinas hasta el cierre', 'Every machine until closing time'), p: eur(DAY_RATE), acts: [{ t: L('Pagar', 'Pay'), off: ok, fn: () => this.buy(D, DAY_RATE, G.day, L('Entrada de gimnasio', 'Gym day pass')) }] }, { t: L('Cuota mensual', 'Monthly membership'), d: L(`${MONTH_DAYS} días de juego en este gimnasio`, `${MONTH_DAYS} game days at this gym`), p: eur(MONTH), acts: [{ t: L('Apuntarme', 'Join'), off: ok && p > G.day, fn: () => this.buy(D, MONTH, G.day + MONTH_DAYS - 1, L('Cuota de gimnasio', 'Gym membership')) }] }] }; });
  }
  buy(D, p, until, what) { if (!this.sys.afford(p)) return; this.sys.money(-p, what, what); this.f.pass[this.key(D)] = until; this.x.audio.ui('ok'); this.x.toast(what, this.sys.L('Ya puedes usar las máquinas', 'You can use the machines now')); }
  // ---- training -------------------------------------------------------------------------------------------------------------
  /** at: where to stand and look, in world coordinates. D: the gym door, or nothing for free exercise. */
  start(k, at, D) {
    const { G, P, toast, audio } = this.x, L = this.sys.L.bind(this.sys), E = EXERCISES[k]; if (this.on || P.car) return false; if (D && !this.sys.openNow(D)) { toast(L('El gimnasio está cerrado', 'The gym is closed'), '', true); return false; } if (D && !this.paid(D)) { toast(L('Pasa antes por recepción', 'Go to reception first'), L(`Entrada ${this.x.eur(DAY_RATE)} · cuota ${this.x.eur(MONTH)}`, `Day pass ${this.x.eur(DAY_RATE)} · membership ${this.x.eur(MONTH)}`), true); audio.ui('bad'); return false; }
    const no = refusal(this.f, k, this.now(), P.st); if (no) { toast(L(...no), '', true); audio.ui('bad'); return false; }
    this.on = { k, E, D, at: at || { x: P.x, z: P.z, yaw: P.yaw, y: P.y }, back: { x: P.x, z: P.z, y: P.y }, t: 0, m: 0, n: 0, good: 0, miss: 0, u: 0, hit: 0, v: .15, c: .5, inz: 0, ph: 0, ready: .9 }; if (at) { P.x = at.x; P.z = at.z; P.yaw = at.yaw; } P.v = 0; this.sys.holster?.(); this.gear(k); this.panel(); audio.item?.('cloth'); return true;
  }
  gear(k) { this.drop(); const add = (o, n = 1) => { this.fx ||= []; this.fx.push(o); this.x.scene?.add(o); return o; }; if (k === 'bench' || k === 'squat') add(barbell(1)); if (k === 'curl') { add(barbell(0)); add(barbell(0)); } }
  drop() { for (const o of this.fx || []) { o.removeFromParent(); o.traverse(m => m.geometry?.dispose()); } this.fx = null; }
  /** Every frame instead of walking. key: held keys, press: keys of this frame. */
  tick(dt, key, press, pad = {}) {
    const S = this.on, { P, audio } = this.x, E = S.E; S.t += dt; P.v = 0; P.x = S.at.x; P.z = S.at.z; P.yaw = S.at.yaw; if (S.at.y !== undefined) P.y = S.at.y; P.air = 0; P.crouch = 0; const act = press.KeyE || press.Space || press.Click, out = press.KeyF || press.KeyQ; press.KeyE = press.Space = press.KeyF = press.KeyQ = press.Click = 0; if (out) return this.stop();
    if (S.ready > 0) { S.ready -= dt; return this.pose(); } S.flash = Math.max(0, (S.flash || 0) - dt * 3);
    if (E.mode === 'reps') {
      const hard = 1 + this.f.fat * .002, T = E.T * hard, z = this.zone(S), was = S.m; S.m += dt / T; S.u = Math.sin(PI * Math.min(1, S.m)) ** .85; if (act && !S.hit) { S.hit = S.m >= z[0] && S.m <= z[1] ? 1 : .35; S.good += S.hit; S.flash = 1; S.ok = S.hit === 1; P.st = Math.max(0, P.st - E.cost * this.effects().effort); P.rest = .5; audio.ui(S.ok ? 'ok' : 'step'); }
      if (was < 1 && S.m >= 1) { if (S.hit) { S.n++; S.miss = 0; if (E === EXERCISES.bench || E === EXERCISES.squat) audio.burst(1900, .05, .05); } else if (++S.miss >= 3) return this.finish(); S.m = 0; S.hit = 0; if (S.n >= E.n || P.st < E.cost) return this.finish(); }
    } else {
      const up = key.KeyW || key.ArrowUp || key.ShiftLeft || pad.on && (pad.y < -.3 || pad.rt > .3); S.v = clamp(S.v + (up ? .42 : -.34) * dt, 0, 1); S.c = .5 + .2 * Math.sin(S.t * .32) + .1 * Math.sin(S.t * .83 + 1); const inz = Math.abs(S.v - S.c) < this.band(); S.inz += inz ? dt : 0; S.ok = inz; S.good = S.inz / Math.max(.1, S.t - .9); P.st = Math.max(0, P.st - (.4 + S.v) * E.cost * this.effects().drain * dt); P.rest = .5; S.ph += dt * (E === EXERCISES.bike ? 3 + S.v * 9 : 1); if (S.t - .9 >= E.secs || P.st <= 0) return this.finish();
    }
    this.pose();
  }
  zone(S) { const w = .16 - Math.min(.05, S.n * .004); return [.72 - w / 2, .72 + w / 2]; }
  band() { return .11 - this.f.fat * .0003; }
  pose() {
    const S = this.on, P = this.x.P; if (!S) return; if (S.k === 'tread') { const v = S.ready > 0 ? 1 : 1.6 + S.v * 3.6; P.pose = { v, phase: S.phase = (S.phase || 0) + v / 60 / 1.45 * .9, treadY: .23 }; return this.hud(); }
    P.pose = { ex: { k: S.k, u: S.u, t: S.ph } }; if (this.fx) { const R = {}, q = posture(S.k, S.u, R, S.ph), s = Math.sin(P.yaw), c = Math.cos(P.yaw), put = (o, x, y, z) => { o.position.set(P.x + c * x + s * z, P.y + y, P.z - s * x + c * z); o.rotation.y = P.yaw; }; if (S.k === 'bench') put(this.fx[0], 0, q.bar, q.along); else if (S.k === 'squat') put(this.fx[0], 0, q.bar, q.fwd); else for (const [i, n, x] of [[0, 'L', .25], [1, 'R', -.25]]) { const a = R['arm' + n][0], b = a + R['fore' + n][0]; put(this.fx[i], x, 1.42 - Math.cos(a) * L_ - Math.cos(b) * L_ * 1.12, -Math.sin(a) * L_ - Math.sin(b) * L_ * 1.12); } } this.hud();
  }
  finish() {
    const S = this.on; if (!S) return; const E = S.E, { P, toast, audio } = this.x, L = this.sys.L.bind(this.sys), done = E.mode === 'reps' ? S.n / E.n : Math.min(1, (S.t - .9) / E.secs), q = clamp(E.mode === 'reps' ? S.good / Math.max(1, S.n) : S.good, 0, 1), k = S.k, D = S.D; this.stop(true); if (done < .3) { toast(L('Serie sin terminar', 'Set not finished'), L('No cuenta como entrenamiento', 'It does not count as training')); return; }
    const c0 = rank(condition(this.f)), g = apply(this.f, k, q * done, this.now(), D?.name || ''); this.sys.advance(.4); setCarry(this.effects().carry); audio.ui('ok'); P.st = Math.max(P.st, 15); toast(L(E.es, E.en) + ` · ${Math.round(q * done * 100)} %`, Object.entries(g).map(([a, v]) => `${L(...QUALITIES[a])} +${v.toFixed(2).replace('.', L(',', '.'))}`).join(' · ')); const c1 = rank(condition(this.f)); if (c1 > c0) this.sys.msg('Mi actividad', `Has subido de nivel: ${RANKS[c1][0].toLowerCase()}.`, `You moved up a level: ${RANKS[c1][1].toLowerCase()}.`); this.last = { k, q: q * done, g };
  }
  stop(quiet) { const S = this.on; if (!S) return; this.on = null; this.drop(); const P = this.x.P; P.pose = null; if (S.D) { P.x = S.back.x; P.z = S.back.z; } P.y = S.back.y; if (this.el) this.el.style.display = 'none'; if (!quiet) this.x.toast(this.sys.L('Entrenamiento interrumpido', 'Training stopped')); }
  // ---- panel ----------------------------------------------------------------------------------------------------------------
  panel() {
    if (typeof document === 'undefined' || !document.body) return; if (!this.el) { const e = this.el = document.createElement('div'); e.id = 'fit'; e.setAttribute('role', 'status'); e.style.cssText = 'position:fixed;left:50%;bottom:92px;transform:translateX(-50%);width:min(430px,88vw);padding:12px 16px 13px;border-radius:12px;background:rgba(14,18,20,.86);color:#f2efe6;font:500 15px/1.35 Saira,sans-serif;z-index:14;pointer-events:none;box-shadow:0 6px 24px rgba(0,0,0,.35)'; e.innerHTML = '<div style="display:flex;justify-content:space-between;font-weight:600"><span data-n></span><span data-c></span></div><div data-t style="position:relative;height:16px;margin:9px 0 8px;border-radius:8px;background:#30383b;overflow:hidden"><i data-z style="position:absolute;top:0;bottom:0;background:#3f9a5c"></i><i data-m style="position:absolute;top:-2px;bottom:-2px;width:5px;margin-left:-2px;border-radius:3px;background:#fff"></i></div><div data-h style="font-size:13px;color:#c9cfcb"></div>'; document.body.append(e); }
    const S = this.on, L = this.sys.L.bind(this.sys), q = s => this.el.querySelector(`[data-${s}]`); this.el.style.display = 'block'; q('n').textContent = L(S.E.es, S.E.en); q('h').textContent = `${L(...S.E.tip)}. ${S.E.mode === 'reps' ? L('E o clic en la zona verde', 'E or click in the green zone') : L('Mantén W para subir el ritmo', 'Hold W to raise the pace')} · ${L('F para terminar', 'F to stop')}`; this.q = q; this.hud();
  }
  hud() { const S = this.on, q = this.q; if (!q || !S) return; const E = S.E, z = E.mode === 'reps' ? this.zone(S) : [S.c - this.band(), S.c + this.band()], m = E.mode === 'reps' ? Math.min(1, S.m) : S.v; q('z').style.left = z[0] * 100 + '%'; q('z').style.width = (z[1] - z[0]) * 100 + '%'; q('m').style.left = m * 100 + '%'; q('m').style.background = E.mode === 'reps' ? S.flash > 0 ? S.ok ? '#8ff0a8' : '#ff9a6a' : '#fff' : S.ok ? '#8ff0a8' : '#ff9a6a'; q('c').textContent = E.mode === 'reps' ? `${S.n}/${E.n}` : `${Math.max(0, Math.ceil(E.secs - Math.max(0, S.t - .9)))} s`; }
}
