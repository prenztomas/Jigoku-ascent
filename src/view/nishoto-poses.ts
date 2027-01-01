// Nishoto's body language: a big man with a trained, upright guard. Same rules as Kaouma's poses, written from his own stance.
import type { PartialPose, Pose } from './poser';
import { MOVE_POSES, STANCE, type Key } from './poses';
export const NSTANCE: Pose = { ...STANCE, yaw: 0.7, cy: 0.05, cp: 0.1, lean: 0.03, ny: 0.45, np: 0.06, hy: 0.87, lx: 0.4, ly: 1.31, lz: -0.02, rx: 0.22, ry: 1.28, rz: 0.18, le: 0.12, re: 0.02, fx: 0.24, fz: -0.12, gx: -0.24, gz: 0.15 };
/** pistols out, held low and ready */
export const READY: PartialPose = { yaw: 0.75, lx: 0.5, ly: 1.24, lz: -0.08, rx: 0.36, ry: 1.16, rz: 0.2, le: 0.05, re: 0.05, cp: 0.04 };
const P = (o: PartialPose): Pose => ({ ...NSTANCE, ...o });
const T = (total: number, ...k: Key[]): Key[] => [[0, NSTANCE], ...k, [total, NSTANCE, 'out']];
const G = (total: number, ...k: Key[]): Key[] => [[0, P(READY)], ...k, [total, P(READY), 'out']];
// both pistols level; kick: 0 at rest, 1 as the shot goes off
const aim = (l: number, r: number): Pose => P({ yaw: 0.55 + (r - l) * 0.12, cp: 0.02 - (l + r) * 0.05, lean: 0.03 - (l + r) * 0.05, ny: 0.3, np: 0.04, hy: 0.86, lx: 0.72 - l * 0.13, ly: 1.42 + l * 0.1, lz: -0.13, rx: 0.68 - r * 0.13, ry: 1.38 + r * 0.1, rz: 0.17, le: 0.02, re: 0.02, fx: 0.28, gx: -0.3, gp: 0.3 });
const cross: PartialPose = { yaw: -0.6, cy: -0.5, lean: 0.24, cp: 0.12, hx: 0.16, hy: 0.82, rx: 0.96, ry: 1.38, rz: -0.03, re: 0.25, lx: 0.12, ly: 1.36, lz: -0.2, fx: 0.42, gx: -0.38, gp: 0.7, ny: -0.1, np: -0.05 };
const jab: PartialPose = { yaw: 1.15, cy: 0.35, lean: 0.14, hx: 0.08, hy: 0.85, lx: 0.88, ly: 1.44, lz: 0, rx: 0.16, ry: 1.38, rz: 0.14, ny: 0.1, fx: 0.38, gx: -0.3, gp: 0.3 };
const hook: PartialPose = { yaw: -0.55, cy: -0.4, lean: 0.28, cp: 0.2, hx: 0.18, hy: 0.76, rx: 0.72, ry: 1.12, rz: -0.02, re: 0.6, lx: 0.12, ly: 1.4, lz: -0.2, fx: 0.42, gx: -0.36, gp: 0.7, np: -0.05 };
const loadR: PartialPose = { yaw: 1.25, cy: 0.35, hy: 0.82, rx: -0.12, ry: 1.2, rz: 0.36, re: 0.3, lx: 0.4, ly: 1.42, fx: 0.32 };
const loadL: PartialPose = { yaw: -0.15, cy: -0.35, hy: 0.82, lean: 0.12, lx: 0.02, ly: 1.24, lz: -0.32, le: 0.6, rx: 0.26, ry: 1.42, rz: 0.12, fx: 0.38, gx: -0.32 };
const lhook: PartialPose = { yaw: 1.35, cy: 0.45, lean: 0.18, hx: 0.16, hy: 0.81, lx: 0.68, ly: 1.44, lz: 0.08, le: 0.95, rx: 0.14, ry: 1.4, rz: 0.12, fx: 0.42, gx: -0.36, gp: 0.6, ny: 0.05 };
const over: PartialPose = { yaw: -0.75, cy: -0.6, lean: 0.42, cp: 0.24, hx: 0.24, hy: 0.76, rx: 1.0, ry: 1.3, rz: -0.06, re: 0.3, lx: 0.02, ly: 1.24, lz: -0.28, fx: 0.52, gx: -0.48, gp: 0.85, np: -0.15 };
const knee: PartialPose = { yaw: -0.1, cy: -0.1, lean: -0.1, hy: 0.88, gx: 0.3, gy: 0.72, gz: 0.1, gp: -0.2, fx: 0.06, lx: 0.3, ly: 1.36, rx: 0.02, ry: 1.2, rz: 0.36 };
const boot: PartialPose = { yaw: -0.5, cy: 0.15, lean: -0.36, cp: 0.12, hx: 0.12, hy: 0.88, gx: 1.0, gy: 0.98, gz: 0.02, gp: -1.25, fx: 0.08, lx: 0.2, ly: 1.28, lz: -0.28, rx: -0.2, ry: 1.12, rz: 0.36, np: -0.28, ny: 0.3 };
const elbow: PartialPose = { yaw: -0.1, cy: -0.2, lean: -0.06, hx: 0.14, hy: 0.95, rx: 0.36, ry: 1.88, rz: 0.08, re: 1.0, lx: 0.08, ly: 1.2, lz: -0.28, fx: 0.36, gx: -0.3, gp: 0.8, np: -0.15, ny: 0.3 };
Object.assign(MOVE_POSES, {
  nL1: T(25, [5, P({ yaw: 0.45, lx: 0.24, ly: 1.4 }), 'out'], [9, P(jab), 'snap'], [14, P({ ...jab, lx: 0.86 })]),
  nL2: T(30, [6, P(loadR), 'out'], [11, P(cross), 'snap'], [17, P({ ...cross, rx: 0.93 })]),
  nL3: T(40, [8, P({ ...loadR, hy: 0.74, lean: 0.2, ry: 1.0 }), 'out'], [14, P(hook), 'snap'], [22, P({ ...hook, rx: 0.68, ry: 1.18 })]),
  nLg: G(33, [9, aim(0, 0), 'out'], [13, aim(0, 0)], [15, aim(1, 0), 'snap'], [24, aim(0, 0), 'out']),
  nLh: G(34, [4, aim(0, 0), 'out'], [10, aim(0, 0)], [12, aim(0, 1), 'snap'], [22, aim(0, 0), 'out']),
  nH1: T(88, [9, P(loadR), 'out'], [16, P(cross), 'snap'], [20, P(cross)], [24, P(loadL), 'out'], [28, P(lhook), 'snap'], [32, P(lhook)], [37, P({ ...loadR, ry: 1.36, rx: -0.2, lean: -0.06 }), 'out'], [42, P(over), 'snap'], [47, P(over)], [54, P(knee), 'out'], [59, P(boot), 'snap'], [68, P({ ...boot, gx: 0.94 })], [77, P({ hy: 0.84, gx: 0.2, gy: 0.14, lean: 0.06 })]),
  nHg: G(70, [11, aim(0, 0), 'out'], [16, aim(0, 0)], [18, aim(1, 0), 'snap'], [24, aim(0.1, 0)], [26, aim(0, 1), 'snap'], [32, aim(0, 0.1)], [34, aim(1, 0), 'snap'], [40, aim(0.1, 0)], [42, aim(1, 1), 'snap'], [54, aim(0, 0), 'out']),
  nU1: T(42, [7, P({ hy: 0.7, lean: 0.36, yaw: 0.9, rx: 0.0, ry: 1.0, rz: 0.3, re: 0.6, lx: 0.3, ly: 1.24, gx: -0.36, gp: 0.6 }), 'out'], [13, P(elbow), 'snap'], [21, P({ ...elbow, ry: 1.92, hy: 0.97 })]),
  nS1: T(36, [12, P({ yaw: 0.75, hy: 0.8, lean: 0.2, cp: 0.3, np: 0.42, ny: 0.4, lx: 0.24, ly: 1.02, lz: -0.2, rx: 0.12, ry: 1.0, rz: 0.3 }), 'out'], [19, P({ yaw: 0.35, hy: 0.9, lean: 0.06, cp: -0.06, np: 0.12, ny: 0.12, lx: 0.2, ly: 0.98, lz: -0.36, rx: 0.14, ry: 0.98, rz: 0.38, le: 0.3, re: 0.3 }), 'snap'], [28, P({ yaw: 0.35, hy: 0.9, np: 0.12, ny: 0.12, lx: 0.2, ly: 1.0, lz: -0.36, rx: 0.14, ry: 1.0, rz: 0.38 })]),
  nJ1: [[0, P({ hy: 0.94, fx: 0.2, fy: 0.3, gx: -0.1, gy: 0.35 })], [5, P({ hy: 0.96, lean: -0.1, gx: 0.2, gy: 0.75, fx: -0.05, fy: 0.35 }), 'out'], [8, P({ hy: 0.94, yaw: 0.1, lean: -0.1, gx: 0.66, gy: 0.3, gz: 0.05, gp: -0.4, fx: -0.1, fy: 0.42, fp: 0.6, lx: 0.2, ly: 1.4, rx: -0.2, ry: 1.3, rz: 0.4 }), 'snap'], [30, P({ hy: 0.92, gx: 0.56, gy: 0.28, fx: -0.1, fy: 0.34 })]],
} satisfies Record<string, Key[]>);
/** the shared walks, blocks and falls, carried on his frame instead of Kaouma's */
const FALL = new Set(['air', 'splat', 'down', 'getup']);
export function carry(p: Pose, st: string, ready: number): Pose {
  if (st === 'move' || FALL.has(st)) return p; const o = {} as Pose, k = st === 'idle' || st === 'walk' ? ready : 0;
  for (const n in p) { const q = n as keyof Pose, b = NSTANCE[q] + (((READY as Pose)[q] ?? NSTANCE[q]) - NSTANCE[q]) * k; o[q] = p[q] - STANCE[q] + b; }
  if (st === 'block' || st === 'parry') { o.ly = p.ly + 0.08; o.ry = p.ry + 0.08; } if (st === 'hit') { o.ly = p.ly + 0.05; o.ry = p.ry + 0.05; } return o;
}
