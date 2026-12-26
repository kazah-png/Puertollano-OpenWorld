// Small things that street events leave on the ground: a ball, a lost dog, cones, a wallet. One instanced mesh for each kind.
import * as THREE from 'three';
import { Mesher } from './build3d.js';
import { groundHeight } from './data.js';
const GEO = {
  ball: () => { const m = new Mesher().ball('#f2f1ec', 0, .11, 0, .11, 1, 1, 1, 14); for (let i = 0; i < 6; i++) { const a = i * 2.4, y = -.8 + i * .32, r = Math.sqrt(1 - y * y); m.ball('#23282b', Math.cos(a) * r * .087, .11 + y * .087, Math.sin(a) * r * .087, .032, 1, 1, 1, 7); } return m.build(); },
  dog: () => { const c = '#b98a5a', m = new Mesher(); m.ball(c, 0, .36, 0, .14, .9, .85, 1.9, 12).ball(c, 0, .52, .3, .09, 1, .9, 1.15, 10).ball('#d8b98c', 0, .49, .4, .046, .8, .8, 1.3, 8).ball('#1c1613', 0, .5, .455, .016).bar(c, [0, .38, .18], [0, .5, .3], .062).bar(c, [0, .42, -.24], [0, .62, -.36], .02).box('#8a6238', .06, .57, .27, .03, .1, .05).box('#8a6238', -.06, .57, .27, .03, .1, .05).cyl('#b0302a', 0, .44, .2, .072, .072, .025, 10); for (const [x, z] of [[-.07, .17], [.07, .17], [-.07, -.18], [.07, -.18]]) m.bar(c, [x, .32, z], [x, 0, z + .01], .026); return m.build(); },
  cone: () => new Mesher().box('#d5541d', 0, .02, 0, .36, .04, .36).cyl('#dd5a1f', 0, .04, 0, .13, .03, .6, 14).cyl('#f0efe9', 0, .28, 0, .094, .076, .12, 14).build(),
  box: () => new Mesher().box('#b98a55', 0, 0, .34, .42, .32, .34).box('#d9c39a', 0, .161, .34, .06, .002, .34).box('#8a6238', 0, .02, .511, .16, .05, .002).build(),
  guitar: () => { const m = new Mesher(), c = '#b06a2c'; m.cyl(c, -.1, -.05, .19, .16, .16, .09, 18, Math.PI / 2).cyl(c, .08, -.01, .19, .125, .125, .09, 18, Math.PI / 2).cyl('#1c1512', .02, -.02, .237, .045, .045, .004, 16, Math.PI / 2).bar('#4a2c18', [.18, .02, .2], [.62, .16, .2], .022, 8).box('#3a2214', .68, .18, .2, .13, .07, .03, 0, 0, .3); for (let i = 0; i < 4; i++) m.bar('#e6e2d6', [-.14, -.06 + i * .012, .246], [.62, .15 + i * .008, .226], .0015, 3); return m.build(); },
  wallet: () => new Mesher().box('#5a3420', 0, .015, 0, .12, .03, .09).box('#c9a24a', .04, .032, 0, .012, .004, .02).build(),
  chair: () => { const m = new Mesher().box('#8a5a34', 0, .44, 0, .42, .035, .42).box('#8a5a34', 0, .78, -.2, .42, .2, .03); for (const x of [-.18, .18]) for (const z of [-.18, .18]) m.box('#6b4426', x, .22, z, .035, .44, .035); for (const x of [-.18, .18]) m.box('#6b4426', x, .66, -.2, .035, .44, .035); return m.build(); },
  puff: () => new THREE.SphereGeometry(.34, 10, 8)
};
export class Bits {
  constructor(scene) { this.m = {}; const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), haze = new THREE.MeshStandardMaterial({ color: '#c9ccca', transparent: true, opacity: .2, depthWrite: false, roughness: 1 }); for (const k in GEO) { const o = new THREE.InstancedMesh(GEO[k](), k === 'puff' ? haze : mat, 10); o.count = 0; o.castShadow = k !== 'puff'; o.frustumCulled = false; scene.add(o); this.m[k] = o; } }
  begin() { for (const k in this.m) this.m[k].count = 0; }
  add(k, x, z, yaw, y = groundHeight(x, z), size = 1) { const o = this.m[k]; if (!o || o.count >= 10) return; M.makeRotationY(yaw); if (size !== 1) M.scale(V.set(size, size, size)); o.setMatrixAt(o.count++, M.setPosition(x, y, z)); }
  end() { for (const k in this.m) if (this.m[k].count) this.m[k].instanceMatrix.needsUpdate = true; }
}
const M = new THREE.Matrix4(), V = new THREE.Vector3();
