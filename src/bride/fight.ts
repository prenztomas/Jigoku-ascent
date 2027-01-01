// The Bridge Bride's fight: what she does and when. It draws nothing, and the same presses always give the same fight.
// Distances in centimetres, times in frames at 60 a second. Built like the Station Master's, in src/boss/fight.ts.
import { mk, smite, type Fighter, type Sim } from '../engine/sim';
import { MOVES } from '../engine/moves';
import type { Free } from '../engine/free';

/** what she is busy with. claw: a hand flies off its sleeve and rakes the floor. back: the other hand, for whoever got behind her. clap: both hands close on the player. spin: her sleeves sweep both sides. stitch: threads snap up out of the floor.
 *  call: three lanterns, three voices, one of them real. cradle: she winds every thread between her hands and shows the knot. run: she pulls the bridge apart and flees along it. seek: the lights go out and the player has to find her in the dark. down: the knot is cut. plea: she calls out one last time */
export type Act = 'rest' | 'claw' | 'back' | 'clap' | 'spin' | 'stitch' | 'needles' | 'wax' | 'call' | 'cradle' | 'veil' | 'shift' | 'away' | 'run' | 'seek' | 'reel' | 'down' | 'plea' | 'hug' | 'freed';
/** something in the field. It shows for `warn` frames before it can hurt anyone */
export interface Hazard { kind: 'seam' | 'needle' | 'wax' | 'hole' | 'lamp'; x: number; /** in the second half the ground is wide open: then x and z are places on the bridge */ z: number; /** seam: which way it runs, on open ground */ a?: number; t: number; warn: number; live: number; done: boolean; /** lamp: the real voice */ real?: boolean; /** lamp: which voice, 0 to 2 */ n?: number; /** lamp: flying back to her */ fly?: 1 | -1 }
/** what comes at the player on the run. gap: jump it. web: slide past it, to either side. at: the frame it arrives */
export interface Step { kind: 'gap' | 'web'; at: number; done: 0 | 1 | 2 }
export type Say = 'warn' | 'claw' | 'slam' | 'behind' | 'back' | 'hands' | 'clap' | 'twist' | 'spin' | 'sew' | 'snap' | 'tied' | 'loose' | 'pins' | 'land' | 'wax' | 'burst' | 'call' | 'wrong' | 'right' | 'home' | 'hush' | 'wind' | 'net' | 'cut' | 'veil' | 'shift' | 'burn' | 'crack' | 'fall' | 'fell' | 'away' | 'go' | 'clear' | 'trip' | 'caught' | 'lost' | 'jealous' | 'line' | 'hush2' | 'eyes' | 'found' | 'near' | 'grab' | 'open' | 'plea' | 'hug' | 'two' | 'free' | 'good' | 'again' | 'done';
/** what a blow is about to cover on open ground. lane: a strip from her, along ang. round: a circle */
export interface Zone { kind: 'lane' | 'round'; x: number; z: number; r: number; ang: number; w: number; k: number }
/** the wide ground of the second half: whoever draws it turns it on and off */
export interface Open { rules: Free; open(): void; close(): void }
export interface Note { say: Say; x: number; z?: number; tip?: string }
export const BRIDE = { hp: 5900, half: 236, edge: 1060, reach: 550, stand: 440 };
export const WARN_FRAMES = { claw: 64, back: 54, clap: 70, spin: 82, stitch: 78, needles: 66, wax: 78, hole: 88, cradle: 96 };
/** she makes up her mind this many frames before a blow lands */ export const LOCK = 14;
/** how long a sidestep keeps the player out of the way on the run */ export const SLIDE = 34;
/** half a gap in the bridge */ export const HOLE = 82;
/** how fast the bridge goes by on the run, and how long it takes her to answer for herself */ export const PACE = 9.2, PLEA = 430; const TIE = 150;
/** half the width of a blow on open ground: run past it */ export const LANE = 105; const POOL = 118, PIT = 105, TURN = 0.036; /** how close to straight ahead counts as looking at her */ export const FACING = 0.27;
const WARN = WARN_FRAMES, SEAM = 52, PIN = 58, WAX = 62, LAMP = 95, SPIN = 445, CLAP = 112;
const TIPS = { claw: 'Her hand pulls back, then a gold star flashes. That is the moment to guard, dodge or parry!', back: 'Behind her is no safer. She has two hands.', clap: 'Her hands close on where you stand. Step aside at the last moment!', spin: 'She winds up before she turns. Jump over her sleeves.', stitch: 'Get off the gold lines before the thread snaps tight.', tied: 'Tied up! Switch fighters, or mash the buttons.', needles: 'Watch the shadows. Hairpins are falling.', wax: 'The floor glows before the candle fire. Step off it.', call: 'Three voices, one real. The real lantern flickers. Hit that one!', hole: 'The planks shake before they drop. Jump the gap.', run: 'Jump the gaps, and slide past the threads!', open: 'Room at last. Run in any direction. Circle her, and her hands miss.', seek: 'She is hiding in the dark. Turn toward her voice until you see her eyes, then strike!', down: 'The knot is cut. Hit her with everything you have!' };
export class Rite {
  phase: 1 | 2 = 1; act: Act = 'rest'; t = 0; hz: Hazard[] = []; notes: Note[] = []; face: 1 | -1 = 1; mark: { a: number; b: number; k: number } | null = null; zone: Zone | null = null; /** the way she is turned on open ground, and how far that is from the player */ ang = 0; swerve = 0; /** in the dark: where the player looks, where she is, how many times she was found, and how near she has come, 0 to 1 */ dark = { look: 0, her: 0, found: 0, near: 0, open: false }; /** which way the run goes */ dir: 1 | -1 = 1; steps: Step[] = []; /** how far the bridge has gone by, in cm */ scroll = 0; /** where the hands close */ grip = 0; deep = 0;
  /** frames the player is still tied up */ tied = 0; /** frames she is still cross about the last switch */ jealous = 0; /** 0 to 1, how close the player is to being caught out by the thread */ trips = 0; slid = 99; /** she has already begged, and was left alone */ private begged = false;
  private behind = 0; private passed = 0; private aimX = 0; private wait = 70; private hit = false; private n0 = 0; private n = 0; private seed = 29; private told = new Set<string>(); private home: 1 | -1 | 0 = 0; private drop = 0; private far = 0; private x0 = 0; private swaps = 0; private answered = false; private aimedAt: number | null = null;
  constructor(public s: Sim, phase: 1 | 2 = 1, private wide: Open | null = null, /** the practice before the fight: she is not there yet, and nothing can be lost */ public drill = false) { const b: Fighter = { ...mk(phase === 2 ? 540 : 440, -1, 4), giant: BRIDE.half, hp: BRIDE.hp, max: BRIDE.hp }; s.p.length = 1 as never; s.p[1] = b; s.p[0].x = -320; s.edge = BRIDE.edge; s.open = true; s.aim = 1; if (phase === 2) { b.hp = BRIDE.hp / 2; this.phase = 2; this.wait = 40; } }
  private r() { this.seed = this.seed * 16807 % 2147483647; return this.seed / 2147483647; }
  private get b() { return this.s.p[1]; } private get me() { return this.s.p[0]; }
  /** the open ground, while it is open */ private get g() { return this.wide?.rules.on ? this.wide.rules : null; }
  /** where the player stands: along the line, or somewhere on the open ground */ private get here() { const g = this.g; return g ? { x: g.me.x * 100, z: g.me.z * 100 } : { x: this.me.x, z: 0 }; }
  private say(say: Say, x = this.b.x, tip?: keyof typeof TIPS, z = 0) { const n: Note = { say, x, z }; if (tip && !this.told.has(tip)) { this.told.add(tip); n.tip = TIPS[tip]; } this.notes.push(n); }
  private go(a: Act) { this.act = a; this.t = 0; this.hit = false; this.fresh = BLOWS.has(a) && !this.met.has(a); this.met.add(a); } private met = new Set<string>(); private fresh = false;
  private open() { const p = this.me; return p.inv <= 0 && p.hp > 0 && p.st !== 'down' && p.st !== 'getup' && !(p.st === 'step' && p.t < 18); }
  private hurt(id: string, dir: 1 | -1) { smite(this.s, 1, 0, id, dir); }
  private get last() { return this.phase === 2 && this.b.hp < this.b.max * 0.25; }
  private rest() { if (this.phase === 2 && this.wide && !this.g) { this.wide.open(); this.ang = this.toward(); this.say('open', this.b.x, 'open'); } this.go('rest'); this.wait = this.jealous > 0 ? 40 : this.phase === 1 ? 108 : this.last ? 60 : 78; }
  private walk(to: number, v: number) { const b = this.b, d = to - b.x; b.x += Math.max(-v, Math.min(v, d)); return Math.abs(d) <= v; }
  private toward() { const g = this.g!; return Math.atan2(g.me.z - g.foe.z, g.me.x - g.foe.x); }
  private near(v: number) { return this.g ? v : Math.max(-ROOM, Math.min(ROOM, v)); }
  private keep(v: number) { if (this.g) return v; const e = BRIDE.edge - 70; return Math.max(-e, Math.min(e, v)); }
  // ---- the field
  private trick(k: 'stitch' | 'needles' | 'wax' | 'hole' | 'call') {
    const x = this.me.x, two = this.phase === 2, side = this.r() < 0.5 ? 1 : -1, put = (kind: Hazard['kind'], at: number, warn: number, live: number, more: Partial<Hazard> = {}) => this.hz.push({ kind, x: at, z: 0, t: 0, warn: Math.round(warn * slow), live, done: false, ...more }), slow = this.told.has(k) ? 1 : 1.5, near = (list: number[]) => list.map(d => x + d).filter(q => Math.abs(q) <= BRIDE.edge - 50);
    if (this.g) { this.trap(k); return; }
    if (k === 'stitch') { for (const q of near(two ? [0, 175 * side, -175 * side, 350 * side] : [0, 190 * side, -190 * side])) put('seam', q, WARN.stitch, 34); this.say('sew', x, 'stitch'); }
    if (k === 'needles') { this.drop = two ? 5 : 4; this.say('pins', x, 'needles'); }
    if (k === 'wax') { for (const q of near([0, side * 235])) put('wax', q, WARN.wax, 28); this.say('wax', x, 'wax'); }
    if (k === 'hole') { const q = this.keep(x + side * 40); if (this.hz.filter(h => h.kind === 'hole').length < 2 && !this.hz.some(h => h.kind === 'hole' && Math.abs(h.x - q) < 380)) { put('hole', q, WARN.hole, 460); this.say('crack', q, 'hole'); } }
    if (k === 'call') { const b = this.b.x, d = x < b ? -1 : 1, room = Math.abs(d * (BRIDE.edge - 60) - b), gap = Math.min(185, (room - 390) / 2), at = gap > 125 ? [390, 390 + gap, 390 + gap * 2].map(q => b + d * q) : [b + d * 390, b - d * 390, b - d * 570], real = Math.floor(this.r() * 3); at.forEach((q, n) => put('lamp', this.keep(q), 50, 400, { n, real: n === real })); this.say('call', x, 'call'); }
  }
  /** the same tricks with room on every side */
  private trap(k: 'stitch' | 'needles' | 'wax' | 'hole' | 'call') {
    const g = this.g!, { x, z } = this.here, put = (kind: Hazard['kind'], at: number, deep: number, warn: number, live: number, more: Partial<Hazard> = {}) => this.hz.push({ kind, x: at, z: deep, t: 0, warn: Math.round(warn * (this.told.has(k + '3') ? 1 : 1.5)), live, done: false, ...more }), T = Math.PI * 2, r0 = this.r() * T, say = (w: Say, tip: keyof typeof TIPS) => { this.say(w, this.me.x, tip); this.told.add(k + '3'); };
    if (k === 'stitch') { const n = this.last ? 5 : 4; for (let i = 0; i < n; i++) { const a = r0 + i / n * Math.PI, off = i ? (this.r() - 0.5) * 320 : 0; put('seam', x - Math.sin(a) * off, z + Math.cos(a) * off, WARN.stitch + i * 9, 34, { a }); } say('sew', 'stitch'); }
    if (k === 'needles') { this.drop = 7; say('pins', 'needles'); }
    if (k === 'wax') { put('wax', x, z, WARN.wax, 40); for (let i = 0; i < 4; i++) put('wax', x + Math.cos(r0 + i * T / 4) * 290, z + Math.sin(r0 + i * T / 4) * 290, WARN.wax + 16, 40); say('wax', 'wax'); }
    if (k === 'hole' && this.hz.filter(h => h.kind === 'hole').length < 3) { put('hole', x, z, WARN.hole, 460); say('crack', 'hole'); }
    if (k === 'call') { const a = this.toward(), real = Math.floor(this.r() * 3); for (let n = 0; n < 3; n++) { const q = a + (n - 1) * 0.85; put('lamp', g.foe.x * 100 + Math.cos(q) * 430, g.foe.z * 100 + Math.sin(q) * 430, 50, 460, { n, real: n === real }); } say('call', 'call'); }
  }
  /** how far the player is from a trap */
  private off(h: Hazard) { const { x, z } = this.here, dx = x - h.x, dz = z - h.z; if (!this.g) return dx; return h.kind === 'seam' ? Math.abs(dz * Math.cos(h.a!) - dx * Math.sin(h.a!)) : Math.hypot(dx, dz); }
  /** along the line, for the effects and for blows that only know the line */ private line(h: Hazard): [number, number] { if (!this.g) return [h.x, 0]; const [x, z] = this.g.toScene(h.x / 100, h.z / 100); return [x * 100, z * 100]; }
  /** did the player's blow, or something they threw, go through this spot? */
  private struck(h: Hazard) { const [x, deep] = this.line(h); if (Math.abs(deep) > 95) return false; const p = this.me, m = p.st === 'move' ? MOVES[p.mv] : null, at = (x - p.x) * p.face; return !!m?.hits.some(q => p.t >= q.at && p.t <= q.at + 2 && at > q.x0 - 40 && at < q.x1 + 45) || this.s.shots.some(q => q.own === 0 && Math.abs(q.x - x) < 70); }
  private field() {
    const s = this.s, p = this.me, b = this.b; if (this.drop > 0 && this.n % 42 === 0) { this.drop--; const g = this.g, q = this.here, lead = this.drop % 2 ? 30 : 0; this.hz.push({ kind: 'needle', x: g ? q.x + (q.x - this.was.x) * lead : this.keep(p.x + (this.drop % 2 ? p.vx * 22 : 0)), z: g ? q.z + (q.z - this.was.z) * lead : 0, t: 0, warn: WARN.needles, live: 40, done: false }); }
    for (const h of this.hz) {
      h.t++; const t = h.t - h.warn, g = this.g, d = this.off(h), [lx, lz] = this.line(h), away = (g ? -g.d : d >= 0 ? 1 : -1) as 1 | -1, note = (w: Say, tip?: keyof typeof TIPS) => this.say(w, lx, tip, lz), end = () => { h.t = h.warn + h.live + 1; };
      if (h.fly) { let home: boolean; if (g) { const ex = g.foe.x * 100 - h.x, ez = g.foe.z * 100 - h.z, l = Math.hypot(ex, ez) || 1; h.x += ex / l * 19; h.z += ez / l * 19; home = l < BRIDE.half; } else { h.x += h.fly * 19; home = Math.abs(h.x - b.x) < BRIDE.half; } if (home) { smite(s, 0, 1, 'wVoice', h.fly); note('home'); end(); if (this.act === 'call' || this.act === 'rest') this.go('reel'); } continue; }
      if (t === 0) note(h.kind === 'seam' ? 'snap' : h.kind === 'needle' ? 'land' : h.kind === 'wax' ? 'burst' : h.kind === 'hole' ? 'fall' : 'hush'); if (t < 0) continue;
      if (h.kind === 'lamp') { if (!h.done && this.struck(h)) { h.done = true; if (h.real) { h.fly = b.x >= lx ? 1 : -1; s.stop = Math.max(s.stop, 9); note('right'); for (const q of this.hz) if (q.kind === 'lamp' && !q.real) q.t = q.warn + q.live + 1; } else { note('wrong'); if (Math.abs(d) < LAMP * 2 && this.open()) this.hurt('wLamp', away); end(); } } continue; }
      if (h.kind === 'hole') { const w = g ? PIT : HOLE; if (t < h.live - 30 && Math.abs(d) < w - 14 && p.y <= 0 && p.hp > 0 && p.st !== 'down' && p.st !== 'getup' && p.inv <= 0) { this.hurt('wFall', away); if (g) { const q = this.here, l = Math.max(1, Math.hypot(q.x - h.x, q.z - h.z)); let ux = (q.x - h.x) / l, uz = (q.z - h.z) / l; if (l < 4) { ux = 1; uz = 0; } for (let i = 0; i < 6; i++) { g.put((h.x + ux * (PIT + 50)) / 100, (h.z + uz * (PIT + 50)) / 100); if (Math.hypot(g.me.x * 100 - h.x, g.me.z * 100 - h.z) > PIT) break; [ux, uz] = [ux * 0.5 - uz * 0.866, uz * 0.5 + ux * 0.866]; } } else { p.x = this.keep(h.x + away * (HOLE + 45)); if (Math.abs(p.x - h.x) < HOLE) p.x = h.x - away * (HOLE + 45); } p.inv = Math.max(p.inv, 50); note('fell'); } continue; }
      if (h.done) continue; const w = h.kind === 'seam' ? SEAM : h.kind === 'needle' ? PIN : g ? POOL : WAX, live = h.kind === 'needle' ? 2 : h.live - 12; if (t > live || Math.abs(d) >= w || !this.open() || p.y > (h.kind === 'seam' ? 95 : 160)) continue;
      h.done = true; this.hurt(h.kind === 'seam' ? 'wSeam' : h.kind === 'needle' ? 'wNeedle' : 'wWax', away); if (h.kind === 'seam' && !s.ev.some(e => e.who === 0 && e.type === 'parry') && p.st !== 'block' && p.hp > 0) { this.tied = TIE; if (!g) p.x = h.x; this.say('tied', p.x, 'tied'); }
    }
    this.was = this.here;
    this.hz = this.hz.filter(h => h.t <= h.warn + h.live && Math.abs(h.x) < 2400);
  } private was = { x: 0, z: 0 };
  private clear() { this.hz = this.hz.filter(h => h.fly); this.drop = 0; }
  /** a button pressed while tied up loosens the thread */ struggle() { if (this.tied > 0) this.tied = Math.max(1, this.tied - 9); }
  /** somebody new has stepped in. She notices */ swapped() { if (this.tied > 0) { this.tied = 0; this.say('loose', this.me.x); } this.swaps++; this.jealous = 260; if (this.act === 'rest') this.wait = Math.min(this.wait, this.t + 22); this.say('jealous'); }
  /** the shot at the knot. score 0 is a miss */ aimed(score: number) { this.aimedAt = score; }
  /** in the dark: the player turns, in radians */ look(by: number) { if (this.act === 'seek') this.dark.look += by; }
  /** and strikes at whatever is in front */ strike() { const k = this.dark; if (this.act !== 'seek' || !k.open || this.hit) return false; if (Math.abs(bend(k.her - k.look)) > FACING * 1.5) return false; this.hit = true; this.knows = true; k.found++; k.open = false; this.b.inv = 0; smite(this.s, 0, 1, 'wVoice', this.me.face); this.say('found'); this.round = this.t; return true; } private round = 0; /** the player has found her once: from then on she does not wait */ knows = false;
  /** the player answered her */ answer() { if (this.act === 'plea') this.answered = true; }
  // ---- the practice: one thing at a time, again until it works, and no way to lose
  /** which part: 0 red lines, 1 the run, 2 the dark, 3 done */ part = 0; /** how much of this part is done, and out of how many */ good = 0; get need() { return [2, 4, 2, 0][this.part]; } private pause = 90; private bad = false;
  private lesson(k: number) { this.part = k; this.good = 0; this.pause = 80; this.act = 'rest'; this.t = 0; this.hz = []; this.steps = []; }
  private practise() {
    const p = this.me, b = this.b, k = this.dark; b.giant = -BRIDE.half; b.inv = 2; b.x = p.x + (this.part === 1 ? this.dir : 1) * 700; if (this.act !== 'run' && this.act !== 'seek') this.dir = 1; this.face = -1; if (p.hp < 700) p.hp = 900; if (p.hp <= 0) p.hp = 900; this.mark = this.zone = null;
    if (this.pause > 0) { this.pause--; return; }
    if (this.part === 0) { if (this.act !== 'stitch') { this.go('stitch'); this.bad = false; for (const d of this.good ? [0, 200, -200] : [0]) this.hz.push({ kind: 'seam', x: this.keep(p.x + d), z: 0, t: 0, warn: this.good ? 110 : 150, live: 34, done: false }); this.say('sew', p.x); } else if (this.hz.some(h => h.done)) this.bad = true; if (this.act === 'stitch' && !this.hz.length && this.t > 30 && this.tied <= 0) { this.act = 'rest'; this.t = 0; this.pause = 50; if (this.bad) this.say('again'); else { this.good++; this.say('good'); if (this.good >= this.need) this.lesson(1); } } return; }
    if (this.part === 1) {
      if (this.act !== 'run') { this.go('run'); this.trips = 0; this.dir = 1; this.x0 = Math.max(-300, Math.min(300, p.x)); let at = 170; for (const kind of (['gap', 'web', 'gap', 'web'] as const).slice(this.good)) { this.steps.push({ kind, at, done: 0 }); at += 125; } return; }
      const t = this.t, end = this.steps[this.steps.length - 1].at + 50; this.scroll += PACE * Math.min(1, t / 26) * Math.max(0, Math.min(1, (end - t) / 24)); p.x += (this.x0 - p.x) * 0.16; if (p.st === 'idle' || p.st === 'walk') { p.face = 1; p.vx = 0; } const was = this.steps.filter(q => q.done === 1).length; this.strides(); if (this.steps.filter(q => q.done === 1).length > was) { this.good = Math.min(4, this.good + 1); this.say('good'); }
      if (t > end) { this.act = 'rest'; this.t = 0; this.steps = []; if (this.good >= this.need) this.lesson(2); else { this.pause = 40; this.say('again'); } } return;
    }
    if (this.part === 2) {
      if (this.act !== 'seek') { this.go('seek'); this.dark = { look: 0, her: 0, found: 0, near: 0, open: false }; this.round = 20; this.say('hush2', p.x); return; }
      p.vx = 0; const u = this.t - this.round; if (k.found >= this.need) { if (u > 60) { this.lesson(3); this.say('done'); } return; } if (u === 40) { this.hit = false; k.open = true; k.near = 0; k.her = k.look + (k.found ? -1 : 1) * (1.6 + 0.9 * k.found); this.say('eyes'); } if (u > 40) k.near = Math.min(0.45, (u - 40) / 300); this.good = k.found;
    }
  }
  // ---- her
  private choose() {
    const p = this.me, near = Math.abs(p.x - this.b.x) < 590, i = this.n0++; if (near && this.passed >= 5 && i > 2) { this.passed = 0; this.go('spin'); return; }
    if (this.jealous > 0 && this.swaps % 2) { this.swaps++; this.go(near ? 'claw' : 'clap'); return; } // whoever just stepped in gets her full attention
    if (this.far > 260) { this.far = 0; this.start('stitch'); return; }
    if (this.phase === 1) { const k = (['claw', 'stitch', 'clap', 'call', 'spin', 'cradle', 'needles', 'veil'] as const)[i % 8]; if (k === 'stitch' || k === 'call' || k === 'needles') this.start(k); else if (near || k === 'clap' || k === 'cradle' || k === 'veil') this.go(k); else this.start(this.r() < 0.5 ? 'stitch' : 'needles'); return; }
    if (i % 9 === 2) { this.home = p.x > 0 ? -1 : 1; this.clear(); this.go('away'); this.say('away'); return; } if (i % 9 === 5) { this.clear(); this.go('seek'); this.dark = { look: 0, her: 0, found: 0, near: 0, open: false }; this.round = 70; this.say('hush2', this.b.x, 'seek'); return; } if (i % 9 === 8) { this.go('cradle'); return; }
    const [a, c] = ([['hole', 'claw'], ['wax', 'clap'], ['stitch', 'spin'], ['hole', 'call'], ['needles', 'claw'], ['wax', 'veil'], ['hole', 'clap']] as const)[this.n1++ % 7]; this.trick(a); if (c === 'call') this.start(c); else this.go(c === 'veil' && this.g ? 'claw' : c); this.say('two');
  }
  private n1 = 0; private start(k: 'stitch' | 'needles' | 'call') { this.go(k); this.trick(k); }
  /** once every frame, after the duel has moved */
  step(frozen: boolean) {
    const s = this.s, b = this.b, p = this.me; this.notes = []; if (this.act === 'freed') { this.t++; b.inv = 2; return; }
    if (b.hp <= 0) { this.clear(); this.hz = []; this.tied = 0; b.giant = BRIDE.half; if (!this.begged) { b.hp = 1; this.begged = true; this.answered = false; this.go('plea'); this.say('plea'); } else { b.hp = 0; this.go('freed'); this.say('free'); } return; }
    if (this.phase === 1 && b.hp <= b.max / 2) { b.hp = Math.round(b.max / 2); b.soft = 1; this.phase = 2; this.n0 = 0; this.clear(); this.tied = 0; b.giant = BRIDE.half; this.go('shift'); this.say('shift'); }
    if (frozen) return; this.n++; const hold = this.fresh && this.n % 2 === 0 && this.t > 1 && this.t < (WARN as Record<string, number>)[this.act] - LOCK; if (!hold) this.t++; this.slid = p.st === 'step' && p.t <= 2 ? 0 : this.slid + 1; if (this.jealous > 0) this.jealous--; if (this.tied > 0 && (--this.tied === 0 || p.hp <= 0)) { this.tied = 0; this.say('loose', p.x); } if (this.tied > 0) p.vx = 0; b.soft = 1; if (this.act !== 'away' && this.act !== 'run' && this.act !== 'veil' && this.act !== 'seek') b.giant = BRIDE.half; const side = (b.x >= p.x ? 1 : -1) as 1 | -1, t = this.t; this.far = Math.abs(b.x - p.x) > 650 && this.act === 'rest' ? this.far + 2 : Math.max(0, this.far - 1);
    if (BLOWS.has(this.act) && s.ev.some(e => e.type === 'parry' && e.who === 0)) this.go('reel');
    this.field(); if (this.drill) { this.practise(); return; } if (hold) { this.steer(); return; } this.turn(side); this.mark = this.zone = null; this.steer();
    switch (this.act) {
      case 'rest': if (this.phase === 2 && this.wide && !this.g) { this.rest(); this.wait = 40; } this.walk(this.near(p.x + side * BRIDE.stand), this.phase === 1 ? 1.5 : 2.0); if (t >= this.wait && p.hp > 0) this.choose(); break;
      case 'claw': { const w = WARN.claw; if (t === 1) this.say('warn', b.x, 'claw'); if (t < w - 16) this.walk(p.x + side * 425, 2.7); this.lit(w, 0, BRIDE.reach); if (t === w) this.say('claw', b.x - this.face * 380); this.blow(w, 6, 0, BRIDE.reach, 190, 'wClaw'); if (this.after(w + 40)) break; if (t > w + 66) this.rest(); break; }
      case 'back': { const w = WARN.back; if (t === 1) this.say('behind', b.x, 'back'); this.lit(w, 0, 520); if (t === w) this.say('back', b.x - this.face * 350); this.blow(w, 6, 0, 520, 150, 'wBack'); if (t > w + 56) this.rest(); break; }
      case 'clap': { const w = WARN.clap, q = this.here; if (t === 1) { this.grip = q.x; this.deep = q.z; this.say('hands', p.x, 'clap'); } if (t < w - LOCK) { const ex = q.x - this.grip, ez = q.z - this.deep, l = Math.hypot(ex, ez), v = Math.min(1, 9 / Math.max(1, l)); this.grip += ex * v; this.deep += ez * v; } if (t < w + 10) { if (this.g) this.zone = { kind: 'round', x: this.grip, z: this.deep, r: CLAP, ang: this.ang, w: 0, k: t / w }; else this.mark = { a: this.grip - CLAP, b: this.grip + CLAP, k: t / w }; } if (t === w) { const [x, z] = this.line({ x: this.grip, z: this.deep } as Hazard); this.say('clap', x, undefined, z); }
        if (t >= w && t < w + 5 && !this.hit && Math.hypot(q.x - this.grip, q.z - this.deep) < CLAP && p.y < 210 && this.open()) { this.hit = true; this.hurt('wClap', side > 0 ? -1 : 1); if (s.ev.some(e => e.type === 'parry' && e.who === 0)) this.go('reel'); } if (t > w + 60) this.rest(); break; }
      case 'spin': { const w = WARN.spin; if (t === 1) this.say('twist', b.x, 'spin'); if (t < w - LOCK) this.walk(p.x + side * 385, 2.2); this.lit(w, -SPIN, SPIN); if (t === w) this.say('spin', b.x); this.blow(w, 10, -SPIN, SPIN, 72, 'wSpin'); if (t > w + 74) this.rest(); break; }
      case 'veil': { if (t === 1) { this.dir = -side as 1 | -1; if (Math.abs(p.x - side * BRIDE.stand) > ROOM + 60) this.dir = side; this.aimX = Math.max(-ROOM, Math.min(ROOM, p.x + this.dir * BRIDE.stand)); this.say('veil', b.x); } if (t < 12) break; b.giant = -BRIDE.half; b.inv = 2; if (this.walk(this.aimX, 9.5) || t > 100) { b.giant = BRIDE.half; b.inv = 0; this.go(this.n0 % 2 ? 'claw' : 'clap'); } break; }
      case 'stitch': if (this.tied > 0 && t > WARN.stitch + 40) this.go('claw'); else if (t > WARN.stitch + 52 && !this.hz.some(h => h.kind === 'seam' && h.t < h.warn + 20)) this.rest(); break;
      case 'needles': if (t > 42 * 5 + 40) this.rest(); break;
      case 'call': if (!this.hz.some(h => h.kind === 'lamp') && t > 60) this.rest(); break;
      case 'cradle': { const w = WARN.cradle; if (t === 1) { this.aimedAt = null; this.say('wind', b.x); } if (t < w) this.walk(this.g ? p.x + side * 640 : Math.max(-ROOM - 60, Math.min(ROOM + 60, p.x + side * 640)), 4.2); if (this.aimedAt !== null) { const q = this.aimedAt; this.aimedAt = null; if (q > 0) { smite(s, 0, 1, 'wKnot', -this.face as 1 | -1, 0.7 + 0.6 * q); p.ucd = 0; this.go('down'); this.say('cut', b.x, 'down'); } else { this.say('net', p.x); if (this.open()) this.hurt('wNet', -side as 1 | -1); this.rest(); } break; }
        if (t === w + 130) { this.say('net', p.x); if (this.open()) this.hurt('wNet', -side as 1 | -1); } if (t > w + 175) this.rest(); break; }
      case 'down': b.soft = 1.5; if (t > 300) this.rest(); break;
      case 'reel': b.soft = 1.25; if (t > 105) this.rest(); break;
      case 'shift': b.inv = 2; if (t === 70) this.say('burn'); if (t > 235) { this.rest(); this.wait = 20; } break;
      case 'away': { b.giant = -BRIDE.half; b.inv = 2; if (this.g ? t > 44 : this.walk((this.home || 1) * (BRIDE.edge - 110), 14) && t > 40) { this.dir = (this.home || 1) as 1 | -1; if (this.g) { this.wide!.close(); p.x = -this.dir * 120; p.vx = 0; if (p.y <= 0 && p.st !== 'hit') p.st = 'idle'; this.say('line'); } b.x = p.x + this.dir * 1300; this.x0 = Math.max(-560, Math.min(560, p.x)); this.trips = 0; this.steps = []; const kinds: Step['kind'][] = this.r() < 0.5 ? ['gap', 'web', 'gap', 'gap', 'web', 'gap'] : ['gap', 'web', 'web', 'gap', 'gap', 'web']; let at = 150; for (const kind of kinds) { this.steps.push({ kind, at, done: 0 }); at += Math.round(102 - this.steps.length * 3); } this.go('run'); this.say('go', b.x, 'run'); } break; }
      case 'run': { b.giant = -BRIDE.half; b.inv = 2; const end = this.steps[this.steps.length - 1].at + 60; this.scroll += this.dir * PACE * Math.min(1, t / 26) * Math.max(0, Math.min(1, (end - t) / 24)); p.x += (this.x0 - p.x) * 0.16; if (p.st === 'idle' || p.st === 'walk') { p.face = this.dir; p.vx = 0; }
        this.strides();
        if (p.hp <= 0) { if (t > end) this.rest(); break; } if (t > end) { b.x += (p.x + this.dir * BRIDE.stand - b.x) * 0.14; if (t > end + 26) { this.b.x = p.x + this.dir * BRIDE.stand; this.face = this.dir; b.giant = BRIDE.half; b.inv = 0; this.rest(); if (this.trips <= 2) { p.ucd = Math.min(p.ucd, 60); this.go('down'); this.say('caught', b.x, 'down'); } else this.say('lost', b.x); } } break; }
      case 'seek': { const k = this.dark, g = this.g; b.giant = -BRIDE.half; b.inv = 2; p.vx = 0; const u = t - this.round, all = 330 - k.found * 25; if (k.found >= 3) { if (u > 46) { if (g) g.place(g.me.x, g.me.z, g.me.x * 0.4, g.me.z * 0.2); b.giant = BRIDE.half; b.inv = 0; p.ucd = Math.min(p.ucd, 60); this.go('down'); this.ang = g ? this.toward() : 0; this.say('cut', b.x, 'down'); } break; }
        if (u === 40) { this.hit = false; k.open = true; k.near = 0; k.her = k.look + (this.r() < 0.5 ? 1 : -1) * (1.5 + this.r() * 1.4); this.say('eyes'); } if (u > 40 && !this.knows && (u - 40) / all > 0.45) this.round++; if (u > 40) { k.near = (u - 40) / all; if (u === 40 + Math.round(all * 0.6)) this.say('near'); if (u > 40 + all) { k.open = false; if (g) g.place(g.me.x, g.me.z, g.me.x * 0.4, g.me.z * 0.2); this.hurt('wNet', -(g?.d ?? 1) as 1 | -1); this.say('grab', p.x); if (g) this.ang = this.toward(); this.rest(); } } break; }
      case 'plea': b.inv = 2; if (this.answered) { this.go('hug'); this.say('hug'); } else if (t > PLEA) { b.hp = 0; this.go('freed'); this.say('free'); } break;
      case 'hug': b.inv = 2; if (t === 34) { this.hurt('wHug', -side as 1 | -1); b.hp = Math.round(b.max * 0.1); this.begged = false; } if (t > 90) this.rest(); break;
    }
    this.room();
  }
  /** on open ground she turns after the player, a little slower than they can run, and not at all once a blow is on its way */
  private steer() { const g = this.g; if (!g) { this.swerve = 0; return; } const to = this.toward(), d = bend(to - this.ang), w = (WARN as Record<string, number>)[this.act], set = BLOWS.has(this.act) && this.t >= w - LOCK && this.t < w + 24 || ['down', 'reel', 'plea', 'hug'].includes(this.act) && this.t > 30; if (!set) this.ang += Math.max(-1, Math.min(1, d / (this.act === 'rest' ? TURN * 0.6 : TURN))) * (this.act === 'rest' ? TURN * 0.6 : TURN); this.swerve = bend(to - this.ang); }
  /** has the next gap or web been passed? */
  private strides() { const p = this.me, t = this.t; for (const q of this.steps) { if (q.done) continue; const d = t - q.at; if (q.kind === 'gap') { if (d >= -6 && d <= 6 && p.y <= 4 && p.inv <= 0 && p.hp > 0) this.trip(q); else if (d > 6) { q.done = 1; this.say('clear', p.x); } } else if (d >= -3 && d <= 3 && this.slid >= SLIDE && p.inv <= 0 && p.hp > 0) this.trip(q); else if (d > 3) { q.done = 1; this.say('clear', p.x); } } }
  private trip(q: Step) { q.done = 2; this.trips++; this.hurt('wFall', -this.dir as 1 | -1); this.me.inv = Math.max(this.me.inv, 40); this.say('trip', this.me.x); }
  /** the next thing in the way on the run, and how many frames until it arrives */ get next() { if (this.act !== 'run') return null; const q = this.steps.find(k => !k.done); return q ? { kind: q.kind, eta: q.at - this.t } : null; }
  /** is she waiting for the shot at the knot? */ get wound() { return this.act === 'cradle' && this.t > WARN.cradle && this.t < WARN.cradle + 110 && this.aimedAt === null; }
  /** has the plea been refused already */ get done() { return this.act === 'freed'; }
  get pleading() { return this.begged; }
  /** the moment to answer: her blow lands this many frames from now */ get now() { return BLOWS.has(this.act) && this.t === (WARN as Record<string, number>)[this.act] - 20; }
  private room() { if (this.g) return; const b = this.b, p = this.me, need = BRIDE.half + 32, d = p.x - b.x; if (b.giant > 0 && Math.abs(d) < need - 1 && Math.abs(p.x) > this.s.edge - 2) b.x -= Math.sign(p.x) * Math.min(9, need - Math.abs(d)); }
  /** she follows the player round, a moment late, and never in the middle of a blow */
  private turn(side: 1 | -1) { const w = (WARN as Record<string, number>)[this.act]; if (this.act === 'away' || this.act === 'run') { this.face = this.dir; if (this.act === 'away') this.face = side; return; } const set = BLOWS.has(this.act) && (this.act === 'back' ? this.t > 1 : this.t >= w - LOCK) || ['down', 'reel', 'veil', 'shift', 'plea', 'cradle'].includes(this.act) && this.t > 30; if (side === this.face) { this.behind = 0; return; } if (++this.behind > (this.act === 'back' ? 0 : 7) && !set) { this.face = side; this.behind = 0; this.passed++; } }
  private lit(w: number, a: number, b: number) { if (this.g) { if (this.t < w + 10) { const f = this.g.foe; this.zone = this.act === 'spin' ? { kind: 'round', x: f.x * 100, z: f.z * 100, r: b, ang: 0, w: 0, k: this.t / w } : { kind: 'lane', x: f.x * 100, z: f.z * 100, r: b, ang: this.ang, w: LANE, k: this.t / w }; } return; } if (this.t < w + 10) { const x = this.b.x, f = -this.face; this.mark = { a: Math.min(x + f * a, x + f * b), b: Math.max(x + f * a, x + f * b), k: this.t / w }; } }
  private blow(w: number, live: number, a: number, b: number, top: number, id: string) { const p = this.me, g = this.g, gap = Math.abs(this.b.x - p.x), d = g ? Math.cos(this.swerve) * gap : (this.b.x - p.x) * this.face; if (g && this.act !== 'spin' && Math.abs(Math.sin(this.swerve)) * gap > LANE) return; if (this.t < w || this.t >= w + live || this.hit || d <= a || d >= b || p.y >= top || !this.open()) return; this.hit = true; this.hurt(id, p.x >= this.b.x ? 1 : -1); if (this.s.ev.some(e => e.type === 'parry' && e.who === 0)) this.go('reel'); }
  private after(at: number) { if (this.g) { if (this.t !== at || Math.abs(this.swerve) < 0.8 || this.me.hp <= 0) return false; this.go('back'); return true; } const d = (this.b.x - this.me.x) * this.face; if (this.t !== at || d >= 0 || d < -520 || this.me.hp <= 0) return false; this.go('back'); return true; }
}
const bend = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** how far from the middle she will stand by choice */ const ROOM = 720; const BLOWS = new Set<Act>(['claw', 'back', 'clap', 'spin']);
