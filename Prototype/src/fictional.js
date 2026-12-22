// Invented places. They never occupy a real building: each one is a free-standing structure on open public ground, with a plate that says so.
import * as THREE from 'three';
import { Mesher } from './build3d.js';
import { addSegment } from './collide.js';
import { groundHeight, nearestEdge } from './data.js';

/** Closest open spot to (x, z) for a w x d structure: no building, street or wall in the way, and a street within reach of the door. */
export function vacantLot(W, city, x, z, w, d) {
  const R = Math.hypot(w, d) / 2 + 2.5;
  for (let r = 0; r < 260; r += 4) for (let a = 0; a < Math.max(1, r * .8); a++) {
    const t = a / Math.max(1, r * .8) * 6.2832, px = x + Math.cos(t) * r, pz = z + Math.sin(t) * r, n = nearestEdge(px, pz, null, 1); if (!n || n.d < n.e.w / 2 + n.e.sw + R * .8 || n.d > 45) continue;
    let ok = true, lo = 1e9, hi = -1e9; for (let i = 0; i < 16 && ok; i++) for (const q of [R, R * .55, 0]) { const ax = px + Math.cos(i * .3927) * q, az = pz + Math.sin(i * .3927) * q, h = groundHeight(ax, az); lo = Math.min(lo, h); hi = Math.max(hi, h); if (city.at(ax, az)) ok = false; } if (!ok || hi - lo > 1.1) continue;
    const e = n.e; let k = 0; while (k < e.cum.length - 2 && e.cum[k + 1] < n.s) k++; const u = (n.s - e.cum[k]) / (e.cum[k + 1] - e.cum[k] || 1), ex = e.pts[2 * k] + (e.pts[2 * k + 2] - e.pts[2 * k]) * u, ez = e.pts[2 * k + 1] + (e.pts[2 * k + 3] - e.pts[2 * k + 1]) * u; return { x: px, z: pz, y: hi, yaw: Math.atan2(ex - px, ez - pz) };
  }
  return null;
}
function board(text, w, h, bg, fg, font = '800 78px "Saira Condensed", sans-serif') { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = text.split('\n'); L.forEach((s, i) => { let z = parseInt(font.match(/(\d+)px/)[1]); do g.font = font.replace(/\d+px/, z + 'px'); while (g.measureText(s).width > 980 && --z > 20); g.fillText(s, 512, c.height * (i + .5) / L.length); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .05 })); }

/** kind 'caseta': fairground bar tent. kind 'module': prefabricated site office. Returns { group, door, sign }. */
export function pavilion(W, city, scene, kind, name, x, z) {
  const tent = kind === 'caseta', w = tent ? 11 : 9.6, d = tent ? 8 : 4.8, h = tent ? 3 : 2.9, L = vacantLot(W, city, x, z, w, d) || { x, z, y: groundHeight(x, z), yaw: 0 }, m = new Mesher(), hw = w / 2, hd = d / 2;
  m.box('#8f897d', 0, -.45, 0, w + .6, 1.1, d + .6);
  if (tent) {
    for (let i = 0; i < 22; i++) { const c = i % 2 ? '#e9e3d4' : '#a4351f', q = -hw + (i + .5) * w / 22; m.box(c, q, h / 2 + .1, -hd, w / 22, h, .08); if (Math.abs(q) > 1.1) m.box(c, q, h / 2 + .1, hd, w / 22, h, .08); m.quad(c, [q - w / 44, h + .1, hd + .5], [q + w / 44, h + .1, hd + .5], [q + w / 44, h + 1.9, 0], [q - w / 44, h + 1.9, 0]).quad(c, [q + w / 44, h + .1, -hd - .5], [q - w / 44, h + .1, -hd - .5], [q - w / 44, h + 1.9, 0], [q + w / 44, h + 1.9, 0]).box(c, q, h - .12, hd + .5, w / 22, .42, .03).box(c, q, h - .12, -hd - .5, w / 22, .42, .03); }
    for (const s of [-1, 1]) { for (let i = 0; i < 16; i++) m.box(i % 2 ? '#e9e3d4' : '#a4351f', s * hw, h / 2 + .1, -hd + (i + .5) * d / 16, .08, h, d / 16); m.quad('#e9e3d4', [s * hw, h + .1, -hd - .5], [s * hw, h + .1, hd + .5], [s * hw, h + 1.9, 0], [s * hw, h + 1.9, 0]); }
    for (let i = 0; i < 12; i++) m.ball(['#f3b43f', '#f3e6c0', '#d6472c'][i % 3], -hw + .5 + i * (w - 1) / 11, h + .35 + Math.sin(i / 11 * Math.PI) * -.25, hd + .62, .07); m.box('#3a2a1c', 0, 1.15, hd + .02, 2.1, 2.3, .06);
  } else {
    m.box('#c9ccca', 0, h / 2 + .1, 0, w, h, d); for (let i = 0; i < 32; i++) m.box('#aeb3b2', -hw + (i + .5) * w / 32, h / 2 + .1, hd + .02, .05, h, .04).box('#aeb3b2', -hw + (i + .5) * w / 32, h / 2 + .1, -hd - .02, .05, h, .04); m.box('#2e4a44', 0, h + .16, 0, w + .2, .16, d + .2).box('#2b2e31', 0, 1.25, hd + .05, 1.3, 2.2, .08); for (const q of [-3, 3]) { m.box('#20303a', q, 1.75, hd + .06, 1.7, 1.0, .06); for (let i = 0; i < 6; i++) m.box('#8d9395', q - .7 + i * .28, 1.75, hd + .11, .025, 1.05, .025); } for (let i = 0; i < 3; i++) m.box('#8f9793', 0, .02 - i * .14, hd + .5 + i * .3, 1.6, .14, .3);
  }
  const g = new THREE.Group(), o = new THREE.Mesh(m.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide })); o.castShadow = o.receiveShadow = true; const s = board(name.toUpperCase(), tent ? 5.6 : 6.4, .7, '#15181a', '#f3b43f'), p = board('LUGAR FICTICIO · FICTIONAL PLACE', 1.7, .3, '#efe9dc', '#23282b', '600 60px Saira, sans-serif'); s.position.set(0, tent ? h + .75 : h + .7, hd + (tent ? .56 : .1)); p.position.set(tent ? 2.1 : 1.7, 1.1, hd + .13); g.add(o, s, p); g.position.set(L.x, L.y, L.z); g.rotation.y = L.yaw; scene.add(g);
  const c = Math.cos(L.yaw), n = Math.sin(L.yaw), P = (a, b) => [L.x + a * c + b * n, L.z - a * n + b * c], K = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(q => P(...q)); K.forEach((a, i) => { const b = K[(i + 1) % 4]; addSegment(...a, ...b, L.y - 2, L.y + h); });
  const [dx, dz] = P(0, hd + .05); return { group: g, sign: g, x: dx, z: dz, yaw: L.yaw, cx: L.x, cz: L.z, r: Math.hypot(hw, hd) };
}
