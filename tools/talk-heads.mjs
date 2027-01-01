// faces part outprefix W H lines(,) : walks a part's first talk, shoots chosen lines
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node22/lib/')('/opt/node-tools/node_modules/playwright');
const [,,jobs,out,W,H]=process.argv;const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:+W,height:+H},hasTouch:true,isMobile:true});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5199/index.html#dev');await p.waitForFunction('window.G&&!document.getElementById("go").disabled',null,{timeout:60000});await p.evaluate('G.hold(true)');
const go=part=>p.evaluate(part=>{const G=window.G;G.audio.play=()=>{};G.level(4);if(G.tale.reel)G.tale.reel.play=(i,f)=>f();window.run=n=>{for(let i=0;i<n;i++){G.skip(true);G.advance(1/60)}};if(!window.began){document.getElementById('go').click();run(10);window.began=1}G.enter(part);run(60)},part);

for(const job of jobs.split(',')){const [part,look]=job.split(':');await go(part);await p.waitForTimeout(1500);
 const r=await p.evaluate(look=>{const T=window.G.tale;let i=0;for(;i<60;i++){const s=T.step;if(s.do==='talk'&&((s.cast||[]).some(c=>c.look===look)||s.paint?.look===look||s.foe&&s.paint?.look===look))break;T.next()}document.getElementById('title').hidden=true;return [i,T.step.do]},look);
 await p.evaluate(()=>run(20));await p.waitForTimeout(2500);
 const n=await p.evaluate(look=>{const T=window.G.tale,pl=T.players.find(q=>q.look===look);const k=(T.lines||[]).findIndex(l=>{const q=T.players.find(x=>x.who===l[0]);return q&&q.look===look});if(k<0)return [k,pl&&pl.who];T.frames[k]='close';T.line=k;T.say();run(45);G.skip(false);G.advance(1/60);return [k,pl.who]},look).catch(e=>String(e).slice(0,200));
 await p.waitForTimeout(150);await p.screenshot({path:`${out}-${part}-${look}.jpg`,type:'jpeg',quality:80});console.log(job,JSON.stringify(r),JSON.stringify(n))}
await b.close();
