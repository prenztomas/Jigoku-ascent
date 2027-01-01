// C3. Who sits where at dinner: the friend, and where, in metres.
import type { Hero } from '../engine/moves';
export const SEATS: [Hero, number, number][] = [[1, -1.95, -2.35], [2, -0.66, -2.72], [6, 0.66, -2.72], [5, 1.95, -2.35]];
/** the table, and what is cooking on it */
export const TABLE = { x: 0, z: -1.25, rx: 2.15, rz: 1.05, y: 0.82 }, GRILL_AT = { x: -0.98, z: -1.36, rx: 0.64, rz: 0.42 }, POT_AT = { x: 0.98, z: -1.36, rx: 0.52, rz: 0.4 };
