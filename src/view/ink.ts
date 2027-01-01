// Ink under the light: the brush half of the look every fighter shares. A fighter's light (edge.ts, bloom.ts, glow.ts) gets a `Well`, and from then on its big sweeps,
// lines and hits each lay down a dry black stroke of their own first. The ink stands out a little past the light and stays a moment longer, so the light flashes
// and the brush mark is what you remember. For a new fighter: `edges.ink = ink.well(INKS.yours, () => STYLE[n] === 'inked')`, and nothing else.
import * as THREE from 'three';
import { NOISE, over, PAINT, SHAPES, type Pal } from './brush';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
/** stays in the dark tones of the palette: black at the rim, then its deep colour, with a little of the middle one */
const MARK = PAINT + 'vec4 mark(float h,vec2 g){return paint(min(h,.205),g);}';
const FORMS = {
  // a sweep on the same tipped disc as the light's, a little outside it, splitting into bristles toward the tail
  arc: `vec2 p=(v-.5)*2.;float r=length(p),u=atan(p.y,p.x)/span+.5,head=1.-pow(1.-min(1.,t*5.),3.),tail=smoothstep(.30,1.,t)*.92,x=(u-tail)/max(.02,head-tail);if(x<=0.||x>=1.)discard;
    float w=pow(x,.75)*pow(1.-x,.40)*1.7,D=(fat*.95+.045)*w,n=ns(vec2(u*span*1.3+seed,r*44.)),m=ns(vec2(u*span*3.1+seed*2.,r*105.)),dry=n*.6+m*.4,c=r-(.985-D*.5)+(ns(vec2(u*span*2.+seed,3.))-.5)*.018;
    float h=(D*.5-abs(c))*3.4-max(0.,dry-.30)*(.10+.75*smoothstep(.75,.0,x)+t*.55);if(r>.995)discard;gl_FragColor=mark(h,vec2(r*50.,u*span*1.6));`,
  // one straight pull of the brush, loaded in the middle and dry at both ends
  line: `float x=v.x,y=(v.y-.5)*2.,head=min(1.,t*8.),q=x/max(head,.01);if(q>=1.)discard;float lens=pow(1.-abs(2.*q-1.),.55),n=ns(vec2(x*5.+seed,y*11.)),m=ns(vec2(x*11.+seed*2.,y*27.)),dry=n*.6+m*.4,e=(ns(vec2(x*7.+seed,1.))-.5)*.16;
    float h=(.70*lens-abs(y+e))*.62-max(0.,dry-.34)*(.12+.8*(1.-lens)+t*1.1)-smoothstep(.45,1.,t)*.35;gl_FragColor=mark(h,vec2(y*16.,x*2.));`,
  // the inked splash of the first fighters, without its bright middle
  splash: SHAPES.burst.replace('paint(', 'mark('),
};
type Name = keyof typeof FORMS; const COUNT: Record<Name, number> = { arc: 9, line: 9, splash: 6 };
interface Live { k: Name; m: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; t: number; d: number; wait: number; bill: number | null; spin: number; grow: number; size: number }
interface Look { d?: number; wait?: number } const quad = new THREE.PlaneGeometry(1, 1);
export class Ink {
  root = new THREE.Group(); private live: Live[] = []; private pool = {} as Record<Name, Live['m'][]>;
  constructor() {
    for (const k of Object.keys(FORMS) as Name[]) this.pool[k] = Array.from({ length: COUNT[k] }, () => { const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ ...over, uniforms: { t: { value: 0 }, time: { value: 0 }, seed: { value: 0 }, span: { value: 3 }, fat: { value: 0.3 }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() } }, vertexShader: VS, fragmentShader: `varying vec2 v;uniform float span,fat;${MARK}void main(){${FORMS[k]}}` })); m.visible = m.frustumCulled = false; m.renderOrder = 17; this.root.add(m); return m; });
  }
  add(k: Name, pal: Pal, at: THREE.Vector3, size: number, d: number, wait = 0): Live | null { const m = this.pool[k].pop(); if (!m) return null; const u = m.material.uniforms; u.c1.value.set(pal[0]); u.c2.value.set(pal[1]); u.c3.value.set(pal[2]); u.seed.value = Math.random() * 40; u.t.value = 0; m.visible = false; m.rotation.set(0, 0, 0); m.position.copy(at); m.scale.set(size, size, 1); const l: Live = { k, m, t: 0, d, wait, bill: null, spin: 0, grow: 0, size }; this.live.push(l); return l; }
  /** a supply of ink in one fighter's colours. on: whether it flows just now */
  well(pal: Pal, on: () => boolean) { return new Well(this, pal, on); }
  update(dt: number, cam: THREE.Quaternion) {
    for (const l of [...this.live]) { if (l.wait > 0) { l.wait -= dt; if (l.wait > 0) continue; } const m = l.m, k = Math.min(1, (l.t += dt) / l.d); m.visible = true; m.material.uniforms.t.value = k; if (l.bill !== null) { m.quaternion.copy(cam); m.rotateZ(l.bill); } else { m.scale.setScalar(l.size * (1 + l.grow * k)); if (l.spin) m.rotateZ(l.spin * dt); } if (k >= 1) { m.visible = false; this.live.splice(this.live.indexOf(l), 1); this.pool[l.k].push(m); } }
  }
}
/** the calls match those of the lights, and anything too small or thin to carry ink is left as light alone */
export class Well {
  constructor(private ink: Ink, private pal: Pal, private on: () => boolean) {}
  arc(at: THREE.Vector3, r: number, turn: THREE.Euler, roll = 0, o: Look & { back?: boolean; span?: number; fat?: number; spin?: number; grow?: number } = {}) { if (!this.on() || (o.fat ?? 0.3) < 0.16) return; const l = this.ink.add('arc', this.pal, at, r * 2.1, (o.d ?? 0.3) * 1.35, o.wait); if (!l) return; const u = l.m.material.uniforms; u.span.value = o.span ?? 3; u.fat.value = Math.min(0.34, o.fat ?? 0.3); l.m.setRotationFromEuler(turn); l.m.rotateZ(roll); if (o.back) l.m.rotateX(Math.PI); l.spin = o.spin ?? 0; l.grow = o.grow ?? 0.06; }
  line(at: THREE.Vector3, len: number, angle: number, o: Look & { w?: number } = {}) { if (!this.on() || (o.w ?? 0.34) < 0.24) return; const l = this.ink.add('line', this.pal, at, len, (o.d ?? 0.26) * 1.5, o.wait); if (l) { l.bill = angle; l.m.scale.set(len * 0.92, (o.w ?? 0.34) * 1.15, 1); } }
  /** ink thrown out from where a blow lands */
  splash(at: THREE.Vector3, size: number, angle = 0, o: Look = {}) { if (!this.on()) return; const l = this.ink.add('splash', this.pal, at, size, o.d ?? 0.4, o.wait); if (l) l.bill = angle; }
}
