// Turns a compact pose (hand and foot targets, body angles) into bone transforms.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { BI, BONES, CHAINS, DIM } from './rig';

export const POSE_KEYS = ['hx', 'hy', 'hz', 'yaw', 'lean', 'roll', 'cy', 'cp', 'cr', 'ny', 'np', 'nr', 'lx', 'ly', 'lz', 'rx', 'ry', 'rz', 'le', 're', 'fx', 'fy', 'fz', 'fp', 'gx', 'gy', 'gz', 'gp', 'spin', 'turn', 'lift', 'free', 'ls', 'lb', 'lo', 'lt', 'rs', 'rb', 'ro', 'rt', 'bx', 'by', 'bz'] as const;
export type PoseKey = typeof POSE_KEYS[number];
/** hx/hy/hz hips, yaw/lean/roll hips angles, c* chest, n* head (nr tips it to one side), l*,r* hands, le/re elbow flare, f* left foot, g* right foot, spin = body somersault, turn = body spin, lift = height. free: 1 lets the arms hang and swing from the shoulder instead of reaching for a point: l/r then s = upper arm forward, b = elbow bend, o = arm away from the body, t = forearm turned in across it, all in radians. b*: the way a sword points, for whoever carries one */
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
  /** how far the body has turned since the last step, in radians, so cloth is left behind in a turn */ twist = 0;
  /** the way the sword points, once the body has turned */ blade = new Vector3(1, 0, 0);
  pos = BONES.map(() => v()); quat = BONES.map(() => new Quaternion());
  private pts = CHAINS.map(c => c.links.map(l => new Vector3(...BONES[BI[l]].b)));
  private vel = CHAINS.map(c => c.links.map(() => v()));
  /** the way each hand points. It trails the forearm a little, as a loose wrist does */ private wrist = [new Vector3(NaN), new Vector3(NaN)]; private bend = [0, 0];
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
    this.blade.set(P.bx, P.by, P.bz).normalize().applyQuaternion(body);
    const hipC = new Vector3(P.hx, P.hy, P.hz), from = (o: Vector3, q: Quaternion, x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(q).add(o);
    const link = (o: Vector3, q: Quaternion, a: string, b: string) => bindA[BI[b]].clone().sub(bindA[BI[a]]).applyQuaternion(q).add(o);
    const spA = from(hipC, hq, 0, bindA[BI.spine].y - DIM.hipY, 0), chA = link(spA, sq, 'spine', 'chest'), nkA = link(chA, cq, 'chest', 'neck');
    const hdQ = cq.clone().slerp(e(P.yaw * 0.25 + P.ny, P.np, P.nr), 0.85), nkQ = cq.clone().slerp(hdQ, 0.5), hdA = link(nkA, nkQ, 'neck', 'head');
    const w = (q: Quaternion) => body.clone().multiply(q);
    this.rigid('hips', W(hipC.clone().add(new Vector3(0, -0.02, 0).applyQuaternion(hq))), w(hq)); this.rigid('spine', W(spA), w(sq)); this.rigid('chest', W(chA), w(cq)); this.rigid('neck', W(nkA), w(nkQ)); this.rigid('head', W(hdA), w(hdQ));
    const limb = (S: Vector3, T: Vector3, a: number, b: number, pole: Vector3) => {
      const d = T.clone().sub(S); let L = d.length(); const mx = (a + b) * 0.998, mn = Math.abs(a - b) + 0.02;
      if (L > mx) { T.copy(S).addScaledVector(d, mx / L); L = mx; } else if (L < mn) { L = mn; }
      d.normalize(); const x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x));
      const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return { E: S.clone().addScaledVector(d, x).addScaledVector(p, h), T, p };
    };
    const free = Math.max(0, Math.min(1, P.free)), hang = new Quaternion().setFromAxisAngle(Yb, -(P.yaw + P.cy) * 0.55); // arms turn with the shoulders, but only part of the way
    const small: [string, string, Vector3, Quaternion][] = [];
    for (const [s, S, hx, hy, hz, fl, fx, fy, fz, fp] of [[-1, 'L', P.lx, P.ly, P.lz, P.le, P.fx, P.fy, P.fz, P.fp], [1, 'R', P.rx, P.ry, P.rz, P.re, P.gx, P.gy, P.gz, P.gp]] as [number, string, number, number, number, number, number, number, number, number][]) {
      // shoulders reach toward the hand a little, unless the arm hangs freely
      const sh = from(chA, cq, 0, DIM.shoulderY - bindA[BI.chest].y, s * DIM.shoulderW), T = new Vector3(hx, hy, hz), pull = T.clone().sub(sh); sh.addScaledVector(pull.normalize(), 0.03 * (1 - free)); const pole = new Vector3(-0.35, -0.8 + fl, s * (0.35 + fl));
      if (free > 0) { // the elbow is a hinge: it only ever folds forward, in the plane the arm swings in
        const [a, b, out, inn] = s < 0 ? [P.ls, P.lb, P.lo, P.lt] : [P.rs, P.rb, P.ro, P.rt], way = (q: number, o: number) => new Vector3(Math.sin(q) * Math.cos(o), -Math.cos(q) * Math.cos(o), s * Math.sin(o)).applyQuaternion(hang);
        T.lerp(sh.clone().addScaledVector(way(a, out), DIM.upper).addScaledVector(way(a + b, out - (0.32 + inn) * Math.sin(b)), DIM.fore), free); pole.lerp(new Vector3(-Math.cos(a + b / 2), -Math.sin(a + b / 2), s * 0.12).applyQuaternion(hang), free);
      }
      { // the collarbone and shoulder blade go along with the arm: up as it lifts, forward as it reaches, back as it swings behind
        const d = T.clone().sub(sh).divideScalar(DIM.upper + DIM.fore).applyQuaternion(cq.clone().invert()), up = Math.max(0, d.y + 0.15); sh.add(new Vector3(0.034 * Math.max(-0.7, Math.min(1, d.x)), 0.04 * up + 0.006 * Math.abs(d.x), -s * (0.02 * up + 0.012 * Math.max(0, d.x))).applyQuaternion(cq)); }
      const A = limb(sh, T, DIM.upper, DIM.fore, pole);
      const flex = A.p.clone().negate(), wq = (x: Vector3) => x.clone().applyQuaternion(body);
      const ud = A.E.clone().sub(sh).normalize(), fd = A.T.clone().sub(A.E).normalize();
      this.aim('up' + S, W(sh.clone()), wq(ud), wq(flex)); this.aim('fo' + S, W(A.E.clone()), wq(fd), wq(flex)); 
      const si = s < 0 ? 0 : 1, h = this.wrist[si], loose = (0.1 + 0.3 * free) * (1 - 0.6 * Math.max(0, Math.min(1, (A.T.distanceTo(sh) / (DIM.upper + DIM.fore) - 0.6) / 0.25)) * (1 - free)); if (Number.isNaN(h.x)) h.copy(fd); h.lerp(fd, 1 - Math.exp(-dt * 24)).normalize(); { const a = h.angleTo(fd); if (a > loose) h.lerp(fd, 1 - loose / a).normalize(); } const lag = h.clone().sub(fd).dot(A.p);
      this.aim('ha' + S, W(A.T.clone()), wq(h), wq(flex)); this.bend[si] += (0.16 + Math.max(-0.12, Math.min(0.4, -lag * 1.6)) - this.bend[si]) * (1 - Math.exp(-dt * 14));
      { const cl = BI['cl' + S], at = link(chA, cq, 'chest', 'cl' + S), was = bindDir[cl].clone().applyQuaternion(cq), q = new Quaternion().setFromUnitVectors(was, sh.clone().sub(at).normalize()).multiply(cq); this.rigid('cl' + S, W(at), w(q)); small.push(['cl' + S, 'chest', v(), new Quaternion()]);
        const ha = this.quat[BI['ha' + S]], fi = ha.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), s * this.bend[si])); this.rigid('fi' + S, link(this.pos[BI['ha' + S]], ha, 'ha' + S, 'fi' + S), fi); small.push(['fi' + S, 'ha' + S, v(), new Quaternion()]); this.rigid('sl' + S, this.pos[BI['fo' + S]], this.quat[BI['fo' + S]]); small.push(['sl' + S, 'fo' + S, v(), new Quaternion()]); }
      const hp = from(hipC, hq, 0, -0.01, s * DIM.hipW), an = new Vector3(fx, fy + DIM.ankle, fz);
      const G = limb(hp, an, DIM.thigh, DIM.shin, new Vector3(1, 0.15, s * (0.28 - 0.25 * free) + P.yaw * 0.35 * (1 - free)).applyQuaternion(new Quaternion().setFromAxisAngle(Yb, -P.yaw * 0.3 * (1 - free))));
      const td = G.E.clone().sub(hp).normalize(), sd = G.T.clone().sub(G.E).normalize();
      this.aim('th' + S, W(hp.clone()), wq(td), wq(G.p)); this.aim('sh' + S, W(G.E.clone()), wq(sd), wq(G.p));
      const fy2 = s * (0.18 - 0.1 * free) + P.yaw * 0.55 * (1 - free), fd2 = new Vector3(Math.cos(fy2) * Math.cos(fp), -Math.sin(fp) - 0.33 * Math.cos(fp), Math.sin(fy2) * Math.cos(fp)).normalize();
      this.aim('ft' + S, W(G.T.clone()), wq(fd2), wq(Yb));
      { const ft = this.quat[BI['ft' + S]], k = 0.85 * Math.min(0.75, Math.max(0, fp)) * Math.max(0, Math.min(1, 1.6 - fy / 0.12)); this.rigid('to' + S, link(this.pos[BI['ft' + S]], ft, 'ft' + S, 'to' + S), ft.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), k))); small.push(['to' + S, 'ft' + S, v(), new Quaternion()]); } // the heel comes up, the toes stay down
    }
    // when he is thrown the big joints fall on their own, and the small ones go with them
    if (this.override) { for (const [a, b, p, q] of small) { const i = this.quat[BI[b]].clone().invert(); q.copy(i).multiply(this.quat[BI[a]]); p.copy(this.pos[BI[a]]).sub(this.pos[BI[b]]).applyQuaternion(i); } this.override(this.pos, this.quat); for (const [a, b, p, q] of small) { this.quat[BI[a]].copy(this.quat[BI[b]]).multiply(q); this.pos[BI[a]].copy(p).applyQuaternion(this.quat[BI[b]]).add(this.pos[BI[b]]); } }
    // cloth and hair. calf: how far back the legs reach at this height, while he is on his feet
    const legs = ['L', 'R'].map(S => ['th', 'sh', 'ft'].map(n => this.pos[BI[n + S]])), calf = Math.abs(P.spin) > 0.3 || legs[0][0].y < legs[0][2].y ? null : (y: number) => { let x = 9; for (const l of legs) for (let i = 0; i < 2; i++) { const a = l[i], b = l[i + 1], t = (a.y - y) / (a.y - b.y || 1e-6); if (t >= 0 && t <= 1) x = Math.min(x, a.x + (b.x - a.x) * t); else if (i && y < b.y) x = Math.min(x, b.x); } return x; };
    const sub = Math.max(1, Math.min(4, Math.round(dt * 120))), qOf = (n: string) => this.quat[BI[n]], g = -0.0022;
    CHAINS.forEach((c, ci) => {
      const rb = BI[c.root], L0 = c.links[0]; let q = qOf(c.root).clone();
      /* cloth hangs from the hips. A leg that comes forward pushes it along, one that goes back leaves most of it behind */ const push = (n: string, least: number, most: number) => { const d = bindDir[BI[n]].clone().applyQuaternion(qOf(n)).applyQuaternion(qOf('hips').clone().invert()).x; q.slerp(qOf(n), least + (most - least) * Math.max(0, Math.min(1, (d - 0.1) / 0.5))); }; if (L0 === 'kL1') push('thL', 0.5, 0.78); if (L0 === 'kR1') push('thR', 0.5, 0.78); if (L0 === 's1') push('thR', 0.3, 0.75);
      if (L0 === 'kB1') { const r = qOf('thL').clone().slerp(qOf('thR'), 0.5); q.slerp(r, 0.35); }
      const root = bindA[BI[L0]].clone().sub(bindA[rb]).multiplyScalar(c.root === 'head' ? 1.12 : 1).applyQuaternion(qOf(c.root)).add(this.pos[rb]);
      for (let k = 0; k < sub; k++) {
        let a = root;
        c.links.forEach((l, i) => {
          const b = BI[l], p = this.pts[ci][i], u = this.vel[ci][i];
          p.x -= dx / sub; p.y -= dy / sub; if (this.twist) p.applyAxisAngle(Yb, -this.twist / sub);
          const rest = bindDir[b].clone().applyQuaternion(q).multiplyScalar(bindLen[b]).add(a), t = performance.now() * 0.001;
          u.addScaledVector(rest.sub(p), c.stiff * (i ? 0.6 : 1)); u.y += g; u.x += wind * (0.4 + 0.6 * Math.sin(t * 2.1 + i + ci)) * 0.0006; u.z += Math.sin(t * 1.7 + ci * 2 + i) * 0.00008;
          u.multiplyScalar(c.drag); p.add(u); const d = p.clone().sub(a), n = d.length() || 1; p.copy(a).addScaledVector(d, bindLen[b] / n);
          if (L0 === 'kB1' && calf) { const x = Math.max(root.x - 0.62, calf(p.y) - 0.115); if (p.x > x) { p.x += (x - p.x) * 0.7; if (u.x > 0) u.x = 0; d.copy(p).sub(a).setLength(bindLen[b]); p.copy(a).add(d); } } a = p; // a leg pushes the cloth behind it, it doesn't come through
        });
      }
      let a = root; c.links.forEach((l, i) => { const p = this.pts[ci][i]; this.aim(l, a, p.clone().sub(a).normalize(), new Vector3(1, 0, 0).applyQuaternion(qOf(c.root))); a = p; });
    });
  }
}
export { bindA };
