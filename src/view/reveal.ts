// A beaten boss lets go of its big shape: ink smoke in its colours climbs over it, sparks and scraps are drawn in, the shape
// burns away inside, the cloud draws together, and when it bursts there is a person standing there. Flat smoke with an ink line and light in its heart.
import * as THREE from 'three';
import { light } from './edge';

/** deep, mid and pale: the smoke. glow: the light inside it, sparks: what flies, paper and mark: the scraps. All in linear light */
export interface Smoke { deep: string; mid: string; pale: string; glow: string; sparks: [string, string]; paper: string; mark: string }
export const VIOLET: Smoke = { deep: '.045,.022,.115', mid: '.150,.082,.330', pale: '.430,.330,.720', glow: '.10,1.15,.95', sparks: ['2.1,1.35,.35', '.35,1.9,1.6'], paper: '.84,.74,.52', mark: '.50,.03,.04' };
export const CRIMSON: Smoke = { deep: '.110,.002,.016', mid: '.330,.008,.030', pale: '.640,.045,.075', glow: '1.7,.85,.30', sparks: ['2.1,1.2,.40', '2.2,.25,.32'], paper: '.86,.80,.80', mark: '.62,.02,.06' };
/** C3: the smoke of the long table, green gone gold */ export const HARVEST: Smoke = { deep: '.040,.050,.008', mid: '.140,.120,.020', pale: '.400,.300,.075', glow: '1.6,1.05,.20', sparks: ['2.3,1.6,.30', '1.1,1.5,.25'], paper: '.90,.80,.50', mark: '.45,.20,.04' };
/** C3: smoke whose colours are chosen each time, and which has no hard edge */
export const DYED: Smoke = { deep: 'cD', mid: 'cM', pale: 'cP', glow: 'cG', sparks: ['cS', 'cT'], paper: 'cS*.35', mark: 'cD*2.' };
export type Tint = [deep: string, mid: string, pale: string, glow: string, spark: string, spark2: string];
/** everybody goes up in their own colours */
export const CLOUD: Partial<Record<number | string, Tint>> = { 1: ['#1c2c4c', '#46648e', '#b6c8dc', '#ffb060', '#ffd27a', '#8ab8ff'], 2: ['#8a7440', '#d8c48c', '#fff6dc', '#bfe6ff', '#fff0b0', '#a8dcff'], 5: ['#1e1c2c', '#54506c', '#bcb8d0', '#c080ff', '#e8e8ff', '#a070e0'], 6: ['#8c2c5c', '#e87aa8', '#ffd4e4', '#fff0a0', '#ffb0d0', '#ffe87a'], girl: ['#8a4c14', '#f0b43c', '#fff0b4', '#ff8a4a', '#ffd84a', '#ff9a6a'], pig: ['#2c1408', '#8a3a1c', '#d8a040', '#ff9a30', '#ffce50', '#d0e060'] };
/** seconds: when the smoke has closed, when the big shape is gone, when the cloud bursts, and when the last of it has blown away */
export const BEAT = { shut: 1.35, gone: 2.5, burst: 3.1, clear: 4.9 };
const PUFFS = 84, SPARKS = 90, SCRAPS = 34, step = (a: number, b: number, x: number) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const N2 = 'float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}';
/** where a flying thing is, `l` of the way through its life: round and up into the cloud, or thrown out of it */
const FLY = `vec3 fly(float t){float l=fract(t*(.45+.4*aS.w)+aS.x),a=aS.y*6.283+l*4.5;vec3 i=vec3(cos(a),0.,sin(a))*uR*(2.1*(1.-l)+.35);i.y=uH*(aS.z*.45+l*.75);
  float o=max(0.,t-uBurst),q=1.-exp(-2.6*o);vec3 d=vec3(cos(aS.y*6.283),0.,sin(aS.y*6.283));vec3 e=vec3(0.,1.05,0.)+d*(.25+q*(1.2+2.6*aS.w));e.y+=q*(aS.z*2.6-.5)-uFall*o*(.12+.1*aS.w)+.1*sin(o*3.+aS.x*20.);return uAt+(t<uBurst?i:e);}`;
function many(n: number, m: THREE.ShaderMaterial, order: number) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2), s = new Float32Array(n * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); for (let i = 0; i < s.length; i++) { const v = Math.sin((i + 1) * 78.233 + n) * 43758.5453; s[i] = v - Math.floor(v); }
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; return o;
}
export class Reveal {
  root = new THREE.Group(); /** seconds since the smoke rose. Below 0: nothing is happening */ t = -1; private big = { h: 5, r: 2 }; private back = false; private at = new THREE.Vector3();
  private u = { uAt: { value: new THREE.Vector3() }, uH: { value: 5 }, uR: { value: 2 }, uGrow: { value: 0 }, uClear: { value: 0 }, uT: { value: 0 }, uBurst: { value: BEAT.burst }, uFall: { value: 0 }, ...Object.fromEntries(['cD', 'cM', 'cP', 'cG', 'cS', 'cT'].map(k => [k, { value: new THREE.Color() }])) as Record<'cD', { value: THREE.Color }> };
  /** the colours of the next cloud */ dye(t: Tint) { t.forEach((c, i) => { const v = (this.u as unknown as Record<string, { value: THREE.Color }>)[['cD', 'cM', 'cP', 'cG', 'cS', 'cT'][i]].value.set(c); if (i > 2) v.multiplyScalar(1.15); }); }
  constructor(c: Smoke) {
    const soft = c === DYED, dyes = soft ? 'uniform vec3 cD,cM,cP,cG,cS,cT;' : '', u = this.u, smoke = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, transparent: soft, depthWrite: !soft,
      vertexShader: `attribute vec4 aS;varying vec2 v;varying vec3 k;uniform vec3 uAt;uniform float uH,uR,uGrow,uClear,uT;void main(){v=position.xy;float h=aS.y,g=smoothstep(h*.62,h*.62+.38,uGrow);g*=1.+.6*g*(1.-g);
  float a=aS.x*6.283+uT*(.5+.7*aS.z)*(aS.w>.5?1.:-.6),r=uR*(.25+.75*sqrt(aS.z))*(1.-.35*h);vec3 p=uAt+vec3(cos(a)*r,h*uH*(.3+.7*g)+.12*uR,sin(a)*r*.8);p+=(vec3(cos(a),.15,sin(a))*(1.6+1.4*aS.w)+vec3(0.,.9*h,0.))*uClear*(.6+.4*uR);
  float s=uR*(.34+.42*aS.w*aS.w+.10*aS.z)*g*(1.+.35*uClear);k=vec3(aS.x*37.,uClear*(1.25+.5*aS.z),smoothstep(1.,.1,length(vec2(r/uR,h-.45))));vec4 q=viewMatrix*vec4(p,1.);q.xy+=v*s;gl_Position=projectionMatrix*q;}`,
      fragmentShader: soft ? `${dyes}varying vec2 v;varying vec3 k;uniform float uT,uClear;${N2}
  // no line round it: each puff thins out towards its rim and is torn a little by the air
  void main(){float r=length(v);if(r>1.)discard;vec2 p=v*1.5+k.x*3.;float n=n2(p*1.3+vec2(0.,-uT*.5))*.6+n2(p*3.1-vec2(uT*.3,uT*.8))*.28+n2(p*6.7+uT*.4)*.12,a=smoothstep(1.,.25,r+(n-.5)*.75);
  float lit=smoothstep(-.7,.8,v.y*.8-v.x*.35+(n-.5)*1.5);vec3 c=mix(cD,cM,smoothstep(.0,.55,lit));c=mix(c,cP,smoothstep(.55,1.,lit)*.85);c+=cG*k.z*smoothstep(.5,-.8,v.y)*.10*(1.-uClear);
  a*=.80*(1.-smoothstep(.25,.95,k.y*.95+(n-.5)*.35));if(a<.01)discard;gl_FragColor=vec4(c,a);}` : `varying vec2 v;varying vec3 k;uniform float uT,uClear;${N2}
  // a puff is a round heart with rounder lobes budding out of it, never a straight edge
  float puff(vec2 p,float s,float t){float d=length(p)-.50;for(int i=0;i<7;i++){float f=float(i),a=f*.8976+s*6.283+.25*sin(t*.8+f*2.+s*9.),r=.21+.12*fract(s*7.3+f*.37);vec2 c=vec2(cos(a),sin(a))*(.50+.05*sin(t*1.3+f));d=min(d,length(p-c)-r);}return d;}
  void main(){vec2 p=v+(n2(v*3.+k.x*5.+vec2(0.,-uT*.7))-.5)*.10;float s=fract(k.x*.173),d=puff(p,s,uT);if(d>0.)discard;float n=n2(v*2.4+k.x*3.+uT*.25),rot=n*.62+n2(v*6.+k.x-uT*.4)*.38,cut=k.y*1.15-.1;if(rot<cut)discard;
  float lit=puff(p*1.12+vec2(.17,-.24),s,uT),deep=puff(p*1.05+vec2(-.20,.34),s,uT);vec3 c=vec3(${c.mid});c=mix(c,vec3(${c.pale}),smoothstep(.012,-.012,lit));c=mix(c,vec3(${c.pale})*1.35+.03,smoothstep(.012,-.012,puff(p*1.5+vec2(.38,-.55),s,uT)));c=mix(c,vec3(${c.deep}),smoothstep(-.012,.012,deep)*step(.0,lit));c+=vec3(${c.glow})*k.z*smoothstep(.2,-.7,p.y)*.22*(1.-uClear);
  vec2 h=p-vec2(.10,-.06);float R=length(h),sw=abs(fract(R*2.6-atan(h.y,h.x)*.159+s)-.5);c=mix(c,vec3(${c.deep})*.7,smoothstep(.055,.025,sw)*step(.07,R)*step(R,.42)*step(.35,fract(s*5.)));
  float e=min(-d,(rot-cut)*.5+step(cut,0.));c=mix(vec3(${c.deep})*.35,c,smoothstep(.022,.034,e));gl_FragColor=vec4(c,0.);}` });
    const spark = new THREE.ShaderMaterial({ ...light, uniforms: u, vertexShader: `attribute vec4 aS;varying vec2 v;varying vec2 k;uniform vec3 uAt;uniform float uH,uR,uGrow,uClear,uT,uBurst,uFall;${FLY}void main(){v=position.xy;vec3 a=fly(uT);vec4 p=viewMatrix*vec4(a,1.),q=viewMatrix*vec4(fly(uT+.03),1.);vec2 d=q.xy-p.xy;float l=length(d);d=l<1e-4||l>1.?vec2(0.,1.):d/l;l=min(l,.5);float on=uT<uBurst?smoothstep(0.,.3,uGrow)*sin(3.1416*fract(uT*(.45+.4*aS.w)+aS.x)):exp(-(uT-uBurst)*(1.1+aS.w));k=vec2(step(.5,aS.z),on);p.xy+=d*v.y*(.05+l*1.6)+vec2(-d.y,d.x)*v.x*(.022+.03*aS.w);gl_Position=on<.02?vec4(9.):projectionMatrix*p;}`,
      fragmentShader: `${dyes}varying vec2 v;varying vec2 k;void main(){float a=max(0.,1.-abs(v.x)/(max(0.,1.-v.y*v.y)+.001));vec3 c=mix(mix(vec3(${c.sparks[0]}),vec3(${c.sparks[1]}),k.x),vec3(2.2),smoothstep(.55,.9,a));a*=k.y;gl_FragColor=vec4(c*a,a*.35);}` });
    const scrap = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...u, uFall: { value: 5 } }, vertexShader: `attribute vec4 aS;varying vec2 v;varying float k;uniform vec3 uAt;uniform float uH,uR,uGrow,uClear,uT,uBurst,uFall;${FLY}void main(){v=position.xy;vec3 a=fly(uT*.8+uBurst*.2);a.y=max(a.y,.02);float s=uT*(3.+5.*aS.w)*step(.03,a.y)+aS.x*9.,c=cos(s),n=sin(s),b=uT*2.*step(.03,a.y)+aS.y*9.;vec3 q=vec3(v.x*.05,v.y*.10,0.);q=vec3(q.x,q.y*c,q.y*n);q=vec3(q.x*cos(b)+q.z*sin(b),q.y,q.z*cos(b)-q.x*sin(b));if(a.y<.03)q=vec3(q.x,.01,q.y+q.z);k=n;float on=smoothstep(.1,.5,uGrow)*(1.-smoothstep(1.2,2.4,uT-uBurst-aS.w));gl_Position=projectionMatrix*viewMatrix*vec4(a+q*on,1.);}`,
      fragmentShader: `${dyes}varying vec2 v;varying float k;void main(){float e=max(abs(v.x),abs(v.y));vec3 c=mix(vec3(${c.paper}),vec3(${c.mark}),step(abs(v.y-.3),.22));c*=.62+.38*step(0.,k);gl_FragColor=vec4(e>.86?vec3(.006,.004,.012):c,0.);}` });
    this.root.add(many(PUFFS, smoke, 0), many(SCRAPS, scrap, 0), many(SPARKS, spark, 14)); this.root.visible = false;
  }
  /** at: the ground under it. h, r: how tall and how wide the big shape is */
  play(at: THREE.Vector3, h: number, r: number, /** the other way: a person goes in and the big shape comes out */ back = false) { this.back = back; this.at.copy(at); this.big = { h, r }; this.t = 0; this.update(0); }
  stop() { this.t = -1; this.root.visible = false; }
  /** 0 to 1: how much of the big shape has burned away */ get gone() { return this.t < 0 ? 0 : step(BEAT.shut - 0.3, BEAT.gone, this.t); }
  /** the person is in there now */ get human() { return this.t > BEAT.gone; }
  /** 0 to 1: from the big shape's picture to a person's */ get near() { return step(BEAT.gone - 0.7, BEAT.burst + 0.5, this.t); }
  update(dt: number) {
    if (this.t < 0) return; this.t += dt; const { t, u, big } = this, small = this.back ? 0 : step(BEAT.gone - 0.9, BEAT.burst, t); this.root.visible = t < BEAT.clear + 0.6; u.uT.value = t; u.uAt.value.copy(this.at); u.uGrow.value = Math.min(1, t / BEAT.shut); u.uH.value = big.h + (1.75 - big.h) * small; u.uR.value = big.r + (0.72 - big.r) * small; const o = Math.max(0, t - BEAT.burst); u.uClear.value = 1 - Math.exp(-o * 1.9);
    this.root.children[0].visible = o < 1.7;
  }
}
/** for the shader of a big shape: it burns away from the inside. go: uniform uGone, b: the point on the body, edge: the light at the rim of the holes */
export const BURN = (edge: string) => `if(uGone>.001){float go=n3(vB*1.3)*.62+n3(vB*4.7)*.38-(uGone*1.12-.06);if(go<0.)discard;outgoingLight=mix(outgoingLight,vec3(${edge}),smoothstep(.07,.03,go));}`;
