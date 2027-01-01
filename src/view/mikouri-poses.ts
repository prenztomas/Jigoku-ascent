// Mikouri's body language: a ten-year-old who can't stand still. On her toes, the flower held up in her left hand, petals flicked off it with the right. Same rules as Kaouma's poses, written from her own stance.
import type { PartialPose, Pose } from './poser';
import { MOVE_POSES, STANCE, type Key } from './poses';
export const MSTANCE: Pose = { ...STANCE, hx: 0, hy: 0.915, yaw: 0.42, lean: 0.05, cy: 0.05, cp: 0, cr: 0, ny: 0.28, np: 0, lx: 0.34, ly: 1.24, lz: -0.1, rx: 0.16, ry: 1.16, rz: 0.26, le: 0.12, re: 0.16, fx: 0.13, fz: -0.1, gx: -0.12, gz: 0.1, gp: 0.25 };
const P = (o: PartialPose): Pose => ({ ...MSTANCE, ...o });
/** her fingers on the flower, and four ways of letting a petal go: straight, from below, across, over the top */
const pluck: PartialPose = { yaw: 0.7, cy: 0.16, lean: 0.02, rx: 0.3, ry: 1.27, rz: -0.02, lx: 0.32, ly: 1.24, lz: -0.09 };
const flick: PartialPose = { yaw: -0.15, cy: -0.22, lean: 0.14, hx: 0.05, rx: 0.68, ry: 1.36, rz: 0.06, lx: 0.24, ly: 1.2, lz: -0.2, fx: 0.24, gx: -0.2, gp: 0.6, ny: 0.05 };
const under: PartialPose = { yaw: 0, cy: -0.16, lean: 0.2, hx: 0.05, hy: 0.88, rx: 0.64, ry: 1.12, rz: 0.12, lx: 0.22, ly: 1.24, lz: -0.2, fx: 0.24, gx: -0.2, gp: 0.6, ny: 0.05 };
const across: PartialPose = { yaw: -0.4, cy: -0.3, lean: 0.12, hx: 0.05, rx: 0.6, ry: 1.3, rz: -0.18, lx: 0.16, ly: 1.2, lz: -0.28, fx: 0.24, gx: -0.2, gp: 0.7, ny: 0.2, cr: -0.12 };
const hop: PartialPose = { yaw: 0.05, cy: -0.1, lean: 0.26, cp: 0.12, hx: 0.08, hy: 0.93, lift: 0.1, rx: 0.68, ry: 1.3, rz: 0.04, lx: 0.02, ly: 1.42, lz: -0.4, fx: 0.16, fy: 0.12, gx: -0.36, gy: 0.36, gp: 1.1, ny: 0.05 };
const throws = [flick, under, across, flick, hop];
const string = (id: string, first: number, last: number, total: number, tail: number): Record<string, Key[]> => Object.fromEntries(throws.map((a, k) => { const at = k === 4 ? last : first, n = k === 4 ? tail : total; return [`${id}${k + 1}`, [[0, P(k ? throws[k - 1] : {})], [at * 0.55, P(k === 4 ? { ...pluck, hy: 0.84, lean: 0.16 } : pluck), 'out'], [at, P(a), 'snap'], [Math.min(n - 5, at + 6), P(a)], [n, MSTANCE, 'out']] as Key[]]; }));
const dig: PartialPose = { yaw: 0.3, cy: 0, lean: 0.3, cp: 0.22, hy: 0.8, lx: 0.02, ly: 0.93, lz: -0.27, rx: 0.02, ry: 0.93, rz: 0.27, le: 0.5, re: 0.5, np: 0.3, ny: 0.1, fx: 0.18, gx: -0.16 }, fling: PartialPose = { yaw: 0.1, cy: 0, lean: 0.18, cp: -0.1, hx: 0.08, hy: 0.84, lx: 0.6, ly: 1.36, lz: -0.24, rx: 0.6, ry: 1.36, rz: 0.24, fx: 0.36, gx: -0.34, gp: 0.8, ny: 0, np: -0.1 };
/** she catches her toe on nothing, windmills, and lands on her front knee with her hands out */
const teeter: PartialPose = { yaw: 0.1, lean: 0.55, cp: 0.1, hx: 0.12, hy: 0.88, lx: 0.1, ly: 1.62, lz: -0.46, rx: 0.02, ry: 1.72, rz: 0.46, fx: 0.02, fy: 0.05, gx: -0.5, gy: 0.5, gp: 1.4, np: -0.5, ny: 0 }, flop: PartialPose = { yaw: 0.05, lean: 1.0, cp: 0.12, hx: 0.24, hy: 0.42, lx: 0.86, ly: 0.32, lz: -0.2, rx: 0.86, ry: 0.32, rz: 0.2, fx: 0.24, fy: 0.05, fp: 0.9, gx: -0.42, gy: 0.3, gp: 1.7, np: -0.75, ny: 0.1 };
const twirl = (turn: number, o: PartialPose = {}): Pose => P({ turn, yaw: 0, cy: 0, hy: 0.96, lift: 0.05, lean: -0.05, cp: -0.1, lx: 0.12, ly: 1.95, lz: -0.14, rx: 0.1, ry: 1.3, rz: 0.52, fx: 0.02, fp: 0.6, gx: -0.1, gy: 0.3, gp: 0.8, np: -0.25, ny: 0, ...o });
Object.assign(MOVE_POSES, {
  ...string('fL', 7, 11, 20, 30), fL1: [[0, MSTANCE], [5, P(pluck), 'out'], [9, P(flick), 'snap'], [15, P(flick)], [22, MSTANCE, 'out']] as Key[], ...string('fB', 5, 7, 15, 20),
  fH1: [[0, MSTANCE], [7, P(dig), 'out'], [13, P({ ...dig, hy: 0.78 })], [18, P(fling), 'snap'], [32, P({ ...fling, lx: 0.56, rx: 0.56, ly: 1.42, ry: 1.42 })], [47, MSTANCE, 'out']],
  fU1: [[0, MSTANCE], [5, P(teeter), 'out'], [8, P({ ...teeter, lean: 0.7, hx: 0.18, ly: 1.5, ry: 1.56 })], [12, P(flop), 'snap'], [25, P({ ...flop, np: -0.9 })], [35, P({ hy: 0.72, lean: 0.35, lx: 0.3, ly: 0.9, rx: 0.02, ry: 1.5, rz: 0.2, re: 0.6, np: -0.1 }), 'out'], [42, MSTANCE, 'out']],
  fS1: [[0, MSTANCE], [6, P({ hy: 0.8, lean: 0.2, lx: 0.2, ly: 1.0, rx: 0.1, ry: 0.95, rz: 0.3, np: 0.25 }), 'out'], [8, twirl(0)], [24, twirl(12.566), 'out'], [34, { ...MSTANCE, turn: 12.566 }, 'out']],
  fJ1: [[0, P({ hy: 0.95, fx: 0.08, fy: 0.2, gx: -0.12, gy: 0.3, gp: 0.7 })], [4, P({ ...pluck, hy: 0.95, fx: 0.1, fy: 0.26, gx: -0.14, gy: 0.36, gp: 0.9 }), 'out'], [8, P({ ...under, hy: 0.95, lean: 0.4, np: 0.15, fx: 0.06, fy: 0.24, gx: -0.3, gy: 0.44, gp: 1.2 }), 'snap'], [30, P({ hy: 0.94, lean: 0.12, lx: 0.1, ly: 1.62, lz: -0.4, rx: 0.1, ry: 1.6, rz: 0.4, fx: 0.08, fy: 0.16, gx: -0.12, gy: 0.24, gp: 0.6 })]],
} satisfies Record<string, Key[]>);
const FALL = new Set(['air', 'splat', 'down', 'getup']), LEGS = new Set<keyof Pose>(['fx', 'gx', 'fz', 'gz', 'fy', 'gy']);
/** the shared walks, blocks and falls on a small frame: short steps, elbows in. t: her own clock, for bouncing on her toes while she waits */
export function carryLittle(p: Pose, st: string, t = 0): Pose {
  if (st === 'move' || FALL.has(st)) return p; const o = {} as Pose; for (const n in p) { const q = n as keyof Pose; o[q] = MSTANCE[q] + (p[q] - STANCE[q]) * (LEGS.has(q) ? 0.6 : q === 'hy' ? 0.85 : 1); }
  if (st === 'idle') { const b = Math.abs(Math.sin(t * 3.4)); o.hy += b * 0.016; o.ly += b * 0.03; o.ry += b * 0.02; o.cr = Math.sin(t * 1.7) * 0.05; } if (st === 'block') Object.assign(o, { lx: 0.34, ly: 1.36, lz: 0.02, rx: 0.3, ry: 1.32, rz: 0.12, np: 0.3, hy: 0.84 }); return o;
}
