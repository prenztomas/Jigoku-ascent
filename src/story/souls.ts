// What Lost Souls do. Easy on purpose: they drift, one of them at a time raises its arms, and the rest wait their turn.
import { MOVES } from '../engine/moves';
import { IN, mk, start, type Fighter, type Sim } from '../engine/sim';
/** where the story's enemies stand in the fight: 1 is the straw warden, 2 to 4 are Lost Souls */
export const SLOTS = 5, FIRST = 2;
export const RISE = 54;
/** how hard a Circle's fights are, from the first to the third. hurt: how much their blows hurt, haste: how long they wait between them, mend: health back for each one beaten */
export interface Dare { hurt: number; haste: number; mend: number }
export const DARE: Dare[] = [{ hurt: 1, haste: 1, mend: 60 }, { hurt: 1.25, haste: 0.8, mend: 38 }, { hurt: 1.35, haste: 0.7, mend: 28 }];
/** the big ones have numbers of their own, somebody met on the way asks for less, and two against them can take more */
export const dareOf = (circle: number, f: { bells?: boolean; feast?: boolean; pair?: number; dare?: number }, met: boolean, fails = 0): Dare => { const n = f.bells || f.feast ? 0 : f.dare ?? Math.max(0, circle - (met ? 1 : 0)), d = DARE[Math.min(n, DARE.length - 1)], k = Math.max(0, 1 - fails * 0.4); return { hurt: 1 + (d.hurt - 1 + (n && f.pair !== undefined ? 0.45 : 0)) * k, haste: 1 + (d.haste - 1) * k, mend: Math.round(60 + (d.mend - 60) * k) }; };
export interface Soul { /** how far from the player it appears: right is positive. Near the end of the platform it comes from the other side */ x: number; hp: number; /** the big one that comes last */ mourner?: boolean; /** soul: the ordinary kind. spit: keeps away and spits from mid range. The others are the three hellspawn guards: inspector swings a club nobody can guard, clerk hides behind a door, cook throws fire and runs */ kind?: FoeKind; /** C2: this one and the next in the list are tied together by a red thread */ pair?: boolean }
export type FoeKind = 'soul' | 'spit' | 'inspector' | 'clerk' | 'cook'
  // C2. tied: one of a pair. parasol: nothing gets past the open umbrella from the front, it shuts when she strikes. thug: a Kaimaren who guards against mashing. Then the three who run the gang now
  // C3. stalker: stands like a scarecrow until somebody turns their back. crows: a flock, out of reach until it has come down
  | 'stalker' | 'crows'
  // bat: comes out of the dark in a straight line. server: a big waiter, nothing small stops him. miller, butamaro: the two big ones, see engine/feast.ts
  | 'bat' | 'server' | 'miller' | 'butamaro' /** C4: the Auctioneer, the golden cat */ | 'gavel' | 'neko' /** C4, the staff of the house. bailiff: a toad with a stamp. usher: one big eye, keeps his distance and dazzles. croc: heavy, and he runs at you */ | 'bailiff' | 'usher' | 'croc'
  | 'tied' | 'parasol' | 'thug' | 'goro' | 'ito' | 'shizue';
/** C2: the ones with a real body. skin and suit, and how tall */
export const BODY2: Partial<Record<FoeKind, { skin: string; tall: number }>> = { thug: { skin: '#1c1a26', tall: 1.04 }, goro: { skin: '#5a2a24', tall: 1.34 }, ito: { skin: '#24203a', tall: 1.02 }, shizue: { skin: '#17161e', tall: 1.06 }, /* C3 */ stalker: { skin: '#a8803e', tall: 1.08 }, crows: { skin: '#17141c', tall: 1 }, bat: { skin: '#241a28', tall: 1 }, server: { skin: '#d88a72', tall: 1.12 }, miller: { skin: '#2a2028', tall: 1.5 }, butamaro: { skin: '#86838a', tall: 2.2 }, gavel: { skin: '#d8c8e8', tall: 2 }, neko: { skin: '#f0b030', tall: 3.4 }, bailiff: { skin: '#22261e', tall: 0.98 }, usher: { skin: '#1c1826', tall: 1.1 }, croc: { skin: '#3c4a2c', tall: 1.3 } };
export const BIG: Partial<Record<FoeKind, true>> = { inspector: true, clerk: true, cook: true, goro: true };
interface Mind { cool: number; near: number; sway: number; kind: FoeKind; /** C3 */ mad?: number; meal?: number | null; daze?: number; grab?: number; /** C4: he stands still and does something else */ still?: number; /** how fast it really is, what the Miller did last, and whether he comes straight back */ pace?: number; last?: string; again?: number }
export class Souls {
  private minds: Mind[] = []; private turn = 0; private rest = 0; private seed = 5; private n = 0;
  private r() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  /** how long the crowd waits between attacks, in frames */ calm = 110;
  dare = DARE[0];
  clear(s: Sim) { for (let j = 1; j < s.p.length; j++) { s.p[j].out = true; s.p[j].hp = 0; } this.turn = 0; this.rest = 90; }
  /** a free place, or 0 when everyone is still here */
  /** someone who only stands there for now */
  pose(s: Sim, j: number, x: number, kind: FoeKind) { const p = mk(x, x > s.p[0].x ? -1 : 1, 3); p.hp = p.max = 900; p.inv = 1e6; s.p[j] = p; this.minds[j] = { cool: 60, near: 190, sway: 0, kind }; }
  place(s: Sim) { for (let j = FIRST; j < s.p.length; j++) if (s.p[j].out) return j; return 0; }
  add(s: Sim, o: Soul) { const j = this.place(s); if (!j) return 0; const me = s.p[0].x, x = me + (Math.abs(me + o.x) > s.edge - 40 ? -o.x : o.x), p = mk(x, x > s.p[0].x ? -1 : 1, 3); p.hp = p.max = o.hp; p.wide = o.kind === 'crows' ? 46 : o.kind === 'bat' ? 38 : undefined; p.pace = { soul: o.mourner ? 0.42 : 0.5, spit: 0.55, inspector: 0.55, clerk: 0.4, cook: 0.95, tied: 0.6, parasol: 0.55, thug: 0.72, goro: 0.5, ito: 0.85, shizue: 0.98, stalker: 0.66, crows: 0.95, bat: 1.05, server: 0.5, miller: 0.95, butamaro: 0.42, gavel: 0.55, neko: 0.01, bailiff: 0.66, usher: 0.7, croc: 0.52 }[o.kind ?? 'soul']; p.firm = o.kind === 'goro' || o.kind === 'croc' || o.kind === 'server'; if (o.kind === 'miller') p.giant = 34; if (o.kind === 'butamaro') p.giant = 176; if (o.kind === 'gavel') p.giant = 92; if (o.kind === 'neko') p.giant = 300; p.wall = o.kind === 'clerk' || o.kind === 'goro' || o.kind === 'parasol'; if (o.kind === 'stalker') p.soft = 1.9; if (!BIG[o.kind ?? 'soul'] && !BODY2[o.kind ?? 'soul']) { p.st = 'getup'; p.stun = RISE; } s.p[j] = p; this.minds[j] = { cool: 60 + this.r() * 60, near: 190 + this.r() * 60, sway: o.kind === 'stalker' ? 0 : this.r() * 6, kind: o.kind ?? 'soul' }; return j; }
  /** the Ito twins can’t be cut apart */ twins(j: number) { return this.minds[j]?.kind === 'ito'; }
  /** C3: the miller drops out of the air. false: he is down already */ topple(s: Sim, j: number, frames: number) { const m = this.minds[j], p = s.p[j]; if (!m || m.sway === 1) return false; m.sway = 1; m.near = frames; p.inv = 0; p.soft = 1.35; p.st = 'idle'; p.t = 0; p.vx = 0; return true; }
  /** in the air: 0, or frames until he is up again */ grounded(j: number) { const m = this.minds[j]; return m?.kind === 'miller' && m.sway === 1 ? m.near : 0; }
  /** Butamaro: how angry he is, and where he is going to eat */ stage(j: number, n: number) { const m = this.minds[j]; if (m) m.mad = n; } feed(j: number, x: number | null) { const m = this.minds[j]; if (m) m.meal = x; } /** he sits there with an empty bowl */ daze(j: number, n: number) { const m = this.minds[j]; if (m) m.daze = n; } dazed(j: number) { return (this.minds[j]?.daze ?? 0) > 0; } /** C4 */ still(j: number, n: number) { const m = this.minds[j]; if (m) m.still = n; } /** there is room all around: he can pick somebody up */ wide = false;
  /** C3: it still pretends to be a scarecrow */ sleeps(j: number) { return this.minds[j]?.kind === 'stalker' && !this.minds[j].sway; }
  kind(j: number): FoeKind { return this.minds[j]?.kind ?? 'soul'; }
  /** the buttons each of them presses this frame. asleep: they only hover */
  think(s: Sim, out: number[], asleep: boolean) {
    if (this.dare.hurt > 1) s.p[0].soft = this.dare.hurt; const quick = 1 / this.dare.haste - 1; this.n++; const me = s.p[0], busy = me.st === 'hit' || me.st === 'air' || me.st === 'down' || me.st === 'getup'; if (busy) this.rest = Math.max(this.rest, 50); if (this.rest > 0) this.rest -= 1 + quick;
    const t = s.p[this.turn]; if (this.turn && (t.out || t.hp <= 0 || t.st === 'hit' || t.st === 'air')) { this.turn = 0; this.rest = Math.max(this.rest, 40); }
    for (let j = FIRST; j < s.p.length; j++) {
      out[j] = 0; const p = s.p[j], m = this.minds[j], me = p.lure ?? s.p[0]; if (m?.kind === 'stalker' && !m.sway && (p.st === 'hit' || p.st === 'air')) { m.sway = 1; m.cool = 40; p.soft = 1; } if (p.out || p.hp <= 0 || asleep) continue; if (m.cool > 0) m.cool -= 1 + quick; if (m.kind === 'crows' || m.kind === 'bat') this.fly(p, m); else if (m.kind === 'miller') this.hover(s, p, m, me, j); if (m.kind === 'parasol') p.wall = p.st !== 'move' || p.t < 20; if (p.st !== 'idle' && p.st !== 'walk') continue;
      const d = Math.abs(p.x - me.x), toward = me.x > p.x ? IN.R : IN.L, away = toward === IN.R ? IN.L : IN.R;
      if (m.kind === 'goro') { out[j] = this.door(s, j, p, me, m, d, toward); continue; }
      if (m.kind !== 'soul' && m.kind !== 'tied') { if (m.cool < 12 && this.crowded(s, j)) m.cool = 12; out[j] = this.special(s, j, p, me, m, d, toward, away, s.edge); continue; }
      if (!this.turn && this.rest <= 0 && m.cool <= 0 && d < 420) this.turn = j;
      if (this.turn === j) { if (d < 104) { out[j] = IN.a; this.done(m); } else if (d > 165 && d < 235 && this.r() < 0.02) { out[j] = IN.b; this.done(m); } else out[j] = toward; continue; }
      const want = m.near + Math.sin(this.n * 0.02 + m.sway) * 40; out[j] = d > want + 25 ? toward : d < want - 45 ? away : 0;
    }
  }
  /** C3: birds and bats really are up there. They come down to strike, and stay on the floor for a while afterwards: that is the moment to hit them */
  private fly(p: Fighter, m: Mind) {
    if (p.st === 'idle' || p.st === 'walk') { if ((m.daze ?? 0) > 0) { m.daze!--; p.y += (0 - p.y) * 0.2; p.soft = 1.35; if (p.y < 1) p.y = 0; } else { p.soft = 1; p.y += (112 + 7 * Math.sin(this.n * 0.05 + m.sway) - p.y) * 0.075; } }
    else if (p.st === 'move') { const bat = m.kind === 'bat', missed = p.done === 0, to = p.t < 26 ? 160 : p.t < (bat ? 56 : 64) ? 42 : !bat || missed ? 0 : 112; p.y += (to - p.y) * (p.t < 26 ? 0.09 : 0.2); if (to === 0) { p.soft = 1.35; if (p.y < 1) p.y = 0; } if (p.t === MOVES[p.mv].total - 2 && (missed || !bat)) m.daze = bat ? 46 : 26; }
    else if (p.st === 'hit' || p.st === 'crush' || p.st === 'block') { p.y *= 0.82; m.daze = 0; } else m.daze = 0;
  }
  /** the Miller in the air can't be touched and touches nobody; on the floor he is as heavy as he looks */
  private hover(s: Sim, p: Fighter, m: Mind, me: Fighter, j: number) { const down = m.sway === 1; p.giant = down ? 58 : -58; if (down) { p.inv = 0; if (--m.near <= 0) { m.sway = 0; p.soft = 1; m.cool = 50; if (p.st === 'idle' || p.st === 'walk') { m.last = 'xShriek'; start(s, j, 'xShriek'); } /* up again, and everybody back */ } } else { p.inv = 3; if (p.st === 'move' && p.mv === 'xTalon' && p.t < 45 && s.stop <= 0) { const d = me.x - p.x; p.x += Math.max(-13, Math.min(13, d * 0.14)); } } }
  /** somebody is already winding up: one warning at a time, so each of them can be answered */
  private crowded(s: Sim, j: number) { return s.p.some((q, k) => k >= FIRST && k !== j && !q.out && q.st === 'move' && q.t < 34); }
  /** C2: Goro. Close by he slams the door down or swings it, from further off he runs at you behind it. Below half his strength he also drives it into the ground, and rests less */
  private door(s: Sim, j: number, p: Fighter, me: Fighter, m: Mind, d: number, toward: number): number {
    const held = me.st === 'down' || me.st === 'getup' || me.st === 'air' || me.hp <= 0, cross = p.hp < p.max / 2, go = (id: string, rest: number) => { m.cool = (cross ? rest * 0.68 : rest) + this.r() * 36; m.near = id === 'gDslam' ? 1 : id === 'gDsweep' ? 2 : 3; p.face = me.x > p.x ? 1 : -1; start(s, j, id); return 0; };
    if (m.cool <= 0 && !held) { const r = this.r(); if (d < 185) return go(cross && r < 0.28 ? 'gDquake' : m.near === 1 || r < 0.45 && m.near !== 2 ? 'gDsweep' : 'gDslam', 98); if (d < 420 && cross && r < 0.4) return go('gDquake', 104); if (d > 230 && d < 560) return go('gDrush', 122); }
    return d > 150 ? toward : 0;
  }
  private special(s: Sim, j: number, p: Fighter, me: Fighter, m: Mind, d: number, toward: number, away: number, edge: number): number {
    const held = me.st === 'down' || me.st === 'getup' || me.hp <= 0, cornered = Math.abs(p.x) > edge - 60 && (p.x > 0) === (p.x > me.x), wait = (n: number) => { m.cool = n + this.r() * 40; };
    if (m.kind === 'spit') { if (m.cool <= 0 && !held && d > 150 && d < 430) { wait(170); return IN.c; } return d < 210 && !cornered ? away : d > 340 ? toward : 0; }
    if (m.kind === 'inspector') { const half = p.hp < p.max / 2; if (d < 160 && m.cool <= 0 && !held) { const swing = m.sway === 1; /* below half his strength the big blow is followed by a flat one */ m.sway = 0; if (!swing && this.r() < 0.7) { wait(half ? 45 : 62); if (half && this.r() < 0.6) { m.sway = 1; m.cool = 6; } return IN.s; } wait(half ? 50 : 62); return IN.a; } return d > 120 ? toward : 0; }
    if (m.kind === 'clerk') { if (p.hp < p.max / 2 && d > 190 && d < 460 && m.cool <= 0 && !held) { /* below half he puts his head down and runs */ wait(120); p.face = me.x > p.x ? 1 : -1; start(s, j, 'gDrush'); return 0; } if (d < 118 && m.cool <= 0 && !held) { wait(105); return this.r() < 0.5 ? IN.b : IN.a; } return d > 100 ? toward : 0; }
    // C3
    if (m.kind === 'stalker') { if (!m.sway) { /* it waits for his back, or for its patience to run out */ if (d < 260 && (me.x - p.x) * me.face > 20 || m.near-- < -260) { m.sway = 1; p.soft = 1; m.cool = 8; } return 0; } if (m.cool <= 0 && !held) { if (d < 112) { wait(96); if (this.r() < 0.45) { p.face = me.x > p.x ? 1 : -1; start(s, j, 'xThresh'); return 0; } return IN.a; } if (d > 170 && d < 250 && this.r() < 0.05) { wait(120); return IN.b; } } return d > 104 ? toward : 0; }
    if (m.kind === 'crows' || m.kind === 'bat') { if ((m.daze ?? 0) > 0) return 0; const bat = m.kind === 'bat', full = m.pace ??= p.pace, back = d < (bat ? 135 : 150); if (m.cool <= 0 && !held && d < 460 && (d > 90 || cornered || m.near-- < -40)) { wait(bat ? 92 : 104); m.near = 0; for (const o of this.minds) if (o && o !== m && (o.kind === 'crows' || o.kind === 'bat')) o.cool = Math.max(o.cool, 66); /* one at a time */ p.face = me.x > p.x ? 1 : -1; start(s, j, bat ? 'xSwoop' : 'xDive'); return 0; } p.pace = back ? full * 0.5 : full; /* he can be caught up with */ return back && !cornered ? away : d > 245 ? toward : 0; }
    if (m.kind === 'server') { if (d < 128 && m.cool <= 0 && !held) { wait(84); p.face = me.x > p.x ? 1 : -1; start(s, j, this.r() < 0.55 ? 'xChop' : 'xPlatter'); return 0; } return d > 108 ? toward : 0; }
    if (m.kind === 'miller') { const mad = m.mad ?? 0, go = (id: string, n: number) => { wait(n * [1, 0.76, 0.56][mad]); m.last = id; p.face = me.x > p.x ? 1 : -1; start(s, j, id); return 0; }; if (m.sway === 1) { if (m.near < 100 && d < 230 && m.cool <= 0) return go('xPlatter', 70); return 0; } if (m.again && !held) { m.again = 0; m.cool = 0; return go('xWing', 96); } if (m.cool <= 0 && !held) { const r = this.r(), pick = (id: string, n: number) => go(id === m.last && id !== 'xWing' ? 'xWing' : id, n); if (mad && r < 0.3) return pick('xTalon', 104); if (d < 300 && r < 0.52) return pick('xShriek', 98); if (d < 240 && r < 0.75) return pick('xFlour', 100); if (d > 150 && d < 640) { m.again = mad && this.r() < 0.35 + 0.2 * mad ? 1 : 0; return go('xWing', 92); } if (d <= 150) return pick('xFlour', 100); } return d < 170 && !cornered ? away : d > 380 ? toward : 0; }
    if (m.kind === 'neko') { if ((m.daze ?? 0) > 0) m.daze!--; return 0; } // C4: everything it does is in engine/greed.ts
    if (m.kind === 'gavel') { const mad = m.mad ?? 0, go = (id: string, n: number) => { wait(n * [1.15, 0.95, 0.75][mad]); m.last = id; p.face = me.x > p.x ? 1 : -1; start(s, j, id); return 0; }; if ((m.daze ?? 0) > 0) { m.daze!--; return 0; } if ((m.still ?? 0) > 0) { m.still!--; return 0; } if (m.cool <= 0 && !held) { const r = this.r(); if (d < 250) return go(m.last === 'vSweep' ? (r < 0.6 ? 'vGavel' : 'vRing') : r < 0.5 ? 'vSweep' : 'vGavel', 112); if (d < 560 && r < 0.4 + 0.2 * mad) return go('vRing', 120); return go('vBid', 96); } return d > 205 ? toward : 0; }
    if (m.kind === 'butamaro') { const mad = m.mad ?? 0, go = (id: string, n: number) => { wait(n * [1.2, 1.05, 0.9][mad]); p.face = me.x > p.x ? 1 : -1; start(s, j, id); return 0; }; if ((m.daze ?? 0) > 0) { m.daze!--; return 0; } if (m.meal != null) return this.wide ? 0 : Math.abs(p.x - m.meal) > 120 ? (m.meal > p.x ? IN.R : IN.L) : 0; m.grab = (m.grab ?? 420) - 1; if (this.wide && m.grab <= 0 && m.cool <= 0 && !held && d < 330 && me === s.p[0]) { m.grab = 1100; return go('xGrab', 130); } if (held && d < 330 && m.cool > 20) return away; /* room to get up */ if (m.cool <= 0 && !held) { const r = this.r(); if (mad && d > 260 && r < 0.6) return go('xCharge', 150); if (d < 295) return go(r < 0.55 ? 'xBelly' : 'xStomp', 118); if (r < 0.7) return go('xBone', 104); if (mad) return go('xStomp', 118); } return d > 258 ? toward : 0; }
    /* the toad: two stamps, and now and then a hop from further off than you'd think */ if (m.kind === 'bailiff') { if (m.cool <= 0 && !held) { if (d < 116) { wait(92); return this.r() < 0.55 ? IN.a : IN.b; } if (d > 170 && d < 250 && this.r() < 0.06) { wait(118); p.face = me.x > p.x ? 1 : -1; start(s, j, 'xThresh'); return 0; } } return d > m.near * 0.55 || m.cool < 25 && d > 100 ? toward : d < 84 && !cornered ? away : 0; }
    /* the usher: a beam from mid range, a poke with the stick if he is cornered */ if (m.kind === 'usher') { if (m.cool <= 0 && !held) { if (d > 150 && d < 430) { wait(p.hp < p.max / 2 ? 112 : 146); return IN.c; } if (d < 112) { wait(96); return IN.a; } } return d < 200 && !cornered ? away : d > 330 ? toward : 0; }
    /* the crocodile: the bag from above or all round, and below half he lowers his head and runs */ if (m.kind === 'croc') { const go = (id: string, n: number) => { wait(n); p.face = me.x > p.x ? 1 : -1; start(s, j, id); return 0; }; if (m.cool <= 0 && !held) { if (d < 135) return go(this.r() < 0.55 ? 'xChop' : 'xPlatter', 90); if (d > 210 && d < 480 && this.r() < (p.hp < p.max / 2 ? 0.05 : 0.015)) return go('gDrush', 126); } return d > 112 ? toward : 0; }
    // C2
    if (m.kind === 'parasol') { if (d < 120 && m.cool <= 0 && !held) { wait(105); return this.r() < 0.6 ? IN.a : IN.b; } if (d > 220 && d < 420 && m.cool < 20 && !held && this.r() < 0.01) { wait(140); return IN.c; } return d > 105 ? toward : 0; }
    if (m.kind === 'thug' || m.kind === 'ito' || m.kind === 'shizue') { const quick = m.kind === 'thug' ? 95 : m.kind === 'ito' ? 78 : 40; if (me.st === 'move' && me.t < 8 && d < 170 && this.r() < (m.kind === 'shizue' ? 0.2 : 0.1)) { m.sway = this.n + 26; } if (m.sway > this.n && m.sway < this.n + 40) return away; if (m.cool <= 0 && !held) { if (d < 116) { wait(quick); return this.r() < 0.6 ? IN.a : IN.b; } if (m.kind === 'shizue' && d > 180 && d < 330 && this.r() < 0.05) { wait(quick); return IN.b; } } return d > m.near * 0.55 || m.cool < 25 && d > 100 ? toward : d < 90 && !cornered ? away : 0; }
    if (m.cool <= 0 && !held && d > 130 && d < 460) { /* below half she throws two at a time */ if (p.hp < p.max / 2 && m.sway !== 1 && this.r() < 0.55) { m.sway = 1; m.cool = 4; } else { m.sway = 0; wait(54); } return IN.c; } if (d < 130 && cornered && m.cool < 30 && !held) { wait(80); return IN.a; } return d < 300 && !cornered ? away : d > 430 ? toward : 0;
  }
  private done(m: Mind) { this.turn = 0; m.cool = 150 + this.r() * 120; this.rest = this.calm + this.r() * 40; }
}

/** How a real fighter behaves as a story opponent: he walks up, a mark warns you, and then he strikes for real. Slow enough to learn a parry on */
export class Rival {
  /** frames until the blow he is winding up for. The mark is up while this counts */ tell = 0; cool = 90; private plan = 0; private n = 0; private seed = 21; /** he only ever throws the opening punch, for practice */ drill = false; /** he fights with everything he has */ keen = false; private mad = 0;
  private r() { this.seed = this.seed * 16807 % 2147483647; return this.seed / 2147483647; }
  /** Nishoto once he means it: pistols from mid range, Beatdown and the launcher up close, and No Mercy twice, at two thirds and one third of his health. Every blow still shows its star first */
  private all(s: Sim): number {
    const p = s.p[1], me = s.p[0], d = Math.abs(p.x - me.x), toward = me.x > p.x ? IN.R : IN.L, away = toward === IN.R ? IN.L : IN.R, left = p.hp / p.max; this.n++; if (this.cool > 0) this.cool--;
    if (p.st === 'move') return p.done > 0 && p.t % 3 === 0 && this.plan === 1 ? IN.a : 0; if (p.st !== 'idle' && p.st !== 'walk') { this.tell = 0; this.cool = Math.max(this.cool, p.rage > 0 ? 8 : 20); return 0; } if (me.hp <= 0 || me.st === 'down' || me.st === 'getup') { this.tell = 0; return d < 210 ? away : 0; }
    if (this.mad < 2 && left < (this.mad ? 0.34 : 0.67) && d > 130) { this.mad++; p.ucd = 0; this.tell = 0; this.cool = 34; return IN.s; }
    if (this.tell > 0) { if (--this.tell > 0) return this.plan > 3 ? 0 : d > 104 ? toward : 0; this.cool = (p.rage > 0 ? 14 : left < 0.5 ? 26 : 38) + this.r() * 24; return this.plan === 2 || this.plan === 5 ? IN.b : this.plan === 3 ? IN.c : IN.a; }
    if (me.st === 'move' && me.t < 6 && d < 150 && this.r() < 0.16) return away; const k = this.r();
    if (this.cool <= 0 && d < 128) { this.tell = p.rage > 0 ? 20 : 24; this.plan = p.cd <= 0 && k < 0.45 ? 2 : k < 0.7 ? 3 : 1; return 0; }
    if (this.cool <= 0 && d > 215 && d < 430 && k < 0.1) { this.tell = 24; this.plan = p.cd <= 0 && this.r() < 0.5 ? 5 : 4; return 0; } return d > 118 ? toward : 0;
  }
  think(s: Sim): number {
    if (this.keen && !this.drill) return this.all(s); const p = s.p[1], me = s.p[0], d = Math.abs(p.x - me.x), toward = me.x > p.x ? IN.R : IN.L, away = toward === IN.R ? IN.L : IN.R, low = p.hp < p.max * 0.5; this.n++; if (this.cool > 0) this.cool--;
    if (p.st === 'move') return !this.drill && p.done > 0 && p.t % 3 === 0 && this.plan === 1 ? IN.a : 0;
    if (p.st !== 'idle' && p.st !== 'walk') { this.tell = 0; this.cool = Math.max(this.cool, low ? 30 : 45); return 0; } if (me.hp <= 0 || me.st === 'down' || me.st === 'getup') { this.tell = 0; return d < 190 ? away : 0; }
    if (this.tell > 0) { if (--this.tell > 0) return d > 104 ? toward : 0; this.cool = (this.drill ? 70 : low ? 55 : 80) + this.r() * 40; return this.plan === 2 ? IN.b : this.plan === 3 ? IN.c : IN.a; }
    if (!this.drill && me.st === 'move' && me.t < 6 && d < 150 && this.r() < (low ? 0.16 : 0.09)) return away;
    if (this.cool <= 0 && d < 128) { this.tell = this.drill ? 46 : low ? 26 : 34; const k = this.r(); this.plan = this.drill ? 1 : k < 0.5 ? 1 : k < 0.85 ? 2 : 3; return 0; }
    if (!this.drill && this.cool <= 0 && d > 240 && d < 430 && this.n % 50 === 0) { this.cool = 90; return IN.a; } return d > 118 ? toward : 0;
  }
}
