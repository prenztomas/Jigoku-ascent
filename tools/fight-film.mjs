// node film.mjs out hero  : plays a fixed scene, shoots every 2nd frame
import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire('/opt/node22/lib/')('/opt/node-tools/node_modules/playwright');
const [,, out, hero, end='330', only='', port='5199'] = process.argv; fs.mkdirSync(out,{recursive:true});
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(`http://localhost:${port}/index.html#dev`); await p.waitForFunction('window.G && !document.getElementById("go").disabled', null, { timeout: 60000 }); await p.evaluate('G.hold(true)');
await p.evaluate(h => { G.use(h); document.getElementById('go').click(); G.post.samples = 0; const st = document.createElement('style'); st.textContent = '#keys,#data,#menuB,#skills{display:none!important}'; document.head.append(st);
 const I = G.IN, at = { 10:I.R, 15:I.R, 22:I.a, 40:I.a, 62:I.D, 100:I.a, 116:I.a, 132:I.a, 175:I.D, 215:I.L, 220:I.L, 250:I.U, 292:I.c };
 window.STEP = (f, show) => { if (f === 0) { G.s.p[0].x = -170; G.s.p[1].x = 90; } if (f === 205) { const [a, o] = G.s.p; a.x = o.x + 90; } G.auto = at[f] ?? at[f-1] ?? 0; if (at[f-1] && [11,16,216,221].includes(f)) G.auto = 0; G.skip(!show); G.advance(1/60); }; }, +hero);
const S = only ? only.split(',').map(Number) : null, log = [];
for (let f = 0; f < +end; f++) { const show = S ? S.includes(f) : f % 2 === 0; const r = await p.evaluate(([f, s]) => { STEP(f, s); return G.s.p.map(q => q.st + q.t).join(' '); }, [f, show]); if (show) { log.push(f + ':' + r); await p.screenshot({ path: `${out}/${String(S ? f : f/2).padStart(4,'0')}.jpg`, type: 'jpeg', quality: 88 }); } }
console.log(log.join(' | ')); await b.close();
