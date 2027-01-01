// Runs the Station Master from beginning to end: he wakes up, they fight, he is freed, and the ticket gets punched.
import * as THREE from 'three';
import './bout.css';
import type { Hero } from '../engine/moves';
import { IN, smite, type Ev, type Sim } from '../engine/sim';
import type { Audio } from '../view/audio';
import type { Character } from '../view/character';
import { INKS, type Brush } from '../view/brush';
import { Aim, type Spot } from '../view/aim';
import { CECILIA, cutout, KAOUMA, nameTag, NISHOTO, spoken } from '../game/cutout';
import type { Stage } from '../view/stage';
import { Arena } from './arena';
import { Fight, SLIDE, type Say } from './fight';
import { Master } from './model';
import { Score } from './sound';
import { Smoke } from './smoke';
import { Team, TEAM_HP } from './team';
import { Freed, type Gesture } from '../view/freed';
import { BEAT, Reveal, VIOLET } from '../view/reveal';
import type { Mood } from '../view/faces';
/** what the fight needs from the game around it */
export interface Host { scene: THREE.Scene; stage: Stage; /** what else must be out of sight while his shed is there */ hide: THREE.Object3D[]; audio: Audio; brush: Brush; cam: THREE.PerspectiveCamera; game: HTMLElement; thumbs: boolean; calm: boolean; /** who is playing now, and their eyes for the speech box */ hero: () => Hero; eyes: (h?: Hero) => string; /** somebody else steps into the ring */ use: (h: Hero) => void; /** draw and play what just happened in the duel */ event: (e: Ev) => void; /** a bullet from the fighter to a point */ shot: (to: THREE.Vector3) => void; /** a blow is about to land: the star that says answer it now */ cue: (at: THREE.Vector3, size: number) => void; shake: (n: number) => void; flash: (n: number) => void; shout: (t: string) => void; /** draw these once with nothing hidden, so no part of the fight has to be prepared the moment it appears */ warm: (o: THREE.Object3D[]) => void; /** somebody's eyes for the speech box, photographed from their model */ photo: (c: Character, colour: string) => string }
export interface Options { /** the Bridge Bride only: a short practice without her, which cannot be lost */ drill?: boolean; /** which boss. Left out: the Station Master */ which?: 'station' | 'bride'; /** play his entrance */ intro?: boolean; /** 2: start from the second half */ phase?: 1 | 2; /** who may step in. Left out, all three of them */ team?: Hero[]; win: () => void; lose: (phase: 1 | 2) => void; /** the buttons under the passport stamp. Without them it says Continue and calls win */ after?: [string, () => void][] }
/** who says it, what, and for a freed boss the face and the gesture that go with it */
type Line = [who: 'b' | 'h', text: string, mood?: Mood, does?: Gesture];
const NAME = ['Kaouma', 'Nishoto', 'Cecilia'], INKED = ['#17a566', '#c07a22', '#2f86dc'], RED = '#e0182f', VIOLA = '#7a5cd6';
/** what is said before the fight. He is fussy, loud and takes his job far too seriously */
const HELLO: Line[][] = [
  [['b', 'HEY! You! No running on my platform!'], ['h', 'Then get out of my way.'], ['b', 'Ticket.'], ['h', 'Don’t have one.'], ['b', 'You don’t... ugh! Every night! EVERY night, some big shot with no ticket! Fine. I’ll punch YOU instead!']],
  [['b', 'HEY! You! No loitering on my platform!'], ['h', 'You run this place? Good. I’ve got questions.'], ['b', 'I’ve got one. TICKET!'], ['h', 'Left it in my other coat.'], ['b', 'It’s ALWAYS the other coat! You know what? Hold still. I’ll punch YOU instead!']],
  [['b', 'HEY! You! No glowing on my platform!'], ['h', 'Oh... something has a hold of you. Does it hurt?'], ['b', 'Don’t you go soft on me, lady! Ticket!'], ['h', 'I’ve never needed one before.'], ['b', 'Never NEEDED one?! Well, look who’s special! Hold still. I’ll punch YOU instead!']],
];
/** what is said once he is free */
const BYE: Line[][] = [
  [['b', 'Hands. I’ve got HANDS! Look! Ten fingers!', 'shout', 'hands'], ['h', 'You had wheels a minute ago.'], ['b', '...Did I hit anybody?'], ['h', 'You tried. A lot.'], ['b', 'Ohhh no. I’m so sorry. I sat down to wait for the last train, and it never came, and I got a bit cross.', 'hurt', 'chest'], ['h', 'I still need a ride down.'], ['b', 'Well, there’s no train. There’s only me.'], ['b', 'Don’t make that face! I can still do the train thing. On purpose, this time.', 'smirk'], ['b', 'Ticket first, though. Hold this flat for me.', 'smirk']],
  [['b', 'Hands. I’ve got HANDS! Look! Ten fingers!', 'shout', 'hands'], ['h', 'Good for you. You tried to run me over with the other thing.'], ['b', 'I did WHAT?', 'shout'], ['h', 'Relax. I’ve had landlords who were worse.'], ['b', 'I’m so sorry. I was waiting for the last train. It never came, and I guess I took it personally.', 'hurt', 'chest'], ['h', 'So there’s no train. How do I get down from here?'], ['b', 'Oh, I’ll take you! I can still do the train thing. On purpose, this time.', 'smirk'], ['b', 'Ticket first, though. Hold this flat for me.', 'smirk']],
  [['b', 'Hands. I’ve got HANDS! Look! Ten fingers!', 'shout', 'hands'], ['h', 'They’re very nice hands. How do you feel?'], ['b', 'Light! And starving. How long was I a train?'], ['h', 'Long enough to grow moss.'], ['b', 'MOSS? Where?', 'shout', 'hands'], ['b', 'I was only waiting for the last one. Sit there long enough and you start to think it’s you.', 'calm', 'chest'], ['h', 'I still have to get down to the next Circle.'], ['b', 'Then I’ll take you! I can still do the train thing. On purpose, this time.', 'smirk'], ['b', 'Ticket first, though. Hold this flat for me.', 'smirk']],
];
const LAST: Line = ['b', 'There! First stamp’s on the house. Now stand back a bit. I’m a lot bigger as a train.', 'smirk'];
const el = (c: string, t = '') => { const e = document.createElement('div'); e.className = c; e.textContent = t; return e; };
/** the glare of his eye down the track */
function headlamp() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, 'rgba(255,240,190,.95)'); r.addColorStop(0.16, 'rgba(255,190,80,.55)'); r.addColorStop(0.5, 'rgba(255,110,30,.16)'); r.addColorStop(1, 'rgba(255,80,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); }
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), ease = (u: number) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
type Part = 'load' | 'wake' | 'hello' | 'fight' | 'lost' | 'free' | 'bye' | 'punch' | 'last' | 'turn' | 'stamp';
export class Bout {
  on = false; private warmed = false; fight!: Fight; part: Part = 'load'; private t = 0; private master!: Master; private smoke!: Smoke; /** the man he was, and the smoke he steps out of */ private man!: Freed; private veilOf!: Reveal; private photo = ''; private arena!: Arena; private score: Score; private ready: Promise<void> | null = null; private o!: Options; private token = 0; private s!: Sim; private line = 0; private prev = 0; private calmK = 0; private flakes = 0; private tipT = 0; private barkT = 0; private step0 = 0; private cp = V(0, 2, 12); private cl = V(0, 2, 0); private cf = 32; private cut = true; private old: (() => void)[] = []; private yell = new Set<string>();
  private root = el('story bout'); private talk = el('talk'); private teach = el('teach'); private bark = el('bark'); private veil = el('veil'); private card = el('passport'); private skip = document.createElement('button'); private crew = el('crew'); private rails = el('rails'); private now = el('now'); private hint = el('hint'); private lamp!: THREE.Sprite; /** 0 to 1: the picture is down on the track, behind the fighter */ private pov = 0; private inPov = false; private press = 0; private pressT = 0; private late = 99; private lr = 1; /** how far the player has slid off the track, in metres toward the usual camera */ aside = 0; private shoulder = 1; team!: Team; readonly aim: Aim; private aimed = false; private burst: { t: number; score: number; at: THREE.Vector3 } | null = null; private down = 0; private first: Hero = 0;
  constructor(private h: Host) {
    this.score = new Score(h.audio); this.aim = new Aim(h.game, h.cam, h.thumbs, { ready: () => { this.score.one('whistle-warning', 0.35, 1.5); }, fire: () => h.audio.play('cut') }); this.root.hidden = true; this.skip.className = 'skip'; this.skip.textContent = 'Skip'; this.skip.addEventListener('click', e => { e.stopPropagation(); this.begin2(); }); this.rails.append(this.now, this.hint); for (const [c, t, bit] of [['l', '◀', IN.L], ['r', '▶', IN.R]] as const) { const b = document.createElement('button'); b.className = c; b.textContent = t; b.setAttribute('aria-label', c === 'l' ? 'Slide left' : 'Slide right'); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.jump(bit); }); this.rails.append(b); } cutout(this.now, 'Dodge!', { a: RED, b: RED }, 2); this.root.append(this.rails, this.crew, this.bark, this.teach, this.talk, this.skip, this.card, this.veil); h.game.append(this.root); this.quiet(); this.talk.addEventListener('pointerdown', () => this.tap());
  }
  /** build him and his shed. It is only done once, the first time he is needed. Call it early to have him ready */
  load() { return this.ready ??= (async () => { [this.master, this.man] = await Promise.all([Master.load(), Freed.load(7)]); this.veilOf = new Reveal(VIOLET); this.photo = this.h.photo(this.man.c, '#6a4fc0'); this.smoke = new Smoke(); this.arena = new Arena(); this.lamp = headlamp(); this.lamp.visible = false; this.h.scene.add(this.lamp); this.arena.onLand = (x, mine) => { this.h.brush.dust(x, INKS.bone, 1.6, 0.5); if (!mine) this.h.brush.burst(x, 0.5, INKS.badge, 1.3, 0.3); }; for (const o of this.stuff) { o.visible = false; this.h.scene.add(o); } })(); }
  private get stuff(): THREE.Object3D[] { return [this.master.group, this.smoke.mesh, this.arena.root, this.man.root, this.veilOf.root]; }
  /** put him in the ring. s: a new duel with the player in it */
  begin(s: Sim, o: Options) {
    const mine = ++this.token; if (!this.on) this.dress(); this.on = true; this.s = s; this.o = o; this.fight = new Fight(s, o.phase ?? 1); this.first = this.h.hero(); this.team = new Team(s, o.team ?? [this.first, ...([0, 1, 2] as Hero[]).filter(k => k !== this.first)]); this.aim.stop(); this.aimed = false; this.burst = null; this.down = 0; this.pov = this.aside = this.press = 0; this.late = 99; this.view(false); this.muster(); this.quiet(); this.root.hidden = false; this.veil.hidden = false; this.veil.classList.remove('up'); this.veil.textContent = ''; this.go('load'); this.calmK = 0; this.cut = true; this.flakes = 0; this.yell.clear();
    void Promise.all([this.load(), this.score.load()]).then(() => { if (mine !== this.token || !this.on) return; this.master.gentle(false); this.master.beat = null; this.master.aimed = 0; this.smoke.forget(); for (const q of this.stuff) q.visible = true; this.master.u.uGone.value = 0; this.man.says = false; this.man.gesture = null; if (!this.warmed) { this.warmed = true; this.master.update(0, this.fight, 3, V(0, 1, 5), 0, false); this.smoke.update(0.016, 3, 1, V(3, 5, 0), 0); this.man.update(0); this.h.warm(this.stuff); } this.man.root.visible = false; this.veilOf.stop(); this.veil.classList.add('up'); if (o.intro) { this.go('wake'); document.documentElement.classList.add('scene'); this.skip.hidden = false; this.score.play('intro', 'phase-1'); this.score.one('smoke-puff', 0.6, 0.7); } else { this.begin2(); if (o.phase === 2) this.score.play('phase-2'); else this.score.play('phase-1'); } }).catch(e => { console.error(e); this.veil.textContent = 'He could not be loaded. Go back to the title and try again.'; });
  }
  /** take everything down: the station and its music come back */
  end() { if (!this.on) return; this.on = false; this.aim.stop(); this.view(false); this.pov = this.aside = 0; if (this.lamp) this.lamp.visible = false; if (this.h.hero() !== this.first) this.h.use(this.first); this.token++; this.score.stop(); this.quiet(); this.root.hidden = true; if (this.arena) for (const q of this.stuff) q.visible = false; this.old.forEach(f => f()); this.old = []; document.documentElement.classList.remove('boss-on', 'scene'); }
  private dress() {
    const { scene: S, stage } = this.h, keep = <T extends object, K extends keyof T>(o: T, k: K, v: T[K]) => { const was = o[k]; o[k] = v; this.old.push(() => { o[k] = was; }); }; document.documentElement.classList.add('boss-on'); keep(S, 'background', new THREE.Color('#0d0610')); keep(S, 'fog', new THREE.FogExp2('#24101c', 0.022)); keep(stage.root, 'visible', false); for (const o of this.h.hide) keep(o, 'visible', false);
    const c = stage.key.shadow.camera; keep(c, 'left', -11); keep(c, 'right', 11); keep(c, 'top', 8.5); keep(c, 'bottom', -4); keep(stage.key.shadow, 'normalBias', 0.04); c.updateProjectionMatrix(); this.old.push(() => c.updateProjectionMatrix()); for (const o of S.children) if (o instanceof THREE.HemisphereLight || o instanceof THREE.PointLight && o !== stage.flashL) keep(o, 'visible', false); keep(stage.key, 'intensity', stage.key.intensity);
  }
  private quiet() { for (const e of [this.talk, this.teach, this.bark, this.card, this.skip, this.veil]) e.hidden = true; document.documentElement.classList.remove('scene'); }
  private go(p: Part) { this.part = p; this.t = 0; this.line = 0; }
  private begin2() { this.quiet(); this.go('fight'); if (this.o.intro) this.h.shout('Station Master'); this.score.one('whistle-warning', 0.8); }
  // ---- words
  private lines(): Line[] { return this.part === 'hello' ? HELLO[this.h.hero()] : this.part === 'last' ? [LAST] : BYE[this.h.hero()]; }
  private speak() { const l = this.lines()[this.line]; if (!l) { this.talk.hidden = true; if (this.part === 'hello') this.begin2(); else if (this.part === 'bye') this.go('punch'); else this.turn(); return; } const [w, text] = l, b = el('box ' + (w === 'h' ? 'k' : this.part === 'hello' ? 'b' : 'b soft')), f = el('face'), p = el('say'); if (w === 'h') f.style.backgroundImage = `url(${this.h.eyes()})`; else if (this.part === 'hello') f.textContent = '駅長'; else { f.style.backgroundImage = `url(${this.photo})`; b.className = 'box k'; b.style.setProperty('--c', VIOLA); this.man.mood = l[2] ?? 'calm'; this.man.gesture = l[3] ?? null; } this.man.says = w === 'b'; const who = el('who'), words = el('words'); nameTag(who, w === 'h' ? NAME[this.h.hero()] : 'Station Master', w === 'h' ? INKED[this.h.hero()] : this.part === 'hello' ? RED : VIOLA); spoken(words, text, w === 'h' ? INKED[this.h.hero()] : this.part === 'hello' ? RED : VIOLA); p.append(who, words); if (w === 'h') b.style.setProperty('--c', INKED[this.h.hero()]); b.append(f, p, el('more', this.h.thumbs ? 'Tap' : 'Space')); this.talk.replaceChildren(b); this.talk.hidden = false; this.t = 0; if (w === 'b' && this.part === 'hello') { this.score.one('smoke-puff', 0.7, 0.9 + this.line * 0.05); this.smoke.gust(0.7); this.master.hit0(); } else this.h.audio.play('ui'); }
  get waiting() { return this.on && !this.talk.hidden; }
  /** whose turn it is to speak: the fighter's number, -1 for anybody else, null while they fight */ get saying(): number | null { return !this.on || !['wake', 'hello', 'bye', 'last', 'turn', 'stamp'].includes(this.part) ? null : this.waiting && this.lines()[this.line]?.[0] === 'h' ? this.h.hero() : -1; }
  tap() { if (!this.waiting || this.t < 0.18) return; this.line++; this.speak(); }
  private shoutOut(t: string, once = '') { if (once) { if (this.yell.has(once)) return; this.yell.add(once); } this.bark.remove(); spoken(this.bark, t, RED); this.bark.hidden = false; this.root.prepend(this.bark); this.barkT = 1.9; }
  private advice(t: string) { this.teach.replaceChildren(el('tip', t)); this.teach.hidden = false; this.tipT = 5.5; }
  /** he can still be the train, now that he means to: the player steps back, and he shows them */
  private turn() { const d = this.s.p[0].x < this.s.p[1].x ? -1 : 1; this.go('turn'); this.man.place(this.s.p[1].x / 100, 0, d); this.man.says = false; this.man.mood = 'smirk'; this.man.gesture = 'cap'; this.master.beat = null; this.smoke.forget(); }
  private stamp() {
    this.go('stamp'); this.quiet(); document.documentElement.classList.add('scene'); const page = el('page'), h = document.createElement('h2'), p = document.createElement('p'), sl = el('slots'), go = el('go'); h.textContent = 'Underworld Passport'; p.textContent = 'Circle 1, Limbo. Passed.'; '一二三四五六七八九'.split('').forEach((k, i) => { const e = document.createElement('i'); e.textContent = k; if (!i) e.className = 'got'; sl.append(e); }); for (const [t, f] of this.o.after ?? [['Continue', () => { const w = this.o.win; this.end(); w(); }] as [string, () => void]]) { const b = document.createElement('button'); b.textContent = t; b.addEventListener('click', e => { e.stopPropagation(); this.h.audio.play('ui'); f(); }); go.append(b); } page.append(h, p, sl, go); this.card.replaceChildren(page); this.card.hidden = false; setTimeout(() => { if (this.on) { this.score.one('metal-clank', 0.8, 0.8); this.h.audio.play('heavy'); } }, 1000);
  }
  // ---- every sixtieth of a second
  /** what the player presses, or nothing while a scene plays */
  before(bits: number) {
    const hit = bits & ~this.prev & 0xf0; this.prev = bits; if (hit && this.waiting) this.tap(); if (this.part !== 'fight' || this.aim.on) return 0;
    if (this.inPov) { // down on the track there is only one thing to do: get off it, to either side
      const was = this.held; this.held = bits; const n = bits & ~was; if (n & (IN.L | IN.R | IN.D | IN.U)) this.jump(n & IN.L ? IN.L : IN.R); if (this.press && ++this.pressT > 14) this.press = 0; return this.press && this.late > SLIDE + 14 && this.pressT % 2 ? IN.D : 0;
    } this.held = bits;
    if (!this.burst) return bits; // the Ultimate he just aimed goes off by itself, and so does its second half
    const p = this.s.p[0], b = this.burst; b.t++; if (p.sr > 0 && b.t > 24) return b.t % 2 ? IN.s : 0; return b.t < 3 ? b.t % 2 ? IN.s : 0 : b.t < 40 ? 0 : bits;
  }
  private held = 0;
  /** a push to one side while he charges. Too early is as bad as too late: the next slide has to wait for this one */
  private jump(bit: number) { if (!this.inPov || this.press || this.late <= SLIDE + 14) return; this.press = bit; this.pressT = 0; }
  private view(on: boolean) { if (on === this.inPov) { this.rails.hidden = !on; return; } this.inPov = on; this.rails.hidden = !on; this.press = 0; document.documentElement.classList.toggle('charging', on); if (on) { this.now.hidden = true; this.hint.textContent = this.h.thumbs ? 'Slide off the track!' : 'Left or right: slide off the track'; } }
  /** the train is coming: look down the track from behind the fighter until it has gone by, or hit */
  private track() {
    const f = this.fight, p = this.s.p[0], b = this.s.p[1], on = this.part === 'fight' && p.hp > 0 && f.act === 'charge' && !(f.struck && this.s.stop <= 0) && (b.x - p.x) * f.dir < 30; if (f.slid === 0 && this.press) { this.lr = this.press === IN.L ? -1 : 1; this.press = 0; } this.late = f.slid; if (on !== this.inPov) { if (!on) this.cut = true; this.view(on); }
    if (!on) return; if (p.st === 'idle' || p.st === 'walk') p.face = -f.dir as 1 | -1; const eta = f.eta, near = eta >= 0 && eta < 34 && this.late > SLIDE; if (near === this.now.hidden) { this.now.hidden = !near; this.rails.classList.toggle('go', near); if (near) this.score.one('whistle-warning', 0.8, 1.35); }
  }
  /** how fast the fight runs: it crawls while somebody takes aim */ get rate() { return this.aim.rate; }
  // ---- the team
  /** the three buttons with the fighters' faces */
  private muster() { this.crew.hidden = this.team.list.length < 2; this.crew.replaceChildren(...this.team.list.map((m, k) => { const b = document.createElement('button'), f = el('pic'), l = el('life'), n = document.createElement('kbd'); b.className = 'h' + m.h; b.setAttribute('aria-label', `Switch to ${NAME[m.h]}`); f.style.backgroundImage = `url(${this.h.eyes(m.h)})`; l.append(document.createElement('b')); n.textContent = String(k + 1); b.append(f, l, n); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.swap(k); }); return b; })); this.faces(); }
  private faces() { this.team.list.forEach((m, k) => { const b = this.crew.children[k] as HTMLElement, v = String(Math.round(Math.max(0, m.hp) / TEAM_HP * 50) / 50); b.classList.toggle('on', k === this.team.who); b.classList.toggle('ko', m.hp <= 0); b.classList.toggle('ult', m.ucd <= 0); if (b.dataset.v !== v) { b.dataset.v = v; b.querySelector<HTMLElement>('.life b')!.style.transform = `scaleX(${v})`; } }); }
  /** the number keys and the face buttons */
  swap(k: number) { if (this.part !== 'fight' || this.aim.on || this.burst || !this.flushed(() => this.team.swap(k))) return; this.faces(); this.shoutOut('One at a TIME!', 'swap'); }
  /** whatever a step adds to the duel is shown at once, like any other blow */
  private flushed<T>(f: () => T) { const n = this.s.ev.length, p = this.s.p[0], r = f(); if (this.s.p[0] !== p) this.h.use(this.s.p[0].hero as Hero); for (const e of this.s.ev.slice(n)) this.h.event(e); return r; }
  // ---- taking aim
  /** he has overheated, the Ultimate is ready, and both feet are on the ground: now */
  private sight() {
    const f = this.fight, p = this.s.p[0], b = this.s.p[1]; if (f.act !== 'hot') { this.aimed = false; return; } if (this.aimed || f.t < 50 || f.t > 220 || p.ucd > 0 || p.hp <= 0 || !(p.st === 'idle' || p.st === 'walk') || p.y > 0) return;
    this.aimed = true; const dir = (b.x >= p.x ? 1 : -1) as 1 | -1, spots = (): Spot[] => [{ at: this.master.at('chest', 0, 2.02, 1.12), size: 0.8, worth: 1 }, { at: this.master.at('chest', 0, 0.86, 1.12), size: 1.15, worth: 0.6 }]; this.teach.hidden = this.bark.hidden = true; this.barkT = this.tipT = 0;
    this.aim.start({ x: p.x / 100, dir, spots, look: () => this.master.at('chest', 0, 1.35, 0), tall: 5.6, seconds: 4.5, papers: [KAOUMA, NISHOTO, CECILIA][this.h.hero()], done: (score, at) => { const q = this.s.p[0]; q.face = dir; q.ucd = 0; this.fight.aimed(score); this.burst = { t: 0, score, at }; } });
  }
  /** the shot that was aimed: follow it until it lands */
  private follow() {
    const u = this.burst, s = this.s; if (!u) return; if (this.h.hero() === 1 && u.t >= 66) { this.h.shot(u.at); this.flushed(() => smite(s, 0, 1, 'mAim', s.p[0].face)); this.bang(); return; } if (u.t > 260 || s.p[0].hp <= 0) this.burst = null;
  }
  private bang() { const u = this.burst; if (!u) return; this.burst = null; const at = u.score > 0 ? u.at : this.master.at('chest', 0, 0.9, 1.1); this.h.brush.burst(at.x, at.y, u.score > 0 ? INKS.gold : INKS.bone, 2 + 2.4 * u.score, 0.5); this.master.hit(true); this.h.shake(0.14 + 0.16 * u.score); if (u.score > 0) { this.h.shout(u.score > 0.85 ? 'Bullseye!' : 'Good shot!'); this.score.one('metal-clank', 0.9, 1.3); } }
  /** after the duel has moved. frozen: the picture was standing still on a blow */
  after(frozen: boolean) {
    this.t += 1 / 60; const f = this.fight, s = this.s, p = s.p[0], b = s.p[1]; if (this.part !== 'fight' && this.part !== 'free' && this.part !== 'bye' && this.part !== 'punch' && this.part !== 'last' && this.part !== 'turn' && this.part !== 'stamp' && this.part !== 'lost') { b.inv = 2; if (this.part === 'wake' && this.t > 7.2) { this.skip.hidden = true; this.go('hello'); this.speak(); } return; }
    const was = f.act; if (this.part === 'fight') { this.team.tick(); if (s.f % 6 === 0) this.faces(); } this.flushed(() => f.step(frozen)); this.track(); this.sight(); this.follow(); if (f.now && !frozen && this.part === 'fight' && p.hp > 0) this.h.cue(this.master.at('chest', 0, 1.7, 1.2), 1.7); for (const n of f.notes) { this.note(n.say, n.x / 100); if (n.tip) this.advice(n.tip); } if (was !== 'reel' && f.act === 'reel') { this.score.one('metal-clank', 1, 0.8); this.shoutOut('My punch!', 'reel'); }
    if (this.tipT > 0 && (this.tipT -= 1 / 60) <= 0) this.teach.hidden = true; if (this.barkT > 0 && (this.barkT -= 1 / 60) <= 0) this.bark.hidden = true;
    if (this.part === 'fight' && p.hp <= 0 && (this.down += 1 / 60) > 1.1 && this.flushed(() => this.team.relief())) { this.down = 0; this.faces(); this.shoutOut(this.team.lost > 1 ? 'Two down! Is there a THIRD?!' : 'Ticket cancelled! NEXT!'); return; } if (this.part === 'fight' && p.hp <= 0 && this.team.lost >= this.team.list.length && this.down > 0.4) { this.go('lost'); this.teach.hidden = true; this.shoutOut('And STAY off the tracks!'); } if (this.part === 'lost' && this.t > 2.9) { const o = this.o, ph = f.phase; this.end(); o.lose(ph); return; }
    const now = (at: number) => this.t > at && this.t - 1 / 60 <= at, V_ = this.veilOf;
    if (this.part === 'free') { // the smoke takes the engine apart, and a man is left standing in it
      if (now(0.95)) { V_.play(V(b.x / 100, 0, 0), 5.4, 2.9); this.score.one('steam-burst', 1, 0.7); this.score.one('smoke-puff', 1, 0.6); this.h.shake(0.14); } if (now(1.9)) this.score.one('whistle-warning', 0.5, 0.55); if (now(0.95 + BEAT.gone - 0.4)) { this.man.place(b.x / 100, 0, p.x < b.x ? -1 : 1); this.man.mood = 'calm'; this.man.gesture = 'hands'; this.man.says = false; } if (now(5.5)) this.man.gesture = null;
      if (now(0.95 + BEAT.burst)) { this.h.audio.play('free'); this.score.one('smoke-puff', 1, 1.1); this.h.flash(0.35); this.h.brush.burst(b.x / 100, 1.2, INKS.gold, 2.6, 0.5); } if (this.t > 6.4) { const d = p.x < b.x ? -1 : 1; b.x = Math.max(-420, Math.min(420, b.x)); p.x = b.x + d * 385; p.vx = 0; p.face = -d as 1 | -1; p.y = 0; this.man.place(p.x / 100 - d * 1.75, 0, d as 1 | -1); this.smoke.forget(); this.go('bye'); this.speak(); } }
    if (this.part === 'punch') { this.man.says = false; this.man.mood = this.t < 1.3 ? 'smirk' : 'focus'; this.man.gesture = this.t < 1.3 ? 'cap' : 'punch'; if (now(2.3)) { const q = this.man.hand('R'); this.score.one('metal-clank', 1, 1.2); this.h.audio.play('parry'); this.h.brush.burst(q.x, q.y, INKS.gold, 1.1, 0.4); } if (this.t > 3.1) { this.go('last'); this.speak(); } } if (this.man.tool) this.man.tool.visible = this.part === 'punch';
    if (this.part === 'turn') { if (now(0.5)) { V_.play(V(this.man.x, 0, 0), 5.4, 2.3, true); this.score.one('whistle-warning', 0.6, 0.8); this.score.one('smoke-puff', 1, 0.7); } if (now(0.5 + BEAT.burst)) { this.score.one('steam-burst', 0.9, 0.9); this.h.shake(0.16); } if (this.t > 4.9) this.stamp(); }
  }
  /** what happened in the duel */
  event(e: Ev) { if (e.type === 'hit' && e.who === 0 && this.burst && e.move !== 'S1' && e.move !== 'mAim') this.bang(); if (e.type === 'hit' && e.who === 0) this.master.hit((e.power ?? 1) > 1 || e.kind === 'heavy' || e.kind === 'sin'); }
  private note(n: Say, x: number) {
    const { brush: B, audio: A } = this.h, q = this.score;
    switch (n) {
      case 'warn': q.one('whistle-warning', 0.45, 1.15); break;
      case 'lever': q.one('metal-clank', 0.8, 0.7); q.one('whistle-warning', 0.55, 0.9); break;
      case 'slam': q.one('metal-clank', 1); A.play('shock'); B.burst(x, 0.5, INKS.gold, 2.6, 0.36); B.wall(x, INKS.badge, 0.4, 2.2, 1.3, 0.5); B.dust(x, INKS.bone, 2.6, 0.7); this.h.shake(0.24); break;
      case 'behind': q.one('whistle-warning', 0.5, 1.35); this.shoutOut('Behind me, huh?!', 'behind'); break;
      case 'sweep': q.one('metal-clank', 0.9, 0.85); A.play('whoosh', 1.6); B.crescent(x, 1.1, INKS.gold, 3.6, x > this.s.p[1].x / 100 ? 1 : -1, 0.2, 0.4); B.dust(x, INKS.bone, 2.2, 0.6); this.h.shake(0.16); break;
      case 'gulp': q.one('smoke-puff', 0.9, 0.55); this.smoke.gust(0.2); break;
      case 'snap': q.one('metal-clank', 1, 0.6); A.play('heavy'); B.burst(x, 1.5, INKS.badge, 2.4, 0.3); B.dust(x, INKS.bone, 2, 0.6); this.h.shake(0.2); break;
      case 'wind': q.one('rail-clatter', 0.6, 0.7); q.one('whistle-warning', 0.5, 0.8); this.shoutOut('Mind the DOORS!', 'wind'); break;
      case 'whirl': q.one('steam-burst', 0.7, 1.3); A.play('shock'); for (const d of [-1, 1] as const) { B.crescent(x + d * 1.4, 1.0, INKS.gold, 3.6, d, 0.1, 0.45); B.dust(x + d * 2.6, INKS.bone, 2.4, 0.7); } this.smoke.gust(0.8); this.h.shake(0.2); break;
      case 'slip': q.one('smoke-puff', 1, 0.8); this.smoke.gust(1.2); B.dust(x, INKS.bone, 2.8, 0.8); this.shoutOut('Coming THROUGH!', 'slip'); break;
      case 'burst': q.one('steam-burst', 0.75, 0.9 + Math.random() * 0.2); this.h.shake(0.08); break;
      case 'rush': q.one('rail-clatter', 1); q.one('whistle-warning', 0.5, 0.7); this.h.shake(0.2); break;
      case 'land': A.play('splat'); this.h.shake(0.09); break;
      case 'back': A.play('parry'); B.burst(x, 1, INKS.jade, 2, 0.35); this.shoutOut('Hey! That’s lost property!', 'back'); break;
      case 'home': A.play('heavy'); q.one('metal-clank', 0.8); B.burst(x, 1.6, INKS.jade, 3, 0.4); this.master.hit(true); this.h.shake(0.2); break;
      case 'dodge': A.play('full'); this.h.shout('Dodged!'); break;
      case 'shift': this.score.play('to-phase-2', 'phase-2'); q.one('brake-screech', 0.7, 0.8); this.shoutOut('That’s IT! I’ll run you over MYSELF!'); this.teach.hidden = true; this.smoke.gust(1.5); this.team.mend(150); this.faces(); break;
      case 'line': q.one('whistle-warning', 0.9, 0.8); break;
      case 'go': q.one('rail-clatter', 0.9, 1.1); this.smoke.gust(1); this.shoutOut('ALL ABOARD!', 'go'); break;
      case 'hot': q.one('brake-screech', 0.8); q.one('steam-burst', 0.9, 0.7); this.smoke.gust(1.4); this.shoutOut('Hot! Hot hot hot HOT!'); this.h.shake(0.16); break;
      case 'cool': q.one('smoke-puff', 0.8, 0.8); this.shoutOut('...Okay. Where was I?', 'cool'); break;
      case 'dark': q.one('smoke-puff', 1, 0.6); this.smoke.gust(1.5); this.shoutOut('Lights out!'); break;
      case 'two': this.shoutOut('Running late! Everything at once!', 'two'); break;
      case 'free': this.go('free'); this.quiet(); this.h.game.querySelectorAll('#cut,#say,#call,#hits').forEach(e => e.replaceChildren()); document.documentElement.classList.add('scene'); this.score.play('ride-home'); A.play('heavy'); q.one('steam-burst', 1, 0.6); this.h.flash(0.7); this.h.shake(0.3); B.wall(x, INKS.gold, 0.6, 3.6, 4, 1.2); B.burst(x, 2.4, INKS.gold, 6, 0.7); this.smoke.gust(1.6); break;
    }
  }
  // ---- the picture
  /** x: where he is and where the player is, smoothed, in metres */
  draw(dt: number, me: number, him: number, frozen: boolean) {
    this.crew.hidden = this.part !== 'fight' || this.team.list.length < 2; if (this.part === 'load') return; this.aim.update(dt / this.rate); this.master.aimed = this.aim.on ? 1 : 0; const f = this.fight, slow = frozen ? dt * 0.15 : dt, wake = this.part === 'wake', asleep = wake ? 1 - ease((this.t - 2.7) / 1.1) : 0, lit = wake ? ease((this.t - 2.2) / 4) : 1, freed = f.act === 'freed', dark = Math.max(f.dark, wake ? 0.85 * (1 - lit) : 0, 0.42 * this.pov);
    this.pov += ((this.inPov ? 1 : 0) - this.pov) * (1 - Math.exp(-dt * (this.inPov ? 7 : 4))); this.master.rail = this.pov; this.smoke.mesh.position.z = 0.75 * this.pov; const out = this.late < SLIDE + 8 && f.act === 'charge' ? this.lr * -f.dir * 3.4 : 0; this.aside += (out - this.aside) * (1 - Math.exp(-slow * (out ? 15 : 5)));
    this.calmK += ((freed && f.t > 70 ? 1 : 0) - this.calmK) * (1 - Math.exp(-dt * 1.6)); if (freed && f.t > 78 && this.master.u.uCalm.value < 1) { this.master.gentle(true); this.h.flash(0.55); this.h.audio.play('free'); }
    const eye = V(me, 1.3, 0.6); if (wake || this.waiting) eye.lerp(this.h.cam.position, 0.35); if (this.aim.on) eye.copy(this.h.cam.position); this.master.u.uDim.value = dark * 0.9; this.master.update(this.aim.on ? dt / this.rate * 0.4 : slow, f, him, eye, asleep, frozen); this.people(slow); const side = Math.sign(this.master.group.scale.x), hot = f.act === 'hot' || f.act === 'shift' ? 0.8 : f.act === 'charge' ? 0.4 : 0, su = this.smoke.mesh.material.uniforms; su.calm.value = this.calmK; su.dim.value = dark; su.heat.value += (hot - su.heat.value) * 0.08; su.thin.value = 0.28 * this.calmK; this.smoke.update(slow, him, side, this.master.at('cap', 0, 1.35, 0), -f.spin);
    this.arena.update(slow, f, dark, lit, this.calmK, this.h.cam); this.score.levels(this.s.cine > 0 ? 0.08 : 1); const go = f.act === 'charge' && f.t > 40, lane = f.hz.some(h => h.kind === 'lane'), alive = this.part === 'fight'; this.score.hum('chugging', !alive ? 0 : go ? 0.75 : f.act === 'back' ? 0.4 : 0.16, go ? 1.7 : f.phase === 2 ? 1.25 : 0.9); this.score.hum('rail-hum', alive && lane ? 0.7 : 0); this.score.hum('engine-rumble', wake || alive && f.act === 'hot' ? 0.5 : go ? 0.6 : 0);
    this.h.stage.key.intensity = (1.9 * (1 - 0.72 * dark)) * (0.3 + 0.7 * lit); this.h.stage.key.color.set('#ffd2a8').lerp(new THREE.Color('#e8f4ff'), this.calmK);
    this.puffs(slow, him, side); { const l = this.lamp, near = Math.max(0, 1 - Math.abs(him - me) / 15); l.visible = this.pov > 0.03 && f.act === 'charge'; if (l.visible) { l.position.copy(this.master.at('chest', 0, 2.02, 1.35)); l.scale.setScalar(3.2 + 3.4 * near + 0.25 * Math.sin(f.t * 0.9)); l.material.opacity = this.pov * (0.30 + 0.14 * near); } }
  }
  /** the engine burns away and the man is there, or the other way round */
  private people(dt: number) { const R = this.veilOf, m = this.man, after = this.part === 'bye' || this.part === 'punch' || this.part === 'last', back = this.part === 'turn', gone = after ? 1 : this.part === 'free' ? R.gone : back ? (R.t < 0 ? 1 : 1 - R.gone) : 0; R.update(dt); this.master.u.uGone.value = gone; this.master.group.visible = gone < 1; this.smoke.mesh.visible = gone < 0.4; m.root.visible = after || (this.part === 'free' && R.human) || (back && R.t < BEAT.shut); if (m.root.visible) m.update(dt); }
  /** small puffs in time with his wheels */
  private puffs(dt: number, him: number, side: number) { const go = this.fight.act === 'charge' && this.fight.t > 50; this.flakes -= dt; if (this.flakes < 0) { this.flakes = go ? 0.09 : 0.9; if (go) { this.h.brush.dust(him - this.fight.dir * 1.2, INKS.bone, 1.5, 0.45); this.h.shake(0.06); } } void side; }
  /** where the camera stands. It has the whole of him in the picture and the player too. null: let the game's own close-up have it */
  camera(dt: number, me: number, him: number): { pos: THREE.Vector3; look: THREE.Vector3; fov: number } {
    const sight = this.aim.camera(); if (sight) { this.cut = true; return sight; }
    if (this.inPov) { // low and close behind the shoulder, and off the track with the fighter
      const f = this.fight, d = -f.dir, near = Math.max(0, 1 - Math.abs(him - me) / 9), a = this.aside, k = 1 - Math.exp(-dt * 7); this.shoulder += ((Math.abs(a) > 0.4 ? Math.sign(a) : d) - this.shoulder) * k; const pos = V(me - d * (3.3 + 0.5 * near), 1.72, a * 0.86 + this.shoulder * 0.95), look = V(me + d * 7, 1.95 + 0.25 * near, a * 0.3 + this.shoulder * 0.15), e = this.cut ? 1 : 1 - Math.exp(-dt * 6.5);
      this.cut = false; this.cp.lerp(pos, e); this.cl.lerp(look, e); this.cf += (43 + 9 * near - this.cf) * e; return { pos: this.cp, look: this.cl, fov: this.cf }; }
    const wide = Math.max(1, 1.75 / this.h.cam.aspect), f = this.fight, go = f.act === 'charge' || f.act === 'back', side = him >= me ? 1 : -1, l = Math.min(me - 1.3, him - 3.1), r = Math.max(me + 1.3, him + 3.1), w = r - l, mid = Math.max(-4.3, Math.min(4.3, (l + r) / 2)); let d = Math.max(15.6, Math.min(20.5, w * 1.02 + 2.2)) * Math.max(1, wide * 0.98), pos = V(mid * 0.94 + side * -0.7, 3.0, d), look = V(mid, 2.02, 0), fov = 28, k = go ? 3 : 4.2;
    if (this.h.thumbs) look.y -= 0.15;
    switch (this.part) {
      case 'load': case 'wake': { const u = ease(this.t / 3.4), v = ease((this.t - 3.4) / 3.4); pos = V(him - 1.6, 2.7, 5.4).lerp(V(him - 1.9, 2.4, 6.4), u).lerp(V(mid - 0.6, 1.3, 11.6 * wide), v); look = V(him - 0.3, 3.3, 0).lerp(V(him - 0.3, 3.1, 0), u).lerp(V(mid, 2.35, 0), v); fov = 34; k = 99; break; }
      case 'hello': { const h = this.lines()[this.line]?.[0] === 'h'; if (h) { pos = V(me + 1.5, 1.45, 3.3 * wide); look = V(me + 0.25, 1.15, 0); } else { pos = V(him - 1.9, 1.7, 9.6 * wide); look = V(him - 0.35, 2.05, 0); } fov = 34; k = 99; break; }
      case 'free': { const u = ease(this.t / 4), n = this.veilOf.t < 0 ? 0 : this.veilOf.near; pos = V(him - 1.6 * side, 2.2, 10.6 * wide - u * 1.4).lerp(V(him - 0.9 * side, 1.5, 4.1 * wide), n); look = V(him, 2.6, 0).lerp(V(him, 1.05, 0), n); fov = 32; k = n > 0 ? 9 : 2.6; break; }
      case 'turn': { const n = this.veilOf.t < 0 ? 0 : ease((this.veilOf.t - 0.3) / 2); pos = V(him - 1.8 * side, 1.7, 5.4 * wide).lerp(V((him * 1.3 + me) / 2.3 - 0.8 * side, 1.7, 11 * wide), n); look = V(him - 0.5 * side, 1.25, 0).lerp(V((him * 1.3 + me) / 2.3, 2.2, 0), n); fov = 32; k = this.t < 0.05 ? 99 : 9; break; }
      case 'punch': case 'last': case 'bye': { const x = this.man.x, h = this.part === 'bye' && this.lines()[this.line]?.[0] === 'h', two = this.part === 'punch', mid = (x + me) / 2; if (h) { pos = V(me + 1.4 * side, 1.45, 3.4 * wide); look = V(me + 0.25 * side, 1.15, 0); } else if (two) { pos = V(mid - 0.6 * side, 1.5, 4.3 * wide); look = V(mid, 1.05, 0); } else { pos = V(x - 1.3 * side, 1.5, 3.3 * wide); look = V(x - 0.2 * side, 1.15, 0); } fov = 32; k = this.t < 0.05 || !two ? 99 : 3; break; }
      case 'stamp': pos = V((him * 1.3 + me) / 2.3 - 0.8 * side, 1.9, 11 * wide); look = V((him * 1.3 + me) / 2.3, 2.1, 0); k = 3; fov = 32; break;
    }
    const e = this.cut ? 1 : 1 - Math.exp(-dt * k); this.cut = false; this.cp.lerp(pos, e); this.cl.lerp(look, e); this.cf += (fov - this.cf) * e; return { pos: this.cp, look: this.cl, fov: this.cf };
  }
  get where() { return [this.part, this.t.toFixed(1), this.fight?.act, this.fight?.phase, this.fight?.hz.map(h => h.kind).join('+')].join(' '); }
}
