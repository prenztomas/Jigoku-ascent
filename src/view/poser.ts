// Turns a compact pose (hand and foot targets, body angles) into bone transforms.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { BI, BONES, CHAINS, DIM } from './rig';

export const POSE_KEYS = ['hx', 'hy', 'hz', 'yaw', 'lean', 'roll', 'cy', 'cp', 'cr', 'ny', 'np', 'lx', 'ly', 'lz', 'rx', 'ry', 'rz', 'le', 're', 'fx', 'fy', 'fz', 'fp', 'gx', 'gy', 'gz', 'gp', 'spin', 'turn', 'lift'] as const;
export type PoseKey = typeof POSE_KEYS[number];
/** hx/hy/hz hips, yaw/lean/roll hips angles, c* chest, n* head, l*,r* hands, le/re elbow flare, f* left foot, g* right foot, spin = body somersault, turn = body spin, lift = height */
export type Pose = Record<PoseKey, number>;
export type PartialPose = Partial<Pose>;

const v = () => new Vector3();
const Yb = new Vector3(0, 1, 0);
const bindDir = BONES.map(b => new Vector3(...b.b).sub(new Vector3(...b.a)).normalize());
const bindA = BONES.map(b => new Vector3(...b.a));
const bindLen = BONES.map(b => new Vector3(...b.a).distanceTo(new Vector3(...b.b)));
const basis = (d: Vector3, pole: Vector3, m = new Matrix4()) => {
  const p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(d.y, -d.x, 0.01).addScaledVector(d, -0); p.normalize();
  return m.makeBasis(d, p, d.clone().cross(p));
};
const bindInv = BONES.map((b, i) => new Quaternion().setFromRotationMatrix(basis(bindDir[i], new Vector3(...b.pole))).invert());

export class Poser {
  /** lets the physics take over the skeleton before cloth and hair are solved */
  override?: (pos: Vector3[], quat: Quaternion[]) => void;
  pos = BONES.map(() => v()); quat = BONES.map(() => new Quaternion());
  private pts = CHAINS.map(c => c.links.map(l => new Vector3(...BONES[BI[l]].b)));
  private vel = CHAINS.map(c => c.links.map(() => v()));
  private aim(name: string, a: Vector3, dir: Vector3, pole: Vector3) {
    const i = BI[name]; this.pos[i].copy(a);
    this.quat[i].setFromRotationMatrix(basis(dir, pole)).multiply(bindInv[i]);
  }
  private rigid(name: string, a: Vector3, q: Quaternion) { const i = BI[name]; this.pos[i].copy(a); this.quat[i].copy(q); }

  /** dx: how far the body moved this step in its own space, which makes cloth and hair trail behind */
  solve(P: Pose, dx: number, dy: number, dt: number, wind = 0) {
    const e = (yaw: number, pitch: number, roll: number) => new Quaternion().setFromAxisAngle(Yb, -yaw)
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -pitch)).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), roll));
    const body = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), P.spin).multiply(new Quaternion().setFromAxisAngle(Yb, -P.turn));
    const pivot = new Vector3(P.hx, P.hy, P.hz), W = (p: Vector3) => p.sub(pivot).applyQuaternion(body).add(pivot).setY(p.y + P.lift);
    const hq = e(P.yaw, P.lean, P.roll), cq = hq.clone().multiply(e(P.cy, P.cp, P.cr)), sq = hq.clone().slerp(cq, 0.5);
    const hipC = new Vector3(P.hx, P.hy, P.hz), from = (o: Vector3, q: Quaternion, x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(q).add(o);
    const link = (o: Vector3, q: Quaternion, a: string, b: string) => bindA[BI[b]].clone().sub(bindA[BI[a]]).applyQuaternion(q).add(o);
    const spA = from(hipC, hq, 0, bindA[BI.spine].y - DIM.hipY, 0), chA = link(spA, sq, 'spine', 'chest'), nkA = link(chA, cq, 'chest', 'neck');
    const hdQ = cq.clone().slerp(e(P.yaw * 0.25 + P.ny, P.np, 0), 0.85), nkQ = cq.clone().slerp(hdQ, 0.5), hdA = link(nkA, nkQ, 'neck', 'head');
    const w = (q: Quaternion) => body.clone().multiply(q);
    this.rigid('hips', W(hipC.clone().add(new Vector3(0, -0.02, 0).applyQuaternion(hq))), w(hq)); this.rigid('spine', W(spA), w(sq)); this.rigid('chest', W(chA), w(cq)); this.rigid('neck', W(nkA), w(nkQ)); this.rigid('head', W(hdA), w(hdQ));
    const limb = (S: Vector3, T: Vector3, a: number, b: number, pole: Vector3) => {
      const d = T.clone().sub(S); let L = d.length(); const mx = (a + b) * 0.998, mn = Math.abs(a - b) + 0.02;
      if (L > mx) { T.copy(S).addScaledVector(d, mx / L); L = mx; } else if (L < mn) { L = mn; }
      d.normalize(); const x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x));
      const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return { E: S.clone().addScaledVector(d, x).addScaledVector(p, h), T, p };
    };
    for (const [s, S, hx, hy, hz, fl, fx, fy, fz, fp] of [[-1, 'L', P.lx, P.ly, P.lz, P.le, P.fx, P.fy, P.fz, P.fp], [1, 'R', P.rx, P.ry, P.rz, P.re, P.gx, P.gy, P.gz, P.gp]] as [number, string, number, number, number, number, number, number, number, number][]) {
      // shoulders reach toward the hand a little
      const sh = from(chA, cq, 0, DIM.shoulderY - bindA[BI.chest].y, s * DIM.shoulderW), T = new Vector3(hx, hy, hz), pull = T.clone().sub(sh); sh.addScaledVector(pull.normalize(), 0.03);
      const A = limb(sh, T, DIM.upper, DIM.fore, new Vector3(-0.35, -0.8 + fl, s * (0.35 + fl)));
      const flex = A.p.clone().negate(), wq = (x: Vector3) => x.clone().applyQuaternion(body);
      const ud = A.E.clone().sub(sh).normalize(), fd = A.T.clone().sub(A.E).normalize();
      this.aim('up' + S, W(sh.clone()), wq(ud), wq(flex)); this.aim('fo' + S, W(A.E.clone()), wq(fd), wq(flex)); this.aim('ha' + S, W(A.T.clone()), wq(fd), wq(flex));
      const hp = from(hipC, hq, 0, -0.01, s * DIM.hipW), an = new Vector3(fx, fy + DIM.ankle, fz);
      const G = limb(hp, an, DIM.thigh, DIM.shin, new Vector3(1, 0.15, s * 0.28 + P.yaw * 0.35).applyQuaternion(new Quaternion().setFromAxisAngle(Yb, -P.yaw * 0.3)));
      const td = G.E.clone().sub(hp).normalize(), sd = G.T.clone().sub(G.E).normalize();
      this.aim('th' + S, W(hp.clone()), wq(td), wq(G.p)); this.aim('sh' + S, W(G.E.clone()), wq(sd), wq(G.p));
      const fy2 = s * 0.18 + P.yaw * 0.55, fd2 = new Vector3(Math.cos(fy2) * Math.cos(fp), -Math.sin(fp) - 0.33 * Math.cos(fp), Math.sin(fy2) * Math.cos(fp)).normalize();
      this.aim('ft' + S, W(G.T.clone()), wq(fd2), wq(Yb));
    }
    this.override?.(this.pos, this.quat);
    // cloth and hair
    const sub = Math.max(1, Math.min(4, Math.round(dt * 120))), qOf = (n: string) => this.quat[BI[n]], g = -0.0022;
    CHAINS.forEach((c, ci) => {
      const rb = BI[c.root], L0 = c.links[0]; let q = qOf(c.root).clone();
      if (L0 === 'kL1') q.slerp(qOf('thL'), 0.72); if (L0 === 'kR1') q.slerp(qOf('thR'), 0.72); if (L0 === 's1') q.slerp(qOf('thR'), 0.85);
      if (L0 === 'kB1') { const r = qOf('thL').clone().slerp(qOf('thR'), 0.5); q.slerp(r, 0.35); }
      const root = bindA[BI[L0]].clone().sub(bindA[rb]).multiplyScalar(c.root === 'head' ? 1.12 : 1).applyQuaternion(qOf(c.root)).add(this.pos[rb]);
      for (let k = 0; k < sub; k++) {
        let a = root;
        c.links.forEach((l, i) => {
          const b = BI[l], p = this.pts[ci][i], u = this.vel[ci][i];
          p.x -= dx / sub; p.y -= dy / sub;
          const rest = bindDir[b].clone().applyQuaternion(q).multiplyScalar(bindLen[b]).add(a), t = performance.now() * 0.001;
          u.addScaledVector(rest.sub(p), c.stiff * (i ? 0.6 : 1)); u.y += g; u.x += wind * (0.4 + 0.6 * Math.sin(t * 2.1 + i + ci)) * 0.0006; u.z += Math.sin(t * 1.7 + ci * 2 + i) * 0.00008;
          u.multiplyScalar(c.drag); p.add(u); const d = p.clone().sub(a), n = d.length() || 1; p.copy(a).addScaledVector(d, bindLen[b] / n); a = p;
        });
      }
      let a = root; c.links.forEach((l, i) => { const p = this.pts[ci][i]; this.aim(l, a, p.clone().sub(a).normalize(), new Vector3(1, 0, 0).applyQuaternion(qOf(c.root))); a = p; });
    });
  }
}
export { bindA };
