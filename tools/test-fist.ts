// Does the second Ultimate press send a fist that lands? Every press time, both sides, near and far.
import { create, step, IN } from '../src/engine/sim';
const run = (gap: number, side: 1 | -1, at: number, behind = false) => {
  const s = create(), [p, q] = s.p; p.x = -side * 100; q.x = p.x + side * gap; p.face = side; q.face = -side as 1 | -1; p.ucd = 0; let fist = 0, hit = 0, t = 0;
  step(s, [IN.s, 0]); if (behind) q.x = p.x - side * gap; for (t = 1; t < 420; t++) { step(s, [t >= at && t < at + 4 ? IN.s : 0, 0]); for (const e of s.ev) { if (e.type === 'shot') fist = 1; if (e.type === 'hit' && e.move === 'S2') hit = 1; } }
  return fist ? hit ? 'H' : 'm' : '.';
};
const ats = Array.from({ length: 28 }, (_, i) => 4 + i * 10); let bad = 0;
console.log('press again at frame ' + ats[0] + ' to ' + ats[ats.length - 1] + '.  H = fist lands, m = fist misses, . = no fist at all');
for (const side of [1, -1] as const) for (const gap of [70, 150, 220, 400]) for (const behind of [false, true]) { const r = ats.map(a => run(gap, side, a, behind)).join(''); bad += (r.slice(0, 22).match(/[^H]/g) ?? []).length; console.log(side > 0 ? 'right' : 'left ', String(gap).padStart(4), behind ? 'behind' : 'front ', r); }
if (process.argv[2] === 'check') { if (bad) { console.error(bad + ' presses failed'); process.exit(1); } console.log('fist: all passed'); }
