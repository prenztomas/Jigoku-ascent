window.BOT=()=>{const G=window.G,T=G.tale,IN=G.IN;const log=[];let last='',n=0,talked={},sw=0;
 const go=(me,to)=>Math.abs(to-me.x)<30?0:to>me.x?IN.R:IN.L;
 const fight=(s,me)=>{const o=s.p[s.aim],live=o&&!o.out&&o.hp>0;if(!live)return (n%16<4)?IN.R:0;const d=Math.abs(o.x-me.x),dir=o.x>me.x?IN.R:IN.L;let b=0;
   const far=me.hero===2?260:105;const tell=T.tell(1);if(tell>0&&tell<=9&&(T.allow&IN.b))return n%2?IN.a|IN.b:0;
   if(o.st==='move'&&s.aim>1&&o.t>40&&d<190)return o.x>me.x?IN.L:IN.R;
   if(d>far)b=dir;else if(n%9===0)b=IN.a;const cue=+document.querySelector('#skills').dataset.cue||0;if(cue===32)b=d>230?dir:n%12===0?32:0;else if(T.allow&IN.b&&n%14===0&&d<330)b|=IN.b,b&=~IN.a;if(T.allow&IN.s&&n%40===0&&d<200)b=IN.s;return b;};
 const walk=(x,z,d)=>{const R=G.roam,dx=x-R.x,dz=z-R.z,l=Math.hypot(dx,dz);if(l<d){G.input.ax=G.input.ay=0;return true;}const want=Math.atan2(-dz,dx);R.look+=Math.atan2(Math.sin(want-R.look),Math.cos(want-R.look))*0.12;const a=want-R.look;G.input.ax=-Math.sin(a);G.input.ay=Math.cos(a);return false;};
 return {n:()=>n,run(stopAt,max){let k=0;while(k<max){k++;n++;if(T.reel&&T.reel.on)T.reel.end();const w=T.where;if(w!==last){log.push([(n/60).toFixed(1),w,Math.round(G.s.p[0].hp),Math.round(G.s.p[0].x)].join('|'));last=w;}
  if(stopAt&&eval(stopAt))break;const N=T.now,st=N.step,s=G.s,me=s.p[0];let b=0;
  if(G.aim.on){const A=G.aim;if(A.t>1.1){const p=A.o.spots()[0].at.clone().project(G.cam);A.r={x:p.x*G.cam.aspect+(window.MISS||0),y:p.y};A.shoot();window.MISS=0;}}
  else if(G.bout&&G.bout.on){const o=s.p[1],d=Math.abs(o.x-me.x)-160;b=d>90?(o.x>me.x?IN.R:IN.L):n%9===0?IN.a:n%70===0?IN.b:0;}
  else if(N.lines||N.letter||st.do==='scroll'){if(n%(window.READ||120)===0)T.tap();}
  else if(st.do==='walk'){if(G.over)walk(st.to/100,0,0.5);else b=go(me,st.to);}
  else if(st.do==='explore'){const e=N.errand,Z=o=>o.z??-0.9;if(N.bout)b=fight(s,me);else if(!G.over){}else if(e&&e.do==='race')walk((e.back?e.spot.x:e.spot.race.to)/100,e.back?Z(e.spot):1,0.7);else if(e){if(walk(e.spot.x/100,Z(e.spot),1.1))b=n%30===0?IN.a:0;}
    else{const left=st.spots.filter(o=>o.letter!==undefined?!N.bag.letters.includes(o.letter):!o.gate&&!N.bag.done.includes(o.id)&&!talked[o.id]);const D=o=>Math.hypot(o.x/100-G.roam.x,Z(o)-G.roam.z);let t=left.sort((a,c)=>D(a)-D(c))[0]||st.spots.find(o=>o.gate);if(walk(t.x/100,Z(t),1.0)){b=n%20===0?IN.a:0;if(b&&N.near)talked[N.near.id]=1;}}}
  else if(st.do==='lamps'){const h=N.hint;if(h>=0){const x=(h-(st.n-1)/2)*230;const high=h===st.high;const k=T.now.team.findIndex(m=>m.h===(high?1:0));if(N.team[N.who].h!==(high?1:0)&&high&&k>=0){T.swap(k);}else{const to=high?x-310:x-50;if(Math.abs(to-me.x)>22)b=go(me,to)||(to>me.x?IN.R:IN.L);else if(me.face<0)b=IN.R;else b=n%50===0?IN.a:0;}}}
  
  else if(st.do==='learn'||st.do==='fight'||st.do==='duel'){b=fight(s,me);const g=T.now.team;if(st.title==='Cecilia fights from far away'&&N.who!==2)T.swap(2);if(T.allow&IN.c&&n%90===0)b=IN.c;if(g.length>1&&++sw%400===0&&st.title!=='Cecilia fights from far away'){const k=g.findIndex((m,i)=>i!==N.who&&m.hp>0);if(k>=0)T.swap(k);}}
  const c=N.carts&&N.carts[0];if(c&&Math.abs(c.x-me.x)<105&&(me.x-c.x)*c.dir>0)b=n%2?IN.D:0;if(window.EXTRA)b=window.EXTRA(b,N,n)??b;
  G.auto=b;G.skip(true);G.advance(1/60);}G.skip(false);return log.splice(0).join('\n')+' @'+last+' f'+n;}}};
