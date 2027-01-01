// node tools/boss.mjs <shots.json> <out folder> [name ...]   (needs: npx vite --port 5199)
import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire('/opt/node-tools/')('playwright');
const [, , file, out, ...only] = process.argv, shots = JSON.parse(fs.readFileSync(file)), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
p.on('console', m => m.type() !== 'debug' && console.log('LOG', m.text().slice(0, 700))); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto('http://localhost:5199/bride.html' + (process.env.CALM ? '#calm' : '')); await p.waitForFunction('window.ready', null, { timeout: 60000 });
for (const [n, o] of Object.entries(shots)) if (!only.length || only.includes(n)) fs.writeFileSync(`${out}/${n}.png`, Buffer.from((await p.evaluate(o => window.shot(o), o)).split(',')[1], 'base64'));
await b.close();
