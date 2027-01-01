// The shared skeleton. Fighters face +x, up is +y, their right side is +z (toward the camera).
// Bones are flat (no hierarchy): the poser places every bone directly, which keeps IK simple.
export type V3 = [number, number, number];
export interface BoneDef { name: string; a: V3; b: V3; pole: V3 }

const S = Math.SQRT1_2;
export const DIM = {
  hipY: 0.97, thigh: 0.445, shin: 0.43, ankle: 0.085, hipW: 0.105,
  upper: 0.27, fore: 0.272, hand: 0.12, shoulderY: 1.435, shoulderW: 0.215,
};
const arm = (s: number) => {
  const sh: V3 = [0, DIM.shoulderY, s * DIM.shoulderW];
  const at = (d: number): V3 => [0, sh[1] - S * d, sh[2] + s * S * d];
  return { sh, el: at(DIM.upper), wr: at(DIM.upper + DIM.fore), tip: at(DIM.upper + DIM.fore + DIM.hand) };
};
const leg = (s: number) => {
  const z = s * DIM.hipW;
  return { hip: [0, DIM.hipY - 0.01, z] as V3, kn: [0, DIM.hipY - 0.01 - DIM.thigh, z] as V3, an: [0, DIM.ankle, z] as V3, toe: [0.17, 0.03, z] as V3 };
};
const aL = arm(-1), aR = arm(1), lL = leg(-1), lR = leg(1);
const X: V3 = [1, 0, 0], Y: V3 = [0, 1, 0];
export const BONES: BoneDef[] = [
  { name: 'hips', a: [0, 0.95, 0], b: [0, 1.08, 0], pole: X },
  { name: 'spine', a: [0, 1.08, 0], b: [0, 1.2, 0], pole: X },
  { name: 'chest', a: [0, 1.2, 0], b: [0, 1.5, 0], pole: X },
  { name: 'neck', a: [0.005, 1.52, 0], b: [0.04, 1.635, 0], pole: X },
  { name: 'head', a: [0.04, 1.635, 0], b: [0.04, 1.8, 0], pole: X },
  { name: 'upL', a: aL.sh, b: aL.el, pole: X }, { name: 'foL', a: aL.el, b: aL.wr, pole: X }, { name: 'haL', a: aL.wr, b: aL.tip, pole: X },
  { name: 'upR', a: aR.sh, b: aR.el, pole: X }, { name: 'foR', a: aR.el, b: aR.wr, pole: X }, { name: 'haR', a: aR.wr, b: aR.tip, pole: X },
  { name: 'thL', a: lL.hip, b: lL.kn, pole: X }, { name: 'shL', a: lL.kn, b: lL.an, pole: X }, { name: 'ftL', a: lL.an, b: lL.toe, pole: Y },
  { name: 'thR', a: lR.hip, b: lR.kn, pole: X }, { name: 'shR', a: lR.kn, b: lR.an, pole: X }, { name: 'ftR', a: lR.an, b: lR.toe, pole: Y },
  // cloth and hair, driven by springs
  { name: 'kB1', a: [-0.13, 0.98, 0], b: [-0.17, 0.68, 0], pole: X }, { name: 'kB2', a: [-0.17, 0.68, 0], b: [-0.21, 0.36, 0], pole: X },
  { name: 'kL1', a: [0, 0.98, -0.16], b: [0, 0.68, -0.2], pole: X }, { name: 'kL2', a: [0, 0.68, -0.2], b: [0, 0.36, -0.24], pole: X },
  { name: 'kR1', a: [0, 0.98, 0.16], b: [0, 0.68, 0.2], pole: X }, { name: 'kR2', a: [0, 0.68, 0.2], b: [0, 0.36, 0.24], pole: X },
  { name: 'h1', a: [-0.1, 1.77, 0], b: [-0.2, 1.62, 0], pole: X }, { name: 'h2', a: [-0.2, 1.62, 0], b: [-0.24, 1.42, 0], pole: X }, { name: 'h3', a: [-0.24, 1.42, 0], b: [-0.25, 1.18, 0], pole: X },
  { name: 's1', a: [0.1, 1.0, 0.11], b: [0.13, 0.78, 0.13], pole: X }, { name: 's2', a: [0.13, 0.78, 0.13], b: [0.15, 0.54, 0.14], pole: X },
  // small joints the models were not built with (`joints` in clear.ts gives them their skin): the toes, the collarbones, the fingers of an open hand
  ...(['L', 'R'] as const).flatMap((n, i): BoneDef[] => { const s = i ? 1 : -1, A = i ? aR : aL, f = (d: number): V3 => [0, A.wr[1] - S * d, A.wr[2] + s * S * d]; return [{ name: 'to' + n, a: [0.105, 0.03, s * DIM.hipW], b: [0.2, 0.02, s * DIM.hipW], pole: Y }, { name: 'cl' + n, a: [0, 1.43, s * 0.04], b: A.sh, pole: X }, { name: 'fi' + n, a: f(0.085), b: f(0.17), pole: X }]; }),
  // a wide sleeve, hung on the elbow
  { name: 'slL', a: aL.el, b: aL.wr, pole: X }, { name: 'slR', a: aR.el, b: aR.wr, pole: X },
];
export const BI: Record<string, number> = Object.fromEntries(BONES.map((b, i) => [b.name, i]));
/** cloth chains: root bone they hang from, then the links */
export const CHAINS: { root: string; links: string[]; stiff: number; drag: number }[] = [
  { root: 'hips', links: ['kB1', 'kB2'], stiff: 0.09, drag: 0.86 },
  { root: 'hips', links: ['kL1', 'kL2'], stiff: 0.12, drag: 0.84 },
  { root: 'hips', links: ['kR1', 'kR2'], stiff: 0.12, drag: 0.84 },
  { root: 'head', links: ['h1', 'h2', 'h3'], stiff: 0.05, drag: 0.9 },
  { root: 'hips', links: ['s1', 's2'], stiff: 0.06, drag: 0.88 },
];
