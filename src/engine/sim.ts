// The duel itself. Deterministic: same inputs, same result, on any machine. It draws nothing.
import { through, VENDETTA, FLOAT, FIST_RANGE, KITS, MOVES, REIKI_LIGHT, REIKI_SIN, type Hit, type Kind, type Move } from './moves';
import { FORMS, FURY, GREEN, pace as formed, power as mighty, reach, RITE, STORM, tough, type FormId } from './forms'; // FORMS
import { SIDE } from './shape';
import { gallop, mount, press, RIDE, type Ride } from './ride';
export const IN = { L: 1, R: 2, U: 4, D: 8, a: 16, b: 32, c: 64, s: 128, /** the extra button: Mang Kanor's blessing */ h: 256 } as const;
/** every button that isn't a direction */ const BTN = 0x1f0;
export type State = 'idle' | 'walk' | 'dash' | 'bdash' | 'jump' | 'move' | 'hit' | 'block' | 'air' | 'down' | 'getup' | 'splat' | 'parry' | 'step' | 'crush';
export interface Fighter {
  x: number; y: number; vx: number; vy: number; face: 1 | -1; st: State; t: number; stun: number; mv: string; done: number; hp: number; grey: number; sin: number; reiki: number; guard: number;
  prev: number; buf: number; bufT: number; tapL: number; tapR: number; kit: [number, number, number, number]; juggle: number; combo: number; comboDmg: number; power: number; walk: number; rest: number; splatted: number; inv: number;
  /** Main Skill: frames until it is ready, the next Pursuit recast (0 = none), its short wait, and how long it stays available */
  cd: number; rc: number; rcCd: number; rcT: number;
  /** after the Ultimate's shockwave: frames left to press again for the spirit fist, and the power it carries */
  sr: number; srPow: number;
  /** 0 Kaouma, 1 Nishoto, 2 Cecilia, 5 Agario, 6 Mikouri, 9 Mang Kanor. rage: frames of No Mercy left. bless: frames of Mikouri's Blessing left. zip: frames of the head start her Barrage gives her */
  /** FORMS. form: what a scroll has turned him into, '' for himself. pocket: the scroll that is waiting for his Ultimate. sealed: he has no Ultimate left. haste, slow: frames of quicker or slower feet. storm: frames left to follow Shuriken Gale with a second dash, and its short wait */ form: FormId | ''; /** the scroll he has just opened: he changes with the next step he is able to */ call: FormId | ''; pocket: FormId | ''; sealed: boolean; haste: number; slow: number; storm: number; stormCd: number; /** the change is over */ formed?: boolean;
  hero: Kind; rage: number; bless: number; zip: number;
  /** Eternal Embers: ticks of burning left on him, frames until the next, and who lit him. bare: the share of his own defense Leto has given away, and for how long. hauled: frames of being dragged along by the whip, and where to */ burn: number; burnT: number; burnBy: number; bare: number; bareT: number; hauled: number;
  /** Mang Kanor: frames until his blessing is ready again, frames his scarecrows have left, and the scarecrows */
  gcd: number; reap: number; crops: Straw[];
  /** the Ultimate: frames until it is ready, and how many this wait has been cut short by. sin is the same wait shown as a bar, 0 to 100 */
  ucd: number; ucut: number; /** no powers yet: fists, feet and pistols only */ plain?: boolean;
  /** held in the air by Celestial Suspension: frames left */
  held: number;
  /** Basic Attacks: frames until a new string may start, and how many landed since the last skill did */
  lull: number; worn: number;
  /** a sidestep, dash or jump pressed a little early, and how many frames it is still remembered. slip: speed carried from a dash into a strike. stuck: the blow was blocked, so there is no way out of its recovery */
  go: number; goT: number; slip: number; stuck: boolean;
  /** frames Basic Attack has been held down without a break */ hold: number;
  /** C4: how much longer Leto's whip is in this fight, centimetres */ long?: number;
  /** a scroll takes part of every blow: what is left of it, while it lasts */ husk?: number;
  /** one of the Kaimaren: Kaouma is, the straw warden isn't */ kaimaren: boolean;
  /** story enemies: how much health they start with, how fast they walk (1 = like a fighter), and whether this place in the crowd is empty */
  max: number; pace: number; out: boolean;
  /** a boss: how far his body reaches to each side, in centimetres. 0 for everyone else. Blows wear him down but never move, stagger or lift him, and nobody can shove him. Below 0 he is rushing past and touches nobody */ giant: number; /** 3D fights: the angle from the line to the foe to where he has aimed this blow, how far it carried him that way this frame, and a spot of the ground he remembers */ slant?: number; run?: number; spot?: [number, number]; /** nothing small stops him once he has started to swing */ firm?: boolean; /** C3: more room to hit than a person: a flock, a pair of wings */ wide?: number; /** C3: he is after somebody else than the player: a friend who fights beside them */ lure?: Fighter; /** a guard with a shield: it blocks everything from the front until its guard breaks */ wall: boolean; /** how much harder he is hit right now */ soft: number;
}
/** one of his scarecrows. side: -1 stands with him, 1 goes round behind the enemy. mt: frames into the move it is copying, below 0 while it still waits. sore: frames since it was last hit */
export interface Straw { side: 1 | -1; x: number; face: 1 | -1; hp: number; max: number; t: number; mv: string; mt: number; power: number; sore: number; /** how fast it is moving */ v: number }
export interface Shot { /** the shadow of Harvesting Strike: it stays where he cut and cuts again */ shade?: boolean; x: number; y: number; dir: 1 | -1; t: number; own: number; dmg: number; /** frames since it landed, 0 = still flying */ hit: number; /** one of Cecilia's orbs, and the move it came from. Without it, the spirit fist */ orb?: string; /** Agario's wind: a shuriken, or the burst that lifts for his Ultimate. vy: how fast it climbs */ wind?: /** Leto's ring of fire, and how wide it is */ 'ring' | 'blade' | 'gale' | /** FORMS: a hurricane that stands where it was left */ 'storm'; vy?: number; /** which petal of the handful this is */ n?: number; /** 3D fights: thrown where he aimed, not down the line: from this spot of the ground, that way over it, so far. z: how far beside the line it is now */ ray?: { x: number; z: number; a: number; d: number }; z?: number }
/** Agario's charged slash. He holds Basic Attack: after `tap` frames a cut becomes a charge, `full` more fill it, and he lets go by himself after `most`. least: the shortest charge, weak: what it is worth against a full one */
export const WINDUP = { tap: 11, full: 42, most: 200, least: 10, weak: 0.42 };
/** how much wind he has gathered, 0 to 1, or -1 when he isn't charging */
export const gathered = (p: Fighter) => p.st === 'move' && p.mv === 'aLc' ? Math.min(1, p.t / WINDUP.full) : -1;
export type Ev = { /** who was hit, for hits, blocks and parries */ to?: number; f: number; type: 'hit' | 'block' | 'parry' | 'clash' | 'whiff' | 'start' | 'splat' | 'break' | 'crush' | 'launch' | 'land' | 'dash' | 'jump' | 'step' | 'cine' | 'shot' | 'gun' | 'rage' | 'shock' | 'reiki' | 'full' | 'ko' | 'reset' | 'fall' | 'orb' | 'beam' | 'lift' | 'heal' | 'dodge' | 'switch' | 'lamp' | 'gust' | 'gather' | 'ride' | 'cut' | 'swing' | 'caught' | 'bless' | 'zip' | 'harvest' | 'guards' | 'wither' | 'shade' | 'reap' | 'torn' | /** FORMS */ 'form' | 'formed' | 'charge' | 'kick' | 'storm' | 'tick' | /** Leto */ 'haul' | 'ring' | 'rise'; who: number; x: number; y: number; move?: string; kind?: Hit['kind']; dmg?: number; power?: number; adv?: number };
export interface Sim { f: number; stop: number; cine: number; p: [Fighter, Fighter, ...Fighter[]]; shots: Shot[]; ev: Ev[]; wallL: number; wallR: number;
  /** which enemy the player is facing: always 1 in a duel. Everyone from 1 up is against the player at 0 */ aim: number; /** half the length of the ground, in centimetres, and whether it is open at the ends instead of walled */ edge: number; open: boolean; /** how many frames of a parry catch a blow. The story gives beginners more */ grace: number; /** Agario riding the wind, while everything else waits, and how many frames he gets for it */ ride: Ride | null; slashing: number; /** 3D fights: how the ground lies under the line just now, and frames in which the enemy he picked stays the one */ ground?: { a: number; ox: number; oz: number }; keep?: number }
/** Main Skill timing, in frames. The 6.5 second recast window is from the character sheet */
export const PURSUIT_CD = 240, BREAKER_CD = 180, GALE_CD = 210, RECAST_WAIT = 14, RECAST_WINDOW = 390;
/** the Ultimate comes back 20 seconds after it is over, and 10 seconds into a fight. Fighting well shortens the wait, never below 12 seconds */
export const ULT_CD = 1200, ULT_FIRST = 600, ULT_CUT = 480;
const CUT = { land: 18, blocked: 6, taken: 12, parry: 60 };
const hasten = (p: Fighter, n: number) => { if (using(p) || p.sealed) return; const c = Math.min(n, ULT_CUT - p.ucut, p.ucd); p.ucut += c; p.ucd -= c; };
/** still in the middle of an Ultimate: its wait has not begun */
const using = (p: Fighter) => p.rage > 0 || p.bless > 0 || p.reap > 0 || p.sr > 0 || p.st === 'move' && MOVES[p.mv].slot === 'S';
/** the Ultimate's second press stays open this long after the shockwave */
export const FIST_WINDOW = 240, FIST_SPEED = 13;
/** No Mercy: 5 seconds of harder hits, recoveries 2 frames shorter and Beatdown recharging twice as fast */
export const RAGE = 300, RAGE_POWER = 1.45;
/** Blessing of the Garden: 8 seconds, 10% more damage, quicker feet. And the head start after a Barrage that hits, which wears off evenly */
export const BLESS = 480, BLESS_POWER = 1.1, BLESS_PACE = 1.2, ZIP = 100, ZIP_PACE = 0.35;
/** Mang Kanor. Blessing of the Harvest, from the character sheet: 20% of full health and 10% of what is left, every 30 seconds. While his scarecrows stand it comes back three times as fast */
export const HARVEST = { cd: 1800, broken: 300, full: 0.2, left: 0.1, haste: 3 };
/** Guardians of the Harvest: 10 seconds, a tenth of his damage each, from the character sheet. hp: what each can take. late: how long after him they strike. near: how close the enemy has to be before they go to him */
export const STRAW = { time: 600, share: 0.1, hp: 170, late: [7, 13], near: 280, reach: 150, stand: 100, speed: 7 };
/** the shadow cuts this many frames after he does, and harder */
export const SHADE = { after: 22, dmg: 70, reach: 158 }, HARVEST_CD = 210;
/** Leto. Eternal Embers, from the character sheet: three ticks after every blow, two more after his Ultimate. They wear an enemy down and never finish one. bare: what each skill costs him in defense, and the most it can come to */
export const EMBERS = { ticks: 3, more: 2, every: 34, dmg: 7, bare: { H: 0.2, S: 0.1, most: 0.3, time: 240 } }, HAUL_CD = 250;
/** Phoenix's Judgment: how wide the ring is, when it goes up, how slow feet are inside it, and for how long after */
export const RING = { reach: 165, time: 120, linger: 6, far: 620 };
/** what the blessing gives somebody with this much health */
export const blessing = (hp: number, max: number) => Math.min(max - hp, Math.round(max * HARVEST.full + hp * HARVEST.left));
/** Cecilia: how fast an orb flies, what Suspension gives back, and Judgment's extra reach damage and share of it returned as health */
export const ORB_SPEED = 10, LIFT_HEAL = 40;
/** an orb weakens with the distance it has flown, in centimetres, and goes out at the end. A parry sends it back */
export const ORB_REACH = { full: 220, end: 500, least: 0.4 };
/** Basic Attacks open the way for skills and never replace them: a breath after every string, longer after a whole one and for orbs, and less damage each time until a skill lands */
interface Basics { cut: number; whole: number; free: number; each: number; least: number }
const FIGHTER: Basics = { cut: 16, whole: 40, free: 3, each: 0.14, least: 0.3 };
/** by fighter. cut, whole: frames of breath after a string cut short and after a whole one. free: hits at full strength, then each one weaker, down to least. A marksman who lives by quick, light shots gets a shorter breath and more free hits here */
export const BASICS: Record<Kind, Basics> = { 0: FIGHTER, 1: FIGHTER, 2: { ...FIGHTER, cut: 30, whole: 54 }, 3: FIGHTER, 4: FIGHTER, 5: FIGHTER, 6: { cut: 12, whole: 26, free: 8, each: 0.06, least: 0.4 }, 9: FIGHTER, 17: { ...FIGHTER, cut: 20, whole: 46 } };
/** how fast someone is on their feet, against everyone else */
const pace = (p: Fighter) => formed(p) * (p.hero === 5 ? SWIFT : p.hero === 9 ? 0.96 : (p.bless > 0 ? BLESS_PACE : 1) * (1 + ZIP_PACE * p.zip / ZIP));
/** Mikouri's petals keep coming while the button is held, after this many frames */
const KEEP = 14;
/** Natural Swiftness: Agario is the fastest on his feet */
export const SWIFT = 1.16;
/** Agario's shurikens and his burst of wind: speed, reach, damage */
export const GUST = { blade: { speed: 15, reach: 480, dmg: 30, rise: 0.84 }, gale: { speed: 17, reach: 540, dmg: 46 } };
const JUDGE = { near: 120, far: 720, more: 0.6, heal: 0.3 };
/** how long a press is remembered, and how many frames of a hit stay live */
export const BUFFER = 12, ACTIVE = 2;
/** the same for a sidestep, dash or jump, and how early into its recovery a blow that landed may be left with one */
const EARLY = 10, LEAVE = 0.45;
/** how quickly feet get up to speed and stop, share of the way each frame, and the speed a dash hands on to a strike */
const PICKUP = 0.42, BRAKE = 0.45, RUN_IN = 6;
/** chest to chest at the moment of contact: a straight arm's length, so fists land on the body and not through it */
const CONTACT = 94, TOUCH = 90, BODY = 70;
/** what can be hit: a standing body is a tall column, a falling one is long and flat */
export const hurt = (p: Fighter): { w: number; y0: number; y1: number } => p.giant ? { w: Math.max(0, p.giant), y0: 0, y1: 430 } : p.st === 'air' || p.st === 'splat' ? { w: Math.max(38, p.wide ?? 0), y0: p.y + 35, y1: p.y + 150 } : { w: p.wide ?? 22, y0: p.y, y1: p.y + 172 };
/** a boss is struck on his skin, not at his middle: how far his skin is out from it */
export const girth = (p: Fighter) => Math.max(0, p.giant - 24);
/** the two flicks of a dash may be this many frames apart: thumbs are slower than keys */
const TAP = 18;
export const EDGE = 700, HP = 1000, REIKI_MAX = 1000;
export const mk = (x: number, face: 1 | -1, hero: Kind = 0): Fighter => ({ hero, form: '', call: '', pocket: '', sealed: false, haste: 0, slow: 0, storm: 0, stormCd: 0, rage: 0, bless: 0, zip: 0, burn: 0, burnT: 0, burnBy: 0, bare: 0, bareT: 0, hauled: 0, gcd: 0, reap: 0, crops: [], x, y: 0, vx: 0, vy: 0, face, st: 'idle', t: 0, stun: 0, mv: '', done: 0, hp: HP, grey: 0, sin: 50, ucd: ULT_FIRST, ucut: ULT_CUT / 2, reiki: 0, guard: 100, prev: 0, buf: 0, bufT: 0, tapL: 99, tapR: 99, kit: [0, 0, 0, 0], juggle: 0, combo: 0, comboDmg: 0, power: 1, walk: 0, rest: 0, splatted: 0, inv: 0, cd: 0, rc: 0, rcCd: 0, rcT: 0, sr: 0, srPow: 1, held: 0, lull: 0, worn: 0, hold: 0, go: 0, goT: 0, slip: 0, stuck: false, kaimaren: false, max: HP, pace: 1, out: false, giant: 0, wall: false, soft: 1 });
export const create = (hero: Kind = 0): Sim => ({ f: 0, stop: 0, cine: 0, p: [{ ...mk(-130, 1, hero), kaimaren: hero === 0 }, mk(130, -1)], shots: [], ev: [], wallL: 1, wallR: 1, aim: 1, edge: EDGE, open: false, grace: 9, ride: null, slashing: RIDE.duel });
/** who fighter i is up against */
const foe = (s: Sim, i: number) => i ? 0 : s.aim;
/** who fighter i looks at and walks up to */
const against = (s: Sim, i: number): Fighter => i && s.p[i].lure || s.p[foe(s, i)];
/** which button a move belongs to */ export const MOVES_OF = (id: string) => MOVES[id]?.slot;
/** everyone fighter i's blows can land on */
const rivals = (s: Sim, i: number): number[] => i ? [0] : s.p.flatMap((p, j) => j && !p.out ? [j] : []);
/** in a crowd the player squares up to the nearest enemy still standing, and stays with whoever is already being hit */
function retarget(s: Sim) {
  const me = s.p[0], old = s.p[s.aim], alive = (p: Fighter) => !p.out && p.hp > 0; if (s.keep && s.keep-- > 0 && alive(old)) return; if (alive(old) && (me.st === 'move' || old.st === 'hit' || old.st === 'air')) return;
  let best = alive(old) ? Math.abs(old.x - me.x) - 60 : 1e9; s.p.forEach((p, j) => { const d = Math.abs(p.x - me.x); if (j && j !== s.aim && alive(p) && d < best) { best = d; s.aim = j; } });
}
/** with enemies on both sides, a blow goes to the one the player is pushing towards, near enough to be meant */
function choose(s: Sim, dir: number) {
  if (s.p.length < 3 || !dir) return; const me = s.p[0], old = s.p[s.aim]; if (!old.out && old.hp > 0 && (old.x - me.x) * dir > 0) return;
  let best = 300; s.p.forEach((p, j) => { const d = (p.x - me.x) * dir; if (j && !p.out && p.hp > 0 && p.st !== 'down' && d > 0 && d < best) { best = d; s.aim = j; } });
}
/** nobody left to fight: the player simply walks the way they press */
export const alone = (s: Sim) => s.p.length > 2 && (s.p[s.aim].out || s.p[s.aim].hp <= 0);
const free = (p: Fighter) => p.st === 'idle' || p.st === 'walk';
const grounded = (p: Fighter) => p.y <= 0;
/** a blow has landed and its work is done: he may leave the rest of it with a sidestep or a dash. A miss, a blocked blow or an Ultimate has to be seen through */
export function leaves(p: Fighter): boolean {
  if (p.st !== 'move' || p.stuck || !grounded(p) || p.mv === 'aLc') return false; const m = MOVES[p.mv]; if (m.slot === 'S' || m.slot === 'air' || p.done < Math.max(1, m.hits.length)) return false;
  const last = Math.max(0, ...m.hits.map(h => h.at), m.orb ? m.orb.at + (m.orb.fan ?? 0) : 0); return p.t >= last + Math.max(6, Math.ceil((m.total - last) * LEAVE));
}
/** a movement pressed while he can't move yet. The newest press wins, also over a button */
function heed(p: Fighter, hit: number) {
  if (hit & BTN) p.goT = 0; const busy = p.st === 'move' || p.st === 'step' || p.st === 'dash' || p.st === 'bdash', note = (go: number, n = EARLY) => { p.go = go; p.goT = n; if (p.st === 'move') p.bufT = 0; };
  if (hit & IN.R) { if (p.tapR < TAP && busy) note(IN.R); p.tapR = 0; } if (hit & IN.L) { if (p.tapL < TAP && busy) note(IN.L); p.tapL = 0; }
  if (hit & IN.D && p.st !== 'air' && p.st !== 'down') note(IN.D); else if (hit & IN.U && (p.st === 'jump' || p.st === 'step' || p.st === 'dash')) note(IN.U, 6);
}
function dash(s: Sim, i: number, way: 1 | -1) { const p = s.p[i], on = p.face === way; p.goT = 0; set(p, on ? 'dash' : 'bdash', on ? 16 : 20); s.ev.push({ f: s.f, type: 'dash', who: i, x: p.x, y: 0 }); }
function sidestep(s: Sim, i: number) { const p = s.p[i]; p.goT = 0; set(p, 'step', 26); p.vx = 0; s.ev.push({ f: s.f, type: 'step', who: i, x: p.x, y: 0 }); }
const set = (p: Fighter, st: State, stun = 0) => { p.st = st; p.t = 0; p.stun = stun; };
/** can this fighter be juggled right now? */
export const airborne = (p: Fighter) => p.st === 'air' || (p.st === 'splat');

/** the move a button gives right now. Nishoto's Rough Justice: fists up close, pistols from mid range */
export const armed = (s: Sim, i: number) => s.p[i].hero === 1 && Math.abs(s.p[i].x - against(s, i).x) - girth(against(s, i)) > FIST_RANGE;
export const moveFor = (s: Sim, i: number, slot: 'L' | 'H' | 'U' | 'S' | 'J'): string => { const f = s.p[i].form ? FORMS[s.p[i].form as FormId].kit : undefined; if (f?.S && slot === 'S') return s.p[i].sr > 0 ? f.S2! : f.S; if (f?.H2 && slot === 'H' && s.p[i].storm > 0) return f.H2; const k: readonly string[] = KITS[s.p[i].hero][slot]; if (slot === 'L' && s.p[i].bless > 0) return 'fB1'; return k[armed(s, i) ? k.length - 1 : 0]; };
/** the move that this skill button would give, or nothing while it recharges. The marks on the ground of a 3D fight ask this */
export function nextMove(s: Sim, i: number, bit: number): string {
  const p = s.p[i], soon = 40; if (s.ride || p.plain && bit !== IN.c) return ''; if (bit === IN.c) return moveFor(s, i, 'U'); if (bit === IN.b && p.storm > 0) return moveFor(s, i, 'H'); /* FORMS */ if (bit === IN.s && (p.sealed || p.sr <= 0 && p.pocket === 'kaima')) return '';
  if (bit === IN.b) return p.rc > 0 ? 'H' + (p.rc + 1) : p.cd > soon ? '' : moveFor(s, i, 'H'); return p.sr > 0 ? p.hero === 5 ? '' : p.form === 'reiki' ? 'zR2' : 'S2' : p.ucd > soon ? '' : moveFor(s, i, 'S');
}
// ---- blows that were aimed in a 3D fight
/** is this blow going somewhere else than to the foe? */ const bent = (p: Fighter) => p.slant !== undefined && p.st === 'move';
/** where somebody on the line is, seen along the blow: how far ahead, and how far beside it */
const seen = (p: Fighter, o: { x: number }): [number, number] => { const l = (o.x - p.x) * p.face; return bent(p) ? [l * Math.cos(p.slant!), Math.abs(l * Math.sin(p.slant!))] : [l, 0]; };
/** everything that is thrown starts here. Aimed, it flies over the ground the way he aimed, whatever the line does meanwhile */
export function launch(s: Sim, i: number, b: Shot, from?: [number, number]) {
  const p = s.p[i], g = s.ground; if (g && bent(p)) { const c = Math.cos(g.a), n = Math.sin(g.a), u = p.x / 100 - g.ox, v = -g.oz, a = g.a + (p.face > 0 ? 0 : Math.PI) + p.slant!, ahead = from ? 0 : (b.x - p.x) * p.face / 100, [x, z] = from ?? [u * c - v * n, u * n + v * c]; b.ray = { x: x + Math.cos(a) * ahead, z: z + Math.sin(a) * ahead, a, d: 0 }; lay(s, b); }
  s.shots.push(b);
}
/** where an aimed shot is just now, measured on the line */
export function lay(s: Sim, b: Shot) { const g = s.ground, r = b.ray; if (!g || !r) return; const x = r.x + Math.cos(r.a) * r.d / 100, z = r.z + Math.sin(r.a) * r.d / 100, c = Math.cos(g.a), n = Math.sin(g.a); b.x = (x * c + z * n + g.ox) * 100; b.z = (z * c - x * n + g.oz) * 100; }
const fly = (s: Sim, b: Shot, v: number) => { if (b.ray && s.ground) { b.ray.d += v; lay(s, b); } else b.x += b.dir * v; };
/** somebody, seen from something that was thrown: how far ahead, and how far beside its way */
const facing = (s: Sim, b: Shot, d: Fighter): [number, number] => { if (!b.ray || !s.ground) return [(d.x - b.x) * b.dir, 0]; const a = b.ray.a - s.ground.a, c = Math.cos(a), n = Math.sin(a), x = d.x - b.x, z = -(b.z ?? 0); return [x * c + z * n, Math.abs(z * c - x * n)]; };
export function start(s: Sim, i: number, id: string) {
  const p = s.p[i], m = MOVES[id]; if (p.plain && (m.slot === 'S' || m.slot === 'H')) return false; if (m.cost) { if (p.ucd > 0) return false; p.ucd = ULT_CD; p.ucut = 0; }
  if (m.slot === 'L') p.lull = m.total + (m.next ? BASICS[p.hero].cut : BASICS[p.hero].whole);
  p.slip = p.st === 'dash' && m.slot !== 'S' ? RUN_IN : 0; p.stuck = false; p.st = 'move'; p.t = 0; p.mv = id; p.done = 0; p.vx = 0; p.power = 1;
  if (m.slot === 'G') p.gcd = HARVEST.broken; if (id === 'kH1' || id[0] === 'k' && m.slot === 'L') p.crops.forEach((c, k) => { c.mv = id; c.mt = -STRAW.late[k]; c.power = p.power; });
  if (p.form !== 'kaima' && p.reiki >= REIKI_MAX && (m.slot === 'L' || id === 'S1')) { p.power = m.slot === 'L' ? REIKI_LIGHT : REIKI_SIN; p.reiki = 0; s.ev.push({ f: s.f, type: 'reiki', who: i, x: p.x, y: 120 }); }
  s.ev.push({ f: s.f, type: 'start', who: i, x: p.x, y: p.y, move: id });
  if (m.slot === 'S') { s.cine = m.id === 'aS1' ? 0 : m.cost ? 50 : id === 'S2' || id === 'zR2' ? 38 : 0; if (m.cost && m.id !== 'aS1') s.ev.push({ f: s.f, type: 'cine', who: i, x: p.x, y: 0, move: id }); }
  return true;
}
/** FORMS: a scroll is opened. The fight waits for the change, and he comes out of it on his feet with nothing touching him */
export function transform(s: Sim, i: number, id: FormId): boolean {
  const p = s.p[i]; if (p.form || p.hero !== FORMS[id].hero || p.plain || p.hp <= 0 || p.y > 0 || s.ride || ['air', 'splat', 'down', 'getup'].includes(p.st)) return false;
  set(p, 'idle'); p.vx = 0; p.form = id; p.pocket = ''; p.rc = p.rcT = p.rcCd = p.sr = p.rage = p.cd = p.goT = p.bufT = 0; p.reiki = id === 'reiki' ? REIKI_MAX : 0; p.inv = 24; if (id === 'kaima') { p.sealed = true; p.ucd = ULT_CD; } else p.ucd = Math.min(p.ucd, 120);
  s.cine = RITE[id]; s.ev.push({ f: s.f, type: 'form', who: i, x: p.x, y: 0, move: id }); return true;
}
/** the Ultimate, or its second press while that is open. He turns to wherever the enemy is now */
function ultimate(s: Sim, i: number): boolean {
  const p = s.p[i], o = against(s, i); if (p.sealed) return false; if (p.sr <= 0 && p.pocket === 'kaima' && p.ucd <= 0 && transform(s, i, 'kaima')) return true; if (p.sr <= 0) return start(s, i, moveFor(s, i, 'S'));
  if (p.hero === 5) { mount(s, i, foe(s, i)); return true; }
  const pw = p.srPow; p.sr = 0; p.face = o.x >= p.x ? 1 : -1; start(s, i, moveFor(s, i, 'S') === 'zR2' || p.form === 'reiki' ? 'zR2' : 'S2'); p.power = pw; return true;
}
/** Main Skill: the first press opens Relentless Pursuit, then up to three recasts, back to back or spaced out */
function main(s: Sim, i: number): boolean {
  const p = s.p[i];
  if (p.rc > 0) {
    if (p.rcCd > 0) return false; const k = p.rc; start(s, i, 'H' + (k + 1));
    if (k === 3) { p.rc = p.rcT = 0; p.cd = PURSUIT_CD; } else { p.rc = k + 1; p.rcCd = RECAST_WAIT; } return true;
  }
  if (p.storm > 0) { if (p.stormCd > 0) return false; const o = against(s, i); p.face = o.x >= p.x ? 1 : -1; start(s, i, moveFor(s, i, 'H')); p.storm = 0; p.srPow = p.x; return true; }
  if (p.cd > 0) return false; const id = moveFor(s, i, 'H'); start(s, i, id); if (id === 'aH1' && p.form === 'fujin') { p.storm = STORM.window; p.stormCd = MOVES.aH1.startup + STORM.wait; }
  if (id === 'H1') { p.rc = 1; p.rcCd = RECAST_WAIT; p.rcT = RECAST_WINDOW; } else p.cd = p.hero === 17 ? HAUL_CD : p.hero === 9 ? HARVEST_CD : p.hero === 5 ? GALE_CD : p.hero ? PURSUIT_CD : BREAKER_CD; return true;
}
/** he draws the sword back and lets the wind gather around it. He can't walk, but a parry, a sidestep or a skill gets him out */
function gather(s: Sim, i: number) { const p = s.p[i]; p.st = 'move'; p.mv = 'aLc'; p.t = 0; p.done = 0; p.vx = 0; p.power = 1; p.bufT = 0; s.ev.push({ f: s.f, type: 'gather', who: i, x: p.x, y: p.y, move: 'aLc' }); }
function winding(s: Sim, i: number, now: number) {
  const p = s.p[i], m = MOVES[p.mv]; if (p.mv !== 'aLc') { if (m.slot === 'L' && p.hold >= WINDUP.tap && p.t >= 4 && p.t < m.startup - 2 && p.mv !== 'aL4' && p.mv !== 'aL5') gather(s, i); return; }
  const o = against(s, i); p.face = o.x >= p.x ? 1 : -1; if (p.bufT > 0 && p.buf & (IN.b | IN.c | IN.s) && pick(s, i)) return; if (now & IN.D & ~p.prev) { sidestep(s, i); return; }
  if (p.t < WINDUP.least || p.hold > 0 && p.t < WINDUP.most) return; const k = gathered(p); if (p.hold > 0) p.hold = -1e6; start(s, i, k >= 1 ? 'aL5' : 'aL4'); p.power = k >= 1 ? 1 : WINDUP.weak + (0.85 - WINDUP.weak) * k;
}
function pick(s: Sim, i: number): boolean {
  const p = s.p[i], b = p.bufT > 0 ? p.buf : 0; if (!b) return false;
  let ok = false;
  if ((b & (IN.a | IN.b)) === (IN.a | IN.b)) { set(p, 'parry', 30); p.vx = 0; ok = true; }
  else if (b & IN.s) ok = ultimate(s, i); else if (b & IN.c) ok = start(s, i, moveFor(s, i, 'U')); else if (b & IN.b) ok = main(s, i); else if (b & IN.h) ok = p.hero === 9 && p.gcd <= 0 && !p.plain && start(s, i, 'kG1'); else if (b & IN.a) ok = p.lull <= 0 && start(s, i, moveFor(s, i, 'L'));
  if (ok) p.bufT = 0; return ok;
}
const wallX = (s: Sim, dir: number) => dir > 0 ? s.edge : -s.edge;

function damage(s: Sim, a: Fighter, d: Fighter, raw: number, least = 0.4, more = false) {
  const scale = Math.max(least, 1 - a.combo * 0.09), dm = Math.round(raw * scale * (a.rage > 0 ? RAGE_POWER : a.bless > 0 && more ? BLESS_POWER : 1) * mighty(a) * tough(d)); if (d.form === 'kaima') d.reiki = Math.min(REIKI_MAX, d.reiki + dm * REIKI_MAX / FURY.full);
  d.hp = Math.max(0, d.hp - dm); d.grey = Math.min(d.max - d.hp, d.grey * 0.5 + dm * 0.3); a.grey > 0 && (a.hp = Math.min(a.max, a.hp + Math.min(a.grey, dm * 0.12)), a.grey = Math.max(0, a.grey - dm * 0.12));
  a.combo++; a.comboDmg += dm; hasten(a, CUT.land); hasten(d, CUT.taken); return dm;
}
function connect(s: Sim, i: number, m: Move, h: Hit, power: number, fx: number, dir: 1 | -1, far = false, j = foe(s, i)) {
  const a = s.p[i], d = s.p[j], nx = m.hits[m.hits.indexOf(h) + 1], left = nx ? nx.at - h.at + 10 : m.total - h.at, away = dir, cy = d.y + (h.kind === 'launch' ? 130 : 125);
  const at = { f: s.f, who: i, to: j, x: d.x - away * (d.giant > 0 ? girth(d) + 12 : 22), y: cy, move: m.id, kind: h.kind, power };
  if (d.st === 'parry' && d.t <= (j ? 9 : s.grace)) {
    s.stop = 16; set(d, 'idle'); d.inv = 12; if (!far && !a.giant) { a.st = 'crush'; a.t = 0; a.stun = 34; a.vx = -a.face * 5; } hasten(d, CUT.parry); s.ev.push({ ...at, type: 'parry', who: j, to: i }); return;
  }
  const holdBack = d.wall && dir !== d.face || d.hero !== 3 && (d.prev & (away > 0 ? IN.R : IN.L)) !== 0;
  if (grounded(d) && ((free(d) || d.st === 'getup') && holdBack || d.st === 'block')) {
    a.stuck = true; const stun = left + (m.block ?? 0); d.guard -= (m.guard ?? 8) * power; d.rest = 0; s.stop = Math.max(4, h.stop - 3); d.vx = away * Math.min(12, h.push * 0.75); hasten(a, CUT.blocked);
    if (d.guard <= 0) { d.guard = 100; set(d, 'crush', 58); s.stop = 14; s.ev.push({ ...at, type: 'crush' }); return; }
    set(d, 'block', Math.max(8, stun)); s.ev.push({ ...at, type: 'block', adv: m.block ?? 0 }); return;
  }
  const dashed = d.st === 'dash', inAir = !grounded(d) || d.st === 'air' || d.st === 'splat', counter = d.st === 'move';
  const w = BASICS[a.hero], /* a punch charged with Reiki is spirit energy */ basic = m.slot === 'L' || m.slot === 'air', tired = basic ? Math.max(w.least, 1 - w.each * Math.max(0, a.worn - w.free)) : 1; if (basic) a.worn++; else a.worn = a.lull = 0;
  const dm = damage(s, a, d, h.dmg * power * tired * (through(basic && power > 1 ? 'magic' : m.type ?? 'physical', d.hero, 1 - d.bare) + (a.form ? FORMS[a.form].magic * through('magic', d.hero) : 0)) * (a.hero === 1 && d.kaimaren && !h.gun ? VENDETTA : 1) * (counter ? 1.15 : 1) * d.soft * (d.husk ?? 1), m.id === 'aS3' ? 1 : 0.4, m.slot !== 'U'); d.rest = 0; s.stop = h.stop + (power > 1 ? 4 : 0) + (counter ? 2 : 0);
  s.ev.push({ ...at, type: 'hit', dmg: dm, adv: m.onHit });
  if (a.hero === 17) { d.burn = Math.max(d.burn, EMBERS.ticks + (m.slot === 'S' ? EMBERS.more : 0)); d.burnBy = i; if (!d.burnT) d.burnT = EMBERS.every; }
  if (d.hp <= 0) { s.stop = d.hero === 3 || d.hero === 4 ? 12 : 30; s.ev.push({ ...at, type: 'ko' }); }
  if (m.id === 'cU1') heal(s, i, LIFT_HEAL); if (m.id === 'cS1') heal(s, i, Math.round(dm * JUDGE.heal)); d.held = 0; if (m.id === 'eH1') { s.ev.push({ ...at, type: 'haul' }); if (d.giant || d.firm) { /* the cat would only shove him out again */ if (!a.long) a.hauled = 16; return; } } if (d.giant) return; /* he has made up his mind: only a big blow stops him */ if (d.firm && d.hp > 0 && d.st === 'move' && d.t < MOVES[d.mv].startup && !h.launch && !h.splat && h.kind !== 'sin' && power <= 1.5) return;
  if (m.id === 'eH1' && d.hp > 0) { d.hauled = 16; if (inAir) { set(d, 'air'); d.vy = 5; d.y = Math.max(d.y, 4); } else set(d, 'hit', left + m.onHit); d.vx = 0; d.face = (-away) as 1 | -1; return; }
  if (h.launch && d.juggle < 2) { d.juggle++; set(d, 'air'); d.vy = h.launch * (d.juggle > 1 ? 0.72 : 1); d.vx = away * h.push; d.y = Math.max(d.y, 4); if (m.id === 'cU1') { d.held = FLOAT; s.ev.push({ ...at, type: 'lift' }); } s.ev.push({ ...at, type: 'launch' }); }
  else if (inAir) { const k = Math.max(0.3, 1 - a.combo * 0.1); set(d, 'air'); d.vy = h.splat ? 4.5 : d.y > 70 ? 3.6 * k : 6.6 * k; /* high up, a hit only holds them there, in reach of the next one */ d.vx = away * (h.splat ? Math.min(s.open ? 12 : 99, h.push * 0.9) : 3.2); if (h.splat) d.splatted = Math.max(d.splatted, 1); d.y = Math.max(d.y, 4); }
  else if (h.splat || power > 1.5 || d.hp <= 0) { set(d, 'air'); d.vy = 4.6; d.vx = away * Math.min(s.open ? 12 : 99, Math.max(13, h.push)); d.y = 4; d.splatted = Math.max(d.splatted, 1); }
  else { set(d, 'hit', left + m.onHit + (h.beam && dashed ? 16 : 0)); d.vx = h.beam && dashed ? 0 : away * h.push; }
  d.face = (-away) as 1 | -1; void fx;
}

/** a blow that comes from the field itself and not from anybody's fist: a boss's hazards, or his own luggage thrown back at him */
export const smite = (s: Sim, from: number, to: number, id: string, dir: 1 | -1, power = 1) => { const p = s.p[to]; tear(s, to, p.x - 100, p.x + 100, MOVES[id].hits[0].dmg * power); connect(s, from, MOVES[id], MOVES[id].hits[0], power, 0, dir, true, to); };
const heal = (s: Sim, i: number, n: number) => { const p = s.p[i]; p.hp = Math.min(p.max, p.hp + n); p.grey = Math.min(p.grey, p.max - p.hp); s.ev.push({ f: s.f, type: 'heal', who: i, x: p.x, y: 120, dmg: n }); };

/** a blow that covers this stretch of ground also hits any scarecrow standing in it. True when there was one */
function tear(s: Sim, own: number, x0: number, x1: number, dmg: number, wide = 20): boolean {
  const p = s.p[own]; let any = false; for (const c of p.crops) if (c.x > Math.min(x0, x1) - wide && c.x <= Math.max(x0, x1) + wide && c.t > 12) { any = true; c.hp -= dmg; c.sore = 0; s.ev.push({ f: s.f, type: 'torn', who: own, x: c.x, y: 120, dmg: c.hp > 0 ? 0 : 1 }); }
  if (any) { p.crops = p.crops.filter(c => c.hp > 0); if (!p.crops.length) p.reap = 0; } return any;
}
/** the blessing: him, his scarecrows, and through the event whoever of his team is near */
function bestow(s: Sim, i: number) { const p = s.p[i], n = blessing(p.hp, p.max); p.gcd = HARVEST.cd; p.hp += n; p.grey = Math.min(p.grey, p.max - p.hp); for (const c of p.crops) c.hp = c.max; s.ev.push({ f: s.f, type: 'harvest', who: i, x: p.x, y: 0, dmg: n }); }
/** the scarecrows hop to their places and copy him, a beat late. Their cuts wear an enemy down but never move him, and never finish him */
function guard(s: Sim, i: number) {
  const p = s.p[i], o = against(s, i); if (!p.crops.length) return; if (--p.reap <= 0) { p.reap = 0; for (const c of p.crops) s.ev.push({ f: s.f, type: 'wither', who: i, x: c.x, y: 0 }); p.crops = []; return; }
  const far = o.out || o.hp <= 0 || Math.abs(o.x - p.x) - girth(o) > STRAW.near, way = o.x >= p.x ? 1 : -1;
  for (const c of p.crops) {
    c.t++; c.sore++; const busy = c.mv && c.mt >= 0, to = Math.max(-s.edge, Math.min(s.edge, far ? p.x + c.side * 85 : o.x + way * c.side * (STRAW.stand + girth(o)))), d = to - c.x; c.v = busy || Math.abs(d) < 6 ? 0 : Math.sign(d) * Math.min(STRAW.speed, Math.abs(d) * 0.2 + 1); c.x += c.v; if (!busy) c.face = far ? p.face : o.x >= c.x ? 1 : -1;
    if (!c.mv) continue; const m = MOVES[c.mv]; c.mt++; if (c.mt > m.total) { c.mv = ''; continue; } const first = c.mt === m.hits[0].at, second = c.mv === 'kH1' && c.mt === m.hits[0].at + SHADE.after; if (!first && !second) continue;
    const dx = (o.x - c.x) * c.face; if (o.out || o.hp <= 0 || dx < -40 || dx > STRAW.reach + girth(o) || o.y > 190 || o.inv > 0 || o.st === 'down' || o.st === 'getup' || o.st === 'block' || o.st === 'parry' || o.st === 'step' && o.t < 18) continue;
    const dm = Math.min(o.hp - 1, Math.max(1, Math.round(STRAW.share * (second ? SHADE.dmg : m.hits[0].dmg) * c.power * through('physical', o.hero) * o.soft))); if (dm <= 0) continue; o.hp -= dm; p.comboDmg += dm; s.ev.push({ f: s.f, type: 'reap', who: i, to: foe(s, i), x: o.x - c.face * 20, y: o.y + 120, move: c.mv, dmg: dm, power: c.face });
  }
}
/** the shadow's cut */
function shade(s: Sim, b: Shot) {
  if (b.t < SHADE.after) return; b.hit = 14; s.ev.push({ f: s.f, type: 'shade', who: b.own, x: b.ray ? s.p[b.own].x : b.x, y: 0, power: b.dir }); const m = MOVES.kH1; if (b.own) tear(s, 0, b.x, b.x + b.dir * SHADE.reach, b.dmg);
  for (const j of rivals(s, b.own)) { const d = s.p[j], z = hurt(d), [rx, side] = facing(s, b, d); if (side > 70 + z.w || rx < -30 - z.w || rx > SHADE.reach + z.w || z.y0 > 215 || d.inv > 0 || d.st === 'down' || d.st === 'getup' || d.st === 'step' && d.t < 18) continue; connect(s, b.own, m, { at: 22, dmg: b.dmg, x0: 0, x1: 0, y0: 0, y1: 0, push: 15, kind: 'heavy', stop: 12, splat: true }, 1, b.x, b.dir, true, j); }
}

export function step(s: Sim, inp: number[]) {
  s.f++; s.ev = []; for (let i = 0; i < Math.min(2, s.p.length); i++) { const p = s.p[i]; if (p.call && s.stop <= 0 && s.cine <= 0 && transform(s, i, p.call)) p.call = ''; } /* FORMS: he has opened a scroll */ if (s.p.length > 2) retarget(s);
  // inputs are read even while the screen is frozen, so nothing you press is lost
  for (let i = 0; i < s.p.length; i++) {
    if (s.p[i].out) continue; const p = s.p[i], now = inp[i] ?? 0, hit = now & ~p.prev, btn = hit & BTN; p.hold = !(now & IN.a) || now & IN.b || s.ride ? 0 : p.hold + 1;
    if (btn) { p.buf = p.bufT > 5 ? p.buf | btn : btn; p.bufT = BUFFER; } else if (s.stop <= 0 && s.cine <= 0 && p.bufT > 0 && !((p.mv === 'S1' || p.mv === 'zR1') && p.st === 'move' && p.t < MOVES[p.mv].window![0] && p.buf & IN.s)) p.bufT--; // a second Ultimate press is never too early
    if (p.hero === 6 && p.hold >= KEEP && p.bufT <= 0 && (free(p) || p.st === 'move' && MOVES[p.mv].slot === 'L')) { p.buf = IN.a; p.bufT = 1; }
    if (s.ride && s.cine <= 0) { if (press(s, i, now, hit)) s.ride.t = s.ride.len; p.prev = now; p.bufT = 0; continue; }
    if (s.stop > 0 || s.cine > 0) { heed(p, hit); p.prev = now; continue; }
    p.tapL++; p.tapR++; if (p.goT > 0) p.goT--;
    const act = free(p) && grounded(p);
    if (act) {
      if (!i && p.bufT > 0 && !(p.buf & IN.a && p.buf & IN.b)) choose(s, (now & IN.R ? 1 : 0) - (now & IN.L ? 1 : 0)); const o = against(s, i); p.face = !i && alone(s) ? now & IN.R ? 1 : now & IN.L ? -1 : p.face : o.x >= p.x ? 1 : -1; if (pick(s, i)) { p.prev = now; continue; } if (p.hero === 5 && p.hold >= WINDUP.tap && !alone(s)) { gather(s, i); p.prev = now; continue; }
      const dir = (now & IN.R ? 1 : 0) - (now & IN.L ? 1 : 0);
      const late = p.goT > 0 ? p.go : 0;
      if (hit & IN.R) { if (p.tapR < TAP) dash(s, i, 1); p.tapR = 0; } else if (late & IN.R) dash(s, i, 1);
      if (hit & IN.L) { if (p.tapL < TAP) dash(s, i, -1); p.tapL = 0; } else if (late & IN.L) dash(s, i, -1);
      if (free(p)) {
        if ((hit | late) & IN.U) { p.goT = 0; set(p, 'jump'); p.vy = 10.6; p.vx = dir * 5.2; p.y = 1; s.ev.push({ f: s.f, type: 'jump', who: i, x: p.x, y: 0 }); }
        else if ((hit | late) & IN.D) sidestep(s, i);
        else { const to = dir * (dir === p.face ? 4.3 : 3.2) * p.pace * pace(p); p.vx += (to - p.vx) * (dir ? PICKUP : BRAKE); if (!dir && Math.abs(p.vx) < 0.3) p.vx = 0; const w: State = dir ? 'walk' : 'idle'; if (p.st !== w) set(p, w); }
      }
    } else {
      heed(p, hit);
      if ((p.st === 'dash' && p.t > 4 || p.st === 'bdash' && p.t > 11 || p.st === 'step' && p.t >= 18) && p.bufT > 0) pick(s, i);
      if (p.goT > 0 && (leaves(p) || (p.st === 'dash' || p.st === 'bdash') && p.t > 5 && p.go & IN.D)) { const o = against(s, i); p.face = o.x >= p.x ? 1 : -1; if (p.go & IN.D) sidestep(s, i); else if (p.go & (IN.L | IN.R)) dash(s, i, p.go & IN.R ? 1 : -1); }
    }
    if (p.st === 'move' && p.hero === 5) winding(s, i, now);
    p.prev = now;
  }
  if (s.cine > 0) { s.cine--; if (!s.cine) s.p.forEach((p, i) => { if (p.form && !p.formed) { p.formed = true; p.inv = 24; s.ev.push({ f: s.f, type: 'formed', who: i, x: p.x, y: 0, move: p.form }); if (p.form === 'kaima') { p.st = 'move'; p.mv = 'zK1'; p.t = 0; p.done = 0; p.power = 1; p.vx = 0; p.slip = 0; } } }); return s; }
  if (s.ride) { if (gallop(s)) land(s); return s; }
  if (s.stop > 0) { s.stop--; return s; }
  const queue: (() => void)[] = [];
  for (let i = 0; i < s.p.length; i++) {
    if (s.p[i].out) continue; const p = s.p[i], o = against(s, i); p.t++; if (p.inv > 0) p.inv--; p.rest++; if (p.lull > 0) p.lull--;
    if (p.plain) p.reiki = 0; if (p.cd > 0) p.cd = Math.max(0, p.cd - (p.rage > 0 ? 2 : 1)); if (p.ucd > 0 && !using(p) && !p.sealed) p.ucd--; p.sin = 100 * (1 - p.ucd / ULT_CD); if (p.rage > 0) p.rage--; if (p.haste > 0) p.haste--; if (p.slow > 0) p.slow--; if (p.stormCd > 0) p.stormCd--; if (p.storm > 0) p.storm--; if (p.bless > 0) p.bless--; if (p.gcd > 0) p.gcd = Math.max(0, p.gcd - (p.reap > 0 ? HARVEST.haste : 1)); guard(s, i); if (p.zip > 0) p.zip--; if (p.sr > 0) p.sr--; if (p.rcCd > 0) p.rcCd--; if (p.rcT > 0 && --p.rcT === 0) { p.rc = 0; p.cd = PURSUIT_CD; }
    if (p.bareT > 0 && --p.bareT === 0) p.bare = 0; if (p.burn > 0) smoulder(s, i);
    const x0 = p.x;
    switch (p.st) {
      case 'dash': p.vx = p.face * (p.t < 12 ? 11 : 6) * (p.hero === 5 ? SWIFT : 1 + (pace(p) - 1) / 2); if (p.t >= p.stun) set(p, 'idle'); /* the feet do the braking */ break;
      case 'bdash': p.vx = -p.face * (p.t < 10 ? 10 : 3) * (p.slow > 0 ? STORM.slow : 1); if (p.t >= p.stun) { set(p, 'idle'); p.vx = 0; } break;
      case 'step': if (p.t >= p.stun) set(p, 'idle'); break;
      case 'parry': if (p.t >= p.stun) set(p, 'idle'); break;
      case 'hit': case 'block': case 'crush': p.vx *= 0.84; if (p.t >= p.stun) { set(p, 'idle'); p.vx = 0; } break;
      case 'splat': p.vx = 0; p.vy = 0; if (p.t >= 34) { set(p, 'air'); p.vy = 1.5; } break;
      case 'down': p.vx *= 0.85; p.inv = 2; if (p.t >= 32 && p.hp > 0) set(p, 'getup', 22); break;
      case 'getup': p.vx = 0; p.inv = 2; if (p.t >= p.stun) { set(p, 'idle'); p.juggle = 0; p.splatted = 0; } break;
      case 'move': {
        const m = MOVES[p.mv]; if (m.slot !== 'air') { p.vx = p.slip * p.face; p.slip = p.slip < 0.4 ? 0 : p.slip * 0.8; for (const [a, b, v] of m.dash ?? []) if (p.t > a && p.t <= b) p.vx = v * p.face * (p.form && m.slot === 'H' ? FORMS[p.form].dash : 1); if (!m.through && !bent(p)) p.vx = stepIn(p, o, m, i ? 0 : s.p.length > 2 ? LUNGE : o.giant > 0 ? 48 : 0); if (!m.through && !bent(p) && v0(p, o) && p.vx * p.face > 0) p.vx = 0; }
        for (let k = p.done; k < m.hits.length; k++) {
          const h = m.hits[k]; if (p.t < h.at || p.t > h.at + ACTIVE) continue;
          const struck = rivals(s, i).filter(j => { const o = s.p[j], z = hurt(o), [rx, side] = h.x0 < -100 && !m.through ? [(o.x - p.x) * p.face, 0] : seen(p, o); return side < z.w + (h.gun || h.beam ? SIDE.ray : SIDE.blow) && rx > h.x0 - z.w && rx < reach(p, m, h) + z.w && z.y1 > p.y + h.y0 && z.y0 < p.y + h.y1 && o.inv <= 0 && o.st !== 'down' && o.st !== 'getup' && !(o.st === 'step' && o.t < 18 && (h.kind !== 'sin' || h.beam)); });
          if (p.t === h.at && against(s, i).crops.length) tear(s, foe(s, i), p.x + h.x0 * p.face, p.x + h.x1 * p.face, h.dmg * p.power);
          if (p.t === h.at && p.mv === 'kH1') launch(s, i, { x: p.x, y: 0, dir: p.face, t: 0, own: i, dmg: SHADE.dmg * p.power, hit: 0, shade: true });
          if (p.t === h.at && p.mv === 'S1') { p.sr = FIST_WINDOW; p.srPow = p.power; }
          if (p.t === m.startup && m.id === 'zR1' && h === m.hits[0]) { p.sr = GREEN.window; p.srPow = 1; }
          if (p.t === h.at && h.gun) s.ev.push({ f: s.f, type: 'gun', who: i, x: p.x, y: k, move: m.id });
          if (p.t === h.at && h.beam) s.ev.push({ f: s.f, type: 'beam', who: i, x: p.x, y: k, move: m.id });
          if (p.t === h.at && h.kind === 'sin' && !h.beam && m.id[0] !== 'z') s.ev.push({ f: s.f, type: 'shock', who: i, x: p.x, y: 0, power: p.power });
          if (struck.length) { p.done = m.once ? m.hits.length : k + 1; for (const j of struck) { const o = s.p[j], dir = (h.x0 < 0 || bent(p) ? (o.x >= p.x ? 1 : -1) : p.face) as 1 | -1, pw = p.power * (p.mv === 'cS1' ? 1 + JUDGE.more * Math.max(0, Math.min(1, (Math.abs(o.x - p.x) - JUDGE.near) / (JUDGE.far - JUDGE.near))) : 1); queue.push(() => connect(s, i, m, h, pw, p.x, dir, false, j)); } }
          else if (p.t === h.at + ACTIVE) s.ev.push({ f: s.f, type: 'whiff', who: i, x: p.x + p.face * 70, y: 120, move: m.id });
        }
        if (p.mv === 'S2' && p.t === m.startup) { p.face = o.x >= p.x ? 1 : -1; launch(s, i, { x: p.x + p.face * 60, y: bent(p) ? 0 : o.y, dir: p.face, t: 0, own: i, dmg: 118 * p.power, hit: 0 }); s.ev.push({ f: s.f, type: 'shot', who: i, x: p.x, y: 120 }); }
        if (m.orb?.fan && p.t >= m.orb.at && p.t < m.orb.at + m.orb.fan) { const k = p.t - m.orb.at, j = m.orb.fan > 3 ? k * 3 % m.orb.fan : k; launch(s, i, { x: p.x + p.face * 45, y: p.y + (m.slot === 'air' ? 20 : 0), dir: p.face, t: 0, own: i, dmg: m.orb.dmg * p.power, hit: 0, orb: m.id, vy: m.orb.spread! * (j - (m.orb.fan - 1) / 2), n: k }); s.ev.push({ f: s.f, type: 'orb', who: i, x: p.x + p.face * 45, y: p.y + 110, move: m.id, dmg: k }); }
        else if (m.orb && p.t === m.orb.at) { launch(s, i, { x: p.x + p.face * 55, y: p.y + (m.slot === 'air' ? 20 : 0), dir: p.face, t: 0, own: i, dmg: m.orb.dmg * p.power, hit: 0, orb: m.id }); s.ev.push({ f: s.f, type: 'orb', who: i, x: p.x + p.face * 55, y: p.y + 125, move: m.id }); }
        if (p.mv === 'aH1' && p.t === 9) { p.srPow = p.x; const g = s.ground; if (g) { const c = Math.cos(g.a), n = Math.sin(g.a), u = p.x / 100 - g.ox, v = -g.oz; p.spot = [u * c - v * n, u * n + v * c]; } } // where the shurikens will come from
        if (p.mv === 'aH1' && p.t === 22) for (const up of [1, 0, -1]) launch(s, i, { x: p.srPow, y: 0, dir: p.face, t: 0, own: i, dmg: GUST.blade.dmg, hit: 0, wind: 'blade', vy: up * GUST.blade.rise * GUST.blade.speed }, p.spot);
        if (p.mv === 'aS1' && p.t === m.startup) launch(s, i, { x: p.x + p.face * 60, y: 0, dir: p.face, t: 0, own: i, dmg: GUST.gale.dmg, hit: 0, wind: 'gale', vy: 0 });
        if (p.mv === 'aS3' && p.t === 38) { s.cine = 38; s.ev.push({ f: s.f, type: 'cine', who: i, x: p.x, y: 0, move: m.id }); } // the sword is home
        if (p.t === 22 && p.mv === 'aH1' || p.mv === 'aS1' && p.t === m.startup) s.ev.push({ f: s.f, type: 'gust', who: i, x: p.mv === 'aH1' ? p.srPow : p.x, y: 120, move: m.id });
        if (p.mv === 'nS1' && p.t === m.startup) { p.rage = RAGE; s.ev.push({ f: s.f, type: 'rage', who: i, x: p.x, y: 0 }); }
        if (p.mv === 'fS1' && p.t === m.startup) { p.bless = BLESS; s.ev.push({ f: s.f, type: 'bless', who: i, x: p.x, y: 0 }); }
        if (p.mv === 'kG1' && p.t === m.startup) bestow(s, i);
        if (p.hero === 17 && p.t === m.startup && (m.slot === 'H' || m.slot === 'S')) { p.bare = Math.min(EMBERS.bare.most, p.bare + EMBERS.bare[m.slot]); p.bareT = EMBERS.bare.time; }
        if (p.mv === 'eS1' && p.t === m.startup) { const far = RING.far + (p.long ?? 0) * 1.6, d = Math.abs(o.x - p.x) > far ? p.x + p.face * far : o.x, b: Shot = { x: d, y: 0, dir: p.face, t: 0, own: i, dmg: MOVES.eS2.hits[0].dmg * p.power, hit: 0, wind: 'ring', vy: 0 }, g = s.ground; if (g) { const n = Math.sin(g.a), c = Math.cos(g.a), u = d / 100 - g.ox, v = -g.oz; b.ray = { x: u * c - v * n, z: u * n + v * c, a: g.a, d: 0 }; lay(s, b); } s.shots.push(b); s.ev.push({ f: s.f, type: 'ring', who: i, x: d, y: 0, move: m.id }); }
        if (p.mv === 'kS1' && p.t === m.startup) { p.reap = STRAW.time; p.crops = ([-1, 1] as const).map(side => ({ side, x: Math.max(-s.edge, Math.min(s.edge, p.x + side * 85)), face: p.face, hp: STRAW.hp, max: STRAW.hp, t: 0, mv: '', mt: 0, power: 1, sore: 99, v: 0 })); s.ev.push({ f: s.f, type: 'guards', who: i, x: p.x, y: 0 }); }
        if (p.mv === 'zR1' && p.t === 1) p.reiki = REIKI_MAX;
        if (p.mv === 'zR1' && p.t === m.startup) s.ev.push({ f: s.f, type: 'charge', who: i, x: p.x, y: 0, move: m.id });
        if (p.mv === 'zR2' && p.t === m.startup) { p.haste = GREEN.haste; s.ev.push({ f: s.f, type: 'kick', who: i, x: p.x, y: 0, move: m.id }); }
        if (p.mv === 'zF2' && p.t === m.startup + 8) { const g = s.ground, c: Shot = { x: (p.srPow + p.x) / 2, y: 0, dir: p.face, t: 0, own: i, dmg: STORM.dmg, hit: 0, wind: 'storm', vy: 0 }; if (g) { /* it stays on its spot of the ground, half way back along the dash */ const n = Math.sin(g.a), k = Math.cos(g.a), u = p.x / 100 - g.ox, v = -g.oz, a = g.a + (p.face > 0 ? 0 : Math.PI) + (p.slant ?? 0); c.ray = { x: u * k - v * n - Math.cos(a) * 1.4, z: u * n + v * k - Math.sin(a) * 1.4, a, d: 0 }; lay(s, c); } s.shots.push(c); s.ev.push({ f: s.f, type: 'storm', who: i, x: (p.srPow + p.x) / 2, y: 0, move: m.id }); }
        if (p.mv === 'Sa' && p.t === m.startup) { p.reiki = REIKI_MAX; s.ev.push({ f: s.f, type: 'full', who: i, x: p.x, y: 110 }); }
        // strings and cancels
        // a hit is always shown landing before the next move starts, and a late one is never cut off
        const lands = m.hits.filter(h => p.t >= h.at).pop(), open = !lands || p.t > lands.at + (p.done >= m.hits.indexOf(lands) + 1 ? 0 : ACTIVE), btn = p.bufT > 0 && open ? p.buf : 0;
        if (btn && m.next && p.t >= m.window![0] && p.t <= m.window![1] && (btn & (m.slot === 'L' ? IN.a : m.slot === 'H' ? IN.b : IN.s)) && !((btn & IN.a) && (btn & IN.b))) { if (m.slot === 'H') { if (main(s, i)) p.bufT = 0; } else if (m.slot === 'S') { if (p.sr > 0) { ultimate(s, i); p.bufT = 0; } } else { start(s, i, m.next); p.bufT = 0; } }
        else if (btn && m.slot === 'L' && (p.done > 0 || p.hero === 6 && p.t > m.startup + 2) && p.t <= m.startup + 18 && (btn & (IN.b | IN.c | IN.s)) && !(btn & IN.a)) pick(s, i);
        else if (btn & IN.b && p.mv === 'aH1' && p.storm > 0 && p.stormCd <= 0) pick(s, i);
        else if (btn & IN.s && m.slot === 'H' && p.done > 0 && p.t <= m.startup + 14) pick(s, i);
        else if (btn & IN.a && m.slot === 'U' && p.done > 0 && o.st === 'air' && p.t >= m.startup + 15) pick(s, i); // straight from the launcher into a string
        else if (btn & IN.b && p.hero === 2 && m.slot === 'U' && p.done > 0 && o.st === 'air' && p.t >= m.startup + 15) pick(s, i);
        if (p.st === 'move' && m.slot !== 'air' && p.t >= m.total - (p.rage > 0 ? 2 : 0)) { set(p, 'idle'); p.vx = 0; }
        break;
      }
      case 'jump': if ((p.bufT > 0) && (p.buf & BTN) && p.t > 3) { p.bufT = 0; const vx = p.vx; start(s, i, moveFor(s, i, 'J')); p.vx = vx; } break;
    }
    if (p.hauled > 0) { p.hauled--; const to = p.hero === 17 && o.hauled <= 0 && (o.giant || o.firm) ? o : p === s.p[0] ? s.p[p.burnBy] ?? o : s.p[0], gap = Math.abs(to.x - p.x) - girth(to) - girth(p) - 84; p.vx = gap > 0 ? Math.sign(to.x - p.x) * Math.min(26, gap * 0.34 + 2) : 0; if (p.y > 60) p.vy = Math.min(p.vy, 0); }
    // gravity
    const aerial = p.st === 'jump' || p.st === 'air' || (p.st === 'move' && MOVES[p.mv].slot === 'air');
    if (aerial) {
      if (p.held > 0) { p.held--; p.vy *= 0.88; } else p.vy -= p.st === 'air' ? 0.44 : 0.56; p.y += p.vy;
      if (p.y <= 0) { p.y = 0; p.vy = 0; if (p.st === 'air') { set(p, 'down'); s.ev.push({ f: s.f, type: 'fall', who: i, x: p.x, y: 0 }); } else { set(p, 'idle'); p.vx = 0; s.ev.push({ f: s.f, type: 'land', who: i, x: p.x, y: 0 }); } }
    }
    if (bent(p)) p.run = p.vx * p.face; else { p.run = 0; p.x += p.vx; }
    // walls
    const w = p.x > s.edge ? 1 : p.x < -s.edge ? -1 : 0;
    if (w) {
      p.x = wallX(s, w);
      if (p.st === 'air' && p.splatted === 1 && !s.open && Math.abs(p.vx) > 5) {
        p.splatted = 2; set(p, 'splat'); p.y = Math.max(20, p.y); s.stop = 10; o.combo = Math.max(0, o.combo - 1);
        const key = w > 0 ? 'wallR' : 'wallL'; s.ev.push({ f: s.f, type: 'splat', who: i, x: p.x, y: p.y + 90 }); if (s[key]) { s[key] = 0; s.stop = 16; s.ev.push({ f: s.f, type: 'break', who: i, x: p.x, y: p.y + 90, dmg: w }); }
      }
    }
    // Reiki fills by moving; guard and grey health recover when left alone
    const moved = Math.abs(p.x - x0) + Math.abs(p.run ?? 0); if (!p.hero && p.form !== 'kaima' && p.reiki < REIKI_MAX && (p.st === 'walk' || p.st === 'dash' || p.st === 'bdash' || p.st === 'move')) { p.reiki = Math.min(REIKI_MAX, p.reiki + moved); if (p.reiki >= REIKI_MAX) s.ev.push({ f: s.f, type: 'full', who: i, x: p.x, y: 110 }); }
    p.walk += (p.x - x0) * p.face; if (p.rest > 90 && p.guard < 100) p.guard += 0.5;
    if (o.giant ? o.rest > 55 : free(o) || o.st === 'getup' || o.st === 'block' || o.st === 'down' && o.t > 4) { p.combo = 0; p.comboDmg = 0; if (free(o)) { o.juggle = 0; o.splatted = 0; } }
  }
  if (s.p.length === 2 && queue.length === 2 && MOVES[s.p[0].mv]?.hits[0].kind !== 'sin' && MOVES[s.p[1].mv]?.hits[0].kind !== 'sin') { // both landed on the same frame
    s.stop = 14; for (const p of s.p) { p.vx = -p.face * 8; p.st = 'block'; p.t = 0; p.stun = 16; } s.ev.push({ f: s.f, type: 'clash', who: 0, x: (s.p[0].x + s.p[1].x) / 2, y: 125 });
  } else for (const q of queue) q();
  for (let j = 1; j < s.p.length; j++) if (j !== s.aim && free(s.p[j])) { s.p[j].juggle = 0; s.p[j].splatted = 0; }
  for (const b of s.shots) { // the spirit fist rises or drops to meet the enemy, and picks up one who is in the air or on the floor
    const d = s.p[foe(s, b.own)]; b.t++; if (b.shade) { shade(s, b); continue; } if (b.wind) { gust(s, b); continue; } if (b.orb) { orb(s, b, d); continue; } if (b.hit) { b.hit++; fly(s, b, FIST_SPEED * 0.6); continue; }
    fly(s, b, FIST_SPEED); b.y += (Math.min(260, d.y) - b.y) * 0.14;
    for (const j of rivals(s, b.own)) { const d = s.p[j], [rx, side] = facing(s, b, d), low = d.hp > 0 && (d.st === 'down' || d.st === 'getup');
    if (side < 70 + hurt(d).w && rx < 85 + girth(d) && rx > -60 - girth(d) && Math.abs(d.y - b.y) < 170 && (low || d.inv <= 0) && !(d.st === 'step' && d.t < 18)) { b.hit = 1; connect(s, b.own, MOVES.S2, { at: 20, dmg: b.dmg, x0: 0, x1: 0, y0: 0, y1: 0, push: 22, splat: true, kind: 'sin', stop: 15 }, 1, b.x, b.dir, false, j); } }
  }
  s.shots = s.shots.filter(b => b.hit < (b.orb || b.wind ? 2 : 14) && b.t < (b.wind === 'storm' ? STORM.time : b.wind === 'ring' ? RING.time + 2 : 150) && Math.abs(b.x) < s.edge + 200);
  // bodies push apart
  const solid = (z: Fighter) => !z.out && z.giant >= 0 && z.st !== 'down' && z.st !== 'getup' && z.y < 110 && !(z.st === 'move' && MOVES[z.mv].through && z.t < (z.mv === 'zR1' ? 36 : 26)) && !(z.st === 'step' && z.t < 20);
  for (let i = 0; i < s.p.length; i++) for (let j = i + 1; j < s.p.length; j++) { const p = s.p[i], q = s.p[j], gap = q.x - p.x; if (!solid(p) || !solid(q)) continue;
    if (i) { /* nobody in the crowd stands in anybody else: whoever comes second waits behind. The big ones don't budge */ const need = (p.wide ?? 40) + (q.wide ?? 40) + 12 + (p.giant || 0) * 0.8 + (q.giant || 0) * 0.8, over = need - Math.abs(gap); if (over > 0) { const m = Math.min(4.5, 0.6 + over * 0.16) * (gap >= 0 ? 1 : -1), u = p.giant ? 0 : q.giant ? 2 : 1; p.x = Math.max(-s.edge, Math.min(s.edge, p.x - m * u)); q.x = Math.max(-s.edge, Math.min(s.edge, q.x + m * (2 - u) * (q.giant ? 0 : 1))); } continue; }
    if (q.giant) { const need = q.giant + 32; if (Math.abs(gap) < need) p.x = Math.max(-s.edge, Math.min(s.edge, q.x - (gap >= 0 ? need : -need))); continue; }
    if (Math.abs(gap) < BODY) { const m = (BODY - Math.abs(gap)) / 2 * (gap >= 0 ? 1 : -1); p.x -= m; q.x += m; for (const [a, b] of [[p, q], [q, p]]) if (Math.abs(a.x) > s.edge) { b.x -= a.x - Math.sign(a.x) * s.edge; a.x = Math.sign(a.x) * s.edge; } } }
  return s;
}
/** he is burning: a tick now and then, which never finishes him */
function smoulder(s: Sim, i: number) {
  const p = s.p[i]; if (p.hp <= 0) { p.burn = p.burnT = 0; return; } if (--p.burnT > 0) return; p.burn--; p.burnT = p.burn > 0 ? EMBERS.every : 0;
  const dm = Math.min(p.hp - 1, Math.max(1, Math.round(EMBERS.dmg * through('fire', p.hero) * p.soft * (p.husk ?? 1) * tough(p)))); if (dm <= 0) return; p.hp -= dm; p.grey = Math.min(p.max - p.hp, p.grey + dm * 0.3); s.ev.push({ f: s.f, type: 'tick', who: p.burnBy, to: i, x: p.x, y: p.y + 120, dmg: dm, move: 'burn' });
}
/** the ring of fire: whoever is in it can hardly walk, and after two seconds it goes up. Crossing the flames gets them burnt, but it gets them out */
function circle(s: Sim, b: Shot) {
  lay(s, b); if (b.hit) { b.hit++; return; } const up = b.t >= RING.time; if (up) { s.ev.push({ f: s.f, type: 'rise', who: b.own, x: b.x, y: 0 }); if (b.own) tear(s, 0, b.x - RING.reach, b.x + RING.reach, b.dmg); }
  for (const j of rivals(s, b.own)) { const d = s.p[j], r = Math.hypot(d.x - b.x, b.z ?? 0) - girth(d); if (d.out || d.hp <= 0) continue;
    if (!up) { if (r < RING.reach) d.slow = RING.linger; if (r > RING.reach - 20 && r < RING.reach + 25 && d.y < 130 && !d.burn && d.inv <= 0) { d.burn = EMBERS.ticks; d.burnBy = b.own; d.burnT = 1; } continue; }
    if (r > RING.reach + 20 || d.inv > 0 || d.st === 'down' || d.st === 'getup' || d.st === 'step' && d.t < 18) continue; const g = s.ground; void g; connect(s, b.own, MOVES.eS2, { ...MOVES.eS2.hits[0], dmg: b.dmg }, 1, b.x, (d.x >= s.p[b.own].x ? 1 : -1) as 1 | -1, true, j); }
  if (up) b.hit = 1;
}
/** wind flies straight. The low shuriken skims the ground, and the burst holds whoever it lifts, open for the second press */
function gust(s: Sim, b: Shot) {
  if (b.wind === 'ring') { circle(s, b); return; }
  if (b.wind === 'storm') { lay(s, b); for (const j of rivals(s, b.own)) { const d = s.p[j]; if (d.out || d.hp <= 0 || Math.hypot(d.x - b.x, b.z ?? 0) > STORM.reach + girth(d) || d.y > 260) continue; d.slow = STORM.linger; if (b.t % STORM.every || d.inv > 0 || d.st === 'down' || d.st === 'getup') continue; const dm = Math.min(d.hp - 1, Math.round(b.dmg * through('physical', d.hero) * d.soft * tough(d))); if (dm > 0) { d.hp -= dm; s.ev.push({ f: s.f, type: 'tick', who: b.own, to: j, x: d.x, y: d.y + 120, dmg: dm }); } } return; }
  const g = GUST[b.wind as 'blade' | 'gale'], a = s.p[b.own]; if (b.hit) { b.hit++; return; } if (b.t * g.speed > g.reach) { b.hit = 1; return; } fly(s, b, g.speed); b.y = Math.max(-95, b.y + (b.vy ?? 0));
  for (const j of rivals(s, b.own)) { const d = s.p[j], w = (b.wind === 'gale' ? 62 : 36) + girth(d), z = hurt(d), at = b.y + 125, [ahead, side] = facing(s, b, d); if (Math.abs(ahead) > w || side > w || z.y0 > at + 40 || z.y1 < at - 40 || d.inv > 0 || d.st === 'down' || d.st === 'getup' || d.st === 'step' && d.t < 18) continue;
    b.hit = 1; const gale = b.wind === 'gale'; if (a.mv === 'aS1') a.done = 1; connect(s, b.own, MOVES[gale ? 'aS1' : 'aH1'], { at: gale ? 20 : 34, dmg: b.dmg, x0: 0, x1: 0, y0: 0, y1: 0, push: gale ? 0.6 : 3, launch: gale ? 9 : undefined, kind: gale ? 'launch' : 'light', stop: gale ? 9 : 3 }, 1, b.x, b.dir, true, j);
    if (gale && d.hp > 0 && (d.st === 'air' || d.giant > 0)) { d.held = a.sr = RIDE.window; d.vx = 0; s.ev.push({ f: s.f, type: 'caught', who: b.own, to: j, x: d.x, y: d.y + 120 }); } return; }
}
/** the ride is over: he comes down behind the enemy, facing away, and the sword goes home before the wind goes off */
function land(s: Sim) {
  const r = s.ride!, p = s.p[r.by], d = s.p[r.to]; s.ride = null; const side = (d.x - p.x) * p.face >= 0 ? p.face : -p.face, far = d.x + side * 150; p.x = Math.abs(far) > s.edge ? d.x - side * 150 : far; p.face = (p.x >= d.x ? 1 : -1); p.y = 0;
  if (!d.giant) { set(d, 'air'); d.held = 52; d.vy = 0; d.vx = 0; d.y = Math.max(d.y, 70); } start(s, r.by, 'aS3'); p.power = 1 + r.bonus / MOVES.aS3.hits[0].dmg; p.inv = 60;
}
/** an orb flies level, bends a little toward an enemy above or below, and is spent on whoever it touches */
function orb(s: Sim, b: Shot, d: Fighter) {
  if (b.hit) { b.hit++; return; } const m = MOVES[b.orb!], o = m.orb!, v = o.speed ?? ORB_SPEED, far0 = o.reach ?? ORB_REACH, ra = s.p[b.own].form ? FORMS[s.p[b.own].form as FormId].reach : 1, far = { ...far0, full: far0.full * ra, end: far0.end * ra }; if (b.t * v > far.end) { b.hit = 1; return; } const a = s.p[b.own], w = (o.big ? 46 : 34) + girth(d); fly(s, b, v); if (d.crops.length && b.y < 90) tear(s, foe(s, b.own), b.x, b.x, b.dmg, v / 2); /* it tears straw and flies on */ b.y += b.vy || (Math.min(260, d.y) - b.y) * 0.12; const [rx, side] = facing(s, b, d);
  if (rx > w || rx < -w || side > w || Math.abs(d.y - b.y) > 100 || d.inv > 0 || d.st === 'down' || d.st === 'getup' || d.st === 'step' && d.t < 18) return;
  const k = Math.max(0, Math.min(1, (b.t * v - far.full) / (far.end - far.full)));
  b.hit = 1; if (a.st === 'move' && a.mv === b.orb) a.done = 1; connect(s, b.own, m, { at: o.at, dmg: b.dmg * (1 - (1 - far.least) * k), x0: 0, x1: 0, y0: 0, y1: 0, push: o.push, kind: 'light', stop: o.stop ?? (o.big ? 9 : 5) }, 1, b.x, b.dir, true); if (b.orb === 'fH1' && s.ev.some(e => e.type === 'hit' && e.who === b.own)) { if (!a.zip) s.ev.push({ f: s.f, type: 'zip', who: b.own, x: a.x, y: 0 }); a.zip = ZIP; }
  if (s.ev.some(e => e.type === 'parry' && e.who !== b.own)) { b.own = b.own ? 0 : s.aim; b.dir = -b.dir as 1 | -1; b.hit = 0; b.t = 0; b.ray = b.z = undefined; }
}
/** stop forward movement once touching, so dashes end in punching range */
const v0 = (p: Fighter, o: Fighter) => Math.abs(o.x - p.x) - girth(o) < TOUCH && Math.abs(o.y - p.y) < 120 && (o.x - p.x) * p.face > 0;

/** against crowds and bosses the player's last stride is longer: a blow meant for somebody gets there. Never in a duel, where distance is the game */
const LUNGE = 85;
/** the last stride of a strike: he closes the gap so the blow lands at arm's length, and follows an enemy already being hit so a string never falls short */
function stepIn(p: Fighter, o: Fighter, m: Move, more = 0): number {
  if (m.id[0] === 'e' && m.slot !== 'U') return p.vx; /* the whip does the walking */ if (m.id === 'aL4' || m.id === 'aL5') return 0; /* the wind crosses the gap, he stays where he is */ const h = m.hits.find(z => p.t <= z.at); if (!h || h.gun || h.beam || h.kind === 'sin' || h.at - p.t > 9) return p.vx;
  const gap = (o.x - p.x) * p.face - girth(o), held = o.st === 'hit' || o.st === 'air' || o.st === 'splat' || o.st === 'block', reach = h.x1 + Math.max(held ? 90 : 30, more); if (gap < CONTACT || gap > reach) return p.vx;
  const need = (gap - CONTACT) / (h.at - p.t + 1) + Math.max(0, o.vx * p.face) * 0.6; return p.face * Math.max(p.vx * p.face, Math.min(15, need));
}
