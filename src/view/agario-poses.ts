// Agario's body language: a calm swordsman. Low, very wide stances, a long wind-up, one huge cut, and then he holds it.
// b* is the way his sword points. While he waits it trails behind him.
import type { PartialPose, Pose } from './poser';
import { MOVE_POSES, STANCE, type Key } from './poses';
export const ASTANCE: Pose = { ...STANCE, yaw: 0.8, cy: 0.08, cp: 0.06, lean: 0.05, hx: 0, hy: 0.8, ny: 0.5, np: 0.02, lx: 0.3, ly: 1.02, lz: -0.1, le: 0.2, rx: -0.1, ry: 0.99, rz: 0.36, re: 0.12, fx: 0.4, fz: -0.1, gx: -0.36, gz: 0.16, bx: -0.78, by: -0.34, bz: 0.32 };
const P = (o: PartialPose): Pose => ({ ...ASTANCE, ...o });
const T = (total: number, ...k: Key[]): Key[] => [[0, ASTANCE], ...k, [total, ASTANCE, 'out']];
/** the sheath, as his hand sees it: at the mouth, and with the blade still an arm's length out of it */
const HOME: PartialPose = { rx: 0.26, ry: 0.98, rz: -0.10, re: 0.4, bx: -0.86, by: -0.40, bz: -0.30, lx: 0.12, ly: 0.93, lz: -0.2, le: 0.3 }, OUT: PartialPose = { ...HOME, rx: 0.62, ry: 1.2, rz: 0.10 };
// a flat cut from his right, waist to shoulder, that ends behind his left arm
const wind1: PartialPose = { yaw: 1.35, cy: 0.45, hx: -0.08, hy: 0.76, lean: 0.02, rx: -0.3, ry: 1.3, rz: 0.36, re: 0.35, bx: -0.72, by: 0.32, bz: 0.62, lx: 0.34, ly: 1.12, lz: -0.06, gx: -0.42 };
const cut1: PartialPose = { yaw: 0.15, cy: -0.1, lean: 0.2, hx: 0.16, hy: 0.73, rx: 0.68, ry: 1.27, rz: 0.12, re: 0.3, bx: 0.98, by: 0.02, bz: 0.18, lx: 0.02, ly: 1.04, lz: -0.34, fx: 0.6, gx: -0.46, gp: 0.6, ny: 0.15 };
const end1: PartialPose = { ...cut1, yaw: -0.35, cy: -0.35, rx: 0.54, ry: 1.22, rz: -0.16, bx: 0.12, by: 0.1, bz: -0.98, ny: 0.3 };
// back again, rising, from his left hip up past his right shoulder
const wind2: PartialPose = { yaw: -0.4, cy: -0.4, lean: 0.26, hx: 0.08, hy: 0.7, rx: 0.36, ry: 1.0, rz: -0.14, re: 0.5, bx: -0.45, by: -0.38, bz: -0.8, lx: -0.05, ly: 1.02, lz: -0.32, fx: 0.52, gx: -0.4, gp: 0.6, ny: 0.3 };
const cut2: PartialPose = { yaw: 0.45, cy: 0.15, lean: 0.12, hx: 0.16, hy: 0.76, rx: 0.68, ry: 1.36, rz: 0.12, re: 0.2, bx: 0.93, by: 0.34, bz: 0.05, lx: -0.05, ly: 1.02, lz: -0.34, fx: 0.58, gx: -0.46, gp: 0.6 };
const end2: PartialPose = { ...cut2, yaw: 1.1, cy: 0.45, lean: -0.06, hy: 0.8, rx: 0.18, ry: 1.74, rz: 0.42, bx: -0.1, by: 0.85, bz: 0.5, ny: 0.1, np: -0.1 };
// the big one: arm stretched all the way up, a breath, and straight down through everything
const wind3: PartialPose = { yaw: 1.2, cy: 0.35, lean: -0.2, cp: -0.12, hx: -0.12, hy: 0.86, rx: -0.12, ry: 1.93, rz: 0.24, re: 0.3, bx: -0.62, by: 0.76, bz: 0.12, lx: 0.4, ly: 1.24, lz: -0.02, fx: 0.42, fy: 0.12, fp: -0.2, gx: -0.36, ny: 0.35, np: 0.08 };
const cut3: PartialPose = { yaw: 0.1, cy: -0.15, lean: 0.46, cp: 0.24, hx: 0.24, hy: 0.62, rx: 0.8, ry: 1.02, rz: 0.03, re: 0.15, bx: 0.97, by: -0.22, bz: -0.02, lx: -0.22, ly: 1.0, lz: -0.36, fx: 0.7, gx: -0.62, gp: 0.85, ny: 0.1, np: -0.28 };
const end3: PartialPose = { ...cut3, rx: 0.62, ry: 0.72, rz: -0.02, bx: 0.8, by: -0.58, bz: -0.12, hy: 0.6 };
// the charge: he sinks, turns all the way back and hides the blade behind him. Then one cut with his whole body in it, feet staying where they are
const brace: PartialPose = { yaw: 1.5, cy: 0.5, cp: 0.12, lean: 0.24, hx: -0.12, hy: 0.62, rx: -0.36, ry: 1.0, rz: 0.36, re: 0.35, bx: -0.9, by: -0.16, bz: 0.36, lx: 0.44, ly: 1.12, lz: 0.02, le: 0.2, fx: 0.52, gx: -0.56, gp: 0.45, ny: 0.4, np: -0.1 };
const loaded: PartialPose = { ...brace, yaw: 1.62, cy: 0.62, hy: 0.55, hx: -0.18, lean: 0.32, rx: -0.42, by: -0.02, lx: 0.5, ly: 1.02, np: -0.22 };
const reap: PartialPose = { yaw: 0.1, cy: -0.15, lean: 0.34, cp: 0.08, hx: 0.24, hy: 0.58, rx: 0.74, ry: 1.2, rz: 0.12, re: 0.12, bx: 0.98, by: 0.06, bz: 0.14, lx: -0.12, ly: 1.02, lz: -0.36, fx: 0.72, gx: -0.64, gp: 0.8, ny: 0.1, np: -0.16 };
const reaped: PartialPose = { ...reap, yaw: -0.55, cy: -0.5, rx: 0.3, ry: 1.34, rz: -0.34, bx: -0.3, by: 0.3, bz: -0.9, ny: 0.45 };
// Shuriken Gale: gathered low over the front knee, then he is simply past them, arm and sword thrown out behind
const coil: PartialPose = { yaw: 1.1, cy: 0.35, lean: 0.5, cp: 0.28, hx: -0.02, hy: 0.62, rx: -0.42, ry: 0.92, rz: 0.36, re: 0.3, bx: -0.95, by: -0.05, bz: 0.25, lx: 0.4, ly: 0.86, lz: -0.05, fx: 0.46, gx: -0.58, gp: 0.8, ny: 0.4, np: -0.38 };
const rush: PartialPose = { yaw: 0.35, cy: 0.15, lean: 0.82, cp: 0.18, hx: 0.12, hy: 0.7, rx: -0.38, ry: 1.02, rz: 0.4, re: 0.2, bx: -0.97, by: 0.12, bz: 0.2, lx: 0.02, ly: 0.9, lz: -0.34, fx: 0.55, fy: 0.16, fp: -0.2, gx: -0.75, gy: 0.36, gp: 1.35, ny: 0.1, np: -0.66 };
const past: PartialPose = { yaw: -0.25, cy: -0.4, lean: 0.4, cp: 0.12, hx: 0.16, hy: 0.6, rx: 0.52, ry: 1.18, rz: -0.32, re: 0.3, bx: 0.08, by: 0.18, bz: -0.98, lx: -0.2, ly: 1.05, lz: -0.36, fx: 0.7, gx: -0.66, gp: 0.8, np: -0.2 };
const cutThrough: PartialPose = { ...past, yaw: 0.5, cy: 0.1, hy: 0.62, rx: 0.68, ry: 1.12, rz: 0.2, bx: 0.95, by: 0, bz: 0.3 };
// Updraft Cut
const low: PartialPose = { yaw: 1.2, cy: 0.35, lean: 0.42, cp: 0.25, hy: 0.58, rx: -0.28, ry: 0.72, rz: 0.36, re: 0.3, bx: -0.8, by: -0.38, bz: 0.4, lx: 0.4, ly: 0.9, lz: -0.05, fx: 0.46, gx: -0.5, gp: 0.7, np: -0.2 };
const upMid: PartialPose = { yaw: 0.45, cy: 0.1, lean: 0.1, hx: 0.14, hy: 0.76, rx: 0.7, ry: 1.16, rz: 0.14, bx: 0.96, by: 0.1, bz: 0.05, lx: -0.05, ly: 0.98, lz: -0.34, fx: 0.52, gx: -0.4, gp: 0.6 };
const upEnd: PartialPose = { yaw: 0.35, cy: 0.15, lean: -0.26, cp: -0.22, hx: 0.08, hy: 0.95, rx: 0.3, ry: 2.02, rz: 0.1, re: 0.2, bx: 0.12, by: 0.98, bz: 0.05, lx: -0.2, ly: 0.98, lz: -0.36, fx: 0.36, gx: -0.28, gp: 0.9, np: -0.42 };
// Tempest Torpedo: the shot, the ride, and the sword going home
const gather: PartialPose = { yaw: 1.5, cy: 0.5, lean: -0.05, cp: 0.1, hx: -0.14, hy: 0.62, rx: -0.4, ry: 1.02, rz: 0.32, re: 0.4, bx: -0.85, by: 0.15, bz: 0.45, lx: 0.5, ly: 1.26, lz: 0, fx: 0.46, gx: -0.56, ny: 0.25 };
const throwIt: PartialPose = { yaw: -0.2, cy: -0.2, lean: 0.28, cp: 0.05, hx: 0.22, hy: 0.68, rx: 0.76, ry: 1.5, rz: 0.05, re: 0.2, bx: 0.8, by: 0.6, bz: -0.05, lx: -0.25, ly: 1.05, lz: -0.38, fx: 0.66, gx: -0.6, gp: 0.8, ny: 0.15, np: -0.2 };
const fly = (turn: number): Pose => P({ spin: -1.25, turn, hy: 0.95, lift: 0.1, yaw: 0, cy: 0, cp: -0.15, lean: 0, rx: 0.2, ry: 1.98, rz: 0.1, bx: 0.1, by: 1, bz: 0, lx: -0.1, ly: 0.95, lz: -0.3, fx: 0.05, fy: 0.12, fp: 1, gx: -0.12, gy: 0.02, gp: 1.1, np: -0.7, ny: 0 });
const landed: PartialPose = { yaw: 0.9, cy: 0.1, lean: 0.34, cp: 0.22, hx: 0, hy: 0.52, fx: 0.52, gx: -0.5, gy: 0.04, gp: 1.0, ny: 0.2, np: 0.12 };
Object.assign(MOVE_POSES, {
  aL1: T(36, [10, P(wind1), 'out'], [15, P(cut1), 'snap'], [19, P(end1), 'out'], [27, P(end1)]),
  aL2: T(37, [9, P(wind2), 'out'], [14, P(cut2), 'snap'], [19, P(end2), 'out'], [27, P(end2)]),
  aL3: T(52, [13, P(wind3), 'out'], [17, P({ ...wind3, rx: -0.16, bx: -0.72, by: 0.68 })], [20, P(cut3), 'snap'], [23, P(end3), 'out'], [37, P(end3)], [43, P({ rx: 0.42, ry: 0.86, rz: 0.3, hy: 0.7, lean: 0.24, bx: 0.3, by: -0.7, bz: 0.4 })]),
  aLc: [[0, P(wind1)], [10, P(brace), 'out'], [42, P(loaded)], [9999, P(loaded)]],
  aL4: [[0, P(loaded)], [4, P({ ...loaded, hx: 0, yaw: 1.3 })], [9, P(reap), 'snap'], [14, P(reaped), 'out'], [26, P(reaped)], [42, ASTANCE, 'out']],
  aL5: [[0, P(loaded)], [4, P({ ...loaded, hx: 0, yaw: 1.3 })], [9, P(reap), 'snap'], [14, P(reaped), 'out'], [30, P(reaped)], [46, ASTANCE, 'out']],
  aH1: T(48, [8, P(coil), 'out'], [12, P(rush), 'snap'], [16, P(rush)], [18, P(cutThrough), 'snap'], [22, P(past), 'out'], [36, P({ ...past, hy: 0.62 })]),
  aU1: T(44, [9, P(low), 'out'], [14, P(upMid), 'snap'], [18, P(upEnd), 'out'], [28, P({ ...upEnd, hy: 0.93 })]),
  aS1: T(56, [15, P(gather), 'out'], [20, P(throwIt), 'snap'], [25, P({ ...throwIt, rx: 0.3, ry: 1.95, bx: 0.1, by: 0.99, lean: 0.02, hy: 0.78 }), 'out'], [42, P({ ...throwIt, rx: 0.3, ry: 1.95, bx: 0.1, by: 0.99, lean: 0.02, hy: 0.78 })]),
  aS2: [[0, P(coil)], [8, fly(0), 'snap'], [40, fly(-18.85), 'in'], [46, P(past), 'out'], [62, ASTANCE, 'out']],
  aS3: [[0, P({ ...landed, ...past, hy: 0.52 })], [10, P({ ...landed, yaw: 0.6, rx: 0.5, ry: 1.5, rz: 0.36, bx: 0.3, by: 0.9, bz: 0.3 }), 'out'], [20, P({ ...landed, ...OUT })], [37, P({ ...landed, ...HOME })], [40, P({ ...landed, ...HOME, hy: 0.5 }), 'snap'], [60, P({ ...landed, ...HOME, hy: 0.54, np: 0.2 })], [84, P({ ...HOME, hy: 0.8 }), 'out']],
  aJ1: [[0, P({ hy: 0.94, fx: 0.2, fy: 0.3, gx: -0.1, gy: 0.35 })], [6, P({ hy: 0.95, yaw: 1.1, lean: -0.2, rx: -0.15, ry: 1.9, rz: 0.24, bx: -0.6, by: 0.8, bz: 0.1, fx: 0.3, fy: 0.42, gx: -0.2, gy: 0.4, gp: 0.8 }), 'out'], [10, P({ hy: 0.92, yaw: 0, lean: 0.42, rx: 0.72, ry: 1.02, rz: 0.04, bx: 0.8, by: -0.6, bz: 0, lx: -0.2, ly: 1.2, lz: -0.36, fx: 0.34, fy: 0.4, gx: -0.36, gy: 0.5, gp: 1.1 }), 'snap'], [30, P({ hy: 0.92, yaw: -0.1, lean: 0.36, rx: 0.5, ry: 0.8, rz: -0.1, bx: 0.4, by: -0.9, bz: -0.1, fx: 0.24, fy: 0.3, gx: -0.2, gy: 0.36 })]],
} satisfies Record<string, Key[]>);
/** the shared walks, blocks and falls, carried on his frame, and his sword kept where it belongs in each */
const FALL = new Set(['air', 'splat', 'down', 'getup']), TRAIL: PartialPose = { rx: -0.42, ry: 1.0, rz: 0.34, bx: -0.92, by: 0.1, bz: 0.3 };
const HOLD: Record<string, PartialPose> = { dash: { ...TRAIL, lean: 0.6 }, bdash: TRAIL, block: { rx: 0.4, ry: 1.2, rz: 0.14, re: 0.4, bx: 0.12, by: 0.9, bz: -0.42, lx: 0.22, ly: 1.12, lz: -0.12 }, parry: { rx: 0.48, ry: 1.42, rz: 0.2, re: 0.5, bx: 0.3, by: 0.42, bz: -0.85, lx: 0.16, ly: 1.1, lz: -0.2 } };
export function carryHis(p: Pose, st: string): Pose {
  if (st === 'move') return p; if (FALL.has(st)) return { ...p, bx: 0.5, by: 0.8, bz: 0.3 }; const o = {} as Pose; for (const n in p) { const q = n as keyof Pose; o[q] = p[q] - STANCE[q] + ASTANCE[q]; } return Object.assign(o, HOLD[st]);
}
/** his sword put away, for walking about between the fights: a hand resting on the hilt while he stands */
export const RESTING: PartialPose = { yaw: 0.35, cy: 0, hy: 0.9, lean: 0, cp: 0.02, ny: 0.2, fx: 0.12, gx: -0.12, lx: 0.2, ly: 1.0, lz: -0.22, rx: 0.02, ry: 0.93, rz: 0.36 };
/** how he cuts, seen from outside while he rides the wind: from one side of the line to the other. a: the angle of the cut as the enemy sees it, k: 0 to 1 through the stroke */
export function slashing(a: number, k: number, t: number): Pose {
  const u = k < 0.35 ? 0 : k > 0.75 ? 1 : (k - 0.35) / 0.4, e = u * u * (3 - 2 * u), s = -1 + 2 * e, y = -Math.sin(a) * s, z = Math.cos(a) * s, w = 1 - Math.abs(s);
  return P({ spin: -0.42 + 0.05 * Math.sin(t * 2), hy: 0.92, lift: 0.06, yaw: 0.15 - z * 0.8, cy: -z * 0.35, cp: -0.05 - y * 0.2, lean: 0.12, rx: 0.36 + 0.3 * w, ry: 1.34 + y * 0.5, rz: 0.08 + z * 0.36, re: 0.3, bx: 0.15 + w * 1.1, by: y, bz: z, lx: -0.1, ly: 1.05 - y * 0.15, lz: -0.36, fx: 0.32, fy: 0.34, fp: 0.4, gx: -0.3, gy: 0.42, gp: 1.1, ny: 0, np: -0.05 });
}
