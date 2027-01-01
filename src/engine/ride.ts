// The middle of Agario's Ultimate, the ride on the wind. Everything else in the fight stands still while he cuts: lines light up
// on the enemy, to be cut along their length, and things torn loose by the storm fly past, to be cut any way at all.
// Rules only, no drawing. Everything that may have to change for duels is in RIDE.
import { IN, type Fighter, type Sim } from './sim';
export const RIDE = {
  /** frames he slashes for: against another player, and in training or the story */ duel: 130, long: 225,
  /** he flies in, and nothing can be cut yet */ intro: 26,
  /** the enemy hangs in the wind this long, waiting for the second press */ window: 110,
  /** the Ultimate can be pressed again after this many frames, to end it early */ least: 60,
  /** frames between two lines, and how long one stays */ gap: 17, life: 62,
  /** damage of a cut along the line, of a careless one, and the most a whole ride can do */ clean: 14, rough: 6, most: 112,
  /** what the explosion gains for each thing cut in half, for each clean cut, and at most */ debris: 3, neat: 3, bonus: 60,
  /** a defender's parry stops cuts for this long, and can't be used again for a while */ guard: 10, tired: 42,
};
/** a line on the enemy, or something flying past. x, y: metres from the enemy's chest, as he sees it. a: the direction of the line. vx, vy: per frame */
export interface Mark { id: number; x: number; y: number; a: number; t: number; thing: number; vx: number; vy: number; /** 0 whole, 1 cut, 2 cut along its line, 3 stopped by a parry */ cut: 0 | 1 | 2 | 3 }
export interface Ride { by: number; to: number; t: number; len: number; marks: Mark[]; made: number; dmg: number; bonus: number; clean: number; chain: number; last: number; key: number; dir: number; guard: number; seed: number }
export const FALL = 0.0011;
const roll = (r: Ride) => { r.seed = (r.seed * 16807) % 2147483647; return r.seed / 2147483647; };
export function mount(s: Sim, by: number, to: number) {
  s.ride = { by, to, t: 0, len: s.slashing, marks: [], made: 0, dmg: 0, bonus: 0, clean: 0, chain: 0, last: -99, key: 0, dir: 0, guard: 0, seed: (s.f * 7919 + 17) % 2147483646 + 1 };
  s.p[by].sr = 0; s.stop = 0; s.ev.push({ f: s.f, type: 'ride', who: by, to, x: s.p[to].x, y: s.p[to].y });
}
/** what the two of them press while it lasts. True when he wants to end it */
export function press(s: Sim, i: number, now: number, hit: number): boolean {
  const r = s.ride!; if (i === r.to && (hit & (IN.a | IN.b)) && (now & (IN.a | IN.b)) === (IN.a | IN.b) && r.guard <= 0) r.guard = RIDE.guard + RIDE.tired;
  if (i !== r.by) return false; if (hit & 15) { r.dir |= now & 15; if (!r.key) r.key = 4; } return !!(hit & IN.s) && r.t >= RIDE.least;
}
export const live = (m: Mark) => !m.cut && m.t < RIDE.life;
/** cut one of them. The picture calls this for a swipe, the keys come through step() */
export function slice(s: Sim, id: number, clean: boolean) {
  const r = s.ride; if (!r || r.t < RIDE.intro) return; const m = r.marks.find(q => q.id === id), a = s.p[r.by], d = s.p[r.to]; if (!m || !live(m)) return;
  const at = { f: s.f, who: r.by, to: r.to, x: m.id, y: m.a }; if (!m.thing && r.guard > RIDE.tired) { m.cut = 3; r.chain = 0; s.ev.push({ ...at, type: 'cut', power: -1 }); return; }
  r.chain = r.t - r.last < 26 ? r.chain + 1 : 1; r.last = r.t; m.cut = clean || m.thing ? 2 : 1; const add = (n: number) => { r.bonus = Math.min(RIDE.bonus, r.bonus + n); }; let dmg = 0;
  if (m.thing) add(RIDE.debris); else { if (clean) { r.clean++; add(RIDE.neat); } dmg = Math.min(RIDE.most - r.dmg, clean ? RIDE.clean : RIDE.rough); r.dmg += dmg; dmg = wound(a, d, dmg); }
  if (r.chain > 0 && r.chain % 3 === 0) add(RIDE.debris); s.ev.push({ ...at, type: 'cut', dmg, power: m.cut, adv: r.chain });
}
/** it never finishes anybody: that is left to the explosion */
const wound = (a: Fighter, d: Fighter, raw: number) => { const n = Math.min(d.hp - 1, Math.round(raw * 120 / (120 + 35) * d.soft)); d.hp -= n; d.grey = Math.min(d.max - d.hp, d.grey + n * 0.3); a.combo++; a.comboDmg += n; return n; };
/** one frame of it. True when the time is up */
export function gallop(s: Sim): boolean {
  const r = s.ride!; r.t++; if (r.guard > 0) r.guard--; for (const m of r.marks) { m.t++; if (m.thing) { m.x += m.vx; m.y += m.vy; m.vy -= FALL; } } r.marks = r.marks.filter(m => m.t < RIDE.life + 40);
  const left = r.len - r.t, add = (m: Partial<Mark>) => r.marks.push({ id: ++r.made, x: 0, y: 0, a: 0, t: 0, thing: 0, vx: 0, vy: 0, cut: 0, ...m });
  if (r.t >= RIDE.intro - 8 && left > 34 && (r.t - RIDE.intro + 8) % RIDE.gap === 0) {
    const n = (r.t - RIDE.intro + 8) / RIDE.gap, old = r.marks.filter(live).filter(m => !m.thing); let x = 0, y = 0;
    for (let k = 0; k < 8; k++) { x = (roll(r) - 0.5) * 1.1; y = (roll(r) - 0.42) * 0.95; if (old.every(m => Math.hypot(m.x - x, m.y - y) > 0.5)) break; } add({ x, y, a: Math.floor(roll(r) * 4) * Math.PI / 4 });
    if (n % 2 === 1) for (let k = 0; k < 2; k++) { const side = k ? 1 : -1; add({ thing: 1 + Math.floor(roll(r) * 3), x: side * (0.75 + roll(r) * 0.45), y: -1.05, vx: -side * (0.004 + roll(r) * 0.01), vy: 0.047 + roll(r) * 0.009, a: roll(r) * 3 }); }
  }
  if (r.key > 0 && --r.key === 0) { // keys: a direction cuts the line that runs that way, and whatever is flying close to the middle
    const h = (r.dir & IN.R ? 1 : 0) - (r.dir & IN.L ? 1 : 0), v = (r.dir & IN.U ? 1 : 0) - (r.dir & IN.D ? 1 : 0); r.dir = 0; if (h || v) { const a = (Math.atan2(v, h) + Math.PI) % Math.PI, open = r.marks.filter(m => live(m) && !m.thing), hit = open.find(m => Math.abs(m.a - a) < 0.1 || Math.abs(m.a - a) > 3.04) ?? open[0];
      s.ev.push({ f: s.f, type: 'swing', who: r.by, x: hit?.id ?? 0, y: Math.atan2(v, h) }); for (const m of r.marks) if (m.thing && live(m) && Math.abs(m.x) < 0.75 && m.y > -0.6) slice(s, m.id, true); if (hit) slice(s, hit.id, Math.abs(hit.a - a) < 0.1 || Math.abs(hit.a - a) > 3.04); } }
  return left <= 0;
}
