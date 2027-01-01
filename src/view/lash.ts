// Leto's fire: the whip, which is a real rope that drags, coils and cracks, the flames that run along it, whoever is still burning, and the ring that closes round an enemy until something with wings comes out of it.
// Only pictures. What hits, who burns and when the ring goes up is decided in the engine.
import * as THREE from 'three';
import { EMBERS, RING, type Ev, type Fighter } from '../engine/sim';
import { INKS, NOISE } from './brush';
import { Edges, light } from './edge';
import type { Ink } from './ink';
import type { Field } from './harvest';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), { abs, cos, exp, max, min, PI, random, sin } = Math;
const ease = (a: number, b: number, x: number) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const BLAZE = { hot: 'vec3(2.4,2.0,1.05)', mid: 'vec3(2.1,.62,.07)', deep: 'vec3(.60,.05,.015)', halo: 'vec3(1.,.26,.03)' };
/** flat tongues of fire: nearly white inside, orange, dark red, and a thin edge of ink. h: how deep inside the flame this spot is */
const FIRE = `${NOISE}vec4 fire(float h,float o){float aa=fwidth(h)*1.2;vec3 c=mix(vec3(.012,.006,.008),vec3(.52,.035,.012),smoothstep(.05-aa,.05+aa,h));c=mix(c,vec3(2.0,.50,.05),smoothstep(.17-aa,.17+aa,h));c=mix(c,vec3(2.2,1.25,.22),smoothstep(.36-aa,.36+aa,h));c=mix(c,vec3(2.5,2.15,1.25),smoothstep(.58-aa,.58+aa,h));float a=smoothstep(-aa,aa,h)*o;return vec4(c*a,a);}`;

// ---------- loose flames and sparks ----------
const FLAMES = 260;
class Flames {
  m: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>; private at = 0; now = 0;
  constructor() {
    const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.setIndex(q.index); g.setAttribute('position', q.getAttribute('position')); for (const k of ['aP', 'aV', 'aI']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(FLAMES * 4).fill(-99), 4)); g.instanceCount = FLAMES;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...light, uniforms: { now: { value: 0 } }, vertexShader: `attribute vec4 aP,aV,aI;uniform float now;varying vec2 v;varying float k,s,j;void main(){float a=now-aP.w;k=a/max(aI.x,.01);v=position.xy*2.;s=aI.z;j=aI.w;if(k<0.||k>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
      float e=(1.-exp(-aV.w*a))/max(aV.w,.01);vec3 p=aP.xyz+aV.xyz*e+vec3(0.,a*a*(j>.5?-1.2:.9),0.);p.x+=sin(a*7.+s*9.)*.05*a;vec4 q=viewMatrix*modelMatrix*vec4(p,1.);vec2 w=position.xy;if(j>.5){vec3 d=(viewMatrix*vec4(aV.xyz*exp(-aV.w*a)+vec3(0.,-2.4*a,0.),0.)).xyz;float l=length(d.xy);vec2 t=d.xy/max(l,.001);w=vec2(w.x*t.x-w.y*.22*t.y,w.x*t.y+w.y*.22*t.x)*(1.+min(l,6.)*.35);}else w*=vec2(.72,1.25)*(.55+.6*sin(min(1.,k*1.6)*2.2));q.xy+=w*aI.y;gl_Position=projectionMatrix*q;}`,
      fragmentShader: `varying vec2 v;varying float k,s,j;uniform float now;${FIRE}void main(){if(j>.5){float d=1.-abs(v.x)-abs(v.y)*.9;if(d<0.)discard;gl_FragColor=vec4(mix(vec3(2.0,.45,.04),vec3(2.5,1.9,.8),step(.35,d))*(1.-k*k),1.-k*k);return;}
      float n=ns(vec2(v.x*2.2+s*17.,v.y*1.6-now*3.4+s*5.)),y=v.y*.5+.5,w=pow(max(0.,1.-y),.62)*smoothstep(0.,.22,y+.05)*.85;float h=w-abs(v.x+(n-.5)*.7*y)-k*k*.75+(n-.5)*.35;h=min(h,1.);gl_FragColor=fire(h,1.);if(gl_FragColor.a<.02)discard;}` }));
    this.m.frustumCulled = false; this.m.renderOrder = 22;
  }
  /** n of them from this spot. spark: a flying ember instead of a flame */
  add(at: THREE.Vector3, n: number, dir: THREE.Vector3, speed: number, size: number, life: number, room = 0.1, spark = false) {
    const g = this.m.geometry, [P, W, I] = ['aP', 'aV', 'aI'].map(k => g.getAttribute(k) as THREE.InstancedBufferAttribute), q = V(0, 0, 0), r = V(0, 0, 0); for (let i = 0; i < n; i++) { const j = this.at = (this.at + 1) % FLAMES; r.randomDirection().multiplyScalar(room * random()); q.randomDirection().multiplyScalar(spark ? 0.9 : 0.35).add(dir).multiplyScalar(speed * (0.5 + random() * 0.8)); P.setXYZW(j, at.x + r.x, max(0.02, at.y + r.y), at.z + r.z, this.now - random() * 0.03); W.setXYZW(j, q.x, q.y, q.z, spark ? 1.6 : 3); I.setXYZW(j, life * (0.6 + random() * 0.7), size * (0.6 + random() * 0.8), random(), spark ? 1 : 0); }
    for (const a of [P, W, I]) a.needsUpdate = true;
  }
  update(dt: number) { this.now += dt; this.m.material.uniforms.now.value = this.now; }
}

// ---------- the whip ----------
const N = 30, RINGS = N * 2 - 1, SIDES = 6;
/** how each blow is drawn by the rope. plane: 0 level, 1 upright. from, to: where round that plane it comes from and goes to. lag: how far its tip trails its handle */
interface Crack { at: number; reach: number; plane: number; from: number; to: number; y: number; lag: number; hold: number; line: number }
const CRACKS: Record<string, Crack> = { eL1: { at: 14, reach: 2.35, plane: 0.06, from: 2.3, to: -0.45, y: 1.25, lag: 0.55, hold: 2, line: 0 }, eL2: { at: 13, reach: 2.35, plane: -0.25, from: -2.2, to: 0.5, y: 1.3, lag: 0.55, hold: 2, line: 0.35 }, eL3: { at: 20, reach: 2.6, plane: 1, from: 2.7, to: -0.12, y: 0.6, lag: 0.6, hold: 7, line: -0.6 }, eH1: { at: 20, reach: 4.2, plane: 0.9, from: 2.2, to: -0.02, y: 1.25, lag: 0.35, hold: 7, line: 0 }, eU1: { at: 15, reach: 2.0, plane: 1, from: -0.9, to: 1.75, y: 1.7, lag: 0.6, hold: 4, line: 1.1 }, eS1: { at: 26, reach: 2.6, plane: 0.9, from: 2.4, to: 0.1, y: 0.8, lag: 0.5, hold: 9, line: 0 }, eJ1: { at: 10, reach: 1.9, plane: 1, from: 2.2, to: -0.75, y: 0.6, lag: 0.6, hold: 4, line: -0.9 } };
class Rope {
  root = new THREE.Group(); p: THREE.Vector3[] = []; private o: THREE.Vector3[] = []; private tube: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private glow: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private was = V(NaN, 0, 0); heat = 0; /** how long it is just now */ len = 2.3; private left = 0;
  constructor() {
    for (let i = 0; i < N; i++) { this.p.push(V(0, 1, 0)); this.o.push(V(0, 1, 0)); }
    const g = new THREE.BufferGeometry(), idx: number[] = [], at = new Float32Array(RINGS * SIDES * 2); for (let i = 0; i < RINGS; i++) for (let k = 0; k < SIDES; k++) { at[(i * SIDES + k) * 2] = i / (RINGS - 1); at[(i * SIDES + k) * 2 + 1] = k / SIDES; if (i < RINGS - 1) { const a = i * SIDES + k, b = i * SIDES + (k + 1) % SIDES; idx.push(a, b, b + SIDES, a, b + SIDES, a + SIDES); } }
    for (const n of ['position', 'normal']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(RINGS * SIDES * 3), 3)); g.setAttribute('at', new THREE.BufferAttribute(at, 2)); g.setIndex(idx); const u = { heat: { value: 0 }, time: { value: 0 } };
    this.tube = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: `attribute vec2 at;varying vec2 a;varying vec3 n,e;void main(){a=at;n=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);e=-m.xyz;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `uniform float heat,time;varying vec2 a;varying vec3 n,e;${NOISE}void main(){vec3 N=normalize(n),E=normalize(e);float f=abs(dot(N,E)),pl=step(.5,fract(a.x*64.+a.y*2.)),l=step(.15,dot(N,normalize(vec3(.3,.8,.5))));vec3 c=mix(vec3(.030,.012,.008),vec3(.115,.045,.020),pl)*(.55+.75*l);float g=ns(vec2(a.x*26.-time*2.6,a.y*3.)),k=smoothstep(.62-heat*.55,.80-heat*.45,g+.25*a.x)*min(1.,heat*1.6);c=mix(c,mix(vec3(1.5,.16,.015),vec3(2.3,1.3,.35),smoothstep(.45,.85,g+heat*.25)),k);c=mix(vec3(.004,.002,.003),c,smoothstep(.22,.34,f));gl_FragColor=vec4(c,1.);}` }));
    const h = new THREE.BufferGeometry(), w = new Float32Array(RINGS * 4), ix: number[] = []; for (let i = 0; i < RINGS; i++) { w.set([i / (RINGS - 1), -1, i / (RINGS - 1), 1], i * 4); if (i < RINGS - 1) { const a = i * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); } } h.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RINGS * 6), 3)); h.setAttribute('at', new THREE.BufferAttribute(w, 2)); h.setIndex(ix);
    this.glow = new THREE.Mesh(h, new THREE.ShaderMaterial({ ...light, uniforms: { ...u, leng: { value: 2 } }, vertexShader: `attribute vec2 at;varying vec2 a;void main(){a=at;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float heat,time,leng;varying vec2 a;${FIRE}void main(){float x=a.x*leng,y=a.y,n=ns(vec2(x*5.5-time*5.,y*1.3-time*2.)),m=ns(vec2(x*13.-time*9.,y*2.+7.));float w=(.16+.84*pow(n*.65+m*.35,1.3)*1.5)*(y>0.?1.:.42)*heat*smoothstep(0.,.10,a.x)*(1.-.55*pow(a.x,4.));float h=(w-abs(y))*.95;vec4 c=fire(h,1.);float g=exp(-abs(y)*3.2)*heat*(1.-y*y)*.35;gl_FragColor=vec4(c.rgb+vec3(1.,.24,.02)*g*(1.-c.a),c.a);}` }));
    for (const m of [this.tube, this.glow]) { m.frustumCulled = false; this.root.add(m); } this.glow.renderOrder = 21;
  }
  tip() { return this.p[N - 1]; }
  /** gripped at a, leaving the handle along d. want: where each point should be during a blow, and how firmly */
  step(dt: number, a: THREE.Vector3, d: THREE.Vector3, want: ((u: number) => THREE.Vector3) | null, firm: number, len: number) {
    if (!(a.distanceTo(this.was) < 1.2)) { const m = Number.isFinite(this.was.x) ? a.clone().sub(this.was) : null; this.p.forEach((q, i) => { if (m) { q.add(m); this.o[i].add(m); } else { q.copy(a).addScaledVector(UP, -min(a.y - 0.03, i * 0.075)).addScaledVector(d, i * 0.02); this.o[i].copy(q); } }); } this.was.copy(a);
    this.len += (len - this.len) * (1 - exp(-dt * (len > this.len ? 40 : 9))); this.left = min(0.05, this.left + dt); const H = 1 / 120, seg = this.len / (N - 1), t = V(0, 0, 0);
    while (this.left >= H) { this.left -= H; for (let i = 2; i < N; i++) { const q = this.p[i], o = this.o[i], low = q.y < 0.035; t.copy(q); q.x += (q.x - o.x) * (low ? 0.86 : 0.985); q.y += (q.y - o.y) * 0.985 - (want ? 9.8 : 24) * H * H; /* let go, it drops like wet leather: with plain gravity two metres of rope hang in the air like a stick */ q.z += (q.z - o.z) * (low ? 0.86 : 0.985); o.copy(t); if (want) { const u = i / (N - 1); q.lerp(want(u), firm); } }
      for (let k = 0; k < 10; k++) { this.p[0].copy(a); this.p[1].copy(a).addScaledVector(d, seg); for (let i = 1; i < N; i++) { const q = this.p[i], r = this.p[i - 1]; t.copy(q).sub(r); const l = t.length() || 1e-4, e = (l - seg) / l; if (i < 2) continue; if (i === 2) q.addScaledVector(t, -e); else { q.addScaledVector(t, -e * 0.5); r.addScaledVector(t, e * 0.5); } } for (let i = 2; i < N; i++) if (this.p[i].y < 0.02) this.p[i].y = 0.02; } }
  }
  draw(cam: THREE.Vector3, time: number) {
    const P = this.tube.geometry.getAttribute('position') as THREE.BufferAttribute, M = this.tube.geometry.getAttribute('normal') as THREE.BufferAttribute, F = this.glow.geometry.getAttribute('position') as THREE.BufferAttribute, at = V(0, 0, 0), T = V(0, 0, 0), s = V(0, 0, 0), v = V(0, 0, 0), b = V(0, 0, 0), e = V(0, 0, 0); let old = V(0, 0, 1);
    const pt = (i: number) => this.p[max(0, min(N - 1, i))]; for (let i = 0; i < RINGS; i++) {
      const k = i >> 1; if (i & 1) at.copy(pt(k)).add(pt(k + 1)).multiplyScalar(0.5625).addScaledVector(pt(k - 1), -0.0625).addScaledVector(pt(k + 2), -0.0625); else at.copy(pt(k)); T.copy(pt(k + 1 + (i & 1 ? 1 : 0))).sub(pt(k - 1 + (i & 1 ? 1 : 0))).normalize(); s.copy(old).addScaledVector(T, -old.dot(T)); if (s.lengthSq() < 1e-6) s.set(0, 0, 1).addScaledVector(T, -T.z); s.normalize(); old = old.copy(s); v.crossVectors(T, s);
      const u = i / (RINGS - 1), r = 0.0165 * (1 - u) + 0.0065 * u; for (let j = 0; j < SIDES; j++) { const a = j / SIDES * PI * 2; b.copy(s).multiplyScalar(cos(a)).addScaledVector(v, sin(a)); M.setXYZ(i * SIDES + j, b.x, b.y, b.z); P.setXYZ(i * SIDES + j, at.x + b.x * r, at.y + b.y * r, at.z + b.z * r); }
      e.copy(cam).sub(at).normalize(); b.crossVectors(T, e).normalize(); if (b.y < 0) b.negate(); const w = 0.17; F.setXYZ(i * 2, at.x - b.x * w * 0.6, at.y - b.y * w * 0.6, at.z - b.z * w * 0.6 + 0.01); F.setXYZ(i * 2 + 1, at.x + b.x * w, at.y + b.y * w + 0.02, at.z + b.z * w + 0.01);
    } for (const a of [P, M, F]) a.needsUpdate = true; this.tube.material.uniforms.heat.value = this.heat; this.tube.material.uniforms.time.value = time; this.glow.material.uniforms.leng.value = this.len; this.glow.visible = this.heat > 0.04;
  }
  forget() { this.was.x = NaN; }
}

// ---------- the ring, and what comes out of it ----------
/** the wall of flame. age: 0 to 1 until it goes up */
function wall() {
  const g = new THREE.Group(), u = { time: { value: 0 }, age: { value: 0 }, o: { value: 0 } }, mk = (k: number) => new THREE.Mesh(new THREE.CylinderGeometry(1 + k * 0.05, 1, 1, 72, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ ...light, uniforms: { ...u, k: { value: k } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float time,age,o,k;varying vec2 v;${FIRE}void main(){float q=v.x*6.2832,x=cos(q)*2.6+k*9.,z=sin(q)*2.6,y=v.y;float n=ns(vec2(x*2.1+z*1.7+time*.5,z*2.3-y*2.4+time*3.2)),m=ns(vec2(x*5.3+z*3.,y*5.-time*5.5+z*4.)),t=ns(vec2(x*1.1,z*1.1+time*.9));float top=(.30+.55*t+.28*age)*o;float h=(top-y)*1.15+(n-.5)*.62*(.25+y)+(m-.5)*.34*(.2+y);float ht=min(h*.62,.17+.34*smoothstep(.35,.0,abs(h-.12))+.10*age),fr=gl_FrontFacing?.62:1.;vec4 c=fire(min(h*.8,ht),fr*mix(.25,1.,smoothstep(.0,.42,y/max(top,.01))));float g=exp(-max(0.,y-top)*6.)*.20*o*(1.-y);gl_FragColor=vec4(c.rgb+vec3(1.,.22,.02)*g*(1.-c.a),c.a);}` }));
  const walls = [mk(0), mk(1)]; walls.forEach(m => { m.renderOrder = 19; g.add(m); });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5).rotateX(-PI / 2).translate(0, 0.02, 0), new THREE.ShaderMaterial({ ...light, uniforms: u, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;v*=1.25;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float time,age,o;varying vec2 v;${NOISE}float ring(float r,float R,float w){float a=fwidth(r)*1.3;return smoothstep(w+a,w-a,abs(r-R));}void main(){float r=length(v),a=atan(v.y,v.x)+time*.35;if(r>1.12)discard;float n=ns(v*7.+3.),crack=smoothstep(.06,.0,abs(ns(v*5.5)-.5))*smoothstep(1.,.5,r);
      float w=abs(fract(a/6.2832*12.)-.5)*2.,f=smoothstep(.02,-.02,abs(r-.60-.16*w)-.055*(1.-w))+ring(r,.98,.018)+ring(r,.86,.007)+ring(r,.36+.05*sin(a*6.),.010);f+=ring(r,1.-age,.02)*1.4;f*=step(.18,ns(v*19.+time)+.35);float char_=smoothstep(1.06,.80,r)*.55*o;vec3 c=vec3(2.0,.55,.06)*min(1.,f)*(.5+.8*age)+vec3(1.3,.22,.02)*crack*(.3+age)+vec3(1.,.18,.01)*.25*age*smoothstep(1.,.2,r);gl_FragColor=vec4(c*o,max(char_*(.6+.4*n),min(1.,f)*.8*o));}` })); floor.renderOrder = 4; g.add(floor); g.visible = false; return { g, u };
}
/** wings, tail and a head, all of them feathers of fire, unfolding as they climb */
function phoenix() {
  const at: number[] = [], feather: number[] = [], idx: number[] = []; let n = 0; const add = (x: number, y: number, ang: number, len: number, wide: number, side: number, late: number) => { const S = 7; for (let i = 0; i <= S; i++) for (const s of [-1, 1]) { at.push(i / S, s, late); feather.push(x, y, ang * side, side); idx.length; w.push(len, wide); } for (let i = 0; i < S; i++) { const a = n + i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } n += (S + 1) * 2; }, w: number[] = [];
  for (const s of [-1, 1]) { for (let i = 0; i < 11; i++) { const k = i / 10; add(0.10 + 0.55 * k, 0.15 + 0.50 * sin(k * 1.7), 0.15 + 1.30 * k, 1.05 + 1.15 * sin(0.5 + k * 1.9), 0.17, s, k * 0.25); } for (let i = 0; i < 7; i++) { const k = i / 6; add(0.06 + 0.42 * k, 0.22 + 0.40 * k, 0.3 + 0.95 * k, 0.62 + 0.45 * k, 0.15, s, k * 0.2); } for (let i = 0; i < 3; i++) add(0.03 + 0.03 * i, -0.1, -1.55 + 0.28 * i, 1.5 - 0.22 * i, 0.13, s, 0.1 * i); }
  add(0, -0.35, PI / 2, 1.05, 0.24, 1, 0); add(0, 0.55, 1.3, 0.55, 0.14, 1, 0.05); add(0.12, 1.03, 0.1, 0.26, 0.07, 1, 0.08); for (let i = 0; i < 3; i++) add(0.06, 0.95, 1.7 + 0.35 * i, 0.42, 0.05, 1, 0.15 + 0.06 * i);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('f', new THREE.Float32BufferAttribute(feather, 4)); g.setAttribute('w', new THREE.Float32BufferAttribute(w, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...light, uniforms: { t: { value: 0 }, time: { value: 0 } }, vertexShader: `attribute vec4 f;attribute vec2 w;uniform float t;varying vec3 v;void main(){float l=position.z,op=clamp(t*3.2-l,0.,1.);op=1.-pow(1.-op,3.);float flap=sin(t*8.5-l*3.)*.24*op*(1.-t),x=position.x;v=vec3(x,position.y,l);float a=f.z;if(abs(f.z)<1.5)a=f.w*mix(1.45,abs(f.z),op)+f.w*flap;if(f.w<0.)a=3.14159-abs(a)*sign(a*f.w)*1.;float L=w.x*(.25+.75*op);a+=f.w*-.35*x*x;vec2 d=vec2(cos(a),sin(a)),n=vec2(-d.y,d.x);float wd=w.y*sin(pow(x,.72)*3.1416)*1.05+w.y*.12*(1.-x);vec2 p=vec2(f.x*f.w*(.35+.65*op),f.y)+d*L*x+n*wd*position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}`,
    fragmentShader: `uniform float t,time;varying vec3 v;${FIRE}void main(){float e=1.-abs(v.y),n=ns(vec2(v.x*6.-time*5.,v.y*1.6+v.z*31.)),m=ns(vec2(v.x*15.-time*8.,v.y*4.+v.z*17.));float h=e*.95-.10+(n-.5)*.5*(.25+v.x)+(m-.5)*.25-smoothstep(.45,1.,t)*1.25*(.4+n)-.28*smoothstep(.55,1.,v.x);h+=.25*(1.-v.x)*(1.-t);h*=1.-.35*step(abs(v.y),.05)*step(v.x,.9);gl_FragColor=fire(h,1.);if(gl_FragColor.a<.02)discard;}` })); m.frustumCulled = false; m.renderOrder = 24; m.visible = false; return m;
}

export class Lash {
  root = new THREE.Group(); edges = new Edges(BLAZE); flames = new Flames(); rope = new Rope(); private ring = wall(); private bird = phoenix(); private clock = 0; private done = ''; private held = 0; private rise = 9; private told = 0; private next = 0; private lit = -1; private up = 0;
  constructor(ink: Ink, inked: () => boolean, private f: Field) { this.edges.ink = ink.well(INKS.ember, inked); this.root.add(this.edges.root, this.flames.m, this.rope.root, this.bird); this.still.add(this.ring.g); }
  /** the ring stays on its spot of the ground and never turns with his blows */ still = new THREE.Group();
  clear() { this.ring.g.visible = false; this.bird.visible = false; this.rise = 9; this.held = 0; this.rope.forget(); this.done = ''; }
  /** opens each crack on the frame it belongs to */
  swing(p: Fighter) {
    const c = p.st === 'move' ? CRACKS[p.mv] : undefined; if (!c || p.t < c.at - 1) { this.done = ''; return; } if (this.done === p.mv || p.t > c.at + 5) return; this.done = p.mv; const d = p.face, x = p.x / 100, y = p.y / 100, far = c.reach + (p.long ?? 0) / 100, tip = V(x + d * far * 0.95, y + (p.mv === 'eU1' ? 2.3 : c.y), 0.15), big = p.mv === 'eL3' || p.mv === 'eU1' || p.mv === 'eH1' || p.mv === 'eJ1';
    const lean = d > 0 ? 0 : PI; if (p.mv === 'eH1') { this.edges.line(V(x + d * 2.5, y + 1.28, 0.1), 4.4, 0, { w: 0.5, d: 0.26 }); this.f.sound('gale', 0.8); this.f.sound('slice', 1.2); }
    else if (p.mv !== 'eS1') { const up = c.plane === 1, R = far * 0.92; this.edges.arc(V(x + d * 0.15, y + (up ? 1.0 : c.y), 0), R, up ? new THREE.Euler(0, lean, 0, 'YXZ') : new THREE.Euler(-PI / 2 + 0.16, lean, c.plane * -0.4, 'YXZ'), up ? (p.mv === 'eU1' ? 0.55 : 0.35) : 0.1, { back: p.mv === 'eU1' || !up && p.mv === 'eL2', span: up ? 2.3 : 2.5, fat: big ? 0.26 : 0.17, d: big ? 0.36 : 0.28 }); this.f.sound('swish', big ? 1.7 : 1.1); }
    this.edges.glint(tip, big ? 1.5 : 1.0, 0.16); this.edges.shards(tip, big ? 24 : 12, V(d, 0.35, 0), big ? 6 : 4.5, 0.6); this.flames.add(tip, big ? 9 : 4, V(d * 0.3, 1, 0), 1.5, 0.34, 0.45, 0.25); this.flames.add(tip, big ? 16 : 8, V(d * 0.6, 0.8, 0), 3, 0.05, 0.9, 0.2, true); this.f.sound('crack', big ? 1 : 0.7);
    if (p.mv === 'eL3') { this.f.shake(0.07); for (let i = 0; i < 5; i++) this.flames.add(V(x + d * (0.9 + i * 0.4), 0.1, 0.1), 2, UP, 0.9, 0.3, 0.55, 0.12); }
  }
  hit(e: Ev, x: number, y: number, dir: number) {
    const c = CRACKS[e.move!], big = e.kind === 'heavy' || e.kind === 'launch' || e.kind === 'sin' || e.move === 'eL3' || e.move === 'eH1', at = V(x, y, 0.4), a = (c?.line ?? 0.2) * dir; this.edges.line(at, big ? 3.2 : 2.2, a, { w: big ? 0.4 : 0.27, d: 0.28 }); this.edges.line(at.clone().add(V(0, 0.08, 0.02)), big ? 2.2 : 1.3, a + 0.2, { w: 0.1, wait: 0.03, d: 0.24 }); this.edges.glint(at, big ? 1.7 : 1.1); this.edges.ink?.splash(at, big ? 2.2 : 1.4, a); this.edges.shards(at, big ? 34 : 16, V(dir, 0.3, 0), 5.5, 0.6);
    this.flames.add(at, big ? 12 : 6, V(dir * 0.5, 0.9, 0), 2.1, 0.28, 0.42, 0.34); this.flames.add(at, big ? 20 : 9, V(dir * 0.5, 0.8, 0), 3.4, 0.05, 1.0, 0.15, true);
  }
  /** events of the fight that are only his. True when it was one */
  event(e: Ev, x: number, y: number, dir: number): boolean {
    const f = this.f; switch (e.type) {
      case 'haul': this.held = 0.42; f.sound('gale', 1.2); f.shake(0.1); if (this.told++ % 3 === 0) f.say(['Come here!', 'You’re coming with me!', 'Catch!'][Math.floor(this.told / 3) % 3], 1.3); return true;
      case 'ring': f.sound('gale', 1.8); f.sound('charge', 0.7); f.flash(0.15); for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2; this.flames.add(V(x + cos(a) * RING.reach / 100, 0.1, sin(a) * RING.reach / 100), 2, UP, 2, 0.5, 0.55, 0.1); } return true;
      case 'rise': { this.rise = 0; this.bird.position.set(x, 0.9, 0.1); this.bird.visible = true; const at = V(x, 1, 0.2); for (let k = 0; k < 3; k++) this.edges.arc(V(x, 0.1 + k * 0.45, 0), 1.7 - k * 0.25, new THREE.Euler(-PI / 2, k * 2.1, 0, 'YXZ'), 0, { span: 5.8, fat: 0.3 - k * 0.06, d: 0.6, wait: k * 0.05, spin: 5, grow: 0.9 }); this.edges.glint(at, 4, 0.3); this.edges.shards(at, 90, UP, 9, 0.9); this.edges.ink?.splash(at, 4.4, 0.6); this.flames.add(V(x, 0.3, 0), 34, V(0, 1.4, 0), 3.4, 0.75, 0.8, 1.2); this.flames.add(at, 60, V(0, 1.1, 0), 5, 0.06, 1.6, 0.9, true); f.sound('shock'); f.sound('heavy'); f.sound('gale', 2.2); f.shake(0.34); f.flash(0.5); f.blast(x, 0.4, 8, 5.5); return true; }
      case 'tick': if (e.move !== 'burn') return false; this.flames.add(V(x, y, 0.25), 5, UP, 1.5, 0.36, 0.5, 0.3); this.flames.add(V(x, y, 0.25), 5, UP, 2, 0.045, 0.9, 0.3, true); f.sound('ember', 0.5); return true;
    } return false;
  }
  /** grip, along: where the whip leaves his fist, and which way. foe: the chest of whoever he is after. burning: everybody who is on fire */
  update(dt: number, cam: THREE.Camera, p: Fighter | null, grip: THREE.Vector3 | null, along: THREE.Vector3, foe: THREE.Vector3, ring: { x: number; z: number; t: number } | null, burning: THREE.Vector3[]) {
    this.clock += dt; this.flames.update(dt); this.edges.update(dt, cam.quaternion); this.held = max(0, this.held - dt); this.rope.root.visible = !!(p && grip);
    if (p && grip) {
      const c = p.st === 'move' ? CRACKS[p.mv] : undefined, t = p.t, d = p.face, on = c ? ease(c.at - 7, c.at - 2, t) * (1 - ease(c.at + c.hold, c.at + c.hold + 5, t)) : 0, tied = this.held > 0; let want: ((u: number) => THREE.Vector3) | null = null, firm = 0, len = 2.3;
      if (tied) { const n = V(0, 0, 0).copy(foe).sub(grip), l = n.length(); n.normalize(); len = l + 1.3; firm = 0.8; want = u => { const k = u * 1.28; if (k < 1) { const q = grip.clone().lerp(foe, k); q.y -= sin(k * PI) * 0.10 * min(1, l / 2); return q; } const a = (k - 1) / 0.28 * PI * 4; return V(foe.x + cos(a) * 0.24, foe.y - 0.16 + (k - 1) * 1.1, foe.z + sin(a) * 0.24); }; }
      else if (p.st === 'move' && p.mv === 'eS1' && t < 21) { firm = ease(3, 10, t) * 0.5; len = 2.4; want = u => { const a = t * 0.62 - u * 3.4, r = 0.25 + u * 0.85; return V(grip.x + cos(a) * r, grip.y + 0.15 - u * 0.18, grip.z + sin(a) * r); }; }
      else if (c && on > 0.01) { firm = on * 0.85; len = 2.3 + (c.reach + (p.mv === 'eS1' ? 0 : (p.long ?? 0) / 100) + (p.mv === 'eH1' ? 0.2 : -0.35) - 2.3) * on; const L = len; want = u => { const k = ease(c.at - 9, c.at + (c.hold > 6 ? 0 : 2), t - u * 4 * c.lag), a = c.from + (c.to - c.from) * k, r = u * L, s = sin(a), q = cos(a), snap = sin(u * 9 - t * 0.9) * 0.10 * (1 - ease(c.at, c.at + 4, t)) * u + sin(u * 10 - (t - c.at) * 1.1) * 0.13 * ease(c.at, c.at + 2, t) * sin(u * PI); /* and after the crack a wave runs down it */ return c.plane > 0.5 ? V(grip.x + d * q * r, max(0.03, grip.y + s * r + snap), grip.z * (1 - u) + 0.1 * u) : V(grip.x + d * q * r, grip.y + (c.y - grip.y) * u + s * c.plane * r + snap, grip.z + s * r * 0.8); }; }
      const hot = c || tied ? 1 : p.bare > 0 ? 0.5 : 0.22; this.rope.heat += (hot - this.rope.heat) * (1 - exp(-dt * (hot > this.rope.heat ? 16 : 3))); if (dt > 0) this.rope.step(dt, grip, along, want, firm, len); this.rope.draw(cam.position, this.clock);
      if (dt > 0 && (this.next -= dt) < 0) { this.next = c ? 0.02 : 0.09; const q = this.rope.p[Math.floor(6 + random() * (N - 7))]; this.flames.add(q, 1, UP, 1.1, 0.04, 0.8, 0.04, true); if (c && random() < 0.5) this.flames.add(q, 1, UP, 0.8, 0.24, 0.35, 0.05); }
    } else this.rope.forget();
    const { g, u } = this.ring; if (ring) { g.visible = true; g.position.set(ring.x, 0, ring.z); this.up = min(1, this.up + dt * 5); u.age.value = min(1, ring.t / RING.time); const s = RING.reach / 100; g.scale.set(s, 0.95 + 0.35 * u.age.value, s); } else { this.up = max(0, this.up - dt * 4); if (this.up <= 0) g.visible = false; } u.o.value = this.up; u.time.value = this.clock;
    if (ring && dt > 0 && random() < 0.5) { const a = random() * PI * 2; this.flames.add(V(ring.x + cos(a) * 1.6, 0.5, ring.z + sin(a) * 1.6), 1, UP, 2.2, 0.05, 1.1, 0.1, true); }
    if (this.bird.visible) { this.rise += dt; const k = this.rise / 1.15, b = this.bird; b.quaternion.copy(cam.quaternion); b.position.y = 0.85 + 1.5 * (1 - exp(-k * 2.2)); b.scale.setScalar(0.75 + 0.4 * min(1, k * 2)); b.material.uniforms.t.value = k; b.material.uniforms.time.value = this.clock; if (k >= 1) b.visible = false; }
    if (burning.length && dt > 0 && (this.lit += dt) > 0.05) { this.lit = 0; for (const q of burning) { this.flames.add(V(q.x, q.y - 0.25, q.z + 0.12), 2, UP, 1.3, 0.19, 0.42, 0.42); if (random() < 0.5) this.flames.add(q, 1, UP, 1.8, 0.04, 0.9, 0.3, true); } }
    void abs; void EMBERS;
  }
}
