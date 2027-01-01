// Feet that stay where they were put. While he strikes, blocks or is hit, a foot on the ground holds its spot as the body travels over it, and when it is left too far from where the pose wants it, it is picked up and set down again. Picture only: the fight never reads it.
import type { Pose } from './poser';

interface Foot { x: number; z: number; was: [number, number] | null; t: number; from: [number, number] }
const STEP = 0.1, FAR = 0.15, FEET = [['fx', 'fy', 'fz'], ['gx', 'gy', 'gz']] as const;
export class Plant {
  private feet: Foot[] = [0, 1].map(() => ({ x: 0, z: 0, was: null, t: 1, from: [0, 0] }));
  /** dx: how far the body moved forward since the last frame, in its own size. on: false when his feet are doing something else, such as running */
  step(P: Pose, dx: number, dt: number, on: boolean): Pose {
    if (dt <= 0 || Math.abs(dx) > 0.6) { if (Math.abs(dx) > 0.6) this.feet.forEach(f => { f.was = null; f.x = f.z = 0; f.t = 1; }); return P; } const Q = { ...P }, other = [1, 0].map(i => this.feet[i].t);
    FEET.forEach(([x, y, z], i) => {
      const f = this.feet[i], down = on && P[y] < 0.05, was = f.was; f.was = [P[x], P[z]];
      if (!down || !was) { const k = Math.exp(-dt * 20); f.x *= k; f.z *= k; f.t = 1; Q[x] += f.x; Q[z] += f.z; return; }
      if (f.t < 1) { f.t = Math.min(1, f.t + dt / STEP); const k = 1 - f.t * f.t * (3 - 2 * f.t); f.x = f.from[0] * k; f.z = f.from[1] * k; Q[y] += 0.085 * Math.sin(Math.PI * f.t); }
      else { f.x += was[0] - P[x] - dx; f.z += was[1] - P[z]; const d = Math.hypot(f.x, f.z); if (d > FAR && (other[i] >= 1 || d > 0.3)) { f.t = 0; if (d > 0.4) { f.x *= 0.4 / d; f.z *= 0.4 / d; } f.from = [f.x, f.z]; } }
      Q[x] += f.x; Q[z] += f.z;
    });
    return Q;
  }
}
