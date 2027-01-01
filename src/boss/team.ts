// Three fighters against one boss: one fights, the others wait, and each keeps their own health and cooldowns.
import { mk, type Fighter, type Sim } from '../engine/sim';
import { MOVES, type Hero } from '../engine/moves';
interface Member { h: Hero; hp: number; grey: number; ucd: number; cd: number; reiki: number }
/** a fighter's full health in this fight, a little less than the usual 1000 */ export const TEAM_HP = 900;
const READY = ['idle', 'walk', 'dash', 'bdash', 'move', 'block', 'step', 'parry'];
export class Team {
  who = 0; list: Member[]; private wait = 0; /** everybody who has fallen so far */ get lost() { return this.list.filter(m => m.hp <= 0).length; }
  constructor(private s: Sim, heroes: Hero[]) { const p = s.p[0]; this.list = heroes.map(h => ({ h, hp: TEAM_HP, grey: 0, ucd: p.ucd, cd: 0, reiki: 0 })); this.who = Math.max(0, heroes.indexOf(p.hero as Hero)); p.max = p.hp = TEAM_HP; }
  /** whoever is waiting recovers their skills, but not their health */
  tick() { if (this.wait > 0) this.wait--; this.keep(); this.list.forEach((m, k) => { if (k !== this.who) { if (m.ucd > 0) m.ucd--; if (m.cd > 0) m.cd--; } }); }
  /** can they step in right now? Any time both feet are on the ground, and never in the middle of an Ultimate */
  can(k: number) { const p = this.s.p[0], m = this.list[k]; return !!m && k !== this.who && m.hp > 0 && this.wait <= 0 && p.hp > 0 && p.y <= 0 && p.sr <= 0 && this.s.cine <= 0 && READY.includes(p.st) && !(p.st === 'move' && MOVES[p.mv].slot === 'S'); }
  swap(k: number) { if (!this.can(k)) return false; this.keep(); this.wait = 50; this.put(k); return true; }
  /** the fighter in the ring has fallen: the next one runs in. False when nobody is left */
  relief() { this.keep(); const n = this.list.length; for (let i = 1; i < n; i++) { const k = (this.who + i) % n; if (this.list[k].hp > 0) { this.put(k, 70); return true; } } return false; }
  /** a breather for everyone still standing */
  mend(n: number) { this.keep(); for (const m of this.list) if (m.hp > 0) { m.hp = Math.min(TEAM_HP, m.hp + n); m.grey = 0; } const p = this.s.p[0], m = this.list[this.who]; if (p.hp > 0) { p.hp = m.hp; p.grey = 0; } }
  private keep() { const p = this.s.p[0], m = this.list[this.who]; m.hp = p.hp; m.grey = p.grey; m.ucd = p.ucd; m.cd = p.cd; m.reiki = p.reiki; }
  private put(k: number, safe = 24) { const s = this.s, old = s.p[0], m = this.list[k]; this.who = k; const p: Fighter = { ...mk(old.x, old.face, m.h), max: TEAM_HP, hp: m.hp, grey: m.grey, ucd: m.ucd, cd: m.cd, reiki: m.reiki, inv: safe, prev: old.prev, kaimaren: m.h === 0 }; s.p[0] = p; s.ev.push({ f: s.f, type: 'switch', who: 0, x: old.x, y: 0, dmg: m.h }); }
}
