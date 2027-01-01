// C3. The farmer's place: his patch of golden wheat, the hut behind it, and the road to the mill. By day and by night it is the same ground.
import { ease } from './land';
import type { Shot } from '../story/circle1';
const { hypot, sin, cos, max, min } = Math;
const near = (x: number, z: number, p: [number, number][], w: number) => { let d = 99; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, e] = p[i], u = c - a, v = e - b, t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = min(d, hypot(x - a - u * t, z - b - v * t)); } return d - w; };
const oval = (x: number, z: number, cx: number, cz: number, a: number, b: number) => { const r = hypot((x - cx) / a, (z - cz) / b); return (r - 1) * min(a, b); };
export const ROAD: [number, number][] = [[7, -19], [11.5, -27], [6, -36], [-3, -44], [-2, -51], [2, -57]], LANE: [number, number][] = [[0, 31], [2, 24], [0, 18]];
export const FIELD = { in: [0.4, 29.5] as [number, number], at: [0, 9] as [number, number], run: [[0.6, 26], [1.8, 21], [-6, 16], [-10, 9], [-4, 4], [5, 5], [8, 11], [2, 11.5], [0.6, 9.6]] as [number, number][], ripe: [[-10.5, 13], [11, 5.4], [-6.5, 2.4]] as [number, number][] };
/** three of his scarecrows, blown over */ export const LYING: [number, number][] = [[-8.4, 6.2], [8.6, 11.4], [4.6, 3.6]];
export const HUT = { at: [0, -15] as [number, number] }, MILLDOOR = { at: [2, -64] as [number, number] };
export const YARDS3 = [{ x: 0, z: 9, w: 9, d: 5 }, { x: 0, z: -15, w: 9, d: 4 }, { x: 2, z: -57, w: 9, d: 4.6 }];
/** below 0: open ground. Above: corn */
export const open3 = (x: number, z: number) => min(oval(x, z, 0, 10, 16.5, 11.5), oval(x, z, 0, -16, 14.5, 8.8), near(x, z, LANE, 2.6), near(x, z, [[0, 0], [0, -9]], 4.4), near(x, z, ROAD, 2.7), oval(x, z, 2, -58, 12.5, 8.2)) + 0.3 * sin(x * 0.7) * cos(z * 0.6);
export const swell3 = (x: number, z: number) => { let h = 1.1 * sin(x * 0.07 + 0.8) * cos(z * 0.06) + 0.5 * sin(x * 0.19 - z * 0.13) + 0.05 * sin(x * 1.3) * sin(z * 1.1) + 1.6 * ease(-24, -60, z); YARDS3.forEach((y, i) => { const o = hypot(max(0, Math.abs(x - y.x) - y.w), max(0, Math.abs(z - y.z) - y.d)); h += ([0.3, 0.9, 2.4][i] - h) * ease(6, 0.3, o); }); return h; };
const shots: Shot[] = [{ from: [15, 5, -21], to: [12, 3.4, -28], look: [9, 1.4, -34], look2: [4, 3, -48], fov: 46 }, { from: [-7, 2.0, -38], to: [-5, 2.6, -45], look: [0, 4, -56], look2: [2, 10, -68], fov: 50 }];
export const NIGHTROAD = { from: [9, -22.5] as [number, number], to: [1, -53] as [number, number], shots, say: [
  [-25, 'nishoto', 'You put all these up? The scarecrows?'], [-29, 'kanor', 'Somebody has to tell people the way out.'], [-34, 'kaouma', 'Did anyone ever take it?'], [-38, 'kanor', 'One boy. He waved.'], [-43, 'nishoto', 'Is it me, or was that one facing the other way?'], [-47, 'kanor', 'Don’t wave the light about.'], [-51, 'kaouma', 'Kanor. They’re all facing us.'],
] };
