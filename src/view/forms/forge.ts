// A small workshop for what the enhanced forms put on: armour, cloaks, fur, hair, beads. Everything a form wears that is solid ends up in one mesh on the fighter's own bones, with one ink line,
// so a whole suit costs two draw calls. Places are given on the resting body: he looks along +x, his right side is +z, metres.
import * as THREE from 'three';
import { BI, DIM } from '../rig';
import type { Character } from '../character';
export type V = [number, number, number]; export const { PI, sin, cos, abs, min, max, hypot, atan2, sqrt } = Math, TAU = PI * 2, Q = Math.SQRT1_2;
export const ease = (x: number, a = 0, b = 1) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** what it is made of */ export const CLOTH = 0, LEATHER = 1, STEEL = 2, FUR = 3, HAIR = 4, MAIL = 5, LIGHT = 6;
type Weigh = (x: number, y: number, z: number) => [string, number][];
export interface Skin { col: V; back?: V; of?: number; /** how much it shines by itself */ glow?: number; on: string | Weigh; /** a darker tone towards this end of v */ tip?: V }
/** cloth below the belt: it follows the skirt springs at the back and the sides, and the thighs in front */
export const hang: Weigh = (x, y, z) => { const a = abs(atan2(z, x)) / PI, S = z < 0 ? 'L' : 'R', d = ease(y, 1.0, 0.70), e = ease(y, 0.74, 0.42), back = ease(a, 0.45, 0.8), side = 1 - back, r = ease(z, -0.14, 0.14);
  if (back > 0.99) return [['hips', 1 - d], ['kB1', d * (1 - e)], ['kB2', d * e]]; if (a < 0.36) return [['hips', 1 - d * 0.85], ['thL', d * 0.85 * (1 - r)], ['thR', d * 0.85 * r]]; return [['hips', 1 - d], [`k${S}1`, d * side * (1 - e * 0.6) + d * back * 0.3], ['kB1', d * back * 0.7], [`k${S}2`, d * side * e * 0.6]]; };
/** cloth on the trunk, then as above */
export const body: Weigh = (x, y, z) => y > 1.24 ? [['chest', 1]] : y > 1.0 ? y > 1.12 ? [['chest', ease(y, 1.12, 1.24)], ['spine', 1 - ease(y, 1.12, 1.24)]] : [['spine', ease(y, 1.0, 1.12)], ['hips', 1 - ease(y, 1.0, 1.12)]] : hang(x, y, z);
export class Forge {
  private P: number[] = []; private N: number[] = []; private C: number[] = []; private D: number[] = []; private F: number[] = []; private U: number[] = []; private I: number[] = []; private W: number[] = []; private X: number[] = [];
  /** any three.js shape, put in place by m */
  add(g: THREE.BufferGeometry, m: THREE.Matrix4 | null, s: Skin) {
    if (m) g.applyMatrix4(m); if (!g.getAttribute('normal')) g.computeVertexNormals(); const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv'), base = this.P.length / 3, b = s.back ?? s.col, flip = m && m.determinant() < 0;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), v = u ? u.getY(i) : 0, t = s.tip ? v : 0, c = s.col.map((q, k) => q + ((s.tip?.[k] ?? q) - q) * t); this.P.push(x, y, z); this.N.push(n.getX(i), n.getY(i), n.getZ(i)); this.C.push(...c); this.D.push(...b); this.F.push(s.of ?? CLOTH, s.glow ?? 0); this.U.push(u ? u.getX(i) : 0, v);
      const w: [string, number][] = (typeof s.on === 'string' ? [[s.on, 1] as [string, number]] : s.on(x, y, z)).filter(q => q[1] > 0.004).slice(0, 4), sum = w.reduce((a, q) => a + q[1], 0) || 1; for (let k = 0; k < 4; k++) { this.I.push(w[k] ? BI[w[k][0]] : 0); this.W.push(w[k] ? w[k][1] / sum : 0); } }
    const ix = g.getIndex(), n3 = ix ? ix.count : p.count; for (let i = 0; i < n3; i += 3) { const [a, c, d] = [0, 1, 2].map(k => base + (ix ? ix.getX(i + k) : i + k)); this.X.push(a, flip ? d : c, flip ? c : d); } return this;
  }
  /** the same on both sides of the body */
  both(make: () => THREE.BufferGeometry, m: THREE.Matrix4, s: Skin & { on: Exclude<Skin['on'], string> | string }) { for (const k of ['R', 'L']) { const on = typeof s.on === 'string' ? s.on.replace('*', k) : s.on; this.add(make(), (k === 'R' ? m.clone() : new THREE.Matrix4().makeScale(1, 1, -1).multiply(m)), { ...s, on }); } return this; }
  /** a sheet: f gives its points for u and v from 0 to 1 */
  sheet(nu: number, nv: number, f: (u: number, v: number) => V, s: Skin) {
    const g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(uv.getX(i), 1 - uv.getY(i))); for (let i = 0; i < p.count; i++) uv.setY(i, 1 - uv.getY(i)); g.computeVertexNormals(); return this.add(g, null, s);
  }
  /** a lock, horn or cord: a tube along these points, r wide, thin at the end */
  lock(pts: V[], r: number, s: Skin, flat = 1, seg = 9, round = 6, taper = (t: number) => sqrt(max(0, 1 - t)) * (0.55 + 0.45 * sin(min(1, t * 2.2) * PI / 2))) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), fr = c.computeFrenetFrames(seg), g = new THREE.CylinderGeometry(1, 1, 1, round, seg, true), p = g.getAttribute('position'), uv = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) { const v = 1 - uv.getY(i), k = Math.round(v * seg), a = uv.getX(i) * TAU, q = c.getPointAt(k / seg), w = r * max(0.02, taper(k / seg)); q.addScaledVector(fr.normals[k], cos(a) * w).addScaledVector(fr.binormals[k], sin(a) * w * flat); p.setXYZ(i, q.x, q.y, q.z); uv.setY(i, v); } g.computeVertexNormals(); return this.add(g, null, s);
  }
  /** joined up, on the fighter's bones */
  build(c: Character): Worn {
    const g = new THREE.BufferGeometry(), f = (n: string, a: number[], k: number) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); f('position', this.P, 3); f('normal', this.N, 3); f('aCol', this.C, 3); f('aBack', this.D, 3); f('aFin', this.F, 2); f('uv', this.U, 2); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(this.I), 4)); f('skinWeight', this.W, 4); g.setIndex(this.X);
    const u = { uTime: c.u.uTime, uFlash: c.u.uFlash, uFlashCol: c.u.uFlashCol, uSide: c.u.uSide, uShow: { value: 1 }, uInkW: c.u.uInk }, mesh = new THREE.SkinnedMesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: VS(''), fragmentShader: FS })), ink = new THREE.SkinnedMesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, vertexShader: VS('transformed+=normal*uInkW*(.45+.5*fract(sin(dot(position,vec3(12.9,78.2,37.7)))*437.));', 'mvPosition.z-=.006;'), fragmentShader: 'uniform float uShow;varying vec3 vB;varying float vK;void main(){if(uShow<.999&&vB.y>uShow*2.35-.1)discard;gl_FragColor=vec4(.004,.004,.006,0.);}' }));
    const root = new THREE.Group(); for (const m of [mesh, ink]) { m.frustumCulled = false; m.bindMode = 'detached'; m.bind(c.mesh.skeleton, new THREE.Matrix4()); root.add(m); } return { root, show: u.uShow };
  }
}
export interface Worn { root: THREE.Group; /** 0 to 1: how much of it is there, from the feet up */ show: { value: number } }
export const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
/** along the arm: where a point sits that is t down from the shoulder, on side s, and the frame there (x forward, y back up the arm, z out) */
export const arm = (t: number) => { const s = 1; return new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, Q, -Q * s), new THREE.Vector3(0, Q * s, Q)).setPosition(0, DIM.shoulderY - Q * t, s * (DIM.shoulderW + Q * t)); };
const VS = (push: string, pull = '') => `#include <common>
#include <skinning_pars_vertex>
attribute vec3 aCol,aBack;attribute vec2 aFin;varying vec3 vC,vBk,vN,vV,vB;varying vec2 vUv2;varying float vK,vG;uniform float uInkW,uTime;
void main(){vC=aCol;vBk=aBack;vK=aFin.x;vG=aFin.y;vUv2=uv;vB=position;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
${push}
#include <skinning_vertex>
vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);${pull}vN=normalMatrix*objectNormal;vV=-mvPosition.xyz;gl_Position=projectionMatrix*mvPosition;}`;
const FS = `varying vec3 vC,vBk,vN,vV,vB;varying vec2 vUv2;varying float vK,vG;uniform float uTime,uFlash,uSide,uShow;uniform vec3 uFlashCol;
float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){if(uShow<.999&&vB.y>uShow*2.35-.1+.10*(n3(vB*9.)-.5))discard;
vec3 V=normalize(vV),N=normalize(vN+vec3(0.,0.,1e-5));bool back=dot(N,V)<0.;if(back)N=-N;float px=length(fwidth(vB)),far=1.-smoothstep(.0022,.0075,px),k=vK+.01;vec3 al=back?vBk:vC,b=vB;float curve=length(fwidth(N))/max(px,1e-5),nv=1.-max(dot(N,V),0.);
vec3 L=normalize((viewMatrix*vec4(-.10*uSide,.80,.60,0.)).xyz);float q=.5+.55*dot(N,L),aa=fwidth(q)*.8+.004;vec3 add=vec3(0.);
if(k<1.){al*=.84+.30*n3(b*vec3(150.,70.,150.));float f=n3(vec3(b.z*15.+b.y*2.,b.y*4.,b.x*15.));al*=1.-.30*smoothstep(.05,.0,abs(f-.5));al=mix(al,al*1.4+.012,smoothstep(.64,.8,n3(b*46.))*.35);float r=min(min(vUv2.x,1.-vUv2.x)*8.,(1.-vUv2.y)*14.);if(vG>.01&&vG<.5&&r<1.)al=mix(vec3(.66,.38,.06),al,step(.62,r)*step(r,.8)); }
else if(k<2.){al*=.70+.55*n3(b*vec3(110.,80.,110.));al=mix(al,al*2.3+vec3(.02,.01,.004),smoothstep(.58,.82,n3(b*38.))*.42+clamp(curve*.010-.25,0.,.5));}
else if(k<3.){vec3 R=reflect(-V,N);R=(vec4(R,0.)*viewMatrix).xyz;float y=R.y+.16*(n3(b*18.)-.5),band=smoothstep(-.10,-.04,y)-.72*smoothstep(.10,.16,y)+.55*smoothstep(.42,.60,y);float sc=smoothstep(.62,.80,n3(vec3(b.x*240.,b.y*26.,b.z*240.)))*far;al=al*(.30+.95*band)*(.86+.24*n3(b*31.))*(1.-.35*sc);al=mix(al,al*.35,smoothstep(.60,.78,n3(b*23.))*.45);al+=vC*vec3(1.1,1.1,1.05)*clamp(curve*.013-.30,0.,1.)*.75;float sp=smoothstep(.955,.965,dot(N,normalize(L+V)));add+=mix(vC,vec3(1.),.55)*sp*.9;}
else if(k<4.){float h=n3(vec3(b.x*130.,b.y*40.,b.z*130.));al*=.55+.9*h;al=mix(al,al*1.9+.02,smoothstep(.55,1.,vUv2.y)*.6);q-=.10*(1.-vUv2.y);}
else if(k<5.){float h=n3(vec3(vUv2.x*18.,vUv2.y*3.,b.z*9.));al*=.68+.6*h;float band=smoothstep(.13,.09,abs(vUv2.y-.34+.05*sin(vUv2.x*20.)));al=mix(al,al*2.2+vec3(.010),band*step(.5,q)*.8);}
else if(k<6.){vec2 g=vec2(atan(b.z,b.x)*.17,b.y)/vec2(.0125,.0098);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5;float r1=abs(length(f*vec2(1.,1.15))-.36),kf=fwidth(g.y)*.5;float rg=smoothstep(.14+kf,.05,r1);al=mix(vec3(.20,.21,.25)*(.86+.3*n3(b*70.)),mix(vec3(.035,.038,.05),vec3(.50,.52,.58),rg*(.55+.45*smoothstep(-.4,.4,f.y+f.x))),far)*(vC*1.4+.3);}
vec3 tint=k<3.&&k>2.?vec3(.46,.44,.56):vec3(.44,.42,.58);vec3 c=mix(al*tint,al,smoothstep(.48-aa,.48+aa,q));c=mix(c,al*1.3+.010,smoothstep(.90-aa,.90+aa,q)*.6)+add*step(.45,q);
if(k>5.9)c=mix(al,al*1.8+.12,smoothstep(.3,.9,1.-nv));c+=vC*vG*step(.5,vG)*(1.+.25*sin(uTime*4.+b.y*20.));
c+=(al*vec3(.55,.95,1.15)+vec3(.020,.040,.050))*smoothstep(.55,.68,nv)*smoothstep(-.1,.4,N.y*.5-N.x*uSide)*.75;if(back)c*=.80;c=mix(c,uFlashCol,uFlash);gl_FragColor=vec4(c,0.);}`;
