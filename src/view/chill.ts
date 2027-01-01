// Standing about with nobody to fight: weight on one leg and then the other, hands where that person would put them, and a hand that comes up and moves with the words when they are the one talking.
import type { PartialPose, Pose } from './poser';
const { sin, max, min, tanh } = Math, smooth = (x: number) => { x = max(0, min(1, x)); return x * x * (3 - 2 * x); };
/** hands at rest, one hand for talking with, and how much that person moves. shift: how far the weight goes over, nod: the head, busy: the hands */
interface Way { stand: PartialPose; talk: PartialPose; shift: number; nod: number; busy: number; pace: number }
const LEGS: PartialPose = { fx: 0.07, fz: -0.105, gx: -0.03, gz: 0.11, fy: 0, gy: 0, fp: 0, gp: 0, hx: 0.005, lean: 0, cp: 0.02, cr: 0, np: 0.04, ny: 0.05, yaw: 0.12, cy: -0.04, spin: 0, turn: 0, lift: 0, free: 0 };
const WAYS: Record<number, Way> = {
  // one hand at his jacket pocket, hip out, the other arm hanging loose. He talks with that hand, palm up, as if he were selling something
  17: { stand: { ...LEGS, hy: 0.955, fz: -0.12, gz: 0.135, cp: 0.05, np: -0.02, lx: 0.07, ly: 0.985, lz: -0.235, le: 0.12, rx: 0.05, ry: 0.90, rz: 0.32, re: 0.08 }, talk: { rx: 0.36, ry: 1.10, rz: 0.30, re: 0.1 }, shift: 1.3, nod: 1, busy: 1.2, pace: 1.3 },
  // weight on one leg, a hand on the strap of his basket, the bolo hanging. When he talks he opens the other hand
  9: { stand: { ...LEGS, hy: 0.95, fz: -0.115, gz: 0.125, cp: 0.09, np: 0.02, lx: 0.2, ly: 1.2, lz: -0.14, le: 0.4, rx: 0.03, ry: 0.9, rz: 0.36, re: 0.1 }, talk: { rx: 0.3, ry: 1.02, rz: 0.34, re: 0.1 }, shift: 1, nod: 1.1, busy: 0.6, pace: 0.7 },
  // arms hanging loose. He talks with one open hand, low
  0: { stand: { ...LEGS, hy: 0.964, lx: 0.1, ly: 0.915, lz: -0.3, le: 0.12, rx: 0.06, ry: 0.905, rz: 0.31, re: 0.1 }, talk: { rx: 0.33, ry: 1.07, rz: 0.29, re: 0.08 }, shift: 1, nod: 0.8, busy: 0.8, pace: 1 },
  // both thumbs in his belt, feet apart, chin up. When he talks he points things out
  1: { stand: { ...LEGS, hy: 0.96, fz: -0.135, gz: 0.14, cp: -0.04, lx: 0.17, ly: 0.985, lz: -0.19, le: 0.3, rx: 0.16, ry: 0.985, rz: 0.2, re: 0.3 }, talk: { rx: 0.4, ry: 1.2, rz: 0.22, re: 0.2 }, shift: 0.7, nod: 1, busy: 1, pace: 0.85 },
  // hands folded at the waist, very straight
  2: { stand: { ...LEGS, hy: 0.966, fx: 0.05, fz: -0.06, gx: -0.02, gz: 0.07, cp: -0.03, np: 0.02, lx: 0.25, ly: 1.02, lz: -0.045, le: 0.12, rx: 0.27, ry: 1.03, rz: 0.04, re: 0.12 }, talk: { rx: 0.33, ry: 1.22, rz: 0.25, re: 0.1 }, shift: 0.6, nod: 0.6, busy: 0.7, pace: 0.8 },
  // one hand resting on the hilt, the other one hanging
  5: { stand: { ...LEGS, hy: 0.963, lx: 0.22, ly: 1.03, lz: -0.23, le: 0.3, rx: 0.05, ry: 0.885, rz: 0.32, re: 0.08 }, talk: { rx: 0.33, ry: 1.08, rz: 0.27, re: 0.1 }, shift: 0.8, nod: 0.5, busy: 0.45, pace: 0.75 },
  // the conductor, as a person: straight back, arms at his sides. He talks with a white glove
  7: { stand: { ...LEGS, hy: 0.968, fz: -0.1, gz: 0.1, cp: -0.05, np: 0.03, lx: 0.06, ly: 0.92, lz: -0.34, le: 0.12, rx: 0.07, ry: 0.92, rz: 0.34, re: 0.12 }, talk: { rx: 0.36, ry: 1.2, rz: 0.27, re: 0.15 }, shift: 0.6, nod: 1.1, busy: 1.1, pace: 1.1 },
  // the bride, as a person: sleeves folded in front of her
  8: { stand: { ...LEGS, hy: 0.966, fx: 0.04, fz: -0.06, gx: -0.02, gz: 0.065, cp: 0, np: 0.08, lx: 0.27, ly: 1.03, lz: -0.05, le: 0.16, rx: 0.29, ry: 1.045, rz: 0.045, re: 0.16 }, talk: { rx: 0.33, ry: 1.2, rz: 0.2, re: 0.12 }, shift: 0.7, nod: 0.9, busy: 0.6, pace: 0.75 },
  // Goro: feet wide, arms hanging out from a body that leaves no room for them. When he talks he uses the whole hand
  10: { stand: { ...LEGS, hy: 0.95, fz: -0.17, gz: 0.175, fx: 0.06, cp: -0.05, np: 0.1, lx: 0.12, ly: 0.93, lz: -0.44, le: 0.3, rx: 0.12, ry: 0.93, rz: 0.44, re: 0.3 }, talk: { rx: 0.42, ry: 1.14, rz: 0.34, re: 0.3 }, shift: 0.8, nod: 0.7, busy: 0.9, pace: 0.7 },
  // Shizue: straight as a rule, one hand on the hilt. She talks with two fingers and nothing else
  14: { stand: { ...LEGS, hy: 0.966, fz: -0.08, gz: 0.085, cp: -0.05, np: 0.02, lx: 0.20, ly: 1.03, lz: -0.21, le: 0.3, rx: 0.05, ry: 0.90, rz: 0.31, re: 0.1 }, talk: { rx: 0.34, ry: 1.10, rz: 0.24, re: 0.1 }, shift: 0.5, nod: 0.5, busy: 0.4, pace: 0.7 },
  // the twins: a hand in a pocket, the other one never still
  15: { stand: { ...LEGS, hy: 0.958, fz: -0.11, gz: 0.115, cp: 0.04, lx: 0.10, ly: 0.96, lz: -0.215, le: 0.45, rx: 0.07, ry: 0.91, rz: 0.31, re: 0.1 }, talk: { rx: 0.32, ry: 1.24, rz: 0.28, re: 0.1 }, shift: 1.2, nod: 1.3, busy: 1.2, pace: 1.35 },
  16: { stand: { ...LEGS, hy: 0.955, fz: -0.15, gz: 0.155, cp: -0.05, lx: 0.12, ly: 0.93, lz: -0.33, le: 0.3, rx: 0.12, ry: 0.93, rz: 0.33, re: 0.3 }, talk: { rx: 0.38, ry: 1.14, rz: 0.26, re: 0.2 }, shift: 0.8, nod: 0.8, busy: 0.8, pace: 0.9 },
  // the flower in one hand, the other behind her, up and down on her toes
  6: { stand: { ...LEGS, hy: 0.963, fx: 0.04, fz: -0.07, gx: 0, gz: 0.075, lx: 0.24, ly: 1.12, lz: -0.14, le: 0.1, rx: -0.05, ry: 0.92, rz: 0.27, re: 0.2 }, talk: { rx: 0.32, ry: 1.27, rz: 0.24, re: 0.2 }, shift: 1.1, nod: 1.4, busy: 1.2, pace: 1.35 },
};
/** t: their own clock. says: 0 listening, 1 talking */
export function chill(P: Pose, who: number, t: number, says: number): Pose {
  const w = WAYS[who] ?? WAYS[0], u = t * w.pace + who * 5.3, o = { ...P, ...w.stand } as Pose;
  const over = tanh(2.6 * sin(u * 0.31)) * w.shift; o.hz += 0.03 * over; o.roll = -0.045 * over; o.cr = 0.055 * over; o.hy -= 0.008 * Math.abs(over); o.yaw += 0.05 * sin(u * 0.23); o.ny += 0.07 * sin(u * 0.37 + 1) * (1 - says * 0.6);
  o.np += 0.05 * smooth(sin(u * 0.55 + 2) * 6 - 5) * sin(u * 7) * (1 - says) * w.nod; // a listener nods now and then
  if (says > 0) { const up = says * w.busy * smooth(0.45 + 0.9 * sin(u * 1.15) + 0.35 * sin(u * 2.7 + 1)), k = min(1, up); for (const q of ['rx', 'ry', 'rz', 're'] as const) o[q] += (w.talk[q]! - o[q]) * k; o.ry += 0.03 * sin(u * 5.6) * k; o.rx += 0.03 * sin(u * 4.3 + 1) * k; o.cy -= 0.07 * k; o.lean += 0.025 * says; o.np += says * w.nod * 0.035 * sin(u * 4.1); o.ny += says * 0.05 * sin(u * 1.9); o.cr += says * 0.015 * sin(u * 2.3); }
  if (who === 6) { const b = max(0, sin(u * 1.9)) ** 2 * 0.022; o.hy += b; o.fp = o.gp = b * 9; o.fy = o.gy = b * 0.95; }
  return o;
}
