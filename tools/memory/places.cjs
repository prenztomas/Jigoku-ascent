const {chromium}=require('playwright');
// usage: node mem.cjs base parts(comma|all) w h dsf
const TAG='/tmp/prof'+process.pid;const [,,base,parts,w=1280,h=720,dsf=1.25]=process.argv;
const init=()=>{const M=window.GPU={tex:0,buf:0,rb:0,peak:0,nt:0,nb:0};const P=WebGL2RenderingContext.prototype,sz=new Map(),bound={};
 const B={0x8058:4,0x8C43:4,0x881A:8,0x8814:16,0x1908:4,0x8051:3,0x1907:3,0x822E:4,0x8229:1,0x81A5:2,0x81A6:4,0x8CAC:4,0x88F0:4,0x8CAD:8,0x822D:2,0x8C3A:4,0x8816:6,0x8822:16,0x8D7C:4,0x8D8E:4,0x8236:4,0x8D70:16,0x822F:4,0x8230:8};
 for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])P[n]=()=>{};M.aud=0;const da=BaseAudioContext.prototype.decodeAudioData;BaseAudioContext.prototype.decodeAudioData=function(b){return da.call(this,b).then(r=>{M.aud+=r.length*r.numberOfChannels*4;return r})};const sync=()=>{M.tot=M.tex+M.buf+M.rb;if(M.tot>M.peak)M.peak=M.tot};let unit=0;
 const at=P.activeTexture;P.activeTexture=function(u){unit=u;return at.call(this,u)};
 const bt=P.bindTexture;P.bindTexture=function(t,o){bound[unit+':'+(t>=0x8515&&t<=0x851A?0x8513:t)]=o;return bt.call(this,t,o)};
 const cur=t=>bound[unit+':'+(t>=0x8515&&t<=0x851A?0x8513:t)];
 const set=(o,k,key)=>{if(!o)return;const l=sz.get(o)||{};const was=l[k]||0;l[k]=key;sz.set(o,l);return key-was};
 for(const [n,d] of [['texStorage2D',0],['texStorage3D',1]]){const f=P[n];P[n]=function(t,lv,fmt,w,h,z){const b=w*h*(d?z:1)*(B[fmt]||4)*(lv>1?1.333:1)*(t===0x8513?6:1);M.tex+=set(cur(t),'s',b)||0;sync();return f.apply(this,arguments)}}
 const ti=P.texImage2D;P.texImage2D=function(t,lv,fmt,a,b){let w=a,h=b;if(arguments.length<9){const s=arguments[5];w=s&&(s.videoWidth||s.width)||0;h=s&&(s.videoHeight||s.height)||0}M.tex+=set(cur(t),t+':'+lv,w*h*(B[fmt]||4))||0;sync();return ti.apply(this,arguments)};
 const dt=P.deleteTexture;P.deleteTexture=function(o){const l=sz.get(o);if(l){for(const k in l)M.tex-=l[k];sz.delete(o)}return dt.call(this,o)};
 const bb=P.bindBuffer;P.bindBuffer=function(t,o){bound['b'+t]=o;return bb.call(this,t,o)};
 const bd=P.bufferData;P.bufferData=function(t,d){const b=typeof d==='number'?d:d?d.byteLength:0;M.buf+=set(bound['b'+t],'b',b)||0;sync();return bd.apply(this,arguments)};
 const db=P.deleteBuffer;P.deleteBuffer=function(o){const l=sz.get(o);if(l){M.buf-=l.b||0;sz.delete(o)}return db.call(this,o)};
 const br=P.bindRenderbuffer;P.bindRenderbuffer=function(t,o){bound.r=o;return br.call(this,t,o)};
 const rs=P.renderbufferStorage;P.renderbufferStorage=function(t,f,w,h){M.rb+=set(bound.r,'r',w*h*(B[f]||4))||0;sync();return rs.apply(this,arguments)};
 const rm=P.renderbufferStorageMultisample;P.renderbufferStorageMultisample=function(t,s,f,w,h){M.rb+=set(bound.r,'r',w*h*(B[f]||4)*Math.max(1,s))||0;sync();return rm.apply(this,arguments)};
 const dr=P.deleteRenderbuffer;P.deleteRenderbuffer=function(o){const l=sz.get(o);if(l){M.rb-=l.r||0;sz.delete(o)}return dr.call(this,o)};
};
(async()=>{const br=await chromium.launchPersistentContext(TAG,{viewport:{width:+w,height:+h},deviceScaleFactor:+dsf,args:['--enable-precise-memory-info','--js-flags=--expose-gc','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});const p=await br.newPage();
 p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,200)));p.on('console',m=>{if(m.type()==='error')console.log('ERR',m.text().slice(0,300))});p.on('crash',()=>console.log('CRASH'));
 await p.addInitScript(init);await p.goto(base+'#dev');await p.waitForFunction(()=>window.G&&!document.querySelector('#go').disabled,null,{timeout:120000});
 const mb=n=>(n/1048576).toFixed(0).padStart(5);
 const cp=require('child_process');const rss=()=>cp.execSync('ps -eo rss,args').toString().split('\n').filter(l=>l.includes('--type=renderer')&&true).map(l=>(parseInt(l)/1024|0)).join('/');const rep=async n=>{const r=await p.evaluate(()=>{gc();const i=G.gl.info,m=performance.memory;return{...GPU,g:i.memory.geometries,t:i.memory.textures,pr:i.programs.length,heap:m.usedJSHeapSize,here:G.tale.here}});console.log(n.padEnd(14),String(r.here).padEnd(10),'gpu',mb(r.tot),'peak',mb(r.peak),'tex',mb(r.tex),'buf',mb(r.buf),'rb',mb(r.rb),'heap',mb(r.heap),'AUDIO',mb(r.aud),'rss',rss(),'geo',r.g,'tx',r.t,'prog',r.pr)};
 await rep('boot');
 const ids=parts==='all'?await p.evaluate(()=>{const o=[];return [...document.querySelectorAll('#chapL button b')].map(b=>b.textContent)}):parts.split(',');
 await p.evaluate(()=>{G.hold(true);G.tale.reel.play=(i,f)=>f();});
 const n=await p.evaluate(()=>document.querySelectorAll('#chapL button').length);
 const want=parts==='all'?[...Array(n).keys()]:parts.split(',').map(Number);
 for(const k of want){const t=Date.now();try{const nm=await p.evaluate(async k=>{const b=document.querySelectorAll('#chapL button')[k];b.click();for(let i=0;i<3;i++){G.advance(1/60);await new Promise(r=>setTimeout(r,0))}return b.querySelector('b').textContent},k);await p.waitForTimeout(700);await rep(k+' '+nm.slice(0,11))}catch(e){console.log(k,'FAIL',e.message.slice(0,200))}}
 await br.close()})();
