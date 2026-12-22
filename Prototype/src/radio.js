// In-game radio: invented stations playing original music composed by code. No recordings and no third-party material.
// Every track is a pure function of its seed, and every station runs against a broadcast clock, so tuning in lands in the middle of whatever is on air.
const h = (n, k = 0) => { const s = Math.sin(n * 127.1 + k * 311.7 + 7.3) * 43758.5453; return s - Math.floor(s); };
const midi = n => 440 * 2 ** ((n - 69) / 12);
const SC = { phr: [0, 1, 4, 5, 7, 8, 10], min: [0, 2, 3, 5, 7, 8, 10], maj: [0, 2, 4, 5, 7, 9, 11], dor: [0, 2, 3, 5, 7, 9, 10], blu: [0, 3, 5, 6, 7, 10, 12], pen: [0, 2, 4, 7, 9, 12, 14] };
const PRG = { rumba: [[0, 6, 5, 4], [0, 3, 4, 0], [0, 0, 1, 0]], pop: [[0, 4, 5, 3], [5, 3, 0, 4], [0, 5, 3, 4]], rock: [[0, 6, 3, 0], [0, 3, 6, 4], [0, 0, 5, 6]], clas: [[0, 4, 5, 2, 3, 0, 3, 4], [0, 5, 1, 4, 0, 3, 4, 0]], elec: [[0, 0, 5, 6], [0, 0, 3, 5]], jazz: [[1, 4, 0, 5], [2, 5, 1, 4], [0, 5, 1, 4]], amb: [[0, 3, 5, 3], [0, 4, 3, 3]] };
export const STATIONS = [
  { id: 'ojailen', name: 'Radio Ojailén', hz: '89.4', es: 'Rumba y copla nueva', en: 'New rumba and copla', st: 'rumba', tracks: [['Los del Andén 3', 'Agua de hierro', 104], ['Remedios Cañas', 'Me voy por la N-420', 112], ['Trío Bocamina', 'Rumba del Pilancón', 118], ['Los del Andén 3', 'Tres vías y un café', 98]] },
  { id: 'calatrava', name: 'Onda Calatrava', hz: '93.1', es: 'Pop electrónico', en: 'Synth pop', st: 'pop', tracks: [['Verano en el Poblado', 'Piscina municipal', 122], ['Neón Lampistería', 'Volver en tren', 116], ['Clara Terri', 'Farola 14', 126], ['Verano en el Poblado', 'Septiembre', 110]] },
  { id: 'escombrera', name: 'La Escombrera', hz: '97.7', es: 'Rock', en: 'Rock', st: 'rock', tracks: [['Turno de Noche', 'Castillete', 138], ['Carburo', 'Siete capas de polvo', 148], ['Las Vagonetas', 'No me pidas silencio', 132], ['Carburo', 'Polígono', 156]] },
  { id: 'clasica', name: 'Santa Ana Clásica', hz: '101.2', es: 'Piano y cuerda', en: 'Piano and strings', st: 'clas', tracks: [['Conjunto del Ojailén', 'Invención en do', 84], ['Aurora Mestanza', 'Nocturno de la sierra', 66], ['Conjunto del Ojailén', 'Danza de invierno', 96]] },
  { id: 'turbina', name: 'Turbina FM', hz: '104.5', es: 'Electrónica', en: 'Electronic', st: 'elec', tracks: [['Torre 2', 'Vapor', 124], ['Nave 9', 'Relevo', 128], ['Torre 2', 'Condensador', 132], ['Nave 9', 'Línea alta', 126]] },
  { id: 'cuenca', name: 'Cuenca Jazz', hz: '106.8', es: 'Jazz de madrugada', en: 'Late-night jazz', st: 'jazz', tracks: [['Cuarteto Pozo Norte', 'Paseo a las tres', 128], ['Ismael Vera', 'La última caña', 96], ['Cuarteto Pozo Norte', 'Lluvia en Santa Ana', 112]] },
  { id: 'vecinal', name: 'La Vecinal', hz: '107.9', es: 'Boletín y música tranquila', en: 'Bulletin and quiet music', st: 'amb', talk: 1, tracks: [['La Vecinal', 'Sintonía de mañana', 72], ['La Vecinal', 'Sintonía de tarde', 64]] }
];
export const TALK = [
  ['Aquí La Vecinal. Son inventadas las noticias, pero el pueblo es de verdad.', 'This is La Vecinal. The news is made up, but the town is real.'],
  ['Consejo del día: el agua de la Fuente Agria sabe a hierro porque lleva hierro.', 'Tip of the day: the Fuente Agria water tastes of iron because there is iron in it.'],
  ['Se busca paraguas negro perdido en el Paseo. Abstenerse curiosos.', 'Lost on the Paseo: one black umbrella. Time-wasters need not apply.'],
  ['Tráfico fluido en la rotonda. En todas las rotondas, en realidad. Hay muchas.', 'Traffic is moving at the roundabout. At all the roundabouts, really. There are plenty.'],
  ['Mañana, cielos despejados, salvo que se nuble.', 'Clear skies tomorrow, unless it clouds over.'],
  ['Y ahora, música suave para aparcar en batería.', 'And now, soft music for parking.']
];
const LEN = t => Math.round((t.st === 'clas' || t.st === 'amb' ? 96 : 120) * t.bpm / 60 / 4 / 4) * 4;       // bars, about two minutes
for (const s of STATIONS) { let T = 0; s.list = s.tracks.map(([artist, title, bpm], i) => { const t = { artist, title, bpm, st: s.st, seed: s.id.length * 17 + i * 5.3 + bpm, i }; t.bars = LEN(t); t.len = t.bars * 4 * 60 / bpm; t.t0 = T; T += t.len + 1.2; return t; }); s.len = T; }
/** What is on air at broadcast time T (seconds). */
export function onAir(s, T) { const x = ((T + s.hz * 13) % s.len + s.len) % s.len, t = s.list.findLast(q => q.t0 <= x); return { t, pos: x - t.t0 }; }

/** Score of one sixteenth note: returns [instrument, frequency, seconds, level, delay]. */
export function score(t, n) {
  const S = 16, bar = Math.floor(n / S), k = n % S, st = t.st, b16 = 60 / t.bpm / 4, R = q => h(t.seed, q), out = [], key = 45 + Math.floor(R(1) * 8), sc = SC[{ rumba: 'phr', pop: R(2) < .5 ? 'maj' : 'min', rock: 'min', clas: R(2) < .5 ? 'maj' : 'min', elec: 'min', jazz: 'dor', amb: 'maj' }[st]], P = PRG[st], prog = P[Math.floor(R(3) * P.length)], sec = Math.floor(bar / 8), secs = Math.ceil(t.bars / 8), ch = prog[bar % prog.length], intro = sec === 0, chorus = sec % 3 === 2, brk = sec === secs - 2 && secs > 4, end = bar === t.bars - 1;
  if (end) { if (k === 0) { out.push(['pad', midi(key + 12), 2.5, .16]); out.push(['bass', midi(key), 2, .5]); } return out; }
  const deg = (d, o = 0) => key + 12 * (Math.floor(d / 7) + o) + sc[((d % 7) + 7) % 7], chord = [0, 2, 4].map(i => deg(ch + i, 1)), sev = deg(ch + 6, 1), N = (i, f, d, g, dl = 0) => out.push([i, f, d, g, dl]);
  // Melody: a two-bar motif with a contour fixed by the seed, answered and varied.
  const mk = n % 32, ph = Math.floor(n / 32) % 4, dens = { rumba: .44, pop: .42, rock: .3, clas: .7, elec: .22, jazz: .46, amb: .14 }[st], on = h(t.seed + 3, mk) < dens * (k % 4 === 0 ? 1.5 : k % 2 ? .55 : 1), step = Math.round((h(t.seed + 9, mk) - .5) * 6 + (ph === 3 ? -1 : ph === 1 ? 1 : 0)), mel = deg(ch + step + (k % 8 === 0 ? 0 : 0), 2), lead = !intro && !brk && on;
  const sw = st === 'jazz' && k % 4 === 2 ? b16 * .66 : 0;
  if (st === 'rumba') { if ([0, 6, 12].includes(k)) N('bass', midi(chord[k === 6 ? 2 : 0] - 24), b16 * 5, .5); if (![1, 9].includes(k) && (k % 2 === 0 || h(t.seed, n) < .4)) for (let i = 0; i < 3; i++) N('pluck', midi(chord[i]), .28, k % 4 === 2 ? .13 : .08, i * .008); if ([3, 6, 10, 12].includes(k) || chorus && k % 4 === 2) N('clap', 1500, .07, .22); if (k === 0 || k === 8) N('kick', 90, .16, .55); if (lead) N(chorus ? 'reed' : 'pluck', midi(mel + 12), b16 * 2.4, .17); }
  else if (st === 'pop') { if (!intro && !brk && k % 8 === 0) N('kick', 110, .16, .7); if (!intro && k % 8 === 4) N('snare', 1900, .16, .34); if (k % 2 === 0) N('hat', 8000, .035, k % 4 === 2 ? .12 : .06); if (k % 2 === 0) N('saw', midi(chord[0] - 24 + (k % 4 === 2 ? 12 : 0)), b16 * 1.7, .24); if (k === 0) for (const c of chord) N('pad', midi(c), b16 * 16, .06); if (chorus && k % 4 === 0) for (const c of chord) N('synth', midi(c + 12), b16 * 2, .05); if (lead) N('synth', midi(mel + 12), b16 * 2.2, .13); if (!lead && k % 4 === 2) N('bell', midi(chord[(n >> 2) % 3] + 12), .3, .05); }
  else if (st === 'rock') { if (!intro) { if ([0, 6, 8].includes(k) || chorus && k === 14) N('kick', 100, .15, .75); if (k % 8 === 4) N('snare', 1700, .2, .5); N(k % 2 === 0 ? 'hat' : 'none', 7000, .05, .11); } if (k % 2 === 0 && !(brk && k > 7)) { N('dist', midi(chord[0] - 12), b16 * (chorus ? 2 : 1.4), .11); N('dist', midi(chord[2] - 12), b16 * (chorus ? 2 : 1.4), .09); } if (k % 2 === 0) N('bass', midi(chord[0] - 24), b16 * 1.8, .42); if (lead && (chorus || sec % 3 === 1)) N('dist', midi(mel), b16 * 3, .1); }
  else if (st === 'clas') { const arp = [0, 2, 1, 2]; if (k % 2 === 0) N('piano', midi(chord[arp[(k >> 1) % 4]] - (k % 8 === 0 ? 12 : 0)), .9, .13); if (k === 0) { N('piano', midi(chord[0] - 24), 2.2, .2); if (sec > 1) for (const c of chord) N('string', midi(c), b16 * 16, .045); } if (on && k % 2 === 0) N(sec % 3 === 2 ? 'string' : 'piano', midi(mel), b16 * 4, .17); }
  else if (st === 'elec') { if (!brk && k % 4 === 0) N('kick', 120, .2, .85); if (k % 4 === 2) N('hat', 9000, .06, .16); if (!intro && k % 8 === 4) N('clap', 1300, .12, .22); if (!intro && [2, 3, 6, 10, 11, 14].includes(k)) N('saw', midi(chord[0] - 24), b16 * .9, .3); const a = (n * 5) % 7; if (h(t.seed + 5, n % 16) < .6) N('synth', midi(deg(a, 2)), b16 * .8, .055 + .04 * Math.sin(n / 40)); if (k === 0 && (sec % 2 || brk)) for (const c of chord) N('pad', midi(c), b16 * 16, .07); }
  else if (st === 'jazz') { if (k % 4 === 0) N('bass', midi((k === 0 ? chord[0] : k === 4 ? chord[1] : k === 8 ? chord[2] : sev) - 24 + (k === 12 ? -1 : 0)), b16 * 3.8, .46); if (k % 4 === 0 || k % 8 === 6) N('ride', 6500, .22, k % 8 === 4 ? .1 : .06, k % 8 === 6 ? b16 * .66 : 0); if (k % 8 === 4) N('hat', 7800, .03, .08); if ([3, 10].includes(k) && h(t.seed, n) < .8) for (const c of [...chord.slice(1), sev]) N('rhodes', midi(c), .5, .06); if (lead && k % 2 === 0) N(sec % 4 === 3 ? 'rhodes' : 'reed', midi(mel + (sec % 4 === 3 ? 12 : 0)), b16 * 2.6, .15, sw); }
  else { if (k === 0) for (const c of [...chord, sev]) N('pad', midi(c), b16 * 16, .05); if (k === 0 || k === 8) N('bass', midi(chord[0] - 24), b16 * 7, .22); if (on && k % 2 === 0) N('rhodes', midi(mel), 1.4, .12); }
  return out;
}

/** Instruments. All of them are short oscillator and noise graphs that end by themselves. */
export class Band {
  constructor(ctx, out, noise, lvl = 1) { this.c = ctx; this.nb = noise; const g = this.in = ctx.createGain(), hp = ctx.createBiquadFilter(), co = ctx.createDynamicsCompressor(), up = ctx.createGain(); hp.type = 'highpass'; hp.frequency.value = 55; co.threshold.value = -20; co.ratio.value = 4; co.attack.value = .004; co.release.value = .16; up.gain.value = 1.5 * lvl; const sh = this.sh = ctx.createWaveShaper(); sh.curve = Float32Array.from({ length: 512 }, (_, i) => Math.tanh((i / 256 - 1) * 9) * .8); const cab = ctx.createBiquadFilter(); cab.type = 'lowpass'; cab.frequency.value = 3200; sh.connect(cab).connect(g); g.connect(hp).connect(co).connect(up).connect(out); }
  env(t, a, d, g, out = this.in) { const q = this.c.createGain(); q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(g, t + a); q.gain.exponentialRampToValueAtTime(.0004, t + Math.max(d, a + .02)); q.connect(out); return q; }
  osc(type, f, t, d, to, det = 0) { const o = this.c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(to); o.start(t); o.stop(t + d + .05); return o; }
  filt(type, f, q, to) { const b = this.c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }
  hit(f, t, d, g, type = 'bandpass', q = 1) { const s = this.c.createBufferSource(); s.buffer = this.nb; s.connect(this.filt(type, f, q, this.env(t, .001, d, g))); s.start(t, h(t * 91) * 1.5); s.stop(t + d + .02); }
  play([i, f, d, g, dl = 0], t) {
    t += dl; switch (i) {
      case 'kick': { const e = this.env(t, .002, d + .06, g), o = this.osc('sine', f * 1.6, t, d + .08, e); o.frequency.exponentialRampToValueAtTime(43, t + .09); break; }
      case 'snare': this.hit(f, t, d, g, 'highpass', .6); this.osc('triangle', 190, t, .1, this.env(t, .001, .1, g * .6)); break;
      case 'clap': this.hit(f, t, d, g); this.hit(f * 1.2, t + .011, d, g * .8); break; case 'hat': this.hit(f, t, d, g, 'highpass'); break; case 'ride': this.hit(f, t, d, g, 'bandpass', 3); break;
      case 'bass': { const e = this.env(t, .006, d, g); this.osc('triangle', f, t, d, e); this.osc('sine', f, t, d, e); break; }
      case 'saw': { const b = this.filt('lowpass', 700, 6, this.env(t, .004, d, g)); b.frequency.setValueAtTime(1500, t); b.frequency.exponentialRampToValueAtTime(240, t + d); this.osc('sawtooth', f, t, d, b); this.osc('sawtooth', f, t, d, b, 9); break; }
      case 'synth': { const b = this.filt('lowpass', 2600, 2, this.env(t, .012, d + .12, g)); this.osc('square', f, t, d + .12, b, -5); this.osc('sawtooth', f, t, d + .12, b, 6); break; }
      case 'pad': { const e = this.env(t, Math.min(.35, d * .3), d + .3, g), b = this.filt('lowpass', 1300, .8, e); for (const q of [-8, 0, 8]) this.osc('sawtooth', f, t, d + .3, b, q); break; }
      case 'string': { const b = this.filt('lowpass', 2100, .7, this.env(t, Math.min(.16, d * .3), d + .25, g)); for (const q of [-6, 5]) this.osc('sawtooth', f, t, d + .25, b, q); break; }
      case 'pluck': { const b = this.filt('lowpass', 3800, 1, this.env(t, .002, d, g)); b.frequency.setValueAtTime(4200, t); b.frequency.exponentialRampToValueAtTime(700, t + d); this.osc('sawtooth', f, t, d, b); this.osc('triangle', f * 2, t, d, b); break; }
      case 'dist': this.osc('sawtooth', f, t, d, this.env(t, .004, d + .03, g, this.sh)); this.osc('sawtooth', f, t, d, this.env(t, .004, d + .03, g, this.sh), 8); break;
      case 'piano': for (const [k, a, m] of [[1, 1, 1], [2, .42, .7], [3, .2, .5], [4.02, .1, .35]]) this.osc('sine', f * k, t, d * m, this.env(t, .003, d * m, g * a)); this.hit(2600, t, .015, g * .12); break;
      case 'rhodes': { const e = this.env(t, .004, d + .4, g); this.osc('sine', f, t, d + .4, e); this.osc('sine', f * 2, t, d, this.env(t, .002, d * .5, g * .3)); this.osc('sine', f * 7, t, .08, this.env(t, .001, .08, g * .12)); break; }
      case 'bell': this.osc('sine', f * 2, t, d, this.env(t, .002, d, g)); break;
      case 'reed': { const b = this.filt('bandpass', Math.min(f * 2.4, 3800), .9, this.env(t, .035, d + .08, g * 1.9)), o = this.osc('sawtooth', f, t, d + .1, b), l = this.c.createOscillator(), lg = this.c.createGain(); l.frequency.value = 5.2; lg.gain.value = f * .008; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + d + .15); break; }
    }
  }
}
/** Station trim: every style leaves the mixer at a similar loudness. */
export const LEVEL = { rumba: .55, pop: .9, rock: .38, clas: 1, elec: .75, jazz: .58, amb: 1 };
