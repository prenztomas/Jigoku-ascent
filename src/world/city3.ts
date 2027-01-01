// C3. The city that eats: where the streets, the stalls and the doors are. No pictures here, only places, so that the story and the games know them too.
import { ease } from './land';
const { hypot, sin, cos } = Math;
/** flat ground: the gate, the round square, the carnival, and the steps of the banquet hall */
export const YARDS = [{ x: 0, z: 48, w: 8, d: 6 }, { x: 0, z: 11.5, w: 8, d: 4 }, { x: -35, z: 2, w: 13, d: 11 }, { x: 2, z: -34, w: 9, d: 7 }];
const LEVEL = [0.2, 1.9, 1.0, 3.0];
/** a round hill with the square on its shoulder: the hall stands highest, the carnival lies in a hollow */
export const rise = (x: number, z: number): number => { const r = hypot(x, z + 8); let h = 2.3 * ease(44, 12, r) + 1.3 * ease(-12, -40, z) * ease(34, 10, Math.abs(x)) + 0.42 * sin(x * 0.13 + 1.1) * cos(z * 0.11) + 0.2 * sin(x * 0.31 - z * 0.27) + 0.03 * sin(x * 1.7) * sin(z * 1.5); YARDS.forEach((y, i) => { const o = hypot(Math.max(0, Math.abs(x - y.x) - y.w), Math.max(0, Math.abs(z - y.z) - y.d)); h += (LEVEL[i] - h) * ease(9, 0.4, o); }); /* the square with the pot, and the bakery's floor */ h += (1.9 - h) * ease(9, 0.4, hypot(Math.max(0, Math.abs(x) - 9), Math.max(0, Math.abs(z + 1) - 7))); h += (1.55 - h) * ease(9.5, 6, hypot(x - 32, z + 7)); return h; };
/** the ring of granaries that holds the city together */ export const RIM = { x: 78, z: 68, cz: -11 }; /** how far outside the city a point is */ export const outside = (x: number, z: number): number => { const u = x / RIM.x, v = (z - RIM.cz) / RIM.z, r = hypot(u, v); return r < 1e-3 ? -60 : (r - 1) * hypot(x, z - RIM.cz) / r; };
export interface Stall { x: number; z: number }
/** the eight games. All of them are played looking north */
export const STALLS = { darts: { x: -45, z: -7.2 }, rings: { x: -38, z: -8.6 }, bell: { x: -31, z: -8 }, pen: { x: -41.5, z: 6.4 }, feast: { x: -28.6, z: 6 }, scoop: { x: -33.9, z: -1.5 }, pots: { x: -46, z: 12.6 }, bowls: { x: -48.4, z: 0.2 } } satisfies Record<string, Stall>;
/** where the pots stand on the thieves' stall: across, up to the rim, back */ export const POTS: [number, number, number][] = [0, 1, 2].flatMap(i => [-1, 0, 1].map(j => [(j + (i === 1 ? 0.22 : -0.06)) * 1.12, 0.98 + i * 0.4, 0.45 - i * 0.62] as [number, number, number]));
/** the pen is this wide */ export const PEN = 4.6;
/** the bakery you can walk into: a clay oven the size of a house. gap: which way its door looks */ export const BAKERY = { x: 32, z: -7, r: 5.4, gap: -Math.PI / 2 };
/** the grill house where they meet for dinner */ export const GRILL = { x: 15.5, z: -15.5 };
/** which way the streets run, for the paint on the ground: from, to, how wide */
export const STREETS: [number, number, number, number, number][] = [[0, 56, 0, 46, 3.6], [0, 46, 2, 26, 3.4], [-18, 24, -44, 32, 2.3], [-44, 32, -56, 12, 2.2], [-56, 12, -48, -6, 2.2], [22, 16, 44, 14, 2.4], [44, 14, 56, -4, 2.2], [56, -4, 48, -26, 2.2], [48, -26, 24, -26, 2.3], [-30, -20, -48, -34, 2.2], [12, 30, 34, 42, 2.2], [34, 42, 44, 14, 2.1], [2, 26, 0, 8, 3.6], [0, 2, -14, 5, 3.2], [-14, 5, -30, 1, 3.4], [0, 0, 15, -2, 3], [15, -2, 27, -7, 2.9], [0, -6, 4, -20, 3.2], [4, -20, 2, -36, 3.8], [15, -2, 22, 16, 2.4], [22, 16, 12, 30, 2.3], [12, 30, 2, 30, 2.3], [-14, 5, -18, 24, 2.3], [-18, 24, -2, 32, 2.3], [4, -20, -16, -26, 2.4], [-16, -26, -30, -20, 2.4], [-30, -20, -36, -8, 2.4], [4, -20, 24, -26, 2.4], [24, -26, 32, -14, 2.4],
  // the back streets, along the wall and round behind the hall
  [-56, 12, -67, -10, 2.3], [-67, -10, -58, -36, 2.3], [-48, -34, -58, -36, 2.2], [-58, -36, -30, -58, 2.3], [-30, -58, -14, -73.6, 2.1], [-14, -73.6, 18, -73.6, 1.8], [18, -73.6, 34, -58, 2.1], [34, -58, 60, -34, 2.3], [48, -26, 60, -34, 2.2], [60, -34, 68, -8, 2.3], [56, -4, 68, -8, 2.2], [68, -8, 61, 20, 2.3], [61, 20, 34, 42, 2.2]];
/** a platform on stilts, higher than the wall. deck: how high it stands over the ground */ export const LOOKOUT = { x: -70, z: 2, deck: 12.3 };
/** things to do in the back streets: the big drum, the keeper's piglets, and something that won't come out of the ground */ export const DRUM = { x: 58.6, z: 8 }, STY = { x: -47.6, z: -52.4 }, ROOT = { x: 51, z: -49.6 };
/** how far a point is from the middle of the nearest street, minus its width */
export const street = (x: number, z: number): number => { let d = 99; for (const [a, b, c, e, w] of STREETS) { const u = c - a, v = e - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = Math.min(d, hypot(x - a - u * t, z - b - v * t) - w); } for (const y of YARDS) d = Math.min(d, Math.max(Math.abs(x - y.x) - y.w, Math.abs(z - y.z) - y.d)); return d; };
