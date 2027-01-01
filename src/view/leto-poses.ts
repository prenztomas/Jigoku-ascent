// Leto's body language: a pickpocket who learned to fight by getting away. Weight on the balls of his feet, shoulders loose, one hand always a little out as if something might be lying there.
// b* is the way the handle of his whip points. The whip itself is a rope and follows by itself: lash.ts.
import type { PartialPose, Pose } from './poser';
import { MOVE_POSES, STANCE, type Key } from './poses';
export const LSTANCE: Pose = { ...STANCE, yaw: 0.72, cy: 0.08, cp: 0.14, lean: 0.08, hx: 0, hy: 0.858, ny: 0.42, np: -0.06, lx: 0.4, ly: 1.2, lz: -0.13, le: 0.05, rx: 0.1, ry: 0.97, rz: 0.42, re: 0.02, fx: 0.27, fz: -0.11, gx: -0.29, gz: 0.14, gp: 0.3, bx: 0.8, by: -0.3, bz: 0.5 };
const P = (o: PartialPose): Pose => ({ ...LSTANCE, ...o });
const T = (total: number, ...k: Key[]): Key[] => [[0, LSTANCE], ...k, [total, LSTANCE, 'out']];
// side arm, from behind his hip, the wrist last
const wind1: PartialPose = { yaw: 1.45, cy: 0.5, cp: 0.1, lean: -0.02, hx: -0.12, hy: 0.78, rx: -0.42, ry: 1.34, rz: 0.46, re: 0.6, bx: -0.75, by: 0.4, bz: 0.5, lx: 0.5, ly: 1.2, lz: -0.02, gx: -0.42, gp: 0.3 };
const cut1: PartialPose = { yaw: 0.15, cy: -0.1, cp: 0.14, lean: 0.22, hx: 0.18, hy: 0.75, rx: 0.72, ry: 1.3, rz: 0.1, re: 0.25, bx: 0.99, by: 0.05, bz: 0.05, lx: -0.1, ly: 1.02, lz: -0.36, fx: 0.58, gx: -0.46, gp: 0.8, ny: 0.15 };
const end1: PartialPose = { ...cut1, yaw: -0.3, cy: -0.4, rx: 0.5, ry: 1.2, rz: -0.18, bx: 0.4, by: -0.1, bz: -0.9, ny: 0.35 };
// back of the hand, off the left hip, his body unwinding under it
const wind2: PartialPose = { yaw: -0.5, cy: -0.5, cp: 0.2, lean: 0.24, hx: 0.06, hy: 0.7, rx: 0.16, ry: 1.16, rz: -0.24, re: 0.7, bx: -0.5, by: 0.1, bz: -0.86, lx: 0, ly: 0.98, lz: -0.36, fx: 0.5, gx: -0.4, gp: 0.7, ny: 0.5 };
const cut2: PartialPose = { yaw: 0.6, cy: 0.2, lean: 0.08, hx: 0.14, hy: 0.79, rx: 0.68, ry: 1.38, rz: 0.24, re: 0.3, bx: 0.97, by: 0.2, bz: 0.12, lx: -0.05, ly: 1.1, lz: -0.38, fx: 0.52, gx: -0.42, gp: 0.7 };
const end2: PartialPose = { ...cut2, yaw: 1.05, cy: 0.35, lean: 0, rx: 0.16, ry: 1.4, rz: 0.6, bx: 0.4, by: 0.25, bz: 0.85, ny: 0.15 };
// a full turn on the front foot and the whole rope comes over the top
const wind3: PartialPose = { yaw: 1.35, cy: 0.4, cp: -0.1, lean: -0.22, hx: -0.12, hy: 0.88, rx: -0.3, ry: 1.86, rz: 0.36, re: 0.5, bx: -0.8, by: 0.55, bz: 0.1, lx: 0.52, ly: 1.42, lz: -0.05, fx: 0.4, fy: 0.16, fp: -0.25, gx: -0.38, gp: 0.5, ny: 0.3, np: -0.1 };
const cut3: PartialPose = { yaw: 0.05, cy: -0.2, cp: 0.3, lean: 0.5, hx: 0.24, hy: 0.62, rx: 0.8, ry: 0.98, rz: 0.04, re: 0.15, bx: 0.95, by: -0.3, bz: 0, lx: -0.3, ly: 1.1, lz: -0.4, fx: 0.7, gx: -0.6, gp: 0.95, ny: 0.1, np: -0.3 };
const end3: PartialPose = { ...cut3, rx: 0.6, ry: 0.7, rz: -0.06, by: -0.55, bx: 0.8, hy: 0.6 };
// Blazing Retrieval: a fisherman's throw, both feet set, then he takes the rope in both hands and sits back into it
const aim: PartialPose = { yaw: 1.5, cy: 0.4, cp: 0.05, lean: -0.08, hx: -0.14, hy: 0.76, rx: -0.46, ry: 1.6, rz: 0.4, re: 0.6, bx: -0.7, by: 0.65, bz: 0.2, lx: 0.68, ly: 1.34, lz: 0.02, le: 0.1, fx: 0.46, gx: -0.5, gp: 0.4, ny: 0.1, np: -0.05 };
const cast: PartialPose = { yaw: -0.1, cy: -0.25, cp: 0.1, lean: 0.34, hx: 0.24, hy: 0.7, rx: 0.86, ry: 1.36, rz: 0.04, re: 0.1, bx: 1, by: 0.04, bz: 0, lx: -0.1, ly: 1.04, lz: -0.36, fx: 0.62, gx: -0.52, gp: 0.9, ny: 0.05, np: -0.1 };
const pull: PartialPose = { yaw: 1.25, cy: 0.35, cp: -0.1, lean: -0.36, hx: -0.22, hy: 0.66, rx: -0.14, ry: 1.16, rz: 0.34, re: 0.8, bx: 0.95, by: 0.2, bz: -0.1, lx: 0.38, ly: 1.16, lz: 0.12, le: 0.4, fx: 0.5, fp: -0.15, gx: -0.4, gp: 0.1, ny: 0.1, np: 0.05 };
// Flare Up: nearly sitting, then everything at once goes up
const low: PartialPose = { yaw: 1.1, cy: 0.35, cp: 0.34, lean: 0.46, hy: 0.56, rx: -0.3, ry: 0.72, rz: 0.44, re: 0.3, bx: -0.8, by: -0.4, bz: 0.4, lx: 0.4, ly: 0.84, lz: -0.05, fx: 0.46, gx: -0.5, gp: 0.8, np: -0.24 };
const up: PartialPose = { yaw: 0.35, cy: 0.15, cp: -0.24, lean: -0.24, hx: 0.08, hy: 0.96, rx: 0.34, ry: 1.98, rz: 0.16, re: 0.4, bx: 0.2, by: 0.98, bz: 0, lx: -0.3, ly: 1.1, lz: -0.42, fx: 0.34, gx: -0.28, gp: 1.0, np: -0.45 };
// Phoenix's Judgment: the rope goes round over his head, he looks at whoever it is for, and points
const whirl: PartialPose = { yaw: 1.0, cy: 0.2, cp: -0.16, lean: -0.1, hx: -0.04, hy: 0.86, rx: 0.02, ry: 2.0, rz: 0.24, re: 0.5, bx: 0, by: 1, bz: 0, lx: 0.44, ly: 1.02, lz: -0.24, fx: 0.4, gx: -0.4, gp: 0.2, ny: 0.3, np: 0.1 };
const point: PartialPose = { yaw: 0, cy: -0.15, cp: 0.06, lean: 0.2, hx: 0.16, hy: 0.76, rx: 0.74, ry: 1.34, rz: 0.06, re: 0.1, bx: 0.95, by: -0.3, bz: 0, lx: -0.28, ly: 1.16, lz: -0.42, fx: 0.56, gx: -0.5, gp: 0.7, ny: 0.1, np: 0.12 };
Object.assign(MOVE_POSES, {
  eL1: T(36, [9, P(wind1), 'out'], [14, P(cut1), 'snap'], [20, P(end1), 'out'], [24, P({ ...end1, hy: 0.78, ry: 1.12 })]),
  eL2: T(36, [8, P(wind2), 'out'], [13, P(cut2), 'snap'], [19, P(end2), 'out'], [24, P({ ...end2, hy: 0.81, ry: 1.3 })]),
  eL3: T(54, [13, P(wind3), 'out'], [16, P({ ...wind3, rx: -0.36, hy: 0.9 })], [20, P(cut3), 'snap'], [24, P(end3), 'out'], [38, P(end3)]),
  eH1: T(52, [11, P(aim), 'out'], [16, P({ ...aim, hx: -0.18, hy: 0.74 })], [20, P(cast), 'snap'], [25, P(cast)], [30, P(pull), 'snap'], [43, P({ ...pull, hx: -0.26 })]),
  eU1: T(45, [10, P(low), 'out'], [15, P({ ...up, hy: 0.84, ry: 1.5, rx: 0.66, bx: 0.8, by: 0.6, lean: 0 }), 'snap'], [19, P(up), 'out'], [30, P(up)]),
  eS1: T(58, [8, P(whirl), 'out'], [14, P({ ...whirl, rx: 0.12, rz: 0.1, hy: 0.88 })], [20, P({ ...whirl, rx: -0.08, rz: 0.3, yaw: 1.3 })], [26, P(point), 'snap'], [44, P(point)]),
  eJ1: [[0, P({ hy: 0.94, fx: 0.2, fy: 0.3, gx: -0.1, gy: 0.35 })], [6, P({ hy: 0.95, yaw: 1.2, lean: -0.24, rx: -0.3, ry: 1.84, rz: 0.4, bx: -0.7, by: 0.7, bz: 0.1, fx: 0.3, fy: 0.44, gx: -0.2, gy: 0.4, gp: 0.8 }), 'out'], [10, P({ hy: 0.92, yaw: 0, lean: 0.44, rx: 0.72, ry: 0.98, rz: 0.06, bx: 0.75, by: -0.66, bz: 0, lx: -0.25, ly: 1.24, lz: -0.4, fx: 0.34, fy: 0.42, gx: -0.36, gy: 0.5, gp: 1.1 }), 'snap'], [31, P({ hy: 0.92, yaw: -0.1, lean: 0.34, rx: 0.5, ry: 0.8, rz: -0.1, bx: 0.5, by: -0.85, bz: -0.1, fx: 0.24, fy: 0.3, gx: -0.2, gy: 0.36 })]],
} satisfies Record<string, Key[]>);
/** the shared walks, blocks and falls on his frame, the whip kept low and out to the side */
const FALL = new Set(['air', 'splat', 'down', 'getup']), LOW: PartialPose = { rx: -0.02, ry: 0.95, rz: 0.44, re: 0.02, bx: 0.55, by: -0.45, bz: 0.7 };
const HOLD: Record<string, PartialPose> = { dash: { ...LOW, lean: 0.64, cp: 0.24, bx: -0.8, bz: 0.5 }, bdash: LOW, block: { rx: 0.4, ry: 1.3, rz: 0.1, re: 0.6, bx: 0.15, by: 0.2, bz: -0.96, lx: 0.4, ly: 1.26, lz: -0.14 }, parry: { rx: 0.48, ry: 1.44, rz: 0.2, re: 0.5, bx: 0.3, by: 0.5, bz: -0.8, lx: 0.3, ly: 1.2, lz: -0.2 } };
export function carryWhip(p: Pose, st: string): Pose {
  if (st === 'move') return p; if (FALL.has(st)) return { ...p, bx: 0.5, by: 0.6, bz: 0.6 }; const o = {} as Pose; for (const n in p) { const q = n as keyof Pose; o[q] = p[q] - STANCE[q] + LSTANCE[q]; } return Object.assign(o, HOLD[st]);
}
/** between the fights: one hand by his pocket, the other hanging loose */
export const IDLING: PartialPose = { yaw: 0.35, cy: 0, hy: 0.93, lean: 0.04, cp: 0.12, ny: 0.3, np: -0.02, fx: 0.11, gx: -0.1, lx: 0.07, ly: 0.985, lz: -0.235, le: 0.12, rx: 0.05, ry: 0.9, rz: 0.32, re: 0.08 };
