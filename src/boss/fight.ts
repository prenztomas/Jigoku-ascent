// The Station Master's fight: what he does and when. Like the duel itself it draws nothing, and the same presses always give the same fight.
// Distances in centimetres, times in frames at 60 a second.
import { mk, smite, type Fighter, type Sim } from '../engine/sim';
import { MOVES } from '../engine/moves';

/** what he is busy with. sweep: the ticket punch dragged back across his other side. whirl: he spins and hits both sides. slip: he glides past the player and turns round. hot: he has overheated and stands still. freed: beaten */
export type Act = 'rest' | 'stamp' | 'sweep' | 'chomp' | 'whirl' | 'slip' | 'steam' | 'track' | 'cases' | 'shift' | 'back' | 'charge' | 'hot' | 'reel' | 'freed';
/** something in the field. It shows for `warn` frames before it can hurt anyone */
export interface Hazard { kind: 'lane' | 'vent' | 'case'; x: number; t: number; warn: number; /** frames it stays dangerous after the warning */ live: number; done: boolean;
  /** luggage: one that can be hit back, and which way it was sent flying */ mine?: boolean; fly?: 1 | -1; from?: number }
export type Say = 'warn' | 'slam' | 'sweep' | 'gulp' | 'snap' | 'wind' | 'whirl' | 'slip' | 'behind' | 'burst' | 'rush' | 'land' | 'back' | 'home' | 'lever' | 'dodge' | 'shift' | 'two' | 'line' | 'go' | 'hot' | 'cool' | 'dark' | 'light' | 'free';
export interface Note { say: Say; x: number; /** the first time ever: worth a word of advice */ tip?: string }
/** half: how far his body reaches to each side, measured on the model at fist height. Fighters stop there and their blows land there */
export const BOSS = { hp: 5600, half: 208, edge: 860, reach: 425, stand: 372 };
/** the warnings. Long ones: he is the first boss */
export const WARN_FRAMES = { stamp: 56, sweep: 46, chomp: 60, whirl: 72, steam: 68, track: 84, cases: 56, line: 78, again: 62 };
/** he makes up his mind this many frames before a blow lands. Get round him after that and it misses */
export const LOCK = 14;
/** how long a sidestep keeps the player off the track, in frames */
export const SLIDE = 38;
const WARN = WARN_FRAMES, SPEED = 19, WIDE = 205, LANE = 105, VENT = 62, CASE = 62;
const TIPS = { sweep: 'Get behind him and he swings back the other way. Watch the lit floor.', chomp: 'He breathes in before he bites. Step past him, or parry!', whirl: 'He twists up before he spins. It hits both sides: jump, or back away.', stamp: 'He lifts the ticket punch, then a gold star flashes. That is the moment to guard, dodge or parry!', steam: 'The vents glow before they burst. Step off them.', track: 'A lit track means a train. Get off it!', cases: 'Watch the shadows on the floor. Hit the green suitcase to send it back at him.', charge: 'He is the train now. Slide left or right just before he reaches you!', hot: 'He has overheated. Hit him with everything you have!' };
type Trick = 'steam' | 'track' | 'cases' | 'dark' | 'spin';
export class Fight {
  phase: 1 | 2 = 1; act: Act = 'rest'; t = 0; hz: Hazard[] = []; /** 0 to 1: how far his smoke has put out the lamps */ dark = 0; /** how fast the floor turns, -1 to 1 */ spin = 0; notes: Note[] = [];
  /** which way he travels when he charges */ dir: 1 | -1 = -1; /** which way he looks: 1 is left, where the player starts */ face: 1 | -1 = 1; /** the stretch of floor his next blow covers, and how close it is, 0 to 1. Past 1 it has landed */ mark: { a: number; b: number; k: number } | null = null; private behind = 0; private passed = 0; private lunge = 0; private left = 0; private wait = 0; private hit = false; private n = 0; private seed = 11; private told = new Set<string>(); private darkT = 0; private spinT = 0; /** what he adds to a charge. Only the dark: whoever looks down the track can't mind the floor as well */ private more: Trick | null = null; private home: 1 | -1 | 0 = 0; /** frames since the player last slid off the track */ slid = 99; private drop = 0;
  constructor(public s: Sim, phase: 1 | 2 = 1) {
    const b: Fighter = { ...mk(phase === 2 ? 470 : 380, -1, 4), giant: BOSS.half, hp: BOSS.hp, max: BOSS.hp }; s.p.length = 1 as never; s.p[1] = b; s.p[0].x = -260; s.edge = BOSS.edge; s.open = true; s.aim = 1; this.wait = 70; if (phase === 2) { b.hp = BOSS.hp / 2; this.phase = 2; this.wait = 40; }
  }
  private r() { this.seed = this.seed * 16807 % 2147483647; return this.seed / 2147483647; }
  private get b() { return this.s.p[1]; } private get me() { return this.s.p[0]; }
  private say(say: Say, x = this.b.x, tip?: keyof typeof TIPS) { const n: Note = { say, x }; if (tip && !this.told.has(tip)) { this.told.add(tip); n.tip = TIPS[tip]; } this.notes.push(n); }
  private go(a: Act) { this.act = a; this.t = 0; this.hit = false; }
  /** can the player be hurt by the field right now? */
  private open() { const p = this.me; return p.inv <= 0 && p.hp > 0 && p.st !== 'down' && p.st !== 'getup' && !(p.st === 'step' && p.t < 18); }
  private hurt(id: string, dir: 1 | -1) { smite(this.s, 1, 0, id, dir); }
  private rest() { const last = this.phase === 2 && this.b.hp < this.b.max * 0.25; this.go('rest'); this.wait = this.phase === 1 ? 86 : last ? 48 : 58; }
  private walk(to: number, v: number) { const b = this.b, d = to - b.x; b.x += Math.max(-v, Math.min(v, d)); return Math.abs(d) <= v; }

  // ---- the field
  private trick(k: Trick) {
    const x = this.me.x, e = BOSS.edge - 60, keep = (v: number) => Math.max(-e, Math.min(e, v));
    if (k === 'steam') { const two = this.phase === 2, side = this.r() < 0.5 ? 1 : -1; for (const d of two ? [0, side * 230, -side * 230] : [0, side * 210]) if (Math.abs(x + d) <= e) this.hz.push({ kind: 'vent', x: x + d, t: 0, warn: WARN.steam, live: 26, done: false }); this.say('warn', x, 'steam'); }
    if (k === 'track') { this.hz.push({ kind: 'lane', x: keep(x), t: 0, warn: WARN.track, live: 26, done: false }); this.say('lever', x, 'track'); }
    if (k === 'cases') { this.drop = 4; this.say('warn', x, 'cases'); }
    if (k === 'dark') { this.darkT = 560; this.say('dark', x); }
    if (k === 'spin') { this.spinT = 240; this.say('lever', x); }
  }
  private field() {
    const s = this.s, p = this.me, b = this.b;
    if (this.drop > 0 && this.n % 38 === 0) { this.drop--; const lead = Math.max(-e0, Math.min(e0, p.x + (this.drop % 2 ? p.vx * 22 : 0))); this.hz.push({ kind: 'case', x: lead, t: 0, warn: WARN.cases, live: 260, done: false, mine: this.drop === 0 }); }
    if (this.darkT > 0) { if (--this.darkT === 0) this.say('light'); } this.dark += ((this.darkT > 0 ? 1 : 0) - this.dark) * 0.05;
    if (this.spinT > 0) this.spinT--; this.spin += ((this.spinT > 0 ? this.dir : 0) - this.spin) * 0.06; if (Math.abs(this.spin) > 0.05 && p.y <= 0 && p.hp > 0) p.x = Math.max(-s.edge, Math.min(s.edge, p.x + this.spin * 1.5));
    for (const h of this.hz) {
      h.t++; const t = h.t - h.warn, d = p.x - h.x, away = (d >= 0 ? 1 : -1) as 1 | -1;
      if (h.fly) { h.x += h.fly * 21; if (Math.abs(h.x - b.x) < BOSS.half) { smite(s, 0, 1, 'mBack', h.fly); h.done = true; this.say('home', h.x); h.t = h.warn + h.live + 1; } continue; }
      if (t === 0) this.say(h.kind === 'lane' ? 'rush' : h.kind === 'vent' ? 'burst' : 'land', h.x); if (t < 0) continue;
      if (h.kind === 'case') {
        if (t <= 2 && !h.done && Math.abs(d) < CASE && this.open()) { h.done = true; this.hurt('mCase', away); }
        if (!h.mine) { if (t > 6) h.t = h.warn + h.live + 1; continue; }
        // a green one stays where it fell, until somebody hits it
        const m = p.st === 'move' ? MOVES[p.mv] : null, at = -d * p.face, struck = t > 4 && (m?.hits.some(q => p.t >= q.at && p.t <= q.at + 2 && at > q.x0 - 35 && at < q.x1 + 40) || s.shots.some(q => q.own === 0 && Math.abs(q.x - h.x) < 70));
        if (struck) { h.fly = b.x >= h.x ? 1 : -1; h.from = h.x; s.stop = Math.max(s.stop, 8); this.say('back', h.x); } continue;
      }
      if (h.done || t > h.live - (h.kind === 'lane' ? 10 : 6)) continue; if (Math.abs(d) < (h.kind === 'lane' ? LANE : VENT) && this.open() && (h.kind === 'lane' || p.y < 150)) { h.done = true; this.hurt(h.kind === 'lane' ? 'mGhost' : 'mSteam', away); }
    }
    this.hz = this.hz.filter(h => h.t <= h.warn + h.live && Math.abs(h.x) < 1400);
  }
  private clear() { this.hz = this.hz.filter(h => h.fly); this.drop = 0; this.darkT = Math.min(this.darkT, 1); this.spinT = 0; }

  // ---- him
  private choose() {
    const near = Math.abs(this.me.x - this.b.x) < 480, i = this.n0++;
    // whoever keeps running round him gets a spin for it
    if (near && this.passed >= 5 && i > 2) { this.passed = 0; this.go('whirl'); return; }
    if (this.phase === 1) { const k = (['stamp', 'steam', 'chomp', 'slip', 'track', 'whirl', 'stamp', 'cases'] as const)[i % 8]; if (k === 'steam' || k === 'track' || k === 'cases') this.start(k); else if (near) this.go(k); else this.start(this.r() < 0.5 ? 'steam' : 'track'); return; }
    // second phase: two things at once, and in between he is the train
    const last = this.b.hp < this.b.max * 0.25; if (i % 2 === 0) { this.left = last ? 2 : i % 4 === 0 ? 1 : 2; this.more = (i / 2) % 2 ? 'dark' : null; this.home = 0; this.go('back'); return; }
    const [a, c] = ([['steam', 'stamp'], ['track', 'chomp'], ['dark', 'whirl'], ['steam', 'slip'], ['track', 'cases'], ['steam', 'chomp']] as const)[((i - 1) / 2) % 6]; this.trick(a); if (c === 'cases') this.start(c); else this.go(c); this.say('two');
  }
  private n0 = 0;
  private start(k: 'steam' | 'track' | 'cases') { this.go(k); this.trick(k); }
  /** once every frame, after the duel has moved. Nothing happens while the picture is frozen on a blow */
  step(frozen: boolean) {
    const s = this.s, b = this.b, p = this.me; this.notes = []; if (this.act === 'freed') { this.t++; this.dark *= 0.94; this.spin *= 0.95; b.inv = 2; return; }
    if (b.hp <= 0) { this.clear(); this.hz = []; b.giant = BOSS.half; b.hp = 0; this.go('freed'); this.say('free'); return; }
    if (this.phase === 1 && b.hp <= b.max / 2) { b.hp = Math.round(b.max / 2); b.soft = 1; this.phase = 2; this.n0 = 0; this.clear(); this.go('shift'); this.say('shift'); }
    if (frozen) return; this.n++; this.t++; this.slid = p.st === 'step' && p.t <= 2 ? 0 : this.slid + 1; b.soft = 1; if (this.act !== 'charge' && this.act !== 'back') { b.giant = BOSS.half; } const side = (b.x >= p.x ? 1 : -1) as 1 | -1, t = this.t;
    if (BLOWS.has(this.act) && s.ev.some(e => e.type === 'parry' && e.who === 0)) this.go('reel');
    this.field(); this.turn(side); this.mark = null;
    switch (this.act) {
      case 'rest': { const to = Math.max(-ROOM, Math.min(ROOM, p.x + side * BOSS.stand)); this.walk(to, this.phase === 1 ? 1.5 : 2.1); if (t >= this.wait && p.hp > 0 && (this.phase === 2 || !this.hz.some(h => !h.mine))) this.choose(); break; }
      case 'stamp': if (t === 1) this.say('warn', b.x, 'stamp'); if (t < WARN.stamp - 16) this.walk(p.x + side * 330, 2.4); this.lit(WARN.stamp, 0, BOSS.reach); if (t === WARN.stamp) this.say('slam', b.x - this.face * 300);
        this.blow(WARN.stamp, 4, 0, BOSS.reach, 210, 'mPunch'); if (this.after(WARN.stamp + 40)) break; if (t > WARN.stamp + 70) this.rest(); break;
      case 'sweep': if (t === 1) this.say('behind', b.x, 'sweep'); this.lit(WARN.sweep, 0, 415); if (t === WARN.sweep) this.say('sweep', b.x - this.face * 270); this.blow(WARN.sweep, 5, 0, 415, 150, 'mSweep'); if (t > WARN.sweep + 58) this.rest(); break;
      case 'chomp': { const w = WARN.chomp; if (t === 1) this.say('gulp', b.x, 'chomp'); if (t < w - LOCK) this.walk(p.x + side * 355, 2.2); else if (t === w - LOCK) this.lunge = b.x - this.face * 110; this.lit(w, -20, t < w ? 470 : 360);
        if (t >= w - 5 && t < w + 6) b.x += Math.max(-13, Math.min(13, this.lunge - b.x)); if (t === w) this.say('snap', b.x - this.face * 245); this.blow(w, 5, -20, 370, 230, 'mChomp'); if (this.after(w + 44)) break; if (t > w + 66) this.rest(); break; }
      case 'whirl': { const w = WARN.whirl; if (t === 1) this.say('wind', b.x, 'whirl'); if (t < w - LOCK) this.walk(p.x + side * 310, 1.8); this.lit(w, -WHIRL, WHIRL); if (t === w) this.say('whirl', b.x); this.blow(w, 10, -WHIRL, WHIRL, 70, 'mWhirl'); if (t > w + 78) this.rest(); break; }
      case 'slip': { // he melts into his own smoke, glides through the player and comes round on the other side
        if (t === 1) { this.dir = -side as 1 | -1; if (Math.abs(p.x - side * BOSS.stand) > ROOM + 60) this.dir = side; this.lunge = Math.max(-ROOM, Math.min(ROOM, p.x + this.dir * BOSS.stand)); this.say('slip', b.x); } if (t < 12) break; b.giant = -BOSS.half; b.inv = 2; if (this.walk(this.lunge, 9.5) || t > 100) { b.giant = BOSS.half; b.inv = 0; this.go(this.n0 % 2 ? 'stamp' : 'chomp'); } break; }
      case 'reel': b.soft = 1.25; if (t > 110) this.rest(); break;
      case 'steam': if (t > WARN.steam + 40) this.rest(); break;
      case 'track': if (t > WARN.track + 44) this.rest(); break;
      case 'cases': if (t > 38 * 4 + WARN.cases + 30) this.rest(); break;
      case 'shift': b.inv = 2; if (t > 205) { this.rest(); this.wait = 20; } break;
      case 'back': { // he rolls to the far end of the line, so there is a good run of track between them, and it lights up in front of him
        this.home ||= p.x > 0 ? -1 : 1; b.giant = -BOSS.half; b.inv = 2; if (this.walk(this.home * (BOSS.edge - 130), this.hit0 ? 21 : 14)) { this.dir = -this.home as 1 | -1; this.home = 0; this.go('charge'); this.say('line', b.x, 'charge'); if (this.more) { this.trick(this.more); this.more = null; } } break; }
      case 'charge': { const w = this.wait0; b.giant = -BOSS.half; b.inv = 2; if (t < w) break; if (t === w) this.say('go'); const x0 = b.x; b.x += this.dir * SPEED * Math.min(1, 0.35 + (t - w) * 0.05);
        if (!this.hit && (p.x - x0) * this.dir > -WIDE && (p.x - b.x) * this.dir < WIDE) { if (this.slid < SLIDE) { this.hit = true; this.say('dodge', p.x); } else if (p.inv <= 0 && p.hp > 0 && p.st !== 'down' && p.st !== 'getup') { this.hit = true; this.hurt('mCharge', this.dir); } else this.hit = true; }
        if (b.x * this.dir >= BOSS.edge - 130) { b.x = this.dir * (BOSS.edge - 130); this.left--; if (this.left > 0) { this.hit0 = true; this.go('back'); } else { this.hit0 = false; this.go('hot'); this.say('hot', b.x, 'hot'); p.ucd = 0; } } break; }
      case 'hot': b.soft = 1.5; if (t > 290 && this.aimT <= 0) { this.say('cool'); this.rest(); } break;
    }
    this.room(); if (this.aimT > 0) { this.aimT--; b.soft = Math.max(b.soft, 1.5) * this.aimK; }
  }
  private hit0 = false; private get wait0() { return this.hit0 ? WARN.again : WARN.line; }
  /** frames until the train reaches the player, or -1 when it has gone by or is not coming */
  get eta() { if (this.act !== 'charge' || this.hit) return -1; const w = this.wait0; let x = this.b.x, n = Math.max(0, w - this.t), t = Math.max(0, this.t - w); while ((this.me.x - x) * this.dir > WIDE && n < 400) { x += this.dir * SPEED * Math.min(1, 0.35 + t++ * 0.05); n++; } return n; }
  /** the moment to answer: his blow lands `CUE` frames from now */ get now() { return BLOWS.has(this.act) && this.t === (WARN as Record<string, number>)[this.act] - CUE; }
  /** did this charge run them over? */ get struck() { return this.act === 'charge' && this.hit && this.slid >= SLIDE; }
  /** an aimed shot is on its way: for a moment everything hits him harder. score: 0 a miss, 1 a perfect shot */
  aimed(score: number) { this.aimT = 170; this.aimK = 1 + 0.7 * score; } private aimT = 0; private aimK = 1;
  /** nobody is left standing inside him against the end of the floor: he makes room */
  private room() { const b = this.b, p = this.me, need = BOSS.half + 32, d = p.x - b.x; if (b.giant > 0 && Math.abs(d) < need - 1 && Math.abs(p.x) > this.s.edge - 2) b.x -= Math.sign(p.x) * Math.min(9, need - Math.abs(d)); }
  /** he follows the player round, a moment late, and never in the middle of a blow */
  private turn(side: 1 | -1) {
    const w = (WARN as Record<string, number>)[this.act], set = BLOWS.has(this.act) && (this.act === 'sweep' ? this.t > 1 : this.t >= w - LOCK) || this.act === 'hot' && this.t > 40 || this.act === 'reel' || this.act === 'slip' || this.act === 'shift'; if (this.act === 'back') { this.face = (this.home || side) > 0 ? -1 : 1; return; } if (this.act === 'charge') { this.face = -this.dir as 1 | -1; return; }
    if (side === this.face) { this.behind = 0; return; } if (++this.behind > (this.act === 'sweep' ? 0 : 7) && !set) { this.face = side; this.behind = 0; this.passed++; }
  }
  /** light up the floor from `a` to `b` in front of him */
  private lit(w: number, a: number, b: number) { if (this.t < w + 10) { const x = this.b.x, f = -this.face; this.mark = { a: Math.min(x + f * a, x + f * b), b: Math.max(x + f * a, x + f * b), k: this.t / w }; } }
  /** a blow that lands on frame `w` and can hurt for `live` frames, from `a` to `b` in front of him and up to `top` high */
  private blow(w: number, live: number, a: number, b: number, top: number, id: string) {
    const p = this.me, d = (this.b.x - p.x) * this.face; if (this.t < w || this.t >= w + live || this.hit || d <= a || d >= b || p.y >= top || !this.open()) return;
    this.hit = true; this.hurt(id, p.x >= this.b.x ? 1 : -1); if (this.s.ev.some(e => e.type === 'parry' && e.who === 0)) this.go('reel');
  }
  /** a player who got behind him during a blow is answered at once, with a swing the other way */
  private after(at: number) { const d = (this.b.x - this.me.x) * this.face; if (this.t !== at || d >= 0 || d < -415 || this.me.hp <= 0) return false; this.go('sweep'); return true; }
}
/** long enough to see it and press */ export const CUE = 20;
/** how far from the middle he will stand by choice, so there is always floor on both sides of him */
const ROOM = 600;
const BLOWS = new Set<Act>(['stamp', 'sweep', 'chomp', 'whirl']), WHIRL = 360;
const e0 = BOSS.edge - 60;
