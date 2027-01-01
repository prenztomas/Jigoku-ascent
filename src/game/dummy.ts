// What the straw warden does. It only presses buttons, exactly like a player would.
import { IN, type Sim } from '../engine/sim';
import { MOVES } from '../engine/moves';
export type Mode = 'stand' | 'guard' | 'after' | 'fight';
export class Dummy {
  private plan = 0; private hold = 0; private seed = 99; private hurt = 0; private n = 0;
  private r() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  think(s: Sim, mode: Mode): number {
    const me = s.p[1], you = s.p[0], away = me.x >= you.x ? IN.R : IN.L, toward = away === IN.R ? IN.L : IN.R, gap = Math.abs(me.x - you.x), threat = you.st === 'move' && (gap < 260 || MOVES[you.mv].hits.some(h => h.gun && gap < 470 || h.beam)) && you.t <= MOVES[you.mv].total - 6 || you.st === 'jump' && gap < 200 || s.shots.some(q => q.own === 0);
    this.n++; this.hurt = me.st === 'hit' || me.st === 'air' || me.st === 'getup' || me.st === 'down' ? 45 : Math.max(0, this.hurt - 1);
    if (mode === 'stand') return 0; if (mode === 'guard') return threat ? away : 0; if (mode === 'after') return this.hurt && threat ? away : 0;
    if (threat && you.t === 2) this.hold = this.r() < 0.5 ? 26 : 0; if (this.hold > 0) { this.hold--; return away; }
    if (this.plan > 0) { this.plan--; return gap > 105 ? toward : 0; }
    if (gap > 130) return toward; if (this.n % 6) return 0; const k = this.r();
    if (me.st === 'move') return k < 0.6 ? (MOVES[me.mv].slot === 'H' ? IN.b : IN.a) : 0;
    this.plan = 26 + this.r() * 50 | 0; return k < 0.45 ? IN.a : k < 0.7 ? IN.b : k < 0.85 ? IN.c : IN.D;
  }
}
