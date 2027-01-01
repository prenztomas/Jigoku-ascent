// Simulated players against the Station Master: how long it takes, who wins, what hits them. npx tsx tools/test-boss.mts
import { create, step, IN } from '../src/engine/sim';
import { Fight } from '../src/boss/fight';
import { Team } from '../src/boss/team';
const MEND = 150, SOLO = process.argv.includes('solo');
let seed = 3; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const N = 14, rows: string[] = []; let bad = 0;
// aware: share of warnings they answer. react: frames between presses
for (const hero of [0, 1, 2] as const) for (const [name, react, aware] of [['beginner', 30, .35], ['average', 16, .7], ['good', 9, .93], ['masher', 5, 0]] as [string, number, number][]) {
  const secs: number[] = [], p2: number[] = [], from: Record<string, number> = {}; let wins = 0, left = 0; const kinds: Record<string, number> = {};
  for (let run = 0; run < N; run++) {
    const s = create(hero), f = new Fight(s), team = new Team(s, SOLO ? [hero] : [hero, (hero + 1) % 3 as 0, (hero + 2) % 3 as 0]); let gone = 0; let n = 0, last = 0, two = 0, plan = new Map<object, boolean>(), charge = true, stamp = true, act = '', tap = 0, shot = false;
    for (; n < 60 * 480; n++) {
      team.tick(); if (!SOLO && n % 30 === 0 && s.p[0].hp > 0 && R() < (s.p[0].hp < 250 && aware > .5 ? .2 * aware : .012)) { const k = [1, 2].map(i => (team.who + i) % 3).sort((a, b) => aware > .5 ? team.list[b].hp - team.list[a].hp : R() - .5)[0]; team.swap(k); }
      const me = s.p[0], b = s.p[1], d = Math.abs(b.x - me.x) - 208, to = b.x > me.x ? IN.R : IN.L, off = to === IN.R ? IN.L : IN.R; let v = 0; const free = me.st === 'idle' || me.st === 'walk';
      if (f.act !== act || f.t === 1) { act = f.act; charge = R() < aware; stamp = R() < aware; }
      let danger = 0; for (const h of f.hz) { if (h.fly || h.done || h.t > h.warn + 20 || h.mine && h.t > h.warn) continue; if (!plan.has(h)) plan.set(h, R() < aware); if (plan.get(h) && h.t > 14 && Math.abs(me.x - h.x) < (h.kind === 'lane' ? 125 : 85)) danger = me.x >= h.x ? IN.R : IN.L; }
      if (danger) { if (me.x > 800) danger = IN.L; if (me.x < -800) danger = IN.R; if (danger === to && d < 60) danger = off; v = danger; if (aware > .6 && n % 6 < 3 && tap++ < 6) v = 0; }
      else if (f.act === 'stamp' && stamp && f.t > 34 && f.t < 62 && d < 260) v = off;
      else if (f.act === 'sweep' && stamp && f.t > 14 && f.t < 52 && d < 220) v = off;
      else if (f.act === 'chomp' && stamp && f.t > 34 && f.t < 66 && d < 290) v = off;
      else if (f.act === 'whirl' && stamp && f.t > 34 && f.t < 86 && d < 190) v = f.t > 62 && f.t < 67 ? IN.U : off;
      else if (f.act === 'charge' && charge) { const gap = Math.abs(b.x - me.x); v = gap < 330 && f.t > 50 && free ? IN.D : 0; }
      else { const want = me.hero === 2 ? 250 : me.hero === 1 && (run & 1) ? 230 : 62; tap = 0; if (d > want + 20) v = to; else if (n - last >= react) { last = n; const mine = f.hz.find(h => h.mine && !h.fly && h.t > h.warn + 4), k = R(); v = me.ucd <= 0 && k < .5 ? IN.s : me.sr > 0 ? IN.s : (me.cd <= 0 || me.rc > 0) && k < .75 ? IN.b : k < .88 ? IN.a : IN.c; void mine; } }
      if (f.act === 'hot' && f.t > 50 && !shot && me.ucd <= 0 && free) { shot = true; f.aimed(R() < aware ? .8 : 0); v = IN.s; } if (f.act !== 'hot') shot = false; const frozen = s.stop > 0 || s.cine > 0; step(s, [v, 0]); f.step(frozen); for (const e of s.ev) if (e.type === 'hit') { const k = (e.who ? '-' : '+') + e.move; from[k] = (from[k] ?? 0) + e.dmg! / N; if (e.who) kinds[e.move!] = (kinds[e.move!] ?? 0) + 1 / N; }
      if (!two && f.phase === 2) { two = n; team.mend(MEND); } if (!Number.isFinite(me.x + b.x) || Math.abs(me.x) > 861) bad++; if (me.hp <= 0 && ++gone > 66) { gone = 0; if (!team.relief()) break; } if (f.act === 'freed') break;
    }
    if (f.act === 'freed') { wins++; left += team.lost; } secs.push(n / 60); if (two) p2.push(two / 60);
  }
  const med = (a: number[]) => Math.round([...a].sort((x, y) => x - y)[a.length >> 1] ?? 0); rows.push(`${['Kaouma', 'Nishoto', 'Cecilia'][hero].padEnd(8)}${name.padEnd(9)} won ${wins}/${N}  fight ${med(secs)}s  phase 2 at ${med(p2)}s (${p2.length})  fighters lost in a win ${wins ? (left / wins).toFixed(1) : '-'}  hits taken ${Object.entries(kinds).map(([k, v]) => k.slice(1) + ' ' + v.toFixed(1)).join(', ')}`);
}
console.log(rows.join('\n')); if (bad) { console.error(bad, 'frames out of bounds'); process.exit(1); }
