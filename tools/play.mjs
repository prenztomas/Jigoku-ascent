// Drives the real game in a headless browser. usage: node tools/play.mjs script.json  -> /tmp/w/g_<name>.png
import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire('/opt/node22/lib/')('/opt/node-tools/node_modules/playwright');
const url = process.env.URL_ ?? 'http://localhost:5199/index.html';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const [pw, ph] = (process.env.PHONE || process.env.SIZE || '1280x720').split('x').map(Number); const p = await b.newPage(process.env.PHONE ? { viewport: { width: pw, height: ph }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: pw, height: ph }, deviceScaleFactor: Number(process.env.DSF ?? 1) }); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels/.test(m.text())) console.log('LOG', m.text().slice(0, 700)); }); p.on('pageerror', e => console.log('ERR', e.message, e.stack?.slice(0, 300)));
const { execFileSync } = await import('node:child_process');
await p.route(/fonts\.g/, r => { if (!process.env.FONTS) return r.abort(); try { const u = r.request().url(); r.fulfill({ body: execFileSync('curl', ['-s', '-A', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36', u], { maxBuffer: 1e8 }), contentType: u.includes('gstatic') ? 'font/woff2' : 'text/css', headers: { 'access-control-allow-origin': '*' } }); } catch { r.abort(); } });
await p.goto(url + '#dev'); await p.waitForFunction('window.G && !document.getElementById("go").disabled', null, { timeout: 60000 }); await p.evaluate('G.hold(true)'); await p.evaluate(`G.post.samples=${process.env.MS ?? 0}`);
if (process.env.BOT) await p.evaluate(fs.readFileSync(process.env.BOT, 'utf8'));
const steps = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
// step: {n:name to save} | {k:[keys down]} | {u:[keys up]} | {t:frames} | {js:code} | {click:sel}
for (const s of steps) {
  if (s.js) { const r = await p.evaluate(s.js); if (s.log) console.log(s.log, JSON.stringify(r)); } if (s.click) await p.evaluate(q => document.querySelector(q).click(), s.click); for (const k of s.k ?? []) await p.keyboard.down(k); for (const k of s.u ?? []) await p.keyboard.up(k);
  if (s.t) await p.evaluate(n => { for (let i = 0; i < n; i++) { G.skip(i < n - 1); G.advance(1 / 60); } }, s.t);
  if (s.n) { await p.evaluate(() => { G.skip(false); G.advance(1e-6); return new Promise(r => setTimeout(r, 30)); }); await p.screenshot({ path: `/tmp/w/g_${process.env.TAG ?? ''}${s.n}.png`, timeout: 60000, animations: 'allow' }); }
}
await b.close();
