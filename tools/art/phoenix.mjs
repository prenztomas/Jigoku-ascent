// node tools/art/phoenix.mjs out.png : draws phoenix.html and saves it with a clear background
import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire('/opt/node22/lib/')('/opt/node-tools/node_modules/playwright');
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); await p.goto(new URL('phoenix.html', import.meta.url).href); await p.waitForFunction('window.ready', null, { timeout: 50000 });
fs.writeFileSync(process.argv[2], Buffer.from((await p.evaluate(() => document.getElementById('c').toDataURL('image/png'))).split(',')[1], 'base64')); await b.close();
