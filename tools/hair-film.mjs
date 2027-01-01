import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire('/opt/node22/lib/')('/opt/node-tools/node_modules/playwright');
const [,, port, hero, mode, out, every='1', W='640', H='540'] = process.argv; fs.rmSync(out,{recursive:true,force:true}); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +W, height: +H } }); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(`http://localhost:${port}/index.html#dev`); await p.waitForFunction('window.G && !document.getElementById("go").disabled', null, { timeout: 90000 }); await p.evaluate('G.hold(true)');
const r = await p.evaluate(({ mode, hero }) => {
  G.audio.play = () => {}; const run = n => { for (let i = 0; i < n; i++) { G.skip(true); G.advance(1 / 60); } };
  if (mode === 'fight') { document.getElementById('go').click(); run(30); G.use(hero); G.reset?.(); run(60); return G.s.p.map(q => q.x + q.st); }
  document.getElementById('go').click(); run(10); G.enter('fields'); run(200); for (let i = 0; i < 40 && !G.over; i++) { G.tale.tap?.(); run(30); } G.use(hero); G.s.p[0].x = -2300; G.roam.start(-23, 1, 1.6); run(30);
  return [G.over, G.roam.x, G.roam.z, G.tale.where];
}, { mode, hero: +hero }); console.log(port, hero, JSON.stringify(r));
const T = mode === 'fight' ? 300 : 510; let slip = [];
const N = +every; for (let f = 0; f < T; f += N) {
  const o = await p.evaluate(({ f, N, mode, hero }) => {
    const G = window.G, R = G.roam, V = (x, y, z) => new G.THREE.Vector3(x, y, z); G.input.free = true;
    if (mode === 'fight') { const h = c => { G.input.held.clear(); if (c) G.input.held.add(c); }; h(f < 30 ? 0 : f < 85 ? 'KeyD' : f < 100 ? 0 : f < 165 ? 'KeyA' : f < 185 ? 0 : f < 188 ? 'KeyD' : f < 192 ? 0 : f < 195 ? 'KeyD' : 0); if (f >= 230 && f < 233) h('KeyF'); }
    else { const k = f < 40 ? 0 : f < 190 ? 0.5 : f < 340 ? 1 : f < 440 ? 1 : 0; G.input.ax = f >= 340 && f < 440 ? 0.95 : 0; G.input.ay = f >= 340 && f < 440 ? 0.3 : k; if (f < 340) R.look = 0;
      G.rig(() => { const x = R.x, z = R.z, a = f < 190 ? 1.1 : f < 340 ? -1.1 : 0.2; G.cam.position.set(x + a, 1.35, z + 2.3); G.cam.fov = 30; G.cam.lookAt(x + 0.02, 1.12, z); G.cam.updateProjectionMatrix(); G.cam.updateMatrixWorld(); }); }
    let feet = [];
    for (let i = 0; i < N; i++) { G.skip(i < N - 1); G.advance(1 / 60); const A = G.A; for (const n of [13, 16]) { const e = A.bone(n).matrixWorld.elements; feet.push([+e[12].toFixed(4), +e[13].toFixed(4), +e[14].toFixed(4)]); } }
    return { d: document.querySelector('canvas').toDataURL('image/jpeg', 0.92), feet, v: R.speed };
  }, { f, N, mode, hero: +hero }); fs.writeFileSync(`${out}/${String(f / N).padStart(4, '0')}.jpg`, Buffer.from(o.d.split(',')[1], 'base64')); slip.push(o.feet);
}
fs.writeFileSync(`${out}/feet.json`, JSON.stringify(slip)); await b.close();
