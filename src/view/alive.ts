// Life between the drawn poses. Weight drags behind and overshoots, hands settle after a blow, and nobody ever stands still. It only changes the picture: the fight never reads it.
import type { Pose, PoseKey } from './poser';
/** [how fast it follows, how much it swings past]. The spine is heavy, the head and hands are loose */
const SPRING: [PoseKey[], number, number][] = [[['hx', 'hy', 'yaw', 'lean', 'roll'], 30, 0.62], [['cy', 'cp', 'cr'], 25, 0.5], [['ny', 'np'], 20, 0.46], [['lx', 'ly', 'lz', 'le'], 26, 0.44], [['rx', 'ry', 'rz', 're'], 24, 0.44]];
const HANDS = new Set<PoseKey>(['lx', 'ly', 'lz', 'rx', 'ry', 'rz']);
export class Alive {
  private x: Partial<Pose> = {}; private v: Partial<Pose> = {}; private clock: number;
  /** temper: how large the breathing and swaying are, and how quick */
  constructor(private temper: { breath: number; sway: number; pace: number; float: number }, seed = 0) { this.clock = seed; }
  /** at rest: breath in the chest, weight rolling from one foot to the other, the eyes and hands wandering a little, each to its own slow beat */
  private rest(P: Pose, k: number): Pose {
    const { breath, sway, pace, float } = this.temper, t = this.clock * pace, s = Math.sin, b = s(t * 2.5), w = s(t * 0.9) * 0.7 + s(t * 0.53 + 1) * 0.3, g = s(t * 0.41 + 2), o = { ...P };
    o.hy += k * (breath * 0.010 * b - Math.abs(w) * sway * 0.012); o.hx += k * sway * 0.026 * w; o.roll += k * sway * 0.045 * w; o.cr -= k * sway * 0.060 * w; o.yaw += k * sway * 0.07 * g; o.cy -= k * sway * 0.05 * g;
    o.cp -= k * breath * 0.035 * b; o.np += k * (breath * 0.030 * s(t * 2.5 - 0.6) + 0.03 * g); o.ny += k * 0.09 * s(t * 0.37);
    o.ly += k * (breath * 0.014 * s(t * 2.5 - 0.4) + float * 0.040 * s(t * 1.3)); o.ry += k * (breath * 0.016 * s(t * 2.5 - 0.9) + float * 0.050 * s(t * 1.1 + 1.7)); o.lx += k * float * 0.030 * s(t * 0.9 + 0.5); o.rx += k * float * 0.030 * s(t * 1.0 + 2.4); o.lz += k * float * 0.025 * s(t * 0.7); return o;
  }
  /** calm: 1 standing, 0 in the middle of something. exact: a blow is on its way, so the hands go where they are drawn */
  step(P: Pose, dt: number, calm: number, exact: boolean, snap: boolean): Pose {
    this.clock += dt; const T = calm > 0 ? this.rest(P, calm) : P, o = { ...T }, n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (const [keys, w, z] of SPRING) for (const q of keys) {
      const to = T[q], from = this.x[q]; if (from === undefined || snap || !(dt > 0)) { if (from === undefined || snap) { this.x[q] = to; this.v[q] = 0; } o[q] = this.x[q]!; continue; }
      if (exact && HANDS.has(q)) { this.v[q] = Math.max(-9, Math.min(9, (to - from) / dt)) * 0.45; this.x[q] = to; continue; } // the speed is kept, so the arm carries on past the mark once it has landed
      let x = from, v = this.v[q]!; for (let i = 0; i < n; i++) { v += (w * w * (to - x) - 2 * z * w * v) * h; x += v * h; } const d = Math.max(-0.35, Math.min(0.35, x - to)); this.x[q] = to + d; this.v[q] = v; o[q] = to + d;
    }
    return o;
  }
}
