// What a body does while people talk: a hand to the chest, a shrug, looking away. Laid over the relaxed stance, eased in and out.
import type { PartialPose, Pose, PoseKey } from './poser';
export type Gesture = 'still' | 'down' | 'away' | 'up' | 'slump' | 'lean' | 'recoil' | 'point' | 'shrug' | 'cross' | 'chest' | 'offer' | 'reach' | 'nape' | 'fist' | 'palm' | 'laugh' | 'bow' | 'jump' | 'wrist' | 'aim';
const { sin, abs, exp, max, min } = Math;
/** add: on top of whatever the body is doing. to: hands go here. x forward, y up, z to the right, in metres */
const MOVES: Record<Gesture, { add?: PartialPose; to?: PartialPose; /** seconds to get there */ ease?: number }> = {
  still: {}, down: { add: { np: 0.40, cp: 0.07, ny: 0.10 }, ease: 0.5 }, away: { add: { ny: 0.62, np: 0.17, cy: 0.10 }, ease: 0.45 }, up: { add: { np: -0.36, cp: -0.07 }, ease: 0.35 },
  slump: { add: { cp: 0.20, np: 0.30, hy: -0.012, lean: 0.05 }, to: { lx: 0.12, ly: 0.90, lz: -0.25, rx: 0.12, ry: 0.89, rz: 0.25 }, ease: 0.7 },
  lean: { add: { lean: 0.13, cp: 0.08, np: -0.05, hx: 0.05 }, to: { rx: 0.30, ry: 1.02, rz: 0.30, lx: 0.12, ly: 0.96, lz: -0.34 }, ease: 0.16 }, recoil: { add: { lean: -0.10, cp: -0.10, np: -0.08, hx: -0.05 }, to: { rx: 0.30, ry: 1.16, rz: 0.30, lx: 0.28, ly: 1.13, lz: -0.31 }, ease: 0.13 },
  point: { add: { cy: -0.22, lean: 0.05 }, to: { rx: 0.62, ry: 1.33, rz: 0.10, re: 0.15 }, ease: 0.2 }, shrug: { add: { nr: 0.12, np: -0.04 }, to: { lx: 0.27, ly: 1.12, lz: -0.40, le: 0.1, rx: 0.27, ry: 1.13, rz: 0.40, re: 0.1 }, ease: 0.28 },
  cross: { add: { cp: -0.03 }, to: { lx: 0.25, ly: 1.14, lz: 0.13, le: 0.35, rx: 0.29, ry: 1.19, rz: -0.13, re: 0.35 }, ease: 0.4 }, chest: { add: { np: 0.12 }, to: { rx: 0.19, ry: 1.27, rz: -0.03, re: 0.35 }, ease: 0.45 },
  /** Nishoto, pistols out */ aim: { add: { cy: -0.20, lean: 0.06, np: 0.04 }, to: { rx: 0.64, ry: 1.40, rz: 0.12, re: 0.1, lx: 0.16, ly: 0.98, lz: -0.26 }, ease: 0.14 },
  offer: { add: { lean: 0.03 }, to: { rx: 0.44, ry: 1.08, rz: 0.17, re: 0.1 }, ease: 0.35 }, reach: { add: { lean: 0.10, cy: -0.2, hx: 0.04 }, to: { rx: 0.60, ry: 1.28, rz: 0.09, re: 0.1 }, ease: 0.6 },
  nape: { add: { np: 0.16, ny: 0.32, nr: -0.08 }, to: { rx: -0.05, ry: 1.56, rz: 0.17, re: 1.1 }, ease: 0.4 }, fist: { add: { np: 0.14, cp: 0.06 }, to: { rx: 0.12, ry: 0.90, rz: 0.25, re: 0.1, lx: 0.11, ly: 0.91, lz: -0.25 }, ease: 0.3 },
  palm: { add: { np: 0.32, cp: 0.05 }, to: { rx: 0.21, ry: 1.53, rz: 0.04, re: 0.6 }, ease: 0.3 }, laugh: { add: { cp: -0.10, np: -0.20 }, to: { lx: 0.22, ly: 1.05, lz: -0.03, le: 0.4 }, ease: 0.25 },
  bow: { add: { lean: 0.42, cp: 0.12, np: 0.26, hx: -0.05 }, ease: 0.6 }, jump: { add: { np: -0.10 }, to: { lx: 0.12, ly: 1.62, lz: -0.32, rx: 0.12, ry: 1.64, rz: 0.32 }, ease: 0.12 },
  wrist: { add: { np: 0.40, cp: 0.06 }, to: { rx: 0.32, ry: 1.12, rz: -0.02, re: 0.3, lx: 0.30, ly: 1.06, lz: -0.10, le: 0.3 }, ease: 0.45 },
};
const HEAD = new Set<string>(['np', 'ny', 'nr', 'cp', 'cy']);
/** one person's body language: gestures fade over each other, and the head follows whoever they are looking at */
export class Manner {
  private on = new Map<Gesture, number>(); private t = 0; private ny = 0; private np = 0; /** how far the whole body has turned away from where it stood, in radians */ turn = 0;
  /** look: which way to turn the head and the body. rest: sitting or kneeling, where only the head and chest are free */
  step(P: Pose, dt: number, g: Gesture | undefined, look: { ny: number; np: number; turn: number } | null, rest = false): Pose {
    this.t += dt; if (g && !this.on.has(g)) this.on.set(g, 0); const o = { ...P }, k = 1 - exp(-dt * 6); this.ny += ((look?.ny ?? 0) - this.ny) * k; this.np += ((look?.np ?? 0) - this.np) * k; this.turn += ((look?.turn ?? 0) - this.turn) * (1 - exp(-dt * 4.5)); o.ny += this.ny; o.np += this.np;
    for (const [q, w0] of this.on) {
      const m = MOVES[q], w1 = max(0, min(1, w0 + (q === g ? 1 : -1) * dt / (m.ease ?? 0.35) * (q === g ? 1 : 0.7))); if (w1 <= 0 && q !== g) { this.on.delete(q); continue; } this.on.set(q, w1); const w = w1 * w1 * (3 - 2 * w1);
      for (const [a, v] of Object.entries(m.add ?? {}) as [PoseKey, number][]) if (!rest || HEAD.has(a)) o[a] += v * w; if (!rest) for (const [a, v] of Object.entries(m.to ?? {}) as [PoseKey, number][]) o[a] += (v - o[a]) * w;
      if (q === 'laugh') { const b = sin(this.t * 17) * 0.028 * w; o.cp += b; o.np += b; } if (q === 'point') o.ry += 0.02 * sin(this.t * 9) * w; if (q === 'fist') { const b = sin(this.t * 34) * 0.004 * w; o.rx += b; o.lx -= b; }
      if (q === 'jump' && !rest) { const b = abs(sin(this.t * 8.5)); o.hy += (0.045 * b - 0.012) * w; o.fy += 0.055 * b * w; o.gy += 0.055 * b * w; o.fp += 0.4 * b * w; o.gp += 0.4 * b * w; }
    }
    return o;
  }
}
