// Buildings: footprints from source data, procedural facades evaluated in the shader.
import * as THREE from 'three';
import { groundHeight, hash, clamp } from './data.js';
import { addSegment } from './collide.js';
import { env, noiseGLSL } from './terrain.js';

const CT = 250;
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const PAL = {
  house: ['#efe9dc', '#f2eee4', '#e8dcc3', '#efe5cf', '#e2cfae', '#d9bf95', '#f4f1ea', '#e9d9bd', '#cfae84', '#e7e1d6', '#ddc9b4'].map(lin),
  brick: ['#a5583c', '#b06a48', '#94503a', '#b87c55', '#8d4a36', '#c08a62', '#a86245'].map(lin),
  flat: ['#e3d9c6', '#d9cbb0', '#eae4d8', '#cfc3ae', '#d6b98f', '#c9a37c'].map(lin),
  industrial: ['#b9bcb8', '#a9b0b3', '#c6c2b6', '#8fa0a8', '#c9b79a'].map(lin),
  civic: ['#d8cfbd', '#c9b79a', '#b9795a', '#e4ded1'].map(lin)
};
const ROOF_TILE = ['#a65a3a', '#b1663f', '#985138', '#b8734c', '#a0603f'].map(lin), ROOF_FLAT = ['#9c8f80', '#a3694d', '#8e8a84', '#b0785a', '#7f7b76'].map(lin);

export class City {
  constructor(W, scene) {
    this.W = W; this.scene = scene; this.tiles = new Map(); this.mat = this.material(); this.group = new THREE.Group(); scene.add(this.group);
    this.detailMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide });
    for (const b of W.buildings) { const k = Math.floor(b.x / CT) + ',' + Math.floor(b.z / CT); let t = this.tiles.get(k); if (!t) this.tiles.set(k, t = { list: [], walls: [], x: (Math.floor(b.x / CT) + .5) * CT, z: (Math.floor(b.z / CT) + .5) * CT }); t.list.push(b); }
    for (const w of W.walls) { const x = w.pts[0], z = w.pts[1], k = Math.floor(x / CT) + ',' + Math.floor(z / CT); let t = this.tiles.get(k); if (!t) this.tiles.set(k, t = { list: [], walls: [], x: (Math.floor(x / CT) + .5) * CT, z: (Math.floor(z / CT) + .5) * CT }); t.walls.push(w); }
    this.hash = new Map(); W.buildings.forEach(b => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y = 1e9; const r = b.ring; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); y = Math.min(y, groundHeight(r[i], r[i + 1])); } let ym = -1e9; for (let i = 0; i < r.length; i += 2) ym = Math.max(ym, groundHeight(r[i], r[i + 1])); b.y0 = y; b.ym = ym; b.top = (y + ym) / 2 + b.h; if (b.top < ym + 2.6) b.top = ym + 2.6; for (let i = Math.floor(x0 / 30); i <= Math.floor(x1 / 30); i++) for (let j = Math.floor(z0 / 30); j <= Math.floor(z1 / 30); j++) { const k = i * 73856 + j; let l = this.hash.get(k); if (!l) this.hash.set(k, l = []); l.push(b); } });
  }
  inside(b, x, z) { const r = b.ring; let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; }
  at(x, z, not) { const l = this.hash.get(Math.floor(x / 30) * 73856 + Math.floor(z / 30)); if (l) for (const b of l) if (b !== not && this.inside(b, x, z)) return b; return null; }
  material() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.FrontSide });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, env);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 fuv; attribute vec4 fb; attribute vec2 fk; varying vec2 vF; varying vec4 vB; varying vec2 vK; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=fuv; vB=fb; vK=fk; vW=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 vF; varying vec4 vB; varying vec2 vK; varying vec3 vW; uniform float uNight,uWet; float gR; vec3 gE; float gM; ${noiseGLSL}
        float bx(vec2 p,vec2 c,vec2 h,float a){vec2 d=abs(p-c)-h;return smoothstep(a,-a,max(d.x,d.y));}`)
      .replace('#include <color_fragment>', `
        vec3 c=vColor.rgb; gR=.92; gE=vec3(0.); gM=0.; float dist=length(vViewPosition), fade=1.-smoothstep(30.,110.,dist), T=floor(vK.x+.5);
        vec2 f=vF; float seed=floor(vB.w*4093.+.5)/4093., W=vB.x, FH=vB.y; float a=max(fwidth(f.x)+fwidth(f.y),.012);
        float grime=fbm(vec2(f.x*.35+seed*31.,f.y*.22)); 
        if(T>=20.){ // roofs
          if(T<20.5){ c*=.75+.45*fbm(vW.xz*.5); c*=mix(1.,.9+.2*vn(vW.xz*6.),fade); }
          else { float r=fract(f.x/.24), row=fract(f.y/.42); float sh=.62+.5*sin(r*3.1416); c*=mix(1.,sh*(.82+.18*smoothstep(0.,.25,row)),1.-smoothstep(35.,120.,dist)); c*=.78+.5*fbm(vW.xz*.9); }
          gR=.95;
        } else {
          c*=.84+.26*grime; c*=mix(1.,.93+.14*vn(f*9.),fade);
          if(vK.y>.55){ float row=floor(f.y/.075); vec2 q=vec2(f.x/.25+.5*mod(row,2.),f.y/.075); vec2 g=abs(fract(q)-.5); float mj=max(smoothstep(.45,.49,g.x),smoothstep(.36,.46,g.y)); c=mix(c,mix(c*(.82+.36*h21(mod(floor(q),337.))),vec3(.55,.5,.44),mj*.65),1.-smoothstep(8.,38.,dist)); }
          float base=smoothstep(.95+a,.95-a,f.y); bool blank=T>=10.; if(blank) T-=10.;
          if(T<1.5||T>3.5&&T<4.5){ vec3 zc=mix(c*.55,vec3(.33,.30,.27),step(.5,fract(seed*7.3))); c=mix(c,zc*(.85+.3*vn(f*5.)),base*step(fract(seed*3.7),.75)); }
          c*=1.-.35*smoothstep(1.2,0.,f.y)*grime; 
          float nb=max(1.,floor(W/(T<.5?2.7:3.05)+.35)), bw=W/nb, nf=vB.z; float bi=floor(f.x/bw), fi=floor(f.y/FH); vec2 q=vec2(f.x-(bi+.5)*bw,f.y-fi*FH);
          float id=h21(vec2(bi+seed*57.,fi*3.1+seed*11.)); vec3 glass=mix(vec3(.018,.026,.032),vec3(.06,.085,.10),smoothstep(0.,2.6,q.y)); vec3 frame=fract(seed*13.7)>.45?vec3(.72,.72,.70):vec3(.17,.10,.065);
          if(!blank&&f.y>0.&&W>1.6&&T<1.5||!blank&&T>3.5&&T<4.5){
            if(fi<nf&&bw>1.25){
              if(fi<.5){ // ground floor
                bool shop=fract(vK.y*10.+.01)>.45||(T>.5&&T<1.5&&nf>3.5&&fract(seed*5.1)<.62);
                float door=mod(bi+floor(seed*9.),max(2.,floor(nb*.5+1.)))<.5?1.:0.;
                if(shop&&door<.5){ float w=bw*.5-.16, op=bx(q,vec2(0.,1.35),vec2(w,1.2),a); float shut=step(.62,id); vec3 rol=vec3(.42,.43,.42)*(.72+.28*smoothstep(.1,.4,abs(fract(q.y/.11)-.5)*1.4)); vec3 sg=mix(glass*1.6,vec3(.30,.26,.21),.35*fbm(q*2.3+seed*9.)); c=mix(c,mix(sg,rol,shut),op); gR=mix(gR,mix(.12,.6,shut),op); float sign=bx(q,vec2(0.,2.86),vec2(w,.22),a); vec3 sc=.5+.5*cos(6.28*(vec3(0.,.33,.67)+fract(seed*17.+bi*.37))); sc=mix(vec3(dot(sc,vec3(.33))),sc,.42); c=mix(c,sc*.42+.06,sign); gE+=(sc*.35*sign+vec3(1.,.82,.55)*op*(1.-shut)*.9)*uNight*step(.35,fract(id*7.7)); }
                else if(door>.5){ float dw=T<.5?.62:.85; float op=bx(q,vec2(0.,1.12),vec2(dw,1.12),a), leaf=smoothstep(.02,.05,abs(abs(q.x)-dw*.5)); vec3 dc=fract(seed*23.)>.5?vec3(.16,.075,.04):fract(seed*29.)>.5?vec3(.05,.09,.07):vec3(.30,.31,.31); c=mix(c*1.02,dc*(.75+.35*leaf),op); gR=mix(gR,.5,op); c=mix(c,vec3(.45,.42,.38),(bx(q,vec2(0.,1.2),vec2(dw+.14,1.22),a)-op)*.7); gE+=vec3(1.,.75,.42)*bx(q,vec2(0.,2.55),vec2(.09,.09),a)*uNight*2.; }
                else { float ww=min(.62,bw*.3); vec2 cc=vec2(0.,1.65); float op=bx(q,cc,vec2(ww,.68),a), fr=bx(q,cc,vec2(ww+.08,.76),a); c=mix(c,frame,fr); float pers=step(.45,id); vec3 pc=frame*(.75+.25*smoothstep(.1,.5,abs(fract(q.y/.05)-.5)*2.)); c=mix(c,mix(glass,pc,pers),op); gR=mix(gR,mix(.1,.7,pers),op); float bars=op*smoothstep(.03,.012,abs(fract(q.x/.14+.5)-.5)*.14)*fade; c=mix(c,vec3(.02),max(bars,op*smoothstep(.02,.008,abs(q.y-1.65)))*step(.3,fract(seed*41.))); gE+=vec3(1.,.72,.40)*op*(1.-pers)*uNight*step(.62,fract(id*13.3))*.8; }
              } else {
                float tall=step(.55,fract(seed*19.+bi*.5*step(.5,fract(seed*3.3)))); float ww=min(tall>.5?.75:.66,bw*.36), hh=tall>.5?1.06:.64; vec2 cc=vec2(0.,tall>.5?1.14:1.52); cc.y*=FH/3.05;
                float op=bx(q,cc,vec2(ww,hh),a), fr=bx(q,cc,vec2(ww+.07,hh+.07),a), sill=bx(q,cc-vec2(0.,hh+.1),vec2(ww+.16,.05),a); c=mix(c,c*1.18+.02,(bx(q,cc,vec2(ww+.2,hh+.2),a)-fr)*step(.6,fract(seed*43.))); c=mix(c,vec3(.55,.52,.47),sill*.8); c=mix(c,frame,fr);
                float drop=cc.y+hh-2.*hh*floor(fract(id*5.3)*4.5)*.25; float pers=step(drop,q.y); vec3 pc=(fract(seed*53.)>.5?vec3(.62,.61,.57):frame*.85)*(.72+.28*smoothstep(.1,.5,abs(fract(q.y/.05)-.5)*2.)); vec3 gl=glass*(.8+.5*step(0.,q.x)); gl=mix(gl,vec3(.42,.40,.36),.22*step(.7,fract(id*3.1))); 
                c=mix(c,mix(gl,pc,pers),op); c=mix(c,frame,op*(1.-pers)*smoothstep(.045,.02,abs(q.x))); c*=1.-.45*op*smoothstep(cc.y+hh-.16,cc.y+hh,q.y); gR=mix(gR,mix(.08,.7,pers),op); gM=op*(1.-pers)*.15;
                float on=step(.60,fract(id*17.7+floor(seed*5.)*.1)); gE+=mix(vec3(1.,.70,.38),vec3(.75,.85,1.),step(.85,fract(id*31.)))*op*(1.-pers)*uNight*on*(.55+.6*fract(id*9.1));
              }
              float slab=smoothstep(.05+a,.05-a,abs(q.y-.04))*step(.5,fi)*step(.5,fract(seed*37.))*step(.5,T); c=mix(c,vec3(.56,.52,.46),slab*.6);
            }
          } else if(T>1.5&&T<2.5&&!blank){ float g=max(1.,floor(W/3.)),gw=W/g; vec2 p=vec2(mod(f.x,gw)-gw*.5,f.y); float op=bx(p,vec2(0.,1.08),vec2(gw*.5-.25,1.08),a)*step(2.2,W); vec3 dc=fract(seed*23.)>.5?vec3(.33,.34,.33):fract(seed*29.)>.5?vec3(.13,.06,.035):vec3(.055,.10,.075); c=mix(c,dc*(.75+.25*smoothstep(.1,.4,abs(fract(p.x/.22)-.5)*1.5)),op); gR=mix(gR,.55,op); }
          else if(T>2.5&&T<3.5){ float rib=abs(fract(f.x/.32)-.5)*2.; c*=mix(1.,.82+.22*smoothstep(.2,.8,rib),1.-smoothstep(40.,130.,dist)); gR=.6; gM=.25; float g=max(1.,floor(W/9.)),gw=W/g; vec2 p=vec2(mod(f.x,gw)-gw*.5,f.y); if(!blank){ float op=bx(p,vec2(0.,1.9),vec2(1.9,1.9),a)*step(6.,W)*step(.35,h21(vec2(floor(f.x/gw),seed*9.))); c=mix(c,vec3(.20,.24,.26)*(.75+.25*smoothstep(.1,.4,abs(fract(p.y/.3)-.5)*1.5)),op); float win=bx(vec2(p.x,f.y),vec2(0.,FH*nf-1.1),vec2(gw*.5-.5,.38),a)*step(4.5,FH*nf); c=mix(c,vec3(.10,.13,.14),win); gR=mix(gR,.2,win); gE+=vec3(.7,.85,1.)*win*uNight*.25; } }
          else if(T>4.5&&T<5.5&&!blank){ float g=max(1.,floor(W/5.)),gw=W/g; vec2 p=vec2(mod(f.x,gw)-gw*.5,f.y); float y=FH*nf*.55; float ar=max(bx(p,vec2(0.,y-.5),vec2(.42,1.),a),smoothstep(.42+a,.42-a,length(p-vec2(0.,y+.5)))); c=mix(c,vec3(.05,.06,.08),ar*step(3.,W)); gE+=vec3(1.,.6,.25)*ar*uNight*.4; }
          else if(T>6.5){ c*=.6+.5*fbm(f*1.3); }
          c*=1.-.25*uWet; gR=mix(gR,gR*.75,uWet);
        }
        diffuseColor.rgb=c;`)
      .replace('float roughnessFactor = roughness;', 'float roughnessFactor = gR;').replace('float metalnessFactor = metalness;', 'float metalnessFactor = gM;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gE; { float gl=exp(-max(vF.y,0.)*.28)*uNight*step(vK.x,19.); totalEmissiveRadiance += diffuseColor.rgb*vec3(1.,.68,.36)*gl*.34; }');
    };
    return m;
  }
  buildTile(t) {
    const P = [], N = [], C = [], F = [], B = [], K = [], I = []; t.bal = [];
    const v4 = (a, b, y0a, y0b, y1a, y1b, base, n, col, len, fh, lv, seed, type, k2) => {
      const v = P.length / 3; P.push(a[0], y0a, a[1], b[0], y0b, b[1], b[0], y1b, b[1], a[0], y1a, a[1]); for (let i = 0; i < 4; i++) { N.push(n[0], 0, n[1]); C.push(...col); B.push(len, fh, lv, seed); K.push(type, k2); } F.push(0, y0a - base, len, y0b - base, len, y1b - base, 0, y1a - base); I.push(v, v + 1, v + 2, v, v + 2, v + 3);
    };
    for (const b of t.list) {
      const seed = hash(b.i + 1), s2 = hash(b.i * 3 + 7), r = b.ring, nv = r.length / 2; let type = b.t, brick = 0, pal = PAL.house;
      if (type === 1) { brick = s2 < .55 ? 1 : 0; pal = brick ? PAL.brick : PAL.flat; } else if (type === 0) { brick = s2 < .13 ? 1 : 0; if (brick) pal = PAL.brick; } else if (type === 3) pal = PAL.industrial; else if (type === 4) { pal = PAL.civic; } else if (type === 2) pal = PAL.flat; else if (type === 7) pal = [PAL.civic[1]];
      let col = pal[Math.floor(hash(b.i * 5 + 3) * pal.length)]; const k2 = (brick ? .6 : 0) + (b.s ? .05 : 0), base = b.ym, top = b.top, fh = Math.max(2.4, (top - base - (type === 2 ? 0 : .45)) / Math.max(b.l, 1)); b.base = base;
      let area = 0; for (let i = 0, j = nv - 1; i < nv; j = i++) area += r[2 * j] * r[2 * i + 1] - r[2 * i] * r[2 * j + 1]; const sg = area > 0 ? 1 : -1;
      // Roof choice: tiled gables on near-rectangular low buildings.
      let gable = null;
      if ((type === 0 && b.l <= 3 || type === 5) && nv === 4 && Math.abs(area / 2) < 420) {
        const e = [0, 1, 2, 3].map(i => { const j = (i + 1) % 4; return [r[2 * j] - r[2 * i], r[2 * j + 1] - r[2 * i + 1]]; }), L = e.map(q => Math.hypot(...q)); let ok = Math.min(...L) > 3.2; for (let i = 0; i < 4 && ok; i++) { const j = (i + 1) % 4; if (Math.abs(e[i][0] * e[j][0] + e[i][1] * e[j][1]) / (L[i] * L[j]) > .3) ok = false; }
        if (ok && (type === 5 || s2 > .28)) { // ridge parallel to the open (street) side
          const open = [0, 1, 2, 3].map(i => { const j = (i + 1) % 4, mx = (r[2 * i] + r[2 * j]) / 2, mz = (r[2 * i + 1] + r[2 * j + 1]) / 2, nx = e[i][1] / L[i] * sg, nz = -e[i][0] / L[i] * sg; return this.at(mx + nx * 1.2, mz + nz * 1.2, b) ? 0 : 1; });
          const ax = open[0] + open[2] === open[1] + open[3] ? (L[0] > L[1] ? 0 : 1) : (open[0] + open[2] > open[1] + open[3] ? 0 : 1); gable = { ax, rise: Math.min((ax ? L[0] : L[1]) / 2 * .36, 2.8) };
        }
      }
      const parapet = gable ? 0 : type === 3 || type === 2 ? .15 : .75, wt = top + parapet;
      const rings = [[r, sg]]; for (const h of b.holes) { let A = 0; const m = h.length / 2; for (let i = 0, j = m - 1; i < m; j = i++) A += h[2 * j] * h[2 * i + 1] - h[2 * i] * h[2 * j + 1]; rings.push([h, A > 0 ? -1 : 1]); }
      if (type !== 6) for (const [q, g] of rings) {
        const m = q.length / 2;
        for (let i = 0; i < m; i++) {
          const j = (i + 1) % m; let a = [q[2 * i], q[2 * i + 1]], c = [q[2 * j], q[2 * j + 1]]; const L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < .05) continue; const n = [(c[1] - a[1]) / L * g, -(c[0] - a[0]) / L * g];
          const mx = (a[0] + c[0]) / 2 + n[0] * .7, mz = (a[1] + c[1]) / 2 + n[1] * .7, o = this.at(mx, mz, b), ya = groundHeight(...a), yc = groundHeight(...c);
          if (q === r) addSegment(a[0], a[1], c[0], c[1], Math.min(ya, yc) - 3, wt);
          if (o && o.top >= wt - .3) continue;                       // hidden party wall
          let tp = type + (o ? 10 : 0); const y0 = Math.min(ya, yc) - 1.2;
          if (g > 0) [a, c] = [c, a];                               // outward facing winding
          v4(a, c, y0, y0, wt, wt, base, n, col, L, fh, b.l, seed, tp, k2);
          if (!o && q === r && (type === 1 || type === 0 && b.l >= 2) && L > 4 && b.l > 1) t.bal.push({ a, c, L, n, base, fh, l: b.l, seed, type, col });
        }
      }
      // Roof surface.
      const pts = []; for (let i = 0; i < nv; i++) pts.push(new THREE.Vector2(r[2 * i], r[2 * i + 1]));
      if (gable) {
        const rc = ROOF_TILE[Math.floor(s2 * 97) % ROOF_TILE.length], A = gable.ax, q = i => pts[(i + A) % 4], o = .32, H = top + gable.rise; const p0 = q(0), p1 = q(1), p2 = q(2), p3 = q(3); // slopes face sides p0p1 and p2p3
        const m1 = p1.clone().add(p2).multiplyScalar(.5), m0 = p3.clone().add(p0).multiplyScalar(.5);
        const slope = (a, c, d, e) => { const out = a.clone().add(c).sub(d).sub(e).multiplyScalar(.5), ol = out.length(), ext = out.clone().multiplyScalar(o / ol), ye = top - gable.rise * o / ol, v = P.length / 3; const L = a.distanceTo(c), s = Math.hypot(ol, gable.rise); P.push(a.x + ext.x, ye, a.y + ext.y, c.x + ext.x, ye, c.y + ext.y, d.x, H, d.y, e.x, H, e.y); const nl = Math.hypot(gable.rise, ol); for (let i = 0; i < 4; i++) { N.push(out.x / ol * gable.rise / nl, ol / nl, out.y / ol * gable.rise / nl); C.push(...rc); B.push(L, 3, 1, seed); K.push(21, 0); } F.push(0, 0, L, 0, L, s, 0, s); if (sg < 0) I.push(v, v + 1, v + 2, v, v + 2, v + 3); else I.push(v, v + 2, v + 1, v, v + 3, v + 2); };
        slope(p0, p1, m1, m0); slope(p2, p3, m0, m1);
        for (const [a, c, m] of [[p1, p2, m1], [p3, p0, m0]]) { const v = P.length / 3, L = a.distanceTo(c), n = [(c.y - a.y) / L * sg, -(c.x - a.x) / L * sg]; P.push(a.x, top, a.y, c.x, top, c.y, m.x, H, m.y); for (let i = 0; i < 3; i++) { N.push(n[0], 0, n[1]); C.push(...col); B.push(L, fh, 0, seed); K.push(10, k2); } F.push(0, top - base, L, top - base, L / 2, H - base); if (sg < 0) I.push(v, v + 1, v + 2); else I.push(v, v + 2, v + 1); }
      } else {
        const tiled = type === 0 && b.l <= 2 && s2 < .6, set = type === 3 ? PAL.industrial : tiled ? ROOF_TILE : ROOF_FLAT, rc = set[Math.floor(s2 * 97) % set.length], v = P.length / 3, hs = b.holes.map(h => { const o = []; for (let i = 0; i < h.length; i += 2) o.push(new THREE.Vector2(h[i], h[i + 1])); return o; });
        let f = []; try { f = THREE.ShapeUtils.triangulateShape(pts, hs); } catch { /* degenerate footprint */ }
        for (const p of [...pts, ...hs.flat()]) { P.push(p.x, top, p.y); N.push(0, 1, 0); C.push(...rc); F.push(p.x, p.y); B.push(1, 3, 1, seed); K.push(20, 0); }
        const all = [...pts, ...hs.flat()]; for (const [x, y, z] of f) { const A = all[x], D = all[y], E = all[z], cr = (D.x - A.x) * (E.y - A.y) - (D.y - A.y) * (E.x - A.x); cr > 0 ? I.push(v + x, v + z, v + y) : I.push(v + x, v + y, v + z); }
      }
    }
    // Courtyard and plot walls.
    for (const w of t.walls) { const h = w.k === 1 ? 1.3 : w.k === 2 ? 1.4 : 2.1, col = w.k === 1 ? [.07, .12, .04] : lin(['#d9cbb0', '#cfc3ae', '#e3d9c6', '#b98d6a'][Math.floor(hash(w.pts[0]) * 4)]); for (let i = 0; i < w.pts.length - 2; i += 2) { const a = [w.pts[i], w.pts[i + 1]], c = [w.pts[i + 2], w.pts[i + 3]], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < .1) continue; const n = [(c[1] - a[1]) / L, -(c[0] - a[0]) / L], ya = groundHeight(...a), yc = groundHeight(...c); addSegment(a[0], a[1], c[0], c[1], Math.min(ya, yc) - 1, Math.max(ya, yc) + h); if (this.at(a[0] + n[0], a[1] + n[1]) && this.at(a[0] - n[0], a[1] - n[1])) continue; v4(c, a, yc - .5, ya - .5, yc + h, ya + h, Math.min(ya, yc) - .9, n, col, L, 3, 0, .5, 10, 0); v4(a, c, ya - .5, yc - .5, ya + h, yc + h, Math.min(ya, yc) - .9, [-n[0], -n[1]], col, L, 3, 0, .5, 10, 0); } }
    if (!P.length) { t.done = true; return; }
    const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['fuv', F, 2], ['fb', B, 4], ['fk', K, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(I);
    t.mesh = new THREE.Mesh(g, this.mat); t.mesh.castShadow = t.mesh.receiveShadow = true; t.mesh.matrixAutoUpdate = false; this.group.add(t.mesh); t.done = true;
  }
  /** Balconies, cornices and railings, only built close to the player. */
  buildDetail(t) {
    const P = [], N = [], C = [], I = [];
    const boxAt = (o, u, n, x0, x1, y0, y1, d0, d1, c) => { const v = P.length / 3, p = (x, y, d) => P.push(o[0] + u[0] * x + n[0] * d, y, o[1] + u[1] * x + n[1] * d); const face = (q, nn) => { const s = P.length / 3; for (const e of q) { p(...e); N.push(...nn); C.push(...c); } I.push(s, s + 1, s + 2, s, s + 2, s + 3); }; const nu = [u[0], 0, u[1]], nn = [n[0], 0, n[1]];
      face([[x0, y0, d1], [x1, y0, d1], [x1, y1, d1], [x0, y1, d1]], nn); face([[x0, y1, d0], [x0, y1, d1], [x1, y1, d1], [x1, y1, d0]], [0, 1, 0]); face([[x0, y0, d0], [x1, y0, d0], [x1, y0, d1], [x0, y0, d1]], [0, -1, 0]); face([[x0, y0, d0], [x0, y0, d1], [x0, y1, d1], [x0, y1, d0]], nu.map(q => -q)); face([[x1, y0, d1], [x1, y0, d0], [x1, y1, d0], [x1, y1, d1]], nu); };
    for (const b of t.bal || []) {
      const u = [(b.c[0] - b.a[0]) / b.L, (b.c[1] - b.a[1]) / b.L], nb = Math.max(1, Math.floor(b.L / (b.type < .5 ? 2.7 : 3.05) + .35)), bw = b.L / nb, top = b.base + b.fh * b.l + .1; const cc = [.55, .52, .47], iron = [.035, .035, .038], s3 = (b.seed * 61) % 1, solid = s3 < .4;
      boxAt(b.a, u, b.n, -.05, b.L + .05, top - .06, top + .14, 0, .3, cc);
      for (let f = 1; f < b.l; f++) for (let i = 0; i < nb; i++) { const pick = b.type ? (i + Math.floor(b.seed * 7)) % (s3 < .5 ? 2 : 3) === 0 : hash(b.seed * 99 + i) < .3; if (!pick || bw < 2) continue; const x0 = i * bw + bw * .1, x1 = (i + 1) * bw - bw * .1, y = b.base + f * b.fh, d = b.type ? 1.05 : .55; boxAt(b.a, u, b.n, x0, x1, y - .14, y + .02, 0, d, cc);
        if (solid && b.type) { boxAt(b.a, u, b.n, x0, x1, y, y + .95, d - .08, d, b.col.map(q => q * .95)); boxAt(b.a, u, b.n, x0, x0 + .08, y, y + .95, 0, d, b.col); boxAt(b.a, u, b.n, x1 - .08, x1, y, y + .95, 0, d, b.col); }
        else { boxAt(b.a, u, b.n, x0, x1, y + .95, y + 1, d - .05, d, iron); for (let q = x0; q < x1; q += .16) boxAt(b.a, u, b.n, q, q + .022, y, y + .95, d - .035, d - .012, iron); boxAt(b.a, u, b.n, x0, x0 + .03, y + .95, y + 1, 0, d, iron); boxAt(b.a, u, b.n, x1 - .03, x1, y + .95, y + 1, 0, d, iron); }
        const w = hash(b.seed * 71 + i * 3 + f * 11); if (b.type && w < .28) { const tc = [[.30, .11, .06], [.10, .19, .12], [.36, .30, .20], [.09, .15, .24]][Math.floor(w * 100) % 4]; const s = P.length / 3, A = (x, yy, dd) => P.push(b.a[0] + u[0] * x + b.n[0] * dd, yy, b.a[1] + u[1] * x + b.n[1] * dd); A(x0, y + 2.45, .05); A(x1, y + 2.45, .05); A(x1, y + 1.85, d + .25); A(x0, y + 1.85, d + .25); for (let k = 0; k < 4; k++) { N.push(b.n[0] * .5, .85, b.n[1] * .5); C.push(...tc); } I.push(s, s + 1, s + 2, s, s + 2, s + 3); } }
      if (b.type && s3 > .6) for (let k = 0; k < 2; k++) { const x = hash(b.seed * 13 + k) * (b.L - 1), y = b.base + b.fh * (1 + Math.floor(hash(b.seed * 17 + k) * (b.l - 1))) + .5; boxAt(b.a, u, b.n, x, x + .8, y, y + .55, .05, .38, [.62, .62, .6]); }
    }
    t.detail = new THREE.Group(); if (!P.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    t.detail = new THREE.Mesh(g, this.detailMat); t.detail.castShadow = t.detail.receiveShadow = true; t.detail.matrixAutoUpdate = false; this.group.add(t.detail);
  }
  update(x, z, radius, view) {
    let built = 0; for (const t of this.tiles.values()) { if (!t.done) continue; const d = Math.max(Math.abs(t.x - x), Math.abs(t.z - z)) - CT / 2; if (t.mesh) t.mesh.visible = d < view; if (d < radius && !t.detail && !built) { this.buildDetail(t); built = 1; } if (t.detail) { t.detail.visible = d < radius + 60; if (d > radius + 700) { if (t.detail.geometry) { this.group.remove(t.detail); t.detail.geometry.dispose(); } t.detail = null; } } }
  }
}
