// Artificial light at night. Every lamp, shop window, headlight and beacon around the player is drawn into two small textures seen from
// above, and every standard material reads them. The ground, a wall, a coat and a car under the same lamp therefore get the same light,
// with one lookup instead of hundreds of light sources. The nearest lamp is a real spot light, because it is the one that needs shadows.
import * as THREE from 'three';
import { groundHeight } from './data.js';

const SIZE = 512, SPAN = 260, MAX = 900;
/** Shared by reference with every material: [cx, cz, span, strength] and [base height, 0, 0, 0]. */
const DATA = new Float32Array(8), MAPS = { 0: null, 1: null, length: 2 };
{
  const C = THREE.ShaderChunk, lib = THREE.ShaderLib.physical; lib.uniforms.uLampT = { value: MAPS }; lib.uniforms.uLampA = { value: DATA };
  // Only the physical fragment shader declares STANDARD, so the other materials do not see any of this.
  C.lights_physical_pars_fragment += `
uniform sampler2D uLampT[2]; uniform vec4 uLampA[2];
vec3 lampWorld(){ return cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz; }
/** Bump from a height that a shader has already worked out. */
vec3 bumpFrom(float h,vec3 n){ vec3 p=-vViewPosition, dx=dFdx(p), dy=dFdy(p); vec3 r1=cross(dy,n), r2=cross(n,dx); float d=dot(dx,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*n-g); }`;
  C.lights_fragment_end = `
#if defined( STANDARD ) && defined( RE_Direct )
  if(uLampA[0].w>.001){ vec3 lw=lampWorld(); vec2 lu=(lw.xz-uLampA[0].xy)/uLampA[0].z+.5, le=abs(lu-.5); float edge=1.-smoothstep(.44,.5,max(le.x,le.y));
    if(edge>0.){ vec4 a=texture2D(uLampT[0],lu), b=texture2D(uLampT[1],lu); if(a.w>1e-4){
      vec3 d=vec3(a.x/a.w,uLampA[1].x+a.y/a.w-lw.y,a.z/a.w); float q=dot(d.xz,d.xz), r=clamp((q+b.w/a.w)/(q+d.y*d.y+.35),0.,5.); vec3 l=normalize(d+vec3(0.,1e-3,0.)), e=b.rgb*r*edge*uLampA[0].w*mix(.06,1.,smoothstep(-.2,.4,l.y));
      IncidentLight lampL; lampL.color=e; lampL.direction=normalize((viewMatrix*vec4(l,0.)).xyz); lampL.visible=true; RE_Direct(lampL,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
      #if defined( RE_IndirectDiffuse )
      irradiance+=e*.2;
      #endif
    } } }
#endif
` + C.lights_fragment_end;
}

const LED = [1, .84, .64], WARM = [1, .70, .40], SHOP = [1, .88, .70];
export class LampField {
  constructor(W, renderer, scene) {
    this.r = renderer; this.W = W; this.cx = 1e9; this.cz = 1e9; this.n = 0; this.cells = new Map(); this.hour = 12;
    const add = l => { const k = Math.floor(l.x / 65) * 9973 + Math.floor(l.z / 65); let a = this.cells.get(k); if (!a) this.cells.set(k, a = []); a.push(l); return l; }; this.addLamp = add;
    for (let i = 0; i < W.lamps.length; i += 3) { const yaw = W.lamps[i + 2] / 100, x = W.lamps[i] / 10 + Math.sin(yaw) * 1.6, z = W.lamps[i + 1] / 10 + Math.cos(yaw) * 1.6; add({ x, z, y: groundHeight(W.lamps[i] / 10, W.lamps[i + 1] / 10) + 6.6, h: 6.6, c: LED, i: 230, r: 27, post: 1 }); }
    for (const l of W.plamps || []) add({ x: l.x, z: l.z, y: groundHeight(l.x, l.z) + 3.5, h: 3.5, c: WARM, i: 62, r: 17, post: 1 });
    for (const s of W.shops) { const x = s.x + Math.sin(s.yaw) * 1.1, z = s.z + Math.cos(s.yaw) * 1.1; add({ x, z, y: groundHeight(x, z) + 2.5, h: 2.5, c: SHOP, i: 11, r: 9, shop: s }); }
    for (const l of W.glows || []) add({ i: 6, r: 9, c: WARM, ...l, h: l.y - groundHeight(l.x, l.z) });
    this.rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { count: 2, type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); MAPS[0] = this.rt.textures[0]; MAPS[1] = this.rt.textures[1];
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.A = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); this.B = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('la', this.A); g.setAttribute('lb', this.B); g.instanceCount = 0;
    this.m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { v: { value: DATA } },
      vertexShader: 'precision highp float; in vec3 position; in vec4 la,lb; uniform vec4 v[2]; out vec2 q; flat out vec4 A,B; void main(){ A=la; B=lb; q=position.xy*lb.w; gl_Position=vec4((la.xy+q-v[0].xy)/v[0].z*2.,0.,1.); }',
      // The weight is what a flat floor under the lamp would receive; x, y, z hold the way back to the lamp, weighted.
      fragmentShader: 'precision highp float; in vec2 q; flat in vec4 A,B; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main(){ float d2=dot(q,q), f=1.-d2/(B.w*B.w); if(f<=0.) discard; float w=f*f/(d2+A.w*A.w); vec3 c=B.rgb*w; float k=max(c.r,max(c.g,c.b)); o0=vec4(-q.x*k,A.z*k,-q.y*k,k); o1=vec4(c,A.w*A.w*k); }' });
    const o = new THREE.Mesh(g, this.m); o.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(o); this.cam = new THREE.Camera();
    // The lamp whose shadows can be seen.
    const L = this.spot = new THREE.SpotLight(0xffffff, 0, 26, 1.2, .55, 2); L.color.setRGB(...LED); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.camera.near = .4; L.shadow.camera.far = 24; L.shadow.bias = -.0006; L.shadow.normalBias = .03; L.shadow.radius = 3; L.shadow.autoUpdate = false; scene.add(L, L.target); this.own = null; this.f = 0;
  }
  /** Lamps in a square around a point. */
  *around(x, z, r) { for (let i = Math.floor((x - r) / 65); i <= Math.floor((x + r) / 65); i++) for (let j = Math.floor((z - r) / 65); j <= Math.floor((z + r) / 65); j++) for (const l of this.cells.get(i * 9973 + j) || []) yield l; }
  open(s) { const h = this.hour; return h >= s.open && h < s.close || s.close > 24 && h < s.close - 24; }
  put(n, x, z, y, h, c, i, r) { if (n >= MAX) return n; const a = this.A.array, b = this.B.array, k = n * 4; a[k] = x; a[k + 1] = z; a[k + 2] = y - DATA[4]; a[k + 3] = Math.max(.6, h); b[k] = c[0] * i; b[k + 1] = c[1] * i; b[k + 2] = c[2] * i; b[k + 3] = r; return n + 1; }
  /** moving: [{x, z, y, h, c, i, r}] for this frame. inside switches the whole field off. */
  update(dt, P, night, hour, inside, moving = [], shadows = true) {
    this.hour = hour; const k = inside ? 0 : THREE.MathUtils.smoothstep(night, .25, .8); DATA[3] = k; if (k <= .001) { this.spot.intensity = 0; this.own = null; this.f = 0; return; }
    const tx = SPAN / SIZE * 8; DATA[0] = Math.round(P.x / tx) * tx; DATA[1] = Math.round(P.z / tx) * tx; DATA[2] = SPAN; DATA[4] = Math.round((P.y || 0) / 8) * 8;
    let b = null, bd = 17; if (shadows) for (const l of this.around(P.x, P.z, 18)) if (l.post) { const d = Math.hypot(l.x - P.x, l.z - P.z) * (l === this.own ? .8 : 1); if (d < bd) { bd = d; b = l; } }
    if (b !== this.own) { this.f = Math.max(0, this.f - dt * 3.5); if (this.f <= 0) this.own = b; } else if (b) this.f = Math.min(1, this.f + dt * 2.5); const O = this.own, S = this.spot;
    if (O && this.f > 0) { S.position.set(O.x, O.y, O.z); S.target.position.set(O.x, O.y - 5, O.z + .01); S.target.updateMatrixWorld(); S.color.setRGB(...O.c); S.intensity = O.i * this.f * k; S.distance = O.r + 2; S.shadow.needsUpdate = true; } else S.intensity = 0;
    let n = 0; for (const l of this.around(P.x, P.z, SPAN / 2 + 24)) { if (l.shop && !this.open(l.shop)) continue; if (l.on && !l.on(hour)) continue; n = this.put(n, l.x, l.z, l.y, l.h, l.c, l === O ? l.i * (1 - this.f) : l.i, l.r); } for (const l of moving) n = this.put(n, l.x, l.z, l.y, l.h, l.c, l.i, l.r);
    this.n = n; this.g.instanceCount = n; this.A.clearUpdateRanges(); this.B.clearUpdateRanges(); this.A.addUpdateRange(0, n * 4); this.B.addUpdateRange(0, n * 4); this.A.needsUpdate = this.B.needsUpdate = true;
    const r = this.r, t = r.getRenderTarget(), c = r.getClearColor(col), a = r.getClearAlpha(), sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setClearColor(0, 0); r.setRenderTarget(this.rt); r.clear(); r.render(this.s, this.cam); r.setRenderTarget(t); r.setClearColor(c, a); r.shadowMap.autoUpdate = sh;
  }
}
const col = new THREE.Color();
