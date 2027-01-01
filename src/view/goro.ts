// Goro, who was told to guard a door and never told to stop. The biggest body in the game on the fighters' own skeleton, and the door itself, built from the same planks, beams and iron as the houses.
import * as THREE from 'three';
import { MOVES } from '../engine/moves';
import type { Fighter } from '../engine/sim';
import { Land } from '../world/land';
import { Character, GORO, unpack } from './character';
import { chill } from './chill';
import { goroFace, SHAPE, type Mood } from './faces';
import { Kit } from './kit';
import type { PartialPose, Pose } from './poser';
import { STANCE } from './poses';
import { BI } from './rig';

/** half of the door's height, as he holds it */ const TALL = 0.66;
/** hands: where both hands meet. a: how far the door tips forward, 0 upright. y: which way it points, seen from above. r: turned about its own length. g: how far up the door he holds it. w: hands apart */
interface Hold { h: [number, number, number]; a: number; y?: number; r?: number; g: number; w?: number; body?: PartialPose }
const FEET: PartialPose = { fx: 0.30, fz: -0.17, gx: -0.30, gz: 0.18, fy: 0, gy: 0, fp: 0, gp: 0, hx: -0.02, hy: 0.86, yaw: 0.28, cy: 0, cp: 0.06, cr: 0, ny: 0.05, np: 0.02, nr: 0, lean: 0.03, roll: 0, spin: 0, turn: 0, lift: 0, free: 0, le: 0.5, re: 0.5 };
const GUARD: Hold = { h: [0.45, 1.02, 0.02], a: 0.09, y: 0.10, g: 0.32 };
const turn = (f: number, more: PartialPose = {}): Hold => ({ h: [0.40 * Math.cos(f * 0.62), 1.04, -0.40 * Math.sin(f * 0.62)], a: 1.52, y: f, r: Math.PI / 2, g: -0.46, w: 0.17, body: { yaw: -f * 0.30, cy: -f * 0.34, ny: f * 0.40, ...more } });
/** what he does with it. The first number is the frame, or a share of the way to the blow when it is below 1 */
const SWINGS: Record<string, [number, Hold][]> = {
  gDslam: [[0, GUARD], [0.34, { h: [0.30, 1.50, 0], a: 0.1, g: -0.30, body: { hy: 0.82, lean: -0.05 } }], [0.62, { h: [0.04, 1.93, 0], a: -0.80, g: -0.50, body: { hy: 0.93, lean: -0.20, cp: -0.16, np: -0.05, gx: -0.36, fx: 0.20, fy: 0.05 } }], [0.88, { h: [-0.04, 1.95, 0], a: -0.98, g: -0.50, body: { hy: 0.95, lean: -0.24, cp: -0.20, np: -0.05, fx: 0.24, fy: 0.10 } }], [1, { h: [0.62, 0.52, 0], a: 1.74, g: -0.48, body: { hy: 0.70, hx: 0.10, lean: 0.50, cp: 0.34, np: -0.30, fx: 0.50, gx: -0.46, gp: 0.5 } }], [30, { h: [0.62, 0.49, 0], a: 1.78, g: -0.48, body: { hy: 0.68, hx: 0.10, lean: 0.52, cp: 0.36, np: -0.24, fx: 0.50, gx: -0.46, gp: 0.5 } }], [58, GUARD]],
  gDsweep: [[0, GUARD], [0.55, turn(-1.7, { hy: 0.80, hx: -0.06 })], [0.86, turn(-2.05, { hy: 0.78, hx: -0.10 })], [1, turn(-0.25, { hy: 0.78, hx: 0.05, fx: 0.40 })], [7, turn(1.25, { hy: 0.80, hx: 0.06, fx: 0.40 })], [18, turn(1.55, { hy: 0.82 })], [44, GUARD]],
  gDrush: [[0, GUARD], [0.5, { h: [0.24, 0.98, 0.02], a: -0.05, g: 0.30, body: { hy: 0.74, hx: -0.12, lean: 0.16, gx: -0.46, np: -0.1 } }], [0.86, { h: [0.20, 0.96, 0.02], a: -0.08, g: 0.30, body: { hy: 0.72, hx: -0.15, lean: 0.20, gx: -0.50, np: -0.1 } }], [1, { h: [0.50, 1.02, 0], a: 0.30, g: 0.26, body: { hy: 0.80, lean: 0.36, cp: 0.12, np: -0.28 } }], [30, { h: [0.50, 1.02, 0], a: 0.30, g: 0.26, body: { hy: 0.80, lean: 0.36, cp: 0.12, np: -0.28 } }], [40, { h: [0.50, 1.10, 0], a: -0.10, g: 0.26, body: { hy: 0.78, lean: -0.05, fx: 0.44 } }], [64, GUARD]],
  gDquake: [[0, GUARD], [0.55, { h: [0.40, 1.62, 0], a: -0.06, g: 0.30, body: { hy: 0.95, lean: -0.10, np: 0.05 } }], [0.86, { h: [0.40, 1.70, 0], a: -0.08, g: 0.30, body: { hy: 0.96, lean: -0.12, np: 0.05, gx: -0.2, fx: 0.18 } }], [1, { h: [0.50, 0.99, 0], a: 0.04, g: 0.30, body: { hy: 0.70, lean: 0.24, cp: 0.20, np: -0.10, fx: 0.40, gx: -0.40 } }], [26, { h: [0.50, 0.99, 0], a: 0.04, g: 0.30, body: { hy: 0.71, lean: 0.24, cp: 0.20, np: -0.10, fx: 0.40, gx: -0.40 } }], [48, GUARD]],
};
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), qa = new THREE.Quaternion(), smooth = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
interface Now { h: THREE.Vector3; a: number; y: number; r: number; g: number; w: number; body: PartialPose }
const open = (k: Hold): Now => ({ h: new THREE.Vector3(...k.h), a: k.a, y: k.y ?? 0, r: k.r ?? 0, g: k.g, w: k.w ?? 0.31, body: { ...FEET, ...k.body } });
function between(a: Now, b: Now, k: number): Now { const body: PartialPose = {}; for (const n of Object.keys(a.body) as (keyof Pose)[]) body[n] = mix(a.body[n]!, b.body[n] ?? a.body[n]!, k); return { h: a.h.clone().lerp(b.h, k), a: mix(a.a, b.a, k), y: mix(a.y, b.y, k), r: mix(a.r, b.r, k), g: mix(a.g, b.g, k), w: mix(a.w, b.w, k), body }; }
function swing(mv: string, t: number): Now { const s = MOVES[mv].startup, ks = SWINGS[mv].map(([f, k]) => [f <= 1 ? f * s : s + f, k] as const); let i = 0; while (i < ks.length - 2 && t >= ks[i + 1][0]) i++; const [a, A] = ks[i], [b, B] = ks[i + 1], u = (t - a) / (b - a); return between(open(A), open(B), Math.abs(b - s) < 0.01 ? Math.max(0, Math.min(1, u)) ** 1.6 : smooth(u)); }

/** the door, in the pieces it can come apart into */
function carpentry(): THREE.Group[] {
  const part = (f: (k: Kit) => void) => { const k = new Kit(new Land([-2, 2], [-2, 2])); k.hard = k.crooked = false; f(k); return k.done(); }, H = TALL * 2, wood = ['#8a5a3c', '#7a4a32', '#93643f', '#6f452f'], iron = '#4a4552', red = '#a8332c';
  const plank = (k: Kit, i: number) => { const z = (i - 1.5) * 0.232; k.box(0.062, H - 0.10 + 0.015 * (i % 3), 0.224, 0.004 * (i % 2), 0, z, wood[i], { skin: 'planks' }); k.box(0.05, H - 0.14, 0.018, -0.006, 0, z + 0.115, '#38221c', { skin: 'beam' }); };
  const half = (s: number) => part(k => {
    if (s < 0) plank(k, 0); else plank(k, 3); plank(k, s < 0 ? 1 : 2);
    k.box(0.115, H, 0.085, 0, 0, s * 0.485, '#5a3226', { skin: 'beam' }); for (const y of [-1, 1]) k.box(0.115, 0.10, 0.49, 0, y * (TALL - 0.05), s * 0.245, '#5a3226', { skin: 'beam' });
    for (const y of [-0.40, 0.42]) { k.box(0.050, 0.105, 0.485, 0.050, y, s * 0.24, '#6a3c2a', { skin: 'beam' }); k.box(0.012, 0.050, 0.36, 0.078, y, s * 0.28, iron, { skin: 'iron' }); for (const z of [0.13, 0.28, 0.42]) k.add(new THREE.SphereGeometry(0.021, 8, 6), iron, 0.082, y, s * z, { skin: 'iron' }); }
    for (const y of [-1, 1]) { k.box(0.128, 0.16, 0.030, 0, y * (TALL - 0.08), s * 0.520, iron, { skin: 'iron' }); k.box(0.128, 0.030, 0.16, 0, y * (TALL - 0.004), s * 0.45, iron, { skin: 'iron' }); }
    // behind: the bar he holds it by
    k.box(0.045, 0.075, 0.47, -0.060, 0.32, s * 0.235, '#4a2a20', { skin: 'beam' }); k.box(0.045, 0.075, 0.47, -0.060, -0.48, s * 0.235, '#4a2a20', { skin: 'beam' });
    if (s > 0) { k.add(new THREE.TorusGeometry(0.068, 0.013, 8, 20), iron, 0.098, -0.06, 0.09, { ry: Math.PI / 2, skin: 'iron' }); k.add(new THREE.CylinderGeometry(0.034, 0.040, 0.03, 12), iron, 0.062, 0.012, 0.09, { rz: Math.PI / 2, skin: 'iron' }); }
    else { k.words('門', 0.20, 0.30, 0.066, 0.16, -0.24, '#e8dcc0', red, { ry: Math.PI / 2 }); }
  });
  // the board across the front that everybody hits first
  return [half(-1), half(1), part(k => { k.box(0.045, 0.13, 0.98, 0.085, -0.16, 0, red, { skin: 'lacquer', rx: 0.10 }); for (const z of [-0.40, 0.40]) k.add(new THREE.SphereGeometry(0.020, 8, 6), iron, 0.112, -0.16 - z * 0.1, z, { skin: 'iron' }); })];
}
interface Fallen { o: THREE.Object3D; p: THREE.Vector3; q: THREE.Quaternion; p0: THREE.Vector3; q0: THREE.Quaternion; t: number; up: number }

export class Goro {
  root = new THREE.Group(); readonly c: Character; private door = new THREE.Group(); private bits: THREE.Group[]; private falls: Fallen[] = []; private drawn = new Map<string, THREE.Texture>(); private clock = 0; private blink = 2; private said = 0; private now: Pose | null = null; private was: Now | null = null; private shade: THREE.Mesh; private walk = 0;
  /** in a talk */ says = false; mood: Mood = 'calm'; gesture = ''; /** how much of the door is left: 0 whole, 1 the red board is off, 2 in halves */ broke = 0;
  static async load() { const m = (await import('./models/goro')).default; await unpack(m); return new Goro(m); }
  private constructor(m: ConstructorParameters<typeof Character>[1]) {
    this.c = new Character('go', m, this.look('calm'), null, GORO); this.c.u.uRim.value.set('#ff8a5a'); this.bits = carpentry(); this.door.add(...this.bits); this.c.group.add(this.door);
    const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d')!, r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(4,2,10,.66)'); r.addColorStop(0.55, 'rgba(4,2,10,.36)'); r.addColorStop(1, 'rgba(4,2,10,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); this.shade = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.25).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(k), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); this.shade.renderOrder = 2; this.root.add(this.c.group, this.shade); this.root.visible = false;
  }
  private look(m: Mood, shut = false) { const k = m + shut; let t = this.drawn.get(k); if (!t) this.drawn.set(k, t = goroFace(m, shut)); return t; }
  /** where the face is, in the world */ get head() { const v = new THREE.Vector3().setFromMatrixPosition(this.c.bone(BI.head).matrixWorld); v.y += 0.10; return v; }
  /** the far end of the door, in the world */ tip(v = new THREE.Vector3()) { return this.door.localToWorld(v.set(0, TALL * 0.8, 0)); }
  /** a new fight, a new day: the door is whole again */
  mend() { if (!this.broke) return; this.broke = 0; this.falls = []; for (const b of this.bits) { this.door.add(b); b.position.set(0, 0, 0); b.quaternion.identity(); b.scale.set(1, 1, 1); } }
  /** pieces come off and fall flat. n: how much of it is gone now */
  break(n: 1 | 2) { if (n <= this.broke) return; const off = n === 2 ? this.bits.filter(b => b.parent === this.door) : [this.bits[2]], home = this.root.parent!; this.broke = n; for (const o of off) { home.attach(o); const i = this.bits.indexOf(o), out = i === 2 ? new THREE.Vector3(0.7, 0, 0.9) : new THREE.Vector3((i ? 0.7 : -0.5), 0, i ? 0.55 : -0.75), y0 = this.root.position.y; this.falls.push({ o, p0: o.position.clone(), q0: o.quaternion.clone(), p: this.root.position.clone().add(out).setY(y0 + 0.08), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.6 + i * 1.3, Math.PI / 2)), t: 0, up: i === 2 ? 1.5 : 0.7 }); } }
  /** the pieces lying about belong to this fight and nowhere else */ private sweepUp(dt: number) { for (const f of this.falls) { f.t = Math.min(1, f.t + dt * 1.5); const k = f.t; f.o.position.lerpVectors(f.p0, f.p, k); f.o.position.y = mix(f.p0.y, f.p.y, k * k) + f.up * 4 * k * (1 - k) * 0.5; f.o.quaternion.slerpQuaternions(f.q0, f.q, smooth(k * 1.15)); } }
  hide() { this.root.visible = false; if (this.broke) this.mend(); }
  private hold(n: Now): Pose {
    const q = this.door.quaternion; q.setFromAxisAngle(Y, n.y).multiply(qa.setFromAxisAngle(Z, -n.a)).multiply(qa.setFromAxisAngle(Y, n.r)); const at = this.door.position.set(0.075, -n.g, 0).applyQuaternion(q).add(n.h), P = { ...STANCE, ...n.body } as Pose, hand = (z: number) => new THREE.Vector3(-0.075, n.g, z).applyQuaternion(q).add(at);
    const l = hand(-n.w), r = hand(n.w); P.lx = l.x; P.ly = l.y; P.lz = l.z; P.rx = r.x; P.ry = r.y; P.rz = r.z; return P;
  }
  private face_(m: Mood, dt: number) { this.blink -= dt; if (this.blink < -0.1) this.blink = 2 + (this.clock * 7.3 % 1) * 3.2; this.c.express(this.look(m, this.blink < 0 && !SHAPE[m][0]), SHAPE[m], 1 - Math.exp(-dt * 18)); }
  private put(x: number, y: number, z: number, face: number, k: number, yaw: number) { this.root.visible = true; this.root.position.set(x, y, z); const g = this.c.group; g.scale.set(face * k, k, k); g.rotation.y = yaw; this.c.u.uTime.value = this.clock; this.c.u.uFaceL.value.set(0.5 * face, 0.62, 0.72).normalize(); }
  /** in the fight. P: how a body falls, for when he does. Says true on the frame his door goes to pieces */
  fight(p: Fighter, P: Pose, at: THREE.Vector3, yaw: number, dt: number): boolean {
    this.clock += dt; this.put(at.x, at.y, at.z, p.face, 1.34, yaw); this.shade.position.y = 0.02 - at.y; const t = this.clock, limp = p.st === 'air' || p.st === 'splat' || p.st === 'down' || p.st === 'getup'; let n: Now, gone = false; this.c.limp = limp;
    if (p.st === 'move' && SWINGS[p.mv]) { n = swing(p.mv, p.t); if (p.mv === 'gDrush' && p.t > MOVES[p.mv].startup - 4 && p.t < MOVES[p.mv].startup + 32) { const u = p.t * 0.42, b = n.body; b.fx = 0.40 * Math.sin(u); b.gx = -0.40 * Math.sin(u); b.fy = 0.16 * Math.max(0, Math.cos(u)); b.gy = 0.16 * Math.max(0, -Math.cos(u)); b.hy = b.hy! + 0.03 * Math.cos(u * 2); } }
    else { n = open(GUARD); const br = Math.sin(t * 1.7); n.h.y += 0.012 * br; n.body.hy! += 0.006 * br; if (p.st === 'walk') { this.walk += Math.abs(p.vx) * dt * 0.6 / 1.34 * 4; const u = p.walk / 100 / 1.34 * 5.2, b = n.body; b.fx = 0.06 + 0.24 * Math.sin(u); b.gx = -0.02 - 0.24 * Math.sin(u); b.fy = 0.09 * Math.max(0, Math.cos(u)); b.gy = 0.09 * Math.max(0, -Math.cos(u)); b.hy = 0.90 + 0.015 * Math.cos(u * 2); b.roll = 0.05 * Math.sin(u); b.cr = -0.05 * Math.sin(u); n.h.y += 0.05 + 0.02 * Math.cos(u * 2); n.a += 0.03 * Math.sin(u); } else if (p.st === 'hit' || p.st === 'crush' || p.st === 'block') { const k = Math.max(0, 1 - p.t / 16); n.h.x -= 0.14 * k; n.a -= 0.22 * k; n.body.lean = 0.03 - 0.26 * k; n.body.np = -0.2 * k; n.body.hx = -0.02 - 0.10 * k; if (p.st === 'crush') { n.body.hy = 0.76; n.body.np = 0.35; } } }
    // from whatever he was doing into this, without a jump
    if (this.was && p.st !== 'move') n = between(this.was, n, 1 - Math.exp(-dt * 13)); this.was = n;
    if (p.hp <= 0 && this.broke < 2) { this.c.group.updateMatrixWorld(true); this.break(2); gone = true; } else if (p.hp < p.max * 0.5 && !this.broke) { this.c.group.updateMatrixWorld(true); this.break(1); gone = true; }
    const H = this.hold(n); if (limp) { /* knocked off his feet, he hangs on to it with both arms */ this.door.position.lerp(new THREE.Vector3(P.hx + 0.34, Math.max(0.34, P.hy + 0.15), 0), 1); this.door.quaternion.setFromAxisAngle(Z, -P.lean * 0.6 - (p.st === 'down' ? 1.3 : 0.3)); }
    this.c.apply(limp || this.broke > 1 ? P : H, 0, 0, dt, 0.5); this.face_(limp || p.st === 'hit' || p.st === 'crush' ? 'hurt' : p.st === 'move' ? p.t < MOVES[p.mv].startup ? 'strain' : 'shout' : p.hp < p.max * 0.5 ? 'strain' : 'calm', dt); this.sweepUp(dt); this.root.updateMatrixWorld(true); return gone;
  }
  /** standing about. The door stands next to him with his hand on it, for as long as there is a door */
  stand(x: number, y: number, z: number, face: 1 | -1, yaw: number, dt: number) {
    this.clock += dt; this.was = null; this.c.limp = false; this.put(x, y, z, face, 1.3, yaw); this.shade.position.y = 0.02; this.said += ((this.says ? 1 : 0) - this.said) * (1 - Math.exp(-dt * 5)); const t = this.clock, br = Math.sin(t * 1.3), P = chill({ ...STANCE }, GORO, t, this.gesture ? 0 : this.said), g = this.gesture;
    if (this.broke < 2) { this.door.position.set(0.02, TALL + 0.01, -0.70); this.door.quaternion.setFromAxisAngle(X, 0.05).multiply(qa.setFromAxisAngle(Y, Math.PI / 2 + 0.12)); if (g !== 'slump' && g !== 'recoil') { P.lx = 0.12; P.ly = 1.37 + 0.006 * br; P.lz = -0.66; P.le = 0.9; P.cr -= 0.05; } }
    if (g === 'recoil') Object.assign(P, { lean: -0.16, hx: -0.08, np: -0.16, lx: 0.26, ly: 1.32, lz: -0.34, rx: 0.28, ry: 1.36, rz: 0.36, gx: -0.22 }); else if (g === 'slump' || g === 'down') { Object.assign(P, { np: 0.46, cp: 0.22, lean: 0.05, hy: 0.935 }); if (this.broke > 1) Object.assign(P, { lx: 0.30, ly: 1.10, lz: -0.13, rx: 0.32, ry: 1.12, rz: 0.13, le: 0.2, re: 0.2 }); } else if (g === 'fist') Object.assign(P, { rx: 0.40, ry: 1.30, rz: 0.24 }); else if (g === 'laugh') { P.lean -= 0.10; P.np -= 0.2 - 0.05 * Math.sin(t * 9); P.cp -= 0.06; } else if (g === 'point' || g === 'offer' || g === 'reach') Object.assign(P, { rx: 0.56, ry: 1.22, rz: 0.22 });
    if (!this.now) this.now = P; else { const e = 1 - Math.exp(-dt * 6); for (const k in P) { const n = k as keyof Pose; this.now[n] += (P[n] - this.now[n]) * e; } }
    this.c.apply(this.now, 0, 0, dt, 0.3); const flap = this.says && SHAPE[this.mood][0] === 0 && Math.sin(t * 12) + Math.sin(t * 7.1) > 0.7; this.face_(flap ? 'shout' : this.mood, dt); this.sweepUp(dt); this.root.updateMatrixWorld(true);
  }
}
