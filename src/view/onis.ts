// The three hellspawn guards of Circle 1, each with a body of their own on the fighters' skeleton: Inspector Genba and his iron club, Dobu and the paper door he won't put down, Hibachi and her pan of burning chestnuts.
import * as THREE from 'three';
import { MOVES } from '../engine/moves';
import type { Fighter } from '../engine/sim';
import type { FoeKind } from '../story/souls';
import { Land } from '../world/land';
import { Character, DOBU, GENBA, HIBACHI, unpack } from './character';
import { oniFace, SHAPE, type Mood } from './faces';
import { Kit } from './kit';
import { Plant } from './plant';
import type { PartialPose, Pose } from './poser';
import { STANCE } from './poses';
import { BI } from './rig';

export type Guard = 'inspector' | 'clerk' | 'cook';
export const isGuard = (k: FoeKind): k is Guard => k === 'inspector' || k === 'clerk' || k === 'cook';
/** what they carry points along its own +y. h: where the main hand is. a: how far it tips forward, 0 upright. y: which way it points, seen from above. r: turned about its own length. two: 1 when the other hand holds it as well */
export interface Hold { h: [number, number, number]; a: number; y?: number; r?: number; two?: number; body?: PartialPose }
interface Now { h: THREE.Vector3; a: number; y: number; r: number; two: number; body: PartialPose }
export interface Way { who: number; /** how much bigger than a man */ k: number; rim: string; /** the hand that holds it, and how the second hand sits on it, in its own space. The door is held by its two sides */ hand: 'l' | 'r'; second: [number, number, number]; first: [number, number, number]; feet: PartialPose; guard: Hold; swings: Record<string, [number, Hold][]>; thing: () => THREE.Group[] }
export const FEET: PartialPose = { fx: 0.30, fz: -0.18, gx: -0.28, gz: 0.19, fy: 0, gy: 0, fp: 0, gp: 0, hx: -0.02, hy: 0.87, hz: 0, yaw: 0.34, cy: 0, cp: 0.10, cr: 0, ny: 0.04, np: 0.04, nr: 0, lean: 0.05, roll: 0, spin: 0, turn: 0, lift: 0, free: 0, le: 0.55, re: 0.55, lx: 0.42, ly: 1.18, lz: -0.20, rx: 0.40, ry: 1.16, rz: 0.22 };
export const kit = (f: (k: Kit) => void) => { const k = new Kit(new Land([-2, 2], [-2, 2])); k.hard = k.crooked = false; f(k); return k.done(); }, IRON = '#5b5866', DARK = '#34313c', cone = (r: number, h: number) => new THREE.ConeGeometry(r, h, 7);

/** a kanabo: eight sides of cast iron, studs in rings, a grip bound in leather and a ring at the end */
const club = () => [kit(k => {
  k.add(new THREE.CylinderGeometry(0.082, 0.040, 0.86, 8), IRON, 0, 0.56, 0, { skin: 'iron' }); k.add(new THREE.CylinderGeometry(0.066, 0.086, 0.05, 8), DARK, 0, 1.01, 0, { skin: 'iron' }); k.add(cone(0.034, 0.10), DARK, 0, 1.08, 0, { skin: 'iron' });
  for (const y of [0.30, 0.52, 0.76, 0.97]) { const r = 0.046 + (y - 0.13) * 0.048; k.add(new THREE.CylinderGeometry(r + 0.012, r + 0.010, 0.032, 16), DARK, 0, y, 0, { skin: 'iron' }); }
  for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) { const a = (i + (j % 2) * 0.5) / 8 * Math.PI * 2, y = 0.385 + j * 0.128 + (j > 0 ? 0.02 : 0), r = 0.044 + (y - 0.13) * 0.048; k.add(cone(0.019, 0.060).rotateZ(-Math.PI / 2).translate(r + 0.022, 0, 0).rotateY(a), '#8d8794', 0, y, 0, { skin: 'iron' }); }
  k.add(new THREE.CylinderGeometry(0.030, 0.030, 0.46, 10), '#4a2a1e', 0, -0.08, 0, { skin: 'planks' }); for (let i = 0; i < 11; i++) k.add(new THREE.TorusGeometry(0.0315, 0.0085, 5, 12), i % 2 ? '#5c3524' : '#3c2018', 0, -0.28 + i * 0.040, 0, { rx: Math.PI / 2 + 0.22 });
  k.add(new THREE.CylinderGeometry(0.040, 0.040, 0.035, 10), DARK, 0, -0.32, 0, { skin: 'iron' }); k.add(new THREE.TorusGeometry(0.048, 0.011, 7, 16), '#c79a3e', 0, -0.375, 0, { skin: 'iron' }); k.box(0.012, 0.20, 0.055, 0.0, -0.50, 0.012, '#8f1d26', { rx: 0.12, skin: 'cloth' });
})];
/** a sliding door off some house: a wooden lattice, paper that has been patched, and the sign of his office on it. The second piece is the paper that tears out */
const door = () => [kit(k => {
  const W = 0.98, H = 1.50, wood = '#5a3525'; for (const z of [-1, 1]) k.box(0.075, H, 0.075, 0, 0, z * (W / 2 - 0.035), wood, { skin: 'beam' }); for (const y of [-1, 1]) k.box(0.080, 0.085, W, 0, y * (H / 2 - 0.04), 0, wood, { skin: 'beam' });
  k.box(0.055, 0.30, W - 0.1, 0, -H / 2 + 0.22, 0, '#74462f', { skin: 'planks' }); for (let i = 1; i < 4; i++) k.box(0.034, H - 0.42, 0.026, 0.008, 0.15, -W / 2 + W * i / 4, wood, { skin: 'beam' }); for (let i = 1; i < 5; i++) k.box(0.034, 0.024, W - 0.1, 0.008, -0.38 + i * 0.215, 0, wood, { skin: 'beam' });
  for (const y of [-1, 1]) for (const z of [-1, 1]) k.box(0.090, 0.12, 0.12, 0, y * (H / 2 - 0.05), z * (W / 2 - 0.05), DARK, { skin: 'iron' }); k.box(0.05, 0.06, W - 0.1, -0.050, 0.16, 0, '#4a2a20', { skin: 'beam' }); k.box(0.05, 0.06, W - 0.1, -0.050, -0.36, 0, '#4a2a20', { skin: 'beam' });
  k.box(0.006, 0.42, 0.44, -0.004, 0.44, -0.23, '#e2d2ab', { skin: 'plaster' }); k.box(0.006, 0.42, 0.44, -0.004, -0.10, 0.23, '#d8c59a', { skin: 'plaster' });
}), kit(k => { k.box(0.006, 0.42, 0.44, -0.004, 0.44, 0.23, '#eadcb8', { skin: 'plaster' }); k.box(0.006, 0.42, 0.44, -0.004, -0.10, -0.23, '#e2d2ab', { skin: 'plaster' }); k.words('忘れ物', 0.17, 0.46, 0.034, 0.26, 0.02, '#8f1d26', '#f3e6c4', { ry: Math.PI / 2 }); })];
/** a cook's iron pan as wide as a cartwheel hub, with the coals in it */
const pan = () => [kit(k => {
  const up = Math.PI / 2; k.add(new THREE.CylinderGeometry(0.018, 0.024, 0.34, 9), '#4a2a1e', 0, 0.10, 0, { skin: 'planks' }); for (const y of [-0.05, 0.05, 0.15, 0.24]) k.add(new THREE.CylinderGeometry(0.026, 0.026, 0.018, 10), DARK, 0, y, 0, { skin: 'iron' }); k.add(new THREE.TorusGeometry(0.026, 0.007, 6, 14), DARK, 0, -0.09, 0, { ry: up });
  k.add(new THREE.LatheGeometry([[0, 0], [0.13, 0], [0.175, 0.03], [0.205, 0.085], [0.218, 0.088], [0.190, 0.022], [0.140, -0.016], [0, -0.018]].map(([x, y]) => new THREE.Vector2(x, y)), 28).rotateZ(up), '#4b4853', 0, 0.44, 0, { skin: 'iron' });
  for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 0.035 * Math.sqrt(i) * 1.02; k.add(new THREE.IcosahedronGeometry(0.030 - 0.0004 * i, 1).scale(1, 1.15, 1), i % 3 ? '#5a2616' : '#7a3a1c', -0.030 - 0.012 * (i % 3), 0.44 + Math.cos(a) * r, Math.sin(a) * r, { rx: i, rz: i * 2 }); }
}), kit(k => { for (let i = 0; i < 16; i++) { const a = i * 2.4 + 1, r = 0.036 * Math.sqrt(i); k.add(new THREE.IcosahedronGeometry(0.021, 0), i % 2 ? '#ff7a2c' : '#ffc04a', -0.030, 0.44 + Math.cos(a) * r, Math.sin(a) * r, { rx: i }, 'glow', 1.6); } })];

const G1: Hold = { h: [0.24, 1.17, 0.36], a: -1.02, y: 0.10, body: { lx: 0.46, ly: 1.12, lz: -0.20 } }, side = (f: number, more: PartialPose = {}): Hold => ({ h: [0.46 * Math.cos(f * 0.6) + 0.02, 1.10, -0.46 * Math.sin(f * 0.6)], a: 1.50, y: f, two: 1, body: { cy: -f * 0.36, yaw: 0.2 - f * 0.22, ny: f * 0.34, ...more } });
const G2: Hold = { h: [0.50, 0.98, 0.0], a: 0.07, y: 0.06, two: 1 }, G3: Hold = { h: [0.44, 1.10, -0.28], a: 1.46, y: 0.25, body: { rx: 0.30, ry: 1.30, rz: 0.22, hy: 0.89, fz: -0.13, gz: 0.14 } };
const WAYS: Record<Guard, Way> = {
  inspector: { who: GENBA, k: 1.48, rim: '#ffb08a', hand: 'r', first: [0, 0, 0], second: [0, -0.20, 0], feet: FEET, guard: G1, thing: club, swings: {
    // over the head with both hands, a long look, and straight down. It stays in the floor for a moment
    gS1: [[0, G1], [0.36, { h: [0.10, 1.62, 0.20], a: -0.9, two: 0.6, body: { hy: 0.80, hx: -0.08, lean: -0.06, cp: -0.06 } }], [0.70, { h: [-0.02, 1.92, 0.04], a: -1.35, two: 1, body: { hy: 0.95, hx: -0.06, lean: -0.20, cp: -0.22, np: -0.12, fx: 0.24, fy: 0.12, gx: -0.36 } }], [0.90, { h: [-0.06, 1.95, 0.04], a: -1.60, two: 1, body: { hy: 0.96, hx: -0.10, lean: -0.25, cp: -0.26, np: -0.14, fx: 0.24, fy: 0.16, gx: -0.38 } }], [1, { h: [0.62, 0.72, 0.03], a: 1.95, two: 1, body: { hy: 0.68, hx: 0.14, lean: 0.48, cp: 0.36, np: -0.30, fx: 0.52, gx: -0.46, gp: 0.6 } }], [28, { h: [0.62, 0.70, 0.03], a: 1.98, two: 1, body: { hy: 0.67, hx: 0.13, lean: 0.50, cp: 0.38, np: -0.20, fx: 0.52, gx: -0.46, gp: 0.6 } }], [58, G1]],
    // a flat swing from his right to his left, all from the hips
    gL1: [[0, G1], [0.55, side(-1.9, { hy: 0.80, hx: -0.08 })], [0.84, side(-2.25, { hy: 0.78, hx: -0.12, gp: 0 })], [1, side(-0.1, { hy: 0.78, hx: 0.08, fx: 0.44, gp: 0.5 })], [7, side(1.2, { hy: 0.79, hx: 0.10, fx: 0.44, gp: 0.6 })], [18, side(1.5, { hy: 0.82, fx: 0.42, gp: 0.4 })], [44, G1]] } },
  clerk: { who: DOBU, k: 1.44, rim: '#9ac4ff', hand: 'r', first: [-0.05, 0.16, 0.36], second: [-0.05, 0.16, -0.36], feet: { ...FEET, fz: -0.21, gz: 0.22, lean: 0.0, cp: 0.04 }, guard: G2, thing: door, swings: {
    // a shove with the whole door
    gL1: [[0, G2], [0.60, { h: [0.32, 0.98, 0], a: -0.10, two: 1, body: { hy: 0.80, hx: -0.12, lean: 0.08, gx: -0.42 } }], [0.86, { h: [0.29, 0.98, 0], a: -0.14, two: 1, body: { hy: 0.78, hx: -0.15, lean: 0.06, gx: -0.44 } }], [1, { h: [0.74, 1.06, 0], a: 0.20, two: 1, body: { hy: 0.80, hx: 0.16, lean: 0.34, cp: 0.12, np: -0.22, fx: 0.50, gx: -0.42, gp: 0.6 } }], [14, { h: [0.70, 1.04, 0], a: 0.16, two: 1, body: { hy: 0.80, hx: 0.14, lean: 0.30, fx: 0.50, gx: -0.42, gp: 0.5 } }], [44, G2]],
    // up over his head, flat, and down on yours
    gH1: [[0, G2], [0.40, { h: [0.34, 1.50, 0], a: 0.06, two: 1, body: { hy: 0.80, lean: -0.04 } }], [0.68, { h: [0.10, 1.90, 0], a: -0.95, two: 1, body: { hy: 0.94, lean: -0.18, cp: -0.16, np: -0.06, fx: 0.22, fy: 0.06, gx: -0.34 } }], [0.90, { h: [0.04, 1.93, 0], a: -1.15, two: 1, body: { hy: 0.95, lean: -0.22, cp: -0.20, np: -0.06, fx: 0.24, fy: 0.12, gx: -0.34 } }], [1, { h: [0.66, 0.72, 0], a: 1.62, two: 1, body: { hy: 0.70, hx: 0.12, lean: 0.46, cp: 0.32, np: -0.26, fx: 0.50, gx: -0.46, gp: 0.5 } }], [28, { h: [0.66, 0.70, 0], a: 1.65, two: 1, body: { hy: 0.69, hx: 0.12, lean: 0.48, cp: 0.34, np: -0.20, fx: 0.50, gx: -0.46, gp: 0.5 } }], [58, G2]],
    // below half: head down behind it, and running
    gDrush: [[0, G2], [0.5, { h: [0.30, 0.94, 0], a: -0.04, two: 1, body: { hy: 0.74, hx: -0.14, lean: 0.14, gx: -0.46 } }], [0.86, { h: [0.27, 0.92, 0], a: -0.08, two: 1, body: { hy: 0.72, hx: -0.18, lean: 0.18, gx: -0.50 } }], [1, { h: [0.56, 1.00, 0], a: 0.26, two: 1, body: { hy: 0.80, lean: 0.36, cp: 0.10, np: -0.26 } }], [30, { h: [0.56, 1.00, 0], a: 0.26, two: 1, body: { hy: 0.80, lean: 0.36, cp: 0.10, np: -0.26 } }], [40, { h: [0.52, 1.08, 0], a: -0.10, two: 1, body: { hy: 0.78, lean: -0.04, fx: 0.44 } }], [64, G2]] } },
  cook: { who: HIBACHI, k: 1.36, rim: '#ffd08a', hand: 'l', first: [0, 0, 0], second: [0, -0.02, 0], feet: { ...FEET, hy: 0.90, fz: -0.13, gz: 0.14, cp: 0.05 }, guard: G3, thing: pan, swings: {
    // the pan drops back, and everything in it goes forward
    gU1: [[0, G3], [0.45, { h: [0.16, 1.02, -0.36], a: 1.75, y: 0.9, body: { hy: 0.82, hx: -0.10, cy: 0.38, lean: -0.02, rx: 0.42, ry: 1.42, rz: 0.24 } }], [0.86, { h: [0.08, 0.96, -0.40], a: 1.90, y: 1.1, body: { hy: 0.79, hx: -0.14, cy: 0.52, lean: -0.06, rx: 0.46, ry: 1.46, rz: 0.22 } }], [1, { h: [0.60, 1.50, -0.12], a: 0.62, y: 0, body: { hy: 0.90, hx: 0.12, cy: -0.40, lean: 0.14, fx: 0.42, gp: 0.7, rx: -0.04, ry: 1.10, rz: 0.34 } }], [12, { h: [0.56, 1.62, -0.10], a: 0.30, y: -0.1, body: { hy: 0.92, hx: 0.12, cy: -0.46, lean: 0.10, fx: 0.42, gp: 0.7, rx: -0.06, ry: 1.10, rz: 0.34 } }], [40, G3]],
    // and when somebody gets too close, the flat of it
    gL1: [[0, G3], [0.6, { h: [0.00, 1.66, -0.24], a: -0.70, y: 0.3, body: { hy: 0.92, hx: -0.06, lean: -0.12, cy: 0.42, cp: -0.12, rx: 0.40, ry: 1.30, rz: 0.24 } }], [0.86, { h: [-0.05, 1.70, -0.26], a: -0.90, y: 0.3, body: { hy: 0.93, hx: -0.09, lean: -0.15, cy: 0.50, cp: -0.14, rx: 0.42, ry: 1.32, rz: 0.24 } }], [1, { h: [0.62, 1.04, -0.04], a: 1.70, y: -0.2, body: { hy: 0.78, hx: 0.12, lean: 0.30, cy: -0.40, cp: 0.20, np: -0.14, fx: 0.46, gp: 0.6, rx: -0.02, ry: 1.02, rz: 0.36 } }], [12, { h: [0.60, 0.96, -0.02], a: 1.80, y: -0.3, body: { hy: 0.77, hx: 0.12, lean: 0.32, cy: -0.46, cp: 0.22, np: -0.10, fx: 0.46, gp: 0.6, rx: -0.02, ry: 1.02, rz: 0.36 } }], [42, G3]] } },
};
const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), qa = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3(), smooth = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
const LOW = ['hx', 'hy', 'hz', 'yaw', 'lean', 'roll', 'fx', 'fy', 'fz', 'fp', 'gx', 'gy', 'gz', 'gp'] as const, HAND = { L: new THREE.Vector3(0, -0.06, -0.06), R: new THREE.Vector3(0, -0.06, 0.06) };
function between(a: Now, b: Now, k: number): Now { const body: PartialPose = {}; for (const n of Object.keys(a.body) as (keyof Pose)[]) body[n] = mix(a.body[n]!, b.body[n] ?? a.body[n]!, k); return { h: a.h.clone().lerp(b.h, k), a: mix(a.a, b.a, k), y: mix(a.y, b.y, k), r: mix(a.r, b.r, k), two: mix(a.two, b.two, k), body }; }

export class Oni {
  root = new THREE.Group(); readonly c: Character; protected thing = new THREE.Group(); private bits: THREE.Group[]; private drawn = new Map<string, THREE.Texture>(); protected clock = 0; private blink = 2; protected was: Now | null = null; protected shade: THREE.Mesh; private plant = new Plant(); private x = NaN; private torn = 0; protected said = 0;
  /** in a talk */ says = false; mood: Mood | null = null; gesture = '';
  static async load(kind: Guard) { const m = (await (kind === 'inspector' ? import('./models/genba') : kind === 'clerk' ? import('./models/dobu') : import('./models/hibachi'))).default; await unpack(m); const w = WAYS[kind]; return new Oni(kind, m, w, (o, s) => oniFace(w.who, o, s)); }
  constructor(key: string, m: ConstructorParameters<typeof Character>[1], protected w: Way, private paint: (m: Mood, shut: boolean) => THREE.Texture) {
    this.c = new Character(key, m, this.look('calm'), null, w.who); this.c.u.uRim.value.set(w.rim); this.bits = w.thing(); if (this.bits.length) this.thing.add(...this.bits); this.c.group.add(this.thing);
    const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d')!, r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(4,2,10,.66)'); r.addColorStop(0.55, 'rgba(4,2,10,.36)'); r.addColorStop(1, 'rgba(4,2,10,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); this.shade = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.35).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(k), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); this.shade.renderOrder = 2; this.root.add(this.c.group, this.shade); this.root.visible = false;
  }
  private look(m: Mood, shut = false) { const k = m + shut; let t = this.drawn.get(k); if (!t) this.drawn.set(k, t = this.paint(m, shut)); return t; }
  /** where the face is, in the world */ get head() { const v = new THREE.Vector3().setFromMatrixPosition(this.c.bone(BI.head).matrixWorld); v.y += 0.12; return v; }
  /** the far end of what they carry, in the world */ tip(v = new THREE.Vector3()) { return this.thing.localToWorld(v.set(0, this.w.who === GENBA ? 0.9 : 0.44, 0)); }
  hide() { this.root.visible = false; this.was = null; }
  /** for a portrait: nothing in front of the face */ bare(on: boolean) { this.thing.visible = !on; }
  protected open(k: Hold): Now { return { h: new THREE.Vector3(...k.h), a: k.a, y: k.y ?? 0, r: k.r ?? 0, two: k.two ?? 0, body: { ...this.w.feet, ...k.body } }; }
  private at(ks: (readonly [number, Hold])[], hit: number, t: number): Now { let i = 0; while (i < ks.length - 2 && t >= ks[i + 1][0]) i++; const [a, A] = ks[i], [b, B] = ks[i + 1], u = Math.max(0, Math.min(1, (t - a) / (b - a))); return between(this.open(A), this.open(B), Math.abs(b - hit) < 0.01 ? u ** 1.8 : smooth(u)); }
  /** the blow starts in the feet: they and the hips are a few frames ahead of the arms */
  private swing(mv: string, t: number): Now { const s = MOVES[mv].startup, ks = this.w.swings[mv].map(([f, k]) => [f <= 1 ? f * s : s + f, k] as const), n = this.at(ks, s, t), k = smooth((t - s + 16) / 12) * (1 - smooth((t - s) / 8)); if (k > 0) { const l = this.at(ks, s, t + 3.4 * k); for (const q of LOW) n.body[q] = l.body[q]; } return n; }
  private turn(n: Now, q: THREE.Quaternion) { return q.setFromAxisAngle(Y, n.y).multiply(qa.setFromAxisAngle(Z, -n.a)).multiply(qa.setFromAxisAngle(Y, n.r)); }
  /** in the fight and in talks. P: how a body falls, for when they do */
  fight(p: Fighter, P: Pose, at: THREE.Vector3, yaw: number, dt: number) {
    const w = this.w, c = this.c, first = !this.root.visible; this.clock += dt; this.root.visible = true; this.root.position.copy(at); c.group.scale.set(p.face * w.k, w.k, w.k); c.group.rotation.y = yaw; c.u.uTime.value = this.clock; c.u.uFaceL.value.set(0.5 * p.face, 0.62, 0.72).normalize(); this.shade.position.y = 0.02 - at.y;
    const t = this.clock, limp = p.st === 'air' || p.st === 'splat' || p.st === 'down' || p.st === 'getup', half = p.hp < p.max * 0.5, dx = first || Number.isNaN(this.x) ? 0 : (at.x - this.x) * p.face / w.k; this.x = at.x; c.limp = limp; c.strike = p.st === 'move'; let n: Now;
    if (p.st === 'move' && w.swings[p.mv]) {
      n = this.swing(p.mv, p.t); if (p.mv === 'gDrush' && p.t > MOVES[p.mv].startup - 4 && p.t < MOVES[p.mv].startup + 32) { const u = p.t * 0.42, b = n.body; b.fx = 0.42 * Math.sin(u); b.gx = -0.42 * Math.sin(u); b.fy = 0.17 * Math.max(0, Math.cos(u)); b.gy = 0.17 * Math.max(0, -Math.cos(u)); b.hy = b.hy! + 0.03 * Math.cos(u * 2); }
      if (this.was && p.t < 8) n = between(this.was, n, smooth(p.t / 8));
    } else {
      n = this.open(w.guard); const br = Math.sin(t * 1.6), b = n.body, sway = Math.sin(t * 0.8); n.h.y += 0.014 * br; b.hy! += 0.008 * br; b.cp! -= 0.03 * br; b.hz = 0.02 * sway; b.roll = -0.025 * sway; b.cr = 0.03 * sway; b.ly! += 0.012 * br; b.ry! += 0.012 * br; n.a += 0.03 * Math.sin(t * 1.1);
      if (p.st === 'walk') { /* heavy: the weight drops onto each step and the shoulders roll over it */ const u = p.walk / 100 / w.k * 4.9, s = Math.sin(u), q = Math.cos(u); b.fx = 0.05 + 0.27 * s; b.gx = -0.02 - 0.27 * s; b.fy = 0.11 * Math.max(0, q); b.gy = 0.11 * Math.max(0, -q); b.fp = 0.35 * Math.max(0, -s) * Math.max(0, q); b.gp = 0.35 * Math.max(0, s) * Math.max(0, -q); b.hy = 0.90 + 0.024 * Math.cos(u * 2 + 0.6); b.hz = 0.03 * q; b.roll = -0.06 * q; b.cr = 0.08 * q; b.yaw = 0.2 + 0.10 * s; b.cy = -0.16 * s; n.h.y += 0.025 * Math.cos(u * 2); n.a += 0.06 * s; }
      else if (p.st === 'hit' || p.st === 'crush' || p.st === 'block') { const k = Math.max(0, 1 - p.t / 18), kk = k * k; n.h.x -= 0.16 * k; n.a -= 0.30 * k; b.lean = 0.05 - 0.30 * kk; b.cp! -= 0.18 * kk; b.cy = 0.22 * kk; b.np = -0.24 * kk; b.hx = -0.02 - 0.12 * k; b.hy! -= 0.04 * k; if (p.st === 'crush') { b.hy = 0.74; b.np = 0.4; b.cp = 0.34; n.a += 0.5; n.h.y -= 0.2; } }
      if (this.says || this.mood) { /* talking: he stands up and uses his free hand */ this.said += ((this.says ? 1 : 0) - this.said) * (1 - Math.exp(-dt * 5)); b.hy = 0.945 + 0.006 * br; b.lean = 0; b.fx = 0.10; b.gx = -0.06; b.np = 0.10 - 0.06 * this.said * Math.sin(t * 5.1); const m = Math.sin(t * 2.6) * 0.5 + Math.sin(t * 4.1) * 0.5, s = this.said; if (w.hand === 'r') { b.lx = mix(0.20, 0.46, s); b.ly = mix(0.96, 1.26 + 0.07 * m, s); b.lz = mix(-0.42, -0.34, s); if (w.who === DOBU) { b.rx = mix(0.20, 0.50, s); b.ry = mix(0.96, 1.26 + 0.07 * m, s); b.rz = mix(0.44, 0.34, s); } } else { b.rx = mix(0.16, 0.46, s); b.ry = mix(0.98, 1.28 + 0.08 * m, s); b.rz = mix(0.40, 0.32, s); } if (w.who === HIBACHI) { n.h.set(0.14, 0.98 + 0.01 * br, -0.38); n.a = 1.30; n.y = 1.25; } const g = this.gesture; if (g === 'slump' || g === 'down') { b.np = 0.46; b.cp = 0.28; b.hy = 0.90; n.a = w.who === GENBA ? 2.6 : n.a; if (w.who === GENBA) n.h.set(0.30, 0.98, 0.36); } else if (g === 'recoil') { b.lean = -0.16; b.hx = -0.1; b.np = -0.16; } else if (g === 'laugh') { b.lean = -0.08; b.cp = -0.08; b.np = -0.18 + 0.06 * Math.sin(t * 9); } }
      if (this.was) n = between(this.was, n, 1 - Math.exp(-dt * 13));
    }
    this.was = n; const beside = w.who === DOBU && !limp && p.st !== 'move' && !!this.mood, Q = limp ? { ...P } : { ...STANCE, ...n.body } as Pose, q = this.turn(n, new THREE.Quaternion()), I = w.hand, J = I === 'l' ? 'r' : 'l';
    if (!limp) { const o = va.set(...w.first).applyQuaternion(q), g = vb.set(...w.second).applyQuaternion(q).sub(o).add(n.h); if (w.who === DOBU) { const s = va.set(...w.first).applyQuaternion(q).add(n.h); Q.rx = s.x; Q.ry = s.y; Q.rz = s.z; const e = vb.set(...w.second).applyQuaternion(q).add(n.h); Q.lx = e.x; Q.ly = e.y; Q.lz = e.z; if (beside) { Q.lx = 0.10; Q.ly = 1.36; Q.lz = -0.62; Q.rx = n.body.rx!; Q.ry = n.body.ry!; Q.rz = n.body.rz!; } } else { Q[`${I}x`] = n.h.x; Q[`${I}y`] = n.h.y; Q[`${I}z`] = n.h.z; Q[`${J}x`] = mix(Q[`${J}x`], g.x, n.two); Q[`${J}y`] = mix(Q[`${J}y`], g.y, n.two); Q[`${J}z`] = mix(Q[`${J}z`], g.z, n.two); } }
    c.apply(limp ? Q : this.plant.step(Q, dx, dt, p.st !== 'walk' && p.mv !== 'gDrush'), Math.abs(dx) > 1 ? 0 : dx, 0, dt, 0.4); this.carry(limp, n, q, P, p.st === 'down'); if (beside) { this.thing.position.set(0.02, 0.76, -0.78); this.thing.quaternion.setFromAxisAngle(Z, 0.05).multiply(qa.setFromAxisAngle(Y, Math.PI / 2 + 0.15)); }
    if (w.who === DOBU) { this.torn = half ? 1 : 0; this.bits[1].visible = !this.torn; } else if (w.who === HIBACHI) this.bits[1].visible = !limp && !(p.st === 'move' && p.mv === 'gU1' && p.t > MOVES.gU1.startup && p.t < MOVES.gU1.startup + 34);
    const talk = this.mood && SHAPE[this.mood][0] === 0 && this.says && Math.sin(t * 12) + Math.sin(t * 7.1) > 0.7, mood: Mood = limp || p.st === 'hit' || p.st === 'crush' ? 'hurt' : p.st === 'move' ? p.t < MOVES[p.mv].startup - 6 ? 'strain' : 'shout' : talk ? 'shout' : this.mood ?? (half ? 'strain' : 'focus');
    this.wear(mood, dt); this.root.updateMatrixWorld(true);
  }
  /** a face, with a blink now and then */ protected wear(mood: Mood, dt: number) { this.blink -= dt; if (this.blink < -0.1) this.blink = 2 + (this.clock * 7.3 % 1) * 3.2; this.c.express(this.look(mood, this.blink < 0 && !SHAPE[mood][0]), SHAPE[mood], 1 - Math.exp(-dt * 18)); }
  /** what they hold goes where the hands ended up, not where they were meant to be */
  private carry(limp: boolean, n: Now, q: THREE.Quaternion, P: Pose, flat: boolean) {
    const c = this.c, w = this.w; c.group.updateMatrixWorld(true); const hand = (s: 'L' | 'R') => { const b = c.bone(s === 'L' ? BI.haL : BI.haR); return b.position.clone().add(HAND[s].clone().applyQuaternion(b.quaternion)); };
    if (limp) { if (w.who === DOBU) { this.thing.position.set(P.hx + 0.34, Math.max(0.12, P.hy + 0.1), 0); this.thing.quaternion.setFromAxisAngle(Z, -P.lean * 0.6 - (flat ? 1.4 : 0.3)); } else { const h = hand(w.hand === 'l' ? 'L' : 'R'); h.y = Math.max(h.y, 0.1); this.thing.position.copy(h); this.thing.quaternion.slerp(qa.setFromAxisAngle(Y, 0.5).multiply(new THREE.Quaternion().setFromAxisAngle(Z, -1.62)), 0.2); } return; }
    if (w.who === DOBU) this.thing.position.copy(hand('L').add(hand('R')).multiplyScalar(0.5)).sub(va.set(w.first[0], w.first[1], 0).applyQuaternion(q)); else this.thing.position.copy(hand(w.hand === 'l' ? 'L' : 'R'));
    this.thing.quaternion.copy(q); if (w.who === GENBA && n.two > 0.5) { /* both hands on it: it lies along the line between them as they really are */ const a = hand('R'), d = a.clone().sub(hand('L')); if (d.length() > 0.10) this.thing.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(Y, d.normalize()), (n.two - 0.5) * 0.5); }
  }
}

