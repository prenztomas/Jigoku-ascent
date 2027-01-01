// Flower effects, made to be used by anyone: give it other colours and it is another fighter's. Two ways of drawing meet here. From old woodblock prints, flat tones with a
// hard edge between them, and ribbons that curl. From newer games, a white-hot heart with coloured glow around it, thin rings, signs on the ground and petals drifting through the air.
import * as THREE from 'three';
import { NOISE } from './brush';
import { light, type Tones } from './edge';
import type { Well } from './ink';
/** the colour of the small lightning that runs through it, and of the odd bright petal */
export interface Bouquet extends Tones { spark: string; gold: string }
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
/** one petal lying along x, tip at +1: how deep a point is inside it, 0 on the edge */
const PETAL = 'float petal(vec2 p){float u=p.x*.5+.5,h=.52*pow(clamp(u,0.,1.),.62)*pow(clamp(1.-u,0.,1.),.36)*1.55;return min(h-abs(p.y),(.93-p.x)+abs(p.y)*1.15-.05);}';
/** a petal in flight, with two ribbons curling behind it and a thread of lightning */
const FLY = `varying vec2 v;uniform float t,time,seed,o;${NOISE}${PETAL}void main(){vec2 q=(v-.5)*vec2(3.2,1.);float hx=1.12,b=hx-q.x,k=clamp(b/2.5,0.,1.),aa=fwidth(q.y)*1.2;vec3 c=vec3(0.);float a=0.;
float g=exp(-length((q-vec2(hx,0.))*vec2(.9,1.))*4.6)*.95+exp(-abs(q.y)*9.)*(1.-k)*step(0.,b)*.38*t;
if(b>0.){for(int i=0;i<2;i++){float s=float(i)*2.-1.,ph=b*5.2-time*17.+seed,y=s*(.04+.20*k)*sin(ph*(i==0?1.:.86)+float(i)*2.),w=.115*pow(1.-k,1.25)*smoothstep(0.,.12,b)*(.72+.28*cos(ph))*t,d=abs(q.y-y)/max(w,.0008),n=ns(vec2(b*3.-time*3.,q.y*22.+seed));float in_=smoothstep(1.+aa/max(w,.004),1.,d)*step(n*.9+k*.6,1.12);vec3 tn=mix(mix(HOT,MID,smoothstep(.30,.36,d+k*.5)),DEEP,smoothstep(.70,.76,d+k*.35));c=mix(c,tn,in_);a=max(a,in_);}
float z=(ns(vec2(b*9.+seed*3.,floor(time*26.)))-.5)*.62*smoothstep(0.,.5,b),l=smoothstep(.020+aa,.006,abs(q.y-z))*step(k,.72)*step(.36,ns(vec2(b*2.6,floor(time*26.)+9.)))*t;c=mix(c,SPARK,l);a=max(a,l);}
float r=time*13.+seed,f=.42+.58*abs(cos(time*8.+seed*2.));vec2 p=q-vec2(hx,0.);p=vec2(cos(r)*p.x+sin(r)*p.y,cos(r)*p.y-sin(r)*p.x)/.27;p.y/=f;float h=petal(p),e=fwidth(h);float in_=smoothstep(-e,e,h);c=mix(c,mix(DEEP,mix(MID,HOT,smoothstep(.27-e,.27+e,h+.16*(-p.x))),smoothstep(.075-e,.075+e,h)),in_);a=max(a,in_);
g*=smoothstep(.5,.30,abs(q.y))*smoothstep(1.6,1.2,abs(q.x));gl_FragColor=vec4((c*a+HALO*g*(1.-a))*o,a*o);}`;
/** where one lands: a flower that opens in a blink, its petals tearing away from the middle, with needles between them and a thin ring running outward */
const HIT = `varying vec2 v;uniform float t,seed;${NOISE}void main(){vec2 p=(v-.5)*2.;float r=length(p),a=atan(p.y,p.x)+seed,aa=fwidth(r)*1.3,g=1.-pow(1.-min(1.,t*4.),3.),s=abs(cos(a*2.5)),R=(.16+.56*pow(s,.55)-.07*smoothstep(.93,1.,s))*g*(1.+.22*t),hole=smoothstep(.12,.85,t)*1.05,n=ns(vec2(a*3.,r*16.+seed)),d=r/max(R,.001);
float in_=smoothstep(aa,-aa,r-R)*smoothstep(-.03,.03,d-hole-n*.35*smoothstep(.1,.5,t))*step(t,.97);vec3 c=mix(mix(HOT,MID,smoothstep(.50,.54,d+n*.10)),DEEP,smoothstep(.86,.89,d+n*.05));
float vein=smoothstep(aa,-aa,abs(sin(a*2.5))*r*.4-.022*smoothstep(.82,.40,d))*step(d,.82);c=mix(c,HOT,vein*.8);float needle=(1.-r/(.98*min(1.,t*6.)+.001))*.05*(1.-t)-abs(sin(a*2.5))*r*.4;float N=smoothstep(-aa*.5,aa*.5,needle);c=mix(c,HOT,N*(1.-in_));float A=max(in_,N);
float rr=.35+.62*(1.-pow(1.-t,2.)),ring=smoothstep(.012+aa,.003,abs(r-rr)-.010*(1.-t))*step(ns(vec2(a*4.,seed)),1.05-t*.9);c=mix(c,MID,ring*(1.-A));A=max(A,ring);float core=smoothstep(.17,.13,r)*step(t,.45);c=mix(c,GOLD,core);A=max(A,core);
gl_FragColor=vec4(c*A+HALO*exp(-r*3.4)*(1.-t)*.75*(1.-A)*smoothstep(1.,.8,r),A);}`;
/** her sign: rings, two flowers turning against each other, and curling lines between them. For the ground, or standing in the air. open: how far it has opened */
const SIGN = `varying vec2 v;uniform float open,time,o,seed;${NOISE}float L(float d,float w,float aa){return smoothstep(w+aa,w-aa*.2,abs(d));}void main(){vec2 p=(v-.5)*2.;float r=length(p)/max(open,.02),a=atan(p.y,p.x),aa=fwidth(r)*1.1;if(r>1.)discard;float b=a+time*.5,c_=a-time*.8;
float A=L(r-.955,.010,aa)+L(r-.90,.004,aa)*step(.2,fract(b*8./6.2832));float s=abs(cos(b*2.5)),R=.40+.44*pow(s,.6)-.05*smoothstep(.92,1.,s);A=max(A,L(r-R,.013+.010*s,aa));float s2=abs(cos(c_*2.5)),R2=.15+.27*pow(s2,.6);A=max(A,L(r-R2,.010,aa));
float cu=sin(a*5.+log(r+.05)*7.-time*2.6),w=smoothstep(.93-aa*4.,.93+aa*4.,cu)*smoothstep(.42,.48,r)*smoothstep(.90,.84,r)*step(R*.0+.35,r);A=max(A,w*.85);float dt=length(vec2(fract(b*5./6.2832)-.5,(r-.90)*2.2))-.045;A=max(A,smoothstep(.02,0.,dt));A=max(A,smoothstep(.10,.08,r));A=min(A,1.);
float fill=smoothstep(R+aa,R-aa,r)*.16;vec3 c=mix(mix(MID,HOT,smoothstep(.55,.30,r)),GOLD,step(.86,r));gl_FragColor=vec4((c*A+HALO*(fill+exp(-abs(r-.62)*5.)*.20)*(1.-A))*o,A*o*.95);}`;
/** a jagged thread of lightning */
const ZAP = `varying vec2 v;uniform float t,seed;${NOISE}void main(){float x=v.x,y=(v.y-.5)*2.,f=floor(t*4.),z=(ns(vec2(x*7.+seed,f))-.5)*1.1+(ns(vec2(x*19.+seed,f+4.))-.5)*.5;z*=sin(x*3.1416);float d=abs(y-z),aa=fwidth(y),w=.075*sin(x*3.1416)*(1.-t);float in_=smoothstep(w+aa,w*.4,d)*step(ns(vec2(x*5.,f+seed)),1.-t*.6);gl_FragColor=vec4(mix(SPARK,vec3(2.),smoothstep(w*.5,0.,d))*in_+SPARK*exp(-d*7.)*.30*(1.-t)*(1.-in_)*sin(x*3.1416),in_);}`;
const N = 220, quad = new THREE.PlaneGeometry(1, 1);
type Mat = THREE.ShaderMaterial; interface Live { m: THREE.Mesh<THREE.PlaneGeometry, Mat>; t: number; d: number; wait: number; k: 'hit' | 'zap' | 'sign'; bill: number | null }
/** one thing in flight, in metres. t: seconds since it left, big: how large */
export interface Flying { x: number; y: number; z: number; dir: number; rise: number; t: number; big: number; seed: number; o: number }
export class Bloom {
  root = new THREE.Group(); /** petals in flight: these go where they were aimed */ air = new THREE.Group(); /** the ink its flowers open on */ ink: Well | null = null; private fly: THREE.Mesh<THREE.PlaneGeometry, Mat>[]; private pool: Record<Live['k'], Live['m'][]> = { hit: [], zap: [], sign: [] }; private live: Live[] = []; private bits: THREE.Mesh<THREE.InstancedBufferGeometry, Mat>; private at = 0; private clock = 0;
  /** the sign on the ground that stays for as long as you ask it to */ readonly ground: THREE.Mesh<THREE.PlaneGeometry, Mat>;
  constructor(c: Bouquet, flying = 14) {
    const paint = (s: string) => s.replace(/HOT/g, c.hot).replace(/MID/g, c.mid).replace(/DEEP/g, c.deep).replace(/HALO/g, c.halo).replace(/SPARK/g, c.spark).replace(/GOLD/g, c.gold);
    const mesh = (f: string, u: string[], order: number) => { const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ ...light, uniforms: Object.fromEntries(u.map(k => [k, { value: k === 'o' || k === 'open' ? 1 : 0 }])), vertexShader: VS, fragmentShader: paint(f) })); m.visible = m.frustumCulled = false; m.renderOrder = order; this.root.add(m); return m; };
    this.fly = Array.from({ length: flying }, () => mesh(FLY, ['t', 'time', 'seed', 'o'], 22)); for (let i = 0; i < 9; i++) this.pool.hit.push(mesh(HIT, ['t', 'seed'], 24)); for (let i = 0; i < 10; i++) this.pool.zap.push(mesh(ZAP, ['t', 'seed'], 25)); for (let i = 0; i < 4; i++) this.pool.sign.push(mesh(SIGN, ['open', 'time', 'o', 'seed'], 18)); this.ground = mesh(SIGN, ['open', 'time', 'o', 'seed'], 4);
    const g = new THREE.InstancedBufferGeometry(); g.setIndex(quad.index); g.setAttribute('position', quad.getAttribute('position')); for (const [k, n] of [['aP', 3], ['aV', 3], ['aI', 4]] as const) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(N * n), n)); g.instanceCount = N; (g.getAttribute('aI') as THREE.BufferAttribute).array.fill(-99);
    // loose petals: thrown hard, stopped by the air, then rocking down like leaves
    this.bits = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...light, uniforms: { now: { value: 0 } }, vertexShader: `attribute vec3 aP,aV;attribute vec4 aI;uniform float now;varying vec2 v;varying float h,lit;void main(){float g=now-aI.x,a=g/max(aI.y,.001);v=position.xy*2.;h=aI.w;lit=1.;if(a<0.||a>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}float e=(1.-exp(-3.4*g))/3.4;vec3 p=aP+aV*e+vec3(sin(g*2.7+h*30.)*.16*g,-.30*g*g/(1.+g),cos(g*2.1+h*40.)*.14*g);p.y=max(p.y,.03);
      float s=aI.z*(1.-smoothstep(.72,1.,a)),q=g*(3.+h*5.)+h*50.,w=g*(2.+fract(h*7.)*4.)+h*20.;vec3 X=vec3(cos(q),sin(q)*.8,sin(w)*.5),Y=normalize(cross(vec3(sin(w),cos(w),.6),X));lit=abs(normalize(cross(X,Y)).y);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p+(X*position.x+Y*position.y)*2.*s,1.);}`, fragmentShader: paint(`varying vec2 v;varying float h,lit;${PETAL}void main(){float d=petal(v);if(d<0.)discard;vec3 c=h>.90?GOLD:h>.62?HOT*.52:mix(DEEP,MID,.35+.65*step(.45,lit));gl_FragColor=vec4(mix(c*.62,c,step(.09,d)),1.);}`) })); this.bits.frustumCulled = false; this.bits.renderOrder = 21; this.root.add(this.bits); this.air.add(...this.fly);
  }
  private add(k: Live['k'], d: number, wait: number, bill: number | null) { const m = this.pool[k].pop(); if (!m) return null; m.visible = false; m.rotation.set(0, 0, 0); m.material.uniforms.seed.value = Math.random() * 40; const l: Live = { m, t: 0, d, wait, k, bill }; this.live.push(l); return m; }
  /** a flower opens where a blow lands */ hit(at: THREE.Vector3, size: number, d = 0.34, wait = 0) { this.ink?.splash(at, size * 1.8, Math.random() * 3, { d: d * 1.35, wait }); const m = this.add('hit', d, wait, 0); if (m) { m.position.copy(at); m.scale.setScalar(size); } }
  zap(at: THREE.Vector3, len: number, angle: number, d = 0.2, wait = 0) { const m = this.add('zap', d, wait, angle); if (m) { m.position.copy(at); m.scale.set(len, len * 0.42, 1); } }
  /** the sign, for a moment. turn: which way it stands */ sign(at: THREE.Vector3, size: number, turn: THREE.Euler, d = 0.6, wait = 0) { const m = this.add('sign', d, wait, null); if (m) { m.position.copy(at); m.scale.setScalar(size); m.setRotationFromEuler(turn); } }
  /** petals let go. dir: where most of them go, wide: 0 a jet, 1 every way */
  loose(at: THREE.Vector3, n: number, dir: THREE.Vector3, speed: number, wide = 0.6, life = 1.4, size = 0.042) {
    const [P, V, I] = ['aP', 'aV', 'aI'].map(k => this.bits.geometry.getAttribute(k) as THREE.InstancedBufferAttribute), q = new THREE.Vector3(); for (let k = 0; k < n; k++) { const i = this.at = (this.at + 1) % N; q.randomDirection().multiplyScalar(wide).addScaledVector(dir, 1 - wide * 0.55).multiplyScalar(speed * (0.3 + Math.random() * 0.9)); V.setXYZ(i, q.x, q.y, q.z * 0.7); P.setXYZ(i, at.x + q.x * 0.03, at.y + q.y * 0.03, at.z + q.z * 0.03); I.setXYZW(i, this.clock, life * (0.55 + Math.random() * 0.9), size * (0.6 + Math.random() * 0.8), Math.random()); } P.needsUpdate = V.needsUpdate = I.needsUpdate = true;
  }
  /** list: everything in flight. o: how much of the sign on the ground shows */
  update(dt: number, cam: THREE.Quaternion, list: Flying[], x = 0, o = 0) {
    this.clock += dt; this.bits.material.uniforms.now.value = this.clock;
    this.fly.forEach((m, i) => { const b = list[i]; m.visible = !!b; if (!b) return; const u = m.material.uniforms, L = b.big * 0.5; u.t.value = Math.min(1, b.t * 9); u.time.value = this.clock + i * 0.37; u.seed.value = b.seed; u.o.value = b.o; m.position.set(b.x - b.dir * 1.12 * L, b.y - b.rise * 1.12 * L, b.z); m.scale.set(3.2 * L, L * 1.05, 1); m.rotation.set(0, 0, Math.atan2(b.rise, b.dir)); });
    { const g = this.ground, u = g.material.uniforms; g.visible = o > 0.01; if (g.visible) { g.position.set(x, 0.03, 0.02); g.rotation.x = -Math.PI / 2; g.scale.setScalar(2.5); u.open.value = 0.35 + 0.65 * o; u.o.value = o * 0.85; u.time.value = this.clock; } }
    for (const l of [...this.live]) { if (l.wait > 0) { l.wait -= dt; if (l.wait > 0) continue; } const m = l.m, u = m.material.uniforms; m.visible = true; l.t += dt; const k = Math.min(1, l.t / l.d); if (l.k === 'sign') { u.open.value = 1 - (1 - Math.min(1, k * 2.6)) ** 3; u.o.value = 1 - THREE.MathUtils.smoothstep(k, 0.6, 1); u.time.value = this.clock * 2; } else u.t.value = k; if (l.bill !== null) { m.quaternion.copy(cam); m.rotateZ(l.bill); } if (k >= 1) { m.visible = false; this.live.splice(this.live.indexOf(l), 1); this.pool[l.k].push(m); } }
  }
}
/** a five-petaled flower on a stem, drawn like the fighters: flat colours and an ink line. The petals can go one by one */
export class Flower {
  root = new THREE.Group(); private petals: THREE.Group[] = []; private grown = [1, 1, 1, 1, 1];
  constructor(pink = '#f58fb4', tip = '#ffe9ef', gold = '#efb43f', stem = '#4f9d63') {
    const cel = (a: string, b = a) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) } }, vertexShader: 'varying vec3 n;varying vec2 u;void main(){u=uv;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 n;varying vec2 u;uniform vec3 a,b;void main(){vec3 N=normalize(n);float l=abs(dot(N,normalize(vec3(.3,.7,.6))));vec3 c=mix(a,b,smoothstep(.50,.54,u.y-abs(u.x-.5)*.5));gl_FragColor=vec4(c*mix(vec3(.72,.50,.68),vec3(1.),step(.42,l)),0.);}' });
    const ink = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);p.xyz+=n*.0045;p.z-=.004;gl_Position=projectionMatrix*p;}', fragmentShader: 'void main(){gl_FragColor=vec4(.004,.003,.006,0.);}' });
    const both = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D) => { to.add(new THREE.Mesh(g, m), new THREE.Mesh(g, ink)); }, skin = cel(tip, pink);
    // a petal with some thickness: two sheets, cupped, joined at the rim
    const nu = 10, nv = 10, pos: number[] = [], uv: number[] = [], idx: number[] = []; for (const f of [1, -1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const v = j / nv, u = i / nu * 2 - 1, w = 0.058 * Math.pow(Math.sin(Math.PI * (0.06 + 0.80 * v ** 1.15)), 0.8), l = 0.125 * v - 0.012 * v ** 6 * (1 - Math.abs(u)); pos.push(u * w, 0.030 * v ** 1.5 + 0.018 * u * u * v + f * 0.004 * (1 - u * u) * Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.08)), l); uv.push(i / nu, v); }
    const row = nu + 1, off = row * (nv + 1); for (const [o, s] of [[0, 0], [off, 1]]) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * row + i, q = [a, a + row, a + 1, a + 1, a + row, a + row + 1]; if (s) q.reverse(); idx.push(...q); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    for (let k = 0; k < 5; k++) { const p = new THREE.Group(); both(g, skin, p); p.rotation.y = k * Math.PI * 0.4; this.petals.push(p); this.root.add(p); }
    both(new THREE.SphereGeometry(0.026, 12, 8).translate(0, 0.012, 0), cel(gold), this.root); both(new THREE.CylinderGeometry(0.007, 0.008, 0.2, 7).translate(0, -0.1, 0), cel(stem), this.root); this.root.traverse(o => { o.frustumCulled = false; });
  }
  /** left: how many petals are still on it. They grow back quickly */
  update(dt: number, left: number) { this.petals.forEach((p, k) => { const on = k < left ? 1 : 0; this.grown[k] = on ? this.grown[k] + (1 - this.grown[k]) * (1 - Math.exp(-dt * 13)) : 0; p.scale.setScalar(Math.max(1e-3, this.grown[k])); p.visible = this.grown[k] > 0.02; }); }
}
