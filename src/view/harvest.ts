// Everything Mang Kanor's fields do for him: wheat that sprouts and is gone again, glowing grains, the shadow that repeats Harvesting Strike, and the two scarecrows.
// Only pictures: who is healed, who is cut and when is decided in the engine.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MOVES } from '../engine/moves';
import { SHADE, type Ev, type Fighter, type Shot, type Straw } from '../engine/sim';
import { INKS, NOISE } from './brush';
import { Edges, light } from './edge';
import { Ghost } from './ghost';
import type { Ink } from './ink';
import { poseFor } from './poses';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), { sin, cos, min, max, PI, random } = Math;
export const GRAIN = { hot: 'vec3(2.3,2.1,1.35)', mid: 'vec3(1.75,1.05,.14)', deep: 'vec3(.55,.24,.02)', halo: 'vec3(1.,.55,.08)' };
/** his shadow's cut: nearly black, with a thin gold edge */
const DUSK = { hot: 'vec3(1.9,1.25,.30)', mid: 'vec3(.050,.030,.012)', deep: 'vec3(.010,.007,.012)', halo: 'vec3(.75,.36,.04)' };

// ---------- wheat ----------
const STALKS = 150, MOTES = 160;
/** one stalk with its ear, a metre tall. The colour says what it is: red 0 stem, 1 ear; green how far up */
function stalk() {
  const pos: number[] = [], col: number[] = [], tri = (a: number[], b: number[], c: number[], k: number[]) => { for (const p of [a, b, c]) { pos.push(...p); col.push(k[0], p[1], k[1]); } };
  const at = (y: number, w: number, s: number) => [w * s, y, 0]; for (const t of [0, 1]) { const turn = (p: number[]) => t ? [0, p[1], p[0]] : p; for (let i = 0; i < 4; i++) { const y0 = i * 0.18, y1 = y0 + 0.18, w = 0.010; tri(turn(at(y0, w, -1)), turn(at(y0, w, 1)), turn(at(y1, w, 1)), [0, 0]); tri(turn(at(y0, w, -1)), turn(at(y1, w, 1)), turn(at(y1, w, -1)), [0, 0]); } }
  for (const [y, s, up] of [[0.22, 1, 0.3], [0.38, -1, 0.26]]) { const a = [0, y, 0], b = [s * 0.07, y + up * 0.62, 0.012], c = [s * 0.045, y + up * 0.30, 0.004], d = [s * 0.17, y + up * 0.74, 0]; tri(a, c, b, [0.25, 0]); tri(b, c, d, [0.25, 0]); }
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) for (const t of i % 2 ? [0, 1] : [1, 0]) { const y = 0.70 + i * 0.045, r = 0.040 * (1 - i * 0.09), f = (x: number, yy: number, z: number) => t ? [z, yy, x] : [x, yy, z], a = f(s * 0.004, y, 0), b = f(s * r, y + 0.030, 0.014), c = f(s * r, y + 0.030, -0.014), d = f(s * r * 0.8, y + 0.085, 0); tri(a, b, d, [1, s > 0 ? 1 : 0.6]); tri(a, d, c, [1, s > 0 ? 0.5 : 0.9]); if (t) { const e = f(s * r * 2.0, y + 0.21, 0), g = f(s * r * 0.8 + 0.004, y + 0.08, 0); tri(d, g, e, [0.8, 1]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
/** stalks shoot up, sway and sink back, each at its own moment; grains of light rise out of them */
class Wheat {
  root = new THREE.Group(); private mat: THREE.ShaderMaterial; private m: THREE.Mesh<THREE.InstancedBufferGeometry>; private bits: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>; private n = 0; private k = 0; private now = 0; private last = -9;
  constructor() {
    const inst = (g: THREE.BufferGeometry, n: number, sets: [string, number][]) => { const q = new THREE.InstancedBufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); if (g.index) q.setIndex(g.index); for (const [k, w] of sets) q.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * w).fill(-99), w)); q.instanceCount = n; return q; };
    this.mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { now: { value: 0 } }, vertexShader: `attribute vec4 aP,aI;attribute vec3 color;uniform float now;varying vec3 c;varying float h,g_;void main(){float a=now-aP.w,l=aI.x;c=color;h=aI.w;if(a<0.||a>l){gl_Position=vec4(2.,2.,2.,1.);return;}
      float up=1.-exp(-a*9.)*cos(a*15.),dn=smoothstep(l,l-.4,a),k=up*dn;g_=smoothstep(.5,.0,a)+.35*(1.-dn);float s=sin(aI.z),q=cos(aI.z);vec3 p=position*aI.y;p.x*=.85+.15*dn;p.xz=mat2(q,-s,s,q)*p.xz;p.y*=k;float y=position.y;p.x+=(sin(now*2.6+aI.w*20.+aP.x*2.)*.09+.10*(aI.w-.5))*y*y*aI.y;p.z+=cos(now*2.1+aI.w*30.)*.05*y*y*aI.y;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(aP.xyz+p,1.);}`,
      fragmentShader: `varying vec3 c;varying float h,g_;void main(){vec3 ear=mix(vec3(.36,.155,.020),vec3(.72,.40,.062),step(.7,c.b));ear=mix(ear,vec3(1.05,.74,.24),step(.93,c.g)*step(.7,c.b));vec3 stem=mix(vec3(.13,.10,.018),vec3(.46,.28,.050),smoothstep(.05,.55,c.g));vec3 q=mix(stem,ear,step(.5,c.r))*(.82+.36*h);gl_FragColor=vec4(q+vec3(.95,.46,.07)*g_*(.15+c.g*c.g),1.);}` });
    this.m = new THREE.Mesh(inst(stalk(), STALKS, [['aP', 4], ['aI', 4]]), this.mat); const quad = new THREE.PlaneGeometry(1, 1);
    this.bits = new THREE.Mesh(inst(quad, MOTES, [['aP', 4], ['aV', 3], ['aI', 4]]), new THREE.ShaderMaterial({ ...light, uniforms: { now: { value: 0 } }, vertexShader: `attribute vec4 aP,aI;attribute vec3 aV;uniform float now;varying vec2 v;varying float o,h;void main(){float a=now-aP.w,k=a/max(aI.x,.01);v=position.xy*2.;h=aI.w;o=smoothstep(0.,.12,k)*smoothstep(1.,.6,k);if(k<0.||k>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}float e=(1.-exp(-2.2*a))/2.2;vec3 p=aP.xyz+aV*e+vec3(sin(a*2.6+h*40.)*.12*a,.30*a*step(.0,aV.y),cos(a*2.2+h*30.)*.09*a);p.y=max(p.y,.04);vec4 q=viewMatrix*modelMatrix*vec4(p,1.);float r=a*(1.+3.*h)+h*30.;vec2 d=vec2(cos(r),sin(r));q.xy+=(d*position.x*2.2+vec2(-d.y,d.x)*position.y*1.25)*aI.y*2.;gl_Position=projectionMatrix*q;}`,
      fragmentShader: `varying vec2 v;varying float o,h;void main(){float w=sqrt(max(0.,1.-v.x*v.x))*.62,d=abs(v.y)/max(w,.01),aa=fwidth(d);float in_=smoothstep(1.,1.-aa*1.5,d*1.35)*step(abs(v.x),.72);vec3 c=mix(vec3(2.3,1.95,1.1),vec3(1.7,.92,.12),step(.32,abs(v.y+.12)/max(w,.01)));c=mix(c,vec3(.6,.26,.02),step(.86,d*1.35));float g=exp(-dot(v,v)*3.5)*(1.-in_);gl_FragColor=vec4((c*in_+vec3(1.,.55,.08)*g*.55)*o,in_*o);}` }));
    for (const m of [this.m, this.bits]) { m.frustumCulled = false; this.root.add(m); } this.bits.renderOrder = 23;
  }
  /** n stalks around x, z. wide: how far out. inner: nothing closer than this */
  sprout(x: number, z: number, n: number, wide: number, o: { inner?: number; tall?: number; life?: number; wait?: number } = {}) {
    const g = this.m.geometry, P = g.getAttribute('aP') as THREE.InstancedBufferAttribute, I = g.getAttribute('aI') as THREE.InstancedBufferAttribute; for (let i = 0; i < n; i++) { const j = this.n = (this.n + 1) % STALKS, a = i * 2.399 + random(), t = (i + 0.5) / n, r = (o.inner ?? 0.25) + (wide - (o.inner ?? 0.25)) * Math.sqrt(t), wait = (o.wait ?? 0) + t * 0.22 + random() * 0.06, life = (o.life ?? 1.3) + random() * 0.3; P.setXYZW(j, x + cos(a) * r, 0, z + sin(a) * r * 0.6, this.now + wait); I.setXYZW(j, life, (o.tall ?? 0.62) * (0.75 + random() * 0.5), random() * 6.3, random()); this.last = max(this.last, this.now + wait + life); } P.needsUpdate = I.needsUpdate = true;
  }
  /** grains. dir and speed: thrown that way first, then they float */
  loose(at: THREE.Vector3, n: number, dir: THREE.Vector3, speed: number, wide = 0.6, life = 1.3, size = 0.024, room = 0.1) {
    const g = this.bits.geometry, [P, W, I] = ['aP', 'aV', 'aI'].map(k => g.getAttribute(k) as THREE.InstancedBufferAttribute), q = V(0, 0, 0), r = V(0, 0, 0); for (let i = 0; i < n; i++) { const j = this.k = (this.k + 1) % MOTES; q.randomDirection().multiplyScalar(wide).addScaledVector(dir, 1 - wide * 0.5).multiplyScalar(speed * (0.4 + random() * 0.9)); r.randomDirection().multiplyScalar(room); const l = life * (0.6 + random() * 0.7); P.setXYZW(j, at.x + r.x, max(0.03, at.y + r.y * 0.6), at.z + r.z * 0.7, this.now); W.setXYZ(j, q.x, q.y, q.z); I.setXYZW(j, l, size * (0.6 + random() * 0.8), 0, random()); this.last = max(this.last, this.now + l); } P.needsUpdate = W.needsUpdate = I.needsUpdate = true;
  }
  update(dt: number) { this.now += dt; this.mat.uniforms.now.value = this.bits.material.uniforms.now.value = this.now; this.root.visible = this.now < this.last; }
}

// ---------- the scarecrows ----------
/** what each part is made of, kept in the red of its colour */ const M = { wood: 0, cloth: 1, straw: 2, sack: 3, hat: 4, rope: 5, steel: 6, scarf: 7 };
const HEAD = V(0.03, 1.70, 0);
/** built once from simple shapes, everything a little crooked. It faces +x and its sickle is in its right hand, like his */
function strawman() {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, mat: number, k = 0, bend?: (p: THREE.Vector3) => void) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); const p = q.getAttribute('position'), v = V(0, 0, 0), c = new Float32Array(p.count * 3); if (bend) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); bend(v); p.setXYZ(i, v.x, v.y, v.z); } for (let i = 0; i < p.count; i++) { c[i * 3] = mat / 8; c[i * 3 + 1] = k; c[i * 3 + 2] = 1; } q.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (bend) q.computeVertexNormals(); parts.push(q); };
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, mat: number, k = 0, n = 6, cuts = 1) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), n, cuts); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); add(g, mat, k); };
  const rough = (a: number) => (p: THREE.Vector3) => { p.x += sin(p.y * 13 + p.z * 5) * a; p.z += cos(p.y * 11 + p.x * 7) * a; };
  /** a loose bunch of straw, out of one point */ const bunch = (at: THREE.Vector3, dir: THREE.Vector3, n: number, len: number, wide: number, ring = 0) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + rnd() * 0.6, side = V(cos(a), 0, sin(a)); if (Math.abs(dir.y) < 0.5) side.set(sin(a), cos(a), 0); const b = at.clone().addScaledVector(side, ring * (0.6 + rnd() * 0.5)), e = b.clone().addScaledVector(dir, len * (0.55 + rnd() * 0.75)).addScaledVector(side, wide * (0.3 + rnd())); rod(b, e, 0.0085, 0.002, M.straw, rnd(), 3); } };
  { const g = new THREE.CylinderGeometry(0.034, 0.045, 1.72, 7, 8); g.translate(0, 0.78, 0); add(g, M.wood, 0, rough(0.007)); } { const g = new THREE.CylinderGeometry(0.026, 0.030, 1.36, 6, 8); g.rotateX(PI / 2); g.translate(0, 1.40, 0); add(g, M.wood, 0.4, p => { p.y += sin(p.z * 9) * 0.008; }); } rod(V(-0.05, 1.33, -0.05), V(0.05, 1.47, 0.05), 0.012, 0.012, M.rope); rod(V(-0.05, 1.33, 0.05), V(0.05, 1.47, -0.05), 0.012, 0.012, M.rope);
  // the shirt: a wide sack on a cross, torn along the bottom, with sleeves hanging off the arms
  { const g = new THREE.CylinderGeometry(0.17, 0.27, 0.66, 26, 9, true); g.translate(0, 1.15, 0); add(g, M.cloth, 0, p => { const a = Math.atan2(p.z, p.x), t = (1.48 - p.y) / 0.66, w = 1 + 0.055 * sin(a * 7 + t * 2) * (0.3 + t); p.x *= 0.72 * w; p.z *= 1.12 * w; if (t > 0.95) p.y += 0.05 * sin(a * 9) + 0.035 * sin(a * 23) - 0.03; if (t < 0.1) { p.x *= 0.72; p.z *= 0.9; } }); }
  for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.10, 0.125, 0.44, 14, 6, true); g.rotateX(PI / 2 * s); g.translate(0, 1.385, s * 0.40); add(g, M.cloth, 0.5, p => { const t = (Math.abs(p.z) - 0.18) / 0.44, a = Math.atan2(p.y - 1.385, p.x); p.y -= 0.035 * t * (p.y < 1.385 ? 1.6 : 0.4); p.x += 0.010 * sin(t * 14 + a * 3); if (t > 0.95) p.z += s * (0.022 * sin(a * 5) + 0.014 * sin(a * 11)); }); bunch(V(0, 1.38, s * 0.57), V(0, -0.12, s), 15, 0.22, 0.10, 0.05); }
  bunch(V(0, 0.86, 0), V(0, -1, 0), 22, 0.24, 0.06, 0.17); bunch(V(0.02, 1.50, 0), V(0, 0.2, 0), 14, 0.10, 0.12, 0.07);
  // the head: a stuffed sack tied at the neck. The face is drawn in the shader
  { const g = new THREE.SphereGeometry(0.135, 22, 16); g.translate(HEAD.x, HEAD.y, 0); add(g, M.sack, 0, p => { const y = (p.y - HEAD.y) / 0.135; p.x += 0.008 * sin(p.y * 40 + p.z * 25); p.z *= 1 + 0.10 * (y < 0 ? 1 : 0.2) + 0.03 * sin(p.y * 31); if (y < -0.7) { p.x = HEAD.x + (p.x - HEAD.x) * 0.75; } p.y = HEAD.y + (p.y - HEAD.y) * 1.08; }); const c = new THREE.CylinderGeometry(0.075, 0.115, 0.08, 14, 2, true); c.translate(0.015, 1.545, 0); add(c, M.sack, 0, p => { const a = Math.atan2(p.z, p.x); const w = 1 + 0.10 * sin(a * 8); p.x *= w; p.z *= w; }); const r = new THREE.TorusGeometry(0.078, 0.013, 5, 16); r.rotateX(PI / 2); r.translate(0.015, 1.572, 0); add(r, M.rope); }
  { const g = new THREE.ConeGeometry(0.20, 0.16, 20, 2, true); g.translate(0.02, 1.475, 0); add(g, M.scarf, 0, p => { const a = Math.atan2(p.z, p.x); p.y += 0.018 * sin(a * 6); if (p.y < 1.42) p.y -= 0.07 * max(0, cos(a)) ** 3; }); }
  // the hat, his own kind, gone ragged
  { const g = new THREE.ConeGeometry(0.31, 0.19, 28, 5, true); g.translate(HEAD.x - 0.01, HEAD.y + 0.185, 0); add(g, M.hat, 0, p => { const a = Math.atan2(p.z, p.x - HEAD.x), r = Math.hypot(p.x - HEAD.x, p.z); if (r > 0.29) { const k = 1 + 0.05 * sin(a * 9) + 0.04 * sin(a * 17 + 1); p.x = HEAD.x + (p.x - HEAD.x) * k; p.z *= k; } p.y -= 0.05 * r * (1 + sin(a * 2 + 1)); p.y -= 0.10 * (p.z - 0.04); }); for (let i = 0; i < 15; i++) { const a = i / 15 * PI * 2 + rnd() * 0.3, b = V(HEAD.x + cos(a) * 0.28, HEAD.y + 0.085 - sin(a) * 0.028, sin(a) * 0.28); rod(b, b.clone().add(V(cos(a) * 0.07, -0.02 - rnd() * 0.05, sin(a) * 0.07)), 0.006, 0.002, M.straw, rnd(), 3); } }
  // the sickle, tied to the right arm
  { rod(V(-0.02, 1.36, 0.66), V(0.13, 1.40, 0.72), 0.016, 0.014, M.wood, 0.8); const s = new THREE.Shape(), n = 16; for (let i = 0; i <= n; i++) { const a = -0.55 + i / n * 2.75; s[i ? 'lineTo' : 'moveTo'](cos(a) * 0.235, sin(a) * 0.235); } for (let i = n; i >= 0; i--) { const t = i / n, a = -0.55 + t * 2.75, r = 0.235 - 0.055 * sin(PI * min(1, t * 0.85 + 0.15)) ** 0.8; s.lineTo(cos(a) * r + (1 - t) * 0.004, sin(a) * r); } const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false }); g.rotateX(PI / 2); g.rotateY(0.5); g.translate(0.22, 1.42, 0.60); add(g, M.steel); }
  const g = mergeGeometries(parts); g.deleteAttribute('uv'); return g;
}
const BODY = `uniform float glow,hurt,time;uniform vec3 sun;varying vec3 c,p,n;varying vec3 e;${NOISE}
float weave(vec2 q){vec2 f=fract(q),i=floor(q);float o=mod(i.x+i.y,2.);return mix(smoothstep(.0,.35,f.x)*smoothstep(1.,.65,f.x),smoothstep(.0,.35,f.y)*smoothstep(1.,.65,f.y),o);}
void main(){float m=floor(c.r*8.+.5);vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);float l=dot(N,sun),w=ns(p.zy*9.+p.x*4.),f=ns(p.zy*vec2(60.,46.)+p.x*31.);vec2 q=vec2(atan(p.z,p.x)*.24,p.y);vec3 a;
if(m<.5)a=mix(vec3(.10,.055,.025),vec3(.30,.18,.085),ns(vec2(p.y*(c.g>.2?70.:5.)+p.z*4.,(p.x+p.z*(c.g>.2?.1:1.))*90.)));
else if(m<1.5){q=c.g>.2?vec2(p.z,p.y+p.x*.7):q;vec2 k=step(.5,fract(q*vec2(11.,11.)));a=mix(vec3(.23,.24,.26),vec3(.035,.055,.13),(k.x+k.y)*.5);vec2 h=abs(fract(q*11.+.25)-.5);a=mix(a,vec3(.50,.49,.44),step(.46,max(h.x,h.y))*.55);a*=.62+.5*weave(q*170.)+.25*(w-.5);
  vec2 r=q-vec2(.05,1.15);r=mat2(.97,.22,-.22,.97)*r;float d=max(abs(r.x)-.052,abs(r.y)-.062);if(c.g<.2&&p.x>0.){a=mix(a,vec3(.44,.30,.14)*(.7+.5*weave(q*120.)),step(d,0.));a=mix(a,vec3(.75,.62,.36),step(abs(d+.010),.0030)*step(.45,fract((r.x+r.y)*42.)));a=mix(a,vec3(.01),step(abs(d),.0025));}}
else if(m<2.5)a=mix(vec3(.50,.30,.06),vec3(1.0,.70,.22),c.g);
else if(m<3.5){a=mix(vec3(.36,.24,.12),vec3(.62,.46,.26),w)*(.60+.55*weave(vec2(p.z+p.x*.6,p.y)*115.));}
else if(m<4.5){float r=length(p.xz-vec2(${HEAD.x.toFixed(3)},0.)),t=atan(p.z,p.x-${HEAD.x.toFixed(3)});a=mix(vec3(.40,.25,.075),vec3(.80,.56,.21),.5+.5*sin(r*210.+sin(t*30.)*.35))*(.72+.5*f);a*=1.-.5*smoothstep(.16,.05,abs(fract(t*1.9)-.5));a=mix(a,vec3(.05,.03,.02),step(.71,w)*step(.2,r)*.8);}
else if(m<5.5)a=vec3(.42,.30,.15)*(.55+.7*step(.5,fract((p.y+p.x+p.z)*60.)));
else if(m<6.5)a=mix(vec3(.13,.13,.15),vec3(.62,.63,.66),smoothstep(.25,.75,f*.5+w*.6));
else{a=mix(vec3(.62,.55,.42),vec3(.40,.30,.18),step(.62,w));a=mix(a,vec3(.72,.44,.05),step(.35,abs(fract(p.y*17.+p.x)-.5))*step(p.y,1.45));}
float s=smoothstep(.02,.10,l+(f-.5)*.12),hi=smoothstep(.62,.70,l+(f-.5)*.1);a=pow(a,vec3(1.35))*.72;vec3 o=a*mix(vec3(.26,.24,.38),vec3(1.),s)+a*hi*.35;if(m>5.5&&m<6.5)o+=vec3(.9,.85,.7)*smoothstep(.75,.9,abs(dot(N,normalize(vec3(.3,.8,.5)))))*.8;float A=1.;
if(m>2.5&&m<3.5&&p.x>${(HEAD.x + 0.03).toFixed(3)}){vec2 z=vec2(p.z,p.y-${HEAD.y.toFixed(3)});z.x*=1.+.35*abs(p.z);float x=abs(z.x),aa=fwidth(z.y)*1.2; // two slanted cuts for eyes with a lamp behind them, and a mouth sewn shut
  float ey=z.y-.018-(x-.05)*.38,E=max(abs(x-.054)-.034,abs(ey)-.0150*(1.-pow(abs((x-.054)/.035),2.)));o=mix(o,vec3(.012,.008,.006),smoothstep(aa,-aa,E-.0065));float in_=smoothstep(aa,-aa,E);o=mix(o,mix(vec3(2.4,.95,.08),vec3(2.9,2.3,1.0),smoothstep(.006,.0,abs(ey)))*glow,in_);A=1.-in_*.8;
  float y=z.y+.055-.55*z.x*z.x*4.,mo=smoothstep(.0032+aa,.0032-aa,abs(y))*step(x,.072);float st=smoothstep(.0028+aa,.0028-aa,abs(fract(z.x*52.+.5)-.5)/52.)*step(abs(y),.0125)*step(x,.07);o=mix(o,vec3(.015,.010,.008),max(mo,st));}
gl_FragColor=vec4(mix(o,vec3(1.6,1.3,.8),hurt*.7)+vec3(.9,.45,.05)*glow*.06*max(0.,1.-e.z),A);}`;
const VERT = (hull: string) => `attribute vec3 color;varying vec3 c,p,n,e;uniform float grow;void main(){c=color;p=position;vec3 q=position${hull};n=normalize(mat3(modelMatrix)*normal);e=vec3(0.,0.,abs(normalize(normalMatrix*normal).z));gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`;
/** how far it is turned at a given frame of a copied cut: wound up, then through. The shadow's beat comes round once more */
function twist(mv: string, t: number) {
  if (!mv || t < 0) return 0; const at = MOVES[mv].hits[0].at, u = t - at, one = (u: number, lead: number) => u < -4 ? -1.25 * min(1, max(0, (u + lead) / (lead - 5))) : u < 3 ? -1.25 + 2.75 * ((u + 4) / 7) ** 2 : 1.5 * min(1, max(0, 1 - (u - 6) / 12));
  return (mv === 'kL2' ? -1 : 1) * (mv === 'kH1' && u > 8 ? one(u - SHADE.after, SHADE.after - 8) : one(u, at));
}
class Crow {
  g = new THREE.Group(); private u = { glow: { value: 1 }, hurt: { value: 0 }, time: { value: 0 }, sun: { value: V(0.45, 0.75, 0.5).normalize() } }; private bar: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private x = 0; private face = 1; private yaw = 0; private hop = 0; private lean = 0; private life = 1; live = false; /** goes down into the ground again */ private sink = 0; private body: THREE.Mesh;
  constructor(geo: THREE.BufferGeometry, readonly z: number) {
    this.body = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.DoubleSide, vertexShader: VERT(''), fragmentShader: BODY })); this.body.castShadow = true; const ink = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: VERT('+normal*(abs(color.r*8.-2.)<.5?.0015:.0065)'), fragmentShader: 'void main(){gl_FragColor=vec4(.008,.006,.010,1.);}' })); this.body.add(ink); this.g.add(this.body); for (const m of [this.body, ink]) m.frustumCulled = false;
    this.bar = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.075), new THREE.ShaderMaterial({ ...light, depthTest: false, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float k;void main(){vec2 q=v;float s=(q.y-.5)*.12;q.x-=s;if(q.x<.04||q.x>.96)discard;float e=min(min(q.x-.04,.96-q.x)*8.,min(q.y,1.-q.y));vec3 c=e<.2?vec3(.01):(q.x-.05)/.90<k?mix(vec3(1.25,.72,.10),vec3(1.6,1.25,.55),step(.55,q.y)):vec3(.06,.04,.03);gl_FragColor=vec4(c,1.);}' })); this.bar.renderOrder = 30; this.g.add(this.bar); this.g.visible = false; this.body.scale.setScalar(0.93);
  }
  rise(x: number, face: number) { this.x = x; this.face = face; this.live = true; this.life = 0; this.sink = 0; this.yaw = 0; }
  drop() { this.live = false; this.sink = 0.001; }
  gone() { this.live = false; this.sink = 0; this.g.visible = false; }
  strike() { this.u.hurt.value = 1; }
  get at() { return V(this.x, 0, this.z); }
  update(dt: number, c: Straw | undefined, cam: THREE.Quaternion, clock: number) {
    if (this.live && c) { this.x += (c.x / 100 - this.x) * (1 - Math.exp(-dt * 26)); this.face += (c.face - this.face) * (1 - Math.exp(-dt * 14)); } if (!this.live && !this.sink) return; this.g.visible = true; this.life += dt; if (this.sink) { this.sink += dt; if (this.sink > 0.45) { this.gone(); return; } }
    const going = c ? Math.abs(c.v) : 0; if (going > 0.5 || this.hop % PI > 0.25) this.hop += dt * 15; else this.hop = 0; const jump = Math.abs(sin(this.hop)) * 0.17, up = 1 - Math.exp(-this.life * 8) * cos(this.life * 14), to = c?.mv ? twist(c.mv, c.mt) : 0; this.yaw += (to - this.yaw) * (1 - Math.exp(-dt * 40)); this.lean += ((c?.mv ? 0.16 * Math.sign(to || 1) * min(1, Math.abs(to)) : going > 0.5 ? 0.14 * Math.sign(c!.v) * Math.sign(this.face) : 0) - this.lean) * (1 - Math.exp(-dt * 12));
    this.g.position.set(this.x, -1.95 * (1 - up) - 2.0 * (this.sink / 0.45) ** 2 + jump, this.z); this.body.rotation.set(0.035 * sin(clock * 1.7 + this.z * 4), (this.face > 0 ? 0 : PI) - 0.75 * Math.sign(this.face) + this.yaw, -this.lean - 0.03 * sin(clock * 2.3 + this.z), 'YXZ'); this.u.time.value = clock; this.u.hurt.value *= Math.exp(-dt * 11); this.u.glow.value = 0.85 + 0.25 * sin(clock * 7 + this.z * 3) + (c?.mv ? 0.5 : 0);
    this.bar.visible = this.live && this.life > 0.35; this.bar.position.set(0, 2.06, 0); this.bar.quaternion.copy(cam); this.bar.material.uniforms.k.value += ((c ? max(0, c.hp / c.max) : 0) - this.bar.material.uniforms.k.value) * 0.25;
  }
}

// ---------- his cuts, and all of it together ----------
const CUTS: Record<string, { at: number; tip: number; lean: number; roll: number; r: number; y: number; back?: boolean; flat?: boolean; span?: number; fat?: number; big?: boolean; line: number }> = {
  kL1: { at: 12, tip: -1.24, lean: 0.05, roll: 0, r: 1.25, y: 1.04, flat: true, span: 3.3, line: -0.05 }, kL2: { at: 13, tip: -1.0, lean: 0.34, roll: 0, r: 1.28, y: 1.18, back: true, flat: true, span: 3.3, line: 0.42 }, kL3: { at: 18, tip: -0.42, lean: 0.12, roll: 0.25, r: 1.4, y: 1.08, back: true, span: 3.3, fat: 0.36, big: true, line: -0.8 },
  kH1: { at: 18, tip: -1.2, lean: 0.06, roll: 0, r: 1.72, y: 1.08, flat: true, span: 3.9, fat: 0.36, big: true, line: 0.04 }, kU1: { at: 14, tip: -0.2, lean: 0, roll: 0.35, r: 1.5, y: 1.08, span: 3.3, fat: 0.36, big: true, line: 1.2 }, kJ1: { at: 9, tip: -0.24, lean: 0, roll: -0.15, r: 1.3, y: 1.0, back: true, span: 3, line: -0.95 } };
/** what the game around it has to do for it */
export interface Field { sound: (n: string, k?: number) => void; shake: (n: number) => void; flash: (n: number) => void; blast: (x: number, y: number, r: number, k: number) => void; say: (t: string, slam?: number) => void }
export class Harvest {
  root = new THREE.Group(); gold = new Edges(GRAIN); dusk = new Edges(DUSK); private wheat = new Wheat(); private crows: Crow[]; private twin: Ghost; private done = ''; private clock = 0; private next = 0; private shown = 0; private mark = -1; private told = 0;
  constructor(model: ConstructorParameters<typeof Ghost>[0], ink: Ink, inked: () => boolean, private f: Field) {
    this.gold.ink = ink.well(INKS.wheat, inked); this.dusk.ink = ink.well(INKS.wheat, inked); const geo = strawman(); this.crows = [new Crow(geo, -0.62), new Crow(geo, 0.5)]; this.twin = new Ghost(model, '?', 9); this.twin.u.cA.value.set('#d9931c'); this.twin.u.cB.value.set('#2b1a10'); this.root.add(this.gold.root, this.dusk.root, this.wheat.root); this.shadow.add(this.twin.c.group); this.still.add(...this.crows.map(c => c.g));
  }
  /** nothing of it is left standing */
  clear() { this.crows.forEach(c => c.gone()); this.twin.c.group.visible = false; this.shown = 0; this.mark = -1; }
  /** a sweep of his bolo, or of its shadow, or a smaller one off a scarecrow's sickle */
  private cut(w: typeof CUTS[string], x: number, y: number, d: number, dark = false, k = 1, z = 0) {
    const g = dark ? this.dusk : this.gold, back = !!w.back !== (!!w.flat && d < 0), c = V(x + d * 0.12, y + w.y, z), e = (tip: number, lean: number) => new THREE.Euler(tip, d > 0 ? 0 : PI, lean, 'YXZ'), r = w.r * k, s = w.span ?? 3, slow = dark ? 0.46 : w.big ? 0.36 : 0.3;
    g.arc(c, r, e(w.tip, w.lean), w.roll, { back, span: s, fat: w.fat ?? 0.28, d: slow }); if (dark) { this.gold.arc(c, r * 1.03, e(w.tip, w.lean), w.roll, { back, span: s, fat: 0.05, d: slow }); this.dusk.arc(c.clone().add(V(0, -0.16, 0)), r * 0.84, e(w.tip + 0.1, w.lean + 0.05), w.roll - 0.1, { back, span: s * 0.9, fat: 0.22, d: 0.4, wait: 0.03 }); } else if (k > 0.8) g.arc(c, r * 1.12, e(w.tip - 0.06, w.lean - 0.04), w.roll + 0.1, { back, span: s * 0.7, fat: 0.045, d: 0.34, wait: 0.035 }); if (w.big && !dark && k > 0.8) g.arc(c, r * 0.8, e(w.tip + 0.1, w.lean + 0.05), w.roll - 0.12, { back, span: s * 0.8, fat: 0.12, d: 0.26, wait: 0.025 });
    const front = c.clone().add(V(d * r * 0.62, w.flat ? 0 : 0.1, 0.1)), n = Math.round((dark ? 30 : w.big ? 22 : 11) * (k > 0.8 ? 1 : 0.4)); this.wheat.loose(front, n, V(d * 0.7, w.flat ? 0.45 : 0.9, 0.15), dark ? 3.6 : 2.6, 0.7, 1.25, 0.024, 0.5 * r); this.gold.shards(front, Math.round(n * 0.6), V(d, 0.15, 0), dark ? 6 : 4, 0.55);
  }
  /** once a frame while he is playing: opens each cut on the frame it belongs to */
  /** his scarecrows, who never turn with his blows, and his shadow, which stays where he aimed */ still = new THREE.Group(); shadow = new THREE.Group();
  swing(p: Fighter) {
    const w = p.st === 'move' ? CUTS[p.mv] : undefined; if (p.st === 'move' && p.mv === 'kG1' && p.t >= 11 && this.done !== 'kG1') { this.done = 'kG1'; this.wheat.sprout(p.x / 100 + p.face * 0.5, 0, 10, 0.4, { inner: 0.05, tall: 0.34, life: 0.8 }); this.gold.arc(V(p.x / 100 + p.face * 0.5, 0.05, 0), 0.6, new THREE.Euler(-PI / 2, 0, 0), 0, { span: 5.6, fat: 0.1, d: 0.5, grow: 1.2 }); this.f.sound('knock', 1.4); return; }
    if (!w) { if (p.st !== 'move' || p.mv !== 'kG1') this.done = ''; return; } if (p.t < w.at) { this.done = ''; return; } if (this.done === p.mv || p.t > w.at + 6) return; this.done = p.mv; this.cut(w, p.x / 100, p.y / 100, p.face); if (p.mv === 'kH1') { this.wheat.sprout(p.x / 100 + p.face * 0.9, 0, 26, 1.0, { inner: 0.1, tall: 0.66, life: 0.75 }); this.f.sound('slice', 0.8); this.f.sound('gale', 0.5); } else if (w.big) this.f.sound('swish', 1.6); if (p.mv === 'kU1') this.wheat.sprout(p.x / 100 + p.face * 0.8, 0, 14, 0.5, { inner: 0.05, tall: 0.8, life: 0.8 });
  }
  /** what a cut leaves where it lands */
  hit(e: Ev, x: number, y: number, dir: number, dark: boolean) {
    const w = CUTS[e.move!]; if (!w) return; const a = w.line * dir, big = !!w.big, c = V(x + dir * 0.12, y, 0.4), g = dark ? this.dusk : this.gold; g.line(c, dark ? 4 : big ? 3.1 : 2.2, a, { w: dark ? 0.5 : big ? 0.36 : 0.26, d: dark ? 0.4 : 0.26 }); this.gold.line(c.clone().add(V(0, 0.1, 0.02)), big ? 2.4 : 1.4, a + 0.16, { w: 0.1, wait: 0.03, d: 0.24 }); this.gold.glint(c, dark ? 2.2 : big ? 1.6 : 1.1); g.ink?.splash(c, dark ? 2.6 : big ? 2.1 : 1.35, a); this.gold.shards(c, dark ? 50 : big ? 32 : 16, V(dir, 0.25, 0), dark ? 8 : 5.5, 0.55); this.wheat.loose(c, dark ? 34 : big ? 18 : 8, V(dir * 0.6, 0.7, 0), dark ? 4.2 : 2.8, 0.8, 1.4, 0.028, 0.1);
    if (dark) this.wheat.sprout(x, 0, 30, 1.1, { inner: 0.05, tall: 0.85, life: 0.9 });
  }
  /** him, or somebody on his side, gets health back: wheat comes up around them and lets go of its light */
  bless(x: number, z = 0, strong = true) {
    this.wheat.sprout(x, z, strong ? 46 : 20, strong ? 1.25 : 0.8, { inner: 0.42, tall: 0.52, life: 1.7 }); const at = V(x, 0.05, z); for (let k = 0; k < (strong ? 3 : 1); k++) this.gold.arc(V(x, 0.05 + k * 0.5, z), 0.95 - k * 0.14, new THREE.Euler(-PI / 2 + 0.07 * k, k * 2.1, 0, 'YXZ'), 0, { span: 5.7, fat: k ? 0.08 : 0.16, d: 0.75, wait: k * 0.1, spin: 3, grow: 0.5 }); this.wheat.loose(at.clone().add(V(0, 0.3, 0)), strong ? 44 : 18, UP, 1.5, 0.45, 2.1, 0.026, 0.95); this.gold.glint(V(x, 1.2, z + 0.4), strong ? 2.2 : 1.4, 0.34);
  }
  /** events of the fight that are only his. True when it was one */
  event(e: Ev, x: number, crops: Straw[]): boolean {
    const f = this.f; switch (e.type) {
      case 'harvest': this.bless(x); for (const c of crops) this.bless(c.x / 100, c.side < 0 ? -0.62 : 0.5, false); f.sound('charge', 0.75); f.sound('full'); f.flash(0.12); if (e.dmg) f.say(`+${e.dmg}`, 1.4); return true;
      case 'guards': crops.forEach((c, i) => { this.crows[i].rise(c.x / 100, c.face); this.wheat.sprout(c.x / 100, this.crows[i].z, 24, 0.75, { inner: 0.05, tall: 0.8, life: 1.3 }); this.wheat.loose(V(c.x / 100, 0.3, this.crows[i].z), 26, UP, 3.4, 0.6, 1.6, 0.026, 0.4); for (const k of [0, 1]) this.gold.arc(V(c.x / 100, 0.06 + k * 0.7, this.crows[i].z), 0.8, new THREE.Euler(-PI / 2, k * 2, 0, 'YXZ'), 0, { span: 5.6, fat: 0.18, d: 0.55, wait: k * 0.08, spin: 6, grow: 0.7 }); }); f.sound('shock'); f.sound('gale', 1.3); f.shake(0.18); f.flash(0.25); f.blast(x, 0.3, 4, 3); return true;
      case 'wither': { const c = this.near(x); if (c) { c.drop(); this.burst(c, 0.5); } return true; }
      case 'torn': { const c = this.near(x); if (!c) return true; c.strike(); this.burst(c, e.dmg ? 1 : 0.25); f.sound(e.dmg ? 'break' : 'light'); if (e.dmg) { c.gone(); f.sound('brush'); } return true; }
      case 'shade': { const d = e.power ?? 1; this.cut(CUTS.kH1, x, 0, d, true, 1.04); this.wheat.sprout(x + d * 1.0, 0, 34, 1.2, { inner: 0.1, tall: 0.8, life: 0.85 }); f.sound('gale', 0.9); f.sound('slice', 1); f.shake(0.08); if (this.told++ % 4 === 0) f.say('Let the harvest begin!', 1.3); return true; }
      case 'reap': { const d = e.power ?? 1, at = V(x, e.y / 100, 0.35); this.gold.line(at, 1.5, 0.25 * d, { w: 0.2, d: 0.22 }); this.gold.glint(at, 0.8); this.wheat.loose(at, 6, V(d * 0.6, 0.6, 0), 2.4, 0.8, 1); f.sound('light', 0.6); return true; }
    } return false;
  }
  private near(x: number) { let b: Crow | undefined; for (const c of this.crows) if (c.live && (!b || Math.abs(c.at.x - x) < Math.abs(b.at.x - x))) b = c; return b; }
  private burst(c: Crow, k: number) { const at = c.at.add(V(0, 1.2, 0)); this.wheat.loose(at, Math.round(60 * k), V(0, 0.6, 0), 4, 1, 1.4, 0.03, 0.4); this.gold.shards(at, Math.round(40 * k), V(0, 0.4, 0), 6, 1); if (k >= 1) this.gold.ink?.splash(at.setZ(c.z + 0.3), 2.4, 0.4); }
  update(dt: number, cam: THREE.Quaternion, p: Fighter | null, shots: Shot[], size: number) {
    this.clock += dt; this.wheat.update(dt); this.gold.update(dt, cam); this.dusk.update(dt, cam); const crops = p?.crops ?? [], taken = new Set<Straw>(); this.crows.forEach((c, i) => { const q = crops.find(k => (k.side < 0 ? 0 : 1) === i); if (q) taken.add(q); if (c.live && !q) c.drop(); if (q && c.live && q.mv && dt > 0) { const at = MOVES[q.mv].hits[0].at, beat = q.mt === at - 1 ? 1 : q.mv === 'kH1' && q.mt === at + SHADE.after - 1 ? 2 : 0, key = i * 10 + beat; if (beat && this.mark !== key) { this.mark = key; this.cut({ ...CUTS[q.mv], r: 1.15, y: 1.38, tip: -1.35, lean: 0, flat: true, big: false, fat: 0.2 }, c.at.x, 0, q.face, beat === 2, 0.78, c.z); } else if (!beat && this.mark === key) this.mark = -1; } c.update(dt, q, cam, this.clock); });
    if (p && p.reap > 0 && dt > 0 && (this.next -= dt) < 0) { this.next = 0.16; this.wheat.loose(V(p.x / 100 + (random() - 0.5) * 3.4, 0.1, (random() - 0.5) * 1.6), 1, UP, 1.3, 0.4, 2.2, 0.024); if (random() < 0.45) this.wheat.sprout(p.x / 100 + (random() - 0.5) * 3, (random() - 0.5) * 1.2, 2, 0.3, { inner: 0.02, tall: 0.55, life: 1.4 }); }
    // the shadow: it stands where he stood when he cut, takes the same stroke a moment later and burns away
    const b = shots.find(q => q.shade), t = this.twin; if (b && b.t < SHADE.after) this.shown = min(1, max(0, (b.t - 3) / 7)); else this.shown = max(0, this.shown - dt * 2.6); t.c.group.visible = this.shown > 0.02; t.u.o.value = this.shown * 0.95; t.u.t.value = this.clock; if (b && t.c.group.visible) { const at = min(40, 19 + b.t - SHADE.after); t.c.group.position.set(b.x / 100, 0, -0.05 + (b.z ?? 0) / 100); t.c.group.scale.set(b.dir * size * 1.03, size * 1.03, size * 1.03); t.c.apply(poseFor('move', max(0, at), 0, 'kH1', 0, 0, 0, '', 0), 0, 0, dt); }
  }
}
