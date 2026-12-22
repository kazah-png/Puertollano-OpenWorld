// Vegetation, street furniture and handcrafted landmarks.
import * as THREE from 'three';
import { groundHeight, hash, rng, nearestEdge } from './data.js';
import { Mesher, rgb } from './build3d.js';
import { addCircle, addSegment } from './collide.js';
import { env } from './terrain.js';

function leafTexture() {
  const s = 256, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'), r = rng(9);
  for (let i = 0; i < 620; i++) { const a = r() * 6.28, d = Math.pow(r(), .6) * 116 * (.72 + .28 * Math.sin(a * 5 + 1)), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d; g.save(); g.translate(x, y); g.rotate(r() * 6.28); const v = 120 + r() * 135 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(0, 0, 6 + r() * 3.5, 2.6 + r() * 1.4, 0, 0, 7); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// kind: plane tree, olive, stone pine, shrub, cypress
const KINDS = [
  { trunk: '#8a8070', leaf: '#5f7d35', h: 7.2, blobs: [[0, 5.6, 0, 2.5, 2.1]], n: 78, q: 1.75 },
  { trunk: '#6b6152', leaf: '#7d8763', h: 3.6, blobs: [[0, 2.7, 0, 1.75, 1.15]], n: 50, q: 1.15 },
  { trunk: '#6e4a35', leaf: '#4c6a32', h: 8, blobs: [[0, 6.9, 0, 2.7, 1.05]], n: 60, q: 1.55 },
  { trunk: '#5f5646', leaf: '#6f7446', h: 1.4, blobs: [[0, .75, 0, .95, .7]], n: 22, q: .85 },
  { trunk: '#5a4636', leaf: '#2f4a2a', h: 8, blobs: [[0, 4.3, 0, .85, 3.7]], n: 60, q: 1.15 },
  { trunk: '#7a5f43', leaf: '#5c7d3a', h: 7, palm: 1 }
];
function treeGeo(k, lod) {
  const K = KINDS[k], r = rng(k * 77 + 5), P = [], N = [], C = [], U = []; const lc = rgb(K.leaf), tc = rgb(K.trunk);
  const cyl = (g, x, y, z, rx, rz) => { const q = g.toNonIndexed(), m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz)).setPosition(x, y, z); q.applyMatrix4(m); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) { C.push(...tc); U.push(-1, -1); } };
  if (K.palm) { // Canary palm: ringed trunk and arching fronds
    cyl(new THREE.CylinderGeometry(.26, .38, 5.6, lod ? 5 : 10, 1, true), 0, 2.7, 0, 0, 0); const nf = lod ? 9 : 26, seg = lod ? 2 : 5; for (let i = 0; i < nf; i++) { const a = i * 2.399, up = .9 - (i / nf) * 1.25, L = 2.9 + r() * .5; let px = 0, py = 5.5, dy = up; for (let s = 0; s < seg; s++) { const q = L / seg, nx = px + q * Math.cos(dy), ny = py + q * Math.sin(dy), w0 = .5 * Math.sin((s + .35) / (seg + .4) * 3.0) + .06, w1 = .5 * Math.sin((s + 1.35) / (seg + .4) * 3.0) * (s === seg - 1 ? .1 : 1) + .03, ca = Math.cos(a), sa = Math.sin(a), sh = .55 + .45 * (1 - i / nf) + r() * .12; const V = [[px, py, -w0], [nx, ny, -w1], [nx, ny, w1], [px, py, -w0], [nx, ny, w1], [px, py, w0]]; for (const [x, y, z] of V) { P.push(x * ca - z * sa, y - Math.abs(z) * .5, x * sa + z * ca); N.push(-Math.sin(dy) * ca * .4, .9, -Math.sin(dy) * sa * .4); C.push(lc[0] * sh, lc[1] * sh, lc[2] * sh); U.push(-1, -1); } px = nx; py = ny; dy -= .46 * 2.6 / seg; } } return pack(P, N, C, U);
  }
  if (k !== 3) { const b = K.blobs[0], th = b[1] - b[4] * .3; cyl(new THREE.CylinderGeometry(k === 4 ? .1 : .11, k === 1 ? .24 : .2, th, lod ? 4 : 7, 1, true), 0, th / 2 - .2, 0, 0, 0); if (!lod && k < 3) for (let i = 0; i < 4; i++) { const a = i * 1.6 + 1; cyl(new THREE.CylinderGeometry(.045, .09, 2, 5, 1, true), Math.cos(a) * .55, th - .1, Math.sin(a) * .55, Math.sin(a) * .7, -Math.cos(a) * .7); } }
  const n = lod ? Math.max(5, K.n / 6 | 0) : K.n, sz = K.q * (lod ? 2.15 : 1), v = new THREE.Vector3(), q = new THREE.Quaternion(), nn = new THREE.Vector3();
  for (const [bx, by, bz, rr, ry] of K.blobs) for (let i = 0; i < n; i++) {
    const a = r() * 6.283, u = r() * 2 - 1, s = Math.sqrt(1 - u * u), d = .55 + .45 * Math.cbrt(r()), cx = Math.cos(a) * s * d, cy = u * d, cz = Math.sin(a) * s * d; q.setFromEuler(new THREE.Euler(r() * 6.28, r() * 6.28, r() * 6.28)); const ao = .52 + .48 * (cy * .5 + .5), sh = ao * (.8 + r() * .4), e = sz * (.75 + r() * .5) / 2;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { v.set(x * e, y * e, 0).applyQuaternion(q); P.push(bx + cx * rr + v.x, by + cy * ry + v.y, bz + cz * rr + v.z); nn.set(cx + v.x * .12, cy + .35 + v.y * .12, cz + v.z * .12).normalize(); N.push(nn.x, nn.y, nn.z); C.push(lc[0] * sh, lc[1] * sh, lc[2] * sh); U.push(x * .5 + .5, y * .5 + .5); }
  }
  return pack(P, N, C, U);
}
const pack = (P, N, C, U) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g; };
export class Vegetation {
  constructor(W, scene) {
    this.group = new THREE.Group(); scene.add(this.group); const tex = leafTexture();
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: tex, alphaTest: .36, side: THREE.DoubleSide, roughness: .95 });
    this.mat.onBeforeCompile = s => { s.uniforms.uTime = env.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nif(uv.x>=0.){float w=sin(uTime*1.3+position.x*2.+instanceMatrix[3].x)*.035+sin(uTime*2.7+position.z*3.+instanceMatrix[3].z)*.02;transformed.x+=w*position.y*.2;transformed.z+=w*position.y*.12;}'); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'if(vMapUv.x>=0.){vec4 t=texture2D(map,vMapUv);diffuseColor.rgb*=t.rgb*1.15;diffuseColor.a*=t.a;}').replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
    this.geo = KINDS.map((_, k) => [treeGeo(k, 0), treeGeo(k, 1)]); this.cells = new Map(); const S = 250, T = W.trees;
    for (let i = 0; i < T.length; i += 3) { const x = T[i] / 10, z = T[i + 1] / 10, kd = T[i + 2], k = Math.floor(x / S) + ',' + Math.floor(z / S); let c = this.cells.get(k); if (!c) this.cells.set(k, c = { x: (Math.floor(x / S) + .5) * S, z: (Math.floor(z / S) + .5) * S, l: [[], [], [], [], [], []], m: null }); c.l[kd].push(x, z); if (kd !== 3) addCircle(x, z, .22, groundHeight(x, z) - 1, groundHeight(x, z) + 5); }
  }
  build(c) {
    c.m = [[], []]; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    c.l.forEach((l, k) => { if (!l.length) return; for (const lod of [0, 1]) { const im = new THREE.InstancedMesh(this.geo[k][lod], this.mat, l.length / 2); for (let i = 0; i < l.length; i += 2) { const h = hash(l[i] * 3.1 + l[i + 1]), s = .72 + h * .62; m.compose(new THREE.Vector3(l[i], groundHeight(l[i], l[i + 1]), l[i + 1]), q.setFromAxisAngle(up, h * 40), new THREE.Vector3(s, s * (.88 + hash(h * 99) * .3), s)); im.setMatrixAt(i / 2, m); const v = .8 + hash(h * 77) * .4; im.setColorAt(i / 2, col.setRGB(v * (1 + (h - .5) * .2), v, v * .95)); } im.castShadow = lod === 0; im.receiveShadow = lod === 0; im.visible = false; im.computeBoundingSphere(); this.group.add(im); c.m[lod].push(im); } });
  }
  update(x, z, near, far) { let b = 0; for (const c of this.cells.values()) { const d = Math.max(Math.abs(c.x - x), Math.abs(c.z - z)) - 125; if (d < far && !c.m && b < 3) { this.build(c); b++; } if (c.m) { const n = d < near, f = !n && d < far; for (const m of c.m[0]) m.visible = n; for (const m of c.m[1]) m.visible = f; } } }
}

const steel = '#3a3f42', galv = '#8d9395', rust = '#7a3f27', stone = '#b9ab92';
function lampGeo() { const m = new Mesher(); m.cyl('#26443a', 0, 0, 0, .13, .11, .7, 8).cyl('#26443a', 0, .7, 0, .07, .05, 5.6, 7).bar('#26443a', [0, 6.2, 0], [0, 6.75, 1.5], .035).box('#2a2e30', 0, 6.74, 1.62, .22, .1, .62); return m.build(); }
function benchGeo() { const m = new Mesher(); for (const x of [-.7, .7]) m.box('#2b2d2e', x, .22, 0, .06, .44, .42).box('#2b2d2e', x, .62, -.2, .05, .5, .05, 0, -.2); for (let i = 0; i < 4; i++) m.box('#7a4f2e', 0, .45, -.15 + i * .11, 1.7, .035, .085); for (let i = 0; i < 3; i++) m.box('#7a4f2e', 0, .58 + i * .12, -.2 - i * .02, 1.7, .085, .03); return m.build(); }
function binGeo() { return new Mesher().cyl('#2f4a3a', 0, .35, 0, .2, .23, .55, 10).cyl(steel, 0, 0, 0, .04, .04, .9, 6).build(); }
function busGeo() { const m = new Mesher(); for (const [x, z] of [[-1.7, -.6], [1.7, -.6]]) m.box(steel, x, 1.2, z, .08, 2.4, .08); m.box('#2d3336', 0, 2.42, -.05, 3.8, .09, 1.5).box('#5d7178', 0, 1.35, -.62, 3.3, 1.7, .03).box('#7a4f2e', 0, .48, -.35, 2.4, .05, .4).box('#c4512d', 1.95, 2.0, .3, .06, .9, .55).box(steel, 1.95, 1, .3, .06, 2, .06); return m.build(); }
function signalGeo() { return new Mesher().cyl('#2c3033', 0, 0, 0, .07, .06, 2.6, 8).box('#17191a', 0, 3.02, 0, .3, .86, .24).build(); }
function kioskGeo() { const m = new Mesher(); m.cyl('#31493f', 0, 0, 0, 1.35, 1.35, 2.3, 8).cyl('#c9b98f', 0, 1.0, 0, 1.38, 1.38, .9, 8).cyl('#26382f', 0, 2.3, 0, 1.75, .2, .7, 8).ball('#26382f', 0, 3.1, 0, .18); return m.build(); }
function stopGeo(y) { const m = new Mesher(); m.cyl(galv, 0, 0, 0, .035, .035, 2.4, 6); const g = new THREE.CylinderGeometry(.38, .38, .03, y ? 3 : 8); m.geo(g, y ? '#c23a2e' : '#b3271e', 0, 2.35, .03, Math.PI / 2, y ? 0 : Math.PI / 8, 0); if (y) m.geo(new THREE.CylinderGeometry(.24, .24, .035, 3), '#efece4', 0, 2.35, .035, Math.PI / 2, 0, 0); else m.box('#efece4', 0, 2.35, .05, .5, .11, .012); return m.build(); }
function castillete(h = 17) { const m = new Mesher(), c = '#22272d', w = 2.6, t = 1.15; const L = (y, s, q) => [s[0] * (w + (t - w) * y / h), y, s[1] * (w + (t - w) * y / h)]; const S = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const s of S) m.bar(c, L(0, s), L(h, s), .16, 5); for (let y = 0; y < h - 1; y += h / 6) for (let i = 0; i < 4; i++) { const a = S[i], b = S[(i + 1) % 4], y2 = y + h / 6; m.bar(c, L(y2, a), L(y2, b), .08, 4).bar(c, L(y, a), L(y2, b), .055, 4).bar(c, L(y, b), L(y2, a), .055, 4); } for (const x of [-.7, .7]) m.bar(c, [x * 1.6, 0, 11.5], [x, h, 1], .2, 5); for (let i = 1; i < 5; i++) m.bar(c, [-1.12 + i * .08, h * i / 5, 11.5 - 10.5 * i / 5], [1.12 - i * .08, h * i / 5, 11.5 - 10.5 * i / 5], .07, 4); m.box(c, 0, h, .2, 3.1, .22, 3.6); for (const x of [-.55, .55]) { m.geo(new THREE.TorusGeometry(1.35, .11, 6, 22), '#3b2a22', x, h + 1.45, 0, 0, Math.PI / 2, 0); for (let a = 0; a < 6; a++) m.bar('#3b2a22', [x, h + 1.45, 0], [x, h + 1.45 + Math.sin(a * 1.047) * 1.35, Math.cos(a * 1.047) * 1.35], .035, 4); } m.box('#1c2126', 0, h + 3.1, 0, 2.6, .12, 3.4); for (const [x, z] of [[-1.2, -1.5], [1.2, -1.5], [1.2, 1.5], [-1.2, 1.5]]) m.bar(c, [x, h, z], [x, h + 3.1, z], .06, 4); return m.build(); }
function wagonGeo() { const m = new Mesher(); m.box('#5f4636', 0, .95, 0, 1.0, .75, 1.7).box('#1d1a18', 0, 1.3, 0, .85, .12, 1.5).box('#352a24', 0, .5, 0, .7, .14, 1.9); for (const [x, z] of [[-.42, -.5], [.42, -.5], [-.42, .5], [.42, .5]]) m.cyl('#2a2422', x, .26, z, .26, .26, .08, 12, 0, 0, Math.PI / 2); for (const x of [-.4, .4]) m.box('#4a3a32', x, .03, 0, .06, .08, 5); return m.build(); }
function locoGeo() { const m = new Mesher(), k = '#1b1c1d'; m.cyl(k, 0, 2.05, 1.2, .78, .78, 5.4, 18, Math.PI / 2).box(k, 0, 1.15, 0, 1.9, .3, 9).box('#232526', 0, 2.3, -2.7, 2.3, 2.3, 2).box('#1a1b1c', 0, 3.55, -2.7, 2.6, .14, 2.5).cyl(k, 0, 2.7, 3.2, .24, .3, 1.1, 12).ball(k, 0, 2.95, 1.2, .38).box('#7c2a1c', 0, 1.15, 4.55, 2.2, .45, .15); for (const x of [-.75, .75]) for (let i = 0; i < 5; i++) m.cyl('#7c2a1c', x, .62, -2.4 + i * 1.35, .6, .6, .12, 18, 0, 0, Math.PI / 2); for (const x of [-.75, .75]) m.box('#4a4d4e', x * 1.12, .62, .3, .06, .12, 5.4).box('#4a3a32', x, .03, 0, .08, .1, 11); return m.build(); }
function coolingGeo() { const m = new Mesher(), pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(4.6 + 5.6 * Math.pow(Math.abs(t - .74), 1.5) * 1.6, t * 24)); } m.geo(new THREE.LatheGeometry(pts, 28), '#a39b8c'); const inn = pts.map(p => new THREE.Vector2(p.x - .3, p.y)).reverse(); m.geo(new THREE.LatheGeometry(inn, 28), '#6f695e'); return m.build(); }
function chimneyGeo() { const m = new Mesher(); m.cyl('#8d8f8c', 0, 0, 0, 1.5, .95, 38, 14); for (let i = 0; i < 3; i++) m.cyl(i % 2 ? '#d9d5cb' : '#b03a2b', 0, 30 + i * 2.7, 0, 1.13 - i * .06, 1.07 - i * .06, 2.7, 14); return m.build(); }
function waterTower() { const m = new Mesher(); for (let i = 0; i < 6; i++) { const a = i * 1.047; m.bar('#a79c8a', [Math.cos(a) * 3, 0, Math.sin(a) * 3], [Math.cos(a) * 2.6, 14, Math.sin(a) * 2.6], .28); } m.cyl('#bdb29d', 0, 14, 0, 3.6, 3.9, 5, 18).cyl('#9b917f', 0, 19, 0, 4, .4, 1.4, 18); return m.build(); }
function fountainGeo() { return new Mesher().cyl(stone, 0, 0, 0, 1.9, 1.9, .5, 16).cyl('#38565c', 0, .5, 0, 1.65, 1.65, .02, 16).cyl(stone, 0, .4, 0, .22, .16, 1.3, 10).cyl(stone, 0, 1.6, 0, .3, .75, .22, 14).build(); }
function memorialGeo() { return new Mesher().box(stone, 0, .55, 0, 1.1, 1.1, 1.1).box('#a3957c', 0, 1.14, 0, 1.25, .1, 1.25).cyl('#4b4034', 0, 1.18, 0, .3, .22, 1.1, 8).ball('#4b4034', 0, 2.45, 0, .24).build(); }

/** Fuente Agria: octagonal cast-iron pavilion over a sunken stepped spring (1905 kiosk). */
function fuenteAgria() {
  const m = new Mesher(), iron = '#22392f', R = 5.35, oct = (r, i) => [Math.cos((i + .5) * Math.PI / 4) * r, Math.sin((i + .5) * Math.PI / 4) * r];
  const ring = (r0, r1, y0, y1, top, side) => { for (let i = 0; i < 8; i++) { const a = oct(r0, i), b = oct(r0, i + 1), c = oct(r1, i), d = oct(r1, i + 1); m.quad(top, [a[0], y0, a[1]], [c[0], y0, c[1]], [d[0], y0, d[1]], [b[0], y0, b[1]]); m.quad(side, [c[0], y0, c[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], [d[0], y0, d[1]]); } };
  // The visible stepped ring is raised above the paving so the terrain stays continuous.
  const lift = .0; ring(R + .55, R - .1, .16, 0, '#b3a488', '#9c8e74');
  for (let i = 0; i < 8; i++) { const a = oct(R + .55, i), b = oct(R + .55, i + 1); m.quad('#a59678', [a[0], -.6, a[1]], [a[0], .16, a[1]], [b[0], .16, b[1]], [b[0], -.6, b[1]]); }
  let r = R - .1; for (let s = 0; s < 4; s++) { ring(r, r - .5, .16 - s * .035, .16 - (s + 1) * .035, s % 2 ? '#aa9b80' : '#b7a98e', '#8f8169'); r -= .5; } ring(r, 0.01, .02, 0, '#9d6a44', '#9d6a44');
  // Spring column with four lion-head spouts and iron-stained basin.
  m.cyl('#7e4a2c', 0, .02, 0, 1.0, .95, .16, 20).cyl(iron, 0, .1, 0, .55, .5, .5, 20).cyl(iron, 0, .6, 0, .2, .17, 1.35, 12).cyl(iron, 0, 1.95, 0, .3, .3, .14, 12).cyl('#5b4a33', 0, 2.09, 0, .17, .14, .3, 10).ball('#5b4a33', 0, 2.55, 0, .17); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; m.ball('#355546', Math.cos(a) * .55, .45, Math.sin(a) * .55, .13).bar('#b8d3d6', [Math.cos(a) * .66, .42, Math.sin(a) * .66], [Math.cos(a) * .82, .14, Math.sin(a) * .82], .018); }
  for (let i = 0; i < 8; i++) {
    const p = oct(R, i), q = oct(R, i + 1), H = 3.7; m.cyl(iron, p[0], .16, p[1], .19, .15, .7, 8).cyl(iron, p[0], .86, p[1], .11, .085, H - 1.25, 8).cyl(iron, p[0], H - .4, p[1], .1, .24, .4, 8);
    const at = (t, y, k = 1) => [(p[0] + (q[0] - p[0]) * t) * k, y, (p[1] + (q[1] - p[1]) * t) * k];
    for (let s = 0; s < 8; s++) { const y = t => H - .25 - .95 * Math.pow(Math.abs(t - .5) * 2, 2.2); m.bar(iron, at(s / 8, y(s / 8)), at((s + 1) / 8, y((s + 1) / 8)), .035, 5); }     // cast-iron arches
    m.bar(iron, at(0, H), at(1, H), .07, 5).bar(iron, at(0, H + .42), at(1, H + .42), .07, 5); for (let s = 1; s < 14; s++) m.bar(iron, at(s / 14, H), at(s / 14 + (s % 2 ? .035 : -.035), H + .42), .017, 4);   // pierced frieze
    for (const [t0, t1] of [[.04, .3], [.7, .96]]) { m.bar(iron, at(t0, 1.08), at(t1, 1.08), .03, 5).bar(iron, at(t0, .4), at(t1, .4), .025, 5); for (let s = 0; s <= 6; s++) { const t = t0 + (t1 - t0) * s / 6; m.bar(iron, at(t, .16), at(t, 1.08), .014, 4); } }
    const E = R + .75, e0 = oct(E, i), e1 = oct(E, i + 1), u0 = oct(1.15, i), u1 = oct(1.15, i + 1), y0 = H + .42, y1 = H + 1.75; m.quad('#b9bdb6', [e0[0], y0, e0[1]], [u0[0], y1, u0[1]], [u1[0], y1, u1[1]], [e1[0], y0, e1[1]]).quad('#a8672c', [e0[0], y0 - .02, e0[1]], [e1[0], y0 - .02, e1[1]], [u1[0], y1 - .04, u1[1]], [u0[0], y1 - .04, u0[1]]).bar(iron, [e0[0], y0, e0[1]], [u0[0], y1 + .03, u0[1]], .045, 5).bar(iron, [e0[0], y0, e0[1]], [e1[0], y0, e1[1]], .06, 5).bar(iron, [p[0], y0 - .1, p[1]], [p[0] * 1.2, y0 - .16, p[1] * 1.2], .06, 5);   // gargoyles
    const l = oct(.95, i); m.bar(iron, [l[0], y1, l[1]], [l[0], y1 + .8, l[1]], .045, 5);
  }
  const y = 6.25; m.cyl(iron, 0, y, 0, 1.25, 1.2, .1, 8); const dome = []; for (const [rr, h] of [[1.12, 0], [1.24, .25], [1.18, .55], [.9, .9], [.5, 1.2], [.2, 1.45], [.07, 1.75]]) dome.push(new THREE.Vector2(rr, h)); m.geo(new THREE.LatheGeometry(dome, 16), '#55665d', 0, y + .1, 0).bar(iron, [0, y + 1.8, 0], [0, y + 2.9, 0], .025).ball('#a8843c', 0, y + 2.1, 0, .11).box(iron, .2, y + 2.6, 0, .6, .16, .015).bar(iron, [-.4, y + 2.6, 0], [.1, y + 2.6, 0], .012);
  return m.build();
}
/** Original homage figure marking the hilltop memorial; deliberately not a copy of the real sculpture. */
function hilltopMiner() {
  const m = new Mesher(), b = '#5d4a34', s = '#8d8371'; m.box(s, 0, 1, 0, 6, 2, 6).box(s, 0, 2.3, 0, 4.4, .6, 4.4);
  m.box(b, 0, 4.6, 0, 1.7, 4.2, 1.2).geo(new THREE.CylinderGeometry(.95, 1.35, 3.2, 6), b, 0, 7.6, 0, 0, .2, 0, 1, 1, .72).box(b, -1.35, 7.4, .35, .6, 2.6, .7, 0, -.35).box(b, 1.4, 8.6, .2, .6, 2.8, .7, 0, 0, -.35).geo(new THREE.IcosahedronGeometry(.72, 1), b, 0, 9.95, .05).geo(new THREE.CylinderGeometry(.62, .92, .5, 8), b, 0, 10.45, .05).box('#e0a53a', 0, 10.35, .85, .3, .24, .16).bar(b, [1.85, 9.8, .2], [2.25, 10.6, .3], .12).geo(new THREE.CylinderGeometry(.2, .24, .6, 8), '#e0a53a', 2.3, 10.9, .3); return m.build();
}
// Decorative props never obstruct a carriageway, even if the source node sits on it.
const blocked = (x, z, r) => { const n = nearestEdge(x, z, e => e.c < 10, 0); return n && n.d < n.e.w / 2 + r * .3; };
export const LANDMARKS = { fuente: [0, 0], minero: [403898 - 403713, 4282700 - 4283420] };

export class Props {
  constructor(W, scene) {
    this.scene = scene; this.group = new THREE.Group(); scene.add(this.group); const mat = this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .12 }); const dbl = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide });
    const G = { 0: benchGeo(), 1: binGeo(), 2: busGeo(), 3: signalGeo(), 5: chimneyGeo(), 6: kioskGeo(), 7: coolingGeo(), 8: castillete(), 9: wagonGeo(), 10: locoGeo(), 11: stopGeo(0), 12: stopGeo(1), 13: fountainGeo(), 14: waterTower(), 15: memorialGeo() }; const R = { 1: .25, 3: .1, 5: 1.6, 6: 1.4, 7: 9.5, 11: .05, 12: .05, 13: 1.9, 15: .8, 9: .9 }; this.signals = []; this.far = [];
    const by = {}; for (const p of W.props) if (p.k !== 4) (by[p.k] ||= []).push(p); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (const k in by) {
      const l = by[k], im = new THREE.InstancedMesh(G[k], k === '7' ? dbl : mat, l.length); l.forEach((p, i) => { let { x, z, yaw } = p; const side = [2, 3, 11, 12].includes(+k); if (side) { const o = p.w / 2 + .9; x -= Math.cos(yaw) * o; z += Math.sin(yaw) * o; } if (+k === 2) yaw += Math.PI / 2; const y = groundHeight(x, z), s = +k === 5 ? .8 + hash(i) * .7 : 1; m.compose(new THREE.Vector3(x, y - (+k > 4 ? .1 : 0), z), q.setFromAxisAngle(up, yaw), new THREE.Vector3(s, s, s)); im.setMatrixAt(i, m); if (R[k] && !blocked(x, z, R[k])) addCircle(x, z, R[k], y - 1, y + 3); if (+k === 3) this.signals.push({ x, z, y, yaw, px: p.x, pz: p.z }); if (+k === 10 || +k === 8) for (const [dx, dz] of [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]]) addCircle(x + dx, z + dz, .5, y, y + 5); });
      im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); im.frustumCulled = false; this.group.add(im);
    }
    // Lamps are grouped in cells: thousands of posts, only nearby ones drawn.
    const LG = lampGeo(), head = new THREE.BoxGeometry(.18, .02, .52); head.translate(0, 6.68, 1.62); this.lampCells = []; const cells = new Map(); this.headMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
    for (let i = 0; i < W.lamps.length; i += 3) { const x = W.lamps[i] / 10, z = W.lamps[i + 1] / 10, k = Math.floor(x / 300) + ',' + Math.floor(z / 300); let c = cells.get(k); if (!c) cells.set(k, c = { x: (Math.floor(x / 300) + .5) * 300, z: (Math.floor(z / 300) + .5) * 300, l: [] }); c.l.push([x, z, W.lamps[i + 2] / 100]); addCircle(x, z, .13, groundHeight(x, z) - 1, groundHeight(x, z) + 6); }
    for (const c of cells.values()) { c.a = new THREE.InstancedMesh(LG, mat, c.l.length); c.b = new THREE.InstancedMesh(head, this.headMat, c.l.length); c.l.forEach(([x, z, yaw], i) => { m.compose(new THREE.Vector3(x, groundHeight(x, z), z), q.setFromAxisAngle(up, yaw), new THREE.Vector3(1, 1, 1)); c.a.setMatrixAt(i, m); c.b.setMatrixAt(i, m); }); c.a.castShadow = true; for (const o of [c.a, c.b]) { o.computeBoundingSphere(); this.group.add(o); } this.lampCells.push(c); }
    // Traffic-light lenses, recoloured each phase change.
    this.lens = new THREE.InstancedMesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshBasicMaterial(), Math.max(1, this.signals.length * 6)); this.lens.frustumCulled = false; let n = 0; for (const s of this.signals) for (const f of [1, -1]) for (let i = 0; i < 3; i++) { m.makeTranslation(s.x + Math.sin(s.yaw) * .13 * f, s.y + 3.28 - i * .26, s.z + Math.cos(s.yaw) * .13 * f); this.lens.setMatrixAt(n, m); this.lens.setColorAt(n++, new THREE.Color(0x111111)); } this.group.add(this.lens);
    const lm = (g, x, z, dy = 0, yaw = 0) => { const o = new THREE.Mesh(g, dbl); o.position.set(x, groundHeight(x, z) + dy, z); o.rotation.y = yaw; o.castShadow = o.receiveShadow = true; this.group.add(o); return o; };
    let fy = -1e9; for (let i = 0; i < 24; i++) for (const r of [0, 3, 5.6]) fy = Math.max(fy, groundHeight(Math.cos(i * .262) * r, Math.sin(i * .262) * r)); lm(fuenteAgria(), 0, 0, fy - groundHeight(0, 0) + .015); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; addCircle(Math.cos(a) * 5.35, Math.sin(a) * 5.35, .2, groundHeight(0, 0) - 1, groundHeight(0, 0) + 4); } addCircle(0, 0, .75, groundHeight(0, 0) - 1, groundHeight(0, 0) + 3);
    const [mx, mz] = LANDMARKS.minero; lm(hilltopMiner(), mx, mz, -.4, .3); addCircle(mx, mz, 3.6, groundHeight(mx, mz) - 2, groundHeight(mx, mz) + 9);
    this.rails(W); this.skyline(W, mat); this.steam();
  }
  rails(W) {
    const P = [], N = [], C = [], I = [], strip = (pts, off, hw, dy, col) => { for (let k = 0; k < pts.length - 2; k += 2) { const L = Math.hypot(pts[k + 2] - pts[k], pts[k + 3] - pts[k + 1]), dx = (pts[k + 2] - pts[k]) / L, dz = (pts[k + 3] - pts[k + 1]) / L, st = Math.max(1, Math.ceil(L / 9)); for (let s = 0; s < st; s++) { const v = P.length / 3; for (const t of [s / st, (s + 1) / st]) for (const q of [-1, 1]) { const x = pts[k] + dx * L * t - dz * (off + q * hw), z = pts[k + 1] + dz * L * t + dx * (off + q * hw); P.push(x, groundHeight(x, z) + dy, z); N.push(0, 1, 0); C.push(...col); } I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); } } };
    for (const r of W.rails) { strip(r, 0, 1.7, .1, rgb('#6d665d')); strip(r, 0, 1.15, .14, rgb('#544b41')); strip(r, -.83, .05, .24, rgb('#8a8580')); strip(r, .83, .05, .24, rgb('#8a8580')); }
    for (const e of W.bridges) { const L = e.len, a = [e.pts[0], e.pts[1]], c = [e.pts.at(-2), e.pts.at(-1)], dx = (c[0] - a[0]) / (Math.hypot(c[0] - a[0], c[1] - a[1]) || 1), dz = (c[1] - a[1]) / (Math.hypot(c[0] - a[0], c[1] - a[1]) || 1); const h = e.w / 2 + .5, q = (p, y, o) => [p[0] - dz * o, y, p[1] + dx * o]; const face = (A, B, D, E, col, n) => { const v = P.length / 3; for (const p of [A, B, D, E]) { P.push(...p); N.push(...n); C.push(...col); } I.push(v, v + 1, v + 2, v, v + 2, v + 3, v, v + 2, v + 1, v, v + 3, v + 2); }; const y0 = e.y0 + .08, y1 = e.y1 + .08; face(q(a, y0, -h), q(a, y0, h), q(c, y1, h), q(c, y1, -h), [.09, .09, .09], [0, 1, 0]); for (const s of [-1, 1]) { face(q(a, y0 - .9, h * s), q(a, y0 + (e.c < 9 ? .95 : 1.05), h * s), q(c, y1 + .95, h * s), q(c, y1 - .9, h * s), rgb('#a8a193'), [-dz * s, 0, dx * s]); addSegment(...[q(a, 0, h * s), q(c, 0, h * s)].flatMap(p => [p[0], p[2]]), Math.min(y0, y1) - .2, Math.max(y0, y1) + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 })); o.receiveShadow = true; this.group.add(o);
  }
  /** Generalised, fictional refinery silhouettes: scenery only, not a layout of the real plant. */
  skyline(W, mat) {
    const m = new Mesher(), r = rng(1887), cx = 408150 - 403713, cz = 4282700 - 4280750; for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.sqrt(r()), x = cx + Math.cos(a) * d * 420, z = cz + Math.sin(a) * d * 520, y = groundHeight(x, z), t = r(); if (t < .4) { const R = 7 + r() * 9; m.cyl('#d5d2c9', x, y, z, R, R, 9 + r() * 5, 20).cyl('#bdbab1', x, y + 9, z, R, .5, 6.2, 20); } else if (t < .8) { const h = 18 + r() * 34; m.cyl('#a9adab', x, y, z, 1.6, 1.4, h, 10); for (let k = 4; k < h; k += 5) m.cyl('#7f8685', x, y + k, z, 2.3, 2.3, .25, 10); } else m.box('#b4b0a5', x, y + 6, z, 16 + r() * 20, 12, 12 + r() * 14, r() * 3).box('#8f9796', x, y + 15, z, 9, 14, 7); }
    const o = new THREE.Mesh(m.build(), mat); o.matrixAutoUpdate = false; this.group.add(o); const n = 260, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()), x = cx + Math.cos(a) * d * 430, z = cz + Math.sin(a) * d * 530; P.set([x, groundHeight(x, z) + 3 + r() * r() * 44, z], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); this.plant = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffd28a, size: 3.2, sizeAttenuation: false, transparent: true, depthWrite: false })); this.group.add(this.plant);
  }
  steam() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); this.puffs = []; const t = new THREE.CanvasTexture(c), src = [[408130, 4280168], [408302, 4281118], [408030, 4281315]].map(([e, n]) => [e - 403713, 4282700 - n]);
    this.steamMat = new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true, opacity: .5 }); for (let i = 0; i < 36; i++) { const s = new THREE.Sprite(this.steamMat); const [x, z] = src[i % 3]; s.userData = { x, z, y: groundHeight(x, z) + 42, p: i / 36 }; this.group.add(s); this.puffs.push(s); }
  }
  update(x, z, time, night, sunCol) {
    for (const c of this.lampCells) { const d = Math.max(Math.abs(c.x - x), Math.abs(c.z - z)) - 150; c.a.visible = d < 420; c.b.visible = d < (night > .05 ? 2200 : 300); }
    const v = .25 + night * 3.2; this.headMat.color.setRGB(v, v * .78, v * .48); this.plant.material.opacity = night; this.plant.visible = night > .02;
    for (const s of this.puffs) { const u = s.userData, p = (u.p + time * .012) % 1, q = p * 13 % 1; s.position.set(u.x + p * 190, u.y + Math.sqrt(p) * 85, u.z - p * 60); const k = 8 + p * 62; s.scale.set(k, k, 1); } this.steamMat.opacity = .16; this.steamMat.color.copy(sunCol);
  }
  phase(t) { return Math.floor(t / 13) % 2 ? (t % 13 > 10 ? 3 : 2) : (t % 13 > 10 ? 1 : 0); }
  /** 0 green, 1 amber, 2 red for traffic travelling with the given yaw. */
  signalFor(yaw, t) { const ns = Math.abs(Math.cos(yaw)) > .707, p = this.phase(t); return ns ? [0, 1, 2, 2][p] : [2, 2, 0, 1][p]; }
  lights(t) { const p = this.phase(t); if (p === this.lastP) return; this.lastP = p; const on = [[3, .25, .15], [3, 1.6, .1], [.2, 3, .6]], c = new THREE.Color(); let n = 0; for (const s of this.signals) { const st = this.signalFor(s.yaw, t), lit = 2 - st; for (let f = 0; f < 2; f++) for (let i = 0; i < 3; i++) { i === lit ? c.setRGB(...on[i]) : c.setRGB(.05, .05, .05); this.lens.setColorAt(n++, c); } } this.lens.instanceColor.needsUpdate = true; }
}
