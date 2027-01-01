// The light every fighter's new effects are drawn with. It is Agario's edge.ts opened up to everybody: the same needle-pointed cuts, lines and glints, plus fire, blows, shock rings,
// lightning, rays, seals and sparks. The colours are handed over with each stroke, so one small set of meshes and shaders serves every fighter, which is what keeps it light on phones.
import * as THREE from 'three';
import type { Well } from './ink';
import { NOISE, type Stroke } from './brush';
import { ARC, GLINT, LINE, TONE, dyed, light } from './edge';
type C3 = [number, number, number];
/** hot: the white of it. mid: the body. deep: where it tears away. halo: the glow around it. spark: lightning, and the odd bright splinter. Above 1 is brighter than white paper */
export interface Paint { hot: C3; mid: C3; deep: C3; halo: C3; spark: C3 }
const HEAD = 'uniform vec3 cH,cM,cD,cG,cS;', own = (f: string) => HEAD + dyed(f, { hot: 'cH', mid: 'cM', deep: 'cD', halo: 'cG' }), T = dyed(TONE, { hot: 'cH', mid: 'cM', deep: 'cD', halo: 'cG' });
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SHAPES = {
  arc: own(ARC), line: own(LINE), glint: own(GLINT),
  /** a sweep of fire: the outside is as sharp as a blade, the inside breaks up into licking tongues */
  flame: `${HEAD}varying vec2 v;uniform float t,seed,span,fat;${NOISE}${T}void main(){vec2 p=(v-.5)*2.;float r=length(p),u=atan(p.y,p.x)/span+.5;float head=1.-pow(1.-min(1.,t*4.5),3.),tail=smoothstep(.22,1.,t)*.96,x=(u-tail)/max(.02,head-tail);if(x<=0.||x>=1.)discard;
float w=pow(x,.95)*pow(1.-x,.42)*1.65,n=ns(vec2(u*span*2.3-t*2.+seed,r*6.)),q=ns(vec2(u*span*8.+seed*2.,r*30.+t*5.)),lick=pow(abs(fract(u*span*1.5+n*.75+(.9-r)*1.7+seed)-.5)*2.,1.5);
float D=fat*w*(.42+1.05*lick)*(1.-.35*t),d=(.90-r)/max(D,.001),aa=fwidth(r)*1.2,in_=smoothstep(0.,aa/max(D,.001),d)*smoothstep(1.,1.-aa/max(D,.004),d)*smoothstep(-.03,.03,1.15-d*.55-t*t*1.2-q*.72);
float thin=smoothstep(aa,0.,abs(r-.95-.014*sin(u*7.+seed))-.004*w)*step(q,.66-t*.4),halo=exp(-abs(r-.90+D*.3)*(12.+10.*t))*w*(1.-t)*.55*smoothstep(1.,.93,r);gl_FragColor=vec4(tone(d*.92,q*.5)*in_+cM*thin*(1.-in_)+cG*halo*(1.-in_),max(in_,thin*.8));}`,
  /** a blow landing, thrown forward along +x. curl: 0 hard needles, 1 tongues of fire. rays: how many */
  burst: `${HEAD}varying vec2 v;uniform float t,seed,curl,rays;${NOISE}${T}void main(){vec2 p=(v-.5)*2.;float r=length(p),g=1.-pow(1.-min(1.,t*4.),3.),n=ns(vec2(r*4.-t*2.,seed)),a=atan(p.y,p.x)+curl*(.55*r*(1.+t)+(n-.5)*.7);float k=6.2832/rays,c=a/k,i=mod(floor(c),rays),f=abs(fract(c)-.5)*2.;
float z=h2(vec2(i,seed)),fwd=.62+.38*cos(a),L=(.20+.78*pow(z,1.25))*fwd*g,W=(.040+.050*curl)*(1.-t*.7)*(.6+.4*fwd),h=W*(1.-r/max(L,.01))-f*.5*k*r*.92,hole=smoothstep(.10,.80,t)*.80,aa=max(fwidth(r),.001)*1.1,tn=ns(vec2(a*4.,r*18.+seed));
float in_=smoothstep(-aa*.4,aa*.6,h)*smoothstep(-.02,.02,r-hole+(tn-.5)*.16);vec3 col=tone(clamp(r*mix(.95,1.35,curl)+t*.50,0.,1.),tn*.6);
float R=.30+.62*(1.-pow(1.-t,2.4)),ring=smoothstep(aa,0.,abs(r-R)-.0035)*step(ns(vec2(a*2.2,seed+4.)),.56-t*.35)*step(.06,t);float core=smoothstep(.085+aa,.085-aa,r)*step(t,.34);in_=max(in_,core);col=mix(col,cH,core);
gl_FragColor=vec4(col*in_+cM*ring*(1.-in_)+cG*exp(-r*4.6)*(1.-t)*.50*(1.-in_)*smoothstep(1.,.75,r),max(in_,ring*.85));}`,
  /** a ring of pressure running outward, its back edge torn into threads. On the ground, or around a fist */
  ring: `${HEAD}varying vec2 v;uniform float t,seed;${NOISE}${T}void main(){vec2 p=(v-.5)*2.;float r=length(p),a=atan(p.y,p.x),e=1.-pow(1.-t,2.6),R=.16+.76*e,w=.26*(1.-t)*(.55+.45*ns(vec2(a*1.6,seed))),d=(R-r)/max(w,.001),aa=fwidth(r)*1.2,n=ns(vec2(a*7.+seed,r*4.-t*3.)),m=ns(vec2(a*19.,r*7.+seed));
float in_=smoothstep(-aa/max(w,.004),aa/max(w,.004),d)*smoothstep(1.,.92,d)*smoothstep(-.03,.03,1.06-d*.85-(n*.6+m*.4)*.95-t*.42),thin=smoothstep(aa,0.,abs(r-R-.045)-.004)*step(n,.70-t*.35);gl_FragColor=vec4(tone(d,n*.6)*in_+cM*thin*(1.-in_)+cG*exp(-abs(r-R)*13.)*(1.-t)*.5*(1.-in_)*smoothstep(1.,.92,r),max(in_,thin*.8));}`,
  /** a column of fire around somebody: v.x runs around it, v.y climbs. thick: how much it hides */
  pillar: `${HEAD}varying vec2 v;uniform float t,time,seed,thick,soft;${NOISE}${T}void main(){vec2 q=vec2(v.x*18.+seed,v.y);q.x+=sin(q.y*4.+q.x*.8+time*6.)*.4*q.y;float a=fb(vec2(q.x*.55,time*1.7+seed)),b=ns(vec2(q.x*1.9,q.y*2.6-time*5.)),lick=abs(fract(q.x*.5+a*.5)-.5)*2.;
float top=((.26+.72*a)*(1.-lick*.62)+b*.18)*min(1.,t*6.),h=top-v.y-smoothstep(.40,1.,t)*(.35+.75*b),aa=fwidth(v.y)*1.5;float in_=smoothstep(-aa,aa,h)*step(.20+.6*soft,h+b*.55+.25);vec3 c=tone(clamp(1.-h*2.1+v.y*.3,0.,1.),b*.4);
float ln=smoothstep(.93,1.,ns(vec2(q.x*5.,q.y*.7-time*2.5)))*smoothstep(1.,.2,v.y)*(1.-t);gl_FragColor=vec4((c*in_*thick+cM*ln*.7+cG*exp(-max(0.,-h)*7.)*(1.-t)*.20*smoothstep(1.,.6,v.y)),in_*thick);}`,
  /** a jagged thread of lightning */
  zap: `${HEAD}varying vec2 v;uniform float t,seed;${NOISE}void main(){float x=v.x,y=(v.y-.5)*2.,f=floor(t*4.),z=(ns(vec2(x*7.+seed,f))-.5)*1.1+(ns(vec2(x*19.+seed,f+4.))-.5)*.5;z*=sin(x*3.1416);float d=abs(y-z),aa=fwidth(y),w=.085*sin(x*3.1416)*(1.-t);float in_=smoothstep(w+aa,w*.4,d)*step(ns(vec2(x*5.,f+seed)),1.-t*.6);gl_FragColor=vec4(mix(cS,cH,smoothstep(w*.55,0.,d))*in_+cS*exp(-d*7.)*.30*(1.-t)*sin(x*3.1416)*(1.-y*y)*(1.-in_),in_);}`,
  /** a ray of light, from her hand along x: a white heart, two gold threads winding around it, and a thin rainbow on its edges. len: how many times longer than wide */
  beam: `${HEAD}varying vec2 v;uniform float t,time,seed,len;${NOISE}void main(){float x=v.x*len,y=(v.y-.5)*2.,op=min(1.,t*9.)*(1.-smoothstep(.50,1.,t)),st=smoothstep(0.,.9,x),en=1.-.8*smoothstep(.93,1.,v.x),aa=fwidth(y)*1.2,n=ns(vec2(x*1.6-time*30.,y*3.+seed)),m=ns(vec2(x*4.-time*52.,y*9.));
float W=op*(.40+.045*sin(time*48.))*sqrt(st)*en,d=abs(y)/max(W,.001);float in_=smoothstep(1.+aa/max(W,.01),1.,d)*step(d*.62+m*.5,1.04);vec3 c=mix(mix(cH,cM,smoothstep(.26,.32,d+(n-.5)*.35)),cD,smoothstep(.76,.82,d+(n-.5)*.2));
float A=in_;for(int i=0;i<2;i++){float s=float(i)*3.1416,ph=x*1.25-time*20.+s,o=(W+.17*op)*sin(ph),th=.045*op*(.55+.45*cos(ph))*st*en,l=smoothstep(th+aa,th,abs(y-o));float front=step(0.,cos(ph));l*=max(front,1.-in_);c=mix(c,cS,l);A=max(A,l);}
float e=(abs(y)-W)/max(op,.05),pr=smoothstep(.05,.075,e)*smoothstep(.135,.11,e)*step(.25,op)*step(n,.66);vec3 hue=.5+.5*cos(6.283*(x*.22-time*2.+vec3(0.,.33,.67)));c=mix(c,mix(hue,vec3(1.),.25)*1.5,pr*(1.-A));A=max(A,pr);
gl_FragColor=vec4(c*A+cG*exp(-max(0.,abs(y)-W)*5.5)*op*.50*st*en*(1.-A)*(1.-y*y),A);}`,
  /** the seal of the Aether in lines of light: rings, hour marks, an eight-pointed star and crescent moons. It draws itself around, holds, and scatters */
  seal: `${HEAD}varying vec2 v;uniform float t,time,seed,o;${NOISE}void main(){vec2 p=(v-.5)*2.;float r=length(p),a=atan(p.y,p.x),a2=a+time*.5,w=.008,aa=fwidth(r)*1.1;if(r>1.)discard;float l=min(abs(r-.95),min(abs(r-.86)+.002,abs(r-.44)));float tk=abs(fract(a2*36./6.2832)-.5)/36.*6.2832*r;if(r>.86&&r<.95)l=min(l,tk+.001);
float b=a-time*.35,k=6.2832/8.,g=abs(mod(b+k*.5,k)-k*.5);vec2 q=r*vec2(cos(g),sin(g));l=min(l,max(abs(dot(q-vec2(.84,0.),normalize(vec2(.36,1.)))),step(.84,r)));float k4=6.2832/4.,g4=mod(a2+k4*.5,k4)-k4*.5;vec2 c=r*vec2(cos(g4),sin(g4))-vec2(.65,0.);float moon=max(length(c)-.085,.075-length(c-vec2(.04,0.)));l=min(l,max(0.,moon));
float on=smoothstep(0.,.12,t)*(1.-smoothstep(.70,1.,t)),dr=smoothstep(0.,.03,t*3.6-fract(a/6.2832+.25)),keep=step(ns(p*9.+seed),1.15-smoothstep(.65,1.,t));float A=smoothstep(w+aa,w-aa*.2,l)*dr*keep*o,tip=exp(-abs(t*3.6-fract(a/6.2832+.25))*26.)*step(t,.3);
gl_FragColor=vec4(mix(cM,cH,clamp(smoothstep(w,0.,l)*.55+tip,0.,1.))*A+cG*(exp(-l*24.)*.32+.05)*on*dr*o*(1.-A)*smoothstep(1.,.96,r),A);}`,
  /** what streams behind something thrown. Its head is at x = 1 */
  comet: `${HEAD}varying vec2 v;uniform float t,time,seed,o;${NOISE}${T}void main(){float b=1.-v.x,y=(v.y-.5)*2.,wob=(ns(vec2(b*3.-time*5.,seed))-.5)*.34*b,Y=y-wob,w=.72*pow(1.-b,1.5)*sqrt(smoothstep(0.,.16,b)),aa=fwidth(y)*1.2,n=ns(vec2(b*3.5-time*9.,Y*9.+seed)),m=ns(vec2(b*2.-time*6.,Y*22.+seed)),d=abs(Y)/max(w,.002);
float in_=smoothstep(1.+aa/max(w,.01),1.,d)*smoothstep(-.03,.03,1.12-b*.80-d*.22-(n*.6+m*.4)*.85);float thin=smoothstep(aa,0.,abs(abs(Y)-w*1.22-.03)-.012*(1.-b))*step(n,.52)*step(.1,b)*step(b,.8);gl_FragColor=vec4(tone(clamp(d*.50+b*.85+.05,0.,1.),n*.6)*in_+cM*thin*(1.-in_)+cG*exp(-d*1.9)*(1.-b)*.38*(1.-y*y)*(1.-in_)*smoothstep(0.,.1,b),max(in_,thin*.8))*o;}`,
  /** an orb: a round heart of light, a star turning in it and a thin gold ring tilted around it */
  orb: `${HEAD}varying vec2 v;uniform float time,seed,o;void main(){vec2 p=(v-.5)*2.;float r=length(p),a=time*1.7+seed,aa=fwidth(r)*1.2;vec2 k=abs(p),q=abs(mat2(cos(a),-sin(a),sin(a),cos(a))*p);float s1=.97-sqrt(k.x)-sqrt(k.y*.92),s2=.74-sqrt(q.x)-sqrt(q.y),h=max(s1,s2),e=fwidth(h);float st=smoothstep(-e,e,h),ball=smoothstep(.31+aa,.31,r);vec3 c=mix(cM,cH,max(smoothstep(.255+aa,.255,length(p+vec2(-.03,-.03))),st));float A=max(ball,st);
float b=time*2.3+seed;vec2 z=mat2(cos(.5),-sin(.5),sin(.5),cos(.5))*p;z.y*=2.7;float R=length(z),rg=smoothstep(.030+aa,.006,abs(R-.60))*(.35+.65*smoothstep(-.6,1.,cos(atan(z.y,z.x)-b)));rg*=max(step(z.y,0.),1.-ball);c=mix(c,cS,rg);A=max(A,rg);gl_FragColor=vec4(c*A+cG*exp(-r*4.2)*.70*(1.-A)*smoothstep(1.,.7,r),A)*o;}`,
};
type Name = keyof typeof SHAPES;
const EXTRA: Partial<Record<Name, string[]>> = { arc: ['span', 'fat'], flame: ['span', 'fat'], burst: ['curl', 'rays'], pillar: ['thick', 'soft'], beam: ['len'], seal: ['o'], comet: ['o'], orb: ['o'] };
/** how many of each can be seen at once. A stroke that finds none left is simply not drawn */
const COUNT: Record<Exclude<Name, 'comet' | 'orb'>, number> = { arc: 8, flame: 9, line: 18, glint: 4, burst: 7, ring: 7, pillar: 3, zap: 8, beam: 1, seal: 5 };
const quad = new THREE.PlaneGeometry(1, 1), along = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0), tube = new THREE.CylinderGeometry(1, 0.86, 1, 48, 1, true).translate(0, 0.5, 0);
type Mat = THREE.ShaderMaterial; type M = THREE.Mesh<THREE.BufferGeometry, Mat>;
const TINTS = { cH: 'hot', cM: 'mid', cD: 'deep', cG: 'halo', cS: 'spark' } as const;
const uniforms = (k?: Name): Record<string, THREE.IUniform> => ({ t: { value: 0 }, time: { value: 0 }, seed: { value: 0 }, ...Object.fromEntries(Object.keys(TINTS).map(c => [c, { value: new THREE.Vector3(1, 1, 1) }])), ...Object.fromEntries((k && EXTRA[k] || []).map(n => [n, { value: 1 }])) });
export const tint = (m: Mat, p: Paint) => { for (const [u, k] of Object.entries(TINTS)) (m.uniforms[u].value as THREE.Vector3).set(...p[k]); };
interface Live { k: Name; m: M; t: number; d: number; wait: number; bill: number | null; size: number; tall: number; spin: number; grow: number; wide: [number, number] | null }
interface Look { d?: number; wait?: number } interface Sweep extends Look { back?: boolean; span?: number; fat?: number; spin?: number; grow?: number; fire?: boolean }
/** what a loose spark is: a splinter thrown hard, an ember that drifts up and flickers, or a small star that hangs and twinkles */
export const SPLINTER = 0, EMBER = 1, STAR = 2;
const N = 340;
export class Glow {
  root = new THREE.Group(); /** drawn over the inked strokes instead of in their place: only the thin and quick parts, so the ink stays the shape you see */ over = false; /** ink under the light, for whoever has it on */ ink: Well | null = null; private live: Live[] = []; private pool = {} as Record<Name, M[]>; private motes: THREE.Mesh<THREE.InstancedBufferGeometry, Mat>; private at = 0; private clock = 0;
  constructor() {
    for (const k of Object.keys(COUNT) as (keyof typeof COUNT)[]) this.pool[k] = Array.from({ length: COUNT[k] }, () => this.mesh(k, k === 'seal' ? 18 : k === 'pillar' ? 21 : k === 'beam' ? 22 : 23));
    const g = new THREE.InstancedBufferGeometry(); g.setIndex(quad.index); g.setAttribute('position', quad.getAttribute('position')); for (const [k, n] of [['aP', 4], ['aV', 3], ['aI', 4], ['aH', 3], ['aM', 3]] as const) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(N * n), n)); g.instanceCount = N; (g.getAttribute('aI') as THREE.BufferAttribute).array.fill(-99);
    this.motes = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...light, uniforms: { now: { value: 0 } }, vertexShader: `attribute vec4 aP,aI;attribute vec3 aV,aH,aM;uniform float now;varying vec2 v;varying vec3 cA,cB;varying float kind,lit;void main(){float g=now-aI.x,a=g/max(aI.y,.001);v=position.xy*2.;cA=aH;cB=aM;kind=aP.w;lit=1.;if(a<0.||a>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
      float drag=kind<.5?5.:3.2,e=exp(-drag*g);vec3 p=aP.xyz+aV*(1.-e)/drag;vec2 X=vec2(1.,0.);float L,W;if(kind<.5){p.y-=.9*g*g;vec2 d=(viewMatrix*modelMatrix*vec4(aV,0.)).xy;float l=length(d);X=l>.001?d/l:X;L=(.035+l*e*.040)*(1.-a*.5);W=aI.z*(1.-a);}
      else{float h=aI.w*50.;p.y+=(kind<1.5?.55*g*g+.25*g:.10*g);p.x+=sin(g*(4.+aI.w*3.)+h)*.05*g;p.z+=cos(g*3.+h)*.05*g;lit=kind<1.5?.65+.35*sin(g*31.+h):.55+.45*sin(g*(9.+aI.w*8.)+h);L=W=aI.z*(kind<1.5?1.25*(1.-a):4.2*smoothstep(0.,.12,a)*(1.-a*a)*(.6+.4*lit));}
      vec4 q=viewMatrix*modelMatrix*vec4(p,1.);q.xy+=X*position.x*2.*L+vec2(-X.y,X.x)*position.y*2.*W;gl_Position=projectionMatrix*q;}`, fragmentShader: `varying vec2 v;varying vec3 cA,cB;varying float kind,lit;void main(){vec2 k=abs(v);float h=kind<.5?1.-k.x-k.y:kind<1.5?1.-length(v*vec2(1.5,1.)):1.-sqrt(k.x)-sqrt(k.y);if(h<0.){float g=kind>1.5?exp(-length(v)*4.)*.35*(1.-min(1.,length(v))):0.;if(g<.01)discard;gl_FragColor=vec4(cB*g*lit,0.);return;}gl_FragColor=vec4(mix(cB,cA,step(kind<1.5?.55:.10,h))*(.5+.5*lit),1.);}` }));
    this.motes.frustumCulled = false; this.motes.renderOrder = 24; this.root.add(this.motes);
  }
  /** a mesh somebody keeps and moves by themselves: a comet's tail, an orb, a seal that stays */
  mesh(k: Name, order: number): M { const m: M = new THREE.Mesh(k === 'pillar' ? tube : k === 'beam' ? along : quad, new THREE.ShaderMaterial({ ...light, uniforms: uniforms(k), vertexShader: VS, fragmentShader: SHAPES[k] })); m.visible = m.frustumCulled = false; m.renderOrder = order; this.root.add(m); return m; }
  private add(k: Name, p: Paint, at: THREE.Vector3, size: number, d: number, wait: number, extra: Record<string, number> = {}): Live | null {
    const m = this.pool[k].pop(); if (!m) return null; const u = m.material.uniforms; tint(m.material, p); u.seed.value = Math.random() * 40; u.t.value = 0; u.time.value = Math.random() * 9; for (const n in extra) u[n].value = extra[n]; m.visible = false; m.rotation.set(0, 0, 0); m.position.copy(at); m.scale.set(size, size, 1); const l: Live = { k, m, t: 0, d, wait, bill: null, size, tall: 1, spin: 0, grow: 0, wide: null }; this.live.push(l); return l;
  }
  /** a sweep. turn: which way the disc it lies on is tipped. roll: where on that disc its middle is. fire: with tongues of flame inside */
  arc(p: Paint, at: THREE.Vector3, r: number, turn: THREE.Euler, roll = 0, o: Sweep = {}) { this.ink?.arc(at, r, turn, roll, o); const l = this.add(o.fire && !this.over ? 'flame' : 'arc', p, at, r * 2, o.d ?? 0.3, o.wait ?? 0, { span: o.span ?? 3, fat: Math.min(o.fat ?? 0.3, this.over ? 0.09 : 9) }); if (!l) return; l.m.setRotationFromEuler(turn); l.m.rotateZ(roll); if (o.back) l.m.rotateX(Math.PI); l.spin = o.spin ?? 0; l.grow = o.grow ?? 0.06; }
  line(p: Paint, at: THREE.Vector3, len: number, angle: number, o: Look & { w?: number } = {}) { this.ink?.line(at, len, angle, o); const l = this.add('line', p, at, len, o.d ?? 0.24, o.wait ?? 0); if (l) { l.bill = angle; l.m.scale.set(len, (o.w ?? 0.26) * (this.over ? 0.62 : 1), 1); } }
  glint(p: Paint, at: THREE.Vector3, size: number, d = 0.2, wait = 0) { if (this.over) size *= 0.62; const l = this.add('glint', p, at, size, d, wait); if (l) l.bill = 0; }
  /** a blow landing. angle: where it is thrown. curl: 0 needles, 1 fire */
  burst(p: Paint, at: THREE.Vector3, size: number, angle: number, curl: number, o: Look & { rays?: number } = {}) { if (this.over) return; this.ink?.splash(at, size * 1.5, angle, { d: (o.d ?? 0.3) * 1.35, wait: o.wait }); const l = this.add('burst', p, at, size, o.d ?? 0.3, o.wait ?? 0, { curl, rays: o.rays ?? 17 }); if (l) l.bill = angle; }
  /** a ring of pressure. turn null: facing the viewer */
  ring(p: Paint, at: THREE.Vector3, size: number, turn: THREE.Euler | null, o: Look = {}) { const l = this.add('ring', p, at, size, o.d ?? 0.4, o.wait ?? 0); if (!l) return; if (turn) l.m.setRotationFromEuler(turn); else l.bill = 0; }
  pillar(p: Paint, at: THREE.Vector3, r0: number, r1: number, h: number, o: Look & { thick?: number; soft?: number } = {}) { if (this.over) return; const l = this.add('pillar', p, at, 1, o.d ?? 0.55, o.wait ?? 0, { thick: o.thick ?? 0.7, soft: o.soft ?? 0 }); if (l) { l.wide = [r0, r1]; l.tall = h; l.m.scale.set(r0, h, r0); } }
  zap(p: Paint, at: THREE.Vector3, len: number, angle: number, o: Look = {}) { const l = this.add('zap', p, at, len, o.d ?? 0.2, o.wait ?? 0); if (l) { l.bill = angle; l.m.scale.set(len, len * 0.42, 1); } }
  /** a fight seen from behind */ deep = false;
  beam(p: Paint, from: THREE.Vector3, len: number, dir: number, angle: number, w: number, d: number) { this.ink?.line(from.clone().add(new THREE.Vector3(Math.cos(angle) * dir, Math.sin(angle), 0).multiplyScalar(len * 0.48)), len, angle * dir, { w: w * 0.95, d }); const l = this.add('beam', p, from, 1, d, 0, { len: len / w }); if (l) { l.m.scale.set(len * dir, w, 1); l.m.rotation.z = angle * dir; } /* seen from behind in a 3D fight a beam needs a second side */ if (this.deep) { const f = this.add('beam', p, from, 1, d, 0, { len: len / w }); if (f) { f.m.scale.set(len * dir, w, 1); f.m.rotation.z = angle * dir; f.m.rotateX(Math.PI / 2); } } }
  seal(p: Paint, at: THREE.Vector3, size: number, turn: THREE.Euler, o: Look & { o?: number } = {}) { if ((o.o ?? 1) === 1) this.ink?.arc(at, size * 0.5, turn, Math.random() * 6, { span: 6.1, fat: 0.17, d: (o.d ?? 0.8) * 0.75, wait: o.wait }); const l = this.add('seal', p, at, size, o.d ?? 0.8, o.wait ?? 0, { o: o.o ?? 1 }); if (l) l.m.setRotationFromEuler(turn); }
  /** loose sparks. dir: where most of them go. wide: 0 a jet, 1 every way */
  spray(p: Paint, kind: number, at: THREE.Vector3, n: number, dir: THREE.Vector3, speed: number, wide = 0.5, o: { size?: number; life?: number; room?: number } = {}) {
    if (this.over) n = Math.ceil(n * 0.6);
    const g = this.motes.geometry, [P, V, I, H, B] = ['aP', 'aV', 'aI', 'aH', 'aM'].map(k => g.getAttribute(k) as THREE.InstancedBufferAttribute), q = new THREE.Vector3(), room = o.room ?? 0, size = o.size ?? (kind === STAR ? 0.03 : 0.013), life = o.life ?? (kind === SPLINTER ? 0.34 : 0.85);
    for (let k = 0; k < n; k++) { const i = this.at = (this.at + 1) % N, R = () => (Math.random() - 0.5) * room, bright = Math.random() > 0.82; q.randomDirection().multiplyScalar(wide).addScaledVector(dir, 1 - wide * 0.55).normalize().multiplyScalar(speed * (0.35 + Math.random() ** 2 * 1.1)); V.setXYZ(i, q.x, q.y, q.z); P.setXYZW(i, at.x + R() + q.x * 0.02, at.y + R() + q.y * 0.02, at.z + R() * 0.6, kind); I.setXYZW(i, this.clock, life * (0.6 + Math.random() * 0.8), size * (0.55 + Math.random() * 0.9), Math.random()); H.setXYZ(i, ...(bright ? p.spark : p.hot)); B.setXYZ(i, ...(bright ? p.spark : p.mid)); }
    for (const a of [P, V, I, H, B]) a.needsUpdate = true;
  }
  update(dt: number, cam: THREE.Quaternion) {
    this.clock += dt; this.motes.material.uniforms.now.value = this.clock;
    for (const l of [...this.live]) {
      if (l.wait > 0) { l.wait -= dt; if (l.wait > 0) continue; } const m = l.m, u = m.material.uniforms, k = Math.min(1, (l.t += dt) / l.d); m.visible = true; u.t.value = k; u.time.value += dt;
      if (l.bill !== null) { m.quaternion.copy(cam); m.rotateZ(l.bill); } if (l.wide) { const r = l.wide[0] + (l.wide[1] - l.wide[0]) * (1 - (1 - k) ** 2.4); m.scale.set(r, l.tall, r); } if (l.grow) m.scale.setScalar(l.size * (1 + l.grow * k)); if (l.spin) m.rotateZ(l.spin * dt);
      if (k >= 1) { m.visible = false; this.live.splice(this.live.indexOf(l), 1); this.pool[l.k].push(m); }
    }
  }
}
/** the ribbon a fist or a foot leaves behind it, in light: bright in the middle, torn into threads along its length */
const RIBBON = `${HEAD}varying vec3 s;uniform float time,seed;${NOISE}${T}void main(){float n=ns(vec2(s.x*4.-time*3.,s.y*2.+seed)),m=ns(vec2(s.x*2.6-time*2.,s.y*15.+seed)),w=smoothstep(0.,.10,s.x)*pow(1.-s.x,1.15)*(.62+.38*n)*smoothstep(.05,.7,s.z),Y=s.y+(n-.5)*.35*s.x,d=abs(Y)/max(w,.001),aa=fwidth(s.y)*1.2,in_=smoothstep(1.+aa/max(w,.01),1.,d)*smoothstep(-.03,.03,1.12-s.x*.85-m*.72-d*.12)*step(.30,s.z);float halo=exp(-d*1.6)*(1.-s.x)*.42*(1.-s.y*s.y)*s.z;gl_FragColor=vec4(tone(clamp(d*.60+s.x*.45,0.,1.),m*.4)*in_+cG*halo*(1.-in_),in_);}`;
export function relight(s: Stroke) { const m = s.mesh.material; Object.assign(m, light); m.uniforms = { ...m.uniforms, ...uniforms() }; m.fragmentShader = RIBBON; m.needsUpdate = true; s.mesh.visible = false; return s; }
