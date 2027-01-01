// Walking and running. A foot that is on the ground stays where it was put down while the body travels over it: heel first, then flat, then rolling off the toes. The hips, chest, arms and head follow the feet, each a little later than the one before. Picture only: the fight never reads it.
import type { Pose } from './poser';

type Three = [number, number, number]; type Carry = [number, number, number, number];
/** how one of them moves. The pairs are [walking, running] */
export interface Gait {
  /** metres covered by two steps */ stride: [number, number];
  /** share of a cycle each foot spends on the ground. Under a half means both feet leave it */ ground: [number, number];
  /** where a foot lands, ahead of the hips */ reach: [number, number];
  /** feet apart, from the middle */ track: number;
  /** how high the heel comes up behind */ kick: [number, number];
  hips: [number, number]; bob: [number, number]; lean: [number, number];
  /** hips turning with the leg, rolling over the standing leg, and moving across to it */ twist: number; roll: number; shift: number;
  /** shoulders turning against the hips */ chest: [number, number];
  /** degrees, [walking, jogging, sprinting]. The upper arm swings this far each way from the shoulder, around this angle (behind is negative) */ swing: Three; hang: Three;
  /** degrees. How bent the elbow is behind him, and how much more it folds as the hand comes forward. Hardly at all, until he sprints */ elbow: Three; fold: Three;
  /** degrees. Arms away from the body */ out: Three;
  /** an arm that is carried, not swung, until he sprints. Degrees: upper arm forward, elbow, away from the body, forearm turned in */ left?: Carry; right?: Carry;
  /** shoulders rolling and swaying with each step, 1 is plain */ swagger: number;
  /** the head: chin (down is positive), looking about, how often (seconds), tilting from side to side with the steps */ chin: number; look: number; every: number; tilt: number;
  /** how hard the heel comes down first, 1 is plain; near 0 he lands on the ball of the foot and makes no sound */ heel: number; /** how much later than plain the body sinks onto the leg: weight. In steps */ sink: number;
  /** she skips instead of jogging: step and hop on one foot, then on the other. Metres in two of those */ skip?: number;
  /** standing: left foot, right foot */ rest: [number, number];
}
/** the head of Kaimaren: he owns the street. Shoulders roll, arms hang loose and wide, chin a little down, eyes ahead. Low to the ground when he runs */
const KAOUMA: Gait = { stride: [1.4, 2.75], ground: [0.61, 0.305], reach: [0.38, 0.35], track: 0.085, kick: [0.045, 0.3], hips: [0.95, 0.905], bob: [0.017, 0.03], lean: [0.02, 0.17], twist: 0.12, roll: 0.04, shift: 0.02, chest: [0.3, 0.42], swing: [21, 27, 44], hang: [0, -8, -20], elbow: [14, 46, 72], fold: [5, 8, 38], out: [15, 16, 14], swagger: 1.9, chin: 0.05, look: 0, every: 1, tilt: 0, heel: 1, sink: 0, rest: [0.09, -0.08] };
/** a policeman on his beat, and a little chunky: feet wide, belly first, the weight goes all the way over each leg and lands late, arms held off his sides by his jacket, always looking the street over. When he runs it is work: short heavy steps */
const NISHOTO: Gait = { ...KAOUMA, stride: [1.24, 2.4], ground: [0.65, 0.35], reach: [0.35, 0.34], track: 0.125, kick: [0.03, 0.2], hips: [0.945, 0.905], bob: [0.017, 0.038], lean: [-0.03, 0.09], twist: 0.07, roll: 0.03, shift: 0.036, chest: [0.17, 0.36], swing: [13, 22, 38], hang: [2, -4, -16], elbow: [25, 54, 78], fold: [4, 7, 32], out: [23, 23, 20], swagger: 1.3, chin: -0.02, look: 0.3, every: 5.2, heel: 1.2, sink: 0.035, rest: [0.07, -0.09] };
/** a lady, and she knows it: one foot placed right in front of the other, back straight, chin up, nothing bounces. The hips lead a little and the shoulders answer. One hand carried at her waist, the other swinging a little away from the gown */
const CECILIA: Gait = { ...KAOUMA, stride: [1.18, 2.35], ground: [0.63, 0.33], reach: [0.32, 0.3], track: 0.006, kick: [0.04, 0.22], hips: [0.957, 0.91], bob: [0.007, 0.022], lean: [-0.025, 0.07], twist: 0.2, roll: 0.075, shift: 0.02, chest: [0.17, 0.28], swing: [14, 18, 32], hang: [-2, -6, -14], elbow: [15, 44, 62], fold: [5, 6, 28], out: [21, 23, 22], left: [17, 80, 22, 38], swagger: 0.75, chin: -0.07, look: 0.1, every: 7, tilt: 0.025, heel: 0.5, rest: [0.08, -0.05] };
/** a ninja, slick and swift: down on the ball of the foot without a sound, long flat steps, the head on a rail. Low and leaning when he runs, left hand by the hilt so the sheath keeps still. Now and then a glance to see that his sister is still there */
const AGARIO: Gait = { ...KAOUMA, stride: [1.36, 3.05], ground: [0.6, 0.27], reach: [0.35, 0.34], track: 0.035, kick: [0.04, 0.26], hips: [0.942, 0.885], bob: [0.006, 0.012], lean: [0.06, 0.3], twist: 0.12, roll: 0.025, shift: 0.01, chest: [0.17, 0.32], swing: [16, 20, 40], hang: [-3, -24, -30], elbow: [12, 38, 68], fold: [4, 6, 36], out: [11, 17, 15], left: [-14, 78, 22, 8], swagger: 0.6, chin: 0, look: 0.42, every: 9, heel: 0.3 };
/** ten years old and one day old, and trouble: quick steps up on her toes, arms swinging too far, head tipping from side to side, looking at everything. She doesn't run, she skips, until she is really in a hurry */
const MIKOURI: Gait = { ...KAOUMA, stride: [1.06, 2.3], ground: [0.55, 0.31], reach: [0.28, 0.31], track: 0.05, kick: [0.11, 0.32], hips: [0.957, 0.908], bob: [0.026, 0.044], lean: [0.01, 0.13], twist: 0.13, roll: 0.04, chest: [0.26, 0.44], swing: [33, 48, 42], hang: [2, 4, -14], elbow: [12, 30, 66], fold: [6, 9, 36], out: [21, 27, 24], swagger: 1.2, chin: -0.04, look: 0.34, every: 2.7, tilt: 0.07, heel: 0.6, skip: 2.75, rest: [0.07, -0.06] };
/** a farmer in his fifties with a full basket on his back: a long day behind him and a steady pace that never changes. Bent a little forward under the load, feet flat and apart as on wet ground, no spring in it, one hand up on the strap */
const KANOR: Gait = { ...KAOUMA, stride: [1.2, 2.3], ground: [0.67, 0.36], reach: [0.33, 0.33], track: 0.1, kick: [0.03, 0.2], hips: [0.935, 0.895], bob: [0.012, 0.03], lean: [0.08, 0.17], twist: 0.08, roll: 0.03, shift: 0.026, chest: [0.13, 0.3], swing: [13, 20, 34], hang: [2, -4, -16], elbow: [16, 46, 70], fold: [4, 6, 28], out: [19, 20, 18], left: [16, 108, 14, 30], swagger: 0.7, chin: 0.02, look: 0.16, every: 6.5, tilt: 0.01, heel: 1.05, sink: 0.05 };
/** a thief with nowhere to be: loose, a little bounce, shoulders rolling, hands low and never far from a pocket, and his head always turning to see who has noticed him. When he runs he means it: long, leaning, looking back */
const LETO: Gait = { ...KAOUMA, stride: [1.34, 2.95], ground: [0.59, 0.285], reach: [0.36, 0.35], track: 0.055, kick: [0.05, 0.32], hips: [0.94, 0.89], bob: [0.021, 0.032], lean: [0.05, 0.25], twist: 0.13, roll: 0.05, shift: 0.024, chest: [0.24, 0.38], swing: [21, 31, 46], hang: [-3, -19, -24], elbow: [14, 46, 76], fold: [6, 9, 40], out: [14, 15, 13], swagger: 1.4, chin: 0.02, look: 0.46, every: 3.4, tilt: 0.02, heel: 0.7, sink: 0.01, rest: [0.08, -0.07] };
export const GAITS: Record<number, Gait> = { 17: LETO, 9: KANOR, 6: MIKOURI, 0: KAOUMA, 1: NISHOTO, 2: CECILIA, 5: AGARIO };

/** the body is on springs (alive.ts) and arrives this share of a step late, so it is asked for that much early */ const LEAD = 0.05;
const TAU = Math.PI * 2, HEEL = 0.05, BALL = 0.12, ANKLE = 0.085, RAD = Math.PI / 180, { sin, cos, min, max } = Math;
const mix = (p: [number, number], r: number) => p[0] + (p[1] - p[0]) * r, mix3 = (p: Three, r: number, k: number) => p[0] + (p[1] - p[0]) * r + (p[2] - p[1]) * k, clamp = (x: number, a: number, b: number) => max(a, min(b, x)), smooth = (x: number) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
interface Foot { x: number; y: number; /** toes down is positive */ p: number }
/** the ankle, when the sole is at x and tipped by p: up on the ball of the foot, or back on the heel */
function planted(x: number, p: number): Foot {
  return p > 0 ? { x: x + BALL - BALL * cos(p) + ANKLE * sin(p), y: BALL * sin(p) + ANKLE * cos(p) - ANKLE, p } : { x: x - HEEL + HEEL * cos(p) + ANKLE * sin(p), y: -HEEL * sin(p) + ANKLE * cos(p) - ANKLE, p };
}
/** one foot over a cycle. u: 0 as it lands. knee: how far it is carried up and forward before it lands. travel: how far the body moves in a cycle, so the foot on the ground goes back by exactly that much */
function foot(u: number, travel: number, ground: number, front: number, kick: number, heel: number, peel: number, knee = 0): Foot {
  u -= Math.floor(u); const stand = (k: number) => planted(front - travel * ground * k, k < 0.2 ? -heel * (1 - smooth(k / 0.2)) : peel * smooth((k - 0.45) / 0.55) * ((k - 0.45) / 0.55 > 0 ? 1 : 0));
  if (u < ground) return stand(u / ground);
  // in the air: it leaves and lands at the speed it had on the ground, so there is no jerk at either end
  const v = (u - ground) / (1 - ground), a = stand(1), b = stand(0), e = 0.02, k = (1 - ground) / ground / e, a1 = stand(1 - e), b1 = stand(e), v2 = v * v, v3 = v2 * v;
  const her = (p: number, m: number, q: number, n: number) => (2 * v3 - 3 * v2 + 1) * p + (v3 - 2 * v2 + v) * m + (3 * v2 - 2 * v3) * q + (v3 - v2) * n;
  const up = sin(Math.PI * v ** 0.8) ** 2;
  return { x: her(a.x, clamp((a.x - a1.x) * k, -1.4, 1.4), b.x, clamp((b1.x - b.x) * k, -1.2, 0)), y: max(0, her(a.y, clamp((a.y - a1.y) * k, 0, 0.7), b.y, 0)) + kick * up + knee * smooth((v - 0.25) / 0.35) * smooth((1 - v) / 0.35), p: a.p + (b.p - a.p) * smooth(v * 1.15) + min(0.7, kick * 1.5) * sin(Math.PI * min(1, v * 1.5)) };
}
/** a step and a hop on the same foot, u: 0 as it lands. The ground goes by under it all the same, and the other knee comes up high while it hops */
function hop(u: number, travel: number): Foot {
  u -= Math.floor(u); const A = 0.14, B = 0.3, C = 0.44, x0 = 0.2, x1 = x0 - travel * A, x2 = 0.17, x3 = x2 - travel * (C - B), toes = (k: number) => 0.62 * smooth((k - 0.35) / 0.65);
  if (u < A) return planted(x0 - travel * u, toes(u / A)); if (u >= B && u < C) return planted(x2 - travel * (u - B), toes((u - B) / (C - B)) * 1.15);
  if (u < B) { const v = (u - A) / (B - A), a = planted(x1, 0.62), b = planted(x2, 0); return { x: a.x + (b.x - a.x) * smooth(v), y: a.y * (1 - v) + 0.13 * sin(Math.PI * v), p: 0.62 * (1 - v) + 0.35 * sin(Math.PI * v) }; }
  const v = (u - C) / (1 - C), a = planted(x3, 0.71), b = planted(x0, 0), up = sin(Math.PI * v ** 0.95) ** 2; return { x: a.x + (b.x - a.x) * smooth(v * 1.25) + 0.1 * sin(Math.PI * smooth(v)), y: a.y * (1 - v) ** 2 + 0.4 * up, p: 0.71 * (1 - v) + 0.45 * sin(Math.PI * v) };
}
/** how much of it is a skip: all of it at a jog, none at a walk or a sprint */
const skips = (g: Gait, run: number) => g.skip ? smooth((min(1, run) - 0.35) / 0.5) * (1 - smooth(max(0, run - 1) * 4)) : 0;
/** metres in one cycle at this speed. Slow steps are short steps */
export const strideOf = (g: Gait, run: number, on: number) => { const L = mix(g.stride, min(1, run)) * (1 + 1.4 * max(0, run - 1)); return (L + ((g.skip ?? L) - L) * skips(g, run)) * (0.45 + 0.55 * on); };
/** in no hurry and with nobody to fight. on: 0 standing, 1 moving. push: speeding up is positive. bend: turning left is positive */
export function stroll(P: Pose, g: Gait, phase: number, run: number, on: number, push: number, bend: number, t = 0): Pose {
  const r = clamp(run, 0, 1), over = max(0, run - 1), u = phase / TAU, D = mix(g.ground, r) - over * 0.36, L = strideOf(g, run, on), front = mix(g.reach, r) * (0.45 + 0.55 * on), kick = mix(g.kick, r) * on * (1 + over * 0.5), heel = 0.36 * g.heel * on * (1 - 0.5 * r), peel = (0.8 + 0.3 * r) * on, knee = (0.07 * r + 0.35 * over) * on;
  const sk = skips(g, run) * on, step = (v: number): Foot => { const a = foot(v, L, D, front, kick, heel, peel, knee); if (!sk) return a; const b = hop(v, L); return { x: a.x + (b.x - a.x) * sk, y: a.y + (b.y - a.y) * sk, p: a.p + (b.p - a.p) * sk }; };
  const l = step(u), f = step(u + 0.5), w = smooth(on * 1.6), c = (lag: number) => cos(TAU * (u - lag + 0.28 * sk)) * on, s = (lag: number) => sin(TAU * (u - lag)) * on;
  const low = 0.075 + 0.05 * r + g.sink - LEAD, bounce = (-cos(2 * TAU * (u - low)) * mix(g.bob, r) * (1 - sk) + (0.07 * cos(2 * TAU * (u - 0.22 + LEAD)) - 0.01) * sk) * on, lean = mix(g.lean, r) * on + 0.02 + over * 0.8 + push, chestX = sin(lean) * 0.42 + 0.02;
  /** one arm: a loose pendulum from the shoulder, against the leg on its side. The forearm trails, so the elbow folds a little after the arm has come forward and opens again on the way back */
  const fast = min(1, over * 4), arm = (side: number, held?: Carry) => { const h = held ? 1 - fast : 0, m = (x: number, y: number) => x + (y - x) * h * w, q = held ?? [0, 0, 0, 0]; return { s: RAD * m(mix3(g.hang, r * on, fast) + side * c(0.03) * mix3(g.swing, r, fast), q[0] + side * c(0.05) * 4), b: RAD * m(mix3(g.elbow, r * on, fast) + mix3(g.fold, r, fast) * (0.5 * on + 0.5 * side * c(0.09)), q[1]), o: RAD * m(mix3(g.out, r, fast), q[2]), t: RAD * m(0, q[3]) }; };
  const about = smooth(sin(TAU * t / g.every) * 1.6 - 0.35) - smooth(-sin(TAU * t / g.every * 0.62 + 1) * 1.6 - 0.35), eyes = g.look * about * on * (1 - 0.6 * r) * (1 - fast); // a look to one side, held for a moment, and back to the road
  const L1 = arm(-1, g.left), R1 = arm(1, g.right), side = (a: { s: number; b: number }) => ({ x: chestX + 0.27 * sin(a.s) + 0.272 * sin(a.s + a.b), y: 1.41 - 0.27 * cos(a.s) - 0.272 * cos(a.s + a.b) }), LH = side(L1), RH = side(R1); // where the hands end up, for whatever pose comes next
  return { ...P, hx: 0.02 * on, hz: -s(0) * g.shift * (1 - 0.6 * r) + bend * 0.05, hy: 0.948 + (mix(g.hips, r) - 0.948) * w - over * 0.06 + bounce, lean, roll: s(-LEAD) * g.roll * (1 - 0.35 * r) - bend, yaw: c(-LEAD) * g.twist * (1 + 0.5 * r) + 0.1 * (1 - w),
    cy: -c(0.04 - LEAD) * mix(g.chest, r), cr: -s(0) * g.roll * 1.3 * g.swagger * (1 - 0.3 * r) - bend * 0.35, cp: 0.03 + 0.07 * r * on - 0.02 * cos(2 * TAU * (u - low - 0.08)) * on, ny: -bend * 1.6 + eyes, np: 0.03 + g.chin * on * (1 - fast) - 0.02 * r + 0.018 * cos(2 * TAU * (u - low - 0.14)) * on, nr: s(0.06) * g.tilt,
    fx: g.rest[0] * (1 - w) + l.x * w, fy: l.y * w, fz: -g.track - 0.03 * (1 - w), fp: l.p * w, gx: g.rest[1] * (1 - w) + f.x * w, gy: f.y * w, gz: g.track + 0.03 * (1 - w), gp: f.p * w,
    lx: LH.x, ly: LH.y, lz: -0.29, rx: RH.x, ry: RH.y, rz: 0.29, free: 1, ls: L1.s, lb: L1.b, lo: L1.o, lt: L1.t, rs: R1.s, rb: R1.b, ro: R1.o, rt: R1.t, le: 0.12 + 0.1 * r, re: 0.12 + 0.1 * r, spin: 0, turn: 0, lift: 0 };
}
/** in a fight: the guard stays up, the feet do the work. gone: metres covered so far, backwards counts down. way: 1 forward, -1 back */
const CYCLE: Record<number, number> = { 0: 1.42, 1: 1.36, 2: 1.24, 5: 1.5, 6: 1.12, 9: 1.32, 17: 1.46 };
export function stalk(P: Pose, who: number, gone: number, way: number): Pose {
  const g = GAITS[who], heavy = who === 1 ? 1 : 0, her = who === 2 ? 1 : 0, L = CYCLE[who], D = way > 0 ? 0.43 : 0.5, u = gone / L, half = L * D / 2, a = way > 0 ? 0.06 : 0.02, l = foot(u, L, D, half + a + 0.03, 0.1 - 0.03 * heavy, way > 0 ? 0.2 : 0, 0.75), r = foot(u + 0.5, L, D, half - a - 0.02, 0.1 - 0.03 * heavy, way > 0 ? 0.2 : 0, 0.75);
  const c = (lag: number) => cos(TAU * (u - lag)), s = (lag: number) => sin(TAU * (u - lag)), b = -cos(2 * TAU * (u - 0.1)) * 0.016;
  return { ...P, hy: min(P.hy, 0.86) - 0.015 + b, hx: P.hx + 0.03 * way, lean: P.lean + (way > 0 ? 0.12 - 0.05 * her : -0.07), roll: P.roll + s(0) * g.roll * 0.6, yaw: P.yaw - 0.1 + c(0.02) * 0.13, cy: P.cy - c(0.07) * 0.15, cr: P.cr - s(0.02) * g.roll * 0.7, np: P.np - 0.04 * way,
    fx: l.x, fy: l.y, fp: l.p, fz: -max(0.05, g.track), gx: r.x, gy: r.y, gp: r.p, gz: max(0.07, g.track),
    lx: P.lx - c(0.08) * 0.035, ly: P.ly + b * 1.4 + s(0.1) * 0.014, rx: P.rx + c(0.1) * 0.04, ry: P.ry + b * 1.5 - s(0.12) * 0.016 };
}
