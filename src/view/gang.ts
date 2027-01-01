// The Kaimaren, each with a body of their own on the fighters' skeleton: Shizue and her long blade, the Ito twins and the two short ones they share, and the men, who only bring their fists.
import * as THREE from 'three';
import type { Fighter } from '../engine/sim';
import type { FoeKind } from '../story/souls';
import { chill } from './chill';
import { Character, geometry, ITO, KAIMAREN, SHIZUE, unpack } from './character';
import { itoFace, kaimarenFace, SHAPE, shizueFace, type Mood } from './faces';
import { FEET, kit, Oni, type Hold, type Way } from './onis';
import type { PartialPose, Pose } from './poser';
import { STANCE } from './poses';
import { BI } from './rig';

/** a sword along +y with its edge toward +x. The hand is at the origin, just under the guard */
const sword = (long: number, grip: number, wrap: string) => () => [kit(k => {
  const g = new THREE.BoxGeometry(0.030, long, 0.0075, 3, 18, 1).translate(0, long / 2, 0), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / long, x = p.getX(i), e = Math.max(0, (y - 0.93) / 0.07); /* thin at the edge, curved to the back, and a point */ p.setZ(i, p.getZ(i) * (x > 0.012 ? 0.12 : 1)); p.setX(i, x * (1 - 0.18 * y) - (0.055 * y * y) * long - (x > 0 ? 0.026 * e : 0)); } g.computeVertexNormals();
  k.add(g, '#cfd6e4', 0, 0.045, 0, {}, 'glow', 0.55); k.add(new THREE.CylinderGeometry(0.018, 0.018, 0.022, 10).scale(1, 1, 0.55), '#c79a3e', 0, 0.050, 0, { skin: 'iron' }); k.add(new THREE.CylinderGeometry(0.040, 0.040, 0.008, 20), '#b98a35', 0, 0.036, 0, { skin: 'iron' });
  k.add(new THREE.CylinderGeometry(0.0145, 0.0155, grip, 10), '#efe6d2', 0, 0.032 - grip / 2, 0, { skin: 'cloth' }); const n = Math.round(grip / 0.026); for (let i = 0; i < n; i++) for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.0165, 0.0042, 5, 12), wrap, 0, 0.018 - i * 0.026, 0, { rx: Math.PI / 2 + s * 0.42 }); k.add(new THREE.SphereGeometry(0.019, 10, 8), '#b98a35', 0, 0.030 - grip, 0, { skin: 'iron' });
})];
const sheath = (long: number, col: string, cord: string) => kit(k => { const g = new THREE.CylinderGeometry(0.023, 0.017, long, 10, 10).scale(1, 1, 0.62).translate(0, long / 2, 0), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / long; p.setX(i, p.getX(i) - 0.055 * y * y * long); } g.computeVertexNormals(); k.add(g, col, 0, 0.04, 0, { skin: 'lacquer' }); for (const y of [0.05, 0.20, 0.25]) k.add(new THREE.TorusGeometry(0.0235, 0.006, 6, 14), y > 0.1 ? cord : '#b98a35', 0, y, 0, { rx: Math.PI / 2 }); });

const LEAN: PartialPose = { ...FEET, fx: 0.27, fz: -0.12, gx: -0.25, gz: 0.13, hy: 0.915, cp: 0.05, lean: 0.03 };
// Shizue holds it in both hands, the point at your throat
const S0: Hold = { h: [0.36, 1.06, 0.05], a: 0.70, two: 1 }, flat = (f: number, more: PartialPose = {}): Hold => ({ h: [0.42 * Math.cos(f * 0.6) + 0.04, 1.20, -0.44 * Math.sin(f * 0.6)], a: 1.50, y: f, r: Math.PI / 2, two: 1, body: { cy: -f * 0.32, yaw: 0.2 - f * 0.18, ny: f * 0.30, ...more } });
const I0: Hold = { h: [0.38, 1.20, 0.12], a: 0.95, y: 0.12, body: { lx: 0.18, ly: 1.14, lz: -0.26, le: 0.4 } }, T0: Hold = { h: [0.27, 1.34, 0.12], a: 0, body: { lx: 0.42, ly: 1.36, lz: -0.10, le: 0.35, re: 0.4, cp: 0.09, np: 0.10 } };
type Man = 'shizue' | 'ito' | 'thug';
const WAYS: Record<Man, Way> = {
  shizue: { who: SHIZUE, k: 1.05, rim: '#ff9aa4', hand: 'r', first: [0, 0, 0], second: [0, -0.165, 0], feet: LEAN, guard: S0, thing: sword(0.76, 0.26, '#7d1f2a'), swings: {
    // from her right hip, flat, straight through
    gL1: [[0, S0], [0.55, flat(-1.7, { hy: 0.84, hx: -0.07 })], [0.86, flat(-2.05, { hy: 0.82, hx: -0.10, gp: 0 })], [1, flat(-0.1, { hy: 0.82, hx: 0.14, fx: 0.46, gx: -0.34, gp: 0.5 })], [6, flat(1.25, { hy: 0.83, hx: 0.16, fx: 0.46, gx: -0.34, gp: 0.6 })], [17, flat(1.5, { hy: 0.85, hx: 0.12, fx: 0.44, gp: 0.4 })], [42, S0]],
    // up behind her head, and down with everything
    gH1: [[0, S0], [0.45, { h: [0.10, 1.72, 0.04], a: -0.55, two: 1, body: { hy: 0.94, lean: -0.05, cp: -0.08, fx: 0.20 } }], [0.88, { h: [0.00, 1.80, 0.03], a: -1.10, two: 1, body: { hy: 0.95, hx: -0.07, lean: -0.13, cp: -0.16, np: -0.06, fx: 0.22, fy: 0.10, gx: -0.30 } }], [1, { h: [0.60, 1.02, 0.02], a: 1.72, two: 1, body: { hy: 0.76, hx: 0.16, lean: 0.30, cp: 0.20, np: -0.20, fx: 0.50, gx: -0.40, gp: 0.6 } }], [22, { h: [0.58, 0.94, 0.02], a: 1.86, two: 1, body: { hy: 0.75, hx: 0.15, lean: 0.32, cp: 0.22, np: -0.16, fx: 0.50, gx: -0.40, gp: 0.6 } }], [52, S0]] } },
  ito: { who: ITO, k: 1, rim: '#c9b6ff', hand: 'r', first: [0, 0, 0], second: [0, -0.1, 0], feet: { ...LEAN, hy: 0.90, cp: 0.09 }, guard: I0, thing: sword(0.40, 0.15, '#2a2848'), swings: {
    // a long step and a thrust
    gL1: [[0, I0], [0.6, { h: [0.10, 1.12, 0.26], a: 1.45, body: { hy: 0.82, hx: -0.09, cy: 0.34, lx: 0.44, ly: 1.24, lz: -0.10 } }], [0.86, { h: [0.05, 1.12, 0.28], a: 1.50, body: { hy: 0.81, hx: -0.11, cy: 0.42, lx: 0.46, ly: 1.24, lz: -0.10 } }], [1, { h: [0.70, 1.22, -0.02], a: 1.55, body: { hy: 0.80, hx: 0.17, cy: -0.40, lean: 0.16, fx: 0.50, gx: -0.38, gp: 0.6, lx: -0.06, ly: 1.12, lz: -0.34 } }], [12, { h: [0.69, 1.20, -0.02], a: 1.58, body: { hy: 0.80, hx: 0.16, cy: -0.40, lean: 0.16, fx: 0.50, gx: -0.38, gp: 0.6, lx: -0.06, ly: 1.12, lz: -0.34 } }], [40, I0]],
    // down across the chest from the shoulder
    gH1: [[0, I0], [0.5, { h: [0.10, 1.60, 0.24], a: -0.20, y: -0.4, body: { hy: 0.90, hx: -0.05, cy: 0.36, lean: -0.05, lx: 0.40, ly: 1.20, lz: -0.14 } }], [0.88, { h: [0.02, 1.68, 0.24], a: -0.65, y: -0.4, body: { hy: 0.91, hx: -0.08, cy: 0.46, lean: -0.10, cp: -0.06, lx: 0.42, ly: 1.20, lz: -0.14 } }], [1, { h: [0.60, 1.18, -0.08], a: 1.50, y: 0.3, body: { hy: 0.80, hx: 0.14, cy: -0.36, lean: 0.24, fx: 0.46, gx: -0.36, gp: 0.6, lx: 0.02, ly: 1.08, lz: -0.32 } }], [10, { h: [0.40, 0.92, -0.26], a: 2.1, y: 0.9, body: { hy: 0.80, hx: 0.14, cy: -0.52, lean: 0.26, fx: 0.46, gx: -0.36, gp: 0.6, lx: 0.00, ly: 1.06, lz: -0.34 } }], [48, I0]] } },
  thug: { who: KAIMAREN, k: 1.05, rim: '#ff9a7a', hand: 'r', first: [0, 0, 0], second: [0, 0, 0], feet: { ...LEAN, fz: -0.15, gz: 0.16, hy: 0.89 }, guard: T0, thing: () => [], swings: {
    // a big right hand, all from the hip
    gL1: [[0, T0], [0.6, { h: [0.02, 1.26, 0.34], a: 0, body: { hy: 0.84, hx: -0.09, cy: 0.42, yaw: 0.5, lx: 0.44, ly: 1.34, lz: -0.08 } }], [0.86, { h: [-0.03, 1.26, 0.36], a: 0, body: { hy: 0.83, hx: -0.12, cy: 0.52, yaw: 0.55, lx: 0.46, ly: 1.34, lz: -0.08 } }], [1, { h: [0.72, 1.36, -0.04], a: 0, body: { hy: 0.83, hx: 0.15, cy: -0.46, yaw: 0.0, lean: 0.14, fx: 0.46, gx: -0.36, gp: 0.7, lx: 0.16, ly: 1.30, lz: -0.18, re: 0.05 } }], [10, { h: [0.70, 1.33, -0.05], a: 0, body: { hy: 0.83, hx: 0.15, cy: -0.48, yaw: 0.0, lean: 0.15, fx: 0.46, gx: -0.36, gp: 0.7, lx: 0.16, ly: 1.30, lz: -0.18, re: 0.1 } }], [40, T0]],
    // both fists over his head and down
    gH1: [[0, T0], [0.5, { h: [0.18, 1.66, 0.06], a: 0, body: { hy: 0.93, lean: -0.05, cp: -0.08, lx: 0.18, ly: 1.66, lz: -0.06 } }], [0.88, { h: [0.02, 1.78, 0.05], a: 0, body: { hy: 0.94, hx: -0.06, lean: -0.14, cp: -0.16, lx: 0.02, ly: 1.78, lz: -0.05, fx: 0.22, fy: 0.08 } }], [1, { h: [0.60, 1.06, 0.05], a: 0, body: { hy: 0.76, hx: 0.12, lean: 0.34, cp: 0.24, np: -0.18, lx: 0.60, ly: 1.06, lz: -0.05, fx: 0.48, gx: -0.40, gp: 0.5 } }], [20, { h: [0.56, 0.98, 0.05], a: 0, body: { hy: 0.75, hx: 0.12, lean: 0.36, cp: 0.26, np: -0.14, lx: 0.56, ly: 0.98, lz: -0.05, fx: 0.48, gx: -0.40, gp: 0.5 } }], [50, T0]] } },
};
/** what they do with themselves in a talk */
const DO: Record<string, PartialPose> = {
  cross: { lx: 0.25, ly: 1.17, lz: 0.09, le: 0.5, rx: 0.22, ry: 1.21, rz: -0.09, re: 0.5, cp: -0.06 }, down: { np: 0.38, cp: 0.10 }, slump: { np: 0.42, cp: 0.24, hy: 0.935, lx: 0.12, ly: 0.93, lz: -0.27, rx: 0.12, ry: 0.92, rz: 0.27 }, away: { ny: 0.62, cy: 0.16 }, bow: { lean: 0.40, cp: 0.22, np: 0.2, hx: -0.07, hy: 0.95 }, chest: { rx: 0.17, ry: 1.27, rz: -0.02, re: 0.25, np: 0.14 }, laugh: { np: -0.20, cp: -0.12, lean: -0.06 },
  point: { rx: 0.58, ry: 1.32, rz: 0.12, re: 0.05, cy: -0.14 }, offer: { rx: 0.48, ry: 1.10, rz: 0.10, re: 0.1, np: 0.10 }, reach: { rx: 0.54, ry: 1.28, rz: 0.10, re: 0.1, lean: 0.08 }, recoil: { lean: -0.14, hx: -0.07, np: -0.14, lx: 0.26, ly: 1.30, lz: -0.28, rx: 0.28, ry: 1.34, rz: 0.30 }, fist: { rx: 0.30, ry: 1.18, rz: 0.24, re: 0.35, np: 0.08 }, still: {},
};
const DOWN: Record<string, [THREE.Vector3, THREE.Quaternion]> = {}; for (const [k, at, to] of [['shizue', [0.10, 0.055, -0.165], [-0.80, -0.52, -0.22]], ['ito', [-0.10, 0.03, -0.20], [0.10, -0.42, 0.90]]] as [string, [number, number, number], [number, number, number]][]) DOWN[k] = [new THREE.Vector3(...at), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...to).normalize())];

export class Ganger extends Oni {
  private belt: THREE.Group | null = null; private pose: Pose | null = null;
  constructor(key: string, m: ConstructorParameters<typeof Character>[1], readonly man: Man, paint: (m: Mood, shut: boolean) => THREE.Texture) { super(key, m, WAYS[man], paint); if (man !== 'thug') { this.belt = man === 'shizue' ? sheath(0.78, '#17141f', '#a81c2e') : sheath(0.42, '#1d1a30', '#8c74f0'); this.c.group.add(this.belt); } this.shade.scale.setScalar(0.72); }
  private hang(q: THREE.Object3D, at: THREE.Vector3, turn: THREE.Quaternion) { const h = this.c.bone(BI.hips); q.position.copy(at).applyQuaternion(h.quaternion).add(h.position); q.quaternion.copy(h.quaternion).multiply(turn); }
  private sheathe() { if (this.belt) { const [at, q] = DOWN[this.man]; this.hang(this.belt, at, q); } }
  override fight(p: Fighter, P: Pose, at: THREE.Vector3, yaw: number, dt: number) { this.pose = null; this.thing.visible = true; this.c.grip = this.man === 'shizue' ? 1.45 : 0; super.fight(p, P, at, yaw, dt); this.sheathe(); }
  /** standing about, in a talk or on a corner, the blade put away */
  stand(x: number, y: number, z: number, face: 1 | -1, yaw: number, dt: number) {
    this.c.grip = 0; const k = this.w.k, g = this.c.group, t = this.clock += dt, first = !this.root.visible; this.was = null; this.root.visible = true; this.root.position.set(x, y, z); g.scale.set(face * k, k, k); g.rotation.y = yaw; this.c.limp = false; this.c.strike = false; this.c.u.uTime.value = t; this.c.u.uFaceL.value.set(0.5 * face, 0.62, 0.72).normalize(); this.shade.position.y = 0.02;
    this.said += ((this.says ? 1 : 0) - this.said) * (1 - Math.exp(-dt * 5)); const P = chill({ ...STANCE }, this.w.who, t, this.gesture ? 0 : this.said); Object.assign(P, DO[this.gesture] ?? {}); if (!this.pose || first) this.pose = P; else { const e = 1 - Math.exp(-dt * 6.5); for (const q in P) { const n = q as keyof Pose; this.pose[n] += (P[n] - this.pose[n]) * e; } }
    this.c.apply(this.pose, 0, 0, dt, 0.35); if (this.belt) { this.sheathe(); this.thing.visible = true; this.thing.position.copy(this.belt.position); this.thing.quaternion.copy(this.belt.quaternion); }
    const m = this.mood ?? 'calm', flap = this.says && SHAPE[m][0] === 0 && Math.sin(t * 12) + Math.sin(t * 7.1) > 0.7; this.wear(flap ? 'shout' : m, dt); this.root.updateMatrixWorld(true);
  }
}
/** Rin is Ren with everything violet turned pink */
function pink(g: THREE.BufferGeometry) { const c = g.getAttribute('color'); for (let i = 0; i < c.count; i++) { const r = c.getX(i), v = c.getY(i), b = c.getZ(i); if (b > 0.5 && b - v > 0.2 && b > r) c.setXYZ(i, Math.min(1, b * 0.97), v * 0.86, b * 0.62); } c.needsUpdate = true; }

/** everyone in the gang who has a body, and who is using it */
export class Crew {
  private one: Partial<Record<'shizue' | 'ito' | 'ito2', Ganger>> = {}; private men: Ganger[] = []; private seen = new Set<Ganger>(); ready = false;
  static async load(scene: THREE.Object3D) {
    const [S, I, K] = (await Promise.all([import('./models/shizue'), import('./models/ito'), import('./models/kaimaren')])).map(m => m.default); await Promise.all([unpack(S), unpack(I), unpack(K)]); const o = new Crew();
    o.one = { shizue: new Ganger('shizue', S, 'shizue', shizueFace), ito: new Ganger('ren', I, 'ito', (m, s) => itoFace(false, m, s)), ito2: new Ganger('rin', I, 'ito', (m, s) => itoFace(true, m, s)) }; pink(geometry('rin', I)); o.one.ito2!.c.u.uRim.value.set('#ffb6d8'); for (const i of [0, 1, 2]) o.men.push(new Ganger('kaimaren' + i, K, 'thug', kaimarenFace)); for (const g of o.all) scene.add(g.root); o.ready = true; return o;
  }
  private get all() { return [...Object.values(this.one), ...this.men]; }
  /** whose body this is, if they have one. slot: the enemies in a fight are counted from 0 */ of(kind: FoeKind, slot: number): Ganger | undefined { return kind === 'shizue' ? this.one.shizue : kind === 'ito' ? this.one[slot % 2 ? 'ito2' : 'ito'] : kind === 'thug' ? this.men[slot % 3] : undefined; }
  named(look?: string): Ganger | undefined { return look ? this.one[look as 'ito'] : undefined; }
  use(g: Ganger) { this.seen.add(g); }
  /** once a frame: whoever wasn't used goes */ sweep() { for (const g of this.all) if (!this.seen.has(g)) g.hide(); this.seen.clear(); }
}
