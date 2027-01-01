// C4. The city of gold, in districts: where the streets, the doors and the counters are. No pictures here, only places, so that the story and the games know them too.
import { ease } from './land';
const { sin, cos, abs, max, min } = Math;
/** the boulevard. Half as wide and half as deep as it looks on the map */ export const SPAN4 = { x: 116, z: 68 };
/** blocks of houses: from, to. Everything between them is street */
export const BLOCKS4: [x0: number, x1: number, z0: number, z1: number][] = [];
{ const X = [[-102, -62], [-50, -9], [9, 50], [62, 102]], Z = [[-38, -10], [10, 38]]; for (const [a, b] of X) for (const [c, d] of Z) BLOCKS4.push([a, b, c, d]); }
/** the round place in the middle bites into the four blocks around it */ export const ROUND4 = 23;
/** the steps up to the Great Mouth */ export const STEPS4 = { z0: -46, z1: -52, h: 2.4 };
export const rise4 = (x: number, z: number): number => 0.7 * sin(x * 0.045 + 0.4) * ease(26, 60, abs(x)) + 0.35 * sin(z * 0.07 + x * 0.02) * ease(24, 44, max(abs(x), abs(z))) * ease(70, 52, abs(z)) * ease(-38, -30, z) + STEPS4.h * ease(STEPS4.z0, STEPS4.z1, z) * ease(30, 27, abs(x));
export const YARDS4 = [{ x: 0, z: 13, w: 10 }, { x: 0, z: -58, w: 11 }, { x: 105, z: 2, w: 8 }, { x: -56, z: 0, w: 7 }, { x: 56, z: 0, w: 7 }, { x: -106, z: 1, w: 7 }, { x: 0, z: 32, w: 7 }];
/** footbridges over the avenue: where, and which way their stairs run */ export const BRIDGES4: [x: number, dir: 1 | -1][] = [[-36, -1], [36, 1]]; export const DECK4 = 5.2;
/** what stands where */
export const AT4 = { arrive: [0, 58], gate: [108, 0], mouth: [0, -63], down: [-20.5, 46], lift: [20.5, 46], board: [-13.5, 15.5], frogs: [56, 30], wash: [-56, 24], noodles: [-13, 42], pawn: [30, 44], post: [-106, -20], tram: [0, -42] } as const satisfies Record<string, readonly [number, number]>;
// ---- under it
export const DEEP4 = { x: 62, z: 46 };
/** halls under the ground, each a box: x0, x1, z0, z1, and how high its ceiling is. They overlap where one leads into the next */
export const HALLS4: [number, number, number, number, number][] = [[-14, 14, 26, 44, 7], [-5, 5, 8, 28, 5], [-34, 34, -14, 10, 11], [-60, -32, -10, 4, 6], [-60, -40, 2, 40, 7], [-42, -12, 30, 40, 5], [32, 60, -8, 6, 6], [40, 60, 4, 42, 7], [12, 42, 32, 41, 5], [-10, 10, -44, -12, 8], [-44, -8, -44, -26, 6], [8, 50, -44, -26, 6], [44, 54, -28, -6, 5], [-52, -43, -40, -8, 5]];
export const inside4 = (x: number, z: number, m = 0) => HALLS4.some(([a, b, c, d]) => x > a + m && x < b - m && z > c + m && z < d - m);
export const AT4U = { up: [0, 41], sort: [-50, 24], kitchen: [50, 24], ledger: [0, -40], wheel: [0, -2], beds: [-26, -36], pump: [30, -36] } as const satisfies Record<string, readonly [number, number]>;
export const YARDS4U = [{ x: 0, z: 34, w: 9 }, { x: 0, z: -2, w: 11 }, { x: 0, z: -36, w: 7 }, { x: -36, z: 20, w: 6 }, { x: 50, z: 20, w: 7 }, { x: 28, z: -35, w: 8 }];
// ---- above it
/** roofs high up: x, z, half width, half depth, height */
export const ROOFS4: [number, number, number, number, number][] = [[0, 30, 14, 11, 0], [-34, 22, 12, 12, 1.6], [34, 24, 12, 11, 0.8], [0, -6, 15, 12, 3.2], [-40, -12, 11, 13, 4], [40, -12, 12, 12, 2.4], [0, -38, 18, 11, 5.6]];
/** bridges between them: along which way, where, from, to */
export const SPANS4: { x0: number; x1: number; z0: number; z1: number; y: number; y1: number; axis: 'x' | 'z' }[] = [
  { x0: -23, x1: -13, z0: 25, z1: 28, y: 1.6, y1: 0, axis: 'x' }, { x0: 13, x1: 23, z0: 26, z1: 29, y: 0, y1: 0.8, axis: 'x' }, { x0: -2, x1: 2, z0: 5, z1: 20, y: 3.2, y1: 0, axis: 'z' }, { x0: -38, x1: -35, z0: 0, z1: 11, y: 4, y1: 1.6, axis: 'z' }, { x0: 38, x1: 41, z0: -1, z1: 14, y: 2.4, y1: 0.8, axis: 'z' },
  { x0: -30, x1: -14, z0: -8, z1: -5, y: 4, y1: 3.2, axis: 'x' }, { x0: 14, x1: 29, z0: -9, z1: -6, y: 3.2, y1: 2.4, axis: 'x' }, { x0: -2, x1: 2, z0: -28, z1: -17, y: 5.6, y1: 3.2, axis: 'z' }];
export const AT4H = { lift: [0, 36], wheel: [0, -6], bar: [-40, -14], stage: [0, -42], garden: [40, -12], glass: [34, 24], cards: [-34, 22] } as const satisfies Record<string, readonly [number, number]>;
export const YARDS4H = [{ x: 0, z: 28, w: 9 }, { x: 0, z: -4, w: 9 }, { x: 0, z: -36, w: 11 }, { x: -40, z: -10, w: 7 }, { x: 40, z: -10, w: 7 }];
void cos; void min;
// ---- den4: inside the Great Mouth
export const DEN4 = { x: 30, z: 24, h: 10.5 };
export const AT4D = { door: [0, 20], dice: [-20, 4], cards: [20, 4], slots: [19.7, 9.6], cage: [0, -17], vault: [22, -21] } as const satisfies Record<string, readonly [number, number]>;
export const YARDS4D = [{ x: 0, z: 14, w: 6 }, { x: 0, z: 0, w: 7 }, { x: 0, z: -13, w: 7 }];
/** the big wheel upstairs: the game turns it, or nobody does */ export const WHEEL: { a: number | null } = { a: null };
