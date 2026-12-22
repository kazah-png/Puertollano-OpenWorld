// Small mesh builder: accumulates coloured primitives into one BufferGeometry.
import * as THREE from 'three';
export const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export class Mesher {
  constructor() { this.P = []; this.N = []; this.C = []; this.m = new THREE.Matrix4(); }
  geo(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const q = g.index ? g.toNonIndexed() : g, c = Array.isArray(color) ? color : rgb(color); this.m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
    const nm = new THREE.Matrix3().getNormalMatrix(this.m), p = q.attributes.position, n = q.attributes.normal, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(this.m); this.P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.N.push(v.x, v.y, v.z); this.C.push(...c); } return this;
  }
  box(c, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) { return this.geo(Mesher.B, c, x, y, z, rx, ry, rz, w, h, d); }
  cyl(c, x, y, z, r0, r1, h, seg = 10, rx = 0, ry = 0, rz = 0) { return this.geo(new THREE.CylinderGeometry(r1, r0, h, seg), c, x, y + (rx || rz ? 0 : h / 2), z, rx, ry, rz); }
  ball(c, x, y, z, r, sy = 1, sx = 1, sz = 1, d = 10) { return this.geo(new THREE.SphereGeometry(r, d, Math.max(6, d * .7 | 0)), c, x, y, z, 0, 0, 0, sx, sy, sz); }
  /** Cylinder between two points. */
  bar(c, a, b, r, seg = 6) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const m = A.add(B).multiplyScalar(.5); return this.geo(g, c, m.x, m.y, m.z); }
  quad(c, a, b, d, e) { const u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1, k = Array.isArray(c) ? c : rgb(c); for (const p of [a, b, d, a, d, e]) { this.P.push(...p); this.N.push(n[0] / l, n[1] / l, n[2] / l); this.C.push(...k); } return this; }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); return g; }
}
Mesher.B = new THREE.BoxGeometry(1, 1, 1);

/** Static geometry: once it is on the graphics card the copy in memory is dropped. The heap was close to 2 GB, and long pauses to clean it were part of the hitches. */
export function onlyOnCard(g) { if (globalThis.PT_KEEP) return g; g.boundingSphere || g.computeBoundingSphere(); const drop = function () { this.array = null; }; for (const k in g.attributes) g.attributes[k].onUpload(drop); g.index?.onUpload(drop); return g; }
