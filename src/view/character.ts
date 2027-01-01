// A skinned character: loads the baked model, owns the toon material and the ink outline.
import * as THREE from 'three';
import { TAIL, TAIL_IN, Tails } from './tails';
import { BONES, BI, DIM } from './rig';
import { over } from './brush';
import { CLOTH } from './cloth'; import { LAYERS, LAYER_HEIGHT, STREET, WORN_IN } from './layers'; import { fine } from './fine';
import { Clear, joints } from './clear'; import { Drape, drape, DRAPE, DRAPE_IN } from './drape';
import { Poser, bindA, type Pose } from './poser';
import { formLight, paintForm } from './forms/skin';

const unpacked = new Map<object, Uint8Array>();
/** the models ship compressed; call this once before building characters */
export async function unpack(...ms: { data: string }[]) { await Promise.all(ms.map(async m => { const s = atob(m.data), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); unpacked.set(m, new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())); })); }
/** an expression: lips closed (0) or open (1), then how far to push that head's shapes */
export type Shape = readonly [open: number, a: number, b: number, c?: number];
/** e: how far the three expression shapes can move a point, when the model has them */
export interface Model { n: number; i: number; q: number; e?: number; data: string }
const geoCache = new Map<string, THREE.BufferGeometry>();
export function geometry(key: string, m: Model) {
  let g = geoCache.get(key); if (g) return g;
  const u = unpacked.get(m)!;
  let o = 0; const take = (bytes: number) => { const r = u.buffer.slice(o, o + bytes); o += Math.ceil(bytes / 4) * 4; return r; };
  g = new THREE.BufferGeometry();
  const p = new Int16Array(take(m.n * 6)), f = new Float32Array(p.length); for (let i = 0; i < p.length; i++) f[i] = p[i] / m.q;
  g.setAttribute('position', new THREE.BufferAttribute(f, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(take(m.n * 3)), 3, true));
  g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(take(m.n * 3)), 3, true));
  g.setAttribute('aMat', new THREE.BufferAttribute(new Uint8Array(take(m.n * 4)), 4, true));
  g.setAttribute('aUv', new THREE.BufferAttribute(new Uint8Array(take(m.n * 2)), 2, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(take(m.n * 4)), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(take(m.n * 4)), 4, true));
  for (const k of ['aExA', 'aExB', 'aExC']) g.setAttribute(k, new THREE.BufferAttribute(m.e ? new Int8Array(take(m.n * 4)) : new Int8Array(m.n * 4), 4, true));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(take(m.i * 4)), 1));
  g.setAttribute('aBind', g.getAttribute('position')); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3);
  geoCache.set(key, g); return g;
}
// light falls off in soft steps: a deep shadow, a half tone, a lit tone and a hot tone
const ramp = (() => { const N = 256, d = new Uint8Array(N), k: [number, number][] = [[0, 0.1], [0.44, 0.17], [0.5, 0.46], [0.62, 0.56], [0.68, 0.76], [0.82, 0.84], [0.88, 1], [1, 1.0]]; for (let i = 0; i < N; i++) { const x = i / (N - 1); let j = 0; while (j < k.length - 2 && k[j + 1][0] < x) j++; const [a, b] = [k[j], k[j + 1]]; d[i] = 255 * (a[1] + (b[1] - a[1]) * Math.min(1, (x - a[0]) / (b[0] - a[0]))); } const t = new THREE.DataTexture(d, N, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();

const HN = `float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
/** every lock bends along its length: the middle follows one spring, the tip a slower one, and the skull keeps them out */
const HAIR_IN = 'uniform vec3 uHairA,uHairB;uniform float uWind;attribute vec4 aExA,aExB,aExC;uniform vec3 uExp;', HAIR = `if(aMat.w*255.>190.)transformed+=(aExA.xyz*uExp.x+aExB.xyz*uExp.y+aExC.xyz*uExp.z)*.04;if(abs(aMat.w*255.-80.)<1.){float ht=aUv.y*(1.-.4*smoothstep(.10,.14,aBind.x)),h2=ht*ht;transformed+=uHairA*ht*(1.-ht*.6)+uHairB*h2;float ph=aBind.z*31.+aBind.y*23.;transformed+=vec3(-.6+.4*sin(uTime*5.3+ph),.35*sin(uTime*7.1+ph*1.7),.5*sin(uTime*4.1+ph*1.3))*uWind*h2;
  vec3 hq=(transformed-vec3(.052,1.708,0.))/vec3(.106,.090,.0785);float hl=length(hq);if(hl<1.03)transformed=vec3(.052,1.708,0.)+(transformed-vec3(.052,1.708,0.))*1.03/max(hl,.01);}`;
/** Mikouri's pigtails hang on joints of their own (tails.ts), the rest of her hair works like everyone's */
const bindD = BONES.map(b => new THREE.Vector3(...b.b).sub(new THREE.Vector3(...b.a)).normalize());
/** flesh over the joints. Skin that only follows its bones caves in at a bent elbow or knee and never tightens, so: the joint keeps its thickness, the biceps and the calf swell as they pull, the shoulder rounds up under a lifted arm. uBend: how far the left and right elbow, the left and right knee are bent, uLift: how high each upper arm is, all 0 to 1. Cloth goes along with what is under it */
const FLESH_IN = 'uniform vec4 uBend;uniform vec2 uLift;', FLESH = `if(aMat.w*255.<60.||abs(aMat.w*255.-120.)<20.){vec4 up_=vec4(0.),lo_=vec4(0.);vec2 ch_=vec2(0.);for(int i=0;i<4;i++){int b_=int(skinIndex[i]+.5);float w_=skinWeight[i];if(b_==${BI.upL})up_.x+=w_;else if(b_==${BI.upR})up_.y+=w_;else if(b_==${BI.thL})up_.z+=w_;else if(b_==${BI.thR})up_.w+=w_;else if(b_==${BI.foL})lo_.x+=w_;else if(b_==${BI.foR})lo_.y+=w_;else if(b_==${BI.shL})lo_.z+=w_;else if(b_==${BI.shR})lo_.w+=w_;else if(b_==${BI.chest}||b_==${BI.clL}||b_==${BI.clR})ch_+=w_;}
  vec4 j_=4.*up_*lo_*uBend;float al_=((${DIM.shoulderY}-aBind.y)+(abs(aBind.z)-${DIM.shoulderW}))*.7071,f_=smoothstep(-.03,.04,aBind.x),p_=0.;
  p_+=(j_.x+j_.y)*.0085+(j_.z+j_.w)*.013;
  p_+=dot(up_.xy,uBend.xy)*(.015*f_*exp(-pow((al_-.15)/.060,2.))+.005*(1.-f_)*exp(-pow((al_-.13)/.07,2.)))+dot(lo_.xy,uBend.xy)*.006*exp(-pow((al_-.35)/.055,2.));
  p_+=dot(up_.zw,uBend.zw)*.010*f_*exp(-pow((aBind.y-.68)/.11,2.))+dot(lo_.zw,uBend.zw)*.011*(1.-f_)*exp(-pow((aBind.y-.38)/.075,2.));
  p_+=4.*dot(up_.xy*ch_,uLift)*.012;
  transformed+=normalize(objectNormal)*p_*(aExB.w>.5?-1.:1.);}`;
const hairIn = (who: number) => (who === MIKOURI ? HAIR_IN + TAIL_IN : HAIR_IN) + FLESH_IN, hairMove = (who: number) => (who === MIKOURI ? `if(aExA.y>.5&&aMat.w*255.<90.)${TAIL}else{${HAIR}}` : HAIR) + FLESH;
/** a Lost Soul has no feet: it frays into the fog below the knee, and burns away from the ground up when it is freed. Below 0 nothing is drawn */
const FADE = `uniform float uFade;
#ifndef HASSOLID
#define HASSOLID
uniform float uSolid;
#endif
#ifdef SOUL
float n3(vec3 p);
float fadeAt(vec3 b,float t){return smoothstep(.16,.62,b.y)*.72+n3(vec3(b.x*13.,b.y*7.-t*1.3,b.z*13.))*.5-.34+uSolid*.5*step(uFade,.001)-uFade*(1.15-.35*b.y)*1.05;}
#endif
`;
/** what is known to lie under cloth is drawn a few centimetres further back than it is, so it can never flicker or cut through in a hard pose. */
/** leaves out the skin and shirts that lie well under a coat or a jacket (`deep` in tools/char/clean.py marks them), so no pose can push them through. A form that takes the clothes off sets `g.userData.bare` first */
const bury = (g: THREE.BufferGeometry) => { if (g.userData.buried || g.userData.bare) return; g.userData.buried = true; const I = g.index!.array, k = g.attributes.aExC, out: number[] = []; for (let i = 0; i < I.length; i += 3) if (Math.min(k.getW(I[i]), k.getW(I[i + 1]), k.getW(I[i + 2])) < 0.99) out.push(I[i], I[i + 1], I[i + 2]); g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1)); };
const UNDER = '\n{float back_=aExC.w*.060;if(back_>.001){vec4 pb_=projectionMatrix*(mvPosition-vec4(0.,0.,back_,0.));gl_Position.z=pb_.z/pb_.w*gl_Position.w;}}';
/** Guardian Nishoto carries other guns, and his tie is under the mail: the old ones shrink away */ const SWAP = (who: number) => who === 1 ? `if(uForm>.45&&(skinIndex.x==${BI.h1}.||skinIndex.x==${BI.h2}.||skinIndex.x==${BI.s1}.||skinIndex.x==${BI.s2}.))transformed=vec3(0.,.8,0.);` : '';
export interface Look { rim: THREE.Color; glow: THREE.Color }
/** how much narrower than the skeleton her shoulders are, each side */
const NARROW: Record<number, number> = { 2: 0.043, 6: 0.047, 8: 0.043, 10: -0.052, 11: -0.056, 12: -0.060, 13: -0.026, 14: 0.043 };
/** Agario's number everywhere: 3 is a Lost Soul and 4 the Station Master */
/** what the conductor's and the bride's clothes are made of. Give another fighter a line like these to dress them the same way */
const DRESS = `int weave=0;vec2 cu=vec2(0.);if(part==1){bool gown=bride||uWho>13.5&&uWho<14.5;float az=abs(b.z),arm=gown?step(.5,vMat.y):step(.19,az)*step(.98,b.y)*step(.02,(1.435-b.y)*.7071+(az-.215)*.7071);cu=clothUv(b,arm);
          bool red=vColor.r>vColor.g*2.2,black=vColor.r<.2,pale=vColor.g>.7;if(gown)weave=pale?2:black?1:b.y>1.02&&b.y<1.20&&arm<.5?3:2;else weave=black?(b.y>.52?1:5):pale?6:red?4:1;
          float li=smoothstep(cut-.05,cut+.05,q)*step(.0,1.);vec2 w=cloth(weave,cu,li,px);al*=w.x;al=mix(al,vec3(.76,.43,.065),w.y*.9);
          float hem=vUvH.y*.04;if(!bride&&weave==1&&vUvH.y<.98&&(b.y<1.36||arm>.5))al=mix(al,gown||uWho>15.5?vec3(.30,.018,.030):uWho>9.5&&uWho<13.5?vec3(.40,.030,.045):vec3(.42,.33,.62),stitch(hem,cu.x+cu.y,.0165,px));if(bride&&pale&&vUvH.y<.98)al=mix(al,vec3(.76,.43,.065),stitch(hem,cu.x+cu.y,.0120,px));
          if(gown&&!bride&&black)al=mix(al,vec3(.200,.010,.026),smoothstep(.66,.20,b.y+.05*sin(atan(b.z,b.x)*9.))*.6*step(arm,.5)); // the red climbs up from her hem
          if(bride&&pale){vec2 k=arm>.5?vec2(cu.x-.0,(az-b.y)*.7071+.640):vec2(az-.112,b.y-1.375);if(b.x<-.02&&arm<.5)k=vec2(b.z,b.y-1.40);float aa=px*.7+.0004,r=length(k),e=abs(r-.0215)-.0014;
            e=min(e,max(r-.0195,min(abs(k.y+.002-.0085*cos(k.x*95.))-.0016,min(abs(k.y-.0065-.0085*cos(k.x*95.))-.0009,max(abs(abs(k.x)-.0085)-.0013,abs(k.y+.004)-.009)))));al=mix(al,vec3(.60,.03,.06),smoothstep(aa,-aa,e));} // her crest: an arched bridge in a ring
        }`;
/** Mang Kanor's clothes: a check woven of dark blue and gray with a thin yellow thread, stained white cotton, and everything else plaited by hand */
const FARM = `int weave=0;vec2 cu=vec2(0.);if(part==1){float az=abs(b.z),t_=(1.435-b.y)*.7071+(az-.215)*.7071,arm=step(.19,az)*step(.98,b.y)*step(.0,t_)*step(abs(az-.215-1.435+b.y),.13)*step(b.y,1.60);vec3 k=vColor.rgb;cu=clothUv(b,arm);float aa=px*.8+.0003,mid=1.-smoothstep(.004,.012,px);
  float li=smoothstep(cut-.05,cut+.05,q),grime=n3(b*vec3(17.,11.,17.))*.65+n3(b*47.)*.35;
  // folds: thin dark lines that run down the cloth, a lighter ridge beside each
  float f1=n3(vec3(b.z*13.+b.y*2.6,b.y*4.2,b.x*13.))*.72+n3(vec3(b.z*29.,b.y*9.,b.x*29.))*.28,fold=smoothstep(.030,.004,abs(f1-.52)),ridge=smoothstep(.050,.015,abs(f1-.585));fold*=1.-smoothstep(.010,.030,px);
  #define BAND(X,W) (smoothstep(W*.5+aa*18.,W*.5-aa*18.,abs(fract(X)-.5)))
  if(k.b>k.r*1.6){weave=1;vec2 g=cu/vec2(.066,.066);g+=.05*vec2(n3(vec3(b.y*9.,b.x*7.,b.z*7.)),n3(vec3(b.z*9.,b.x*9.,3.)));float u=BAND(g.x,.46),v=BAND(g.y,.46);
    vec3 navy=vec3(.011,.020,.056),blue=vec3(.034,.056,.125),gray=vec3(.185,.200,.232);al=mix(navy,blue,u+v-2.*u*v);al=mix(al,gray,u*v);
    float ln=max(BAND(g.x+.5,.055),BAND(g.y+.5,.055));al=mix(al,vec3(.60,.36,.045),ln*.70);float ln2=max(BAND(g.x,.05),BAND(g.y,.05));al=mix(al,vec3(.40,.43,.50),ln2*.55);
    vec2 w=cloth(6,cu,li,px);al*=w.x*(1.-.42*fold)*(1.+.20*ridge);al*=1.-.22*smoothstep(.55,.75,grime);al=mix(al,al*1.35+vec3(.018),smoothstep(.60,.80,n3(b*vec3(60.,34.,60.)))*.45*mid); // brushed flannel, worn pale in places
    if(b.x>0.&&arm<.5){vec2 p=mat2(.992,.125,-.125,.992)*vec2(b.z-.148,b.y-1.165);float d=max(abs(p.x)-.034-.003*sin(b.y*80.),abs(p.y)-.040-.003*sin(b.z*95.));al=mix(al,vec3(.052,.080,.150)*(.82+.36*n3(b*140.))*w.x,smoothstep(aa,-aa,d));al=mix(al,vec3(.010,.014,.030),.8*smoothstep(aa+.0012,.0,abs(d)));al=mix(al,vec3(.72,.47,.09),stitch(-d,abs(p.x)-.034>abs(p.y)-.040?p.y:p.x,.0065,px*.45));} // a patch somebody sewed on for him
    if(arm<.5&&b.y<1.0)al=mix(al,al*1.7+vec3(.03),smoothstep(.62,.80,n3(vec3(cu*vec2(420.,60.),2.)))*smoothstep(.86,.80,b.y)*mid);}
  else if(k.g>.83){weave=6;al*=vec3(.93,.87,.76)*cloth(6,cu,li,px).x;float d=smoothstep(.46,.72,grime+.32*smoothstep(1.12,.84,b.y)+.10*smoothstep(1.36,1.46,b.y));al=mix(al,vec3(.33,.215,.105),d*.80);al*=1.-.12*smoothstep(.35,.6,grime);al*=1.-.30*fold;al*=1.+.05*ridge;al=mix(al,vec3(.24,.15,.075),.55*smoothstep(.74,.80,n3(b*150.))*smoothstep(1.25,.85,b.y));
    if(b.x>0.&&az<.075&&b.y>1.12&&b.y<1.46){float g=abs(az-.030),l=fract(b.y/.024)-.5;float leaf=length(vec2(az-.030-.0055*(1.-abs(l)*1.2),l*.024)*vec2(1.6,1.))-.0048;al=mix(al,vec3(.74,.46,.07),max(smoothstep(aa,-aa,g-.0010),smoothstep(aa,-aa,leaf))*.85);}} // an ear of wheat embroidered down each side of the buttons
  else if(k.b>.55&&k.r>k.b*1.25){weave=6;al*=cloth(6,cu,li,px).x;al=mix(al,vec3(.42,.29,.15),smoothstep(.52,.74,grime)*.45);al*=1.-.26*fold;float dt=length((fract(cu/.021+vec2(.5*mod(floor(cu.y/.021),2.),0.))-.5))-.13;al=mix(al,vec3(.62,.36,.07),smoothstep(aa*40.,-aa*40.,dt)*.55*mid);}
  else if(k.b>k.r&&k.r>.5){float y=vUvH.y,x=vUvH.x,e=.80+.05*sin(x*19.)+.03*sin(x*47.);al=mix(vec3(.105,.115,.130),vec3(.62,.66,.70),smoothstep(e-.03,e+.03,y));al=mix(al,vec3(.17,.105,.06),.55*step(y,e)*smoothstep(.62,.80,n3(vec3(x*15.,y*4.,1.)))*smoothstep(.45,.0,x));al*=.86+.28*n3(vec3(x*3.,y*46.,4.));float hm=n3(vec3(x*26.,y*7.,9.));al*=.86+.30*smoothstep(.35,.65,hm)*step(y,e)+.14*step(e,y);float st=abs(x-.40),ln=smoothstep(.030,.010,abs(y-.30))*step(.06,x)*step(x,.74);al=mix(al,vec3(.62,.40,.09),ln*.7);float lf=fract(x*22.),lv=length(vec2((lf-.5)*.9,(abs(y-.30)-.09-.05*lf)*7.))-.30;al=mix(al,vec3(.62,.40,.09),smoothstep(.10,-.05,lv)*step(.10,x)*step(x,.70)*.65);} // hammered, nicked and stained, with an ear of wheat scratched along the flat
  else if(b.y>1.66&&k.r>.5&&k.b<.45&&k.g<.72&&b.x>-.29&&k.r-k.g<.17&&length(vec2(b.x-.03,b.z))<.30){ // the salakot: strips of bamboo crossed over and under, ribs from the crown to the rim
    vec2 h=vec2(b.x-.030,b.z);float r=length(h),a=atan(h.y,h.x)*30./6.2832,rw=r/.0125,odd=mod(floor(rw),2.),ax=fract(a*2.+odd*.5),ry=fract(rw);rw=r/.0092;float na=floor(r/.045)*12.+20.,q1=atan(h.y,h.x)/6.2832*na;vec2 ce=vec2(floor(q1),floor(rw)),f_=vec2(fract(q1),fract(rw));float par=mod(ce.x+ce.y,2.),bow=par>.5?sin(f_.x*3.1416):sin(f_.y*3.1416),side=par>.5?f_.y:f_.x;float tone=(par>.5?1.06:.80)*(.86+.28*n3(vec3(ce*1.7,2.)));al*=mix(.92,tone*(.70+.40*sqrt(bow)),mid);al=mix(al,al*vec3(.45,.33,.22),mid*.8*(1.-smoothstep(0.,.10,side)*smoothstep(1.,.90,side)));al=mix(al,vec3(.30,.16,.05),.55*smoothstep(.10,.04,abs(fract(r/.045)-.5)*0.+fract(r/.045))*step(.03,r));float rib=smoothstep(.060,.030,abs(fract(a*.5)-.5)*r*2.*3.1416/.27);al=mix(al,vec3(.33,.17,.05),rib*step(.03,r)*.0);}
  else if(k.r>.55&&k.r<.70&&k.b<.30&&b.x<-.12&&b.y<1.47){ // the basket: flat splints over and under upright stakes
    vec2 h=vec2(b.x+.335+.10*(b.y-1.2),b.z);float a=atan(h.y,h.x)*26./3.1416,rw=b.y/.0165,odd=mod(floor(rw),2.),ax=fract(a*.5+odd*.5),ry=fract(rw);float bow=sin(ax*3.1416);float edge=smoothstep(.0,.16,ry)*smoothstep(1.,.84,ry);al*=.72+.42*n3(vec3(floor(a*.5+odd*.5)*3.,floor(rw)*1.7,5.));al*=.62+.55*bow;al=mix(al*vec3(.30,.22,.18),al,mix(1.,edge,mid));al*=.84+.32*n3(vec3(a*3.,b.y*420.,1.));}
  else if(k.r<.52){vec2 w=cloth(k.g>.24?6:5,cu,li,px);al*=w.x;if(b.y<1.02&&k.g>.24){float d=smoothstep(.50,.76,grime+.28*smoothstep(.62,.30,b.y));al=mix(al,vec3(.20,.125,.065),d*.42);al*=(1.-.30*fold)*(1.+.12*ridge);al=mix(al,al*1.5+vec3(.012,.008,.004),smoothstep(.08,.0,abs(b.y-.52))*step(0.,b.x)*.45);al=mix(al,vec3(.115,.066,.032),.8*smoothstep(.70,.76,n3(b*120.))*smoothstep(.74,.34,b.y)); // knees rubbed pale, mud up to the shin
    if(b.x>0.){vec2 p=mat2(.985,-.17,.17,.985)*vec2(b.z-.115,b.y-.545);float d_=max(abs(p.x)-.042-.003*sin(b.y*75.),abs(p.y)-.052-.004*sin(b.z*85.));al=mix(al,vec3(.300,.190,.085)*(.8+.4*n3(b*130.))*w.x,smoothstep(aa,-aa,d_));al=mix(al,vec3(.035,.018,.008),.8*smoothstep(aa+.0014,.0,abs(d_)));al=mix(al,vec3(.80,.68,.42),stitch(-d_,abs(p.x)-.042>abs(p.y)-.052?p.y:p.x,.0070,px*.45));}}
    else al*=.72+.56*n3(vec3(b.x*70.,b.y*16.,b.z*70.));}
  else{al*=.82+.36*n3(b*90.);al*=.80+.40*thread((b.y+b.x*.7+b.z*.7)/.0045,.45)*mid+.1;}
}`;
export const AGARIO = 5, MIKOURI = 6, /** the two bosses as the people they were */ CONDUCTOR = 7, HASHI = 8, KANOR = 9, /** the thief of Circle 4 */ LETO = 17, /** the biggest man in the Kaimaren Quarter */ GORO = 10, /** the three hellspawn guards of Circle 1 */ GENBA = 11, DOBU = 12, HIBACHI = 13, /** the Kaimaren: who runs it, the twins, and everybody else */ SHIZUE = 14, ITO = 15, KAIMAREN = 16;
/** the first five, whose clothes are layered in layers.ts */ const dressed = (who: number) => who < 3 || who === AGARIO || who === MIKOURI;
/** built on the same slender body as Cecilia, with wide sleeves */ const lady = (who: number) => who === 2 || who === HASHI || who === SHIZUE;
/** where his scabbard hangs, in the resting body: the middle of the hilt, the way the blade points, and the way its back faces */
/** where Leto's whip hangs when it is coiled up */ const COIL = new THREE.Vector3(-0.02, 0.90, -0.205);
const HILT = new THREE.Vector3(0.235, 1.085, -0.135), DOWN = new THREE.Vector3(-0.86, -0.40, -0.30).normalize(), BACK = new THREE.Vector3(-0.40, 0.90, 0).negate();
/** the three hellspawn guards. Thick mottled hide with pores and old scars, tiger fur that still has its stripes, horn that darkens to the tip, and cloth that has seen a lot of service */
const ONI = `int weave=0;vec2 cu=vec2(0.);bool blue=uWho>11.5&&uWho<12.5;float mid=1.-smoothstep(.004,.013,px),aa=px*.8+.0003;
if(part==0){float m1=n3(b*13.)*.6+n3(b*34.)*.4,far=1.-smoothstep(.0016,.0045,px);al*=.86+.30*m1;if(!head){float up=smoothstep(1.20,1.46,b.y)*smoothstep(.03,-.10,b.x)+.8*smoothstep(1.05,1.0,b.y);al=mix(al,al*(blue?vec3(.45,.50,.72):vec3(.62,.40,.40)),clamp(up,0.,1.)*.55);}
  vec3 g=b*vec3(150.,120.,150.);float pore=n3(g);al*=1.-.34*smoothstep(.62,.80,pore)*far;al=mix(al,al*1.35+.01,smoothstep(.74,.90,n3(b*82.+4.))*.45*mid);
  if(!head){float v=n3(vec3(b.x*21.,b.y*11.,b.z*21.)+n3(b*40.)*.8);al=mix(al,al*(blue?vec3(.52,.60,.92):vec3(.55,.34,.46)),smoothstep(.030,.006,abs(v-.5))*.55*mid); // veins
    #define CUT(P,Q,W) {vec3 pa=b-(P),ba=(Q)-(P);float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.),d=length(pa-ba*h)-(W)*(1.-abs(h-.5)*1.4);al=mix(al,al*1.55+vec3(.05,.035,.03),smoothstep(aa,-aa,d));al=mix(al,al*.45,smoothstep(aa+.0016,.0,abs(d))*.6);}
    if(uWho<11.5){CUT(vec3(.17,1.37,-.10),vec3(.20,1.22,.05),.0075)CUT(vec3(.17,1.31,-.12),vec3(.20,1.18,.01),.0055)}else if(blue){CUT(vec3(.24,1.18,.08),vec3(.27,1.06,.13),.0075)}
    CUT(vec3(.06,1.33,-.30),vec3(.09,1.26,-.36),.0060)CUT(vec3(.05,1.27,.36),vec3(.06,1.20,.42),.0055)}}
if(part==4&&vColor.r>.8&&vColor.b<.70&&vColor.b>.5){float t=vUvH.y,r=n3(vec3(vUvH.x*30.,t*5.,2.));al*=.80+.34*r;al=mix(al,vec3(.060,.040,.034),smoothstep(.42,1.,t+.12*(r-.5))*.92);al=mix(al,vec3(.20,.11,.06),smoothstep(.16,.0,t)*.7);al*=1.-.30*smoothstep(.75,.95,fract(t*13.+.25*r))*step(t,.7)*mid;} // rings of growth, a dark tip
else if(part==4){al*=.80+.36*n3(b*vec3(60.,60.,60.));al=mix(al,al*.35,smoothstep(.62,.80,n3(b*95.))*.6*mid);} // worn metal
if(part==1){float az=abs(b.z),arm=step(.19,az)*step(.98,b.y)*step(.02,(1.435-b.y)*.7071+(az-.215)*.7071);cu=clothUv(b,arm);vec3 k=vColor.rgb;bool hide=k.r>.78&&k.g>.5&&k.g<.68&&k.b<.35,skinny=k.r<.45&&k.r>.28&&k.r>k.b*1.8;float grime=n3(b*vec3(17.,11.,17.))*.65+n3(b*47.)*.35,f1=n3(vec3(b.z*13.+b.y*2.6,b.y*4.2,b.x*13.))*.72+n3(vec3(b.z*29.,b.y*9.,b.x*29.))*.28,fold=smoothstep(.030,.004,abs(f1-.52))*(1.-smoothstep(.010,.030,px));
  if(hide){vec2 u=vec2(atan(b.z,b.x)*.27,b.y);float w=n3(vec3(u*vec2(9.,14.),1.)),row=u.y*15.5+w*1.6+.45*sin(u.x*9.),id=floor(row),f=abs(fract(row)-.5)*2.,run=n3(vec3(u.x*8.+id*3.7,id*1.3,5.));float st=smoothstep(.10+aa*8.,-.10-aa*8.,f-(run-.24)*1.9);
    float hair=n3(vec3(u.x*900.,u.y*95.,1.))*.6+n3(vec3(u.x*420.,u.y*46.,4.))*.4;al=mix(al*vec3(.92,.80,.70),vec3(.74,.50,.24),smoothstep(.58,.80,n3(vec3(u*5.,8.)))*.45);al=mix(al,vec3(.028,.018,.020),st);al*=mix(1.,.68+.62*hair,mid);al=mix(al,vec3(.34,.21,.10),smoothstep(.60,.80,grime)*.4);}
  else if(skinny){weave=5;al*=cloth(5,cu,smoothstep(cut-.05,cut+.05,q),px).x;al=mix(al,al*1.8+.01,smoothstep(.62,.78,n3(b*60.))*.4*mid);al*=1.-.3*fold;}
  else{bool red=k.r>k.g*2.2,pale=k.g>.7;weave=pale?6:red?4:1;vec2 w=cloth(weave,cu,smoothstep(cut-.05,cut+.05,q),px);al*=w.x;al*=1.-.34*fold;al*=1.-.30*smoothstep(.55,.78,grime);al=mix(al,al*1.5+vec3(.014),smoothstep(.62,.82,n3(b*vec3(52.,30.,52.)))*.35*mid);
    if(pale&&b.y<1.05){float s=smoothstep(.44,.70,grime+.42*smoothstep(.95,.60,b.y));al=mix(al,vec3(.20,.115,.060),s*.75);al=mix(al,vec3(.030,.020,.018),smoothstep(.70,.62,b.y+.05*n3(b*30.))*.8);}else if(pale)al=mix(al,vec3(.42,.30,.17),smoothstep(.48,.72,grime)*.5); // scorched along the bottom
    if(weave==1&&vUvH.y<.98)al=mix(al,vec3(.50,.36,.13),stitch(vUvH.y*.04,cu.x+cu.y,.0165,px));}
}`;
export class Character {
  group = new THREE.Group(); poser = new Poser(); mesh: THREE.SkinnedMesh; ink: THREE.SkinnedMesh; flames: THREE.SkinnedMesh[];
  u = { uBend: { value: new THREE.Vector4() }, uLift: { value: new THREE.Vector2() }, uSkin: { value: new THREE.Color('#a8262c') }, /** 1: a solid body in uSkin instead of black glass */ uSolid: { value: 0 }, uRim: { value: new THREE.Color('#7fd8d0') }, uGlow: { value: 1 }, uFlash: { value: 0 }, uFlashCol: { value: new THREE.Color('#ffffff') }, uFace: { value: null as THREE.Texture | null }, uInk: { value: 0.0040 }, uTime: { value: 0 }, uAura: { value: 0 }, uAuraCol: { value: new THREE.Color('#36e07a') }, uKaima: { value: 0 }, uOpen: { value: 0 }, uShout: { value: 0 }, uExp: { value: new THREE.Vector3() }, uHairA: { value: new THREE.Vector3() }, uHairB: { value: new THREE.Vector3() }, uWind: { value: 0 }, uFaceL: { value: new THREE.Vector3(0.5, 0.62, 0.72).normalize() }, uSide: { value: 1 }, uFlame: { value: 0 }, uFlameA: { value: new THREE.Color('#e01838') }, uFlameB: { value: new THREE.Color('#5a18c8') }, uFaceK: { value: null as THREE.Texture | null }, /** Agario's sword: 0 dark blue steel, 1 lit through with wind */ uBlade: { value: 0 }, uWho: { value: 0 }, /** Lost Souls only: 0 there, 1 gone */ uFade: { value: 0 }, /** enhanced forms: how far the change has climbed, 0 to 1, and which one it is */ uForm: { value: 0 }, uFormId: { value: 0 } };
  /** open hands closed round something, in radians at the knuckles */ grip = 0;
  headScale = 1.06; // a touch large, as figures are drawn
  /** how far the head sits down into the neck, in metres. The shared skeleton's neck reads as too long, so every fighter gets this unless they set their own */
  neck = 0.018;
   private hair = [0, 1].map(() => ({ x: new THREE.Vector3(), v: new THREE.Vector3() })); private hat = new THREE.Vector3(NaN); private bones: THREE.Bone[];
  constructor(key: string, model: Model, face: THREE.Texture, faceK: THREE.Texture | null = null, who = 0) {
    this.u.uWho.value = who; if (lady(who)) { this.headScale = 1.13; this.neck = 0.028; } if (who === MIKOURI) { this.headScale = 1.42; this.neck = 0.03; this.tails = new Tails(new THREE.Vector3(0.0084, 1.7631, 0.0792), bindA[4]); } this.arm(false);
    const geo = geometry(key, model); joints(geo, lady(who) || who === MIKOURI, lady(who)); const worn = who !== GORO; if (worn) { drape(geo, who); this.drape = new Drape(); } this.u.uFace.value = face; this.u.uFaceK.value = faceK;
    this.bones = BONES.map((_b, i) => { const b = new THREE.Bone(); b.position.copy(bindA[i]); return b; });
    const skel = new THREE.Skeleton(this.bones, BONES.map((_b, i) => new THREE.Matrix4().makeTranslation(-bindA[i].x, -bindA[i].y, -bindA[i].z)));
    const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide }); if (who === MIKOURI) mat.defines = { ...mat.defines, TAILS: '' }; if (who > 6) mat.defines = { ...mat.defines, [`WEAR${who}`]: '' }; /* their cloth is painted by different code, and without a mark of its own three.js would hand them the first fighter's */ if (who === 3) { mat.defines = { ...mat.defines, SOUL: '' }; Object.assign(mat, over, { side: THREE.FrontSide, depthWrite: true }); } // a Lost Soul can be seen through
    if (worn) mat.defines = { ...mat.defines, LOOSE: '' };
    if (paintForm(who)) mat.defines = { ...mat.defines, [`FORM${who}`]: '' };
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u, this.drape?.u, this.tails && { uTailP: { value: this.tails.p }, uTailR: { value: this.tails.r }, uTailQ: { value: this.tails.q }, uFlow: this.tails.flow });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMat;attribute vec2 aUv;attribute vec3 aBind;varying vec4 vMat;varying vec2 vUvH;varying vec3 vBind;varying vec3 vBN;varying float vEdge,vIn;uniform float uForm,uShout,uTime;'+DRAPE_IN+hairIn(who)).replace('#include <skinning_vertex>', DRAPE).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAP(who) + '{float hp=floor(aMat.w*255./40.+.5);if(hp>4.5&&hp!=5.+uShout)transformed=vec3(0.,1.7,0.);}vMat=aMat;vUvH=aUv;vBind=aBind;vBN=normal;vEdge=aExA.w;vIn=aExB.w;'+hairMove(who)).replace('#include <project_vertex>', `#include <project_vertex>${UNDER}`);
      s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vIn>.5&&!gl_FrontFacing)discard; /* the inner side of cloth, seen from behind, is only ever a fold pushed out through the outer side */');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vMat;varying vec2 vUvH;varying vec3 vBind;varying vec3 vBN;varying float vEdge,vIn;uniform vec3 uRim,uFlashCol,uAuraCol,uSkin;uniform float uForm,uFormId,uGlow,uFlash,uTime,uAura,uKaima,uOpen,uSide,uShout,uWho,uBlade;uniform vec3 uFaceL;uniform sampler2D uFace,uFaceK;vec3 kGlow;${FADE}
        float gH;vec3 gHair;
        float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
        float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}${who > 6 || dressed(who) ? CLOTH : ''}
        // fine surface height, by material: skin, cloth, hair, bandage, leather
        float relief(int part,vec3 b){
          if(part==3){float arm=step(.3,abs(b.z));float q=fract(mix(b.y*27.+b.x*5.,(abs(b.z)-b.y)*27.+b.x*7.,arm)+.12*n3(b*30.));return smoothstep(0.,.16,q)*(1.-q*.55)*.0065;}
          ${who !== 3 && who !== 4 ? LAYER_HEIGHT : ''}
          return 0.;}
        float tri(float x){return abs(fract(x)-.5)*2.;}
        // Kaima's marks: torn claw strokes around the arms, ribs and throat. x = ink, y = burning edge
        vec2 kMarks(vec3 b){float z=abs(b.z),d=9.;
          if(z>.2){float t=(z-.19)*.7071+(1.42-b.y)*.7071,a=atan(b.x,b.y+z-1.61);float j=.016*tri(a*.95)+.006*tri(a*2.9);
            d=min(d,abs(t-.12-j*1.6)-.013*tri(a*.32+.2));d=min(d,abs(t-.165-j*1.6)-.007);d=min(d,abs(t-.265+j)-.012*tri(a*.32+.7));}
          else{float u=z+.012*tri(b.y*13.);
            for(int i=0;i<3;i++){float f=float(i);float yy=1.40-f*.05-pow(max(z-.02,0.),1.2)*(.55+f*.25)+.007*tri(z*22.+f*.4);float w=.0085*smoothstep(.045+f*.012,.09,z)*(1.-smoothstep(.15,.2,z)*.5);if(z>.045+f*.012)d=min(d,abs(b.y-yy)-w);}
            for(int i=0;i<3;i++){float f=float(i);float yy=1.19-f*.055+(z-.05)*.9;float w=.008*smoothstep(.035,.085,z);if(z>.035)d=min(d,abs(b.y-yy-.006*tri(z*26.))-w);}
            if(b.x>0.)d=min(d,max(u-.012*smoothstep(1.0,1.13,b.y)*(1.-smoothstep(1.17,1.24,b.y)),abs(b.y-1.12)-.11));}
          return vec2(1.-smoothstep(-.0008,.0012,d),1.-smoothstep(0.,.011,d));}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
#ifdef SOUL
float gone=fadeAt(vBind,uTime);if(gone<0.)discard;
#endif
        diffuseColor.rgb=pow(diffuseColor.rgb,vec3(2.2));
        vec2 fuv=vec2(vBind.z/0.2+0.5,(vBind.y-1.57)/0.2);
        if(vMat.w*255.>190.&&vBN.x>0.05&&vBind.x>0.075&&vBind.y>1.572&&vBind.y<1.768&&abs(vBind.z)<0.09){vec4 f=texture2D(uFace,fuv);diffuseColor.rgb=mix(diffuseColor.rgb,pow(f.rgb,vec3(2.2)),f.a*(1.-smoothstep(.3,.6,uKaima)));}
        if((uWho>.5&&uWho<1.5||uWho>8.5&&uWho<10.5)&&vMat.w*255.>190.&&vMat.y<.5){float az=abs(vBind.z),jw=.008*step(220.,vMat.w*255.),top=mix(1.637,1.613,smoothstep(.024,.040,az));top=mix(top,1.668,smoothstep(.098,.045,vBind.x))-jw;
          if(uWho>8.5&&uWho<9.5)top-=.0050;float lip=length(vec2((vBind.y-1.6062+(uWho>8.5&&uWho<9.5?-.0045:0.)+jw*.6)/.0085,vBind.z/.0275)),e_=(n3(vec3(vBind.x*160.,vBind.y*60.,vBind.z*160.))-.5)*.006,m=step(vBind.y,top+e_)*step(1.1+step(220.,vMat.w*255.)*.5,lip)*step(.030+.05*smoothstep(1.60,1.55,vBind.y),vBind.x)*smoothstep(1.550-jw*2.,1.572-jw*2.+.008*smoothstep(.02,.07,az),vBind.y+e_*2.);
          vec3 bq=vec3(vBind.x*520.,vBind.y*120.+vBind.z*90.,vBind.z*520.);float s1=n3(bq),s3=n3(bq*.42+7.),far=smoothstep(.0008,.0024,length(fwidth(vBind))),gy=smoothstep(.74,.92,n3(vec3(az*60.,vBind.y*34.,4.))+.35*smoothstep(.030,.012,abs(az-.020))*step(vBind.y,1.597)+.30*smoothstep(1.625,1.655,vBind.y)+(uWho>8.5&&uWho<9.5?.26:0.));
          vec3 bd=mix(vec3(.020,.017,.017),vec3(.062,.053,.050),smoothstep(.42,.70,mix(s1,.55,far)));if(uWho>9.5)bd*=.42;bd=mix(bd,vec3(.23,.225,.225),(uWho>9.5?.10:1.)*gy*mix(smoothstep(.40,.62,s3),.45,far)*.8);diffuseColor.rgb=mix(diffuseColor.rgb,bd,m*mix(step(.16,s1+.7*smoothstep(top+.002,top-.008,vBind.y)),1.,far));} // a short beard, going grey at the chin and where it meets his temples
        if(vMat.w*255.>230.&&vMat.y>.9&&vColor.b>.6&&vColor.r-vColor.b<.15){float an=atan(vBind.z,vBind.x-.098)*7.2,gap=abs(fract(an)-.5)*2.,fw=fwidth(an);diffuseColor.rgb*=1.-.42*smoothstep(1.-.10-fw*1.6,1.-.02,gap)*(1.-smoothstep(.25,.6,fw));} // teeth: a thin line between each
        kGlow=vec3(0.);
        if(uKaima>0.){vec3 vc=vColor.rgb;float skin=smoothstep(.17,.22,vc.r-vc.b)*step(.6,vc.r),green=smoothstep(.12,.3,vc.g-vc.r);
          vec3 hot=mix(vec3(.95,.05,.08),vec3(.5,.08,.95),smoothstep(-.4,.6,sin(vBind.y*17.+vBind.z*11.-uTime*3.)));
          if(vBind.y<1.56||vMat.w*255.<190.){float sweep=smoothstep(0.,.25,uKaima*1.5-abs(vBind.y-1.55)*.9);vec2 m=kMarks(vBind)*skin*sweep;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.004,.012),m.x);kGlow+=hot*max(m.y-m.x,0.)*.16;}
          else if(vMat.w*255.>190.&&vBN.x>-.6&&vBind.x>.035&&vBind.y<1.772){float az=abs(vBind.z),wrap=az+.75*smoothstep(.056,.068,az)*max(.108-vBind.x,0.); // past the eyes, measure along the cheek, so the marks wrap round it instead of smearing
            vec4 k=texture2D(uFaceK,vec2(sign(vBind.z)*wrap/.2+.5,fuv.y));float a=k.a*uKaima*smoothstep(.035,.045,vBind.x)*mix(1.,step(1.634,vBind.y),step(.058,az));
            {float o=step(220.,vMat.w*255.),u=clamp((vBind.x-.046)/.072,0.,1.),yc=1.643-.034*pow(u,.8)-o*(.004+.014*u),hw=.0052*pow(max(sin(3.1416*pow(u,.75)),0.),.8),d=abs(vBind.y-yc)-hw,aa=max(fwidth(vBind.y),.0002);float jm=smoothstep(aa,-aa,d)*step(.001,hw)*smoothstep(.020,.024,az)*uKaima;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006,.001,.003),jm);} // one long blade from the ear to the chin
            diffuseColor.rgb=mix(diffuseColor.rgb,pow(k.rgb,vec3(2.2)),a);kGlow+=vec3(1.,.05,.08)*smoothstep(.62,.8,k.r-k.g)*a*.55;}
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.012,.05),green*uKaima);kGlow+=hot*green*vMat.x*uKaima*.8;}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {int part=int(vMat.w*255./40.+.5);gH=relief(part,vBind);vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);float fade=clamp(1.-length(dpx)*220.,.15,1.);
          vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);float det=dot(dpx,r1);vec3 gr=sign(det)*(dFdx(gH)*r1+dFdy(gH)*r2);normal=normalize(abs(det)*normal-gr*fade);
          
}`)
        .replace('#include <opaque_fragment>', `
        vec3 V=normalize(vViewPosition),N=normalize(normal+vec3(0.,0.,1e-5));if(!(dot(N,N)>.5))N=V;float nv=1.-abs(dot(N,V)),ao=vMat.z;int part=int(vMat.w*255./40.+.5);vec3 b=vBind;bool head=part>4;if(head)part=0;
        // seven flat colours a fighter: one tone in the light, one in the shade, a hard line between them, and ink. Nothing is airbrushed
        const vec3 INK=vec3(.0045,.0042,.0065);bool kid=uWho>5.5&&uWho<6.5,bride=uWho>7.5&&uWho<8.5,man=uWho>8.5&&uWho<9.5,her=kid||bride||uWho>1.5&&uWho<2.5,wind=uWho>4.5&&uWho<5.5,steel=wind&&part==4&&vMat.x>.5;float px=length(fwidth(b));
        vec3 al=diffuseColor.rgb;float la=max(dot(al,vec3(.33)),.002),q=dot(reflectedLight.directDiffuse,vec3(.33))/la/.56*mix(part==0?.74:.42,1.,smoothstep(.25,.9,ao)),cut=head?.50:.46;
        if(head){vec3 bn=normalize(vBN);float fl=mix(dot(bn,normalize(vec3(.62,.46,-.80*uSide))),dot(N,normalize((viewMatrix*vec4(uFaceL,0.)).xyz)),.22);q=(.5+fl*.55)*mix(.86,1.,smoothstep(.15,.7,ao))-.42*smoothstep(1.733,1.757,b.y+(n3(vec3(b.z*70.,2.,5.))-.5)*.022)+(her?.20:.12);}
        else if(part==0){float k=dot(N,normalize((viewMatrix*vec4(.42*uSide,her?.62:.80,her?.60:.42,0.)).xyz));q=her?mix(min(q,.52+(k-.24)*1.1),.50+.42*k,.85)+.10:min(q,.52+(k-.24)*1.1);}
        else if(part==1){if(her)q=min(q,.5+.62*dot(N,normalize((viewMatrix*vec4(.60*uSide,.42,.45,0.)).xyz))*mix(.8,1.,smoothstep(.3,.9,ao))+(n3(b*22.)-.5)*.06)-.30*(1.-smoothstep(.40,.48,ao));}
        else if(part==2){vec3 hn=normalize((b-vec3(.02,1.66,0.))*vec3(1.,.8,1.)+vBN*(her?.02:.05));q=.5+.5*dot(hn,normalize(vec3(.45,.80,-.35*uSide)))-.30*smoothstep(1.70,1.45,b.y)*(her&&!kid?1.:0.)+.10*(n3(vec3(vUvH.x*7.,vUvH.y*1.6,floor(atan(b.z,b.x)*5.)))-.5);if(!her)q=q*mix(.6,1.,ao)-.08;}
        else if(part==4)q=.5+.55*dot(N,normalize(vec3(-.35*uSide,.75,.45)));
        if(uWho>.5&&uWho<1.5&&part==1&&vMat.y>.94&&b.y>.9&&al.r>.10&&al.r>al.b*3.&&al.g<.12){ // the leather jacket, patched with whatever he had, some of it his old uniform
          float az=abs(b.z),t=(1.435-b.y)*.7071+(az-.215)*.7071,an=atan(b.x,b.y+az-1.65),arm=step(.02,t)*step(.19,az),sd=sign(b.z),d=1.;vec3 pc=vec3(0.);vec2 r;
            #define PATCH(P,H,A,COL) r=(P);r=vec2(cos(A)*r.x+sin(A)*r.y,cos(A)*r.y-sin(A)*r.x);r=abs(r)-(H)+.006;{float e=length(max(r,0.))+min(max(r.x,r.y),0.)-.006;if(e<d){d=e;pc=COL;}}
            if(arm>.5){float w=an*.066;if(sd>0.){PATCH(vec2(w-.012,t-.255),vec2(.036,.044),.12,vec3(.062,.026,.012))PATCH(vec2(w-.030,t-.415),vec2(.022,.030),-.3,vec3(.110,.155,.270))}else{PATCH(vec2(w+.020,t-.275),vec2(.040,.050),-.1,vec3(.062,.026,.012))PATCH(vec2(w-.036,t-.17),vec2(.020,.026),.4,vec3(.110,.155,.270))}}
            else if(b.x>0.){PATCH(vec2(b.z+.178,b.y-1.170),vec2(.030,.040),.10,vec3(.110,.155,.270))PATCH(vec2(b.z-.165,b.y-1.09),vec2(.034,.030),-.16,vec3(.062,.026,.012))}
            else{PATCH(vec2(b.z-.050,b.y-1.235),vec2(.072,.055),-.10,vec3(.062,.026,.012))PATCH(vec2(b.z+.095,b.y-1.105),vec2(.038,.046),.18,vec3(.110,.155,.270))PATCH(vec2(b.z-.020,b.y-1.055),vec2(.030,.022),.05,vec3(.40,.24,.09))}
          al=mix(al,pc,smoothstep(px*.7,-px*.7,d));al=mix(al,INK*2.,smoothstep(px+.0014,px*.3,abs(d))*.9);
          if(arm>.5){vec2 k=vec2(an*.070,t-.112);float e=max(abs(k.x)-.026+max(k.y-.004,0.)*max(k.y-.004,0.)*22.,abs(k.y)-.031);float b_=smoothstep(px,-px,e);vec3 sc=vec3(.030,.042,.075);sc=mix(sc,vec3(.50,.31,.07),smoothstep(px,-px,abs(e+.0045)-.0014));
              float s5=length(k)*(1.+.42*cos(5.*atan(k.x,-k.y)));sc=mix(sc,vec3(.50,.31,.07),smoothstep(px,-px,s5-.0105));sc*=.75+.5*step(.35,n3(b*150.));al=mix(al,sc,b_);al=mix(al,INK,smoothstep(px+.0010,px*.3,abs(e))*.8);}
        }
        if(wind&&part==1&&vColor.r>.80&&vColor.b>.85){float ed=vUvH.y*.04,aa=px*.7+.0004;al=mix(al,vec3(.76,.43,.065),smoothstep(.0135+aa,.0135-aa,ed));al=mix(al,INK,smoothstep(px*.9+.0008,px*.2,abs(ed-.0145))*.85);
          if(vBN.x<-.25&&b.x<-.03&&abs(b.z)<.12&&b.y>1.18&&b.y<1.42){vec2 k=vec2(b.z,b.y-1.295);float e=abs(length(k)-.083)-.0042;e=max(e,.052-length(k-vec2(.058,.058)));vec2 r=vec2(.7071*(k.x+k.y),.7071*(k.y-k.x));e=min(e,max(max(length(r-vec2(0.,.060))-.088,length(r+vec2(0.,.060))-.088),.0028-abs(r.y)+max(r.x-.045,0.)));e=min(e,abs(r.y)*.9-.0022+max(abs(r.x+.055)-.030,0.));al=mix(al,vec3(.76,.43,.065),smoothstep(aa,-aa,e));}} // gold along every hem, and the leaf of the Garden on his back
        if(steel){float x=vUvH.x,y=vUvH.y,aa=fwidth(y)+.02;float ed=smoothstep(.40+aa,.40-aa,y-.10*sin(x*7.+.6)*step(x,.8));al=mix(vec3(.010,.045,.085),vec3(.028,.190,.420),ed);
          float w1=abs(y-.55-.34*sin(x*11.+.5-uTime*uBlade*6.)*(1.-x*.5)),w2=abs(y-.45-.30*sin(x*17.+2.4-uTime*uBlade*8.)),cur=max(smoothstep(.07+aa,.02,w1),smoothstep(.05+aa,.01,w2)*.8);al=mix(al,vec3(.18,.55,.85),cur*.75*smoothstep(0.,.15,x));
          al=mix(al,mix(vec3(.30,.80,.95),vec3(.95,1.,1.),max(cur,smoothstep(.22,.0,y))),uBlade);if(uForm>.5)al=vec3(dot(al,vec3(.25,.45,.30)))*vec3(1.25,1.32,1.40);}
        if(uWho<.5&&part==1&&vBN.x<-.25&&b.x<-.03&&abs(b.z)<.12&&b.y>1.18&&b.y<1.43){vec2 k=vec2(b.z,b.y-1.302);float r=length(k),a=atan(k.y,k.x),aa=px*.7+.0006,rg=smoothstep(aa,-aa,abs(r-.0865)-.0062),sp=sin(a*3.+r*62.);
          float bl=smoothstep(-.18-aa*30.,.18+aa*30.,sp-.25)*smoothstep(.070+aa,.070-aa,r)*smoothstep(.014-aa,.014+aa,r),dot_=smoothstep(.0085+aa,.0085-aa,r),cr=max(max(rg,bl),dot_);al=mix(al,vec3(.014,.323,.122),cr);if(uKaima<.5)kGlow+=vec3(.030,.27,.125)*cr*max(uGlow-1.,0.)*.5;} // the mark on his back
        if(her&&!kid&&!bride){float az=abs(b.z);if(part==1&&b.x>.10&&az<.075&&b.y>.44&&b.y<.9&&vColor.r>.8){float e=1.,aa=px*.8+.0004;vec2 r=vec2(b.z,b.y-.62);e=min(e,max(length(r)-.040,.031-length(r-vec2(0.,.013))));e=min(e,length(r-vec2(0.,.020))*(1.-.55*cos(4.*atan(r.x,r.y-.020)))-.0190);e=min(e,(abs(r.x)*2.6+abs(b.y-.525))-.022);e=min(e,(abs(r.x)*2.6+abs(b.y-.745))-.030);al=mix(al,vec3(.84,.46,.065),smoothstep(aa,-aa,e));}} // her crest: a star held in a crescent
        if(bride&&part==1&&vColor.g>.8){float az=abs(b.z),arm=step(.5,vMat.y),up=mix(b.y,(b.y+az)*.7071-.9100,arm),u=mix(atan(b.z,b.x)*.30,(az-b.y)*.7071,arm),h=mix(.300,.0,arm)+.030*sin(u*21.+1.)+.016*sin(u*47.),aa=px*.8+.0004,d=up-h;
          al=mix(al,vec3(.50,.012,.030),smoothstep(aa,-aa,d));vec2 g=vec2(u*17.,-d*24.);float rw=floor(g.y);g=vec2(fract(g.x+.5*mod(rw,2.))-.5,fract(g.y));float rr=length(vec2(g.x*1.4,g.y*.75)),wv=min(abs(rr-.62),abs(rr-.36));
          al=mix(al,vec3(.76,.43,.065),smoothstep(.075+aa*20.,.02,wv)*step(d,-.012)*.85);al=mix(al,vec3(.76,.43,.065),smoothstep(aa,-aa,abs(d)-.0035));} // the river that climbs her hems, red, with a gold crest
        if(uWho>9.5&&uWho<10.5&&part==0&&!head&&abs(b.z)>.17){ // waves climbing both arms, drawn by hand, needle and lamp soot, with one red band
          float az=abs(b.z),t=(1.435-b.y)*.7071+(az-.215)*.7071,u=atan(b.x,b.y+az-1.65)*.075+.004*(n3(b*30.)-.5),aa=px*.8+.0005;vec2 g=vec2(u*18.,t*27.);float rw=floor(g.y);g=vec2(fract(g.x+.5*mod(rw,2.))-.5,1.-fract(g.y));float rr=length(vec2(g.x*1.5,g.y*.78)),k=26.*aa+.03;
          float w=max(smoothstep(k,-k,abs(rr-.70)-.055),max(smoothstep(k,-k,abs(rr-.46)-.04),smoothstep(k,-k,abs(rr-.23)-.035))),on=smoothstep(-.050,-.046,t)*smoothstep(.232,.228,t);vec3 ink=vec3(.028,.050,.085);
          al=mix(al,mix(mix(al,ink,.38),ink,w),on);al=mix(al,vec3(.36,.020,.030),smoothstep(aa,-aa,abs(t-.240)-.0055));al=mix(al,ink,smoothstep(aa,-aa,abs(t-.252)-.0020));}
        if(uWho<.5&&part==0)al=mix(al,dot(al,vec3(.3,.59,.11))*vec3(.92,.90,.98),uKaima*.42); // a little grey while Kaima is out
        ${who > GORO && who < SHIZUE ? ONI : who === KANOR ? FARM : who === LETO ? STREET : who > 6 ? DRESS : dressed(who) ? LAYERS : ''}
        ${who > 6 ? WORN_IN : ''}
        ${paintForm(who)}
        if(part==2)al=mix(al,vec3(.62,.012,.045),step(.66,vUvH.y+(n3(vec3(vUvH.x*6.,vUvH.y*2.,floor(atan(b.z,b.x)*5.)))-.5)*.2)*uKaima);
        vec3 tint=her?(part==0?vec3(.83,.60,.60):part==2?vec3(.44,.58,.84):part==4?(vColor.r<vColor.b?vec3(.30,.36,.62):vec3(.62,.36,.20)):vColor.r<.6?vec3(.42,.52,.78):vec3(.52,.62,.86)):part==0?vec3(.60,.35,.33):part==2?vec3(.40,.42,.60):part==4?vec3(.42,.32,.34):part==3?vec3(.52,.53,.68):vec3(.44,.42,.60);if(wind)tint=part==2?vec3(.70,.50,.42):steel?mix(vec3(.55,.60,.80),vec3(1.),uBlade):part==1&&vColor.r>.8?vec3(.50,.58,.82):tint;if(wind&&uForm>.5&&part!=0)tint=vec3(.50,.55,.70);if(kid)tint=part==0?vec3(.86,.62,.58):part==2?vec3(.72,.52,.42):part==4?vec3(.62,.36,.20):vColor.b<.5?vec3(.70,.48,.40):vColor.r<.6?vec3(.45,.50,.78):vColor.g>.85?vec3(.64,.66,.90):vec3(.72,.46,.66);
        if(man&&part==1)tint=vColor.b>vColor.r*1.25?vec3(.42,.44,.66):vColor.g>.8?vec3(.60,.56,.66):vec3(.56,.42,.44);if(bride)tint=part==0?vec3(.84,.62,.62):part==2?vec3(.46,.40,.70):part==4?vec3(.62,.36,.20):al.g<.2?vec3(.42,.26,.44):vec3(.62,.58,.84);
        ${who === DOBU ? 'if(part==0)tint=vec3(.40,.42,.64);' : ''}float e2=fwidth(q)*.8+.004;vec3 c=mix(al*tint,al,smoothstep(cut-e2,cut+e2,q));${who > 6 || dressed(who) ? 'if(weave>0)c=mix(c,al*tint*.92,hatch(cu,q,cut,px)*.75);' : ''}
        if(kid){if(part==2){float s=abs(vUvH.x-.34)*.28+abs(vUvH.y-.40);c=mix(c,al*1.22+.04,smoothstep(.10+e2,.10-e2,s+.035)*step(.50,q)*step(.5,vMat.y));}if(part==1)c=mix(c,INK,(1.-smoothstep(.34,.44,ao))*.55);if(part==4)c=mix(c,al*1.35+.012,smoothstep(.88-e2,.88+e2,q));}
        else if(her){if(bride&&part==2){float s=abs(vUvH.x-.34)*.28+abs(vUvH.y-.30);c=mix(c,al*2.4+vec3(.030,.012,.026),smoothstep(.10+e2,.10-e2,s+.03)*step(.50,q)*step(.5,vMat.y));}if(part==4&&vColor.r<vColor.b)c=mix(c,vec3(1.),step(.90,dot(N,normalize(vec3(-.30,.55,.75)))));} // a glint on the stones
        else{
          if(part==0)c=mix(c,al*${who === DOBU ? 'vec3(.14,.15,.34)' : 'vec3(.34,.13,.13)'},(1.-smoothstep(.13-e2,.13+e2,q))*(head?1.:.8)); // a third, deep tone under the jaw and arms
          if(part==1||part==4)c=mix(c,al*1.35+.012,smoothstep(.88-e2,.88+e2,q)*(part==4?1.:vMat.y>.5?.7:.35));
          if(part==2){float s=abs(vUvH.x-.34)*.28+abs(vUvH.y-.40);c=mix(c,wind||uWho>6.5?al*1.22+.04:al*2.6+vec3(.010,.013,.028),smoothstep(.10+e2,.10-e2,s+(wind||uWho>6.5?.035:0.))*step(.50,q)*step(.5,vMat.y));} // one hard band of light across the hair
          if(part==1){c=mix(c,INK,smoothstep(.0014+px*.8,.0003,vUvH.x*.03)*.7);c=mix(c,INK,1.-smoothstep(.36,.46,ao));}
          if(part==3)c=mix(c,INK,(1.-smoothstep(.0012,.0026,gH))*.8);
          if(part==0&&!head)c=mix(c,al*vec3(.34,.12,.10),(1.-smoothstep(.46,.62,ao))*.8);
        }
        if(head)c=mix(c,al*vec3(.10,.03,.03),(1.-smoothstep(.10,.18,ao))*.92);
        if(steel)c+=(uForm>.5?vec3(.36,.38,.41):vec3(.10,.34,.46))*uBlade;else if(part!=2)c+=pow(vColor.rgb,vec3(2.2))*vMat.x*uGlow*1.4*(1.-uKaima)+kGlow;
        ${formLight(who)}
        // one hard rim, only when the scene opens up and the back light can reach him
        {float from=smoothstep(-.05,.30,-N.x*uSide+N.y*.45),edge=smoothstep(.52,.66,nv)*from*smoothstep(.25,.6,ao);
          c+=((part==2&&uWho>.5?vec3(.04):al)*vec3(.55,.95,1.15)+vec3(.020,.040,.050))*edge*(part==0?.42:part==2?.22:.85)*(1.-uOpen); // soft sky light along his back, always there
          c+=uRim*uOpen*smoothstep(.70,.73,nv)*from*(part==2?.35:.5);}
        
#ifdef SOUL
float rim=smoothstep(.38,.88,nv);c=vec3(.0015,.0018,.003)+uRim*(rim*.85+smoothstep(.10,.0,gone)*.5);float solid=mix(.88,.97,rim);if(uSolid>.5){float k=dot(N,normalize((viewMatrix*vec4(.45*uSide,.75,.5,0.)).xyz));c=mix(uSkin*vec3(.30,.26,.42),uSkin,smoothstep(.16,.20,k+(n3(b*26.)-.5)*.10));c=mix(c,uSkin*1.5+.02,smoothstep(.80,.83,k));c+=uRim*smoothstep(.62,.68,nv)*.55;c=mix(c,vec3(.004),smoothstep(.86,.9,nv));solid=1.;} // pure black, with a thin pale edge so it stands out from the dark
#endif
c=mix(c,uFlashCol,uFlash);outgoingLight=c;
        #include <opaque_fragment>
        gl_FragColor.a=0.;
#ifdef SOUL
        gl_FragColor.a=max(solid,uFlash);
#endif
`); // alpha 0 marks a fighter, so the finishing pass can treat them apart from the scenery
    };
    this.mesh = new THREE.SkinnedMesh(geo, mat); this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    const hull = (color: string, vs: string, back: string, tint = false) => { const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }); if (who === 3) m.defines = { SOUL: '' }; if (who === MIKOURI) m.defines = { TAILS: '' }; if (worn) m.defines = { ...m.defines, LOOSE: '' }; if (who === LETO) m.defines = { ...m.defines, EMBERS: '' }; m.onBeforeCompile = s => { Object.assign(s.uniforms, this.u, this.drape?.u, this.tails && { uTailP: { value: this.tails.p }, uTailR: { value: this.tails.r }, uTailQ: { value: this.tails.q }, uFlow: this.tails.flow }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aBind,color;varying vec3 vIC;varying vec3 vBd;attribute vec4 aMat;attribute vec2 aUv;uniform float uForm;uniform float uInk,uTime,uFlame,uShout;${DRAPE_IN}${hairIn(who)}${HN}`).replace('#include <skinning_vertex>', DRAPE).replace('#include <begin_vertex>', vs + SWAP(who) + hairMove(who) + 'vBd=aBind;vIC=pow(color,vec3(2.2));').replace('#include <project_vertex>', `#include <project_vertex>\nmvPosition.z-=${back};gl_Position=projectionMatrix*mvPosition;${UNDER}`); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vIC;varying vec3 vBd;uniform float uTime;${HN}${FADE}`).replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef SOUL\nif(fadeAt(vBd,uTime)<.02)discard;\n#endif\n').replace('#include <opaque_fragment>', `${tint ? 'outgoingLight+=vIC*vec3(.13,.055,.06);' : ''}\n#include <opaque_fragment>\ngl_FragColor.a=0.;`); }; return m; };
    // the line swells and thins like a loaded brush, and sits heavier on undersides
    this.ink = new THREE.SkinnedMesh(geo, hull('#050508', 'float pr=n3(aBind*9.)*.7+.55;pr*=normal.y<-.2?1.25:1.;float hp=floor(aMat.w*255./40.+.5);if(hp>4.5&&aBind.x>.03)pr=.5;if(hp>4.5)pr*=1.-aMat.y;if(hp>1.5&&hp<2.5)pr=min(pr,.8)*aMat.y;if(hp>3.5&&hp<4.5)pr=.35;pr*=(1.-min(1.,aExC.w*1.4))*(1.-.75*aExB.w);vec3 transformed=position+normal*uInk*pr;if(hp>4.5&&hp!=5.+uShout)transformed=vec3(0.,1.7,0.);', '.014', true));
    // a Lost Soul has no ink line. Its nearest surface is laid down first, unseen, so its own back and arms don't show through its chest
    if (who === 3) { const m = hull('#000000', 'vec3 transformed=position;', '.002'); m.side = THREE.FrontSide; m.colorWrite = false; m.transparent = true; this.ink.material = m; this.ink.renderOrder = 5.5; this.mesh.renderOrder = 6; } // after the scenery and the fog, which have to be there to be seen through it
    // flat licks of flame that climb off the silhouette
    const lick = (r: string, n: string) => `float fn=n3(vec3(aBind.x*9.,aBind.y*7.-uTime*${n},aBind.z*9.)+3.);float fl=pow(fn,2.2)*${r};\n#ifdef EMBERS\n{float mk=max(max(smoothstep(1.745,1.80,aBind.y),smoothstep(.36,.46,abs(aBind.z))*.8),smoothstep(1.44,1.52,aBind.y)*smoothstep(.10,.16,abs(aBind.z))*.55);fl*=mix(mk,1.,smoothstep(.72,1.,uFlame));if(mk<.02&&uFlame<.72)fl=-.02;}\n#endif\nvec3 transformed=position+(normal*(.012+fl*.55)+vec3(-.25,1.,0.)*fl)*uFlame;`;
    const mA = hull('#ffffff', lick('.34', '3.1'), '.06'), mB = hull('#ffffff', lick('.62', '2.3'), '.12'); mA.color = this.u.uFlameA.value; mB.color = this.u.uFlameB.value;
    this.flames = [new THREE.SkinnedMesh(geo, mA), new THREE.SkinnedMesh(geo, mB)]; this.flames.forEach(f => { f.visible = false; });
    for (const m of [this.mesh, this.ink, ...this.flames]) { m.frustumCulled = false; m.bindMode = 'detached'; m.bind(skel, new THREE.Matrix4()); this.group.add(m); }
    this.group.add(...this.bones); this.clear = who < 3 || who > 4 ? new Clear(geo, this.bones, skel, lady(who)) : null; if (who !== 3) { bury(geo); fine(geo); }
    // bones already live in this group, so skinning must happen in group space
    for (const b of this.bones) b.matrixAutoUpdate = true;
    if (NARROW[who]) for (const s of ['L', 'R']) for (const n of ['up', 'fo', 'ha', 'fi', 'sl']) skel.boneInverses[BI[n + s]].multiply(new THREE.Matrix4().makeTranslation(0, 0, s === 'L' ? -NARROW[who] : NARROW[who]));
    const inv = new THREE.Matrix4(), tmp = new THREE.Matrix4();
    skel.update = function (this: THREE.Skeleton) { const p = this.bones[0].parent!; inv.copy(p.matrixWorld).invert(); this.bones.forEach((b, i) => { tmp.multiplyMatrices(inv, b.matrixWorld).multiply(this.boneInverses[i]).toArray(this.boneMatrices!, i * 16); }); if (this.boneTexture) this.boneTexture.needsUpdate = true; };
  }
  apply(p: Pose, dx: number, dy: number, dt: number, wind = 0) {
    this.poser.solve(p, dx, dy, dt, wind);
    this.bones.forEach((b, i) => { b.position.copy(this.poser.pos[i]); b.quaternion.copy(this.poser.quat[i]); });
    this.poser.pos[4].copy(this.bones[4].position.add(new THREE.Vector3(0, -this.neck, 0).applyQuaternion(this.poser.quat[BI.neck]))); this.bones[4].scale.setScalar(this.headScale); this.narrow(); this.clear?.step(dt, this.limp ? 0 : 1, this.strike); for (const s of ['L', 'R']) { const h = this.bones[BI['ha' + s]], f = this.bones[BI['fi' + s]], a = this.poser.quat[BI['ha' + s]].clone().invert().multiply(this.poser.quat[BI['fi' + s]]); f.position.copy(bindA[BI['fi' + s]]).sub(bindA[BI['ha' + s]]).applyQuaternion(h.quaternion).add(h.position); f.quaternion.copy(h.quaternion).multiply(a); if (this.grip) f.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), s === 'L' ? -this.grip : this.grip)); } this.flex(); this.drape?.step(this.bones, dx, dy, Math.min(dt, 0.05), wind); this.guns(); this.swing(dx, dy, Math.min(dt, 0.05), wind);
  }
  /** how bent the elbows and knees are and how high the arms, for the flesh over them */
  private flex() { const d = (n: string) => bindD[BI[n]].clone().applyQuaternion(this.bones[BI[n]].quaternion), k = (a: string, b: string) => Math.min(1, d(a).angleTo(d(b)) / 2), up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.bones[BI.chest].quaternion), l = (n: string) => Math.max(0, Math.min(1, (d(n).dot(up) + 0.45) / 1.2)); this.u.uBend.value.set(k('upL', 'foL'), k('upR', 'foR'), k('thL', 'shL'), k('thR', 'shR')); this.u.uLift.value.set(l('upL'), l('upR')); }
  private drape: Drape | null = null; private clear: Clear | null = null; /** in the middle of a blow */ strike = false; /** thrown or down: the arms fall where they fall */ limp = false;
  /** hair lags behind the head, overshoots, settles, and falls the right way when he is upside down */
  private tails: Tails | null = null;
  private swing(dx: number, dy: number, dt: number, wind: number) {
    this.tails?.step(this.poser.pos[4], this.poser.quat[4], this.headScale, this.bones[BI.chest].position, dx, dy, this.poser.twist, dt, wind);
    const q = this.poser.quat[4], at = new THREE.Vector3(-0.1, 0.2, 0).multiplyScalar(this.headScale).applyQuaternion(q).add(this.poser.pos[4]), move = at.clone().sub(this.hat); if (!(move.length() < 0.6)) move.set(0, 0, 0); this.hat.copy(at); move.x += dx; move.y += dy; if (this.poser.twist) move.add(at.clone().sub(at.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.poser.twist)));
    const inv = q.clone().invert(), down = new THREE.Vector3(0, -1, 0), sag = down.clone().sub(down.clone().applyQuaternion(q)), n = Math.max(1, Math.round(dt * 240)), h = dt / n;
    this.hair.forEach((s, i) => { const w = i ? 12 : 17, z = i ? 0.26 : 0.4, rest = sag.clone().multiplyScalar(i ? 0.045 : 0.012);
      for (let k = 0; k < n; k++) { s.x.addScaledVector(move, -1 / n); s.v.addScaledVector(s.x.clone().sub(rest), -w * w * h).multiplyScalar(Math.exp(-2 * z * w * h)); s.x.addScaledVector(s.v, h); s.x.clampLength(0, (i ? 0.07 : 0.026) * (this.u.uWho.value === 2 || this.u.uWho.value === MIKOURI ? 1.8 : 1)); }
      (i ? this.u.uHairB : this.u.uHairA).value.copy(s.x).applyQuaternion(inv).divideScalar(this.headScale); });
    this.u.uWind.value = 0.006 + wind * 0.012;
  }
  /** change expression: the drawn eyes switch at once, the mouth and cheeks ease over a few frames */
  express(face: THREE.Texture, [open, a, b, c = 0]: Shape, ease = 1, kaima?: THREE.Texture) { const u = this.u, x = u.uExp.value; u.uFace.value = face; if (kaima) u.uFaceK.value = kaima; if (u.uShout.value !== open) ease = 1; u.uShout.value = open; x.x += (a - x.x) * ease; x.y += (b - x.y) * ease; x.z += (c - x.z) * ease; }
  bone(i: number) { return this.bones[i]; }
  /** guns out, or back in their holsters. Only fighters who carry them notice */
  armed = false; arm(on: boolean) { this.armed = on; }
  /** Cecilia's shoulders are narrower than the shared skeleton: her arms are drawn in toward the chest */
  private narrow() { const N = NARROW[this.u.uWho.value]; if (!N) return; const v = new THREE.Vector3(); for (const s of ['L', 'R']) { v.set(0, 0, s === 'L' ? N : -N).applyQuaternion(this.bones[BI.chest].quaternion); for (const n of ['up', 'fo', 'ha']) this.bones[BI[n + s]].position.add(v); } }
  /** the guns ride on spare bones: in the fists or on the thighs, and shrunk to nothing where they are not */
  /** 1: sword in his hand, 0: in its scabbard */ drawn = 1;
  private sword() {
    const put = (n: string, on: boolean, at: THREE.Vector3, x: THREE.Vector3, up: THREE.Vector3) => { const b = this.bones[BI[n]], y = up.clone().addScaledVector(x, -up.dot(x)).normalize(); b.position.copy(at); b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))); b.scale.setScalar(on ? 1 : 1e-4); };
    const hip = this.bones[BI.hips], out = this.drawn > 0.5, at = HILT.clone().sub(bindA[BI.hips]).applyQuaternion(hip.quaternion).add(hip.position), x = DOWN.clone().applyQuaternion(hip.quaternion), up = BACK.clone().applyQuaternion(hip.quaternion);
    if (this.u.uWho.value === LETO) { const c = COIL.clone().sub(bindA[BI.hips]).applyQuaternion(hip.quaternion).add(hip.position); put('s1', !out, c, new THREE.Vector3(-1, 0.1, 0).applyQuaternion(hip.quaternion), new THREE.Vector3(0.1, 1, 0.12).applyQuaternion(hip.quaternion)); put('h1', false, c, x, up); } else if (this.u.uWho.value !== KANOR) { put('s1', true, at, x, up); put('h1', !out, at, x, up); }
    // the wrist turns until the hilt lies across the fist, then the blade points exactly where the pose wants it, edge away from the arm
    const ha = this.bones[BI.haR], blade = out ? this.poser.blade : x, thumb = new THREE.Vector3(1, 0, 0).applyQuaternion(ha.quaternion), turn = new THREE.Quaternion().setFromUnitVectors(thumb, blade), a = 2 * Math.acos(Math.min(1, Math.abs(turn.w))), k = out ? Math.min(1, 1.5 / Math.max(a, 1e-3)) : 0;
    ha.quaternion.premultiply(new THREE.Quaternion().slerp(turn, k)); const Q = Math.SQRT1_2, down = new THREE.Vector3(0, -Q, Q).applyQuaternion(ha.quaternion), palm = new THREE.Vector3(0, -Q, -Q).applyQuaternion(ha.quaternion);
    this.fist.copy(ha.position).addScaledVector(down, 0.088).addScaledVector(palm, 0.014); put('h2', out, this.fist, blade, down.clone().negate());
  }
  /** the middle of the sword hand, in his own space */ fist = new THREE.Vector3();
  private guns() { if (this.u.uWho.value === AGARIO || this.u.uWho.value === KANOR || this.u.uWho.value === LETO) return this.sword(); if (this.u.uWho.value !== 1) return; for (const [b, on, to] of [['h1', this.armed, 'haL'], ['h2', this.armed, 'haR'], ['s1', !this.armed, 'thL'], ['s2', !this.armed, 'thR']] as const) { const g = this.bones[BI[b]], h = this.bones[BI[to]]; g.quaternion.copy(h.quaternion); g.position.copy(bindA[BI[b]]).sub(bindA[BI[to]]).applyQuaternion(h.quaternion).add(h.position); g.scale.setScalar(on ? 1 : 1e-4); if (!on) g.position.copy(h.position); } }
}
