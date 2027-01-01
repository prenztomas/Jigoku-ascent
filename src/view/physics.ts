// Real rigid-body physics (Rapier) for everything that is only seen: falling bodies, props, lanterns, broken walls.
// It never feeds back into the duel, so hits and frame data stay identical for both players.
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { BONES, BI, DIM } from './rig';
import type { Character } from './character';
type Body = RAPIER.RigidBody; const V = (x: number, y: number, z: number) => ({ x, y, z });
const G = (member: number, hits: number) => (member << 16) | hits; const WORLD = 1, PROP = 2, DOLL = 4, FIGHTER = 8;
interface Item { b: Body; m: THREE.Object3D; p: THREE.Vector3; q: THREE.Quaternion; kind: string; life: number; hp: number; /** its speed on the last picture */ was?: { x: number; y: number; z: number } }
const mir = (q: THREE.Quaternion, s: number) => s < 0 ? q.set(q.x, -q.y, -q.z, q.w) : q;

/** a body made of joints. Follows the fighter's real position while its limbs fall where they fall */
class Ragdoll {
  parts: { i: number; b: Body; half: THREE.Vector3 }[] = []; on = false; w = 0; private prev = BONES.map(() => new THREE.Vector3()); private saved = BONES.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() })); air = 0;
  constructor(private W: RAPIER.World, public c: Character) {
    const defs: [string, number, number][] = [['hips', 0.11, 0.1], ['spine', 0.1, 0.05], ['chest', 0.13, 0.12], ['head', 0.1, 0.11], ['upL', 0.05, DIM.upper / 2 - 0.05], ['foL', 0.045, DIM.fore / 2], ['upR', 0.05, DIM.upper / 2 - 0.05], ['foR', 0.045, DIM.fore / 2], ['thL', 0.075, DIM.thigh / 2 - 0.07], ['shL', 0.055, DIM.shin / 2 - 0.03], ['thR', 0.075, DIM.thigh / 2 - 0.07], ['shR', 0.055, DIM.shin / 2 - 0.03]];
    for (const [n, r, h] of defs) { const i = BI[n], a = new THREE.Vector3(...BONES[i].a), d = new THREE.Vector3(...BONES[i].b).sub(a), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), mid = d.clone().multiplyScalar(0.5);
      const b = W.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setLinearDamping(0.15).setAngularDamping(2.2).setCcdEnabled(true).setTranslation(0, -20, 0)); W.createCollider(RAPIER.ColliderDesc.capsule(Math.max(0.01, Math.min(h, L / 2)), r).setTranslation(mid.x, mid.y, mid.z).setRotation(q).setDensity(n === 'chest' || n === 'hips' ? 1100 : 700).setFriction(0.9).setRestitution(0.12).setCollisionGroups(G(DOLL, WORLD | PROP)), b); b.setEnabled(false); this.parts.push({ i, b, half: mid }); }
    const J = (p: string, c2: string, hinge?: [number, number]) => { const A = this.get(p), B = this.get(c2), at = new THREE.Vector3(...BONES[BI[c2]].a), pa = at.clone().sub(new THREE.Vector3(...BONES[BI[p]].a)); const j = hinge ? RAPIER.JointData.revolute(V(pa.x, pa.y, pa.z), V(0, 0, 0), V(0, 0, 1)) : RAPIER.JointData.spherical(V(pa.x, pa.y, pa.z), V(0, 0, 0)); void hinge; W.createImpulseJoint(j, A, B, true); };
    J('hips', 'spine'); J('spine', 'chest'); J('chest', 'head'); for (const s of ['L', 'R']) { J('chest', 'up' + s); J('up' + s, 'fo' + s); J('hips', 'th' + s); J('th' + s, 'sh' + s, [-2.4, 0]); }
  }
  private get(n: string) { return this.parts.find(p => p.i === BI[n])!.b; }
  private world(i: number, s: number, o: THREE.Vector3) { const P = this.c.poser; return { p: new THREE.Vector3(P.pos[i].x * s + o.x, P.pos[i].y + o.y, P.pos[i].z + o.z), q: mir(P.quat[i].clone(), s) }; }
  remember(o: THREE.Vector3, s: number) { for (const k of this.parts) this.prev[k.i].copy(this.world(k.i, s, o).p); }
  start(o: THREE.Vector3, s: number, dt: number, vx: number, vy: number) {
    this.on = true; this.w = 1; for (const k of this.parts) { const { p, q } = this.world(k.i, s, o); k.b.setEnabled(true); k.b.setTranslation(p, true); k.b.setRotation(q, true); const v = p.clone().sub(this.prev[k.i]).divideScalar(Math.max(dt, 1 / 120)).clampLength(0, 3); k.b.setLinvel(V(v.x * 0.4 + vx, v.y * 0.3 + vy, v.z * 0.3), true); k.b.setAngvel(V(0, 0, 0), true); }
  }
  push(n: string, v: THREE.Vector3) { const b = this.get(n), m = b.mass(); b.applyImpulse(V(v.x * m, v.y * m, v.z * m), true); }
  /** steer the torso with the duel's numbers, and give the limbs a little of the animator's intent */
  drive(target: THREE.Vector3, o: THREE.Vector3, s: number, air: boolean, will: number, dt: number) {
    const h = this.get('hips'), p = h.translation(), v = h.linvel(), kx = (target.x - p.x) / dt * 0.25, ky = (target.y - p.y) / dt * 0.18; const lim = (x: number, m: number) => Math.max(-m, Math.min(m, x));
    h.setLinvel(V(lim(kx, 16), air ? lim(ky, 14) : v.y, v.z * 0.9 + lim(-p.z * 3, 2)), true); const cb = this.get('chest'), cv = cb.linvel(); cb.setLinvel(V(cv.x + (lim(kx, 16) - cv.x) * 0.18, air ? cv.y + (lim(ky, 14) - cv.y) * 0.1 : cv.y, cv.z * 0.95), true);
    if (will > 0) for (const k of this.parts) { const { q } = this.world(k.i, s, o), r = k.b.rotation(), d = q.multiply(new THREE.Quaternion(r.x, r.y, r.z, r.w).invert()); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w); const w = k.b.angvel(), g = 16 * will; k.b.setAngvel(V(w.x + (d.x * g - w.x) * 0.25 * will, w.y + (d.y * g - w.y) * 0.25 * will, w.z + (d.z * g - w.z) * 0.25 * will), true); }
  }
  stop() { if (!this.on) return; this.on = false; this.parts.forEach(k => k.b.setEnabled(false)); }
  /** called by the poser before cloth and hair are solved */
  apply(pos: THREE.Vector3[], quat: THREE.Quaternion[], o: THREE.Vector3, s: number) {
    if (this.on) for (const k of this.parts) { const p = k.b.translation(), q = k.b.rotation(), S = this.saved[k.i]; S.p.set((p.x - o.x) * s, p.y - o.y, p.z - o.z); mir(S.q.set(q.x, q.y, q.z, q.w), s); }
    if (this.w <= 0) return; const e = this.w * this.w * (3 - 2 * this.w), follow = (child: string, par: string) => { const a = BI[child], b = BI[par], rel = quat[b].clone().invert().multiply(quat[a]), off = pos[a].clone().sub(pos[b]).applyQuaternion(quat[b].clone().invert()); return () => { quat[a].copy(quat[b]).multiply(rel); pos[a].copy(off).applyQuaternion(quat[b]).add(pos[b]); }; };
    const kids = [follow('neck', 'chest'), follow('haL', 'foL'), follow('haR', 'foR'), follow('ftL', 'shL'), follow('ftR', 'shR')]; for (const k of this.parts) { pos[k.i].lerp(this.saved[k.i].p, e); quat[k.i].slerp(this.saved[k.i].q, e); } kids.forEach(f => f());
  }
}

export class Physics {
  root = new THREE.Group(); private W: RAPIER.World; private items: Item[] = []; dolls: Ragdoll[] = []; private hulls: Body[][] = []; private acc = 0; private lamps: { b: Body; g: THREE.Group; ph: number }[] = []; private t = 0; onKnock: (k: number, kind: string) => void = () => {}; private quiet = 0;
  /** another fighter steps in: the same joints, a different body */
  swap(i: number, c: Character) { this.dolls[i].stop(); this.dolls[i].w = 0; this.dolls[i].c = c; }
  static async load() { await RAPIER.init(); }
  constructor(cs: Character[]) {
    const W = this.W = new RAPIER.World(V(0, -9.81, 0)); W.timestep = 1 / 60; const fix = (x: number, y: number, z: number, w: number, h: number, d: number) => W.createCollider(RAPIER.ColliderDesc.cuboid(w, h, d).setTranslation(x, y, z).setFriction(0.85).setCollisionGroups(G(WORLD, 0xffff)));
    fix(0, -0.5, 0.45, 18, 0.5, 4); for (const s of [-1, 1]) this.ends.push(fix(s * 7.95, 2, 0, 0.3, 3, 3)); fix(-1.8, 1.3, -2.75, 1.2, 1.3, 0.08); fix(5.35, 0.95, -2.35, 0.48, 0.95, 0.35); fix(1.9, 0.23, -2.3, 0.95, 0.24, 0.25); for (let i = -3; i <= 3; i++) fix(i * 3.6, 1.85, -2.55, 0.12, 1.85, 0.12); fix(0, 1, 3.4, 18, 3, 0.1);
    this.dolls = cs.map(c => new Ragdoll(W, c));
    for (const _ of cs) this.hulls.push([0.27, 0.12, 0.12, 0.13, 0.13].map((r, i) => { const b = W.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -9, 0)); W.createCollider((i ? RAPIER.ColliderDesc.ball(r) : RAPIER.ColliderDesc.capsule(0.55, r)).setCollisionGroups(G(FIGHTER, PROP)), b); return b; }));
    this.props();
  }
  private tex(w: number, h: number, f: (c: CanvasRenderingContext2D) => void) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  private item(m: THREE.Object3D, c: RAPIER.ColliderDesc | RAPIER.ColliderDesc[], x: number, y: number, z: number, kind: string, o: { ry?: number; mass?: number; life?: number; com?: number; q?: THREE.Quaternion } = {}) {
    const q = o.q ?? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.ry ?? 0), b = this.W.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation(q).setLinearDamping(0.12).setAngularDamping(kind === 'daruma' ? 0.9 : 0.35)); for (const d of [c].flat()) this.W.createCollider(d.setDensity(o.mass ?? 300).setFriction(0.7).setRestitution(kind === 'can' ? 0.35 : 0.15).setCollisionGroups(G(PROP, 0xffff)), b);
    if (o.com) b.setAdditionalMassProperties(2.4, V(0, o.com, 0), V(0.01, 0.01, 0.01), { x: 0, y: 0, z: 0, w: 1 }, true); m.traverse(k => { k.castShadow = k.receiveShadow = true; }); m.position.set(x, y, z); m.quaternion.copy(q); this.root.add(m); const it: Item = { b, m, p: new THREE.Vector3(x, y, z), q, kind, life: o.life ?? Infinity, hp: 1 }; this.items.push(it); return it;
  }
  private ends: RAPIER.Collider[] = [];
  /** the paper walls stand, or the platform is open */
  walled(on: boolean) { this.ends.forEach(c => c.setEnabled(on)); }
  private wood = new THREE.MeshStandardMaterial({ color: '#7a5a40', roughness: 0.9 }); private paper = new THREE.MeshStandardMaterial({ color: '#f0e2c0', emissive: '#6a5230', side: THREE.DoubleSide });
  private props() {
    const crate = this.tex(128, 128, c => { c.fillStyle = '#7d5c41'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#866447' : '#71523a'; c.fillRect(8, 8 + i * 28, 112, 27); c.fillStyle = '#2a1c14'; c.fillRect(8, 34 + i * 28, 112, 2); } c.fillStyle = '#5a402c'; c.fillRect(0, 0, 128, 10); c.fillRect(0, 118, 128, 10); c.fillRect(0, 0, 10, 128); c.fillRect(118, 0, 10, 128); c.fillStyle = '#1b130e'; c.font = '700 44px "Dela Gothic One",serif'; c.textAlign = 'center'; c.fillText('骨', 64, 80); }), cm = new THREE.MeshStandardMaterial({ map: crate, roughness: 0.9 });
    const cr = (x: number, y: number, z: number, ry: number) => this.item(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), cm), RAPIER.ColliderDesc.cuboid(0.25, 0.25, 0.25), x, y, z, 'crate', { ry, mass: 60 }); cr(3.75, 0.25, -1.15, 0.12); cr(4.3, 0.25, -1.2, -0.1); cr(4.02, 0.75, -1.18, 0.3); cr(-6.6, 0.25, -0.9, 0.2); cr(6.7, 0.25, -0.9, -0.25);
    const kegT = this.tex(256, 128, c => { c.fillStyle = '#d9cba4'; c.fillRect(0, 0, 256, 128); for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(120,92,50,.25)'; c.fillRect(Math.random() * 256, 0, 1.4, 128); } c.fillStyle = '#6b4a26'; for (const y of [10, 60, 112]) c.fillRect(0, y, 256, 5); c.fillStyle = '#a32a22'; c.font = '700 54px "Dela Gothic One",serif'; c.textAlign = 'center'; for (const x of [64, 192]) c.fillText('鬼', x, 84); }), km = [new THREE.MeshStandardMaterial({ map: kegT, roughness: 0.95 }), this.wood, this.wood];
    const keg = (x: number, y: number, z: number, ry: number) => this.item(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.42, 20), km), RAPIER.ColliderDesc.cylinder(0.21, 0.2), x, y, z, 'keg', { ry, mass: 70 }); [[-4.45, 0], [-4.0, 1], [-3.55, 2]].forEach(([x, r]) => keg(x, 0.21, -1.25, r)); keg(-4.23, 0.63, -1.25, 0.6); keg(-3.78, 0.63, -1.25, 1.4); keg(-4.0, 1.05, -1.25, 2.2);
    const dT = this.tex(256, 128, c => { c.fillStyle = '#b32a21'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#e8dcc2'; c.beginPath(); c.ellipse(64, 58, 27, 30, 0, 0, 7); c.fill(); c.fillStyle = '#121015'; for (const s of [-1, 1]) { c.beginPath(); c.arc(64 + s * 11, 54, 4.5, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = '#121015'; c.beginPath(); c.moveTo(64 + s * 4, 42); c.quadraticCurveTo(64 + s * 14, 33, 64 + s * 23, 44); c.stroke(); } c.fillRect(55, 72, 18, 3); c.strokeStyle = '#d9a63a'; c.lineWidth = 4; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(64 + s * 34, 80); c.quadraticCurveTo(64 + s * 26, 104, 64 + s * 8, 108); c.stroke(); } });
    const dm = new THREE.MeshStandardMaterial({ map: dT, roughness: 0.6 }), dar = (x: number, y: number, z: number, r: number, ry: number) => { const g = new THREE.SphereGeometry(r, 24, 18); g.scale(1, 1.08, 1); this.item(new THREE.Mesh(g, dm), RAPIER.ColliderDesc.ball(r), x, y, z, 'daruma', { ry, mass: 60, com: -r * 0.62 }); }; dar(-0.05, 0.19, -1.35, 0.19, -1.5); dar(0.42, 0.14, -1.2, 0.14, -1.7); dar(3.2, 0.16, -1.25, 0.16, -1.4); dar(4.02, 1.15, -1.18, 0.14, -1.6);
    const cc = ['#b8443a', '#3f7f74', '#c79a3c', '#46688c']; for (let i = 0; i < 9; i++) this.item(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.13, 12), new THREE.MeshStandardMaterial({ color: cc[i % 4], roughness: 0.35, metalness: 0.3 })), RAPIER.ColliderDesc.cylinder(0.065, 0.035), 4.95 + (i % 5) * 0.2, 0.07 + (i > 4 ? 0.14 : 0), -1.55 + (i % 2) * 0.09, 'can', { mass: 500 });
  }
  lanterns(list: { g: THREE.Group; ph: number }[]) { for (const { g, ph } of list) { const p = g.position, a = this.W.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(p.x, p.y, p.z)), b = this.W.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y - 0.62, p.z).setAngularDamping(0.55).setLinearDamping(0.1)); this.W.createCollider(RAPIER.ColliderDesc.capsule(0.12, 0.2).setDensity(22).setRestitution(0.3).setCollisionGroups(G(PROP, PROP | DOLL | FIGHTER)), b); this.W.createImpulseJoint(RAPIER.JointData.spherical(V(0, 0, 0), V(0, 0.62, 0)), a, b, true); this.lamps.push({ b, g, ph }); } }
  /** a paper wall becomes its own frame and paper, all of it loose */
  shatter(side: number) {
    const x = side * 7.4, plank = (w: number, h: number, d: number, y: number, z: number, m: THREE.Material, mass: number) => { const it = this.item(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2), x + (Math.random() - 0.5) * 0.1, y, z, 'bit', { mass, life: 7 + Math.random() * 3 }); it.b.setLinvel(V(-side * (1 + Math.random() * 5.5), 1 + Math.random() * 3.5, (Math.random() - 0.4) * 3), true); it.b.setAngvel(V((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14), true); if (m === this.paper) it.b.setLinearDamping(2.2); };
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { plank(0.035, 0.6, 0.035, 0.35 + j * 0.6, -2.3 + i * 1.5, this.wood, 260); plank(0.035, 0.035, 0.7, 0.35 + j * 0.6, -1.7 + i * 1.5, this.wood, 260); if (j < 3) plank(0.006, 0.34 + Math.random() * 0.2, 0.3 + Math.random() * 0.25, 0.5 + j * 0.7, -1.8 + i * 1.5 + Math.random() * 0.5, this.paper, 60); }
  }
  /** shove everything near a point outward. Crates caught close by come apart */
  blast(x: number, y: number, power: number, r = 3) {
    for (const it of [...this.items]) { const p = it.b.translation(), dx = p.x - x, dy = p.y - y + 0.7, dz = p.z, d = Math.hypot(dx, dy, dz); if (d > r) continue; const k = power * (1 - d / r); if (it.kind === 'crate' && k > 3.2) { this.smash(it, dx, power); continue; } const m = it.b.mass() * k / Math.max(d, 0.3); it.b.applyImpulse(V(dx * m, (Math.abs(dy) * 0.6 + 0.5) * m, dz * m * 0.35), true); it.b.applyTorqueImpulse(V(0, 0, -dx * m * 0.03), true); }
    for (const l of this.lamps) { const p = l.b.translation(), dx = p.x - x, d = Math.hypot(dx, p.y - y, p.z); if (d < r + 1.5) { const m = l.b.mass() * power * 0.55 * (1 - d / (r + 1.5)); l.b.applyImpulse(V((dx || 0.2) / d * m, m * 0.2, -m * 0.4), true); } }
  }
  private smash(it: Item, dx: number, power: number) { const p = it.b.translation(); this.drop(it, true); this.onKnock(1, 'crate'); for (let i = 0; i < 10; i++) { const w = i % 2 ? 0.46 : 0.09, h = i % 2 ? 0.09 : 0.46; const b = this.item(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), this.wood), RAPIER.ColliderDesc.cuboid(w / 2, h / 2, 0.015), p.x + (Math.random() - 0.5) * 0.4, Math.max(0.1, p.y + (Math.random() - 0.5) * 0.4), p.z + (Math.random() - 0.5) * 0.4, 'bit', { life: 9, ry: Math.random() * 6 }); b.b.setLinvel(V(Math.sign(dx) * (0.5 + Math.random() * power * 0.6), 1.5 + Math.random() * 3, (Math.random() - 0.4) * 2.5), true); b.b.setAngvel(V(Math.random() * 9, Math.random() * 9, Math.random() * 9), true); } }
  private drop(it: Item, hide = false) { if (hide && it.kind === 'crate') { it.b.setEnabled(false); it.m.visible = false; return; } this.W.removeRigidBody(it.b); this.root.remove(it.m); (it.m as THREE.Mesh).geometry?.dispose(); this.items.splice(this.items.indexOf(it), 1); }
  tidy() { for (const it of [...this.items]) { if (it.kind === 'bit') { this.drop(it); continue; } it.b.setEnabled(true); it.m.visible = true; it.b.setTranslation(it.p, true); it.b.setRotation(it.q, true); it.b.setLinvel(V(0, 0, 0), true); it.b.setAngvel(V(0, 0, 0), true); } this.dolls.forEach(d => { d.stop(); d.w = 0; }); }
  /** where the fighters' bodies, fists and feet are, so they can knock things about */
  hull(i: number, x: number, y: number, limbs: THREE.Vector3[], solid: boolean) { this.hulls[i].forEach((b, k) => { const p = !solid ? V(0, -9 - k, i * 3) : k ? V(limbs[k - 1].x, limbs[k - 1].y, limbs[k - 1].z) : V(x, y + 0.85, 0); b.setNextKinematicTranslation(p); }); }
  update(dt: number, each: () => void) {
    this.t += dt; this.acc = Math.min(this.acc + dt, 0.05); this.quiet = Math.max(0, this.quiet - dt); while (this.acc >= 1 / 60 - 1e-6) { this.acc -= 1 / 60; each(); for (const l of this.lamps) { const m = l.b.mass(); l.b.applyImpulse(V(Math.sin(this.t * 1.3 + l.ph) * m * 0.006, 0, Math.sin(this.t * 0.9 + l.ph * 2) * m * 0.004), true); } this.W.step(); }
    for (const it of [...this.items]) { it.life -= dt; const p = it.b.translation(), q = it.b.rotation(); it.m.position.set(p.x, p.y, p.z); it.m.quaternion.set(q.x, q.y, q.z, q.w); if (it.life < 0.4 && it.kind === 'bit') it.m.scale.setScalar(Math.max(0.01, it.life / 0.4)); if (it.life <= 0) this.drop(it); else if (p.y < -3 && it.kind !== 'bit') it.b.setEnabled(false); /* it knocks when its speed jumps, so when something hits it or it lands. Never for merely moving: a crate that fell off the edge would knock forever */ if (it.kind !== 'bit') { const v = it.b.linvel(), w = it.was; if (w && it.b.isEnabled() && this.quiet <= 0 && Math.hypot(v.x - w.x, v.y - w.y, v.z - w.z) > 1.8) { this.quiet = 0.12; this.onKnock(0.5, it.kind); } it.was = { x: v.x, y: v.y, z: v.z }; } }
    for (const l of this.lamps) { const q = l.b.rotation(); l.g.quaternion.set(q.x, q.y, q.z, q.w); }
  }
}
