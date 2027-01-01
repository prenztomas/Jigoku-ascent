// Spirit smoke: long ribbons that curl at their ends, painted as in a woodblock print. They stream out behind him when he moves, and lost faces drift along them.
import * as THREE from 'three';
import { NOISE, over } from '../view/brush';
const K = 46, KEEP = 100;
/** where a ribbon starts, which way it sets off, how long and wide it is, how tightly its end curls, and whether it widens like smoke from a chimney */
interface Ribbon { x: number; y: number; z: number; a: number; len: number; w: number; curl: number; face: number; stack?: boolean; drag: number }
const R: Ribbon[] = []; { let sd = 5; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, add = (o: Partial<Ribbon> & Pick<Ribbon, 'x' | 'y' | 'z' | 'a' | 'len' | 'w' | 'curl'>) => R.push({ face: 0, drag: 1, ...o });
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) add({ x: s * (0.9 + i * 0.5), y: 0.7 + i * 0.9, z: -2.0 - i * 0.2, a: Math.PI / 2 - s * (0.95 + i * 0.3), len: 7.4 - i * 1.2, w: 0.46, curl: s * (i ? 5.2 : -4.6), face: i ? 0 : 1 }); // tall ones behind him
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) add({ x: s * 0.35, y: 0.34 + 0.13 * (i % 2), z: -1.4 + i * 0.5, a: s > 0 ? 0.04 + i * 0.05 : Math.PI - 0.04 - i * 0.05, len: 4.6 - i * 0.7 + r() * 0.5, w: 0.33 + 0.06 * r(), curl: s * (4.3 + r() * 1.6), face: i === 1 ? 1 : 0 }); // the cloud he stands on
  for (const s of [-1, 1]) add({ x: -s * 1.15, y: 0.30, z: 0.95 + (s > 0 ? 0.1 : 0), a: s > 0 ? 0.03 : Math.PI - 0.03, len: 2.5, w: 0.27, curl: s * 5.4, face: 0, drag: 0.8 }); // two across his front
  for (let i = 0; i < 4; i++) add({ x: 0, y: 0, z: (i - 1.5) * 0.16, a: Math.PI / 2 + (i - 1.4) * 0.34, len: 4.0 + r() * 1.5, w: 0.62 - 0.06 * i, curl: (i % 2 ? 1 : -1) * (3.6 + r()), face: i === 1 || i === 2 ? 1 : 0, stack: true, drag: 1.25 }); // from the smokestack
}
export class Smoke {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private pos = new Float32Array(R.length * K * 6); private st = new Float32Array(R.length * K * 8); private past: number[] = []; private carry = 0; private t = 0; private puff = 0;
  constructor() {
    const g = new THREE.BufferGeometry(), idx: number[] = [], id = new Float32Array(R.length * K * 4); R.forEach((r, i) => { for (let k = 0; k < K; k++) { const v = (i * K + k) * 2; id.set([i * 7.31, r.face, i * 7.31, r.face], v * 2); if (k < K - 1) idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); } });
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('st', new THREE.BufferAttribute(this.st, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('id', new THREE.BufferAttribute(id, 2)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...over, uniforms: { t: { value: 0 }, calm: { value: 0 }, dim: { value: 0 }, heat: { value: 0 }, thin: { value: 0 } }, vertexShader: 'attribute vec4 st;attribute vec2 id;varying vec4 s;varying vec2 q;varying float wy;void main(){s=st;q=id;wy=position.y;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `varying vec4 s;varying vec2 q;varying float wy;uniform float t,calm,dim,heat,thin;${NOISE}
    // s: how far along it, -1 to 1 across it, its direction, its half width there
    // a veil of smoke: streams that run side by side, part from each other and thin out to nothing at different lengths
    void main(){float u=s.x,v=s.y,L=4.6,fl=u*L,id0=floor(q.x*100.+.5)*.01;float wv=(fb(vec2(fl*.55-t*.62,id0))-.5)*.9*smoothstep(.05,.8,u)+.10*sin(fl*1.7-t*1.8+id0);float x=v+wv,N=3.4,k=x*N+id0,id=floor(k),fr=abs(fract(k)-.5)*2.;
      float r=h2(vec2(id,id0)),n=fb(vec2(fl*.9-t*(.75+.35*r),x*1.6+id*3.)),m=ns(vec2(fl*3.1-t*2.1,x*5.+id0*3.));float len=.60+.42*r+.07*sin(t*.7+r*9.);
      float gap=smoothstep(.12,.95,u/len),strand=1.-fr*mix(.10,1.05,gap),side=(1.-abs(v))*2.6*(.35+.65*smoothstep(0.,.25,u)+.4);float h=min(strand,side)-gap*.34-(1.-n)*mix(.16,.62,gap)-(m-.5)*.26*(.25+u)-smoothstep(len-.16,len,u)*1.1-thin*(.35+n*.6);h=min(h,u*9.);if(h<0.)discard;
      vec3 deep=mix(vec3(.085,.055,.28),vec3(.42,.54,.74),calm),mid=mix(vec3(.24,.20,.56),vec3(.70,.79,.90),calm),lite=mix(vec3(.55,.56,.88),vec3(.97,.98,1.),calm),glow=mix(vec3(.20,.95,.92),vec3(1.,.97,.86),calm);
      float up=v*cos(s.z)*.5+.5,tone=up*.50+n*.70+.10*sin(fl*2.-t);vec3 c=mix(deep,mid,smoothstep(.44,.52,tone));c=mix(c,lite,smoothstep(.76,.86,tone));
      float line=abs(fract(x*5.2+n*1.2)-.5);c=mix(c,lite*1.05,smoothstep(.10,.02,line)*(.30+.45*u));c=mix(c,deep*.45,smoothstep(.40,.5,line)*.35);
      float rim=smoothstep(.17,.03,h);c=mix(c,glow*.85,rim*smoothstep(.12,.7,u)*.75);c=mix(c,vec3(1.,.34,.06),heat*(1.-smoothstep(.0,.35,u+n*.2-.1))*.75);
      float al=smoothstep(.0,.13,h)*mix(.94,.50,smoothstep(.25,1.,u))*smoothstep(.0,.10,u);float aa=0.;
      if(q.y>.5&&calm<.5){float at=.18+.62*fract(t*.075+q.x*.37),w=s.w,z=.62*min(1.,w*2.4);vec2 d=vec2((u-at)*L,v*w);float ca=cos(s.z),sa=sin(s.z);d=vec2(d.x*ca-d.y*sa,d.x*sa+d.y*ca)/z;float wl=.06*sin(t*2.+q.x);
        float e1=length((d-vec2(-.27,.14+wl))/vec2(.13,.22)),e2=length((d-vec2(.27,.12-wl))/vec2(.13,.24)),e3=length((d-vec2(.02,-.38))/vec2(.15,.27+.07*sin(t*1.7+q.x))),e=min(min(e1,e2),e3),ea=fwidth(e),on=smoothstep(.0,.12,h+.1)*smoothstep(.0,.1,at-.18)*smoothstep(.80,.68,at);
        c=mix(c,vec3(.006,.03,.05),smoothstep(1.+ea,1.-ea,e)*on);c=mix(c,vec3(.10,.85,.72),smoothstep(.55,.0,e)*on*.85);}
      c*=mix(1.,.20,dim);gl_FragColor=vec4(c,al);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7;
  }
  /** a sudden gust out of the smokestack */ gust(k = 1) { this.puff = Math.max(this.puff, k); }
  /** x: where he is. side: which way he faces. stack: the mouth of the smokestack. y: how far he has sunk */
  update(dt: number, x: number, side: number, stack: THREE.Vector3, wind: number) {
    this.t += dt; const t = this.t; this.puff *= Math.exp(-dt * 1.8); this.carry += dt; if (!this.past.length) for (let i = 0; i < KEEP; i++) this.past.push(x); while (this.carry > 1 / 60) { this.carry -= 1 / 60; this.past.unshift(x); this.past.length = KEEP; } this.mesh.material.uniforms.t.value = t + this.puff * 0.3;
    R.forEach((r, i) => {
      const len = r.len * (1 + 0.06 * Math.sin(t * 0.8 + i) + (r.stack ? this.puff * 0.35 : 0)), ds = len / (K - 1), wob = i * 2.4; let px = r.stack ? stack.x : x + r.x * 1.02 * (side || 1), py = r.stack ? stack.y : r.y, a = r.stack ? r.a + wind * 0.3 : r.a, curl = r.curl; const pz = r.stack ? stack.z + r.z : r.z - 0.75; if (!r.stack && side < 0) { a = Math.PI - a; curl = -curl; }
      for (let k = 0; k < K; k++) {
        const u = k / (K - 1), late = this.past[Math.min(KEEP - 1, Math.round(u * 62))], pull = (late - x) * r.drag * (r.stack ? 0.85 : 0.75), c = Math.max(0, (u - 0.42) / 0.58), wave = Math.sin(u * 6.5 - t * 1.9 + wob) * 0.42 * (0.3 + u);
        if (k) { a += ds * (curl * c * c * (1 + 0.18 * Math.sin(t * 0.9 + wob)) + wave); px += Math.cos(a) * ds; py += Math.sin(a) * ds * (r.stack ? 1.05 : 1); }
        const slim = 1 / (1 + Math.abs(pull) * 0.10), w = 1.75 * (0.35 + 0.65 * Math.sin(Math.min(1, u * 3.2) * Math.PI / 2)) * (r.stack ? r.w * (0.38 + 1.05 * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.62)) * 1 : r.w * (0.55 + 0.6 * Math.sin(Math.min(1, u * 1.8) * Math.PI / 2)) * (1 - 0.35 * u)) * (1 - 0.35 * c) * slim, o = (i * K + k) * 2, low = Math.max(r.stack ? 0 : 0.10 + w * 0.55, py), nx = -Math.sin(a) * w, ny = Math.cos(a) * w, z = pz + 0.18 * Math.sin(u * 5 + t + wob) * u;
        this.pos.set([px + pull + nx, Math.max(0.02, low + ny), z, px + pull - nx, Math.max(0.02, low - ny), z], o * 3); this.st.set([u, 1, a, w, u, -1, a, w], o * 4);
      }
    });
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = g.attributes.st.needsUpdate = true;
  }
  /** he has just been put somewhere else */ forget() { this.past = []; }
}
