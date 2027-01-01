// C3. The people of the city that eats: enormous, dirty, never without something in their hands. Some of them have begun to change, and nobody mentions it.
import type { CROWD } from './townsfolk';
type Wear = (typeof CROWD)[number];
const DIRT: [string, string, string, string][] = [['#9a6a3a', '#d8c088', '#5a6a2c', '#3a2418'], ['#7a7a3a', '#d8d098', '#8a3a24', '#4a3020'], ['#a8803c', '#e8d8a0', '#6a3a24', '#2a1c14'], ['#8a4a2c', '#e0b878', '#c89a34', '#5a3a24']], mix = (n: number) => [DIRT[n % 4], DIRT[(n + 1) % 4], DIRT[(n + 2) % 4]];
export const FAT: Wear[] = [
  // a man like a full sack, bowl in hand
  { g: { blank: true, build: 'glutton', skull: 'pear', nose: 'button', cut: 'coat', robe: '#9a6a3a', print: '#d8c088', pattern: 'checks', sash: '#5a6a2c', legs: '#4a3a24', hair: 'topknot', skin: '#e0aa80', face: 5, apron: '#d8c49a', right: 'bowl' }, size: 1.06, tints: mix(0), acts: ['eat', 'laugh', 'eat'] },
  // his wife, wider
  { g: { blank: true, build: 'blimp', skull: 'jowl', nose: 'button', robe: '#8a4a2c', print: '#e8c888', pattern: 'flowers', sash: '#c89a34', hair: 'bun', skin: '#eab890', face: 1, apron: '#e8dcb8', left: 'basket', right: 'apple' }, size: 1.0, tints: mix(3), acts: ['eat', 'talk', 'laugh'] },
  // begun to turn: ears, a snout, and still ordering
  { g: { blank: true, build: 'glutton', kin: 'hog', skin: '#e4a088', robe: '#7a7a3a', print: '#d8d098', pattern: 'waves', sash: '#8a3a24', hair: 'none', apron: '#d8c49a', right: 'bowl' }, size: 1.04, tints: mix(1), acts: ['eat', 'eat', 'laugh'] },
  // a merchant who eats his own goods
  { g: { blank: true, build: 'blimp', skull: 'square', nose: 'wide', whiskers: 'thin', beard: '#3a2418', over: '#5a5a24', robe: '#c8a04a', print: '#7a3a1c', pattern: 'lattice', sash: '#7a2a1c', hair: 'short', skin: '#d89a70', face: 0, left: 'bag', right: 'candy' }, size: 1.1, tints: mix(2), acts: ['offer', 'eat', 'talk'] },
  // a child who has had four lunches
  { g: { blank: true, build: 'cub', skull: 'child', cut: 'coat', robe: '#c89034', print: '#fff0c0', pattern: 'dots', sash: '#6a7a2c', legs: '#6a4a2c', hair: 'buns', skin: '#f0c098', face: 4, right: 'candy' }, size: 0.8, tints: mix(0), acts: ['eat', 'cheer', 'look'] },
  // an old man who brought his own chair, once
  { g: { blank: true, build: 'blimp', skull: 'jowl', nose: 'big', ears: 'low', whiskers: 'droop', beard: '#cfc4ae', robe: '#6a6a34', print: '#c8c088', pattern: 'stripes', sash: '#a87a34', hair: 'grey', hue: '#cfc4ae', skin: '#dca888', face: 3, right: 'bowl' }, size: 0.94, tints: mix(1), acts: ['eat', 'guard', 'look'] },
  // a cook, half pig, tray first
  { g: { blank: true, build: 'blimp', kin: 'hog', skin: '#d88c74', cut: 'coat', robe: '#a84a2c', print: '#ffd8a0', pattern: 'arrows', sash: '#e0c060', legs: '#5a4a2c', hair: 'none', apron: '#efe4c4', hat: 'band', right: 'tray' }, size: 1.02, tints: mix(3), acts: ['offer', 'eat', 'call'] },
  // a lady with three chins and four sauces
  { g: { blank: true, build: 'glutton', skull: 'pear', nose: 'button', robe: '#a89a3a', print: '#f4ecc0', pattern: 'petals', sash: '#8a3a4a', hair: 'bob', hue: '#5a3018', skin: '#f0c4a0', face: 7, bow: true, right: 'fan' }, size: 1.0, tints: mix(2), acts: ['fan', 'eat', 'laugh'] },
];
