// C4. The chase over the roofs of Ogon-kyo, as data. s is metres along the way (the world's -z), x is across it, y is up.
// He runs by himself; whoever plays jumps, slides, dodges, climbs, holds on and shoots.
export type Floor = 'street' | 'flat' | 'tile' | 'sign' | 'carpet' | 'car' | 'glass' | 'deck';
export interface Roof { a: number; b: number; y: number; /** height at the far end */ y1: number; w: number; kind: Floor; i: number; sec: number; /** rides along with the train */ ride?: boolean }
/** low: jump over it. high: slide under it. wall: go round it. move: it goes from side to side. block: shoot it or go round through the gap on its side */
export type What = 'low' | 'high' | 'wall' | 'move' | 'block';
export interface Thing { s: number; x: number; y: number; w: number; h: number; d: number; what: What; i: number; kind: Floor; sec: number; ride?: boolean; gone?: boolean; ph?: number; /** how far it goes */ go?: number }
export interface Coin { s: number; x: number; y: number; ride?: boolean; got?: boolean }
export type Mode = 'run' | 'climb' | 'leap' | 'zip' | 'aim';
export interface Section { id: string; name: string; mode: Mode; a: number; b: number; y: number; y1: number; /** metres a second */ v: number; kind: Floor; /** leaps: how many keys */ keys?: number; /** he throws things */ throws?: number; /** how wide the way is */ w: number; how?: [keys: string, thumbs: string] }
export interface Bark { /** 1: over the roofs again, with Leto in front */ way?: 1; sec: string; at: number; who: 'nishoto' | 'robber' | 'kaouma' | 'mikouri' | 'chief' | 'croupier' | 'lady' | 'cecilia' | 'leto' | 'goon'; text: string }
/** how fast the train goes under him */ export const TRAIN = 11;
/** [length, gap after it, height against the section's, what stands on it]. J jump, S slide, l r the left or right is shut, m the middle is shut, x both sides are shut, M something crosses, B shoot it, . nothing */
type Row = [number, number, number, string];
interface Plan { id: string; name: string; mode: Mode; v: number; kind: Floor; w?: number; rows?: Row[]; up?: number; len?: number; keys?: number; throws?: number; how?: [string, string]; fall?: number }
const PLAN: Plan[] = [
  { id: 'street', name: 'Loan Street', mode: 'run', v: 8.6, kind: 'street', rows: [[276, 0, 0, '. . . J . m . S . J l . M . J S . r . x J . S M . J . .']], how: ['A D  go round     Space  jump     S  slide', 'Drag left and right     Swipe up: jump     Swipe down: slide'] },
  { id: 'ladder', name: 'The fire ladder', mode: 'climb', v: 0, kind: 'flat', up: 15, how: ['F F F  climb     A D  change ladders', 'Tap fast: climb     Swipe sideways: change ladders'] },
  { id: 'roofs', name: 'Washing day', mode: 'run', v: 9, kind: 'tile', rows: [[36, 4, 0, '. . J'], [28, 4.4, 0.7, '. S .'], [40, 4.8, 0, 'J . l .'], [24, 4.2, 1.2, '. M'], [46, 5, 0.2, 'S . J r .'], [20, 5.2, 1.4, '.'], [44, 4.6, 0, 'x . J S'], [32, 5, 0.8, 'J m'], [26, 5.4, -0.4, '. S'], [30, 0, 0.4, '. J .']] },
  { id: 'poles', name: 'Flagpoles', mode: 'leap', v: 11, kind: 'flat', len: 44, keys: 4, up: 4, how: ['Press the key as the ring closes', 'Tap the ring as it closes'] },
  { id: 'signs', name: 'The signs', mode: 'run', v: 8, kind: 'sign', w: 2.3, rows: [[30, 3.6, 0, '. J .'], [24, 3.8, 0.9, 'S .'], [34, 4, 0, '. J S'], [18, 4.2, 1.2, '.'], [36, 3.8, 0.3, 'S . J'], [22, 4.2, 1, 'J'], [40, 4, 0, '. S J .'], [24, 0, 0.6, '. .']] },
  { id: 'window', name: 'A window', mode: 'leap', v: 11, kind: 'flat', len: 15, keys: 1, up: -1.5 },
  { id: 'casino', name: 'The Golden Goose', mode: 'run', v: 9.2, kind: 'carpet', w: 7.6, rows: [[286, 0, 0, '. . M . J l . S M . m J . r S . J M . x . J l S . M r . J . .']] },
  { id: 'line', name: 'A washing line', mode: 'zip', v: 13, kind: 'flat', len: 290, up: -7.5, how: ['A D  lean', 'Drag left and right: lean'] },
  { id: 'train', name: 'The 2:10 to Nowhere', mode: 'run', v: 6.2, kind: 'car', w: 2.9, rows: [[19, 1.7, 0, '.'], [19, 1.7, 0, 'J'], [19, 1.7, 0, '. .'], [19, 1.7, 0, 'J'], [19, 1.7, 0, '.'], [19, 1.7, 0, 'J .'], [19, 1.7, 0, '.'], [19, 1.7, 0, '. J'], [19, 1.7, 0, '.'], [30, 0, 0, '.']] },
  { id: 'crane', name: 'The crane', mode: 'climb', v: 0, kind: 'flat', up: 24 },
  { id: 'high', name: 'The top of the town', mode: 'run', v: 9.4, kind: 'flat', throws: 2.7, rows: [[38, 4.6, 0, '. . B'], [30, 5, 0.9, '. J .'], [44, 5, 0, 'B . S .'], [26, 5.4, 1.3, '. J'], [48, 4.8, 0.2, '. r B . J'], [24, 5.4, 1.2, '. .'], [46, 5, 0, 'S . l B'], [34, 5.2, 0.8, 'J . S'], [42, 0, 0, '. B . J']], how: ['F  shoot what’s in the way', 'Tap: shoot what’s in the way'] },
  { id: 'glass', name: 'The winter garden', mode: 'run', v: 13.5, kind: 'glass', w: 8, fall: 19, rows: [[230, 0, 0, '. . m . l . r . x . m l . r . m . x . .']], how: ['A D  steer', 'Drag left and right: steer'] },
  { id: 'last', name: 'The long way home', mode: 'run', v: 9.6, kind: 'tile', rows: [[38, 5, 0, '. J S'], [30, 5.2, 0.8, 'M J'], [44, 5, 0, 'S l J .'], [22, 5.6, 1.4, 'J'], [48, 5, 0.1, 'x S J r'], [26, 5.4, 1, '. S'], [46, 5.2, 0, 'J M S .'], [34, 0, 0.6, '. . .']] },
  { id: 'tank', name: 'The water tank', mode: 'aim', v: 0, kind: 'flat', len: 40, how: ['Move the mouse: aim     F or click: shoot', 'Drag: aim     Tap: shoot'] },
];
/** the way home, as Leto runs it every night. Kaouma is behind him, and he knocks down what Leto steps over */
const PLAN2: Plan[] = [
  { id: 'eaves', name: 'The back of the theatre', mode: 'run', v: 8.8, kind: 'tile', rows: [[40, 4.4, 0, '. . J S'], [30, 4.6, 0.8, 'l r'], [44, 5, 0, 'J . B .'], [24, 5, 1.2, 'M'], [50, 4.8, 0, 'S J l B'], [28, 5.2, 1, 'J .'], [46, 0, 0.2, 'r S . J .']], how: ['A D  go round   Space  jump   S  slide   F  punch through', 'Drag: left and right   Swipe: jump, slide   Tap: punch through'] },
  { id: 'crane', name: 'Seven washing floors', mode: 'climb', v: 0, kind: 'flat', up: 20 },
  { id: 'letters', name: 'GRAND HOTEL HEAVEN', mode: 'run', v: 8.4, kind: 'sign', w: 2.4, rows: [[30, 3.8, 0, '. J'], [22, 4, 0.8, 'S'], [32, 4.2, 0, 'J S'], [24, 4, 1, '. J'], [36, 4.4, 0, 'S J S'], [20, 4.2, 1.1, 'J'], [34, 4, 0, 'J S .'], [26, 0, 0.5, '. J']] },
  { id: 'poles', name: 'Other people’s flags', mode: 'leap', v: 11, kind: 'flat', len: 44, keys: 4, up: 3 },
  { id: 'kitchen', name: 'The hotel kitchen', mode: 'run', v: 9.4, kind: 'carpet', w: 7.6, rows: [[250, 0, 0, '. M J . M l B . S M r J . x M . B J S . M l M J . .']] },
  { id: 'rope', name: 'The long line', mode: 'zip', v: 13.5, kind: 'flat', len: 260, up: -6, how: ['A D  lean', 'Drag left and right: lean'] },
  { id: 'slide', name: 'The whale-bone roof', mode: 'run', v: 14, kind: 'glass', w: 8, fall: 17, rows: [[240, 0, 0, '. m . r . l . x . r m . l . m . x . r . .']] },
  { id: 'stairs', name: 'Chimney street', mode: 'run', v: 9.6, kind: 'flat', rows: [[40, 4.8, 0, 'B J S'], [26, 5, 1.1, 'M .'], [46, 5.2, 0, 'l B r J'], [24, 5.4, 1.2, 'S'], [48, 5, 0.2, 'J B S M'], [30, 5.2, 1, '. J'], [44, 5, 0, 'x S B .'], [26, 5.4, 1.2, 'J']] },
  { id: 'home', name: 'Nobody’s roof', mode: 'run', v: 8.6, kind: 'flat', rows: [[34, 4.6, 0, '. J .'], [56, 0, 0.5, '. . .']] },
];
/** how far the train goes, from standing to standing */ export const RAIL = { end: 0, pull: 4.5 };
export const COURSE = { way: 0 as 0 | 1, end: 0 };
export const ROOFS: Roof[] = [], THINGS: Thing[] = [], COINS: Coin[] = [], SECTIONS: Section[] = [];
function build(way: 0 | 1) {
  ROOFS.length = THINGS.length = COINS.length = SECTIONS.length = 0; let s = 0, y = 0, n = 0, q = way ? 29 : 13; const r = () => (q = q * 16807 % 2147483647) / 2147483647, pick = (l: number[]) => l[Math.floor(r() * l.length)];
  (way ? PLAN2 : PLAN).forEach((p, sec) => {
    const a = s, y0 = y, w = p.w ?? 7, ride = p.kind === 'car', half = w / 2;
    for (const [len, gap, dy, pat] of p.rows ?? []) {
      const ra = s, Y = y0 + dy, slope = p.fall ? -p.fall / len : 0, at = (S: number) => Y + slope * (S - ra); ROOFS.push({ a: ra, b: ra + len, y: Y, y1: at(ra + len), w, kind: p.kind, i: n++, sec, ride });
      const ts = pat.split(' '), e0 = 4.5, e1 = Math.min(6, len * 0.2), step = (len - e0 - e1) / ts.length; let lane = 0;
      ts.forEach((c, i) => {
        const S = ra + e0 + step * (i + 0.62) + (r() - 0.5) * 1.2, put = (what: What, x: number, W: number, h: number, d: number, o: Partial<Thing> = {}) => THINGS.push({ s: S, x, y: at(S), w: W, h, d, what, i: n++, kind: p.kind, sec, ride, ph: r() * 6, ...o }), side = half * 0.66;
        if (c === 'J') { put('low', 0, w, 0.72 + r() * 0.16, 0.9); } else if (c === 'S') put('high', 0, w, 1.5, 0.7);
        else if (c === 'l') { put('wall', -half * 0.5, half * 1.05, 2.6, 1.6); lane = side; } else if (c === 'r') { put('wall', half * 0.5, half * 1.05, 2.6, 1.6); lane = -side; }
        else if (c === 'm') { put('wall', 0, half * 0.72, 2.7, 1.7); lane = r() < 0.5 ? -side : side; } else if (c === 'x') { put('wall', -half * 0.78, half * 0.72, 2.6, 1.5); put('wall', half * 0.78, half * 0.72, 2.6, 1.5); lane = 0; }
        else if (c === 'M') put('move', 0, 1.5, 1.7, 1.3, { go: half - 0.9 }); else if (c === 'B') put('block', 0, w, 2.3, 1.1);
        /* what fell out of his pockets, along the good way through */
        const m = c === 'J' ? 5 : c === '.' ? 3 : 4; for (let k = 0; k < m; k++) { const u = (k - (m - 1) / 2) * 1.5; if (c !== 'B') COINS.push({ s: S + u, x: (c === '.' ? lane : 'lrmx'.includes(c) ? lane : lane * 0.6), y: at(S + u) + (c === 'J' ? 1.75 - u * u * 0.09 : c === 'S' ? 0.42 : 0.85), ride }); } if (c === '.') lane = pick([-side, 0, side]);
      });
      if (gap) for (let k = 0; k < 4; k++) { const u = (k + 0.5) / 4; COINS.push({ s: ra + len - 0.6 + u * (gap + 1.2), x: lane * 0.5, y: Y + 1.5 + Math.sin(u * Math.PI) * 0.8, ride }); }
      s = ra + len + gap; if (slope) y = at(s);
    }
    if (ride) { /* the train covers more ground than he runs on it */ const ran = s - a, T = ran / p.v; for (let k = 0, S = a + 40; S < a + ran + T * TRAIN - 63; k++, S += 27 + r() * 6) { const c = 'SlSrSmSl'[k % 8]; if (c === 'S') THINGS.push({ s: S, x: 0, y, w: 9, h: 1.5, d: 0.8, what: 'high', i: n++, kind: 'deck', sec }); else THINGS.push({ s: S, x: c === 'l' ? -0.9 : c === 'r' ? 0.9 : -0.9, y, w: 1.5, h: 2.6, d: 0.9, what: 'wall', i: n++, kind: 'deck', sec }); } /* it pulls out when he lands on it and stops with its nose at the crane: that costs it 39 metres */ s = a + ran + T * TRAIN - 39; RAIL.end = T * TRAIN - 39; }
    if (p.len) s = a + p.len; if (p.up) y = y0 + p.up; else if (!p.fall) y = y0 + (p.rows?.[p.rows.length - 1][2] ?? 0);
    if (p.mode === 'zip') for (let S = a + 24, k = 0; S < s - 20; S += 15, k++) { const x = [-1.7, 1.7, 0, 1.7, -1.7, 0, -1.7][k % 7], Y = y0 + p.up! * (S - a) / p.len!; for (const X of [-1.7, 0, 1.7]) if (X !== x && (k % 3 || X !== 0 || x === 0)) THINGS.push({ s: S, x: X, y: Y - 0.6, w: 1.3, h: 2.9, d: 0.4, what: 'wall', i: n++, kind: 'deck', sec }); for (let j = 0; j < 4; j++) COINS.push({ s: S + (j - 1.5) * 1.4, x, y: Y + 0.9 }); }
    SECTIONS.push({ id: p.id, name: p.name, mode: p.mode, a, b: s, y: y0, y1: y, v: p.v, kind: p.kind, keys: p.keys, throws: p.throws, w, how: p.how });
  });
}
const KEPT: [Roof[], Thing[], Coin[], Section[]][] = [];
build(1); KEPT[1] = [[...ROOFS], [...THINGS], [...COINS], [...SECTIONS]]; build(0); KEPT[0] = [[...ROOFS], [...THINGS], [...COINS], [...SECTIONS]];
/** where he sits down at the end of the other way */ export const NEST = -KEPT[1][3][KEPT[1][3].length - 1].b + 8;
export let END = SECTIONS[SECTIONS.length - 1].b;
/** put this way down: everything here is about it from now on */
export function lay(way: 0 | 1) { const [r, t, c, s] = KEPT[way]; ROOFS.splice(0, ROOFS.length, ...r); THINGS.splice(0, THINGS.length, ...t); COINS.splice(0, COINS.length, ...c); SECTIONS.splice(0, SECTIONS.length, ...s); END = s[s.length - 1].b; COURSE.way = way; };
export const BARKS4: Bark[] = [
  { sec: 'street', at: 0.03, who: 'nishoto', text: 'Police! Stop!' }, { sec: 'street', at: 0.11, who: 'robber', text: 'Which police?' }, { sec: 'street', at: 0.18, who: 'nishoto', text: '...Just STOP!' }, { sec: 'street', at: 0.36, who: 'lady', text: 'My noodles! Those had INTEREST on them!' }, { sec: 'street', at: 0.45, who: 'nishoto', text: 'Sorry! Sorry, ma’am! Sorry!' }, { sec: 'street', at: 0.64, who: 'robber', text: 'You’re apologising to the noodles?' }, { sec: 'street', at: 0.84, who: 'kaouma', text: 'Nishoto! He’s going UP!' },
  { sec: 'ladder', at: 0.1, who: 'robber', text: 'That ladder’s rented, by the way. They charge by the rung.' }, { sec: 'ladder', at: 0.45, who: 'nishoto', text: 'Stop THROWING things at me!' }, { sec: 'ladder', at: 0.66, who: 'robber', text: 'I’m not throwing. I’m letting go.' },
  { sec: 'roofs', at: 0.06, who: 'nishoto', text: 'I had a desk. I used to have a DESK.' }, { sec: 'roofs', at: 0.26, who: 'robber', text: 'You’re fast, for a man in those shoes!' }, { sec: 'roofs', at: 0.34, who: 'nishoto', text: 'They’re regulation!' }, { sec: 'roofs', at: 0.55, who: 'mikouri', text: 'Go, Nishoto! Left! No, the OTHER left!' }, { sec: 'roofs', at: 0.8, who: 'robber', text: 'Mind the gap. It’s a big one.' },
  { sec: 'poles', at: 0.05, who: 'nishoto', text: 'Oh, you’re joking.' },
  { sec: 'signs', at: 0.07, who: 'robber', text: 'Don’t look down!' }, { sec: 'signs', at: 0.16, who: 'nishoto', text: 'I wasn’t going to!' }, { sec: 'signs', at: 0.28, who: 'nishoto', text: '...Why did you SAY that?' }, { sec: 'signs', at: 0.7, who: 'robber', text: 'Look at you! Most of them go home at the noodles.' },
  { sec: 'casino', at: 0.05, who: 'croupier', text: 'Sir! Your membership card, sir!' }, { sec: 'casino', at: 0.13, who: 'nishoto', text: 'Police business!' }, { sec: 'casino', at: 0.2, who: 'croupier', text: 'Then it’s double, sir!' }, { sec: 'casino', at: 0.48, who: 'robber', text: 'Put it all on red for me!' }, { sec: 'casino', at: 0.58, who: 'croupier', text: 'Red wins!' }, { sec: 'casino', at: 0.66, who: 'robber', text: 'WHAT? No! I have to go back!' }, { sec: 'casino', at: 0.74, who: 'nishoto', text: 'Then go BACK!' },
  { sec: 'line', at: 0.03, who: 'nishoto', text: 'No. No, no, no, no...' }, { sec: 'line', at: 0.24, who: 'robber', text: 'It’s only a washing line!' }, { sec: 'line', at: 0.46, who: 'nishoto', text: 'Whose underpants ARE these?' }, { sec: 'line', at: 0.82, who: 'robber', text: 'Let go NOW! Trust me!' },
  { sec: 'train', at: 0.06, who: 'nishoto', text: 'Trust you? I’m on a TRAIN!' }, { sec: 'train', at: 0.3, who: 'chief', text: 'Mr. Nishoto! Is that you? You need a ticket for the roof!' }, { sec: 'train', at: 0.42, who: 'nishoto', text: 'Put it on Kaouma!' }, { sec: 'train', at: 0.56, who: 'chief', text: 'Lovely! Duck, please!' },
  { sec: 'crane', at: 0.06, who: 'robber', text: 'Don’t you ever get tired?' }, { sec: 'crane', at: 0.24, who: 'nishoto', text: 'I’ve been tired since I DIED!' }, { sec: 'crane', at: 0.5, who: 'robber', text: 'You could just go home, you know!' }, { sec: 'crane', at: 0.66, who: 'nishoto', text: 'I don’t know where that is!' }, { sec: 'crane', at: 0.84, who: 'robber', text: '...Yeah. Well.' },
  { sec: 'high', at: 0.04, who: 'robber', text: 'Catch!' }, { sec: 'high', at: 0.12, who: 'nishoto', text: 'Is that on FIRE?' }, { sec: 'high', at: 0.3, who: 'robber', text: 'A little fire never hurt anybody!' }, { sec: 'high', at: 0.4, who: 'robber', text: 'Well... almost anybody.' }, { sec: 'high', at: 0.72, who: 'nishoto', text: 'That was somebody’s chimney!' },
  { sec: 'glass', at: 0.05, who: 'nishoto', text: 'This is GLASS!' }, { sec: 'glass', at: 0.3, who: 'nishoto', text: 'My trousers! They’re the only ones I’ve got!' }, { sec: 'glass', at: 0.62, who: 'robber', text: 'Ha! You’re enjoying this!' }, { sec: 'glass', at: 0.76, who: 'nishoto', text: 'I am NOT!' },
  { sec: 'last', at: 0.06, who: 'robber', text: 'Why won’t you... quit?' }, { sec: 'last', at: 0.16, who: 'nishoto', text: 'You robbed... a ten-year-old!' }, { sec: 'last', at: 0.34, who: 'robber', text: 'She’s TEN?' }, { sec: 'last', at: 0.48, who: 'robber', text: '...I only saw the scroll.' }, { sec: 'last', at: 0.72, who: 'nishoto', text: 'End of the roof, son.' }, { sec: 'last', at: 0.86, who: 'robber', text: 'There’s always another roof.' },
  { sec: 'tank', at: 0.05, who: 'robber', text: 'Forty metres! You won’t hit me from there!' }, { sec: 'tank', at: 0.5, who: 'nishoto', text: 'I’m not aiming at you.' },
  // ---- the other way home
  { way: 1, sec: 'eaves', at: 0.03, who: 'leto', text: 'Step where I step!' }, { way: 1, sec: 'eaves', at: 0.14, who: 'kaouma', text: 'You didn’t step there. You jumped there.' }, { way: 1, sec: 'eaves', at: 0.3, who: 'leto', text: 'People live under this. Be LIGHT.' }, { way: 1, sec: 'eaves', at: 0.5, who: 'kaouma', text: 'I am light.' }, { way: 1, sec: 'eaves', at: 0.62, who: 'lady', text: 'Who’s moving FURNITURE up there?' }, { way: 1, sec: 'eaves', at: 0.84, who: 'leto', text: 'You went through that. I went over that.' }, { way: 1, sec: 'eaves', at: 0.92, who: 'kaouma', text: 'It was in the way.' },
  { way: 1, sec: 'crane', at: 0.1, who: 'leto', text: 'Mrs. Ono’s plants. She never looks before she waters.' }, { way: 1, sec: 'crane', at: 0.45, who: 'kaouma', text: 'How long have you been doing this?' }, { way: 1, sec: 'crane', at: 0.68, who: 'leto', text: 'Since the first night. You get lost less, up here.' },
  { way: 1, sec: 'letters', at: 0.06, who: 'leto', text: 'We’re in the O. Mind the N.' }, { way: 1, sec: 'letters', at: 0.34, who: 'kaouma', text: 'Did they ever catch you?' }, { way: 1, sec: 'letters', at: 0.48, who: 'leto', text: 'Your friend with the shoes. Just him.' }, { way: 1, sec: 'letters', at: 0.74, who: 'kaouma', text: 'Yeah. He does that.' },
  { way: 1, sec: 'poles', at: 0.05, who: 'leto', text: 'Don’t let go until you feel stupid!' },
  { way: 1, sec: 'kitchen', at: 0.05, who: 'leto', text: 'Evening, chef! Smells lovely!' }, { way: 1, sec: 'kitchen', at: 0.14, who: 'goon', text: 'HEY! Hygiene!' }, { way: 1, sec: 'kitchen', at: 0.32, who: 'leto', text: 'Take a dumpling! On your left!' }, { way: 1, sec: 'kitchen', at: 0.42, who: 'kaouma', text: '...That’s a good dumpling.' }, { way: 1, sec: 'kitchen', at: 0.68, who: 'goon', text: 'That’s FOUR you’ve had! I’m writing it down!' }, { way: 1, sec: 'kitchen', at: 0.86, who: 'leto', text: 'Put it in the book!' },
  { way: 1, sec: 'rope', at: 0.06, who: 'kaouma', text: 'Whose line is this?' }, { way: 1, sec: 'rope', at: 0.3, who: 'leto', text: 'Mine! I put it up!' }, { way: 1, sec: 'rope', at: 0.46, who: 'kaouma', text: 'When?' }, { way: 1, sec: 'rope', at: 0.58, who: 'leto', text: 'I was hoping you wouldn’t ask!' },
  { way: 1, sec: 'slide', at: 0.06, who: 'leto', text: 'This is the good bit!' }, { way: 1, sec: 'slide', at: 0.4, who: 'kaouma', text: 'Ha!' }, { way: 1, sec: 'slide', at: 0.52, who: 'leto', text: 'Was that a LAUGH?' }, { way: 1, sec: 'slide', at: 0.64, who: 'kaouma', text: 'No.' },
  { way: 1, sec: 'stairs', at: 0.06, who: 'leto', text: 'My youngest would’ve loved this. He climbed everything.' }, { way: 1, sec: 'stairs', at: 0.36, who: 'kaouma', text: 'Would’ve?' }, { way: 1, sec: 'stairs', at: 0.5, who: 'leto', text: 'Keep up!' }, { way: 1, sec: 'stairs', at: 0.8, who: 'leto', text: 'Nearly there. Wipe your feet.' },
  { way: 1, sec: 'home', at: 0.1, who: 'kaouma', text: 'You live here?' }, { way: 1, sec: 'home', at: 0.42, who: 'leto', text: 'I keep my lamps here.' },
];
/** where the flagpoles are: s, and how high */
export const pole = (q: Section, j: number): [s: number, y: number] => [q.a + (q.b - q.a) * (j + 0.5) / 4.5 + 3, q.y + 3.4 + (q.y1 - q.y) * (j + 0.5) / 4];
/** the bolts in the tank: x, height over the roof, and how far past the roof's end */ export const BOLTS: [number, number, number][] = [[-1.5, 6.9, 5.6], [1.6, 7.3, 5.6], [0, 11, 5.3]];
