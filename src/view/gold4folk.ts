// C4. The people of the city of gold: toads and crocodiles in good suits, and the ones who came to borrow. Every suit has been worn a little too long.
import type { CROWD } from './townsfolk';
type Wear = (typeof CROWD)[number]; type Dye = [string, string, string, string];
const SUIT: Dye[] = [['#1c2a5a', '#e8d8a0', '#e0a02c', '#15121c'], ['#3a1a4a', '#f0c8e0', '#3ac8d8', '#15121c'], ['#14343a', '#d8f0e0', '#ff6a4a', '#15121c'], ['#5a1a24', '#f8e0b8', '#f0c04a', '#15121c'], ['#3a3a44', '#f0f0f0', '#c83a5a', '#15121c'], ['#c8a04a', '#3a2010', '#1c2a5a', '#15121c'], ['#e8e0d0', '#2a2a4a', '#b02a3a', '#15121c']], mix = (...n: number[]) => n.map(i => SUIT[i % 7]);
export const GREED: Wear[] = [
  // a toad who has never lost, by his own account
  { g: { build: 'stout', kin: 'frog', skin: '#5f8a3a', print2: '#f0e6b0', cut: 'suit', robe: '#1c2a5a', print: '#e8d8a0', pattern: 'stripes', sash: '#e0a02c', legs: '#141c3c', hair: 'none', bow: true, right: 'pipe' }, size: 1.0, tints: mix(0, 3, 5), acts: ['smoke', 'laugh', 'sleeves'] },
  // a crocodile from the lending office, smiling
  { g: { build: 'lanky', kin: 'croc', skin: '#3f7a4a', print2: '#dcd8a4', cut: 'suit', robe: '#5a1a24', print: '#f8e0b8', pattern: 'stripes', sash: '#ffcf3a', legs: '#2a1016', hair: 'none', left: 'case' }, size: 1.12, tints: mix(3, 1, 4), acts: ['hips', 'look', 'talk'] },
  // his partner, twice as wide
  { g: { build: 'giant', kin: 'croc', skin: '#5a6a3a', print2: '#e8d8a0', cut: 'suit', robe: '#14343a', print: '#d8f0e0', pattern: 'checks', sash: '#ff8a3a', legs: '#101e24', hair: 'none', glasses: 'one' }, size: 1.14, tints: mix(2, 0, 6), acts: ['guard', 'hips', 'look'] },
  // a toad lady in a robe worth more than her house, which she no longer has
  { g: { build: 'bell', kin: 'frog', skin: '#b8863a', print2: '#fff0c8', over: '#3a1a4a', robe: '#c8a04a', print: '#7a1a2a', pattern: 'clouds', sash: '#1c2a5a', hair: 'none', pin: '#ffd34d', right: 'fan' }, size: 1.04, tints: mix(5, 1, 6), acts: ['fan', 'laugh', 'talk'] },
  // a croupier: thin, polite, counts everything twice
  { g: { build: 'slim', kin: 'croc', skin: '#7a8a5a', print2: '#f0e8c0', cut: 'suit', robe: '#e8e0d0', print: '#2a2a4a', pattern: 'lattice', sash: '#b02a3a', legs: '#1a1a2c', hair: 'none', bow: true, right: 'tray' }, size: 1.02, tints: mix(6, 4, 0), acts: ['offer', 'bow', 'call'] },
  // a blue toad who sold the shirt under the jacket
  { g: { build: 'lanky', kin: 'frog', skin: '#4a7a9a', print2: '#e0ecec', cut: 'suit', robe: '#3a3a44', print: '#f0f0f0', pattern: 'weave', sash: '#c83a5a', legs: '#24242c', hair: 'none', left: 'bag' }, size: 0.98, tints: mix(4, 2, 0), acts: ['droop', 'look', 'sleeves'] },
  // a white crocodile, old money
  { g: { build: 'granny', kin: 'croc', skin: '#d8d4c4', print2: '#fff8e8', over: '#1c2a5a', robe: '#e8e0d0', print: '#c8a04a', pattern: 'petals', sash: '#e0a02c', hair: 'none', glasses: 'round', right: 'umbrella' }, size: 1.06, tints: mix(6, 0, 3), acts: ['umbrella', 'look'] },
  // a red toad child minding the luggage, for a fee
  { g: { build: 'imp', kin: 'frog', skin: '#b8482e', print2: '#ffe0b0', cut: 'suit', robe: '#c8a04a', print: '#3a2010', pattern: 'dots', sash: '#1c2a5a', legs: '#3a2414', hair: 'none', hat: 'cap', right: 'relics' }, size: 0.74, tints: mix(5, 3, 2), acts: ['cheer', 'look', 'offer'] },
  // people, still. They came for one evening
  { g: { build: 'slim', skull: 'sharp', cut: 'suit', robe: '#1c2a5a', print: '#e8d8a0', pattern: 'stripes', sash: '#c83a5a', legs: '#141c3c', hair: 'short', face: 5, skin: '#dcb090' }, size: 1.0, tints: mix(0, 4, 2), acts: ['droop', 'chin', 'look'] },
  { g: { build: 'swan', skull: 'sharp', robe: '#7a1a4a', print: '#ffd870', pattern: 'petals', sash: '#101a44', hair: 'bob', skin: '#f4d8c4', face: 7, right: 'fan', pin: '#ffd34d' }, size: 0.98, tints: mix(1, 3, 5), acts: ['fan', 'laugh', 'look'] },
  // a cat who works the tables
  { g: { build: 'slim', kin: 'cat', skin: '#2c2a3a', print2: '#e8e0d8', cut: 'suit', robe: '#b02a3a', print: '#ffe0a0', pattern: 'checks', sash: '#ffcf3a', legs: '#1a1420', hair: 'none', bow: true, left: 'relics' }, size: 0.9, tints: mix(3, 6, 1), acts: ['sleeves', 'offer', 'nod'] },
  // a wishing doll with both eyes painted, and nothing to show for it
  { g: { build: 'imp', kin: 'daruma', skin: '#d8a030', print2: '#fff0d0', robe: '#1c2a5a', print: '#f0c04a', pattern: 'clouds', sash: '#c8342c', hair: 'none', wide: 1.15 }, size: 0.86, tints: mix(0, 5, 3), acts: ['guard', 'cheer'] },
];
