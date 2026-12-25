// Sun, sky dome, clouds, weather and exposure for latitude 38.69 N.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './data.js';
import { env, noiseGLSL } from './terrain.js';
const LAT = 38.69 * Math.PI / 180, DECL = 6 * Math.PI / 180;
const C = h => new THREE.Color(h);
export const WEATHER = [{ cloud: .22, fog: 1, rain: 0, sun: 1 }, { cloud: .82, fog: 1.7, rain: 0, sun: .35 }, { cloud: 1, fog: 3.2, rain: 1, sun: .12 }, { cloud: .7, fog: 13, rain: 0, sun: .3 }];
export class Sky {
  constructor(scene, renderer) {
    this.scene = scene; this.r = renderer; this.w = { ...WEATHER[0] }; this.kind = 0; this.dir = new THREE.Vector3(0, 1, 0); this.fogCol = new THREE.Color(); this.sunCol = new THREE.Color();
    this.u = { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunD: { value: this.dir }, sunC: { value: new THREE.Color() }, cloud: { value: .2 }, t: env.uTime, night: env.uNight };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: this.u, vertexShader: 'varying vec3 vD; void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 vD; uniform vec3 zen,hor,sunD,sunC; uniform float cloud,t,night; ${noiseGLSL}
      void main(){ vec3 d=normalize(vD); float h=max(d.y,0.); vec3 c=mix(hor,zen,pow(smoothstep(0.,.62,h),.55)); float s=max(dot(d,sunD),0.); c+=sunC*(pow(s,1400.)*28.*(1.-cloud*.8)+pow(s,60.)*.30+pow(s,7.)*.13); 
      if(night>.02&&d.y>0.){ vec3 q=floor(d*190.); float st=fract(sin(dot(q,vec3(12.98,78.2,37.7)))*43758.5); vec3 f=fract(d*190.)-.5; c+=vec3(.8,.87,1.)*step(.9972,st)*smoothstep(.42,.05,length(f))*night*(1.-cloud)*.9; }
      if(d.y>.015){ vec2 p=d.xz/(d.y+.09)*1.25+vec2(t*.004,t*.0015); float n=fbm(p)*.75+fbm(p*2.7+3.)*.33; float k=smoothstep(1.02-cloud*.78,1.32-cloud*.7,n*1.5); float lit=smoothstep(.25,.8,fbm(p+sunD.xz*.12)); vec3 cc=mix(hor*.72+zen*.12,hor*1.0+sunC*.34,1.-lit*.75); c=mix(c,cc,k*smoothstep(.015,.2,d.y)*.92); } gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    m.toneMapped = true; this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); this.dome.frustumCulled = false; this.dome.renderOrder = -10; this.dome.scale.setScalar(50); scene.add(this.dome);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(2048, 2048); s.camera.near = 10; s.camera.far = 620; s.bias = -.0004; s.normalBias = .06; this.setShadow(110); scene.add(this.sun, this.sun.target); this.hemi = new THREE.HemisphereLight(0xffffff, 0x887766, 1); scene.add(this.hemi); scene.fog = new THREE.FogExp2(0xffffff, .0001);
    this.pm = new THREE.PMREMGenerator(renderer); this.envScene = new THREE.Scene(); this.envDome = new THREE.Mesh(this.dome.geometry, m); this.envDome.scale.setScalar(50); this.envScene.add(this.envDome); const g = new THREE.Mesh(new THREE.CircleGeometry(40, 20), new THREE.MeshBasicMaterial({ color: 0x4a4438 })); g.rotation.x = -Math.PI / 2; g.position.y = -3; this.ground = g; this.envScene.add(g); this.lastEnv = -9;
    const n = 1400, P = new Float32Array(n * 6); this.rp = [...Array(n)].map(() => [Math.random() * 40 - 20, Math.random() * 18, Math.random() * 40 - 20]); const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(P, 3)); this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xb9c4cc, transparent: true, opacity: .32, depthWrite: false })); this.rain.frustumCulled = false; this.rain.visible = false; scene.add(this.rain);
  }
  setShadow(r) { const c = this.sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; this.sr = r; c.updateProjectionMatrix(); }
  update(dt, hour, focus, cam, inside) {
    const W = WEATHER[this.kind], k = Math.min(1, dt * .35); for (const q in W) this.w[q] = lerp(this.w[q], W[q], k); const w = this.w;
    const H = (hour - 13.6) / 24 * 2 * Math.PI, sy = Math.sin(LAT) * Math.sin(DECL) + Math.cos(LAT) * Math.cos(DECL) * Math.cos(H), ea = -Math.cos(DECL) * Math.sin(H), no = Math.cos(LAT) * Math.sin(DECL) - Math.sin(LAT) * Math.cos(DECL) * Math.cos(H);
    const day = smooth(-.10, .16, sy), gold = smooth(-.14, .03, sy) * (1 - smooth(.08, .42, sy)), night = 1 - smooth(-.12, .05, sy); env.uNight.value = night; env.uWet.value = lerp(env.uWet.value, w.rain > .5 ? 1 : 0, Math.min(1, dt * .12)); this.night = night; this.day = day;
    const z = C(0x060a16).lerp(C(0x2a5f9e), day).lerp(C(0x3c4f79), gold * .55), h = C(0x111827).lerp(C(0xa9c1d2), day).lerp(C(0xf0a468), gold * .78), grey = C(0x10141b).lerp(C(0x9aa3a9), day); z.lerp(grey, w.cloud * .72); h.lerp(grey.clone().multiplyScalar(1.12), w.cloud * .72); this.u.zen.value.copy(z); this.u.hor.value.copy(h); this.u.cloud.value = w.cloud;
    this.sunCol.copy(C(0xfff3e0).lerp(C(0xff9a4d), gold)); this.u.sunC.value.copy(this.sunCol).multiplyScalar(day * w.sun); this.dir.set(ea, sy, -no).normalize(); const moon = sy < -.05, L = moon ? new THREE.Vector3(-ea * .6, .75, .5).normalize() : this.dir;
    this.sun.color.copy(moon ? C(0x8fa9d6) : this.sunCol); this.sun.intensity = inside ? 0 : moon ? .34 * (1 - w.cloud * .6) : 4.3 * smooth(-.02, .22, sy) * w.sun; const tx = this.sr * 2 / this.sun.shadow.mapSize.x * 4, fx = Math.round(focus.x / tx) * tx, fz = Math.round(focus.z / tx) * tx; this.sun.target.position.set(fx, focus.y, fz); this.sun.position.set(fx, focus.y, fz).addScaledVector(L, 300); this.sun.castShadow = this.sun.intensity > .1 && !inside;
    this.hemi.color.copy(z).lerp(h, .6).lerp(C(0xfff4e4), .38 * day + .1); this.hemi.groundColor.copy(C(0x6b5a45)).multiplyScalar(.35 + .6 * day); this.hemi.intensity = inside ? .34 : .95 + .22 * day + .45 * gold; this.scene.environmentIntensity = inside ? .22 : .42 + .43 * day; this.fogCol.copy(h).lerp(z, .12); this.scene.fog.color.copy(this.fogCol); this.scene.fog.density = inside ? 0 : .000085 * w.fog * (1 + gold * .5); this.r.toneMappingExposure = inside ? 1.1 : lerp(1.25, 1.02, day) + gold * .12;
    this.dome.position.copy(cam.position); if (Math.abs(hour - this.lastEnv) > .3 || this.lastKind !== Math.round(w.cloud * 6)) { this.lastEnv = hour; this.lastKind = Math.round(w.cloud * 6); this.ground.material.color.copy(C(0x5a5143)).multiplyScalar(.08 + .9 * day); const rt = this.pm.fromScene(this.envScene, .02, .1, 100); this.scene.environment = rt.texture; this.rt?.dispose(); this.rt = rt; }
    const rn = w.rain > .15 && !inside; this.rain.visible = rn; if (rn) { const a = this.rain.geometry.attributes.position, P = a.array; this.rain.material.opacity = .3 * w.rain; this.rp.forEach((p, i) => { p[1] -= dt * 17; if (p[1] < -5) p[1] += 20; const x = cam.position.x + ((p[0] - cam.position.x) % 40 + 60) % 40 - 20, zz = cam.position.z + ((p[2] - cam.position.z) % 40 + 60) % 40 - 20, y = cam.position.y + p[1] - 4; P.set([x, y, zz, x + .03, y + .55, zz + .02], i * 6); }); a.needsUpdate = true; }
  }
}
