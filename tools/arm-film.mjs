// close on the upper body. arms.mjs port hero out every W H from to view(side|front)
import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire('/opt/node22/lib/')('/opt/node-tools/node_modules/playwright');
const [,, port, hero, out, every, W, H, from, to, view] = process.argv; fs.rmSync(out,{recursive:true,force:true}); fs.mkdirSync(out,{recursive:true});
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +W, height: +H } }); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(`http://localhost:${port}/index.html#dev`); await p.waitForFunction('window.G && !document.getElementById("go").disabled', null, { timeout: 90000 }); await p.evaluate('G.hold(true)');
await p.evaluate(h => { const G = window.G; G.audio.play = () => {}; const run = n => { for (let i = 0; i < n; i++) { G.skip(true); G.advance(1/60); } }; document.getElementById('go').click(); run(10); G.enter('fields'); run(200); for (let i = 0; i < 40 && !G.over; i++) { G.tale.tap?.(); run(30); } G.use(h); G.s.p[0].x = -2300; G.roam.start(-23, 1, 1.6); run(30); }, +hero);
const N = +every; let k = 0;
for (let f = 0; f < +to; f += N) { const d = await p.evaluate(({ f, N, view, show }) => { const G = window.G, R = G.roam; G.input.free = true; R.look = 0; G.input.ax = 0; G.input.ay = f < 20 ? 0 : f < 170 ? 0.5 : 1; G.input.held[f >= 290 ? 'add' : 'delete']('ShiftLeft');
  G.rig(() => { const x = R.x, z = R.z; if (view === 'front') G.cam.position.set(x + 3.0, 1.25, z + 1.5); else if (view === 'back') G.cam.position.set(x - 3.0, 1.5, z + 1.1); else G.cam.position.set(x + 0.5, 1.2, z + 3.4); G.cam.fov = 27; G.cam.lookAt(x + 0.05, 1.08, z); G.cam.updateProjectionMatrix(); G.cam.updateMatrixWorld(); });
  for (let i = 0; i < N; i++) { G.skip(!show || i < N - 1); G.advance(1/60); } return show ? document.querySelector('canvas').toDataURL('image/jpeg', 0.92) : ''; }, { f, N, view, show: f >= +from }); if (d) fs.writeFileSync(`${out}/${String(k++).padStart(4,'0')}.jpg`, Buffer.from(d.split(',')[1], 'base64')); }
await b.close();
