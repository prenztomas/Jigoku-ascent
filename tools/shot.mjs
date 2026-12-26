import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node22/lib/')('/opt/node-tools/node_modules/playwright');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('console', m => console.log('LOG', m.text().slice(0, 600))); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto('http://localhost:5199/lab.html'); await p.waitForFunction('window.ready');
for (const v of process.argv.slice(2)) { console.log(v, await p.evaluate(x => { const n = window.go(x); return [n, document.getElementById('c').toDataURL('image/png').length]; }, v)); const d = await p.evaluate(x => { window.go(x); return document.getElementById('c').toDataURL('image/png'); }, v); (await import('node:fs')).writeFileSync(`/tmp/w/${v}.png`, Buffer.from(d.split(',')[1], 'base64')); }
await b.close();
