// Terrain tiles whose roads, pavements and plazas are painted from vector data on the GPU.
import * as THREE from 'three';
import { onlyOnCard } from './build3d.js';
import { holesNear } from './cuts.js';
import { INNER, OUTER, COVER, FLAG, groundHeight, coverAt, patchAt, deckAt, nearestEdge, edgeY, hash } from './data.js';

export const TILE = 250, FINE = 170;   // levelled streets are drawn at full detail within FINE metres
// Linear-space ground tints per land-cover class.
const TINT = [[.33, .26, .15], [.36, .25, .13], [.30, .215, .12], [.27, .255, .235], [.165, .185, .075], [.25, .235, .21], [.215, .195, .105], [.29, .27, .24], [.05, .10, .11], [.31, .20, .11], [.40, .36, .31], [.13, .30, .12], [.105, .105, .11], [.45, .33, .18]];
const M = 6;                                            // distance-field reach in metres

export const env = { uNight: { value: 0 }, uWet: { value: 0 }, uTime: { value: 0 } };
const noiseGLSL = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 j=mod(i+1.,337.);i=mod(i,337.);return mix(mix(h21(i),h21(vec2(j.x,i.y)),f.x),mix(h21(vec2(i.x,j.y)),h21(j),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.25+vn(p*4.01+3.7)*.125+vn(p*8.1+1.3)*.0625;}`;
export { noiseGLSL };

export class Terrain {
  constructor(W, scene, renderer) {
    Object.assign(this, { W, scene, renderer }); this.near = new Map(); this.group = new THREE.Group(); scene.add(this.group);
    this.buildPainter(); this.globalPaint(); this.base = this.material(null); this.meshes = new Map();
    this.buildFar(); this.nearRadius = 700;
  }
  buildPainter() {
    const W = this.W, seg = []; 
    for (const e of W.edges) {
      const ch = e.c === 9 ? 2 : e.c >= 10 ? 3 : 0;
      for (let k = 0; k < e.pts.length - 2; k += 2) if (e.decks) {   // a deck is drawn by its own mesh: paint only the parts that touch the ground
        const a = e.cum[k / 2], L = e.cum[k / 2 + 1] - a, n = Math.max(1, Math.ceil(L / 2)), at = t => [e.pts[k] + (e.pts[k + 2] - e.pts[k]) * t, e.pts[k + 1] + (e.pts[k + 3] - e.pts[k + 1]) * t];
        for (let q = 0; q < n; q++) if (!deckAt(e, a + L * (q + .5) / n)) seg.push(...at(q / n), ...at((q + 1) / n), e.w / 2, e.sw, ch);
      } else seg.push(e.pts[k], e.pts[k + 1], e.pts[k + 2], e.pts[k + 3], e.w / 2, e.sw, ch);
    }
    const n = seg.length / 7, A = new Float32Array(n * 4), B = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { A.set(seg.slice(i * 7, i * 7 + 4), i * 4); B.set(seg.slice(i * 7 + 4, i * 7 + 7), i * 3); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('sa', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('sb', new THREE.InstancedBufferAttribute(B, 3)); g.instanceCount = n;
    const mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide,
      uniforms: { rect: { value: new THREE.Vector4() } },
      vertexShader: `attribute vec4 sa; attribute vec3 sb; uniform vec4 rect; varying vec2 vP; varying vec4 vA; varying vec3 vB;
        void main(){ vec2 a=sa.xy,b=sa.zw,d=b-a; float l=max(length(d),.001); d/=l; vec2 n=vec2(-d.y,d.x); float R=sb.x+sb.y+${M}.0;
        vec2 p=(position.x<0.?a-d*R:b+d*R)+n*position.y*R; vP=p; vA=sa; vB=sb; gl_Position=vec4((p-rect.xy)/rect.zw*2.-1.,0.,1.); }`,
      fragmentShader: `varying vec2 vP; varying vec4 vA; varying vec3 vB;
        void main(){ vec2 ab=vA.zw-vA.xy; float t=clamp(dot(vP-vA.xy,ab)/max(dot(ab,ab),1e-5),0.,1.); float d=distance(vP,vA.xy+ab*t);
        float r=clamp(.5+(vB.x-d)/${2 * M}.0,0.,1.), s=clamp(.5+(vB.x+vB.y-d)/${2 * M}.0,0.,1.);
        gl_FragColor = vB.z<1. ? vec4(r, vB.y>0.?s:0.,0.,0.) : vB.z<2.5 ? vec4(0.,0.,r,0.) : vec4(0.,0.,0.,r); }`
    });
    this.segMesh = new THREE.Mesh(g, mat); this.segMesh.frustumCulled = false;
    // Mapped areas (parks, plazas, car parks, pitches, water) as flat colour, class packed in alpha.
    const pos = [], col = [];
    for (const a of W.areas) {
      const v = []; for (let i = 0; i < a.ring.length; i += 2) v.push(new THREE.Vector2(a.ring[i], a.ring[i + 1]));
      let f; try { f = THREE.ShapeUtils.triangulateShape(v, []); } catch { continue; }
      const c = TINT[a.k]; for (const t of f) for (const q of t) { pos.push(v[q].x, v[q].y, 0); col.push(c[0], c[1], c[2], .1 + a.k * .06); }
    }
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ag.setAttribute('col', new THREE.Float32BufferAttribute(col, 4));
    this.areaMesh = new THREE.Mesh(ag, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { rect: { value: new THREE.Vector4() } },
      vertexShader: 'attribute vec4 col; uniform vec4 rect; varying vec4 vC; void main(){vC=vec4(sqrt(col.rgb),col.a);gl_Position=vec4((position.xy-rect.xy)/rect.zw*2.-1.,0.,1.);}', fragmentShader: 'varying vec4 vC; void main(){gl_FragColor=vC;}' }));
    this.areaMesh.frustumCulled = false;
    const L = W.lamps, lg = new THREE.InstancedBufferGeometry(); lg.setAttribute('position', g.attributes.position); lg.setIndex([0, 1, 2, 0, 2, 3]);
    const pl = W.plamps || [], la = new Float32Array(L.length / 3 * 2 + pl.length * 2); pl.forEach((l, i) => { la[L.length / 3 * 2 + i * 2] = l.x; la[L.length / 3 * 2 + i * 2 + 1] = l.z; }); for (let i = 0; i < L.length / 3; i++) { const yaw = L[3 * i + 2] / 100; la[2 * i] = L[3 * i] / 10 + Math.sin(yaw) * 1.6; la[2 * i + 1] = L[3 * i + 1] / 10 + Math.cos(yaw) * 1.6; }
    lg.setAttribute('lp', new THREE.InstancedBufferAttribute(la, 2)); lg.instanceCount = la.length / 2;
    this.lampMesh = new THREE.Mesh(lg, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { rect: { value: new THREE.Vector4() } },
      vertexShader: 'attribute vec2 lp; uniform vec4 rect; varying vec2 vq; void main(){vq=position.xy;gl_Position=vec4((lp+position.xy*17.-rect.xy)/rect.zw*2.-1.,0.,1.);}', fragmentShader: 'varying vec2 vq; void main(){float r2=dot(vq,vq)*8.;float a=max(0.,1.-dot(vq,vq));gl_FragColor=vec4(a*a*.8/(1.+r2*.28));}' }));
    this.lampMesh.frustumCulled = false; this.pcam = new THREE.Camera(); this.pscene = new THREE.Scene();
  }
  paint(mesh, w, h, rect, linear) {
    const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8 }), r = this.renderer;
    mesh.material.uniforms.rect.value.copy(rect); this.pscene.clear(); this.pscene.add(mesh);
    const c = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(), old = r.getRenderTarget(); r.setClearColor(0, 0); r.setRenderTarget(rt); r.clear(); r.render(this.pscene, this.pcam); r.setRenderTarget(old); r.setClearColor(c, a); return rt;
  }
  globalPaint() {
    const x0 = INNER.x0, z0 = INNER.z0; this.rectG = new THREE.Vector4(x0, z0, 8000, 10500); const max = Math.min(this.renderer.capabilities.maxTextureSize, 4096), w = Math.round(max * .76);
    this.gs = this.paint(this.segMesh, w, max, this.rectG); this.ga = this.paint(this.areaMesh, w >> 1, max >> 1, this.rectG); this.gl = this.paint(this.lampMesh, w >> 2, max >> 2, this.rectG);
  }
  material(tex) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0 });
    const u = { tS: { value: (tex ? tex.s : this.gs).texture }, tA: { value: (tex ? tex.a : this.ga).texture }, tL: { value: (tex ? tex.l : this.gl).texture }, rect: { value: tex ? tex.rect : this.rectG }, uNear: { value: tex ? 1 : 0 }, ...env };
    m.customProgramCacheKey = () => 'terrain';
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; attribute float cls; varying float vCls; varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position; vCls=cls; vUp=normal.y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW; varying float vCls; varying float vUp; uniform sampler2D tS,tA,tL; uniform vec4 rect; uniform float uNear,uNight,uWet; float gRough; float gLamp; float pudG=0.; ${noiseGLSL}
        vec3 tiles(vec2 p,vec3 c,float s,float fade){vec2 q=p/s,f=abs(fract(q)-.5);float g=smoothstep(.5,.46,max(f.x,f.y));float v=h21(mod(floor(q),337.));return mix(c,c*(.80+.2*g)*(.93+.14*v),fade);}`)
      .replace('#include <color_fragment>', `
        vec2 uv=(vW.xz-rect.xy)/rect.zw; vec4 S=texture2D(tS,uv); vec4 A=texture2D(tA,uv); gLamp=min(texture2D(tL,uv).r,1.); vec4 D=(S-.5)*${2 * M}.0; float inside=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
        if(inside<.5){S=vec4(0.);A=vec4(0.);D=vec4(-6.);gLamp=0.;}
        float dist=length(vViewPosition), fade=1.-smoothstep(25.,90.,dist); vec2 p=vW.xz;
        float n1=fbm(p*.045), n2=fbm(p*.6), n3=vn(p*7.);
        vec3 c=vColor.rgb; gRough=.96;
        float farm=step(.5,vCls)*step(vCls,1.5);
        float n4=vn(vec2(p.x*23.+n3*2.,p.y*23.)), n5=vn(p*57.); float near2=1.-smoothstep(6.,26.,dist); c*=.72+.62*n1; c*=mix(1.,.66+.4*n4+.3*n5,near2); c*=mix(1.,.82+.36*n2,.8); c*=mix(1.,.86+.28*n3,fade);
        float dryg=step(vCls,.5)+step(5.5,vCls)*step(vCls,6.5); c=mix(c,vec3(.17,.17,.075),dryg*smoothstep(.42,.62,fbm(p*.02+9.))*.45);
        c=mix(c,c*(.86+.14*sin(p.x*1.3+p.y*.9)),farm*fade);
        float urb=step(${COVER.URBAN-.5},vCls)*step(vCls,${COVER.URBAN+.5}); { float pk=smoothstep(.36,.40,fbm(p*.03+21.)); vec3 pave=mix(vec3(.335,.315,.285),vec3(.40,.355,.295),step(.5,fbm(p*.013+5.)))*(.84+.26*n2)*(1.+(n4-.5)*.16*near2); vec3 conc=vec3(.30,.29,.27)*(.8+.3*n2)*(1.-.25*smoothstep(.02,.0,abs(fract(p.x/3.)-.5)*3.)*fade); c=mix(c,mix(conc,tiles(p,pave,.4,fade),pk),urb); }
        // Colour and class come from the strongest of the four texels around, so outlines do not darken where the filter blends with nothing.
        ivec2 sz=textureSize(tA,0), ib=ivec2(floor(uv*vec2(sz)-.5)); vec4 bA=vec4(0.); for(int k=0;k<4;k++){ vec4 q=texelFetch(tA,clamp(ib+ivec2(k&1,k>>1),ivec2(0),sz-1),0); if(q.a>bA.a) bA=q; } bA*=inside;
        float cov=A.a/max(bA.a,.01), hasA=smoothstep(.3,.7,cov)*step(.05,bA.a), ac=(bA.a-.1)/.06; vec3 a=bA.rgb*bA.rgb; if(hasA>.001){ float gr=step(3.5,ac)*step(ac,4.5), pl=step(9.5,ac)*step(ac,10.5), wt=step(7.5,ac)*step(ac,8.5);
          a*=mix(1.,.7+.6*n2,gr); a*=mix(1.,.82+.36*n3,gr*fade); a*=mix(1.,.5+.62*n4+.42*n5,gr*near2); a=mix(a,a*vec3(1.5,1.25,.9),gr*smoothstep(.45,.75,n1)*.5); a=mix(a,tiles(p,a,.6,fade),pl); a*=.9+.2*n2; c=mix(c,a,hasA); if(wt>.5&&uNear>.5) gRough=.12; }
        { float st=smoothstep(.74,.6,vUp); if(st>0.&&uNear>.5){ vec2 q=vec2(p.x+p.y,vW.y); vec3 ms=tiles(q,mix(vec3(.36,.335,.30),vec3(.42,.39,.33),n2)*(.75+.35*n1),.55,fade); c=mix(c,ms,st); } }   // retaining slopes read as masonry
        float aa=max(fwidth(D.r),.03);
        float dirt=smoothstep(-.7,.5,D.b); c=mix(c,vec3(.36,.285,.185)*(.75+.45*n2),dirt*.85);
        float foot=smoothstep(-aa,aa,D.a); vec3 pv=vec3(.42,.375,.315)*(.84+.24*n2)*(1.+(n4-.5)*.14*near2); c=mix(c,tiles(p,pv,.4,fade),foot);
        float walk=smoothstep(-aa,aa,D.g); vec3 sw=vec3(.375,.35,.315)*(.82+.3*n2)*(1.+(n4-.5)*.14*near2); c=mix(c,tiles(p,sw,.3,fade),walk);
        float curb=smoothstep(-.17-aa,-.17+aa,D.r)*step(.001,S.g); c=mix(c,vec3(.50,.49,.47)*(.85+.2*n3),curb*(1.-smoothstep(40.,140.,dist)));
        float road=smoothstep(-aa,aa,D.r); float patchy=smoothstep(.56,.6,fbm(p*.11+40.)); float crack=smoothstep(.007,.0,abs(fbm(p*1.9)-.47))*fade*smoothstep(.55,.7,fbm(p*.05+11.))*.6; float grit=vn(p*31.)*vn(p*17.+4.);
        vec3 as=vec3(.088,.087,.088)*(.78+.4*n2)*(1.-.22*patchy)*(.86+.28*n3*fade)*(1.+(grit-.25)*.55*fade)*(1.-.5*crack); as*=mix(.72,1.,smoothstep(0.,.45,D.r)*step(.001,S.g)+step(S.g,.001));
        { vec2 cl=floor(p/vec2(13.,17.)), lp=p-(cl+.5)*vec2(13.,17.)-(vec2(h21(mod(cl,331.)),h21(mod(cl+7.,331.)))-.5)*vec2(7.,10.); float md=length(lp), mh=smoothstep(.35,.33,md)*step(.45,h21(mod(cl+3.,331.))), rg=.75+.25*step(.5,fract((lp.x+lp.y)*9.))*step(.5,fract((lp.x-lp.y)*9.)); as=mix(as,vec3(.10,.098,.095)*rg,mh*fade); as*=1.-.5*smoothstep(.03,.0,abs(md-.36))*fade*step(.45,h21(mod(cl+3.,331.))); vec2 pc=abs(lp-vec2(2.4,1.))-vec2(.5+h21(mod(cl+11.,331.))*1.6,.45+h21(mod(cl+13.,331.))); float pt=step(max(pc.x,pc.y),0.)*step(.6,h21(mod(cl+17.,331.))); as*=1.-.28*pt; as*=1.-.4*smoothstep(.03,0.,abs(max(pc.x,pc.y)))*step(.6,h21(mod(cl+17.,331.)))*fade; }
        c=mix(c,as,road); gRough=mix(gRough,.88,road);
        float wetm=uWet*(1.-.55*(1.-road)*(1.-walk)); float pud=smoothstep(.5,.62,fbm(p*.23+3.))*uWet; pudG=pud; c*=1.-.42*wetm; gRough=mix(gRough,mix(.42,.08,pud),wetm);
        diffuseColor.rgb=c;`)
      .replace('float roughnessFactor = roughness;', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', '{ float k=1.-smoothstep(9.,34.,dist); if(k>0.) normal=bumpFrom(dot(diffuseColor.rgb,vec3(.33))*.085*k*(1.-.8*uWet*pudG),normal); }')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb*vec3(1.,.80,.58)*gLamp*uNight*.62*smoothstep(.40,.5,max(abs(vW.x-uLampA[0].x),abs(vW.z-uLampA[0].y))/max(uLampA[0].z,1.));');
    };
    m.userData.u = u; return m;
  }
  /** One 250 m tile. fine: 5 m cells, with 1.25 m cells inside regraded blocks; otherwise a single 50 m grid. */
  tileGeo(...a) { const g = this.geoSteps(...a); let r; do r = g.next(); while (!r.done); return r.value; }
  *geoSteps(ti, tj, fine) {
    const P = [], N = [], C = [], K = [], idx = [], X0 = INNER.x0 + 2.5 + ti * TILE, Z0 = INNER.z0 + 2.5 + tj * TILE, xm = INNER.x0 + INNER.nc * 5 - 2.6, zm = INNER.z0 + INNER.nr * 5 - 2.6;
    const grid = (x0, z0, n, st) => {
      const s = P.length / 3, M = n + 1, e = Math.min(st, 5);
      for (let r = 0; r < M; r++) for (let c = 0; c < M; c++) {
        const x = Math.min(x0 + c * st, xm), z = Math.min(z0 + r * st, zm), hx = groundHeight(x + e, z) - groundHeight(x - e, z), hz = groundHeight(x, z + e) - groundHeight(x, z - e), l = Math.hypot(hx, hz, 2 * e), k = coverAt(x, z); P.push(x, groundHeight(x, z), z); N.push(-hx / l, 2 * e / l, -hz / l); C.push(...TINT[k]); K.push(k);
      }
      const H = holesNear(this.W, x0, z0, x0 + n * st, z0 + n * st); for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const a = s + r * M + c; if (H.length && st < 2 && H.some(h => h.test(x0 + (c + .5) * st, z0 + (r + .5) * st))) continue; idx.push(a, a + M, a + 1, a + 1, a + M, a + M + 1); }   // same diagonal as groundHeight()
      return s;
    };
    if (fine) for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) { const p = patchAt(ti * 10 + c, tj * 10 + r); p && (fine > 1 || !p.soft) ? grid(X0 + c * 25, Z0 + r * 25, 20, 1.25) : grid(X0 + c * 25, Z0 + r * 25, 5, 5); if (c % 3 === 2) yield; }
    else grid(X0, Z0, 5, 50);
    if (fine) for (const q of this.W.sod?.get(ti + ',' + tj) || []) { const s = P.length / 3; for (const [x, y, z] of q) { const k = coverAt(x, z); P.push(x, y, z); N.push(0, 1, 0); C.push(...TINT[k]); K.push(k); } idx.push(s, s + 1, s + 2, s, s + 2, s + 3); }
    const st = fine ? 5 : 50, n = TILE / st, drop = fine ? 5 : 9;       // skirts hide the seams between levels of detail
    for (const [f, flip] of [[k => [k, 0], 0], [k => [k, n], 1], [k => [0, k], 1], [k => [n, k], 0]]) { const s = P.length / 3; for (let k = 0; k <= n; k++) { const [c, r] = f(k), x = Math.min(X0 + c * st, xm), z = Math.min(Z0 + r * st, zm), y = groundHeight(x, z), q = coverAt(x, z); for (const d of [0, drop]) { P.push(x, y - d, z); N.push(0, 1, 0); C.push(...TINT[q]); K.push(q); } if (k < n) { const a = s + 2 * k; flip ? idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3) : idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('cls', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(idx); return onlyOnCard(g);
  }
  buildFar() {
    this.tiles = [];
    for (let j = 0; j < 42; j++) for (let i = 0; i < 32; i++) { const m = new THREE.Mesh(this.tileGeo(i, j, 0), this.base); m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); this.tiles.push({ i, j, far: m, near: null, cx: INNER.x0 + 2.5 + (i + .5) * TILE, cz: INNER.z0 + 2.5 + (j + .5) * TILE }); }
    // Coarse surroundings to the edge of the source extent.
    const g = OUTER, n = 40, mat = this.base, ix0 = INNER.x0 + 30, ix1 = INNER.x0 + 7970, iz0 = INNER.z0 + 30, iz1 = INNER.z0 + 10470;
    for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) {
      const pos = [], col = [], cls = [], idx = [], N = n + 1;
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        const j = Math.min(a * n + c, g.nc - 1), i = Math.min(b * n + r, g.nr - 1), x = g.x0 + (j + .5) * 25, z = g.z0 + (i + .5) * 25, k = i * g.nc + j, inr = x > INNER.x0 + 5 && x < INNER.x0 + 7995 && z > INNER.z0 + 5 && z < INNER.z0 + 10495; pos.push(x, g.h[k] - (inr ? 6 : 0), z); const q = g.cover[k]; col.push(...TINT[q]); cls.push(q);
      }
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const v = r * N + c, x = pos[v * 3], z = pos[v * 3 + 2]; if (x > ix0 && x + 25 < ix1 && z > iz0 && z + 25 < iz1) continue; idx.push(v, v + N, v + 1, v + 1, v + N, v + N + 1); }
      if (!idx.length) continue;
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setAttribute('cls', new THREE.Float32BufferAttribute(cls, 1)); q.setIndex(idx); q.computeVertexNormals();
      const m = new THREE.Mesh(q, mat); m.matrixAutoUpdate = false; this.group.add(m);
    }
  }
  /** Refine tiles around the viewer; returns how many tiles still need work. */
  step(ms) { if (!this.job) return; const t0 = performance.now(); do { if (this.job.next().done) { this.job = null; return; } } while (performance.now() - t0 < ms); }
  /** One ground tile: mesh, three painted layers and road markings, a piece per step. */
  *tileSteps(t, lvl) {
    t.busy = 1; if (t.near) { const g = yield* this.geoSteps(t.i, t.j, lvl); t.near.geometry.dispose(); t.near.geometry = g; t.lvl = lvl; t.busy = 0; return; } const px = this.texSize || 512, rect = new THREE.Vector4(t.cx - TILE / 2 - 2, t.cz - TILE / 2 - 2, TILE + 4, TILE + 4), geo = yield* this.geoSteps(t.i, t.j, lvl); yield; const s = this.paint(this.segMesh, px, px, rect); yield; const a = this.paint(this.areaMesh, px, px, rect); yield; const l = this.paint(this.lampMesh, 128, 128, rect); yield; const mark = yield* this.markings(t); yield;
    t.lvl = lvl; t.tex = { rect, s, a, l }; t.near = new THREE.Mesh(geo, this.material(t.tex)); t.near.receiveShadow = true; t.near.matrixAutoUpdate = false; this.group.add(t.near); t.far.visible = false; t.mark = mark; if (mark) this.group.add(mark); t.busy = 0;
  }
  update(x, z, budget = 1) {
    const now = budget > 1; if (now) while (this.job) this.step(1e9); let pending = 0; const R = this.nearRadius; const want = [];
    for (const t of this.tiles) {
      const d = Math.max(Math.abs(t.cx - x), Math.abs(t.cz - z)) - TILE / 2;
      if (d < R && !t.near) want.push([d, t]); else if (t.near && d < R && t.lvl !== (d < FINE - (t.lvl > 1 ? -60 : 0) ? 2 : 1)) want.push([d + 1000, t]); else if (d > R + 200 && t.near && !t.busy) { this.group.remove(t.near); t.near.geometry.dispose(); t.near.material.dispose(); for (const k of ['s', 'a', 'l']) t.tex[k].dispose(); if (t.mark) { this.group.remove(t.mark); t.mark.geometry.dispose(); } t.near = t.mark = null; t.far.visible = true; }
    }
    want.sort((a, b) => a[0] - b[0]);
    for (const [d, t] of want) {
      if (t.busy) continue; if (budget-- <= 0) { pending++; continue; } const lvl = Math.max(Math.abs(t.cx - x), Math.abs(t.cz - z)) - TILE / 2 < FINE ? 2 : 1;
      if (now || d < 30) { while (this.job) this.step(1e9); for (const _ of this.tileSteps(t, lvl)) void _; } else if (!this.job) this.job = this.tileSteps(t, lvl);
    }
    return pending;
  }
  *markings(t) {
    const W = this.W, pos = [], idx = [], x0 = t.cx - TILE / 2, z0 = t.cz - TILE / 2;
    if (!this.deg) { this.deg = new Uint8Array(W.nodes.length); for (const e of W.edges) if (e.c < 9) { this.deg[e.a]++; this.deg[e.b]++; } }
    let edge = null; const yAt = (x, z, s) => edge && edge.decks ? edgeY(edge, s, x, z) : groundHeight(x, z); const quad = (ax, az, bx, bz, hw, s = -1) => { const L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L * hw, nz = (bx - ax) / L * hw, v = pos.length / 3; for (const [x, z] of [[ax + nx, az + nz], [ax - nx, az - nz], [bx + nx, bz + nz], [bx - nx, bz - nz]]) pos.push(x, yAt(x, z, s) + .025, z); idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); };
    const pt = (e, s, off) => { let k = 0; while (k < e.cum.length - 2 && e.cum[k + 1] < s) k++; const L = e.cum[k + 1] - e.cum[k] || 1, q = (s - e.cum[k]) / L, p = e.pts, dx = (p[2 * k + 2] - p[2 * k]) / L, dz = (p[2 * k + 3] - p[2 * k + 1]) / L; return [p[2 * k] + (p[2 * k + 2] - p[2 * k]) * q - dz * off, p[2 * k + 1] + (p[2 * k + 3] - p[2 * k + 1]) * q + dx * off]; };
    const line = (e, off, dash, gap, hw, cut) => { const a = this.deg[e.a] > 2 ? cut : 0, b = e.len - (this.deg[e.b] > 2 ? cut : 0); for (let s = a; s < b - .4; s += dash + gap) { const m = Math.min(s + dash, b); for (let q = s; q < m - .05; q += 3) { const A = pt(e, q, off), B = pt(e, Math.min(q + 3, m), off); if (A[0] >= x0 && A[0] < x0 + TILE && A[1] >= z0 && A[1] < z0 + TILE) quad(A[0], A[1], B[0], B[1], hw, q); } } };
    let ne = 0; for (const e of W.edges) {
      if (++ne % 700 === 0) yield; if (e.c > 6 && !e.slots) continue; edge = e; const p = e.pts; let near = false; for (let k = 0; k < p.length && !near; k += 2) near = p[k] > x0 - 60 && p[k] < x0 + TILE + 60 && p[k + 1] > z0 - 60 && p[k + 1] < z0 + TILE + 60; if (!near && e.len < 120 && !e.slots) continue;
      const lanes = Math.max(1, e.ln), hw = e.w / 2;
      if (e.c <= 4 || (e.c === 5 && e.w > 5.4)) {
        if (!e.one && lanes >= 2) line(e, 0, e.c <= 1 ? 5 : 2, e.c <= 1 ? 7 : 3, .06, 7);
        else if (e.one && lanes >= 2) for (let q = 1; q < lanes; q++) line(e, -hw + e.w * q / lanes, 3, 5, .06, 7);
        if (e.c <= 1 || (e.c <= 5 && !(e.f & FLAG.URBAN))) { line(e, hw - .35, 1e9, 0, .07, 6); line(e, -hw + .35, 1e9, 0, .07, 6); }
      }
      if (e.slots) for (const b of e.slots) { if (b.x < x0 || b.x >= x0 + TILE || b.z < z0 || b.z >= z0 + TILE) continue; const sx = Math.sin(b.yaw), cz = Math.cos(b.yaw), P = (u, v) => [b.x + sx * u + cz * v, b.z + cz * u - sx * v]; if (b.lot) for (const v of [-b.W / 2, b.W / 2]) quad(...P(-b.L / 2, v), ...P(b.L / 2, v), .05); else { const v = b.side * b.W / 2; for (const u of [-b.L / 2, b.L / 2]) { quad(...P(u, -v), ...P(u, v), .05); quad(...P(u - Math.sign(u) * .0, v), ...P(u - Math.sign(u) * .75, v), .05); } } }
    }
    // Direction arrows, stop lines and give-way lines.
    yield;
    const tri = (P, s) => { const v = pos.length / 3; for (const [x, z] of P) pos.push(x, yAt(x, z, s) + .025, z); idx.push(v, v + 1, v + 2); }, mine = (x, z) => x >= x0 && x < x0 + TILE && z >= z0 && z < z0 + TILE;
    const arrow = (e, s, off, dir) => { const A = pt(e, s, off), B = pt(e, s + .5, off); if (!mine(A[0], A[1])) return; const l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, dx = (B[0] - A[0]) / l * dir, dz = (B[1] - A[1]) / l * dir, P = (u, v) => [A[0] + dx * u - dz * v, A[1] + dz * u + dx * v]; quad(...P(-1.6, 0), ...P(.5, 0), .075, s); tri([P(.5, -.32), P(.5, .32), P(1.7, 0)], s); };
    for (const e of W.edges) { if (e.c > 6 || e.len < 26 || !e.one && (e.c > 4 || e.ln < 2)) continue; const c = e.pts, m = c.length >> 2; if (Math.min(Math.abs(c[0] - t.cx), Math.abs(c[2 * m] - t.cx), Math.abs(c[c.length - 2] - t.cx)) > TILE + 200) continue; edge = e; const hw = e.w / 2, L = e.one ? Array.from({ length: Math.max(1, e.ln) }, (_, i) => [-hw + e.w * (i + .5) / Math.max(1, e.ln), 1]) : [[hw / 2, 1], [-hw / 2, -1]]; for (const [o, dir] of L) for (const s of e.len > 90 ? [16, e.len / 2, e.len - 16] : [e.len / 2]) arrow(e, s, o, dir); }
    yield; edge = null; for (const q of W.props) if ((q.k === 11 || q.k === 12) && mine(q.x, q.z)) { const n = nearestEdge(q.x, q.z, e => e.c < 9, 0), one = n && n.e.one, dx = Math.sin(q.yaw), dz = Math.cos(q.yaw), w = one ? q.w : q.w / 2, r0 = one ? -q.w / 2 + .2 : .1, X = u => [q.x - dz * u, q.z + dx * u]; if (q.k === 11) quad(...X(r0), ...X(r0 + w - .3), .2); else for (let u = r0; u < r0 + w - .5; u += .75) { const a = X(u), b = X(u + .5), m = X(u + .25); tri([[a[0] + dx * .3, a[1] + dz * .3], [b[0] + dx * .3, b[1] + dz * .3], [m[0] - dx * .35, m[1] - dz * .35]], -1); } }
    edge = null; for (const q of W.props) if (q.k === 4 || q.k === 3) if (q.x >= x0 && q.x < x0 + TILE && q.z >= z0 && q.z < z0 + TILE) { const dx = Math.sin(q.yaw), dz = Math.cos(q.yaw); for (let o = -q.w / 2 + .5; o < q.w / 2 - .2; o += 1) { const cx = q.x - dz * o, cz = q.z + dx * o; quad(cx - dx * 1.8, cz - dz * 1.8, cx, cz, .25); quad(cx, cz, cx + dx * 1.8, cz + dz * 1.8, .25); } }
    if (!pos.length) return null; yield;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); onlyOnCard(g);
    this.markMat ||= new THREE.MeshStandardMaterial({ color: 0xc9c7bf, roughness: .8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide });
    const m = new THREE.Mesh(g, this.markMat); m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
}
