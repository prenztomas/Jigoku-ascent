// Kaouma's move data. Frames at 60 per second, distances in centimetres. Pure data, no code.
export interface Hit { at: number; dmg: number; x0: number; x1: number; y0: number; y1: number; push: number; launch?: number; splat?: boolean; crush?: boolean; kind: 'light' | 'heavy' | 'launch' | 'sin'; stop: number }
export interface Move {
  id: string; name: string; canon: boolean; slot: 'L' | 'H' | 'U' | 'S' | 'air'; startup: number; total: number;
  /** frame advantage when blocked, and when it hits a standing opponent */
  block: number | null; onHit: number; hits: Hit[]; dash?: [from: number, to: number, speed: number][];
  next?: string; window?: [number, number]; cost?: number; note: string; guard?: number; cinematic?: boolean;
}
const h = (at: number, dmg: number, reach: number, o: Partial<Hit> = {}): Hit => ({ at, dmg, x0: 10, x1: reach, y0: 80, y1: 165, push: 6, kind: 'light', stop: 6, ...o });
const list: Move[] = [
  { id: 'L1', name: 'Kaimaren Martial Arts', canon: true, slot: 'L', startup: 11, total: 28, block: 0, onHit: 8, hits: [h(11, 40, 96)], dash: [[5, 11, 3]], next: 'L2', window: [12, 26], guard: 6, note: 'Punch and kick string that flows into his other moves' },
  { id: 'L2', name: 'Kaimaren Martial Arts', canon: true, slot: 'L', startup: 11, total: 29, block: -2, onHit: 7, hits: [h(11, 30, 100)], dash: [[4, 11, 4]], next: 'L3', window: [12, 27], guard: 6, note: '' },
  { id: 'L3', name: 'Kaimaren Martial Arts', canon: true, slot: 'L', startup: 15, total: 40, block: -9, onHit: 4, hits: [h(15, 45, 128, { push: 13, stop: 9, y0: 100, y1: 185 })], dash: [[5, 15, 5]], guard: 12, note: '' },
  { id: 'La', name: 'Palm Check', canon: false, slot: 'L', startup: 13, total: 30, block: 1, onHit: 9, hits: [h(13, 40, 92, { push: 9, stop: 7 })], dash: [[6, 13, 4]], guard: 10, note: 'Slower, but leaves him ahead' },
  { id: 'H1', name: 'Relentless Pursuit', canon: true, slot: 'H', startup: 18, total: 40, block: -7, onHit: 5, hits: [h(18, 15, 104, { stop: 7 })], dash: [[7, 18, 15]], next: 'H2', window: [19, 40], guard: 8, note: 'Dash in, then press again up to three times within 6.5 seconds' },
  { id: 'H2', name: 'Relentless Pursuit', canon: true, slot: 'H', startup: 13, total: 35, block: -7, onHit: 5, hits: [h(13, 20, 106, { stop: 8, push: 8 })], dash: [[4, 13, 12]], next: 'H3', window: [14, 35], guard: 10, note: '' },
  { id: 'H3', name: 'Relentless Pursuit', canon: true, slot: 'H', startup: 14, total: 37, block: -7, onHit: 5, hits: [h(14, 25, 108, { stop: 9, push: 10 })], dash: [[4, 14, 13]], next: 'H4', window: [15, 37], guard: 12, note: '' },
  { id: 'H4', name: 'Relentless Pursuit', canon: true, slot: 'H', startup: 18, total: 50, block: -13, onHit: 0, hits: [h(18, 30, 118, { stop: 15, push: 24, splat: true, kind: 'heavy' })], dash: [[9, 18, 15]], guard: 22, cinematic: true, note: '' },
  { id: 'Ha', name: 'Kaima Breaker', canon: false, slot: 'H', startup: 22, total: 48, block: -7, onHit: 0, hits: [h(22, 90, 118, { stop: 13, push: 19, crush: true, splat: true, kind: 'heavy', y0: 60, y1: 180 })], dash: [[14, 22, 9]], guard: 48, note: 'One heavy fist that shatters guard' },
  { id: 'U1', name: 'Roundhouse Ascent', canon: false, slot: 'U', startup: 15, total: 43, block: -15, onHit: 0, hits: [h(15, 60, 104, { stop: 10, push: 1.3, launch: 12.4, kind: 'launch', y0: 40, y1: 215 })], dash: [[7, 15, 4]], guard: 14, note: 'Rising kick that launches' },
  { id: 'Ua', name: 'Spirit Step Knee', canon: false, slot: 'U', startup: 17, total: 45, block: -14, onHit: 0, hits: [h(17, 60, 92, { stop: 10, push: 1.6, launch: 11.8, kind: 'launch', y0: 60, y1: 200 })], dash: [[5, 18, 14]], guard: 14, note: 'Launches out of a dash' },
  { id: 'S1', name: 'Wrath of Kaima Reiki', canon: true, slot: 'S', startup: 16, total: 58, block: -14, onHit: 0, hits: [h(16, 130, 235, { x0: -235, stop: 14, push: 10, launch: 9.6, kind: 'sin', y0: 0, y1: 240 })], next: 'S2', window: [24, 58], cost: 100, guard: 30, cinematic: true, note: 'Shockwave all around him. Press again to throw a giant spirit fist' },
  { id: 'S2', name: 'Spirit Projection', canon: true, slot: 'S', startup: 20, total: 56, block: -14, onHit: 0, hits: [], dash: [[1, 16, -10]], guard: 24, note: '' },
  { id: 'Sa', name: 'Open Meridian', canon: false, slot: 'S', startup: 20, total: 34, block: null, onHit: 0, hits: [], cost: 50, note: 'Costs half the Ultimate charge. Fills Reiki at once' },
  { id: 'J1', name: 'Falling Heel', canon: false, slot: 'air', startup: 9, total: 30, block: 2, onHit: 12, hits: [h(9, 50, 98, { y0: -40, y1: 110, stop: 8, push: 7 })], guard: 8, note: 'Jump, then press Basic Attack or Main Skill' },
];
export const MOVES: Record<string, Move> = Object.fromEntries(list.map(m => [m.id, m]));
export const KIT = { L: ['L1', 'La'], H: ['H1', 'Ha'], U: ['U1', 'Ua'], S: ['S1', 'Sa'] } as const;
export const REIKI_LIGHT = 1.6, REIKI_SIN = 1.35;
