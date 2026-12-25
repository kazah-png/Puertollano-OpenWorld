// Reflections of the surroundings for paint, glass and water: a small cube picture taken from the player's position, one face at a time.
import * as THREE from 'three';
export class Probe {
  constructor(renderer, scene) { this.r = renderer; this.scene = scene; this.rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType }); this.cam = new THREE.CubeCamera(.5, 900, this.rt); this.pm = new THREE.PMREMGenerator(renderer); this.i = 0; this.at = new THREE.Vector3(1e9, 0, 0); this.t = 0; this.out = null; this.busy = false; this.count = 0; }
  /** level: 0 sky only, 1 one face now and then, 2 more often. mats receive the map; hide is switched off while the faces are drawn. */
  update(dt, P, level, mats, hide, inside) {
    if (!level || inside) { if (this.on) { for (const m of mats) { m.envMap = null; m.needsUpdate = true; } this.on = false; } return; } this.t -= dt; if (!this.busy) { if (this.t > 0 && Math.hypot(P.x - this.at.x, P.z - this.at.z) < 25) return; this.busy = true; this.i = 0; this.at.set(P.x, P.y + 1.3, P.z); this.cam.position.copy(this.at); this.cam.updateMatrixWorld(true); if (this.cam.coordinateSystem !== this.r.coordinateSystem) { this.cam.coordinateSystem = this.r.coordinateSystem; this.cam.updateCoordinateSystem(); this.cam.updateMatrixWorld(true); } }
    if ((this.k = (this.k || 0) + 1) % (level > 1 ? 1 : 3)) return; const r = this.r, sh = r.shadowMap.autoUpdate, old = r.getRenderTarget(), vis = hide.map(o => o.visible); r.shadowMap.autoUpdate = false; hide.forEach(o => { o.visible = false; }); r.setRenderTarget(this.rt, this.i); r.clear(); r.render(this.scene, this.cam.children[this.i]); hide.forEach((o, i) => { o.visible = vis[i]; }); r.setRenderTarget(old); r.shadowMap.autoUpdate = sh;
    if (++this.i < 6) return; this.busy = false; this.count++; this.t = level > 1 ? 1.2 : 4; this.out = this.pm.fromCubemap(this.rt.texture, this.out); for (const m of mats) { if (!m.envMap) m.needsUpdate = true; m.envMap = this.out.texture; m.envMapIntensity = 1; } this.on = true;
  }
}
