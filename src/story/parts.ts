// The Circles in order, and every part and letter in one list each. Saves remember a step by its number, so new Circles are only ever added at the end.
import { LETTERS as L1, PARTS as P1, type Part } from './circle1';
import { LETTERS as L2, PARTS as P2 } from './circle2';
import { LETTERS as L3, PARTS as P3 } from './circle3';
import { LETTERS as L4, PARTS as P4 } from './circle4'; import { after } from './circle4d';
export const CIRCLES: { name: string; place: string; parts: Part[]; letters: [first: number, count: number] }[] = [{ name: 'Circle 1', place: 'Limbo', parts: P1, letters: [0, L1.length] }, { name: 'Circle 2', place: 'The Lovers’ Bridge', parts: P2, letters: [L1.length, L2.length] }, { name: 'Circle 3', place: 'The Endless Harvest', parts: P3, letters: [L1.length + L2.length, L3.length] }, { name: 'Circle 4', place: 'The City of Gold', parts: [...P4, ...after()], letters: [L1.length + L2.length + L3.length, L4.length] }];
export const PARTS: Part[] = CIRCLES.flatMap(c => c.parts), LETTERS = [...L1, ...L2, ...L3, ...L4];
/** five people or more don't stand in a row: a loose half circle round whoever is talking, the small ones in front */
const LEFT = [[-92, -1.15], [-160, 0.5], [-225, -0.95], [-290, 0.4], [-345, -0.5]], RIGHT = [[0, 0], [78, -1.1], [145, 0.45], [215, -0.8]];
for (const p of PARTS) for (const s of p.steps) if (s.do === 'talk' && s.cast && s.cast.length > 4 && !s.cast.some(c => c.sit || c.pig || c.yaw !== undefined) && s.cast.some(c => c.x > 0)) {
  const small = (c: { h?: number; look?: string }) => c.h === 6 || c.look === 'piko', side = (sign: number) => { const l = s.cast!.filter(c => c.x * sign > 0).sort((a, b) => Math.abs(a.x) - Math.abs(b.x)), k = l.findIndex(small); if (sign < 0 && k >= 0) { const [c] = l.splice(k, 1); l.splice(1, 0, c); } return l; }, l = side(-1), r = side(1), x0 = r[0].x, out = new Map(s.cast.map(c => [c, c]));
  l.forEach((c, i) => LEFT[i] && out.set(c, { ...c, x: l.length === 1 ? -150 : LEFT[i][0], z: l.length === 1 ? 0.2 : LEFT[i][1] })); r.forEach((c, i) => i && RIGHT[i] && out.set(c, { ...c, x: x0 + RIGHT[i][0], z: RIGHT[i][1] })); s.cast = s.cast.map(c => out.get(c)!);
}
/** which Circle a step is in */
export const circleOf = (at: number) => { let n = 0, k = 0; for (const c of CIRCLES) { n += c.parts.reduce((a, p) => a + p.steps.length, 0); if (at < n) return k; k++; } return CIRCLES.length - 1; };
