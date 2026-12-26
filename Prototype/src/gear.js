// Fictional defence gear: one handgun and a few close-range objects. Everything is a game abstraction: damage, wear and handling are numbers tuned
// for play, nobody bleeds or dies, and the models are plain toys with no working detail.
import * as THREE from 'three';
import { clamp, wrapPi } from './data.js';
import { clearRay } from './collide.js';
import { ITEMS } from './economy.js';
import { itemGeo } from './items3d.js';

/** dmg: out of 100 health. reach or range in metres. rate and reload in seconds. wear: condition lost per use, out of 100. */
export const WEAPONS = {
  pistola: { kind: 'gun', dmg: 36, range: 34, rate: .3, reload: 1.7, mag: 12, wear: .35, draw: .45, spread: .03 },
  machete: { kind: 'melee', dmg: 42, reach: 1.9, rate: .85, wear: .7, draw: .4, swing: 'slash' },
  cuchillo: { kind: 'melee', dmg: 32, reach: 1.55, rate: .6, wear: .6, draw: .3, swing: 'stab' },
  navaja: { kind: 'melee', dmg: 26, reach: 1.45, rate: .5, wear: .5, draw: .35, swing: 'stab' },
  puno: { kind: 'melee', dmg: 22, reach: 1.3, rate: .45, wear: .3, draw: .25, swing: 'punch' },
  palo: { kind: 'melee', dmg: 28, reach: 2.0, rate: .8, wear: .9, draw: .35, swing: 'slash' },
  fists: { kind: 'melee', dmg: 11, reach: 1.25, rate: .42, wear: 0, draw: 0, swing: 'punch' }
};
export const AMMO = 'balas';
/** Damage after wear: a neglected object keeps at least 55 % of its effect. */
export const damage = (id, cond = 100) => Math.round(WEAPONS[id].dmg * (.55 + .45 * clamp(cond, 0, 100) / 100));
/** Chance that a very worn handgun does nothing when used. */
export const misfire = cond => cond >= 30 ? 0 : (30 - Math.max(0, cond)) / 30 * .35;
/** How many rounds a reload moves from the bag to the gun. */
export const reloadAmount = (mag, loaded, bag) => Math.max(0, Math.min(mag - loaded, bag));
/** Reads the saved state, whatever version it comes from. Unknown entries are dropped and nothing is counted twice. */
export function gearFrom(d, inv = {}) { const g = { cond: {}, mag: 0, equip: null }; for (const id in WEAPONS) if (id !== 'fists' && inv[id]) g.cond[id] = clamp(Number.isFinite(d?.cond?.[id]) ? d.cond[id] : 100, 0, 100); g.mag = inv.pistola ? clamp(Math.round(d?.mag || 0), 0, WEAPONS.pistola.mag) : 0; if (WEAPONS[d?.equip] && inv[d.equip]) g.equip = d.equip; return g; }

const HOLDS = { pistola: [[1.45, 0, 0], [0, -.09, .035]], machete: [[1.2, 0, 0], [0, -.075, .03]], cuchillo: [[1.2, 0, 0], [0, -.075, .03]], navaja: [[1.2, 0, 0], [0, -.075, .03]], puno: [[0, 0, 0], [0, -.06, .03]], palo: [[1.1, 0, 0], [0, -.075, .03]] };
export const gearMixin = {
  setupGear() { this.gm = new THREE.Mesh(itemGeo('pistola'), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .35 })); this.gm.matrixAutoUpdate = false; this.gm.castShadow = true; this.gm.visible = false; this.gm.frustumCulled = false; this.x.scene.add(this.gm); this.out = null; this.gt = 0; this.cd = 0; this.act_ = null; },
  resetGear(d) { const G = this.x.G; G.gear = gearFrom(d, G.inv); G.equip = G.gear.equip; this.out = null; this.act_ = null; this.cd = 0; if (this.gm) this.gm.visible = false; },
  gearSnapshot() { const g = this.x.G.gear || gearFrom(null); return { cond: g.cond, mag: g.mag, equip: this.x.G.equip || null }; },
  /** Used by the police: is this object in the player's hand? */
  drawn(k) { return this.out === k; },
  gearOk() { const { G, P } = this.x; return !P.car && !G.room && !G.duty && !this.cuff && !this.jail && !P.tumble && !this.ride && !this.show_; },
  equip(id) { const G = this.x.G; if (!WEAPONS[id] || !G.inv[id]) return; G.equip = G.equip === id && this.out !== id ? id : id; G.gear.cond[id] ??= 100; if (this.gearOk() && this.out !== id) this.drawGear(id); else this.x.toast(this.n(id), this.L('Lista. Sácala en la calle con la tecla de equipo.', 'Ready. Draw it in the street with the gear key.')); },
  unequip() { this.holster(); this.x.G.equip = null; },
  drawGear(id) { this.out = id; this.x.G.bagT = 0; this.act_ = { k: 'draw', t: 0, len: WEAPONS[id].draw || .3 }; this.x.audio.item?.('bag'); this.x.audio.ui('step'); this.alarm(id); },
  holster() { if (!this.out) return; this.out = null; this.act_ = { k: 'stow', t: 0, len: .3 }; this.x.audio.item?.('bag'); },
  toggleGear() { const G = this.x.G; if (this.out) return this.holster(); if (!this.gearOk()) return this.x.audio.ui('bad'); if (!G.equip || !G.inv[G.equip]) G.equip = Object.keys(WEAPONS).find(k => G.inv[k]) || null; if (!G.equip) return this.x.toast(this.L('No llevas equipo de defensa', 'You carry no defence gear'), this.L('Lo vende «El Cobertizo de Tino», una tienda inventada.', 'It is sold at “Tino’s Shed”, an invented shop.')); this.drawGear(G.equip); },
  /** People close by step back when they see it, and an officer who sees it has something to say. */
  alarm(id) { const { P } = this.x; for (const p of this.x.crowd().list) { const d = Math.hypot(p.x - P.x, p.z - P.z); if (p.cop5 || p.kid && d > 14 || d > (id === 'pistola' ? 13 : 8) || Math.random() > .75) continue; p.flee = 1.5 + Math.random() * 2; p.fx = (p.x - P.x) / (d || 1); p.fz = (p.z - P.z) / (d || 1); } if (this.witnessed()) this.offence('brandish'); },
  G_() { const a = this.ammo(); return `${a.mag}/${a.bag}/${Math.round(this.x.G.gear.cond[this.out] ?? 100)}`; },
  ammo() { const G = this.x.G; return { mag: G.gear?.mag || 0, bag: G.inv[AMMO] || 0 }; },
  reload() { const G = this.x.G, W = WEAPONS.pistola, n = reloadAmount(W.mag, G.gear.mag, G.inv[AMMO] || 0); if (this.act_ || !n) { if (!n) this.x.audio.ui('bad'); return; } this.act_ = { k: 'reload', t: 0, len: W.reload, fn: () => { const n = reloadAmount(W.mag, G.gear.mag, G.inv[AMMO] || 0); G.gear.mag += n; if ((G.inv[AMMO] -= n) <= 0) delete G.inv[AMMO]; this.x.audio.ui('step'); } }; this.x.audio.burst(1800, .1, .25, 2); },
  /** Main action with whatever is in the hand. */
  strike() {
    const G = this.x.G, id = this.out, W = WEAPONS[id]; if (!W || this.act_ || this.cd > 0) return; const c = G.gear.cond[id] ?? 100; this.cd = W.rate;
    if (W.kind === 'gun') { if (G.gear.mag <= 0) { this.x.audio.burst(2600, .05, .12, 2); if (G.inv[AMMO]) this.reload(); else this.x.toast(this.L('Sin munición', 'Out of ammunition'), '', true); return; } if (Math.random() < misfire(c)) { this.x.audio.burst(2200, .05, .15, 2); return this.x.toast(this.L('No responde: necesita mantenimiento', 'It does not respond: it needs maintenance'), '', true); } G.gear.mag--; this.act_ = { k: 'recoil', t: 0, len: .16 }; this.x.cs.shake = Math.max(this.x.cs.shake, .16); this.x.audio.burst(220, .22, .8, 1); this.x.audio.burst(1500, .12, .5, 1); this.shoot(W, damage(id, c)); this.offence('shot'); }
    else { this.act_ = { k: W.swing, t: 0, len: W.rate * .8, hit: W.rate * .35, fn2: () => this.sweep(W, damage(id, c) * this.fit.effects().melee) }; this.x.audio.burst(700, .12, .18, 1); }
    G.gear.cond[id] = Math.max(0, c - W.wear);
  },
  /** People and foes that can be reached. */
  *bodies() { for (const f of this.foes) if (f.hp > 0) yield [f, 'foe']; for (const a of this.actors) if (!(a.down > 0)) yield [a, 'actor']; for (const p of this.x.crowd().list) if (!(p.down > 0)) yield [p, 'ped']; },
  shoot(W, dmg) { const { P } = this.x, c = this.x.cam(), d = c.getWorldDirection(new THREE.Vector3()), o = c.position, A = this.muzzle(); let best = null, bd = W.range; for (const [t, k] of this.bodies()) { const v = new THREE.Vector3(t.x, t.y + 1.1, t.z).sub(o), s = v.dot(d); if (s < 1) continue; const q = v.clone().addScaledVector(d, -s).length(), D = Math.hypot(t.x - P.x, t.z - P.z); if (q < .45 + D * W.spread * .4 && D < bd && clearRay(P.x, P.y + 1.3, P.z, t.x, t.y + 1.2, t.z) > .97) { bd = D; best = [t, k]; } } const B = best ? new THREE.Vector3(best[0].x, best[0].y + 1.15, best[0].z) : o.clone().addScaledVector(d, W.range); this.tracer(A, B); if (best) this.wound(...best, dmg, 'gun'); for (const p of this.x.crowd().list) { const D = Math.hypot(p.x - P.x, p.z - P.z); if (D < 45 && !(p.down > 0)) { p.flee = 3 + Math.random() * 3; p.fx = (p.x - P.x) / (D || 1); p.fz = (p.z - P.z) / (D || 1); } } },
  muzzle() { const { P } = this.x; return new THREE.Vector3(P.x + Math.cos(P.yaw) * -.2 + Math.sin(P.yaw) * .75, P.y + 1.4, P.z + Math.sin(P.yaw) * .2 + Math.cos(P.yaw) * .75); },
  tracer(a, b) { const m = this.trace ||= (() => { const o = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, 1, 4).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 1.1), transparent: true, opacity: .7 })); o.life = 0; this.x.scene.add(o); return o; })(); m.position.copy(a).lerp(b, .5); m.scale.set(1, 1, a.distanceTo(b)); m.lookAt(b); m.life = .05; m.visible = true; },
  sweep(W, dmg) { const { P } = this.x; let b = null, bd = W.reach; for (const [t, k] of this.bodies()) { const dx = t.x - P.x, dz = t.z - P.z, d = Math.hypot(dx, dz); if (d < bd && Math.abs(wrapPi(Math.atan2(dx, dz) - P.yaw)) < 1.05 && Math.abs(t.y - P.y) < 1.4) { bd = d; b = [t, k]; } } if (b) { this.wound(...b, dmg, 'melee'); this.x.audio.burst(180, .12, .6, 1); } },
  /** What a hit does: foes lose points, bystanders fall over, get up later and run. No wounds are shown. */
  wound(t, k, dmg, how) {
    const { P } = this.x, d = Math.hypot(t.x - P.x, t.z - P.z) || 1; if (k === 'foe') { t.hp -= dmg / 34; t.stag = .4; t.on = 1; if (t.hp <= .02) { t.hp = 0; t.down = 1e9; t.v = 0; } return; }
    t.hpk = (t.hpk ?? 100) - dmg; const cop = t.cop || t.cop5; if (cop) this.offence('hitPolice', true); else if (how === 'melee') this.offence(t.hpk > 0 && dmg < 25 ? 'brawl' : 'assault'); if (t.hpk <= 0 || how === 'gun') { t.down = 14 + Math.random() * 8; t.kx = (t.x - P.x) / d * 2.2; t.kz = (t.z - P.z) / d * 2.2; t.hpk = 60; if (k === 'actor') t.kx = t.kz = 0; } else if (k === 'ped') { t.flee = 5; t.fx = (t.x - P.x) / d; t.fz = (t.z - P.z) / d; }
  },
  gearTick(dt) {
    const { G, P, press } = this.x; this.cd = Math.max(0, this.cd - dt); if (this.trace?.life > 0 && (this.trace.life -= dt) <= 0) this.trace.visible = false; if (this.out && (!G.inv[this.out] || !this.gearOk())) { this.out = null; this.act_ = null; }
    if (press.KeyQ) { press.KeyQ = 0; this.toggleGear(); } if (this.out === 'pistola' && press.KeyR) { press.KeyR = 0; this.reload(); }
    const A = this.act_; if (A) { A.t += dt; if (A.fn2 && A.t > A.hit) { const f = A.fn2; A.fn2 = null; f(); } if (A.t >= A.len) { this.act_ = null; A.fn?.(); } }
    if (this.out && press.Click && !G.lens && !this.sheet.open_ && (this.out !== 'pistola' || this.x.key.aim)) { press.Click = 0; this.strike(); }
    if (this.out && (this.seenT = (this.seenT || 6) - dt) < 0) { this.seenT = 6; if (this.patrol.sees() || this.units.some(u => Math.hypot(u.x - P.x, u.z - P.z) < 30)) this.offence('brandish', true); }
  },
  /** Arm pose of the player while carrying, aiming, swinging or reloading. */
  gearPose() { const A = this.act_, k = A ? clamp(A.t / A.len, 0, 1) : 0, o = this.out; if (!o && !A) return null; if (A?.k === 'draw') return { armed: k * .6, gun: o === 'pistola' }; if (A?.k === 'stow') return { armed: (1 - k) * .6 }; if (!o) return null; if (A?.k === 'reload') return { reloading: k }; if (A && ['slash', 'stab', 'punch'].includes(A.k)) return { swing: k, sk: A.k }; if (o === 'pistola' && this.x.key.aim) return { aim: 1, recoil: A?.k === 'recoil' ? 1 - k : 0 }; return { armed: .6, gun: o === 'pistola' }; },
  /** Called right after the player has been added to the draw list, so the hand joint is the player's. */
  drawGearMesh(hand, first) { const o = this.out, m = this.gm; if (!o || first) { m.visible = false; return; } m.geometry = itemGeo(o); const h = HOLDS[o]; if (!h.m) h.m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...h[0])).setPosition(...h[1]); m.matrix.copy(hand).multiply(h.m); m.visible = true; },
  gearSheet() {
    const G = this.x.G, L = (a, b) => this.L(a, b), own = Object.keys(WEAPONS).filter(k => G.inv[k]); return this.sheet.open(() => ({ title: L('Equipo de defensa', 'Defence gear'), sub: L('Objetos inventados para el juego.', 'Objects invented for the game.'), rows: own.length ? own.map(k => ({ t: this.n(k), d: `${L('Estado', 'Condition')} ${Math.round(G.gear.cond[k] ?? 100)} % · ${L('efecto', 'effect')} ${damage(k, G.gear.cond[k])}${k === 'pistola' ? ` · ${G.gear.mag}/${WEAPONS.pistola.mag} + ${G.inv[AMMO] || 0}` : ''}`, btn: [{ t: G.equip === k ? L('Elegida', 'Chosen') : L('Elegir', 'Choose'), main: G.equip === k, fn: () => { G.equip = k; G.gear.cond[k] ??= 100; } }] })) : [{ t: L('No llevas nada', 'You carry nothing') }], side: [{ p: L(`Se saca y se guarda con ${this.x.keyFor('KeyQ')}.`, `Draw and put away with ${this.x.keyFor('KeyQ')}.`) }, { p: L('El kit de mantenimiento la deja al 100 %.', 'The maintenance kit brings it back to 100 %.') }] }));
  },
  maintain() { const G = this.x.G, L = (a, b) => this.L(a, b), w = Object.keys(G.gear.cond).filter(k => G.inv[k]).sort((a, b) => G.gear.cond[a] - G.gear.cond[b])[0]; if (!w || G.gear.cond[w] > 99.95) return this.x.toast(L('Todo está en buen estado', 'Everything is in good shape')); G.gear.cond[w] = 100; if (--G.inv.kit_equipo <= 0) delete G.inv.kit_equipo; this.x.toast(this.n(w), L('Como nueva', 'Good as new')); this.x.audio.ui('ok'); }
};
export const isWeapon = id => !!WEAPONS[id] && id !== 'fists';
