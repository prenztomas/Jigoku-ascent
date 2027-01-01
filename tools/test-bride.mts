// Simulated players against the Bridge Bride: how long it takes, who wins, what hits them. npx tsx tools/test-bride.mts
import { create, step, IN } from '../src/engine/sim';
import { Rite, SLIDE, BRIDE, WARN_FRAMES } from '../src/bride/fight';
import { Free } from '../src/engine/free';
import { Team } from '../src/boss/team';
let seed = 3; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, N = 12, rows: string[] = []; let bad = 0; type H = 0 | 1 | 2 | 5 | 6; const seen = new Set<string>();
for (const team0 of [[0, 1, 2], [5, 6, 0], [2, 5, 1]] as H[][]) for (const [name, react, aware] of [['beginner', 30, .35], ['average', 16, .7], ['good', 9, .93], ['masher', 5, 0]] as [string, number, number][]) {
  const secs: number[] = [], p2: number[] = [], kinds: Record<string, number> = {}; let wins = 0, left = 0, runs = 0, caught = 0, lamps = 0;
  for (let run = 0; run < N; run++) {
    const s = create(team0[0]), fr = new Free(), f = new Rite(s, 1, { rules: fr, open: () => fr.begin(s, { hx: 13, hz: 7, foe: 1.5 }), close: () => fr.end() }), team = new Team(s, team0); let gone = 0, n = 0, last = 0, two = 0, act = '', know = true, tap = 0; const plan = new Map<object, boolean>();
    for (; n < 60 * 480; n++) {
      team.tick(); if (s.p[0].hp > 0 && f.act !== 'run' && f.act !== 'seek' && (f.tied > 0 ? R() < .05 * aware : n % 30 === 0 && R() < (s.p[0].hp < 250 && aware > .5 ? .2 * aware : .012))) { const k = [1, 2].map(i => (team.who + i) % 3).sort((a, b) => aware > .5 ? team.list[b].hp - team.list[a].hp : R() - .5)[0]; if (team.swap(k)) f.swapped(); }
      const me = s.p[0], b = s.p[1], d = Math.abs(b.x - me.x) - BRIDE.half, to = b.x > me.x ? IN.R : IN.L, off = to === IN.R ? IN.L : IN.R, free = me.st === 'idle' || me.st === 'walk'; let v = 0;
      if (f.act !== act || f.t === 1) { act = f.act; seen.add(act); know = R() < aware; }
      let danger = 0; for (const h of f.hz) { if (h.fly || h.done || h.kind === 'lamp' || h.kind !== 'hole' && h.t > h.warn + 24) continue; if (!plan.has(h)) plan.set(h, R() < aware); if (plan.get(h) && h.t > 14 && Math.abs(me.x - h.x) < (h.kind === 'hole' ? 118 : 88)) danger = me.x >= h.x ? IN.R : IN.L; }
      const ahead = f.hz.find(h => h.kind === 'hole' && h.t > h.warn - 10 && Math.abs(h.x - me.x) < 150 && (h.x - me.x) * (to === IN.R ? 1 : -1) > 0);
      if (f.tied > 0) { if (n - last >= Math.min(react, 12)) { last = n; f.struggle(); } v = 0; }
      else if (f.act === 'seek') v = 0; else if (f.act === 'run') { const q = f.next; if (!plan.has(q ?? f)) plan.set(q ?? f, R() < (aware || .1)); if (q && plan.get(q) !== false && know) v = q.kind === 'gap' ? q.eta < 16 && free ? IN.U : 0 : q.eta < 14 && free && f.slid > SLIDE ? IN.D : 0; else if (R() < .02) v = R() < .5 ? IN.U : IN.D; }
      else if (danger) { if (me.x > 800) danger = IN.L; if (me.x < -800) danger = IN.R; if (danger === to && d < 60) danger = off; v = danger; }
      else if (f.act === 'claw' && know && f.t > 42 && f.t < 72 && d < 300) v = off; else if (f.act === 'back' && know && f.t > 24 && f.t < 62 && d < 270) v = off;
      else if (f.act === 'clap' && know && f.t > 54 && f.t < 76) v = f.t === 60 || f.t === 61 ? IN.D : 0; else if (f.act === 'spin' && know && f.t > 46 && f.t < 96 && d < 270) v = f.t > 72 && f.t < 77 ? IN.U : off;
      else { const lamp = aware > .5 ? f.hz.find(h => h.kind === 'lamp' && h.real && !h.fly && h.t > h.warn) : f.hz.find(h => h.kind === 'lamp' && !h.fly && h.t > h.warn), tx = lamp ? lamp.x : b.x, dd = lamp ? Math.abs(tx - me.x) : d, dirn = tx > me.x ? IN.R : IN.L, want = lamp ? 90 : me.hero === 2 ? 250 : me.hero === 6 ? 190 : 62; tap = 0; if (ahead && free) v = dirn | IN.U; else if (dd > want + 20) v = dirn; else if (n - last >= react) { last = n; const k = R(); v = lamp ? IN.a : me.ucd <= 0 && k < .5 ? IN.s : me.sr > 0 ? IN.s : (me.cd <= 0 || me.rc > 0) && k < .75 ? IN.b : k < .88 ? IN.a : IN.c; } }
      if (f.wound && free && f.t > 108) f.aimed(R() < Math.max(.25, aware) ? .7 : 0);
      if (f.act === 'plea' && f.t > 120 && R() < (1 - aware) * .002) f.answer();
      let lean = { x: 0, y: 0 }, hop = false, roll = false; if (fr.on) { // on open ground: a stick instead of left and right
        const px = fr.me.x * 100, pz = fr.me.z * 100, dodge = me.ucd > 0 ? 1 : 1, dir = fr.d, side = (n >> 9) % 2 ? 1 : -1; void dodge; v &= 0xf0; let ax = 0, az = 0; // which way to run, in the arena
        for (const h of f.hz) { if (h.fly || h.done || h.kind === 'lamp' || h.kind !== 'hole' && h.t > h.warn + 40) continue; if (!plan.has(h)) plan.set(h, R() < aware); if (!plan.get(h) || h.t < react + 6) continue; const dx = px - h.x, dz = pz - h.z; if (h.kind === 'seam') { const q = dz * Math.cos(h.a!) - dx * Math.sin(h.a!); if (Math.abs(q) < 85) { const k = q >= 0 ? 1 : -1; ax -= Math.sin(h.a!) * k; az += Math.cos(h.a!) * k; } } else { const l = Math.hypot(dx, dz) || 1, w = h.kind === 'hole' ? 150 : h.kind === 'wax' ? 145 : 85; if (l < w) { ax += dx / l + 0.1; az += dz / l; } } }
        const go = (x: number, z: number) => { const c = Math.cos(fr.a), q = Math.sin(fr.a), sx = x * c + z * q, sz = z * c - x * q, l = Math.hypot(sx, sz) || 1; lean = { x: sz / l * dir, y: sx / l * dir }; }, z = f.zone, w = WARN_FRAMES[f.act as "claw"] ?? 70;
        if (f.tied > 0) { /* struggling */ } else if (ax || az) go(ax, az); else if (z && know && f.t > w - 30 + react / 2 && f.t < w + 4) { v = 0; if (f.act === 'spin') hop = f.t > w - 9 && f.t < w; else if (z.kind === 'round') { const dx = px - z.x, dz = pz - z.z, l = Math.hypot(dx, dz) || 1; if (f.t > w - 14) go(dx / l + 0.2, dz / l); } else if (f.t > w - 15) { lean = { x: side, y: 0 }; roll = f.t === w - 5; } }
        else { const lamp = f.hz.find(h => h.kind === 'lamp' && !h.fly && h.t > h.warn && (h.real || aware <= .5)); if (lamp) { const [, lz] = fr.toScene(lamp.x / 100, lamp.z / 100); const l = Math.hypot(px - lamp.x, pz - lamp.z); if (l > 120 || Math.abs(lz) > .6) { v = 0; go(lamp.x - px, lamp.z - pz); if (l < 130) lean = { x: Math.sign(lz) * dir, y: 0 }; } } else { const want = me.hero === 2 ? 250 : me.hero === 6 ? 190 : 62; if (d > want + 20) { lean = { x: side * .5, y: 1 }; v = 0; } } }
      }
      if (f.act === 'seek') { const k = f.dark; v = 0; lean = { x: 0, y: 0 }; if (k.open) { const q = Math.atan2(Math.sin(k.her - k.look), Math.cos(k.her - k.look)); if (f.dark.near > react / 120) f.look(Math.sign(q) * Math.min(Math.abs(q), 0.012 + 0.022 * aware)); if (Math.abs(q) < .2 && R() < .08) f.strike(); } }
      if (fr.on) v = fr.before(v, lean, hop, roll);
      const frozen = s.stop > 0 || s.cine > 0; step(s, [v, 0]); if (fr.on) { fr.after(); me.x = s.p[0].x; if (Math.abs(fr.me.x) > 13 || Math.abs(fr.me.z) > 7) bad++; } const n0 = s.ev.length; f.step(frozen); for (const e of s.ev) if (e.type === 'hit' && e.who) kinds[e.move!] = (kinds[e.move!] ?? 0) + 1 / N; void n0; for (const q of f.notes) { if (q.say === 'go') runs++; if (q.say === 'caught') caught++; if (q.say === 'cut') kinds.xDown = (kinds.xDown ?? 0) + 1 / N; if (q.say === 'grab') kinds.xGrab = (kinds.xGrab ?? 0) + 1 / N; if (q.say === 'home') lamps++; }
      if (!two && f.phase === 2) { two = n; team.mend(150); } if (!Number.isFinite(me.x + b.x) || !fr.on && Math.abs(me.x) > BRIDE.edge + 1) bad++; if (me.hp <= 0 && ++gone > 66) { gone = 0; if (!team.relief()) break; } if (f.act === 'freed') break;
    }
    if (f.act === 'freed') { wins++; left += team.lost; } secs.push(n / 60); if (two) p2.push(two / 60);
  }
  const med = (a: number[]) => Math.round([...a].sort((x, y) => x - y)[a.length >> 1] ?? 0); rows.push(`${team0.join('')} ${name.padEnd(9)} won ${wins}/${N}  ${med(secs)}s  phase 2 at ${med(p2)}s (${p2.length})  lost in a win ${wins ? (left / wins).toFixed(1) : '-'}  runs ${runs}, caught ${caught}, lamps ${(lamps / N).toFixed(1)}  hits ${Object.entries(kinds).map(([k, v]) => k.slice(1) + ' ' + v.toFixed(1)).join(', ')}`);
}
console.log(rows.join('\n')); console.log('acts seen:', [...seen].join(' ')); if (bad) { console.error(bad, 'frames out of bounds'); process.exit(1); }
