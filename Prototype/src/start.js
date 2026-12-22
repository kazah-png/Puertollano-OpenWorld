// New-game start points and the short tutorial.
const L2 = (o, a, b) => o.lang === 'es' ? a : b;
export const STARTS = [
  { id: 'paseo', es: 'Paseo de San Gregorio', en: 'Paseo de San Gregorio', des: 'Recomendado para empezar. Junto a la Fuente Agria, con tu coche aparcado al lado y el abuelo esperándote.', den: 'Best place to begin. By the Fuente Agria, with your car parked close by and your grandfather waiting.', at: [-19, -46, .52], car: [-55, -40] },
  { id: 'piso', es: 'Un piso de alquiler', en: 'A rented flat', des: 'Te despiertas en casa. La primera semana está pagada y hay sitio para tus muebles.', den: 'You wake up at home. The first week is paid and there is room for your furniture.', home: 1 },
  { id: 'estacion', es: 'Estación de Puertollano', en: 'Puertollano station', des: 'Recién bajada del tren, con la mochila y el Paseo a cinco minutos.', den: 'Just off the train, with a backpack and the Paseo five minutes away.', at: [-392, -390, 2.2] },
  { id: 'centro', es: 'Plaza de la Constitución', en: 'Plaza de la Constitución', des: 'El centro administrativo: Ayuntamiento, museo, iglesia y calles estrechas.', den: 'The administrative centre: town hall, museum, church and narrow streets.', at: [-318, 104, 2.6] },
  { id: 'pau', es: 'El PAU', en: 'The PAU district', des: 'El barrio nuevo, avenidas anchas y la salida hacia la carretera.', den: 'The new district, wide avenues and the way out to the main road.', at: [60, -1930, .4] },
  { id: 'arga', es: 'Argamasilla de Calatrava', en: 'Argamasilla de Calatrava', des: 'El pueblo vecino, a poco más de cinco kilómetros por carretera.', den: 'The neighbouring town, just over five kilometres by road.', at: [2478, -4316, 1.1] }
];
/** Fills the start screen. go(start, tutorial) begins the game. */
export function startScreen(root, map, W, opt, go, back) {
  const L = (a, b) => L2(opt, a, b), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }; root.innerHTML = ''; root.append(el('h2', '', L('¿Dónde empiezas?', 'Where do you start?'))); let tut = opt.tut !== false, sel = STARTS[0]; const g = el('div', 'cards');
  for (const s of STARTS) { const b = el('button', 'cardb'), cv = el('canvas'); cv.width = 520; cv.height = 230; const h = s.home ? W.homes[homeFor(W)] : null, x = h ? h.x : s.at[0], z = h ? h.z : s.at[1], c = cv.getContext('2d'); c.fillStyle = '#d8d0bd'; c.fillRect(0, 0, 520, 230); map.draw(c, x, z, .85, 520, 230, true); c.beginPath(); c.arc(260, 115, 15, 0, 7); c.fillStyle = '#14171a'; c.fill(); c.beginPath(); c.arc(260, 115, 10, 0, 7); c.fillStyle = '#f3b43f'; c.fill(); b.append(cv, el('b', '', L(s.es, s.en)), el('span', '', L(s.des, s.den))); b.onclick = () => go(s, tut); b.onfocus = b.onmouseenter = () => { sel = s; }; g.append(b); }
  root.append(g); const f = el('div', 'sf'), lb = el('label'), ck = el('input'); ck.type = 'checkbox'; ck.checked = tut; ck.onchange = () => { tut = ck.checked; }; lb.append(ck, L('Guía de dos minutos al empezar (se puede saltar)', 'Two-minute guide at the start (can be skipped)')); const bk = el('button', '', L('Volver', 'Back')); bk.onclick = back; f.append(lb, bk); root.append(f); g.firstChild.focus();
}
/** The starter flat: a small home in a real block, always the same one. */
export const homeFor = W => { const i = W.homes.findIndex(h => h.type === 'flat1'); return i < 0 ? 0 : i; };

const STEPS = [
  { es: 'Mueve el ratón para mirar alrededor.', en: 'Move the mouse to look around.', k: 'Ratón', ok: s => s.look > 1.6 },
  { es: 'Camina hasta el punto que quieras.', en: 'Walk anywhere you like.', k: 'WASD', ok: s => s.walk > 9 },
  { es: 'Corre un poco. La barra clara es tu resistencia.', en: 'Run a little. The pale bar is your stamina.', k: 'Mayús', ok: s => s.run > 12 },
  { es: 'Saca el móvil y guárdalo con la misma tecla. Dentro están el mapa, la mochila y todo lo demás.', en: 'Take out your phone and put it away with the same key. The map, your backpack and the rest are inside.', k: 'Tab', ok: s => s.inv },
  { es: 'Mira el mapa: la leyenda filtra los iconos y un clic marca destino.', en: 'Look at the map: the legend filters icons and a click sets a destination.', k: 'M', ok: s => s.map },
  { es: 'Sube a tu coche. Está marcado en azul en el minimapa.', en: 'Get into your car. It is marked blue on the minimap.', k: 'F', ok: s => s.car },
  { es: 'Conduce unos metros. Espacio es el freno de mano.', en: 'Drive a short way. Space is the handbrake.', k: 'WASD', ok: s => s.drive > 80 },
  { es: 'Pon la radio y cambia de emisora con coma y punto.', en: 'Turn on the radio and change station with comma and full stop.', k: 'R  ,  .', ok: s => s.radio }
];
export class Tutorial {
  constructor(h) { this.h = h; this.i = -1; }
  start() { this.i = 0; this.s = { look: 0, walk: 0, run: 0, drive: 0 }; this.show(); }
  get on() { return this.i >= 0; }
  stop(done) { this.i = -1; this.h.el.style.display = 'none'; this.h.done(done); }
  show() { const e = this.h.el, q = STEPS[this.i], en = this.h.opt.lang === 'en'; e.style.display = 'block'; e.innerHTML = ''; const k = document.createElement('kbd'), p = document.createElement('p'), s = document.createElement('small'); k.textContent = en ? q.k.replace('Ratón', 'Mouse').replace('Mayús', 'Shift') : q.k; p.textContent = en ? q.en : q.es; s.textContent = `${this.i + 1}/${STEPS.length} · ${en ? 'K: skip the guide' : 'K: saltar la guía'}`; e.append(k, p, s); }
  mark(k) { if (this.on) this.s[k] = 1; }
  tick(dt, P, cs) { if (!this.on) return; const s = this.s; s.look += Math.min(.2, Math.abs(cs.yaw - (this.py ?? cs.yaw)) + Math.abs(cs.pitch - (this.pp ?? cs.pitch))); this.py = cs.yaw; this.pp = cs.pitch; if (P.car) { s.car = 1; s.drive += Math.abs(P.car.vx) * dt; } else { s.walk += P.v * dt; if (P.v > 4) s.run += P.v * dt; } if (STEPS[this.i].ok(s)) { this.h.step(); if (++this.i >= STEPS.length) this.stop(true); else this.show(); } }
}
