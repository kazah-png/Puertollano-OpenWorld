// Tino, an invented dealer who works from an old van between midnight and four in the morning. He, his van, his goods and his stops are fiction:
// the stops are open ground chosen by the game, away from doors and shops, and mean nothing outside it.
import * as THREE from 'three';
import { Mesher } from './build3d.js';
import { addSegment, removeSet } from './collide.js';
import { vacantLot } from './fictional.js';
import { groundHeight, hash } from './data.js';
export const OPEN = 0, CLOSE = 4, SET = 7700;
/** Rough areas; the exact spot is the nearest free ground with a street beside it. */
export const STOPS = [[905, -640, 'el descampado del cerro', 'the open ground by the hill'], [-1180, 620, 'la explanada del oeste', 'the flat ground to the west'], [1720, -180, 'el solar de la vía de servicio', 'the plot by the service road'], [420, -2320, 'la campa del norte', 'the field to the north'], [2380, 640, 'el rellano de las naves', 'the clearing by the warehouses']];
export const isOpen = h => h >= OPEN && h < CLOSE;
/** The stop of a night. The same day always gives the same place, so loading a game cannot move him or bring a second one. */
export const stopOf = (day, n) => Math.floor(hash(day * 7.31 + 2.7) * n) % n;

export class NightVan {
  constructor(sys) { this.s = sys; this.x = sys.x; this.stops = STOPS.map(([x, z, es, en]) => { const l = vacantLot(sys.x.W, sys.x.city, x, z, 6.6, 3.4); return l && { ...l, es, en }; }).filter(Boolean); this.at = null; this.a = null; }
  get st() { return this.x.G.tino ||= { met: 0, told: 0, visits: 0 }; }
  reset(d) { this.pack(); this.x.G.tino = { met: 0, told: 0, visits: 0, ...(d || {}) }; }
  open() { return isOpen(this.x.G.hour); }
  /** Night the clock belongs to: hours 0 to 4 are those of the day that has just begun. */
  place() { return this.stops.length ? this.stops[stopOf(this.x.G.day, this.stops.length)] : null; }
  build() {
    const m = new Mesher(), B = '#3d5a57', D = '#2f4442', K = '#1a1c1e', W = '#d8d2c0', M = '#8f9698'; // Local axes: +z the side with the hatch, +x the front.
    m.box(B, -.55, 1.5, -.98, 4.1, 2.05, .05).box(B, -2.58, 1.5, 0, .05, 2.05, 1.96).box(D, -.55, 2.55, 0, 4.16, .07, 2.02).box(B, -.55, .62, .98, 4.1, .36, .05).box(B, -2.32, 1.62, .98, .5, 1.7, .05).box(B, 1.2, 1.62, .98, .6, 1.7, .05).box(B, -.55, 2.38, .98, 4.1, .28, .05).box(K, -.55, .42, 0, 4.1, .1, 1.9);
    m.box(B, 1.5, 1.5, 0, .05, 2.05, 1.96); m.quad(B, [1.52, .45, .97], [2.95, .45, .97], [2.95, 1.25, .97], [1.52, 1.25, .97]).quad(B, [2.95, .45, -.97], [1.52, .45, -.97], [1.52, 1.25, -.97], [2.95, 1.25, -.97]).quad(D, [2.95, .45, -.97], [2.95, .45, .97], [2.95, 1.25, .97], [2.95, 1.25, -.97]).quad(D, [2.95, 1.25, -.97], [2.95, 1.25, .97], [2.35, 1.32, .97], [2.35, 1.32, -.97]).quad('#1d2a30', [2.35, 1.32, -.93], [2.35, 1.32, .93], [1.75, 2.28, .86], [1.75, 2.28, -.86]).quad(D, [1.75, 2.28, -.9], [1.75, 2.28, .9], [1.5, 2.34, .9], [1.5, 2.34, -.9]); for (const s of [-1, 1]) m.quad('#1d2a30', [1.55, 1.3, s * .96], [2.3, 1.3, s * .96], [1.76, 2.22, s * .9], [1.55, 2.26, s * .9]).ball('#e9e6da', 2.95, .9, s * .68, .13, 1, .35, 1, 12).box('#c9541d', 2.94, .68, s * .7, .04, .08, .16).box('#a3261c', -2.61, .9, s * .8, .03, .24, .12); m.box(M, 3, .52, 0, .1, .16, 1.9).box(M, -2.66, .5, 0, .1, .16, 1.9).box(W, 3.05, .66, 0, .02, .12, .5);
    for (const x of [-1.75, 2.1]) for (const s of [-1, 1]) m.cyl(K, x, .34, s * .8 - .11, .34, .34, .22, 20, Math.PI / 2).cyl(M, x, .34, s * .8 + (s > 0 ? .1 : -.13), .17, .17, .04, 14, Math.PI / 2);
    // Hatch lifted as an awning, counter, and shelves with goods.
    m.quad(D, [-2.05, 2.24, 1], [.88, 2.24, 1], [.88, 2.5, 2.1], [-2.05, 2.5, 2.1]); for (const x of [-2, .84]) m.bar(M, [x, 1.5, 1.02], [x, 2.44, 1.86], .014, 5); m.box('#7a5a3a', -.58, .86, 1.16, 2.96, .05, .46).box('#5a4028', -.58, .74, 1.02, 2.96, .2, .05); for (const y of [1.15, 1.6, 2.02]) { m.box('#6b4e32', -.58, y, -.74, 2.9, .035, .36); for (let i = 0; i < 9; i++) { const h = .1 + hash(i * 3.1 + y * 7) * .2; m.box(['#4a5a3c', '#7a3b2a', '#c0a060', '#33424e', '#8a8a82', '#5b3a24'][Math.floor(hash(i * 5.7 + y) * 6)], -1.86 + i * .32, y + .02 + h / 2, -.72, .2, h, .2); } }
    for (const [x, c] of [[-1.6, '#b08a4a'], [-.9, '#4a5a3c'], [.2, '#8a8a82']]) m.box(c, x, .95, 1.14, .34, .13, .24); m.cyl('#c9541d', .62, .89, 1.12, .07, .07, .17, 12); const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .1, side: THREE.DoubleSide }), body = new THREE.Mesh(m.build(), mat); body.castShadow = body.receiveShadow = true;
    const g2 = new Mesher(), warm = [2.4, 1.7, .85]; g2.box(warm, -.58, 2.3, .5, 2.6, .03, .05); for (let i = 0; i < 9; i++) g2.ball([[2.2, 1.5, .6], [2.2, .7, .4], [.8, 1.8, 1]][i % 3], -2 + i * .36, 2.42 - Math.sin(i / 8 * Math.PI) * .1, 2.12, .035); const glow = new THREE.Mesh(g2.build(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
    const c = document.createElement('canvas'); c.width = 1024; c.height = 176; const q = c.getContext('2d'); q.fillStyle = '#1b2624'; q.fillRect(0, 0, 1024, 176); q.fillStyle = '#f0c868'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '800 92px "Saira Condensed", sans-serif'; q.fillText('TINO · CACHARROS', 512, 74); q.fillStyle = '#d9d3c2'; q.font = '600 34px Saira, sans-serif'; q.fillText('PERSONAJE Y LUGAR FICTICIOS', 512, 144); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.7, .46), new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .35, roughness: .8 })); sign.position.set(-.58, 2.86, .9);
    const g = new THREE.Group(); g.name = 'tino'; g.add(body, glow, sign, new THREE.Mesh(new Mesher().bar(M, [-1.7, 2.58, .9], [-1.7, 2.68, .9], .02, 5).bar(M, [.5, 2.58, .9], [.5, 2.68, .9], .02, 5).build(), mat)); return g;
  }
  /** Puts the van on its spot. There is one mesh and one man, whatever the clock or the save does. */
  unpack(p) {
    if (this.at === p) return; this.pack(); const G = this.g ||= this.build(); G.position.set(p.x, p.y, p.z); G.rotation.y = p.yaw; this.x.scene.add(G); const c = Math.cos(p.yaw), s = Math.sin(p.yaw), P = (a, b) => [p.x + a * c + b * s, p.z - a * s + b * c], K = [[-2.6, -1], [3, -1], [3, 1.35], [-2.6, 1.35]].map(q => P(...q)); K.forEach((a, i) => { const b = K[(i + 1) % 4]; addSegment(...a, ...b, p.y - 2, p.y + 2.6, SET); }); const [ax, az] = P(-.2, 2.05); this.front = { x: ax, z: az }; const [bx, bz] = P(1.25, 1.75); this.a = this.s.actor(bx, bz, p.yaw + .25, 7700, { tino: 1, hips: 1, L: this.s.tinoLook() }); this.a.y = groundHeight(bx, bz); this.at = p; this.light = { x: P(-.5, 2)[0], z: P(-.5, 2)[1], y: p.y + 2.3, h: 2.3, c: [1, .74, .42], i: 24, r: 11 };
  }
  pack() { if (this.g) this.g.removeFromParent(); removeSet(SET); if (this.a) this.s.actors = this.s.actors.filter(a => a !== this.a); this.a = this.at = this.light = null; }
  tick(dt) {
    const G = this.x.G, P = this.x.P, p = this.place(); if (!p) return; if (this.pend && !this.x.talking?.()) { this.pend = 0; if (this.open() && this.front && Math.hypot(this.front.x - P.x, this.front.z - P.z) < 3) this.s.shopSheet(this.shop(), 'equip'); } if (this.open()) { if (this.at !== p) this.unpack(p); if (this.a && !this.s.actors.includes(this.a)) this.s.actors.push(this.a); if (this.light) this.light.i = 23 + Math.sin(G.time * 11) * .7;
      if (this.st.told !== G.day && G.hour >= .05) { this.st.told = G.day; if (!this.st.sent || this.st.visits || G.day % 3 === 0) { const old = this.st.sent; this.st.sent = 1; this.s.msg('Tino', old ? `Esta noche paro en ${p.es}. Hasta las cuatro.` : `Me han dado tu número. Vendo cacharros desde la furgoneta, de doce a cuatro. Esta noche paro en ${p.es}.`, old ? `Tonight I am at ${p.en}. Until four.` : `Somebody gave me your number. I sell odds and ends from my van, from twelve to four. Tonight I am at ${p.en}.`, { at: [Math.round(this.front.x), Math.round(this.front.z)], until: G.day, name: 'La furgoneta de Tino' }); } }
    } else if (this.at) { const d = Math.hypot(this.at.x - P.x, this.at.z - P.z); this.gone = (this.gone || 0) + dt; if (this.light) this.light = null; if (d > 40 && !this.x.crowd().visible(this.at.x, this.at.y + 1.2, this.at.z) || this.gone > 45 || G.room) { this.pack(); this.gone = 0; } }
  }
  /** The counter. After four there is nothing to buy, even if the player was already standing there. */
  prompt(hit) {
    if (!this.at || !this.front || Math.hypot(this.front.x - this.x.P.x, this.front.z - this.x.P.z) > 2) return false; const L = (a, b) => this.s.L(a, b); if (!this.open()) { this.x.offer(L('Tino ha cerrado. Vuelve a medianoche', 'Tino has closed. Come back at midnight')); hit(); return true; }
    this.x.offer(L('Mirar lo que trae Tino', 'See what Tino brings')); if (hit()) { const first = !this.st.met; this.st.met = 1; this.st.visits++; if (!first) this.s.shopSheet(this.shop(), 'equip'); else { this.pend = 1; this.x.say([{ who: 'Tino', es: 'No te conozco, no me conoces, y así vamos bien. Mira sin prisa: a las cuatro bajo la chapa.', en: 'I do not know you, you do not know me, and that suits us both. Take your time: at four I pull the shutter.' }]); } } return true;
  }
  shop() { return this.D ||= { t: 'fict', kind: 'equip', name: 'La furgoneta de Tino (ficticia)', src: 'fictional:furgoneta', o: OPEN, c: CLOSE, seed: 6, live: () => this.open() }; }
  snapshot() { return { ...this.st }; }
}
