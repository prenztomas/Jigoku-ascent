// What the enhanced forms look like while they fight: the light on their moves, the green spirit that charges with Lord Reiki, and Fujin's hurricane.
import * as THREE from 'three';
import type { Ev, Fighter, Shot } from '../../engine/sim';
import { STORM, type FormId } from '../../engine/forms';
import { Glow, EMBER, SPLINTER, STAR } from '../glow';
import { NOISE } from '../brush';
import { light } from '../edge';
import { Ghost } from '../ghost';
import { MOVE_POSES, P, track, type Key } from '../poses';
import { ASTANCE } from '../agario-poses';
import type { Pose, PartialPose } from '../poser';
import { LIGHT, SPIRIT, DEMON, SILVER, MOON } from './paint';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), FLAT = new THREE.Euler(-Math.PI / 2, 0, 0), across = (d: number) => new THREE.Euler(0, d * 1.12, 0);
// ---------- the new moves, as poses
const T = (total: number, ...k: Key[]): Key[] => [[0, P({})], ...k, [total, P({}), 'out']], Q = (o: PartialPose): Pose => ({ ...ASTANCE, ...o });
const coil: PartialPose = { yaw: 1.3, cy: 0.4, lean: 0.34, hy: 0.62, rx: -0.42, ry: 1.02, rz: 0.36, lx: 0.46, ly: 1.12, lz: 0.02, fx: 0.46, fz: -0.14, gx: -0.56, gy: 0.05, gp: 0.8, gz: 0.18, np: -0.1 }, rush: PartialPose = { yaw: -0.55, cy: -0.45, lean: 0.62, cp: 0.12, hx: 0.24, hy: 0.70, rx: 1.02, ry: 1.18, rz: -0.02, re: 0.3, lx: -0.34, ly: 1.02, lz: -0.40, fx: 0.62, fy: 0.05, gx: -0.72, gy: 0.22, gp: 1.25, np: -0.45 };
Object.assign(MOVE_POSES, {
  zR1: T(46, [12, P(coil), 'out'], [15, P(rush), 'snap'], [31, P({ ...rush, gx: -0.66, gy: 0.30 })], [38, P({ yaw: 0.3, lean: 0.24, hy: 0.66, fx: 0.5, gx: -0.46, gp: 0.5, rx: 0.5, ry: 1.0, rz: 0.2, lx: 0.1, ly: 1.0, lz: -0.34 }), 'out']),
  zR2: T(48, [7, P({ yaw: 2.6, cy: 0.5, lean: 0.12, hy: 0.80, lift: 0.10, gx: 0.05, gy: 0.40, gz: 0.2, lx: 0.2, ly: 1.2, rx: 0.1, ry: 1.2 }), 'out'], [14, P({ yaw: 4.6, cy: 0.1, lean: -0.30, hy: 0.96, lift: 0.26, gx: 0.20, gy: 0.90, gz: 0.25, fx: 0.02, fy: 0.22, fp: 0.7 })], [18, P({ yaw: 5.6, cy: 0.25, lean: -0.46, roll: -0.15, hy: 0.98, lift: 0.30, gx: 1.02, gy: 1.32, gz: 0, gp: -0.6, fx: 0.0, fy: 0.24, fp: 0.8, lx: 0.1, ly: 1.24, lz: -0.3, rx: -0.45, ry: 1.12, rz: 0.4 }), 'snap'], [26, P({ yaw: 5.9, cy: 0.25, lean: -0.36, hy: 0.94, lift: 0.18, gx: 0.90, gy: 1.10, gz: 0.05, gp: -0.4, fx: 0.0, fy: 0.12, fp: 0.6, lx: 0.1, ly: 1.2, lz: -0.3, rx: -0.4, ry: 1.1, rz: 0.4 })], [40, P({ yaw: 6.98, hy: 0.76 })]).map(([f, p, e], i, l) => i === l.length - 1 ? [f, { ...p, yaw: p.yaw + Math.PI * 2 }, e] as Key : [f, p, e] as Key),
  zK1: T(40, [3, P({ yaw: 0, cy: 0, hy: 0.68, lean: 0.3, cp: 0.35, lx: 0.24, ly: 1.1, lz: -0.10, rx: 0.24, ry: 1.1, rz: 0.10, np: 0.3, fz: -0.3, gz: 0.3 })], [7, P({ yaw: 0, cy: 0, hy: 0.80, lean: -0.18, cp: -0.35, np: -0.45, lx: -0.05, ly: 1.14, lz: -0.74, rx: -0.05, ry: 1.14, rz: 0.74, fz: -0.36, gz: 0.36 }), 'snap'], [24, P({ yaw: 0, cy: 0, hy: 0.80, lean: -0.16, cp: -0.30, np: -0.4, lx: -0.04, ly: 1.16, lz: -0.72, rx: -0.04, ry: 1.16, rz: 0.72, fz: -0.36, gz: 0.36 })]),
  zF2: [[0, Q({})], [4, Q({ yaw: 1.4, hy: 0.62, lean: 0.4, rx: -0.45, ry: 0.98, rz: 0.36, bx: -0.95, by: 0.0, bz: 0.3 }), 'out'], [9, Q({ yaw: 0.2, hy: 0.66, lean: 0.55, hx: 0.2, rx: 0.2, ry: 1.0, rz: 0.5, bx: 0.1, by: 0.0, bz: 1.0, fx: 0.5, gx: -0.6, gp: 1.0, turn: 3.2 }), 'snap'], [15, Q({ yaw: 0.2, hy: 0.70, lean: 0.3, hx: 0.1, rx: 0.5, ry: 1.2, rz: 0.5, bx: 0.7, by: 0.1, bz: 0.7, fx: 0.4, gx: -0.5, gp: 0.8, turn: 6.283 })], [24, Q({ yaw: -0.2, hy: 0.72, lean: 0.1, rx: 0.1, ry: 1.0, rz: 0.62, bx: -0.3, by: 0.1, bz: 0.95, lx: 0.4, ly: 1.36, lz: -0.3, turn: 6.283 }), 'out'], [40, Q({ turn: 6.283 }), 'out']] } satisfies Record<string, Key[]>);
/** Fujin rides his cloud whatever he does: he stands on it with loose knees, and leans with it when it carries him */
export function floats(p: Pose, st: string, t: number, going: number): Pose {
  if (st === 'move' || ['air', 'splat', 'down', 'getup', 'hit', 'crush'].includes(st)) return p; const b = Math.sin(t * 1.9), g = Math.min(1, Math.abs(going)) * Math.sign(going);
  if (st === 'walk' || st === 'idle' || st === 'dash' || st === 'bdash') return { ...p, hy: 0.80 + 0.012 * b, lean: p.lean * 0.3 + 0.24 * g, fx: 0.27, fy: 0, fz: -0.12, fp: 0, gx: -0.27, gy: 0, gz: 0.15, gp: 0, lx: 0.26 - 0.1 * g, ly: 1.12 + 0.02 * b, lz: -0.40, spin: 0 }; return p;
}
/** how high the cloud carries him */ export const LIFT = 0.27;
// ---------- the hurricane
const FUNNEL = `varying vec2 v;varying vec3 n;uniform float t,o,side;${NOISE}
// one set of brush strokes winding up the funnel: how many turns, how fast, how wide. x the stroke, y the ink around it
vec2 wound(float a,float y,float turns,float sp,float w,float sd){float q=y*turns-a/3.14159+t*sp;float n0=ns(vec2(cos(a+sd)*2.+q*.6,sin(a+sd)*2.+sd)),n1=ns(vec2(cos(a)*7.+sd,sin(a)*7.+q*3.));float d=abs(fract(q+(n0-.5)*.55)-.5)*2.,wd=w*smoothstep(.28,.62,n0*.7+n1*.45),aa=fwidth(q)*2.+.01;return vec2(smoothstep(wd+aa,wd-aa,d)*step(.01,wd),smoothstep(wd+.13+aa,wd+.05,d)*step(.02,wd));}
void main(){float a=v.x*6.2832,y=v.y;vec2 A=wound(a,y,4.6,1.7,.46,1.),B=wound(a,y,11.,2.6,.34,6.),D=wound(a,y,21.,3.4,.26,3.);
  float fade=smoothstep(0.,.05,y)*smoothstep(1.,.80,y+.14*ns(vec2(a*2.,t*2.))),white=max(A.x,max(B.x*.85,D.x*.6)),ink=max(A.y,B.y*.7)*(1.-white),haze=.10+.10*ns(vec2(cos(a)*3.,y*6.-t*2.));
  vec3 c=mix(vec3(.55,.62,.72),vec3(1.05,1.12,1.2),A.x*.7+B.x*.4)*side;float al=max(max(white*.80,ink*.55),haze)*o*fade;if(al<.01)discard;gl_FragColor=vec4((c*white*.85+vec3(.03,.04,.06)*ink+vec3(.42,.48,.56)*haze*(1.-white))*o*fade,al);}`;
class Hurricane {
  g = new THREE.Group(); private m: THREE.ShaderMaterial[] = [];
  constructor() { const pts = Array.from({ length: 13 }, (_, i) => { const y = i / 12; return new THREE.Vector2(0.16 + 0.74 * y ** 1.5 + 0.12 * Math.exp(-y * 14), y * 2.7); }), geo = new THREE.LatheGeometry(pts, 40);
    for (const side of [THREE.BackSide, THREE.FrontSide]) for (const k of [1, 0.66]) { const m = new THREE.ShaderMaterial({ ...light, side, uniforms: { t: { value: 0 }, o: { value: 0 }, side: { value: side === THREE.BackSide ? 0.62 : 1 } }, vertexShader: 'varying vec2 v;varying vec3 n;void main(){v=uv;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: FUNNEL }), q = new THREE.Mesh(geo, m); q.scale.set(k, 1, k); q.renderOrder = side === THREE.BackSide ? 11 : 18; q.frustumCulled = false; this.m.push(m); this.g.add(q); } this.g.visible = false; }
  set(x: number, z: number, o: number, t: number) { this.g.visible = o > 0.01; if (!this.g.visible) return; this.g.position.set(x, 0, z); this.g.scale.set(0.5 + 0.5 * o, 0.3 + 0.7 * o, 0.5 + 0.5 * o); this.m.forEach((m, i) => { m.uniforms.t.value = t * (i % 2 ? -0.7 : 1) + i; m.uniforms.o.value = o; }); }
}
export interface Told { who: Fighter; foe: THREE.Vector3; x: number; y: number; dir: number; hand: (n: number) => THREE.Vector3 }
export class FormFight {
  root = new THREE.Group(); glow = new Glow(); private spirit: Ghost; private wind = new Hurricane(); private clock = 0; private beat = 0; private rush = 0; private pose = 'zR1'; private at = 0;
  constructor(model: ConstructorParameters<typeof Ghost>[0]) { this.spirit = new Ghost(model); this.spirit.u.cA.value.set('#38ffb0'); this.spirit.u.cB.value.set('#0b6a4a'); this.root.add(this.glow.root, this.wind.g, this.spirit.c.group); }
  /** the pictures for what only a form does */
  event(e: Ev, q: Told) {
    const { x, y, dir } = q, g = this.glow; switch (e.type) {
      case 'charge': this.rush = 0.7; this.pose = 'zR1'; this.at = 14; for (const n of [0, 1, 2]) g.ring(SPIRIT, V(x + dir * n * 0.5, 1.1, 0), 2.6 - n * 0.5, across(dir), { d: 0.42, wait: n * 0.05 }); g.burst(SPIRIT, V(x + dir * 0.4, 1.15, 0.2), 3.6, dir > 0 ? 0 : Math.PI, 0.8, { d: 0.42, rays: 21 }); for (let n = 0; n < 7; n++) g.line(SPIRIT, V(x + dir * (0.8 + (n % 3) * 0.5), 0.4 + n * 0.24, 0.3 - (n % 3) * 0.3), 3.8 - (n % 3) * 0.8, 0, { w: n % 2 ? 0.1 : 0.26, d: 0.4, wait: (n % 3) * 0.02 }); g.spray(SPIRIT, EMBER, V(x, 0.8, 0), 40, V(dir, 0.3, 0), 6, 0.6, { room: 0.8, life: 1, size: 0.022 }); break;
      case 'kick': this.rush = 0.55; this.pose = 'zR2'; this.at = 14; g.arc(SPIRIT, V(x + dir * 0.2, 1.15, 0), 1.7, new THREE.Euler(-1.15, dir > 0 ? 0 : Math.PI, 0.1, 'YXZ'), 0, { back: dir < 0, span: 4.4, fat: 0.42, d: 0.44, fire: true }); g.arc(SPIRIT, V(x + dir * 0.2, 1.25, 0), 2.1, new THREE.Euler(-1.05, dir > 0 ? 0 : Math.PI, 0.1, 'YXZ'), 0.2, { back: dir < 0, span: 3.4, fat: 0.10, d: 0.5, wait: 0.04 }); g.ring(SPIRIT, V(x, 0.04, 0), 5, FLAT, { d: 0.6 }); g.pillar(SPIRIT, V(x, 0, 0), 0.4, 0.8, 2.2, { d: 0.6, thick: 0.4 }); g.spray(SPIRIT, STAR, V(x, 0.8, 0), 34, UP, 3.4, 0.8, { room: 0.8, life: 1.3, size: 0.026 }); break;
      case 'storm': for (const n of [0, 1, 2]) g.ring(SILVER, V(x, 0.05, 0), 3.4 - n * 0.8, FLAT, { d: 0.5, wait: n * 0.05 }); g.spray(SILVER, SPLINTER, V(x, 0.6, 0), 40, UP, 6, 1, { room: 0.8, size: 0.014 }); break;
      case 'tick': g.glint(SILVER, V(x, y, 0.3), 0.9, 0.16); g.arc(SILVER, V(x, y, 0), 0.7, new THREE.Euler(-1.2, this.clock * 5, 0.2, 'YXZ'), 0, { span: 4, fat: 0.14, d: 0.26 }); break;
      case 'formed': { const id = e.move as FormId, p = LIGHT[id]; g.pillar(p, V(x, 0, 0), 0.4, id === 'kaima' ? 2.4 : 1.5, 2.6, { d: 0.8, thick: 0.5 }); for (const n of [0, 1]) g.ring(p, V(x, 0.05, 0), 6 - n * 2.2, FLAT, { d: 0.7, wait: n * 0.08 }); g.burst(p, V(x, 1.15, -0.4), 5, Math.PI / 2, id === 'kaima' || id === 'reiki' ? 1 : 0, { d: 0.5, rays: 23 }); g.spray(p, id === 'kaima' ? EMBER : STAR, V(x, 0.8, 0), 60, UP, 4.4, 1, { room: 0.8, life: 1.6, size: 0.028 }); break; }
    }
  }
  /** every frame. me: the player, if he wears a form. scale and side: how the picture shows him */
  update(dt: number, eye: THREE.Quaternion, me: Fighter | null, shots: Shot[], frozen: boolean, at: THREE.Vector3) {
    this.clock += dt; const g = this.glow; this.rush = Math.max(0, this.rush - (frozen ? dt * 0.25 : dt)); const c = this.spirit.c, u = this.spirit.u, want = this.rush > 0 && me?.form === 'reiki' ? Math.min(1, this.rush * 5) : 0; u.o.value += (want - u.o.value) * (1 - Math.exp(-dt * 16)); u.t.value = this.clock; c.group.visible = u.o.value > 0.02;
    if (c.group.visible && me) { this.at += frozen ? dt * 15 : dt * 60; c.group.scale.set(me.face * 1.75, 1.75, 1.75); c.group.position.set(at.x + me.face * 0.35, at.y - 0.22, at.z - 0.55); c.apply(track(MOVE_POSES[this.pose], Math.max(this.at, 14)), 0, 0, dt, 2); }
    { const b = shots.find(q => q.wind === 'storm'), o = b ? Math.min(1, b.t / 14) * Math.min(1, (STORM.time - b.t) / 20) : 0; this.wind.set(b ? b.x / 100 : 0, b ? (b.z ?? 0) / 100 : 0, o, this.clock); if (b && !frozen && Math.random() < dt * 14) g.arc(SILVER, V(b.x / 100, 0.3 + Math.random() * 1.9, (b.z ?? 0) / 100), 0.9 + Math.random() * 0.4, new THREE.Euler(-1.35, this.clock * 4, 0.1, 'YXZ'), 0, { span: 4.4, fat: 0.1, d: 0.4, spin: 9, grow: 0.3 }); }
    if (me?.form && dt > 0 && !frozen && (this.beat -= dt) < 0) { const p = LIGHT[me.form], id = me.form, j = () => (Math.random() - 0.5), fast = me.haste > 0; this.beat = fast ? 0.05 : id === 'guardian' ? 0.28 : 0.13;
      if (id === 'kaima') { g.spray(DEMON, EMBER, V(at.x + j() * 0.7, at.y + 0.1, at.z + j() * 0.5), 1 + Math.round(2 * me.reiki / 1000), UP, 1.7, 0.3, { life: 1, size: 0.016 }); if (Math.random() < 0.10 + 0.25 * me.reiki / 1000) g.zap(DEMON, V(at.x + j() * 0.7, at.y + 0.5 + Math.random(), at.z + 0.3), 0.8, Math.random() * 3, { d: 0.16 }); }
      else if (id === 'fujin') { if (Math.random() < 0.5) g.line(SILVER, V(at.x + j() * 1.2, at.y + 0.2 + Math.random() * 1.5, at.z + 0.3), 0.9, 0.04, { w: 0.05, d: 0.22 }); }
      else g.spray(id === 'astral' ? MOON : p, STAR, V(at.x + j() * 0.9, at.y + 0.1 + Math.random() * 0.6, at.z + j() * 0.6), 1, UP, 0.9, 0.3, { life: 1.4, size: 0.017 }); if (fast) { g.line(SPIRIT, V(at.x - me.face * 0.5, at.y + 0.3 + Math.random() * 1.2, at.z + 0.2), 1.4, 0, { w: 0.08, d: 0.22 }); } }
    g.update(dt, eye);
  }
  clear() { this.rush = 0; this.spirit.u.o.value = 0; this.spirit.c.group.visible = this.wind.g.visible = false; }
}
/** the colour of the mark on the ground, of his flashes and of his papers */
export const HUE: Record<FormId, string> = { reiki: '#3dffb0', kaima: '#ff2446', guardian: '#ffd060', fujin: '#eef6ff', astral: '#a8bcff' };
