import { create, step, IN, type Sim } from '../src/engine/sim';
import { Free } from '../src/engine/free';
import { MOVES, type Hero } from '../src/engine/moves';
const no = { x: 0, y: 0 };
function run(hero: Hero, bit: number, deg: number, gap: number) {
  const s = create(hero), f = new Free(); f.begin(s, { hx: 12, hz: 9 }); f.place(-gap / 2, 0, gap / 2, 0); const p = s.p[0], o = s.p[1]; p.ucd = 0; o.hp = o.max = 99999;
  const tick = (b: number, sent: any = null) => { const q = f.before(b, no, false, false, sent); step(s, [q, 0]); f.after(); }; tick(0); const id = (p.hero === 0 ? { [IN.b]: 'H1', [IN.c]: 'U1', [IN.s]: 'S1' } : {} as any)[bit] ?? ''; void id;
  const hp = o.hp, me0 = { ...f.me }, foe0 = { ...f.foe }; let mv = '', far = [0, 0], shots = 0; const a = Math.atan2(foe0.z - me0.z, foe0.x - me0.x) + deg * Math.PI / 180;
  const slot = bit === IN.b ? 'H' : bit === IN.c ? 'U' : 'S'; const mvId = ({ 0: '', 1: 'n', 2: 'c', 5: 'a', 6: 'f', 9: 'k' } as any)[hero] + (hero === 1 && slot === 'H' && gap > 1.5 ? 'Hg' : slot + '1');
  tick(bit, { id: mvId, a }); for (let i = 0; i < 200; i++) { tick(0); if (p.st === 'move') mv = p.mv; for (const b of s.shots) if (b.ray) { shots++; const x = b.ray.x + Math.cos(b.ray.a) * b.ray.d / 100, z = b.ray.z + Math.sin(b.ray.a) * b.ray.d / 100; const l = Math.hypot(x - me0.x, z - me0.z); if (l > Math.hypot(...far)) far = [x - me0.x, z - me0.z]; } }
  const mvd = [f.me.x - me0.x, f.me.z - me0.z], d = (v: number[]) => `${Math.hypot(v[0], v[1]).toFixed(1)}m@${((Math.atan2(v[1], v[0]) - a) * 180 / Math.PI).toFixed(0)}`;
  console.log(hero, mv.padEnd(4), `aim ${deg} gap ${gap}`.padEnd(16), 'dmg', String(hp - o.hp).padEnd(4), 'moved', d(mvd), 'shot', shots ? d(far) : '-', 'foe moved', Math.hypot(f.foe.x - foe0.x, f.foe.z - foe0.z).toFixed(2));
}
for (const h of [0, 1, 2, 5, 6, 9] as Hero[]) for (const b of [IN.b, IN.c, ...(h === 0 || h === 2 || h === 5 ? [IN.s] : [])]) for (const [d, g] of [[0, 1.6], [90, 1.6], [180, 3]]) run(h, b, d, g);
