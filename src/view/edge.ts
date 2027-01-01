// Cuts made of light, for a sword: needle-pointed arcs that open in a few frames and tear away into threads, razor lines, flying splinters
// and a glint where the blade lands. No ink around any of it. Everything is worked out in the shaders, so it stays sharp at any size.
import * as THREE from 'three';
import { NOISE } from './brush';
import type { Well } from './ink';
/** glow adds light, solid colour covers what is behind it. Either way the finishing pass leaves the colours alone */
export const light = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor } as const;
const WHITE = 'vec3(1.9,2.1,2.2)', CYAN = 'vec3(.16,.95,1.75)', BLUE = 'vec3(.015,.16,.95)';
/** FORMS. Fujin Agario: the same cuts without their blue, 0 to 1 */ export const PALE = { value: 0 };
export const grey = (f: string) => { const m = (a: string, b: string) => `mix(${a},${b},pale)`; return 'uniform float pale;' + f.replaceAll(WHITE, m(WHITE, 'vec3(2.3,2.3,2.3)')).replaceAll(CYAN, m(CYAN, 'vec3(.92,1.02,1.12)')).replaceAll(BLUE, m(BLUE, 'vec3(.07,.085,.12)')).replace(/vec3\(\.0[345],\.(?:30?|34|40),1\.\)/g, q => m(q, 'vec3(.30,.36,.44)')); };
/** the colours of a set of cuts, as shader colours: the hot edge, the body, the deep tail, and the glow around it all. Agario's wind unless someone brings their own */
export interface Tones { hot: string; mid: string; deep: string; halo: string }
export const dyed = (f: string, c?: Tones) => c ? f.replaceAll(WHITE, c.hot).replaceAll(CYAN, c.mid).replaceAll(BLUE, c.deep).replace(/vec3\(\.0[345],\.(?:30?|34|40),1\.\)/g, c.halo) : grey(f);
/** d: 0 on the cutting edge, 1 where the threads end. s: how torn it is there. The three flat tones of a drawn slash */
export const TONE = `vec3 tone(float d,float s){return mix(mix(${WHITE},${CYAN},smoothstep(.30,.34,d+s*.22)),${BLUE},smoothstep(.70,.74,d+s*.25));}`;
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
export const ARC = `varying vec2 v;uniform float t,seed,span,fat;${NOISE}${TONE}void main(){vec2 p=(v-.5)*2.;float r=length(p),u=atan(p.y,p.x)/span+.5;
float head=1.-pow(1.-min(1.,t*4.5),3.),tail=smoothstep(.18,1.,t)*.96,x=(u-tail)/max(.02,head-tail);if(x<=0.||x>=1.)discard;
float w=pow(x,1.15)*pow(1.-x,.42)*1.75,D=fat*w*(1.-.55*t),d=(.90-r)/max(D,.001),aa=fwidth(r)*1.2;
float n=ns(vec2(u*span*2.2+seed,r*58.)),m=ns(vec2(u*span*4.6+seed*2.,r*120.)),torn=n*.65+m*.35,hold=1.12-d*.95-t*t*1.1;
float inside=smoothstep(0.,aa/max(D,.001),d)*smoothstep(1.,.96,d)*smoothstep(-.02,.02,hold-torn);
float thin=smoothstep(aa,0.,abs(r-.955-.012*sin(u*5.+seed))-.0035*w)*step(.12,x)*step(torn,.72-t*.5);thin=max(thin,smoothstep(aa,0.,abs(r-.90+D*1.12+.02*u)-.003*w)*step(torn,.62-t*.4));
float halo=exp(-abs(r-.90+D*.25)*(15.+16.*t))*w*(1.-t)*.55*smoothstep(1.,.93,r);vec3 c=tone(d,torn)*inside+${CYAN}*1.2*thin*(1.-inside);
gl_FragColor=vec4(c+vec3(.03,.30,1.)*halo*(1.-inside),max(inside,thin*.8));}`;
export const LINE = `varying vec2 v;uniform float t,seed;${NOISE}${TONE}void main(){float x=v.x,y=(v.y-.5)*2.,head=min(1.,t*7.),q=x/max(head,.01);if(q>=1.)discard;float lens=pow(1.-abs(2.*q-1.),.75),open=pow(1.-t,1.6),W=.34*lens*open,aa=fwidth(y)*1.2,n=ns(vec2(x*9.+seed,y*14.));
float inside=smoothstep(aa,-aa,abs(y)-W*(.8+.35*n)),thin=smoothstep(aa,0.,abs(abs(y)-W-.10-.22*t)-.018*lens)*step(n,.75-t*.8)*step(.1,t);float halo=exp(-abs(y)*4.2)*lens*open*.8*(1.-y*y);
gl_FragColor=vec4(tone(abs(y)/max(W,.001)*.62,0.)*inside+${CYAN}*thin+vec3(.04,.34,1.)*halo*(1.-inside),max(inside,thin*.8));}`;
/** a glint: four needles and a hard white middle */
export const GLINT = `varying vec2 v;uniform float t;void main(){vec2 p=(v-.5)*2.,k=abs(p);float g=pow(1.-t,1.5),l=.35+.65*min(1.,t*6.),a=(1.-k.x/l)*.055*g-k.y,b=(1.-k.y/(l*.62))*.05*g-k.x,c=.16*g-length(p),h=max(max(a,b),c),aa=fwidth(h);float in_=smoothstep(-aa,aa,h),r=length(p);float halo=exp(-r*5.)*g*(1.-min(1.,r));gl_FragColor=vec4(mix(${CYAN},${WHITE},smoothstep(0.,.03,h))*in_+vec3(.05,.40,1.)*halo*(1.-in_),in_);}`;
/** a flying blade of wind: three curved needles and the thin circle they draw */
const STAR = `varying vec2 v;uniform float t,time;${TONE}void main(){vec2 p=(v-.5)*2.;float r=length(p),a=atan(p.y,p.x)-time*30.+r*1.5,s=abs(fract(a*3./6.2832)-.5)*2.,w=(1.-r/.92)*.62*smoothstep(.02,.2,r),h=w-(1.-s),aa=fwidth(h);float in_=max(smoothstep(-aa,aa,h),smoothstep(.17,.15,r)),e=smoothstep(.014,.004,abs(r-.86))*smoothstep(.35,.9,fract(a*3./6.2832)),halo=exp(-r*3.2)*.8*(1.-min(1.,r));gl_FragColor=vec4(mix(${WHITE},${CYAN},smoothstep(.05,.5,r)*step(h,.2))*in_+${CYAN}*e+vec3(.03,.3,1.)*halo*(1.-in_),max(in_,e));}`;
const make = (f: string, u: Record<string, number>, c?: Tones) => new THREE.ShaderMaterial({ ...light, uniforms: Object.fromEntries(Object.entries({ t: 0, seed: 0, ...u }).map(([k, x]) => [k, { value: x } as THREE.IUniform]).concat([['pale', PALE]])), vertexShader: VS, fragmentShader: dyed(f, c) });
const quad = new THREE.PlaneGeometry(1, 1), KIND = { arc: (c?: Tones) => make(ARC, { span: 3, fat: 0.3 }, c), line: (c?: Tones) => make(LINE, {}, c), glint: (c?: Tones) => make(GLINT, {}, c) };
export const starMat = () => make(STAR, { time: 0 }), arcMat = () => KIND.arc(), lineMat = () => KIND.line();
/** the ribbon behind the blade itself. For a Stroke: s.x runs back along it, s.y across it */
export const RIBBON = `varying vec3 s;uniform float time,seed;${NOISE}${TONE}void main(){float d=(1.-s.y)*.5,w=pow(1.-s.x,1.35)*.92,aa=fwidth(s.y),n=ns(vec2(s.x*2.4-time*2.,s.y*24.+seed));float k=d/max(w,.001),in_=smoothstep(1.,1.-aa*2.,k)*smoothstep(-.02,.02,1.1-k*.9-n*.75-s.x*.5)*step(.35,s.z);if(in_<.01)discard;gl_FragColor=vec4(tone(k,n)*in_,in_);}`;
type Name = keyof typeof KIND; interface Live { k: Name; m: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; t: number; d: number; wait: number; bill: number | null; spin: number; grow: number; size: number }
const N = 420;
export class Edges {
  root = new THREE.Group(); /** where its brush strokes come from. Without one it is light alone */ ink: Well | null = null; private live: Live[] = []; private pool: Record<Name, Live['m'][]> = { arc: [], line: [], glint: [] }; private bits: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>; private at = 0; private clock = 0;
  constructor(tones?: Tones) {
    for (const [k, n] of [['arc', 14], ['line', 22], ['glint', 4]] as [Name, number][]) for (let i = 0; i < n; i++) { const m = new THREE.Mesh(quad, KIND[k](tones)); m.visible = m.frustumCulled = false; m.renderOrder = 23; this.root.add(m); this.pool[k].push(m); }
    const g = new THREE.InstancedBufferGeometry(); g.setIndex(quad.index); g.setAttribute('position', quad.getAttribute('position')); for (const [k, n] of [['aP', 3], ['aV', 3], ['aI', 4]] as const) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(N * n), n)); g.instanceCount = N;
    this.bits = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...light, uniforms: { now: { value: 0 } }, vertexShader: `attribute vec3 aP,aV;attribute vec4 aI;uniform float now;varying vec2 v;varying float h;void main(){float a=(now-aI.x)/max(aI.y,.001);v=position.xy*2.;h=aI.w;if(a<0.||a>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}float g=now-aI.x,e=exp(-5.*g);vec3 p=aP+aV*(1.-e)/5.-vec3(0.,.9*g*g,0.);vec4 q=viewMatrix*modelMatrix*vec4(p,1.);vec2 d=(viewMatrix*modelMatrix*vec4(aV,0.)).xy;float l=length(d);d=l>.001?d/l:vec2(1.,0.);float L=(.035+l*e*.040)*(1.-a*.5),W=aI.z*(1.-a);q.xy+=d*position.x*2.*L+vec2(-d.y,d.x)*position.y*2.*W;gl_Position=projectionMatrix*q;}`, fragmentShader: dyed(`varying vec2 v;varying float h;void main(){float k=1.-abs(v.x)-abs(v.y);if(k<0.)discard;gl_FragColor=vec4(h>.92?vec3(2.2,1.35,.35):mix(${CYAN},${WHITE},step(.28,k+h*.25)),1.);}`, tones) })); this.bits.frustumCulled = false; this.bits.renderOrder = 24; this.root.add(this.bits); (g.getAttribute('aI') as THREE.BufferAttribute).array.fill(-99);
  }
  private add(k: Name, d: number, wait: number): Live | null { const m = this.pool[k].pop(); if (!m) return null; m.material.uniforms.seed.value = Math.random() * 40; m.visible = false; m.rotation.set(0, 0, 0); m.position.z = 0; const l: Live = { k, m, t: 0, d, wait, bill: null, spin: 0, grow: 0, size: 1 }; this.live.push(l); return l; }
  /** a sweep. turn: which way the disc it lies on is tipped. roll: where on that disc its middle is. back: swept the other way */
  arc(at: THREE.Vector3, size: number, turn: THREE.Euler, roll: number, o: { back?: boolean; span?: number; fat?: number; d?: number; wait?: number; spin?: number; grow?: number } = {}) { this.ink?.arc(at, size, turn, roll, o); const l = this.add('arc', o.d ?? 0.3, o.wait ?? 0); if (!l) return; const u = l.m.material.uniforms; u.span.value = o.span ?? 3; u.fat.value = o.fat ?? 0.3; l.m.position.copy(at); l.m.setRotationFromEuler(turn); l.m.rotateZ(roll); if (o.back) l.m.rotateX(Math.PI); l.size = size * 2; l.spin = o.spin ?? 0; l.grow = o.grow ?? 0.06; }
  /** a razor line, always facing the viewer */
  line(at: THREE.Vector3, len: number, angle: number, o: { w?: number; d?: number; wait?: number } = {}) { this.ink?.line(at, len, angle, o); const l = this.add('line', o.d ?? 0.26, o.wait ?? 0); if (!l) return; l.m.position.copy(at); l.bill = angle; l.size = len; l.m.scale.set(len, o.w ?? 0.34, 1); }
  glint(at: THREE.Vector3, size: number, d = 0.2, wait = 0) { const l = this.add('glint', d, wait); if (!l) return; l.m.position.copy(at); l.bill = 0; l.size = size; l.m.scale.set(size, size, 1); }
  /** splinters. dir: where most of them go, wide: 0 a jet, 1 every way */
  shards(at: THREE.Vector3, n: number, dir: THREE.Vector3, speed: number, wide = 0.5, w = 0.013) {
    const [P, V, I] = ['aP', 'aV', 'aI'].map(k => this.bits.geometry.getAttribute(k) as THREE.InstancedBufferAttribute), q = new THREE.Vector3(); for (let k = 0; k < n; k++) { const i = this.at = (this.at + 1) % N; q.randomDirection().multiplyScalar(wide).addScaledVector(dir, 1 - wide * 0.55).normalize().multiplyScalar(speed * (0.35 + Math.random() ** 2 * 1.1)); V.setXYZ(i, q.x, q.y, q.z); P.setXYZ(i, at.x + q.x * 0.02, at.y + q.y * 0.02, at.z + q.z * 0.02); I.setXYZW(i, this.clock, 0.22 + Math.random() * 0.4, w * (0.5 + Math.random()), Math.random()); } P.needsUpdate = V.needsUpdate = I.needsUpdate = true;
  }
  update(dt: number, cam: THREE.Quaternion) {
    this.clock += dt; this.bits.material.uniforms.now.value = this.clock; for (const l of [...this.live]) { if (l.wait > 0) { l.wait -= dt; if (l.wait > 0) continue; } const m = l.m; m.visible = true; l.t += dt; const u = Math.min(1, l.t / l.d); m.material.uniforms.t.value = u; if (l.bill !== null) { m.quaternion.copy(cam); m.rotateZ(l.bill); } else { m.scale.setScalar(l.size * (1 + l.grow * u)); if (l.spin) m.rotateZ(l.spin * dt); } if (u >= 1) { m.visible = false; this.live.splice(this.live.indexOf(l), 1); this.pool[l.k].push(m); } }
  }
}
