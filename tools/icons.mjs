// Writes the skill icons to src/icons. Needs the dev server: npx vite --port 5199, then node tools/icons.mjs [id ...]
import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire('/opt/node22/lib/')('/opt/node-tools/node_modules/playwright');
const only = process.argv.slice(2), all = JSON.parse(fs.readFileSync(new URL('./icons.json', import.meta.url), 'utf8')).filter(o => !only.length || only.includes(o.id));
const done = [], b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all([0, 1, 2].map(async w => { const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto('http://localhost:5199/lab.html'); await p.waitForFunction('window.ready&&window.icon', null, { timeout: 20000 }); for (const o of all.filter((_, i) => i % 3 === w)) { const d = await p.evaluate(o => window.icon(o), o); done.push([o.id, Buffer.from(d.split(',')[1], 'base64')]); } }));
await b.close(); for (const [id, data] of done) fs.writeFileSync(new URL(`../src/icons/${id}.webp`, import.meta.url), data); // written last: a changed file makes the dev server reload the page

