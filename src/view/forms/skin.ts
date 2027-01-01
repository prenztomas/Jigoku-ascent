// What the enhanced forms do to a fighter's own skin, hair and clothes. It is painted over the finished colours in the fighter's shader, so the models stay as they are,
// and it climbs up the body from the feet while uForm goes from 0 to 1. Written with the places and colours of each model in mind, not with its points: a rebuilt model keeps its form.
// In reach: b (place on the resting body), part (0 skin, 1 cloth, 2 hair, 3 bandage, 4 metal and leather), head, al (the colour), q and cut (light), px (size of a pixel), n3 (noise), uTime.
const EDGE = `float fm=0.;vec3 fGlow=vec3(0.),fEdge=vec3(0.);if(uForm>0.){float lk=dot(al,vec3(.3,.59,.11)),aa=px*.8+.0004,wn=n3(b*9.);fm=smoothstep(0.,.10,uForm*2.25-b.y+(wn-.5)*.34-.12);float rim_=fm*(1.-fm)*4.;vec3 o0=al;`, END = `al=mix(o0,al,fm);fGlow=fGlow*fm+fEdge*rim_*1.6;}`;
/** calm lines that run with the body like water, for the jade ones: x the line, y the light around it */
const STREAM = `float az=abs(b.z),lim=step(.20,az)*step(b.y,1.42),run=mix(b.y,(b.y-az)*.7071,lim),across=mix(atan(b.x,b.z)*.16,atan(b.x,b.y+az-1.65)*.075,lim);`;
export const SKIN: Record<number, string> = {
  // ---- Kaouma. 1: Lord Reiki, 2: Kaima Supreme
  0: `if(uFormId<1.5){fEdge=vec3(.10,1.5,.62);${STREAM}bool green=vColor.g>vColor.r*1.9&&vColor.g>vColor.b*1.15;
      float w1=abs(across-.018*sin(run*17.+n3(b*6.)*2.)-.030),w2=abs(across+.020*sin(run*13.+1.7)+.038),ln=min(w1,w2)-.0024*(.4+.6*sin(run*31.)*sin(run*31.)),pul=.55+.45*sin(run*14.-uTime*3.4);
      if(part==0&&!head){al*=vec3(.96,1.0,.95);float m=smoothstep(aa,-aa,ln)*smoothstep(1.02,1.10,b.y+lim);al=mix(al,vec3(.02,.34,.17),m);fGlow+=vec3(.05,1.05,.45)*(m*.55+exp(-max(ln,0.)*190.)*.16)*pul*smoothstep(1.02,1.10,b.y+lim);}
      if(head&&part==0&&b.x>.05){float ck=length(vec2((abs(b.z)-.052)*.9,(b.y-1.630)*2.2-abs(b.z)*.35+.018))-.0035;float m=smoothstep(aa,-aa,abs(abs(b.z)-.050-.010*sin((b.y-1.62)*60.))-.0016)*step(1.600,b.y)*step(b.y,1.640);al=mix(al,vec3(.02,.42,.20),m);fGlow+=vec3(.05,1.1,.45)*m*.5;}
      if(part==2){float t=smoothstep(.35,1.,vUvH.y+(n3(vec3(vUvH.x*6.,vUvH.y*2.,floor(atan(b.z,b.x)*5.)))-.5)*.3);al=mix(al*1.1,vec3(.03,.75,.36),t);fGlow+=vec3(.02,.75,.32)*t*t*.55;}
      if(part==3){al=vec3(.72,.92,.80);float g=smoothstep(.62,.78,n3(vec3(across*90.,run*60.,2.)));fGlow+=vec3(.03,.8,.35)*g*.35*pul;}
      if(part==1||part==4){if(green){al=mix(vec3(.02,.40,.19),vec3(.45,.9,.62),smoothstep(.55,.95,n3(vec3(b.z*40.,b.y*7.,b.x*40.))));fGlow+=vec3(.01,.30,.13)*.30;}
        else if(lk>.35)al=mix(al,vec3(.55,.9,.7),.5);else{bool coat=vColor.b>.33;float c1=n3(vec3(b.z*11.,b.y*9.,b.x*11.)),v=abs(fract(c1*5.)-.5)*2.;al=coat?vec3(.010,.085,.062):vec3(.006,.020,.018);al*=.8+.5*n3(b*vec3(120.,60.,120.));
          float g=smoothstep(.10,.02,v)*(coat?1.:.35)*smoothstep(1.55,.55,b.y);al=mix(al,vec3(.04,.62,.32),g*.8);fGlow+=vec3(.02,.65,.28)*g*.30*pul;}}
    }else{fEdge=vec3(1.7,.06,.22);bool green=vColor.g>vColor.r*1.9&&vColor.g>vColor.b*1.15;
      if(part==0){float m1=n3(b*15.)*.6+n3(b*41.)*.4;al=lk*vec3(.62,.60,.66)*1.02;al*=.82+.34*m1;float v=abs(n3(b*vec3(20.,12.,20.)+n3(b*37.)*.9)-.5);if(!head){float vn=smoothstep(.026,.004,v)*smoothstep(1.30,.98,b.y+.3*step(.24,abs(b.z)))*.9;al=mix(al,vec3(.10,.012,.035),vn);fGlow+=vec3(1.1,.02,.07)*vn*(.22+.16*sin(uTime*5.+b.y*9.));}}
      if(part==2)al=mix(al*.7,vec3(.42,.006,.030),smoothstep(.45,.95,vUvH.y));
      if(part==3){al=vec3(.030,.018,.028)*(.7+.7*n3(b*60.));float r=smoothstep(.70,.80,n3(b*vec3(26.,60.,26.)));al=mix(al,vec3(.42,.01,.03),r);}
      if(part==1||part==4){if(green){al=mix(vec3(.24,.004,.016),vec3(.13,.012,.24),smoothstep(.95,.55,b.y));}else{bool coat=vColor.b>.33;al=coat?mix(vec3(.050,.010,.085),vec3(.016,.005,.026),smoothstep(.55,1.05,b.y)):vec3(.0085,.0065,.0100);al*=.72+.6*n3(b*vec3(110.,50.,110.));
          float t=n3(vec3(b.z*10.,b.y*6.-uTime*.6,b.x*10.)),low=smoothstep(1.02,.40,b.y);float em=smoothstep(.62,.80,t+low*.22)*low;al=mix(al,vec3(.085,.003,.012),em*.8);fGlow+=vec3(1.1,.04,.09)*smoothstep(.030,.004,abs(t-.60))*low*.40;}}
    }`,
  // ---- Nishoto, Guardian
  1: `fEdge=vec3(1.9,1.15,.28);float az=abs(b.z),t=(1.435-b.y)*.7071+(az-.215)*.7071,arm=step(.03,t)*step(.19,az)*step(.98,b.y+.2*step(.3,az));float an=mix(atan(b.z,b.x)*.17,atan(b.x,b.y+az-1.65)*.066,arm),up=mix(b.y,t,arm);
      bool brown=vColor.r>vColor.b*1.45,shirt=vColor.b>vColor.r&&vColor.b>.35,tie=vColor.r>vColor.g*2.6&&b.x>.05&&b.y>1.0,glove=arm>.5&&t>.50;
      if(part==1&&(brown&&arm>.5&&t>.075&&!glove||shirt||tie)){ // mail: rings through rings, every row half a ring on
        vec2 g=vec2(an,up)/vec2(.0118,.0092);float rw=floor(g.y);g.x+=.5*mod(rw,2.);vec2 f=fract(g)-.5;float r1=abs(length(f*vec2(1.,1.15))-.36),r2=abs(length((f-vec2(.5,.45*sign(f.y+.001)))*vec2(1.,1.15))-.36),far=1.-smoothstep(.0022,.0070,px),k=fwidth(g.y)*.5;float ring_=smoothstep(.13+k,.05,min(r1,r2));
        vec3 st=mix(vec3(.040,.043,.055),vec3(.50,.52,.58),ring_*(.55+.45*smoothstep(-.4,.4,f.y+f.x)));al=mix(vec3(.21,.22,.26)*(.86+.3*n3(b*70.)),st,far);al*=.82+.36*n3(vec3(an*30.,up*9.,3.));if(q>.80)fGlow+=vec3(.9,.72,.38)*ring_*far*.10;}
      else if(part==1&&brown){ // brigandine: dark red leather plates, riveted in rows, gold along every seam
        float row=up/.082,cl=an/.075;vec2 c=abs(fract(vec2(cl+.5*mod(floor(row),2.),row))-.5);float seam=min((.5-c.x)*.075,(.5-c.y)*.082);al=mix(vec3(.115,.020,.014),vec3(.185,.042,.020),n3(b*vec3(11.,7.,11.)));al*=.70+.55*n3(b*vec3(95.,70.,95.));
        al=mix(al,al*2.0+vec3(.03,.014,.006),smoothstep(.0060,.0010,abs(seam-.0052))*.55*smoothstep(.35,.7,n3(b*43.)));al=mix(al,vec3(.010,.005,.005),smoothstep(.0026+aa,.0006,seam));
        vec2 s_=vec2(min((.5-c.x)*.075-.0125,.03),(.5-c.y)*.082-.0125);float stud=length(s_)-.0052;al=mix(al,vec3(.62,.38,.08),smoothstep(aa,-aa,stud));al=mix(al,vec3(1.,.82,.42),smoothstep(aa,-aa,length(s_-vec2(.0012,.0016))-.0020));
        if(b.y<.98&&arm<.5){al=mix(vec3(.105,.016,.020),vec3(.165,.030,.030),n3(b*8.))*(.75+.45*n3(b*vec3(160.,60.,160.)));}}
      else if(part==1&&vColor.r<.25){al=vec3(.030,.026,.030)*(.7+.7*n3(b*vec3(90.,50.,90.)));if(b.y<.80&&b.y>.44&&b.x>.03){float p=max(abs(az-.112)-.040,abs(b.y-.515)-.045);al=mix(al,vec3(.24,.15,.075),0.);}}
      if(part==4||part==1&&b.y<.34){if(vColor.r>.7&&vColor.g>.5)al=vec3(.72,.44,.09);else{al=vec3(.085,.038,.020)*(.65+.8*n3(b*vec3(60.,40.,60.)));al=mix(al,al*2.4,smoothstep(.62,.8,n3(b*70.))*.4);}}
      if(part==2)al*=1.12;if(part==0)al=mix(al,al*vec3(1.08,1.0,.90),.6);`,
  // ---- Cecilia, Astral Spirit
  2: `fEdge=vec3(.75,.95,2.1);bool gold=vColor.r>.6&&vColor.b<vColor.r*.72,white=vColor.r>.75&&vColor.b>.75,sky=!gold&&!white&&vColor.b>vColor.r*1.2;
      if(part==0){al=mix(al,vec3(.80,.78,.95)*lk*1.42,.62);}
      if(part==2){float t=clamp(vUvH.y*.55+smoothstep(1.72,.95,b.y)*.65,0.,1.);al=mix(vec3(.010,.011,.045),mix(vec3(.05,.06,.30),vec3(.55,.66,1.),smoothstep(.62,1.,t)),smoothstep(.12,.85,t));vec3 g=floor(b*vec3(95.,80.,95.));float h_=hs(g);float s_=step(.988,h_)*smoothstep(.5,.1,length(fract(b*vec3(95.,80.,95.))-.5));fGlow+=vec3(.9,1.,1.5)*s_*(.6+.4*sin(uTime*3.+h_*90.))+vec3(.10,.16,.55)*t*t*.35;}
      if(part==1){float low=smoothstep(1.15,.16,b.y),slv=step(.5,vMat.y)*smoothstep(.25,.62,abs(b.z));low=max(low,slv*.8);if(gold){al=vec3(.80,.80,.94);fGlow+=vec3(.35,.42,.80)*.18;}
        else{vec3 a1=white?mix(vec3(.62,.66,.86),vec3(.020,.026,.130),smoothstep(.10,.75,low+(n3(b*5.)-.5)*.35)):mix(vec3(.050,.065,.270),vec3(.34,.42,.84),low*.8);al=a1*(.9+.2*n3(b*vec3(130.,60.,130.)));
          vec2 u=vec2(atan(b.z,b.x)*.30,b.y);float far=1.-smoothstep(.003,.010,px);vec2 c=u/.105;c.x+=.5*mod(floor(c.y),2.);vec2 id=floor(c);c=(fract(c)-.5)*.105;float ph=mod(id.x+id.y*2.,5.)/4.*2.-1.;float disc=length(c)-.0165,cut_=length(c-vec2(ph*.026,0.))-.0165;float moon=abs(ph)>.9?abs(disc)-.0012:max(disc,-cut_);float m=smoothstep(aa,-aa,moon)*far*step(.25,low);al=mix(al,vec3(.86,.88,1.),m*.85);fGlow+=vec3(.55,.68,1.4)*m*.22; // the moon, thin to full, woven into the cloth
          vec3 sp=b*vec3(120.,120.,120.);float h_=hs(floor(sp));float s_=step(.990,h_)*smoothstep(.5,.05,length(fract(sp)-.5))*smoothstep(.15,.6,low);fGlow+=vec3(.8,.95,1.6)*s_*(.55+.45*sin(uTime*2.6+h_*70.));float cl=smoothstep(.56,.70,n3(vec3(u*vec2(7.,16.)+vec2(uTime*.05,0.),4.)));al=mix(al,al*1.7+vec3(.02,.025,.08),cl*low*.5);}}
      if(part==4){al=vColor.b>vColor.r?vec3(.42,.55,1.):vec3(.78,.80,.98);fGlow+=vec3(.30,.40,.95)*.22;}`,
  // ---- Agario, Fujin
  5: `fEdge=vec3(1.3,1.6,1.9);bool gold=vColor.r>.6&&vColor.b<vColor.r*.72&&part!=2,white=vColor.r>.75&&vColor.b>.75,navy=vColor.b<.62&&vColor.b>vColor.r*1.2;
      float cu_=n3(vec3(b.z*7.,b.y*7.,b.x*7.)),sw=abs(fract(cu_*3.4)-.5)*2.;
      if(part==0){al=mix(al,lk*vec3(.92,1.0,1.10)*1.10,.55);if(!head&&abs(b.z)>.2){float az=abs(b.z),t=(1.435-b.y)*.7071+(az-.215)*.7071,u=atan(b.x,b.y+az-1.65)*.075;float w=abs(u-.026*sin(t*34.))-.0040*smoothstep(.04,.10,t)*smoothstep(.36,.26,t);al=mix(al,vec3(.012,.013,.018),smoothstep(aa,-aa,w)*step(.04,t)*step(t,.36));}}
      if(part==2){float t=smoothstep(.0,.9,vUvH.y);al=mix(vec3(.60,.64,.70),vec3(1.,1.,1.),t)*(.72+.36*n3(vec3(vUvH.x*24.,vUvH.y*2.,floor(atan(b.z,b.x)*9.))));fGlow+=vec3(.5,.62,.75)*t*.12;}
      if(part==1||part==4&&!(vMat.x>.5)){if(gold)al=vec3(.56,.60,.66);else if(white){al=mix(vec3(.88,.90,.94),vec3(.30,.33,.38),smoothstep(.95,.45,b.y)*.55);float l=smoothstep(.09+aa*40.,.03,sw)*(1.-smoothstep(.004,.014,px));al=mix(al,vec3(.020,.022,.030),l*.9);}
        else if(navy){al=vec3(.0095,.0100,.0135)*(.75+.6*n3(b*vec3(120.,60.,120.)));float l=smoothstep(.10+aa*40.,.03,sw)*(1.-smoothstep(.004,.014,px));al=mix(al,vec3(.52,.56,.62),l*.75);}else{al=mix(vec3(.62,.67,.74),vec3(.95,.97,1.),n3(vec3(b.z*30.,b.y*5.,b.x*30.)));fGlow+=vec3(.25,.32,.40)*.25;}}`,
};
/** goes in after all the painting, before the light. `who` is the fighter's number */
export const paintForm = (who: number) => SKIN[who] ? EDGE + SKIN[who] + END : '';
export const formLight = (who: number) => SKIN[who] ? 'if(uForm>0.)c+=fGlow;' : '';
