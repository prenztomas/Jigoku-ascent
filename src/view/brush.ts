// Painted attack effects: flame and shock drawn as flat brush colour with an inked edge, like a woodblock print.
import * as THREE from 'three';
export type Pal = [deep: string, mid: string, light: string];
export const INKS = { jade: ['#0d4034', '#37b083', '#c4f2d3'], kaima: ['#3b0f63', '#c2183a', '#ff9d6b'], bone: ['#5b5348', '#a99c84', '#e9dfc8'], steel: ['#1d3f5c', '#5a94b8', '#cfe6ee'], gold: ['#8a2f12', '#e08a24', '#ffe09a'] } satisfies Record<string, Pal>;
export const NOISE = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15;}`;
// h is how deep a point sits inside the painted shape: ink at the rim, then three flat colours, then bare paper
const PAINT = `uniform float t,time,seed;uniform vec3 c1,c2,c3;${NOISE}
vec4 paint(float h,vec2 g){float aa=fwidth(h)+.002;if(h<-aa)discard;float dry=(ns(g)*.6+ns(g*vec2(2.7,1.3)+5.)*.4-.5)*.26;vec3 c=vec3(.0045,.0042,.0065);
c=mix(c,c1,smoothstep(.055,.055+aa,h));c=mix(c,c2,smoothstep(.17,.17+aa,h+dry));c=mix(c,c3,smoothstep(.40,.40+aa,h+dry*1.6));c=mix(c,vec3(.93,.88,.76),smoothstep(.62,.62+aa,h+dry*2.));return vec4(c,smoothstep(-aa,aa,h));}`;
/** paint that covers what is behind it and tells the finishing pass to leave its colours alone */
export const over = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor } as const;
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SHAPES: Record<string, string> = {
  // a splash of strokes thrown out from the point of contact
  burst: `vec2 p=(v-.5)*2.;float r=length(p),a=(atan(p.y,p.x)+3.1416)/6.2832,c=a*19.;float k=floor(c),f=abs(fract(c+(h2(vec2(k,seed+9.))-.5)*.4)-.5)*2.;float grow=1.-pow(1.-min(1.,t*3.),3.),ln=(.2+.8*pow(h2(vec2(k,seed)),1.3))*(.42+.62*pow(abs(cos(a*6.2832-3.1416-(h2(vec2(seed,3.))-.5)*1.4)),1.5))*grow;
    float ray=(1.-r/max(ln,.02))*.75-f*(.62+.25*ns(vec2(r*18.,k)));float hole=smoothstep(.12,1.,t)*.95;float h=ray-max(0.,hole-r)*3.-smoothstep(.55,1.,t)*.3;
    for(int i=0;i<7;i++){float q=float(i),an=h2(vec2(q,seed+2.))*6.283,d=(.35+.6*h2(vec2(q,seed+5.)))*grow;vec2 o=vec2(cos(an),sin(an));vec2 e=p-o*d;float al=dot(e,o),pe=length(e-o*al);h=max(h,((.012+.02*h2(vec2(q,seed+7.)))*(1.-t)-length(vec2(al*.16,pe)))*3.4);}gl_FragColor=paint(h,vec2(a*150.,r*2.));`,
  // a crescent, swept in the direction of the blow
  crescent: `vec2 p=(v-.5)*2.;float r=length(p),a=atan(p.y,p.x);float sw=-1.9+3.9*(1.-pow(1.-min(1.,t*2.4),2.5)),d=sw-a;if(d<0.||a>2.)discard;float tp=smoothstep(0.,.55,d)*smoothstep(3.1,.9,d+t*2.);float n=fb(vec2(a*3.2-t*3.,r*4.+seed)),tg=pow(abs(fract(a*2.6+n*.9-r*1.2)-.5)*2.,1.8);
    float o=r-.68,w=(o>0.?.055+.24*tg*(.4+n):.085)*tp;float h=(w-abs(o))*2.1-smoothstep(.4,1.,t)*(.12+n*.55);gl_FragColor=paint(h,vec2(r*46.,a*1.6));`,
  // a wall of fire: v.x runs around it, v.y climbs
  wall: `vec2 q=vec2(v.x*22.+seed,v.y);q.x+=sin(q.y*4.+q.x*.8+time*5.)*.45*q.y;float a=fb(vec2(q.x*.55,time*1.6+seed)),b=ns(vec2(q.x*1.7,q.y*2.4-time*4.2));float tongue=abs(fract(q.x*.5+a*.5)-.5)*2.;float top=(.30+.62*a)*(1.-tongue*.55)+b*.24;float h=(top*min(1.,t*7.)-v.y)*.95-smoothstep(.45,1.,t)*(.35+.75*b);h=min(h,.16+v.y*1.6+.5*(1.-t));gl_FragColor=paint(h,vec2(q.x*5.,v.y*2.));`,
  // a low scroll of dust, three rolling puffs with an inked rim
  dust: `vec2 p=vec2((v.x-.5)*2.,v.y*1.1);float h=-1.;for(int i=0;i<5;i++){float f=float(i),s=h2(vec2(f,seed)),x=(f-2.)*.34*(.6+t*.8),r=(.16+.15*s)*(1.+t*.5)*(1.-t*t);h=max(h,r-length((p-vec2(x,r*.7+t*.22*s))*vec2(1.,1.15))+.05*(ns(p*9.+f)-.5));}h-=smoothstep(.4,1.,t)*.3*ns(p*6.+seed);h=min(h*1.6,.52);gl_FragColor=paint(h,p*12.);`,
  // a long comet of flame streaming behind something thrown
  comet: `vec2 p=vec2(v.x,(v.y-.5)*2.);float n=fb(vec2(p.x*5.+time*7.,p.y*2.2+seed)),m=ns(vec2(p.x*11.+time*11.,p.y*5.));float w=.92*pow(p.x,.72)*sqrt(max(0.,1.-pow(max(0.,p.x-.80)/.20,2.)));float h=(w-abs(p.y))*.85+(n-.5)*.75*(1.-p.x*.7)+(m-.5)*.22;h*=min(1.,t*6.);h-=smoothstep(.0,.14,.14-p.x)*.5;gl_FragColor=paint(h,vec2(p.y*18.,p.x*4.));`,
};
const set3 = (c: string) => new THREE.Color(c);
export const mat = (shape: string, pal: Pal) => new THREE.ShaderMaterial({ ...over, uniforms: { t: { value: 0 }, time: { value: 0 }, seed: { value: Math.random() * 40 }, c1: { value: set3(pal[0]) }, c2: { value: set3(pal[1]) }, c3: { value: set3(pal[2]) } }, vertexShader: VS, fragmentShader: `varying vec2 v;${PAINT}void main(){${SHAPES[shape]}}` });
interface Live { m: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; t: number; d: number; face: boolean; roll: number; grow?: [number, number]; flip: number }
const quad = new THREE.PlaneGeometry(1, 1), low = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), tube = new THREE.CylinderGeometry(1, 0.86, 1, 72, 1, true).translate(0, 0.5, 0);
export class Brush {
  root = new THREE.Group(); private live: Live[] = [];
  private add(shape: string, g: THREE.BufferGeometry, pal: Pal, x: number, y: number, z: number, d: number, o: Partial<Live> = {}) { const m = new THREE.Mesh(g, mat(shape, pal)); m.position.set(x, y, z); m.renderOrder = 22; m.frustumCulled = false; this.root.add(m); const l: Live = { m, t: 0, d, face: true, roll: 0, flip: 1, ...o }; this.live.push(l); return m; }
  burst(x: number, y: number, pal: Pal, size: number, d = 0.36) { this.add('burst', quad, pal, x, y, 0.5, d, { roll: Math.random() * 6 }).scale.setScalar(size); }
  crescent(x: number, y: number, pal: Pal, size: number, dir: number, roll = 0, d = 0.34) { this.add('crescent', quad, pal, x, y, 0.42, d, { roll, flip: dir }).scale.set(size, size, 1); }
  dust(x: number, pal: Pal, w: number, d = 0.55) { this.add('dust', low, pal, x, 0.0, 0.55, d).scale.set(w, w * 0.5, 1); }
  wall(x: number, pal: Pal, r0: number, r1: number, h: number, d: number) { this.add('wall', tube, pal, x, 0, 0, d, { face: false, grow: [r0, r1] }).scale.set(r0, h, r0); }
  update(dt: number, q: THREE.Quaternion) {
    for (const l of [...this.live]) { l.t += dt; const u = Math.min(1, l.t / l.d); l.m.material.uniforms.t.value = u; l.m.material.uniforms.time.value += dt; if (l.face) { l.m.quaternion.copy(q); l.m.rotateZ(l.roll); if (l.flip < 0) l.m.scale.x = -Math.abs(l.m.scale.x); } if (l.grow) { const r = l.grow[0] + (l.grow[1] - l.grow[0]) * (1 - (1 - u) ** 2.4); l.m.scale.x = l.m.scale.z = r; } if (u >= 1) { this.root.remove(l.m); l.m.material.dispose(); this.live.splice(this.live.indexOf(l), 1); } }
  }
}
/** the stroke a fist or a foot leaves behind it */
export class Stroke {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private pts: { p: THREE.Vector3; n: THREE.Vector3; on: number }[] = []; private S = 4; private N = 10; private pos: Float32Array; private uv: Float32Array;
  constructor() {
    const n = (this.N - 1) * this.S + 1, g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 6); this.uv = new Float32Array(n * 6); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('st', new THREE.BufferAttribute(this.uv, 3)); const idx: number[] = []; for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx);
    const m = mat('burst', INKS.jade); m.vertexShader = 'attribute vec3 st;varying vec3 s;void main(){s=st;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}'; m.fragmentShader = `varying vec3 s;${PAINT}void main(){float n=fb(vec2(s.x*3.2-time*1.5,s.y*2.+seed)),b=ns(vec2(s.x*26.,s.y*3.));float tg=pow(abs(fract(s.x*3.4+n*.9+s.y*.25)-.5)*2.,1.6),w=smoothstep(0.,.14,s.x)*pow(1.-s.x,.9)*(s.y>0.?.34+.62*tg:.34);float h=(w-abs(s.y))*.85+(b-.5)*.16*s.x-(1.-s.z)*.9-step(.96,s.x);gl_FragColor=paint(h,vec2(s.y*24.,s.x*2.));}`;
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 18;
  }
  color(p: Pal) { const u = this.mesh.material.uniforms; u.c1.value.set(p[0]); u.c2.value.set(p[1]); u.c3.value.set(p[2]); }
  push(p: THREE.Vector3, n: THREE.Vector3, on: number, dt: number) {
    this.pts.unshift({ p: p.clone(), n: n.clone(), on }); this.pts.length = Math.min(this.pts.length, this.N); const P = (i: number) => this.pts[Math.max(0, Math.min(this.pts.length - 1, i))]; this.mesh.material.uniforms.time.value += dt; let any = 0; const a = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0, k = 0; i < this.N - 1; i++) for (let j = 0; j < (i === this.N - 2 ? this.S + 1 : this.S); j++, k++) { const u = j / this.S, [p0, p1, p2, p3] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; const c = (f: 'x' | 'y' | 'z') => 0.5 * (2 * p1.p[f] + (p2.p[f] - p0.p[f]) * u + (2 * p0.p[f] - 5 * p1.p[f] + 4 * p2.p[f] - p3.p[f]) * u * u + (3 * p1.p[f] - p0.p[f] - 3 * p2.p[f] + p3.p[f]) * u ** 3); a.set(c('x'), c('y'), c('z')); q.copy(p1.n).lerp(p2.n, u); const t = (i + u) / (this.N - 1), o = p1.on + (p2.on - p1.on) * u; any = Math.max(any, o); this.pos.set([a.x + q.x, a.y + q.y, a.z + q.z, a.x - q.x, a.y - q.y, a.z - q.z], k * 6); this.uv.set([t, 1, o, t, -1, o], k * 6); }
    this.mesh.visible = any > 0.02; this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.st.needsUpdate = true;
  }
}
