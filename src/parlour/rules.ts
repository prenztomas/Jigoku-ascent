// C4. The tables and the odd jobs of the city of gold: names, how each one goes, how long and how hard.
export type Table = 'dice' | 'cards' | 'frogs' | 'slots' | 'pins' | 'tray' | 'wash' | 'sort' | 'stamp' | 'code' | 'dial' | 'bid' | 'jackpot';
export interface Rule { name: string; /** what the hands do: with a mouse, with a thumb */ how: [string, string]; /** points that count as doing it properly, per level */ need: [number, number, number]; sec: [number, number, number]; unit: string; /** you put money on it */ bet?: boolean }
export const TABLES: Record<Table, Rule> = {
  dice: { name: 'Odd or Even', how: ['Odd or even? Win, and take it, or let it ride. Watch his cheeks.', 'Odd or even? Win, and take it, or let it ride. Watch his cheeks.'], need: [1, 1, 1], sec: [999, 999, 999], unit: 'wins', bet: true },
  cards: { name: 'Nine is Heaven', how: ['Closest to nine wins. Ten counts as nothing, and so does the first digit.', 'Closest to nine wins. Ten counts as nothing, and so does the first digit.'], need: [2, 2, 2], sec: [999, 999, 999], unit: 'hands', bet: true },
  frogs: { name: 'The Frog Derby', how: ['Pick a frog. Then shout when the ring closes.', 'Pick a frog. Then tap when the ring closes.'], need: [1, 1, 1], sec: [999, 999, 999], unit: 'wins', bet: true },
  slots: { name: 'The Hungry Machine', how: ['Stop each reel: click it, or press 1, 2, 3.', 'Tap a reel to stop it.'], need: [1, 1, 1], sec: [999, 999, 999], unit: 'wins', bet: true },
  pins: { name: 'Silver Rain', how: ['Hold to shoot. The longer, the harder.', 'Hold to shoot. The longer, the harder.'], need: [4, 5, 6], sec: [60, 60, 60], unit: 'in the mouth', bet: true },
  tray: { name: 'Eleven Glasses', how: ['Keep the tray level: left and right, or move the mouse.', 'Drag left and right to keep the tray level.'], need: [6, 7, 8], sec: [38, 44, 48], unit: 'glasses' },
  wash: { name: 'Eye Bath', how: ['Hold and scrub. Stop when it looks at you.', 'Scrub with your thumb. Stop when it looks at you.'], need: [90, 93, 95], sec: [55, 55, 55], unit: '% clean' },
  sort: { name: 'Left is Real', how: ['Real coins left, fakes right: arrow keys, or flick them.', 'Flick real coins left, fakes right.'], need: [22, 28, 34], sec: [45, 48, 50], unit: 'sorted' },
  stamp: { name: 'Window Nine', how: ['Read the rules. Stamp each form YES or NO.', 'Read the rules. Stamp each form YES or NO.'], need: [8, 9, 10], sec: [80, 85, 90], unit: 'right' },
  code: { name: 'The Lock with Eyes', how: ['Gold eye: right sign, right place. Blue eye: right sign, wrong place.', 'Gold eye: right sign, right place. Blue eye: right sign, wrong place.'], need: [1, 1, 1], sec: [999, 999, 999], unit: 'open' },
  dial: { name: 'The Old Dial', how: ['Drag the dial. Hold still where it ticks loudest.', 'Drag the dial. Hold still where it ticks loudest.'], need: [3, 4, 5], sec: [80, 85, 95], unit: 'numbers' },
  jackpot: { name: 'The Cat’s Own Machine', how: ['Stop each reel: 1, 2, 3, or Space. Two paws and it hits itself. Two skulls and it hits you.', 'Tap each reel to stop it. Two paws and it hits itself. Two skulls and it hits you.'], need: [1, 1, 1], sec: [26, 24, 22], unit: 'hit', bet: true },
  bid: { name: 'Going, Going', how: ['Buy below what it’s worth. Stop when it isn’t.', 'Buy below what it’s worth. Stop when it isn’t.'], need: [25, 35, 45], sec: [999, 999, 999], unit: 'made' },
};
export interface Outcome { won: boolean; score: number; need: number; left?: boolean; /** what his stake turned into: 0 is gone, 2 is double. Jobs: how much of the pay he gets */ times: number }
