// the walk in numbers: how bent each knee is through a step, and how far the planted foot slides. npx tsx tools/knees.ts
import { GAITS, stroll, strideOf } from '../src/view/gait'; import { Poser } from '../src/view/poser'; import { BI } from '../src/view/rig'; import { Alive } from '../src/view/alive'; import { poseFor } from '../src/view/poses'; import { WALK, RUN, SPRINT } from '../src/world/roam';
const only = process.argv[2]?.split(',').map(Number);
for (const h of only ?? [0, 1, 2, 5, 6]) for (const [n, v] of [['walk', WALK], ['run', RUN], ['sprint', SPRINT]] as [string, number][]) {
  const g = GAITS[h], run = Math.min(1.25, Math.max(0, (v - WALK) / (RUN - WALK))), L = strideOf(g, run, 1), P = new Poser(), A = new Alive({ breath: 1, sway: 0.5, pace: 1, float: 0.2 }), k: number[] = [], hy: number[] = []; let ph = 0, slide = 0, m = 0, prev = 0; const N = Math.round(L / v * 60), rows: [number, number, number][] = [];
  for (let i = 0; i < N * 5; i++) { ph += v / 60 / L * Math.PI * 2; const Q = A.step(stroll(poseFor('idle', 0, 0, '', 0, i / 60, 0, '', 0), g, ph, run, 1, 0, 0), 1 / 60, 0.35, false, false); P.solve(Q, 0, 0, 1 / 60); if (i < N * 4) { prev = P.pos[BI.ftL].x; continue; }
    const a = P.pos[BI.thL], b = P.pos[BI.shL], c = P.pos[BI.ftL], ang = 180 - a.clone().sub(b).angleTo(c.clone().sub(b)) * 180 / Math.PI, u = ph / Math.PI / 2 % 1; rows.push([u, ang, Q.hy]); const miss = Math.hypot(c.x - Q.fx, c.y - Q.fy - 0.085); m = Math.max(m, miss); }
  rows.sort((a, b) => a[0] - b[0]); const at = (u: number) => rows.reduce((a, b) => Math.abs(b[0] - u) < Math.abs(a[0] - u) ? b : a); const us = [0, .06, .12, .2, .3, .4, .5, .6, .7, .8, .9];
  console.log(h, n.padEnd(6), `${(v / L * 120).toFixed(0)} steps/min  knee`, us.map(u => at(u)[1].toFixed(0).padStart(3)).join(' '), ' hips', us.map(u => (at(u)[2] * 100).toFixed(1)).join(' '), ` miss ${(m * 100).toFixed(1)}`);
}
