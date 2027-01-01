// A big one walks the player into a corner and keeps coming. Can he get out with the dodge button, and how fast does he run after it?
import { create, step } from '../src/engine/sim';
import { Free } from '../src/engine/free';
const old = process.argv[2] ? require(process.argv[2]).Free : null;
for (const F of old ? [old, Free] : [Free]) for (const [name, giant, hx, hz, foe] of [['seri', 92, 10.67, 7.6, 1.3], ['miller', 34, 9.2, 5.4, 1.1], ['butamaro', 176, 12.2, 6.9, 2.9], ['bride', 236, 13, 7, 1.95], ['small', 0, 10, 7, 0.4]] as const) for (const at of ['corner', 'wall'] as const) {
  const s = create(0), f = new F(); f.begin(s, { hx, hz, foe }); s.p[1].giant = giant; s.p[1].hp = s.p[1].max = 1e6; s.p[1].pace = 0.01; f.pin = 1;
  const px = at === 'corner' ? hx - 0.3 : 0, pz = hz - 0.3, n = giant / 100 + 0.5; f.place(px, pz, at === 'corner' ? px - n - 1 : 0, pz - n - 1);
  const to = (x: number, z: number) => { const c = Math.cos(f.a), k = Math.sin(f.a), d = f.d; return { x: (z * c - x * k) * d, y: (x * c + z * k) * d }; };
  let shoved = 0; const tick = (l: { x: number; y: number }, dash: boolean) => { const a = f.me.x - f.foe.x, b = f.me.z - f.foe.z, q = Math.hypot(a, b) || 1; f.pull = { x: a / q * 2.2, z: b / q * 2.2 }; const u = f.before(0, l, false, dash); step(s, [u, 0]); f.after(); };
  for (let i = 0; i < 120; i++) tick({ x: 0, y: 0 }, false); const gap = f.gap;
  let out = -1; const tx = at === 'corner' ? -hx * 0.3 : -hx * 0.6, tz = at === 'corner' ? -hz * 0.3 : 0; for (let i = 0; i < 300 && out < 0; i++) { const a = tx - f.me.x, b = tz - f.me.z, q = Math.hypot(a, b) || 1; tick(to(a / q, b / q), i % 45 < 3); if (f.gap > giant / 100 + 2.6) out = i; } void shoved;
  console.log(F === Free ? 'new' : 'old', name.padEnd(9), at.padEnd(7), 'gap when cornered', gap.toFixed(2), 'free after', out < 0 ? 'NEVER' : (out / 60).toFixed(2) + ' s', 'speed', f.speed.toFixed(1));
}
