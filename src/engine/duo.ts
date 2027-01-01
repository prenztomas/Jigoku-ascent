// C3. Two fighters at once: a friend who fights beside the player. He has a small fight of his own against copies of the same enemies, and whatever he does to a copy is done to the real one. So the duel itself never has to know about him.
import { create, IN, MOVES_OF, step, type Ev, type Fighter, type Sim } from './sim';
/** how close each of them wants to be before they swing, in centimetres */
const REACH: Record<number, number> = { 0: 104, 1: 104, 2: 330, 5: 124, 6: 310, 9: 134 };
/** his blows count for this much, and so do the ones he takes. Lying down: frames until he is back, and with how much */
export const MATE = { deals: 0.5, takes: 0.55, out: 480, back: 0.4 };
const live = (p: Fighter) => !p.out && p.hp > 0;
export class Duo {
  /** what he did this frame */ ev: Ev[] = []; /** frames he has been lying there */ down = 0; /** frames the player's wish for his blessing still counts */ asked = 0; /** what last hit him */ sore: Ev['kind'] = 'light';
  private s: Sim; private hit: boolean[] = []; private was: number[] = []; private cool = 50; private goal = 0; private left = 0; private tap = false; private seed = 77; private dodged = -1; private n = 0;
  constructor(main: Sim, public me: Fighter) { this.s = create(me.hero); this.s.shots = []; const p = main.p[0]; me.x = Math.max(-main.edge + 60, Math.min(main.edge - 60, p.x - p.face * 120)); me.face = p.face; }
  private r() { this.seed = this.seed * 16807 % 2147483647; return this.seed / 2147483647; }
  get shots() { return this.s.shots; } /** he can take over */ get ready() { return this.me.hp > 0 && this.me.st !== 'down'; }
  /** the player takes his place, and he takes the player's */
  trade(main: Sim) { const a = main.p[0], b = this.me; b.prev = a.prev; b.buf = b.bufT = 0; b.inv = Math.max(b.inv, 14); a.buf = a.bufT = 0; main.p[0] = b; this.me = a; for (const p of main.p) if (p.lure) p.lure = undefined; this.down = 0; this.cool = 40; this.left = 0; }
  /** one sixtieth of a second, right after the real fight has moved */
  tick(main: Sim) {
    this.ev = []; const me = this.me, s = this.s; if (main.ride || main.cine > 0 || main.stop > 0) return; this.n++;
    if (me.hp <= 0) { this.down++; if (this.down > MATE.out) { this.down = 0; me.hp = Math.round(me.max * MATE.back); me.grey = 0; me.st = 'getup'; me.t = 0; me.stun = 22; this.ev.push({ f: main.f, type: 'heal', who: 0, x: me.x, y: 120 }); return; } }
    s.edge = main.edge; s.open = main.open; s.f = main.f - 1; s.stop = s.cine = 0; s.ride = null; const hp: number[] = [];
    s.p = [me, ...main.p.slice(1).map((m, i) => { const j = i + 1, c: Fighter = { ...m, crops: [], lure: undefined }; if (m.st !== 'move' || m.t < (this.was[j] ?? 0)) this.hit[j] = false; this.was[j] = m.t; if (this.hit[j]) c.done = 99; hp[j] = m.hp; return c; })] as Sim['p'];
    const g = this.pick(main); s.aim = g || s.aim; if (!s.p[s.aim]) s.aim = 1; const had = me.hp; step(s, [me.hp > 0 ? this.think(main, g) : 0, 0, 0, 0, 0]); s.shots = s.shots.filter(q => q.own === 0);
    for (const e of s.ev) {
      if (e.who === 0 && (e.type === 'hit' || e.type === 'block') && e.to) { const m = main.p[e.to], c = s.p[e.to], d = Math.max(0, hp[e.to] - c.hp); hp[e.to] = c.hp; const { st, t, stun, vx, vy, y, face, juggle, splatted, held, guard } = c; Object.assign(m, { st, t, stun, vx, vy, y, face, juggle, splatted, held, guard }); m.hp = Math.max(1, m.hp - Math.round(d * MATE.deals)); if (m.hp > 1 || c.hp > 0) { /* the last blow is always the player's */ } this.ev.push({ ...e, dmg: Math.round(d * MATE.deals) }); }
      else if (e.who > 0 && e.to === 0 && (e.type === 'hit' || e.type === 'block')) { this.hit[e.who] = true; if (e.type === 'hit') this.sore = e.kind; this.ev.push(e); }
      else if (e.who === 0 && e.type !== 'ko' && e.type !== 'whiff') this.ev.push(e);
    }
    if (me.hp < had && me.hp > 0) me.hp = Math.min(me.max, me.hp + Math.round((had - me.hp) * (1 - MATE.takes))); s.stop = 0;
    // each enemy goes for whoever is nearer, and stays with that one through a blow
    for (let j = 1; j < main.p.length; j++) { const m = main.p[j]; if (m.st !== 'idle' && m.st !== 'walk' || this.n % 40 !== j * 7) continue; const a = Math.abs(m.x - me.x), b = Math.abs(m.x - main.p[0].x); m.lure = this.ready && a + (m.lure ? -30 : 50) < b ? me : undefined; } if (!this.ready) for (const m of main.p) if (m.lure === me) m.lure = undefined;
  }
  /** somebody the player isn't busy with */
  private pick(main: Sim): number { const at = (j: number) => { const m = main.p[j]; return Math.abs(m.x - this.me.x) + (j === main.aim ? 170 : 0) + (j === this.goal ? -60 : 0) + (m.hp <= 1 ? 600 : 0) + (m.inv > 1 ? 120 : 0); }; let best = 0; main.p.forEach((m, j) => { if (j && live(m) && (!best || at(j) < at(best))) best = j; }); return this.goal = best; }
  private think(main: Sim, g: number): number {
    const p = this.me; this.tap = !this.tap; if (this.cool > 0) this.cool--; const me = main.p[0]; if (this.asked > 0) { this.asked--; if (p.hero !== 9 || p.gcd > 0) this.asked = 0; else return (p.st === 'idle' || p.st === 'walk') && this.tap ? IN.h : 0; }
    if (!g) { const d = me.x - me.face * 130 - p.x; return Math.abs(d) > 60 ? d > 0 ? IN.R : IN.L : 0; } const m = main.p[g], d = Math.abs(m.x - p.x), toward = m.x > p.x ? IN.R : IN.L, away = toward === IN.R ? IN.L : IN.R, far = REACH[p.hero] ?? 104, busy = (m.st === 'hit' || m.st === 'air') && g === main.aim && me.combo > 0 || m.hp <= 1;
    if (p.st === 'move') { if (MOVES_OF(p.mv) === 'L' && this.left > 0 && p.done > 0 && this.tap) { this.left--; return this.left === 0 && p.cd <= 0 && this.r() < 0.5 ? IN.b : IN.a; } return 0; }
    if (p.st !== 'idle' && p.st !== 'walk') return 0;
    for (let j = 1; j < main.p.length; j++) { const e = main.p[j]; if (!live(e) || e.st !== 'move' || e.lure !== p || Math.abs(e.x - p.x) > 190) continue; const id = j * 1000 + (e.t < 30 ? 0 : 1); if (e.t > 32 && e.t < 40 && this.dodged !== id) { this.dodged = id; if (this.r() < 0.6) return IN.D; } } if (this.n % 90 === 0) this.dodged = -1;
    if (busy) return d < 150 ? away : d > 230 ? toward : 0; if (d > far) return toward; if (far > 200 && d < 120 && this.cool > 0) return away;
    if (this.cool <= 0 && this.tap && m.inv <= 1 && m.st !== 'down' && m.st !== 'getup') { this.cool = 46 + this.r() * 50; this.left = 1 + Math.floor(this.r() * 3); return IN.a; } return 0;
  }
}
