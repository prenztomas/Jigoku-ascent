import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire('/opt/node22/lib/')('/opt/node-tools/node_modules/playwright');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('console', m => console.log('LOG', m.text().slice(0, 400))); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto('http://localhost:5199/lab.html'); await p.waitForFunction('window.ready', null, { timeout: 12000 });
for (const [n, o] of Object.entries(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')))) { const d = await p.evaluate(o => window.pose(o), o); fs.writeFileSync(`/tmp/w/k_${n}.png`, Buffer.from(d.split(',')[1], 'base64')); }
await b.close();
