// C4. Behind the cage: the way down to the one room where all the money lives, and the lights that guard it.
// Everything here is plain numbers, so the picture (view/vault4.ts) and the rules (story/director.ts) can never disagree.
const { sin, cos, PI, abs, hypot, max, min, floor } = Math;
export const DEEP4 = { /** the rooms, from the door down: half the width, and where they begin and end along z */ hall: [7, 32, 18], first: [3.4, 18, -12], count: [13, -12, -36], second: [6, -36, -64], door: [9, -64, -78], vault: [19, -78, -116], h: 8 } as const;
export const AT4V = { in: [0, 29], panel: [3.6, 19.2], book: [-5.2, 24], ladder: [5.4, 26.5], desk: [0, -24], drawer: [-10.6, -18], tube: [10.4, -30], seal: [0, -65.4], dialL: [-6.8, -70], dialR: [6.8, -70], door: [0, -76.2], stage: [0, -97] } as const satisfies Record<string, readonly [number, number]>;
export const YARDS4V = [{ x: 0, z: 25, w: 5 }, { x: 0, z: -24, w: 8 }, { x: 0, z: -70, w: 6 }, { x: 0, z: -97, w: 10 }];
/** one light: where, how high, and how it moves. bar: across the way, jump it or wait. post: upright, and it wanders. gate: a whole fence that goes out now and then */
export type Beam = { k: 'bar'; z: number; y: number; on?: [every: number, lit: number, from: number]; drift?: [by: number, sec: number] } | { k: 'post'; z: number; at: number; by: number; sec: number; from?: number } | { k: 'gate'; z: number; x0: number; x1: number; on: [every: number, lit: number, from: number] };
export const BEAMS: { z0: number; z1: number; w: number; safe: [x: number, z: number]; list: Beam[] }[] = [
  { z0: 18, z1: -12, w: 3.4, safe: [0, 18.8], list: [
    { k: 'bar', z: 14.5, y: 0.35 }, { k: 'bar', z: 11, y: 0.45 }, { k: 'bar', z: 7.5, y: 0.35 }, { k: 'bar', z: 7.5, y: 1.5, on: [2.6, 1.3, 0] },
    { k: 'gate', z: 3, x0: -3.4, x1: 3.4, on: [3.2, 1.9, 0] }, { k: 'bar', z: -0.5, y: 0.4, drift: [1.1, 3.4] }, { k: 'gate', z: -4.5, x0: -3.4, x1: 0, on: [2.8, 1.5, 0] }, { k: 'gate', z: -4.5, x0: 0, x1: 3.4, on: [2.8, 1.5, 1.4] }, { k: 'bar', z: -8.6, y: 0.45 }, { k: 'bar', z: -9.9, y: 0.45, on: [2.4, 1.3, 0.6] }] },
  { z0: -36, z1: -64, w: 6, safe: [0, -35], list: [
    { k: 'post', z: -39.5, at: 0, by: 5, sec: 4.2 }, { k: 'post', z: -42, at: 0, by: 5, sec: 4.2, from: 0.5 }, { k: 'bar', z: -44.6, y: 0.4 }, { k: 'post', z: -47, at: -2.8, by: 2.6, sec: 2.6 }, { k: 'post', z: -47, at: 2.8, by: 2.6, sec: 2.6, from: 0.5 },
    { k: 'gate', z: -50.5, x0: -6, x1: -2, on: [3.6, 2.5, 0] }, { k: 'gate', z: -50.5, x0: -2, x1: 2, on: [3.6, 2.5, 1.2] }, { k: 'gate', z: -50.5, x0: 2, x1: 6, on: [3.6, 2.5, 2.4] }, { k: 'bar', z: -53.6, y: 0.45, drift: [1.6, 3] }, { k: 'post', z: -56.6, at: 0, by: 5.2, sec: 3 }, { k: 'post', z: -56.6, at: 0, by: 5.2, sec: 3, from: 0.5 }, { k: 'bar', z: -60, y: 0.35 }, { k: 'bar', z: -61.3, y: 0.45, on: [2.2, 1.2, 0] }] },
];
/** how the place is just now: t its clock, off the lights that are switched off for good, shown whether the lights can be seen at all, alarm seconds of red light left, door how far it stands open */
export const VAULT = { t: 0, off: [false, false], shown: true, alarm: 0, door: 0, bolts: 0 };
const lit = (o: [number, number, number], t: number) => { const k = (((t + o[2]) % o[0]) + o[0]) % o[0]; return k < o[1]; };
/** seconds until this one comes back on, or 9 while it is on */ export const soon = (o: [number, number, number], t: number) => { const k = (((t + o[2]) % o[0]) + o[0]) % o[0]; return k < o[1] ? 9 : o[0] - k; };
/** where a light runs at this moment: [x0, y0, z0, x1, y1, z1], or nothing when it is out */
export function runs(b: Beam, w: number, t: number): number[][] {
  if (b.k === 'bar') { if (b.on && !lit(b.on, t)) return []; const z = b.z + (b.drift ? b.drift[0] * sin(t / b.drift[1] * 2 * PI) : 0); return [[-w, b.y, z, w, b.y, z]]; }
  if (b.k === 'post') { const x = b.at + b.by * sin((t / b.sec + (b.from ?? 0)) * 2 * PI); return [[x, 0, b.z, x, 7, b.z]]; }
  return lit(b.on, t) ? [0.3, 0.9, 1.5, 2.1].map(y => [b.x0, y, b.z, b.x1, y, b.z]) : [];
}
/** is somebody here in the way of a light? foot: how high his feet are. Gives back which hallway, or -1 */
export function touched(x: number, foot: number, z: number, t: number): number {
  for (let i = 0; i < BEAMS.length; i++) { const r = BEAMS[i]; if (VAULT.off[i] || z > r.z0 || z < r.z1) continue; for (const b of r.list) { if (abs(b.z - z) > 2.2) continue; for (const [x0, y0, z0, x1, y1] of runs(b, r.w, t)) if (abs(z0 - z) < 0.24 && x > min(x0, x1) - 0.24 && x < max(x0, x1) + 0.24 && max(y0, y1) > foot + 0.05 && min(y0, y1) < foot + 1.66) return i; } }
  return -1;
}
// ---- wheel4: the roof of the Great Mouth is a roulette table, and the cat sits in the middle of it
export const WHEEL4 = { r: 15, hub: 3.1, parts: 12 }; export const YARDS4R = [{ x: 0, z: 0, w: 13 }, { x: 0, z: 9, w: 5 }];
/** what the two greedy ones are doing to the ground, for the picture. HOUSE is written by engine/greed.ts and only read by the view */
export interface Spotlight { id: number; x: number; z: number; r: number; /** 1 long before it lands, 0 as it lands, below 0 afterwards */ k: number; kind: 'arm' | 'coin' | 'paw' | 'cash' }
export const HOUSE = { on: '' as '' | 'seri' | 'neko', /** how high the cat is off the table, metres, and how hard it is pushing somebody away, 0 to 1 */ hop: 0, push: 0, spots: [] as Spotlight[], /** a ring that runs outwards: where, how far */ rings: [] as { x: number; z: number; r: number; max: number }[],
  /** something of his is for sale: three knocks. plates: where to bid, and which have been */ lot: null as null | { name: string; k: number; knocks: number; plates: { x: number; z: number; on: boolean }[]; need: number }, /** towers of coins to hide behind */ towers: [] as { x: number; z: number; k: number }[], roar: 0,
  /** roulette: how far the wheel has turned, the color that will be safe (0 red, 1 black, -1 none), and seconds left */ turn: 0, safe: -1, wait: 0, phase: 0, color: 0 };
export const clear4 = () => { HOUSE.on = ''; HOUSE.spots = []; HOUSE.rings = []; HOUSE.lot = null; HOUSE.towers = []; HOUSE.roar = 0; HOUSE.safe = -1; HOUSE.wait = 0; HOUSE.phase = 0; HOUSE.hop = 0; HOUSE.push = 0; };
/** the color of the ground there, 0 red or 1 black */ export const colorAt = (x: number, z: number, turn = HOUSE.turn) => { const a = (Math.atan2(z, x) - turn) / (2 * PI) * WHEEL4.parts; return ((floor(a) % 2) + 2) % 2; };
void cos; void hypot;
