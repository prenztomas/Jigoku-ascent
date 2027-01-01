// Woven cloth for anybody's clothes, drawn in the shader: no pictures to load, and every thread fades out before it can shimmer.
// `cloth(kind, uv, light, near)` gives a factor for the flat colour and how much gold is in the thread. Pick a kind for a garment, call `clothUv` for the point
// on the body, and multiply. 1 wool in herringbone, 2 bridal silk with woven hemp leaves, 3 brocade, 4 felt, 5 leather, 6 plain linen.
export const CLOTH = `
float thread(float x,float w){return 1.-smoothstep(w,w+.12,abs(fract(x)-.5)*2.);}
/** metres round and along the garment, so the weave follows the arms and hangs straight down the skirts. arm: 1 on a sleeve */
vec2 clothUv(vec3 b,float arm){float az=abs(b.z);return arm>.5?vec2(atan(b.x,b.y+az-1.65)*.066,(az-b.y)*.7071+.9):vec2(atan(b.z,b.x+.005)*(.17+.10*smoothstep(.95,.4,b.y)),b.y);}
/** the distance to the nearest line of a hemp leaf star, cells one unit wide */
float hemp(vec2 p){p.x*=1.1547;vec2 c=vec2(p.x,p.y-.5*p.x);vec2 i=floor(c),f=c-i;float s=step(f.x+f.y,1.);vec2 q=s>.5?f:1.-f.yx;vec3 t=vec3(q.x,q.y,1.-q.x-q.y);float e=min(t.x,min(t.y,t.z));vec3 d=abs(t-t.yzx);float m=9.;if(t.z<=t.x&&t.z<=t.y||t.x<=t.y&&t.x<=t.z||true){float a=max(t.x,max(t.y,t.z));m=min(min(t.x>t.z&&t.y>t.z?d.x:9.,t.y>t.x&&t.z>t.x?d.y:9.),t.x>t.y&&t.z>t.y?d.z:9.);}return min(e,m*.5);}
vec2 cloth(int kind,vec2 u,float light,float px){
  // how far each size of detail can still be seen
  float fine=1.-smoothstep(.0007,.0019,px),mid=1.-smoothstep(.0045,.0110,px);float slub=n3(vec3(u.x*46.,u.y*900.,1.))*.5+n3(vec3(u.x*900.,u.y*46.,2.))*.5;
  if(kind==1){float col=u.x/.016,way=step(.5,fract(col*.5))*2.-1.,rib=thread((u.y+way*u.x)/.0052,.42),seam=smoothstep(.10,.0,abs(fract(col)-.5)*-1.+.5);float k=1.+(rib-.5)*.34*fine+(rib-.5)*.16*mid*(1.-fine)+way*.045*mid-.16*seam*mid;return vec2(k+(slub-.5)*.40*fine,0.);}
  if(kind==2){float e=hemp(u/.046),l=smoothstep(.060,.030,e),satin=thread(u.y/.0016,.4);float k=mix(1.,mix(.86,1.12,light),l*mid);return vec2(k*(1.+(satin-.5)*.07*fine)+(slub-.5)*.06*fine,0.);}
  if(kind==3){vec2 q=u/.034;q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q)-.5;float a=atan(f.y,f.x),r=length(f),fl=.30+.09*cos(a*5.),g=max(smoothstep(.05,.0,abs(r-fl)-.02),smoothstep(.10,.07,r));float d=abs(f.x)+abs(f.y);g=max(g,smoothstep(.05,.02,abs(d-.49)));float w=thread((u.y+u.x)/.0024,.4);return vec2(1.+(w-.5)*.30*fine+(slub-.5)*.12*fine,g*mid*(.80+.20*w));}
  if(kind==4){float h=n3(vec3(u*420.,3.))*.6+n3(vec3(u*1100.,5.))*.4;return vec2(1.+(h-.5)*.55*fine+(n3(vec3(u*70.,8.))-.5)*.16*mid,0.);}
  if(kind==5){vec2 q=u*260.;float c=abs(n3(vec3(q,1.))-.5)*2.,g=smoothstep(.0,.22,c);return vec2(mix(1.,.62+.5*g,fine)+(n3(vec3(u.x*30.,u.y*55.,4.))-.5)*.30*mid,0.);}
  float a=thread(u.x/.0030,.45),b_=thread(u.y/.0030,.45);return vec2(1.+(max(a,b_)-.6)*.20*fine+(slub-.5)*.22*fine,0.);}
/** a row of stitches beside a hem. d: metres from the hem, along: metres down it */
float stitch(float d,float along,float at,float px){float aa=px*.7+.0003;return smoothstep(aa,-aa,abs(d-at)-.0008)*step(.34,fract(along/.0085))*(1.-smoothstep(.0012,.0034,px));}
/** strokes of the pen where cloth turns from light to shade: q the light, cut where the shade begins */
float hatch(vec2 u,float q,float cut,float px){float w=thread((u.y*.8+u.x)/.0125+.35*n3(vec3(u*38.,6.)),.05+.55*smoothstep(cut+.13,cut-.02,q));return w*smoothstep(cut-.03,cut,q)*smoothstep(cut+.13,cut+.03,q)*(1.-smoothstep(.0030,.0075,px));}
`;
