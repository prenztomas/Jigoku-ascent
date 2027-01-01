// Mang Kanor's body language: a farmer, not a swordsman. Feet flat and wide, back a little bent, and every cut comes from the hips the way rice and wheat are cut.
// b* is the way his bolo points. His hat is wide, so raised hands go around it.
import type { PartialPose, Pose } from './poser';
import { MOVE_POSES, STANCE, type Key } from './poses';
export const KSTANCE: Pose = { ...STANCE, yaw: 0.7, cy: 0.08, cp: 0.16, lean: 0.12, hx: 0, hy: 0.83, ny: 0.45, np: -0.04, lx: 0.36, ly: 1.1, lz: -0.1, le: 0.25, rx: 0.16, ry: 0.94, rz: 0.36, re: 0.2, fx: 0.34, fz: -0.11, gx: -0.32, gz: 0.15, bx: 0.72, by: 0.3, bz: 0.62 };
const P = (o: PartialPose): Pose => ({ ...KSTANCE, ...o });
const T = (total: number, ...k: Key[]): Key[] => [[0, KSTANCE], ...k, [total, KSTANCE, 'out']];
// the first cut: flat at the waist, his left hand reaching out as if to hold the stalks
const wind1: PartialPose = { yaw: 1.3, cy: 0.42, lean: 0.14, hx: -0.07, hy: 0.78, rx: -0.26, ry: 1.12, rz: 0.42, re: 0.4, bx: -0.6, by: 0.18, bz: 0.78, lx: 0.48, ly: 1.06, lz: -0.04, le: 0.2, gx: -0.4 };
const cut1: PartialPose = { yaw: 0.2, cy: -0.05, cp: 0.2, lean: 0.24, hx: 0.14, hy: 0.74, rx: 0.64, ry: 1.12, rz: 0.16, re: 0.3, bx: 0.97, by: -0.02, bz: 0.24, lx: 0.1, ly: 1.02, lz: -0.34, fx: 0.54, gx: -0.42, gp: 0.5, ny: 0.15 };
const end1: PartialPose = { ...cut1, yaw: -0.3, cy: -0.32, rx: 0.46, ry: 1.1, rz: -0.2, bx: 0.05, by: 0.08, bz: -0.99, ny: 0.35 };
// back the other way, rising with the legs
const wind2: PartialPose = { yaw: -0.4, cy: -0.4, cp: 0.24, lean: 0.3, hx: 0.06, hy: 0.7, rx: 0.32, ry: 0.94, rz: -0.18, re: 0.5, bx: -0.35, by: -0.32, bz: -0.88, lx: 0, ly: 0.98, lz: -0.34, fx: 0.48, gx: -0.4, gp: 0.6, ny: 0.4 };
const cut2: PartialPose = { yaw: 0.45, cy: 0.12, lean: 0.14, hx: 0.14, hy: 0.78, rx: 0.66, ry: 1.28, rz: 0.16, re: 0.2, bx: 0.94, by: 0.3, bz: 0.12, lx: 0.02, ly: 1.02, lz: -0.36, fx: 0.52, gx: -0.42, gp: 0.6 };
const end2: PartialPose = { ...cut2, yaw: 1.05, cy: 0.42, cp: 0.04, lean: 0, hy: 0.82, rx: 0.2, ry: 1.56, rz: 0.5, bx: -0.1, by: 0.72, bz: 0.68, ny: 0.15 };
// the third, over the shoulder and down across, as if through a thick stem
const wind3: PartialPose = { yaw: 1.2, cy: 0.36, cp: 0, lean: -0.06, hx: -0.1, hy: 0.84, rx: -0.1, ry: 1.72, rz: 0.52, re: 0.5, bx: -0.6, by: 0.68, bz: 0.42, lx: 0.44, ly: 1.2, lz: -0.05, fx: 0.4, fy: 0.08, fp: -0.2, gx: -0.36, ny: 0.35 };
const cut3: PartialPose = { yaw: 0.05, cy: -0.2, cp: 0.3, lean: 0.42, hx: 0.2, hy: 0.64, rx: 0.72, ry: 0.98, rz: 0.04, re: 0.15, bx: 0.93, by: -0.34, bz: -0.1, lx: -0.12, ly: 1.02, lz: -0.38, fx: 0.62, gx: -0.56, gp: 0.8, ny: 0.15, np: -0.24 };
const end3: PartialPose = { ...cut3, rx: 0.46, ry: 0.72, rz: -0.18, bx: 0.5, by: -0.62, bz: -0.6, hy: 0.61 };
// Harvesting Strike: down low, all the way round, and one long sweep. He holds the end of it while the shadow does the same again
const brace: PartialPose = { yaw: 1.5, cy: 0.5, cp: 0.24, lean: 0.3, hx: -0.14, hy: 0.62, rx: -0.36, ry: 0.98, rz: 0.42, re: 0.35, bx: -0.88, by: -0.08, bz: 0.46, lx: 0.5, ly: 0.98, lz: 0, le: 0.2, fx: 0.48, gx: -0.54, gp: 0.45, ny: 0.4, np: -0.16 };
const reap: PartialPose = { yaw: 0.1, cy: -0.12, cp: 0.16, lean: 0.36, hx: 0.24, hy: 0.6, rx: 0.72, ry: 1.08, rz: 0.12, re: 0.12, bx: 0.98, by: 0.06, bz: 0.16, lx: -0.1, ly: 1.02, lz: -0.38, fx: 0.68, gx: -0.6, gp: 0.8, ny: 0.1, np: -0.2 };
const reaped: PartialPose = { ...reap, yaw: -0.55, cy: -0.46, rx: 0.32, ry: 1.3, rz: -0.36, bx: -0.35, by: 0.34, bz: -0.88, ny: 0.5 };
// Rising Sheaf: a scoop from the soil to over his head
const low: PartialPose = { yaw: 1.15, cy: 0.34, cp: 0.36, lean: 0.46, hy: 0.58, rx: -0.22, ry: 0.66, rz: 0.42, re: 0.3, bx: -0.72, by: -0.4, bz: 0.55, lx: 0.44, ly: 0.82, lz: -0.05, fx: 0.46, gx: -0.48, gp: 0.7, np: -0.24 };
const upMid: PartialPose = { yaw: 0.45, cy: 0.1, lean: 0.14, hx: 0.14, hy: 0.74, rx: 0.68, ry: 1.06, rz: 0.18, bx: 0.95, by: 0.05, bz: 0.15, lx: 0, ly: 0.98, lz: -0.34, fx: 0.5, gx: -0.4, gp: 0.6 };
const upEnd: PartialPose = { yaw: 0.5, cy: 0.2, cp: -0.06, lean: -0.12, hx: 0.08, hy: 0.93, rx: 0.42, ry: 1.86, rz: 0.46, re: 0.5, bx: 0.2, by: 0.96, bz: 0.15, lx: -0.12, ly: 0.98, lz: -0.38, fx: 0.34, gx: -0.28, gp: 0.8, np: -0.1 };
// the blessing: one knee down, a palm on the soil, then he lifts it with the wheat
const kneel: PartialPose = { yaw: 0.75, cy: 0.05, cp: 0.42, lean: 0.4, hx: 0, hy: 0.46, fx: 0.4, fz: -0.12, gx: -0.36, gz: 0.16, gy: 0.06, gp: 1.1, lx: 0.52, ly: 0.2, lz: -0.14, le: 0.1, rx: 0.12, ry: 0.72, rz: 0.4, re: 0.2, bx: 0.6, by: -0.5, bz: 0.6, ny: 0.3, np: 0.16 };
const lift: PartialPose = { yaw: 0.7, cy: 0.05, cp: -0.06, lean: 0, hx: 0, hy: 0.84, lx: 0.52, ly: 1.4, lz: -0.2, le: 0.3, rx: 0.1, ry: 0.92, rz: 0.4, bx: 0.5, by: -0.6, bz: 0.6, ny: 0.3, np: -0.3 };
// Guardians: the bolo goes point down into the ground and his open hand calls the field up
const plant: PartialPose = { yaw: 0.75, cy: 0.1, cp: 0.36, lean: 0.34, hx: 0.02, hy: 0.64, rx: 0.34, ry: 0.86, rz: 0.28, re: 0.4, bx: 0.1, by: -0.99, bz: 0.05, lx: 0.3, ly: 0.8, lz: -0.3, le: 0.3, fx: 0.42, gx: -0.42, gp: 0.6, ny: 0.35, np: 0.1 };
const call: PartialPose = { yaw: 0.6, cy: 0, cp: -0.14, lean: -0.08, hx: 0, hy: 0.86, rx: 0.3, ry: 1.02, rz: 0.34, re: 0.3, bx: 0.1, by: -0.99, bz: 0.05, lx: 0.32, ly: 1.74, lz: -0.46, le: 0.5, fx: 0.36, gx: -0.36, ny: 0.4, np: -0.34 };
Object.assign(MOVE_POSES, {
  kL1: T(33, [9, P(wind1), 'out'], [13, P(cut1), 'snap'], [17, P(end1), 'out'], [24, P(end1)]),
  kL2: T(35, [9, P(wind2), 'out'], [14, P(cut2), 'snap'], [18, P(end2), 'out'], [25, P(end2)]),
  kL3: T(50, [13, P(wind3), 'out'], [16, P({ ...wind3, bx: -0.7, by: 0.6 })], [19, P(cut3), 'snap'], [23, P(end3), 'out'], [35, P(end3)]),
  kH1: T(48, [10, P(brace), 'out'], [15, P({ ...brace, hy: 0.58, yaw: 1.6 })], [19, P(reap), 'snap'], [24, P(reaped), 'out'], [41, P(reaped)]),
  kU1: T(44, [10, P(low), 'out'], [15, P(upMid), 'snap'], [19, P(upEnd), 'out'], [29, P(upEnd)]),
  kG1: T(40, [11, P(kneel), 'out'], [18, P(kneel)], [25, P(lift), 'out'], [33, P(lift)]),
  kS1: T(38, [8, P(plant), 'out'], [12, P({ ...plant, hy: 0.62 })], [18, P(call), 'out'], [30, P(call)]),
  kJ1: [[0, P({ hy: 0.94, fx: 0.2, fy: 0.3, gx: -0.1, gy: 0.35 })], [6, P({ hy: 0.95, yaw: 1.1, lean: -0.1, rx: -0.12, ry: 1.7, rz: 0.52, bx: -0.6, by: 0.7, bz: 0.35, fx: 0.3, fy: 0.42, gx: -0.2, gy: 0.4, gp: 0.8 }), 'out'], [10, P({ hy: 0.92, yaw: 0, lean: 0.4, rx: 0.68, ry: 1.0, rz: 0.06, bx: 0.8, by: -0.6, bz: 0, lx: -0.1, ly: 1.16, lz: -0.4, fx: 0.34, fy: 0.4, gx: -0.36, gy: 0.5, gp: 1.1 }), 'snap'], [31, P({ hy: 0.92, yaw: -0.1, lean: 0.34, rx: 0.46, ry: 0.8, rz: -0.12, bx: 0.4, by: -0.86, bz: -0.3, fx: 0.24, fy: 0.3, gx: -0.2, gy: 0.36 })]],
} satisfies Record<string, Key[]>);
/** the shared walks, blocks and falls on his frame, with the bolo kept where a careful man keeps it: low, edge away */
const FALL = new Set(['air', 'splat', 'down', 'getup']), LOW: PartialPose = { rx: 0.02, ry: 0.9, rz: 0.4, bx: 0.5, by: -0.5, bz: 0.7 };
const HOLD: Record<string, PartialPose> = { dash: { ...LOW, lean: 0.5, bx: -0.4 }, bdash: LOW, block: { rx: 0.42, ry: 1.18, rz: 0.12, re: 0.4, bx: 0.1, by: 0.82, bz: -0.56, lx: 0.3, ly: 1.16, lz: -0.14 }, parry: { rx: 0.5, ry: 1.36, rz: 0.2, re: 0.5, bx: 0.26, by: 0.4, bz: -0.88, lx: 0.2, ly: 1.1, lz: -0.2 } };
export function carryBolo(p: Pose, st: string): Pose {
  if (st === 'move') return p; if (FALL.has(st)) return { ...p, bx: 0.5, by: 0.6, bz: 0.6 }; const o = {} as Pose; for (const n in p) { const q = n as keyof Pose; o[q] = p[q] - STANCE[q] + KSTANCE[q]; } return Object.assign(o, HOLD[st]);
}
/** between the fights: the bolo hanging loose at his side, his other hand on the strap of the basket */
export const HANGING: PartialPose = { yaw: 0.35, cy: 0, hy: 0.93, lean: 0.05, cp: 0.08, ny: 0.2, fx: 0.1, gx: -0.1, lx: 0.2, ly: 1.2, lz: -0.14, le: 0.4, rx: 0.03, ry: 0.9, rz: 0.36, bx: 0.55, by: -0.8, bz: 0.25 };
