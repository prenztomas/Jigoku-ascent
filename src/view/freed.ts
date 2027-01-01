// The bosses as people, once their fights are over: the conductor and the bride. Same bodies, faces and ink as the fighters.
import * as THREE from 'three';
import { Character, CONDUCTOR, HASHI, unpack } from './character';
import { chill } from './chill';
import { conductorFace, hashiFace, SHAPE, type Mood } from './faces';
import type { PartialPose, Pose } from './poser';
import { STANCE } from './poses';
import { BI } from './rig';
import CO from './models/conductor';
import HA from './models/hashi';

/** what they do with themselves. hands: looks at their own two hands, as if they were new */
export type Gesture = 'hands' | 'cap' | 'bow' | 'punch' | 'give' | 'chest' | null;
const DO: Record<Exclude<Gesture, null>, PartialPose> = {
  hands: { lx: 0.33, ly: 1.17, lz: -0.13, le: 0.15, rx: 0.35, ry: 1.2, rz: 0.12, re: 0.15, np: 0.26, cp: 0.10, ny: 0 },
  cap: { rx: 0.24, ry: 1.73, rz: 0.15, re: 0.35, np: 0.12 },
  bow: { lean: 0.42, cp: 0.22, np: 0.2, hx: -0.07, hy: 0.95, lx: 0.2, ly: 0.8, lz: -0.2, rx: 0.2, ry: 0.8, rz: 0.2 },
  punch: { rx: 0.5, ry: 1.16, rz: 0.03, re: 0.2, lx: 0.42, ly: 1.08, lz: -0.06, le: 0.2, np: 0.24, cp: 0.08, lean: 0.06 },
  give: { rx: 0.52, ry: 1.17, rz: 0.06, re: 0.12, lx: 0.4, ly: 1.12, lz: -0.07, le: 0.12, np: 0.2, cp: 0.06, lean: 0.08 },
  chest: { rx: 0.17, ry: 1.26, rz: -0.02, re: 0.25, np: 0.14 },
};
const TALL: Record<number, number> = { 7: 1.063, 8: 0.95 };
/** his ticket punch: two brass handles and a jaw */
function clipper() { const g = new THREE.Group(), m = new THREE.MeshToonMaterial({ color: '#d9a441' }), d = new THREE.MeshToonMaterial({ color: '#3a3550' }); for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.11, 3, 6), m); a.position.set(0, -0.055, s * 0.016); a.rotation.x = s * 0.2; const j = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.055, 0.012), d); j.position.set(0, -0.145, s * 0.01); g.add(a, j); } return g; }
export class Freed {
  readonly c: Character; /** who they are talking to is on this side */ face: 1 | -1 = -1; mood: Mood = 'calm'; gesture: Gesture = null; /** they are the one speaking */ says = false; readonly tool: THREE.Object3D | null = null;
  private drawn = new Map<string, THREE.Texture>(); private clock = 0; private blink = 2; private said = 0; private now: Pose | null = null; private shade: THREE.Mesh; root = new THREE.Group();
  static async load(who: 7 | 8) { await unpack(who === CONDUCTOR ? CO : HA); return new Freed(who); }
  private constructor(private who: 7 | 8) {
    this.c = new Character(who === HASHI ? 'ha' : 'co', who === HASHI ? HA : CO, this.look('calm'), null, who); this.c.u.uRim.value.set(who === HASHI ? '#ffd0c4' : '#c9b6ff');
    const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d')!, r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(4,2,10,.62)'); r.addColorStop(0.55, 'rgba(4,2,10,.34)'); r.addColorStop(1, 'rgba(4,2,10,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); this.shade = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(k), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); this.shade.renderOrder = 2;
    if (who === CONDUCTOR) { this.tool = clipper(); this.tool.visible = false; this.c.bone(BI.haR).add(this.tool); this.tool.position.set(0.02, -0.09, 0); } this.root.add(this.c.group, this.shade); this.root.visible = false;
  }
  /** a face is drawn the first time it is made */ private look(m: Mood, shut = false) { const k = m + shut; let t = this.drawn.get(k); if (!t) this.drawn.set(k, t = (this.who === HASHI ? hashiFace : conductorFace)(m, shut)); return t; }
  /** where the face is, in the world */ get head() { const v = new THREE.Vector3().setFromMatrixPosition(this.c.bone(BI.head).matrixWorld); v.y += 0.09; return v; }
  get x() { return this.root.position.x; }
  place(x: number, z: number, face: 1 | -1) { this.root.position.set(x, 0, z); this.face = face; this.now = null; }
  /** a hand, in the world */ hand(side: 'L' | 'R') { return new THREE.Vector3().setFromMatrixPosition(this.c.bone(side === 'L' ? BI.haL : BI.haR).matrixWorld); }
  update(dt: number) {
    this.clock += dt; this.said += ((this.says ? 1 : 0) - this.said) * (1 - Math.exp(-dt * 5)); const k = TALL[this.who], g = this.c.group; let P = chill({ ...STANCE }, this.who, this.clock, this.gesture ? 0 : this.said); if (this.gesture) P = { ...P, ...DO[this.gesture] }; if (this.gesture === 'punch') P.rz += 0.012 * Math.sin(this.clock * 16);
    if (!this.now) this.now = P; else { const e = 1 - Math.exp(-dt * 6.5); for (const q in P) { const n = q as keyof Pose; this.now[n] += (P[n] - this.now[n]) * e; } } g.scale.set(this.face * k, k, k); g.rotation.y = -this.face * 0.42; this.c.apply(this.now, 0, 0, dt, 0.35); this.c.u.uTime.value = this.clock; this.c.u.uFaceL.value.set(0.5 * this.face, 0.62, 0.72).normalize();
    // the mouth opens and shuts while they speak
    const flap = this.says && !this.gesture && SHAPE[this.mood][0] === 0 && Math.sin(this.clock * 13) + Math.sin(this.clock * 7.3) > 0.7, m = flap ? 'shout' : this.mood; this.blink -= dt; if (this.blink < -0.1) this.blink = 1.8 + (this.clock * 7.3 % 1) * 3; this.c.express(this.look(m, this.blink < 0 && !SHAPE[m][0]), SHAPE[m], 1 - Math.exp(-dt * 18)); this.root.updateMatrixWorld(true);
  }
}
