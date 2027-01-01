// Cecilia's body language: upright and unhurried, feet close under the gown, the hands do the talking. Same rules as Kaouma's poses, written from her own stance.
import type { PartialPose, Pose } from './poser';
import { MOVE_POSES, STANCE, type Key } from './poses';
export const CSTANCE: Pose = { ...STANCE, hx: 0, hy: 0.93, yaw: 0.6, lean: -0.02, cy: 0.06, cp: 0, cr: 0, ny: 0.4, np: 0.02, lx: 0.4, ly: 1.2, lz: -0.14, rx: 0.2, ry: 1.08, rz: 0.26, le: 0.1, re: 0.1, fx: 0.11, fz: -0.08, gx: -0.09, gz: 0.09 };
const P = (o: PartialPose): Pose => ({ ...CSTANCE, ...o });
const T = (total: number, ...k: Key[]): Key[] => [[0, CSTANCE], ...k, [total, CSTANCE, 'out']];
const left: PartialPose = { yaw: 1.0, cy: 0.25, lean: 0.08, hx: 0.04, lx: 0.72, ly: 1.36, lz: -0.04, rx: 0.06, ry: 1.0, rz: 0.36, fx: 0.2, gx: -0.16, gp: 0.3, ny: 0.1 };
const right: PartialPose = { yaw: -0.25, cy: -0.25, lean: 0.1, hx: 0.05, rx: 0.72, ry: 1.34, rz: 0.02, lx: 0.1, ly: 1.02, lz: -0.38, fx: 0.2, gx: -0.16, gp: 0.3, ny: 0 };
const both: PartialPose = { yaw: 0.35, lean: 0.12, hx: 0.06, lx: 0.68, ly: 1.34, lz: -0.1, rx: 0.68, ry: 1.3, rz: 0.1, fx: 0.24, gx: -0.2, gp: 0.4, ny: 0.15 };
const lance: PartialPose = { yaw: 0.9, cy: 0.2, lean: 0.06, hx: 0.02, hy: 0.89, lx: 0.72, ly: 1.34, lz: -0.02, rx: 0.42, ry: 1.3, rz: 0.12, fx: 0.24, gx: -0.22, gp: 0.3, ny: 0.1 };
const raised: PartialPose = { yaw: 0.4, cp: -0.16, lean: -0.06, hy: 0.95, lx: 0.28, ly: 1.82, lz: -0.34, rx: 0.12, ry: 1.82, rz: 0.38, np: -0.3, ny: 0.2, fx: 0.06, gx: -0.05 };
const judge: PartialPose = { yaw: 1.0, cy: 0.25, lean: 0.02, hy: 0.93, lift: 0.22, lx: 0.76, ly: 1.42, lz: -0.02, rx: -0.2, ry: 1.36, rz: 0.46, fx: 0.06, fy: 0.04, fp: 0.6, gx: -0.12, gy: 0.1, gp: 0.8, ny: 0.05, np: 0.02 };
Object.assign(MOVE_POSES, {
  cL1: T(34, [8, P({ yaw: 0.35, lx: 0.2, ly: 1.36, lz: -0.02, rx: 0.16, hy: 0.91 }), 'out'], [13, P(left), 'snap'], [20, P({ ...left, lx: 0.7, ly: 1.38 })]),
  cL2: T(33, [7, P({ yaw: 1.05, cy: 0.2, rx: 0.02, ry: 1.36, rz: 0.36, lx: 0.4, ly: 1.2, hy: 0.91 }), 'out'], [11, P(right), 'snap'], [19, P({ ...right, rx: 0.7, ry: 1.37 })]),
  cL3: T(44, [9, P({ ...raised, lx: 0.16, ly: 1.74, lz: -0.16, rx: 0.1, ry: 1.74, rz: 0.2 }), 'out'], [15, P(both), 'snap'], [25, P({ ...both, lx: 0.66, ly: 1.36 })]),
  cH1: T(56, [15, P({ yaw: 0.5, hy: 0.88, lean: -0.05, lx: 0.26, ly: 1.24, lz: -0.02, rx: 0.2, ry: 1.18, rz: 0.12, np: 0.12 }), 'out'], [21, P(lance), 'snap'], [40, P({ ...lance, hx: -0.02, lean: 0.02 })]),
  cU1: T(47, [11, P({ hy: 0.78, lean: 0.24, yaw: 0.5, lx: 0.3, ly: 0.82, lz: -0.22, rx: 0.2, ry: 0.8, rz: 0.26, np: 0.35, fx: 0.16, gx: -0.14 }), 'out'], [18, P(raised), 'snap'], [34, P({ ...raised, ly: 1.86, ry: 1.86 })]),
  cS1: T(72, [18, P({ yaw: 0.5, cp: -0.12, lean: -0.05, hy: 0.95, lift: 0.22, lx: 0.2, ly: 1.94, lz: -0.12, rx: 0.02, ry: 1.0, rz: 0.46, np: -0.12, ny: 0.35, fx: 0.05, fy: 0.02, fp: 0.6, gx: -0.1, gy: 0.08, gp: 0.8 }), 'out'], [23, P(judge), 'snap'], [50, P({ ...judge, lx: 0.72, hx: -0.03 })]),
  cJ1: [[0, P({ hy: 0.95, fx: 0.08, fy: 0.16, gx: -0.12, gy: 0.24, fp: 0.5, gp: 0.7 })], [6, P({ hy: 0.95, yaw: 0.9, lx: 0.3, ly: 1.4, rx: 0, ry: 1.7, rz: 0.3, fx: 0.06, fy: 0.16, gx: -0.16, gy: 0.28, gp: 0.8 }), 'out'], [9, P({ hy: 0.94, yaw: -0.2, lean: 0.24, rx: 0.62, ry: 1.02, rz: 0.04, lx: 0.02, ly: 1.3, lz: -0.42, fx: 0.04, fy: 0.16, gx: -0.2, gy: 0.3, gp: 0.8, np: 0.25 }), 'snap'], [32, P({ hy: 0.94, lean: 0.14, rx: 0.56, ry: 1.06, rz: 0.06, fx: 0.06, fy: 0.14, gx: -0.14, gy: 0.22, gp: 0.6 })]],
} satisfies Record<string, Key[]>);
const FALL = new Set(['air', 'splat', 'down', 'getup']), LEGS = new Set<keyof Pose>(['fx', 'gx', 'fz', 'gz', 'fy', 'gy']);
/** the shared walks, blocks and falls on her frame: shorter steps, so the gown is never pulled wide */
export function carryHer(p: Pose, st: string): Pose {
  if (st === 'move' || FALL.has(st)) return p; const o = {} as Pose; for (const n in p) { const q = n as keyof Pose; o[q] = CSTANCE[q] + (p[q] - STANCE[q]) * (LEGS.has(q) ? 0.55 : q === 'hy' ? 0.8 : 1); } return o;
}
