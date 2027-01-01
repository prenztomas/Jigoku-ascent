// What the five first fighters wear, layer upon layer: the thread or the hide itself, then folds, then dirt where dirt gathers, then the places rubbed pale by use.
// It follows `edge`, how far a point stands out (worked out when a model is built), so collars, cuffs, knuckles of armour and gun barrels wear the way real ones do. No pictures to load.
export const LAYERS = `int weave=0;vec2 cu=vec2(0.);float mid=1.-smoothstep(.0035,.0110,px),aa=px*.8+.0003;
if(part!=2&&!head&&px<.02){
  float grime=n3(b*vec3(17.,11.,17.))*.65+n3(b*47.)*.35,rub=smoothstep(.30,.72,vEdge*(.45+1.1*n3(b*86.)));vec3 k=vColor.rgb;
  float f1=n3(vec3(b.z*13.+b.y*2.6,b.y*4.2,b.x*13.))*.72+n3(vec3(b.z*29.,b.y*9.,b.x*29.))*.28,fold=smoothstep(.026,.004,abs(f1-.52))*(1.-smoothstep(.008,.024,px)),ridge=smoothstep(.045,.012,abs(f1-.580))*mid;
  float az=abs(b.z),arm=(uWho>1.5&&uWho<2.5)?step(.5,vMat.y)*step(.19,az):step(.19,az)*step(.98,b.y)*step(.02,(1.435-b.y)*.7071+(az-.215)*.7071),li=smoothstep(cut-.05,cut+.05,q);
  if(part==0){al*=.955+.09*n3(b*31.);al=mix(al,al*vec3(.90,.70,.66),smoothstep(.60,.85,n3(b*vec3(150.,120.,150.)))*.22*(1.-smoothstep(.0014,.0034,px)));}
  if(part==1){cu=clothUv(b,arm);bool dark=k.b<.24&&k.r<.24;
    if(uWho<.5){
      if(k.g>k.r*2.){weave=0;float s=thread((cu.y+.25*cu.x)/.0021,.4);al*=.93+.14*s*mid;al*=1.-.30*fold;al=mix(al,al*1.5+vec3(.02,.04,.03),rub*.55);al=mix(al,al*vec3(.60,.52,.45),smoothstep(.62,.80,grime)*.45);} // the sash: heavy silk
      else if(k.r>.6){al*=.86+.22*n3(b*70.);al=mix(al,vec3(.16,.11,.07),smoothstep(.45,.75,grime)*.55);al=mix(al,al*.35,smoothstep(.68,.76,n3(b*vec3(40.,160.,40.)))*.6*mid);} // rubber soles
      else if(!dark){weave=6;al*=cloth(6,cu,li,px).x;al*=(1.-.32*fold)*(1.+.12*ridge);al=mix(al,al*1.65+vec3(.012,.016,.026),rub*.80);al=mix(al,al*1.35+.008,smoothstep(.58,.80,n3(b*vec3(52.,30.,52.)))*.38*mid);al*=1.-.26*smoothstep(.55,.78,grime);
        if(vUvH.y<.98)al=mix(al,vec3(.42,.47,.60),stitch(vUvH.y*.04,cu.x+cu.y,.0150,px)*.8);}
      else{weave=6;al*=cloth(6,cu,li,px).x*(1.-.30*fold)*(1.+.25*ridge);al=mix(al,al*2.1+vec3(.010),rub*.6);if(b.y<.98){al=mix(al,al*1.9+vec3(.012,.011,.012),smoothstep(.09,.0,abs(b.y-.53))*step(.0,b.x)*.45*(.5+n3(b*60.)));float d=smoothstep(.40,.72,grime+.42*smoothstep(.50,.10,b.y));al=mix(al,vec3(.135,.098,.070),d*.42*smoothstep(.62,.30,b.y));}} // knees rubbed, station dust up to the shin
    }else if(uWho<1.5){
      bool hide=k.r>k.b*2.4&&k.g>k.r*.35;
      if(hide){weave=5;al*=cloth(5,cu,li,px).x;float cr=abs(n3(b*vec3(64.,46.,64.)+n3(b*150.)*.7)-.5);al=mix(al,al*.42,smoothstep(.028,.0,cr)*.62*mid);al*=1.-.34*fold;al=mix(al,vec3(.40,.215,.095),rub*.72);al=mix(al,al*1.35+vec3(.02,.01,.0),smoothstep(.62,.84,n3(b*vec3(40.,26.,40.)))*.42);al=mix(al,al*vec3(.46,.42,.42),smoothstep(.54,.80,grime)*.55);
        if(b.y<.32)al=mix(al,mix(vec3(.30,.20,.13),vec3(.07,.045,.03),n3(b*30.)),smoothstep(.45,.75,grime+.30*smoothstep(.10,.02,b.y)+.16*smoothstep(.08,.19,b.x))*.55); // boots: scuffed at the toe, mud at the welt
        if(b.y>.9&&vUvH.y<.98)al=mix(al,vec3(.44,.27,.13),stitch(vUvH.y*.04,cu.x+cu.y,.0170,px));if(b.y>.9&&vUvH.x<.98)al=mix(al,vec3(.36,.21,.10),stitch(vUvH.x*.03,cu.x+cu.y,.0060,px)*.7);}
      else if(k.b>k.r*1.25&&!dark){weave=6;float s=thread(cu.x/.0125,.10);al*=cloth(6,cu,li,px).x;al=mix(al,al*1.30+.01,s*.35*mid);al*=(1.-.26*fold)*(1.+.08*ridge);al=mix(al,al*1.45+.02,rub*.55);al*=1.-.24*smoothstep(.54,.78,grime);} // the old uniform shirt, a thin stripe in the weave
      else if(k.r>.4&&k.g<.25){float s=thread((cu.x+cu.y)/.0170,.30);al*=.90+.22*thread((cu.y-cu.x)/.0021,.4)*mid;al=mix(al,al*.62,s*.55*mid);al*=1.-.25*fold;al=mix(al,al*1.5+.02,rub*.5);}
      else if(dark){bool glove=az>.3&&b.y<1.30;weave=glove||b.y>.98?5:1;al*=cloth(weave,cu,li,px).x*(1.-.28*fold)*(1.+.30*ridge);al=mix(al,glove?vec3(.115,.085,.066):al*2.2+vec3(.010),rub*.70);if(b.y<.98)al=mix(al,vec3(.10,.080,.062),smoothstep(.50,.82,grime+.25*smoothstep(.62,.28,b.y))*.26);}
    }else if(uWho<2.5){
      if(k.r<.6){float s=thread((cu.y+cu.x*.5)/.0019,.4);al*=.965+.07*s*mid;float e=hemp(cu/.060);al=mix(al,al*1.13+.02,smoothstep(.050+aa*14.,.020,e)*.55*mid);al*=1.-.12*fold;} // the lining: watered silk
      else if(k.b<.5){float w=thread((cu.y+cu.x)/.0020,.45);al*=.84+.30*w*mid;al=mix(al,al*1.45+.05,rub*.6);}
      else{weave=2;vec2 w=cloth(2,cu*.92,li,px);al*=mix(1.,w.x,.62);al*=1.-.13*fold;al*=1.+.03*ridge;}
    }else if(uWho<5.5){
      bool gold=k.r>.8&&k.b<.45,pale=k.r>.8&&k.b>.8;
      if(pale){weave=6;al*=mix(1.,cloth(6,cu,li,px).x,.7);al*=(1.-.20*fold)*(1.+.03*ridge);al=mix(al,al*vec3(.80,.78,.80),smoothstep(.60,.84,grime)*.40);if(b.y<.40)al=mix(al,vec3(.40,.36,.33),smoothstep(.50,.78,grime+.25*smoothstep(.10,.02,b.y))*.40);}
      else if(gold){float w=thread((cu.y+cu.x)/.0021,.45);al*=.80+.36*w*mid;al=mix(al,al*1.5+.05,rub*.55);}
      else if(k.b>.7){float s=thread((cu.y+.2*cu.x)/.0021,.4);al*=.94+.12*s*mid;al*=1.-.22*fold;al=mix(al,al*1.25+.03,rub*.5);}
      else{bool shirt=b.y>1.02;weave=shirt?0:6;al*=shirt?.90+.22*thread(cu.x/.0062,.42)*mid:cloth(6,cu,li,px).x;al*=(1.-.28*fold)*(1.+.14*ridge);al=mix(al,al*1.8+.012,rub*.55);if(!shirt)al=mix(al,al*1.55+.012,smoothstep(.09,.0,abs(b.y-.53))*step(0.,b.x)*.40);}
    }else if(uWho<6.5){
      if(dark||k.b<.5&&k.r<.3){float v=thread(cu.x/.0044,.42);al*=.90+.22*v*mid;al*=1.-.16*fold;} // ribbed knit
      else if(k.b<.5){al*=.93+.13*thread((cu.y+cu.x*.3)/.0022,.4)*mid;al*=1.-.20*fold;al=mix(al,al*1.25+.04,rub*.6);}
      else if(k.g>.85){weave=6;al*=mix(1.,cloth(6,cu,li,px).x,.8);al*=1.-.12*fold;if(vUvH.y<.98)al=mix(al,vec3(.72,.40,.52),stitch(vUvH.y*.04,cu.x+cu.y,.0120,px)*.8);}
      else{weave=4;al*=cloth(4,cu,li,px).x;al*=1.-.16*fold;al=mix(al,al*1.12+.03,rub*.6);if(vUvH.y<.98)al=mix(al,vec3(.86,.80,.84),stitch(vUvH.y*.04,cu.x+cu.y,.0130,px)*.8);}
    }
    if(vIn>.5)al*=.86;
  }
  if(part==3){al*=.90+.20*n3(b*vec3(210.,60.,210.));al*=1.-.10*thread((b.y+b.x)/.0026,.4)*(1.-smoothstep(.0008,.0022,px));al=mix(al,vec3(.42,.33,.24),smoothstep(.50,.80,grime+.12*smoothstep(1.0,.90,b.y))*.50);}
  if(part==4&&!steel){bool gold=k.r>.7&&k.b<.45,iron=abs(k.r-k.b)<.12&&k.r>.25&&k.r<.75;
    if(gold||iron){float sc=n3(vec3(b.x*46.+b.y*610.,b.z*50.,b.y*46.-b.x*300.)),pit=n3(b*230.);al*=her?.95+.08*n3(b*64.):.88+.20*n3(b*64.);al=mix(al,al*1.7+.05,smoothstep(.76,.90,sc)*(her?.25:.55)*mid);al=mix(al,al*.40,smoothstep(.70,.86,pit)*(her?.10:.40)*mid);al=mix(al,al*(gold?vec3(.52,.36,.30):vec3(.46,.42,.44)),(1.-smoothstep(.35,.85,ao))*.55);al=mix(al,gold?vec3(1.,.80,.36):vec3(.66,.70,.76),rub*.75);} // scratched along the length, dark in the corners, bright where hands and holsters touch it
    else if(k.r>k.b*1.6){al*=.70+.55*n3(vec3(b.x*70.,b.y*310.,b.z*70.));al=mix(al,al*1.7+.03,rub*.6);}
    else if(k.g>k.r*1.8){al*=.80+.40*n3(b*vec3(120.,60.,120.));al=mix(al,al*1.7+.04,smoothstep(.030,.0,abs(n3(b*70.)-.5))*.35);}}
}
if(part==2&&vMat.y>.5&&px<.012){float st=n3(vec3(vUvH.x*34.,vUvH.y*2.4,floor(atan(b.z,b.x)*5.))),far=1.-smoothstep(.0016,.0050,px);al*=1.+(st-.5)*(her||wind?.26:.75)*far;} // single strands`;
/** the lie of the cloth and the beating of the metal, as height in metres, so light really runs over it */
export const LAYER_HEIGHT = `if(part==1){float h=n3(vec3(b.z*13.+b.y*2.6,b.y*4.2,b.x*13.))*.72+n3(vec3(b.z*29.,b.y*9.,b.x*29.))*.28,s=(uWho>1.5&&uWho<2.5||uWho>5.5&&uWho<6.5)?.45:1.;return s*(.0032*smoothstep(.040,.0,abs(h-.545))+.0011*n3(b*vec3(95.,62.,95.))+.00030*n3(b*330.));}
if(part==4)return .00042*n3(b*150.);`;

/** the same wear, over the cloth of everybody else: bosses, the men in their human shape, onis, the gang. Their own weave and pattern stay as they are underneath */
/** Leto's: an oiled work jacket, a washed-out hooded shirt, jeans, and the places where his own fire has been at them. A burnt hem goes black, and its edge never quite stops glowing */
export const STREET = `int weave=0;vec2 cu=vec2(0.);if(part==1){float mid=1.-smoothstep(.0035,.0110,px),az=abs(b.z),arm=step(.19,az)*step(.98,b.y)*step(.02,(1.435-b.y)*.7071+(az-.215)*.7071),li=smoothstep(cut-.05,cut+.05,q);cu=clothUv(b,arm);vec3 k=vColor.rgb;
  float f1=n3(vec3(b.z*13.+b.y*2.6,b.y*4.2,b.x*13.))*.72+n3(vec3(b.z*29.,b.y*9.,b.x*29.))*.28,fold=smoothstep(.026,.004,abs(f1-.52))*(1.-smoothstep(.008,.024,px)),grime=n3(b*vec3(17.,11.,17.))*.65+n3(b*47.)*.35,rub=smoothstep(.30,.72,vEdge*(.45+1.1*n3(b*86.)));
  bool red=k.r>k.g*2.,jean=k.b>k.r*1.25,hide=red&&k.g>k.b*1.3&&k.r<.45,pale=k.r>.7&&k.b>.6;
  if(jean){weave=1;float tw=thread((cu.x+cu.y*.6)/.0034,.42);al*=.82+.34*tw*mid;al=mix(al,al*2.5+vec3(.02,.03,.05),smoothstep(.10,.0,abs(b.y-.56))*step(0.,b.x)*.42*(.4+n3(b*40.)));al=mix(al,al*2.0+.02,smoothstep(.16,.02,abs(b.y-.80))*step(0.,b.x)*.28);al*=1.-.30*fold;al=mix(al,al*2.6+vec3(.03,.04,.05),rub*.8);float sm=abs(b.x+.005);al=mix(al,vec3(.34,.16,.045),stitch(sm,b.y,.0045,px)*step(.1,az));al=mix(al,vec3(.055,.040,.030),smoothstep(.50,.80,grime+.35*smoothstep(.30,.05,b.y))*.5);}
  else if(hide){weave=5;al*=cloth(5,cu,li,px).x*(1.-.3*fold);al=mix(al,vec3(.36,.19,.085),rub*.7);}
  else if(red){float rb=thread(cu.x/.0052,.40);al*=.88+.18*rb*mid;al*=1.-.24*fold;al=mix(al,al*1.35+.012,smoothstep(.55,.80,n3(b*vec3(9.,7.,9.)))*.35);al=mix(al,al*.55,smoothstep(.60,.82,grime)*.45);}
  else if(!pale){weave=6;al*=cloth(6,cu,li,px).x*(1.-.30*fold);al=mix(al,al*2.2+vec3(.03,.026,.022),rub*.85);al=mix(al,al*1.5+vec3(.012,.010,.008),smoothstep(.56,.80,n3(b*vec3(34.,20.,34.)))*.45*mid);al*=1.-.3*smoothstep(.55,.80,grime);if(b.y>.9&&vUvH.y<.98)al=mix(al,vec3(.36,.17,.05),stitch(vUvH.y*.04,cu.x+cu.y,.0125,px));}
  else al=mix(al,al*vec3(.55,.45,.36),smoothstep(.45,.75,grime)*.6);
  // where the fire has been
  float n1=n3(b*vec3(31.,26.,31.)),n2=n3(b*vec3(80.,70.,80.)),hm=1.-clamp(vUvH.y,0.,1.),bu=b.y>1.0||b.y<.30?hm*.85+(n1-.5)*.75+(n2-.5)*.30:0.;if(!red&&!pale&&b.y>1.02)bu=max(bu,smoothstep(.70,.86,n3(b*vec3(8.5,7.,8.5)))*.9+(n2-.5)*.2);
  float ch=smoothstep(.46,.60,bu);al=mix(al,vec3(.010,.008,.008),ch*.9);float ed=smoothstep(.10,.0,abs(bu-.50))*(.55+.45*sin(uTime*2.3+n1*30.+b.y*9.));kGlow+=vec3(1.7,.36,.035)*ed*ed*(.35+.9*uBlade)*step(px,.02);
}`;
export const WORN_IN = `if(part!=2&&!head&&px<.02){float near=1.-smoothstep(.0035,.0110,px),gr_=n3(b*vec3(17.,11.,17.))*.65+n3(b*47.)*.35,ru_=smoothstep(.30,.72,vEdge*(.45+1.1*n3(b*86.)));bool silk=uWho>7.5&&uWho<8.5||uWho>13.5&&uWho<14.5;
  float g1=n3(vec3(b.z*13.+b.y*2.6,b.y*4.2,b.x*13.))*.72+n3(vec3(b.z*29.,b.y*9.,b.x*29.))*.28,fo_=smoothstep(.026,.004,abs(g1-.52))*(1.-smoothstep(.008,.024,px)),lu=dot(al,vec3(.3,.6,.1));
  if(part==0)al=mix(al,al*vec3(.84,.74,.74),smoothstep(.60,.85,n3(b*vec3(150.,120.,150.)))*.24*(1.-smoothstep(.0014,.0034,px)));
  if(part==1){al*=1.-(silk?.12:.28)*fo_;al=mix(al,al*(lu<.05?2.0:1.45)+vec3(.012,.011,.011),ru_*(silk?.35:.70));if(!silk){al*=1.-.26*smoothstep(.55,.78,gr_);al=mix(al,al*1.35+.006,smoothstep(.60,.82,n3(b*vec3(52.,30.,52.)))*.30*near);if(b.y<.45)al=mix(al,vec3(.12,.090,.066),smoothstep(.52,.82,gr_+.30*smoothstep(.45,.05,b.y))*.35);}if(vIn>.5)al*=.84;}
  if(part==4&&!steel){float sc=n3(vec3(b.x*46.+b.y*610.,b.z*50.,b.y*46.-b.x*300.));al*=.90+.18*n3(b*64.);al=mix(al,al*1.7+.05,smoothstep(.78,.92,sc)*.45*near);al=mix(al,al*.45,smoothstep(.72,.88,n3(b*230.))*(silk?.12:.38)*near);al=mix(al,al*vec3(.50,.38,.34),(1.-smoothstep(.35,.85,ao))*.5);al=mix(al,al*1.6+.10,ru_*.6);}
  if(part==3)al=mix(al*(.92+.16*n3(b*vec3(210.,60.,210.))),vec3(.42,.33,.24),smoothstep(.52,.82,gr_)*.35);}`;
