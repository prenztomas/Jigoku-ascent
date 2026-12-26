// A skinned character: loads the baked model, owns the toon material and the ink outline.
import * as THREE from 'three';
import { BONES, BI } from './rig';
import { Poser, bindA, type Pose } from './poser';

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
export interface Look { rim: THREE.Color; glow: THREE.Color }
export class Character {
  group = new THREE.Group(); poser = new Poser(); mesh: THREE.SkinnedMesh; ink: THREE.SkinnedMesh; flames: THREE.SkinnedMesh[];
  u = { uRim: { value: new THREE.Color('#7fd8d0') }, uGlow: { value: 1 }, uFlash: { value: 0 }, uFlashCol: { value: new THREE.Color('#ffffff') }, uFace: { value: null as THREE.Texture | null }, uInk: { value: 0.0040 }, uTime: { value: 0 }, uAura: { value: 0 }, uAuraCol: { value: new THREE.Color('#36e07a') }, uKaima: { value: 0 }, uOpen: { value: 0 }, uShout: { value: 0 }, uExp: { value: new THREE.Vector3() }, uHairA: { value: new THREE.Vector3() }, uHairB: { value: new THREE.Vector3() }, uWind: { value: 0 }, uFaceL: { value: new THREE.Vector3(0.5, 0.62, 0.72).normalize() }, uSide: { value: 1 }, uFlame: { value: 0 }, uFlameA: { value: new THREE.Color('#e01838') }, uFlameB: { value: new THREE.Color('#5a18c8') }, uFaceK: { value: null as THREE.Texture | null } };
  headScale = 1.06; private hair = [0, 1].map(() => ({ x: new THREE.Vector3(), v: new THREE.Vector3() })); private hat = new THREE.Vector3(NaN); private bones: THREE.Bone[];
  constructor(key: string, model: Model, face: THREE.Texture, faceK: THREE.Texture | null = null) {
    const geo = geometry(key, model); this.u.uFace.value = face; this.u.uFaceK.value = faceK;
    this.bones = BONES.map((_b, i) => { const b = new THREE.Bone(); b.position.copy(bindA[i]); return b; });
    const skel = new THREE.Skeleton(this.bones, BONES.map((_b, i) => new THREE.Matrix4().makeTranslation(-bindA[i].x, -bindA[i].y, -bindA[i].z)));
    const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMat;attribute vec2 aUv;attribute vec3 aBind;varying vec4 vMat;varying vec2 vUvH;varying vec3 vBind;varying vec3 vBN;uniform float uShout,uTime;'+HAIR_IN).replace('#include <begin_vertex>', '#include <begin_vertex>\n{float hp=floor(aMat.w*255./40.+.5);if(hp>4.5&&hp!=5.+uShout)transformed=vec3(0.,1.7,0.);}vMat=aMat;vUvH=aUv;vBind=aBind;vBN=normal;'+HAIR);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vMat;varying vec2 vUvH;varying vec3 vBind;varying vec3 vBN;uniform vec3 uRim,uFlashCol,uAuraCol;uniform float uGlow,uFlash,uTime,uAura,uKaima,uOpen,uSide,uShout;uniform vec3 uFaceL;uniform sampler2D uFace,uFaceK;vec3 kGlow;
        float gH;vec3 gHair;
        float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
        float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
        // fine surface height, by material: skin, cloth, hair, bandage, leather
        float relief(int part,vec3 b){
          if(part==1)return 0.;
          if(part==2){float s=n3(vec3(vUvH.x*15.,vUvH.y*2.2,3.))+.5*n3(vec3(vUvH.x*38.,vUvH.y*3.,9.));return s*.0075;}
          if(part==3){float arm=step(.3,abs(b.z));float q=fract(mix(b.y*27.+b.x*5.,(abs(b.z)-b.y)*27.+b.x*7.,arm)+.12*n3(b*30.));return smoothstep(0.,.16,q)*(1.-q*.55)*.0065;}
          if(part==0)return .0012*n3(b*vec3(46.,46.,46.));
          return .001*n3(b*60.);}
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
        diffuseColor.rgb=pow(diffuseColor.rgb,vec3(2.2));
        vec2 fuv=vec2(vBind.z/0.2+0.5,(vBind.y-1.57)/0.2);
        if(vMat.w*255.>190.&&vBN.x>0.05&&vBind.x>0.075&&vBind.y>1.572&&vBind.y<1.768&&abs(vBind.z)<0.09){vec4 f=texture2D(uFace,fuv);diffuseColor.rgb=mix(diffuseColor.rgb,pow(f.rgb,vec3(2.2)),f.a*(1.-smoothstep(.3,.6,uKaima)));}
        if(vMat.w*255.>230.&&vMat.y>.9&&vColor.b>.6){float an=atan(vBind.z,vBind.x-.098)*7.2,gap=abs(fract(an)-.5)*2.,fw=fwidth(an);diffuseColor.rgb*=1.-.42*smoothstep(1.-.10-fw*1.6,1.-.02,gap)*(1.-smoothstep(.25,.6,fw));} // teeth: a thin line between each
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
        // two flat tones and black, placed by the light. Nothing is airbrushed
        vec3 al=diffuseColor.rgb;float la=max(dot(al,vec3(.33)),.002),q=dot(reflectedLight.directDiffuse,vec3(.33))/la/.56*mix(part==0?.74:.42,1.,smoothstep(.25,.9,ao));
        if(head){vec3 bn=normalize(vBN);float fl=mix(dot(bn,normalize(vec3(.62,.46,-.80*uSide))),dot(N,normalize((viewMatrix*vec4(uFaceL,0.)).xyz)),.22);q=(.5+fl*.55)*mix(.86,1.,smoothstep(.15,.7,ao))+(n3(b*34.)-.5)*.05;q-=.42*smoothstep(1.733,1.757,b.y+(n3(vec3(b.z*70.,2.,5.))-.5)*.022);}
        if(part==0&&!head)q=min(q,.52+(dot(N,normalize((viewMatrix*vec4(.42*uSide,.80,.42,0.)).xyz))-.24)*1.1);
        if(part==2){vec3 hn=normalize(vBN);q=.5+.5*mix(dot(hn,normalize(vec3(.35,.85,-.35*uSide))),dot(N,normalize((viewMatrix*vec4(uFaceL,0.)).xyz)),.4);q*=mix(.6,1.,ao);}
        float w=head?mix(.05,.018,smoothstep(.0008,.0024,length(fwidth(vBind)))):fwidth(q)*.6+(part==0?.04:.012),lit=smoothstep(.52-w,.52+w,q),deep=1.-smoothstep(.16-w,.16+w,q);
        const vec3 INK=vec3(.0045,.0042,.0065);
        vec3 sh=part==0?al*vec3(.50,.27,.235):part==3?al*vec3(.40,.39,.46):al*vec3(.20,.21,.29),dp=part==0?al*vec3(.21,.085,.085):part==3?al*vec3(.17,.16,.21):part==1?INK*.6+al*vec3(.10,.12,.17):INK;
        float md=smoothstep(.70-w,.70+w,q);vec3 mid=part==0?al*vec3(.97,.86,.81):part==3?al*vec3(.80,.79,.82):al*vec3(.60,.62,.70);
        vec3 c=mix(mix(sh,mix(mid,al*1.06,md),lit),dp,deep*(part==0&&!head?.45:1.));if(part==0&&!head)c+=al*vec3(.16,.015,-.01)*exp(-pow((q-.52)/.05,2.)); // skin glows red where light turns to shadow
        // skin is painted in large planes: warm light, a red turn at the edge of the shadow, cool light bouncing back into it
        if(head){w=mix(w,.012,uKaima);lit=smoothstep(.52-w,.52+w,q);float half_=smoothstep(.62,.86,q)*(1.-uKaima),turn=(1.-uKaima*.8)*exp(-pow((q-.50)/.075,2.));c=mix(al*vec3(.50,.29,.255),al*vec3(.92,.84,.80),lit);c=mix(c,al*vec3(1.08,1.03,.96),half_);c=mix(c,al*vec3(.80,.34,.24),turn*.32);c=mix(c,al*vec3(.27,.12,.115),1.-smoothstep(.02,.26,q));c+=al*vec3(.02,.07,.10)*(1.-lit)*smoothstep(.45,.9,nv);}
        float px=length(fwidth(b));
        // pen hatching just inside the shadow edge
        float hz=smoothstep(.52,.60,q)*(1.-smoothstep(.62,.84,q)),hl=abs(fract((b.y*1.1+b.x*.6-abs(b.z)*.75)*58.+n3(b*20.)*.5)-.5)*2.;
        float hat=smoothstep(.42+px*70.,.42-px*70.,hl+.55*(1.-hz)+.35*n3(b*vec3(60.)))*hz*(1.-smoothstep(.0022,.0042,px));c=mix(c,part==0?al*vec3(.40,.17,.14):INK,hat*(part==0?0.:part==1?.22:.35));
        if(part==1){float ds=vUvH.x*.03,de=vUvH.y*.04,n1=n3(b*vec3(13.,5.,13.)),fine=1.-smoothstep(.0008,.0019,px);
          c*=.84+.32*n1;c+=al*.45*smoothstep(.86,.90,q)*lit;
          float wv=sin((b.y+b.x*.8+b.z*.8)*2100.)*.5+sin((b.y-b.x*.8-b.z*.8)*2100.)*.5;c*=1.+.13*wv*fine;
          c+=(al*.5+.006)*smoothstep(.62,.74,n3(b*vec3(70.,16.,70.)))*smoothstep(.55,.75,n1)*lit*(1.-smoothstep(.004,.009,px)); // brushed, faded patches
          float crk=smoothstep(.0013+px*.9,.0003,ds);c=mix(c,INK,crk*.75);
          float dash=smoothstep(.35,.45,abs(fract(dot(b,vec3(38.,62.,38.)))-.5)*2.)*(1.-smoothstep(.0012,.0028,px));c=mix(c,al*1.9+.018,dash*smoothstep(.0008+px*.5,.0002,abs(ds-.0065))*.8);
          c=mix(c,al*1.9+.018,dash*smoothstep(.0008+px*.5,.0002,abs(de-.013))*.7);
          float worn=smoothstep(max(.0075,px*2.2),.001,de-.006*n3(b*90.));c=mix(c,al*2.1+vec3(.022,.021,.02),worn*.62*(.35+.65*lit));}
        if(part==1&&vBN.x<-.25&&b.x<-.03&&abs(b.z)<.12&&b.y>1.18&&b.y<1.43){vec2 k=vec2(b.z,b.y-1.302);float r=length(k),a=atan(k.y,k.x),aa=px*.7+.0006,rg=smoothstep(aa,-aa,abs(r-.0865)-.0062),sp=sin(a*3.+r*62.);
          float bl=smoothstep(-.18-aa*30.,.18+aa*30.,sp-.25)*smoothstep(.070+aa,.070-aa,r)*smoothstep(.014-aa,.014+aa,r),dot_=smoothstep(.0085+aa,.0085-aa,r);float cr=max(max(rg,bl),dot_)*(.80+.20*smoothstep(.25,.45,n3(b*60.)));
          vec3 gc=vec3(.030,.27,.125);c=mix(c,gc*(.30+.70*lit)*(.94+.12*sin((b.y+b.z)*1500.)*step(px,.001)),cr);if(uKaima<.5)c+=gc*cr*max(uGlow-1.,0.)*.5;}
        if(part==2){float id=vColor.r,t=vUvH.y,ac=vUvH.x,det=1.-smoothstep(.0007,.0020,px);float st=n3(vec3(ac*6.+id*50.,t*.8,id*9.)),s2=n3(vec3(ac*22.+id*70.,t*1.4,4.));
          float u=smoothstep(.40,.47,q)*smoothstep(.22,.34,ao);vec3 base=mix(vec3(.0066,.0066,.0105),mix(vec3(.024,.026,.040),vec3(.040,.043,.062),id),u);
          base*=1.+(st-.5)*.45*det;base=mix(base,vec3(.0045,.0045,.007),smoothstep(.64,.74,s2)*.45*det*smoothstep(.0,.15,t));
          float band=smoothstep(.20,.05,abs(t-.36-(st-.5)*.34)),cut=band*smoothstep(.50-w,.50+w,st*.75+s2*.25)*smoothstep(.50,.54,q)*smoothstep(.02,.12,ac)*smoothstep(.98,.88,ac);
          c=mix(base,mix(vec3(.105,.115,.150),vec3(.30,.02,.05),uKaima),cut*(.35+.5*det));c+=vec3(.016,.018,.026)*smoothstep(.72,.80,s2)*u*det;
          float tp=smoothstep(.62,.70,t+st*.16)*uKaima;c=mix(c,vec3(.62,.012,.045)*(.35+.65*lit),tp);}
        if(part==3){float line=1.-smoothstep(.0012,.0026,gH);c=mix(c,INK,line*.8);}
        if(part==4){c=mix(INK*1.6,al,lit*.6);c=mix(c,vec3(.62,.6,.52),smoothstep(.955,.965,dot(N,normalize(V+vec3(.1,.8,.4)))));}
        if(part==0&&!head){float mus=1.-smoothstep(.46,.62,ao);c=mix(c,al*vec3(.34,.12,.10),mus*.8);}
        else if(head){float ln=1.-smoothstep(.10,.18,ao);c=mix(c,al*vec3(.10,.03,.03),ln*.92);}
        else if(part!=2)c=mix(c,INK,1.-smoothstep(.36,.46,ao));
        if(part==0){float v1=n3(b*vec3(19.,13.,19.)),v2=n3(b*vec3(44.,30.,44.)+5.);c*=mix(vec3(1.035,.985,.955),vec3(.965,1.01,1.045),v1);c*=.955+.09*v2;} // the uneven wash of a hand-painted skin
        if(part!=2)c+=pow(vColor.rgb,vec3(2.2))*vMat.x*uGlow*1.4*(1.-uKaima)+kGlow;
        // one hard rim, only when the scene opens up and the back light can reach him
        {float from=smoothstep(-.05,.30,-N.x*uSide+N.y*.45),edge=smoothstep(.52,.66,nv)*from*smoothstep(.25,.6,ao);
          c+=(al*vec3(.55,.95,1.15)+vec3(.020,.040,.050))*edge*(part==0?.42:part==2?.22:.85)*(1.-uOpen); // soft sky light along his back, always there
          c+=uRim*uOpen*smoothstep(.70,.73,nv)*from*(part==2?.35:.5);}
        c=mix(c,uFlashCol,uFlash);outgoingLight=c;
        #include <opaque_fragment>
        gl_FragColor.a=0.;`); // alpha 0 marks a fighter, so the finishing pass can treat them apart from the scenery
    };
    this.mesh = new THREE.SkinnedMesh(geo, mat); this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    const hull = (color: string, vs: string, back: string, tint = false) => { const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aBind,color;varying vec3 vIC;attribute vec4 aMat;attribute vec2 aUv;uniform float uInk,uTime,uFlame,uShout;${HAIR_IN}${HN}`).replace('#include <begin_vertex>', vs + HAIR + 'vIC=pow(color,vec3(2.2));').replace('#include <project_vertex>', `#include <project_vertex>\nmvPosition.z-=${back};gl_Position=projectionMatrix*mvPosition;`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vIC;').replace('#include <opaque_fragment>', `${tint ? 'outgoingLight+=vIC*vec3(.13,.055,.06);' : ''}\n#include <opaque_fragment>\ngl_FragColor.a=0.;`); }; return m; };
    // the line swells and thins like a loaded brush, and sits heavier on undersides
    this.ink = new THREE.SkinnedMesh(geo, hull('#050508', 'float pr=n3(aBind*9.)*.7+.55;pr*=normal.y<-.2?1.25:1.;float hp=floor(aMat.w*255./40.+.5);if(hp>4.5&&aBind.x>.03)pr=.5;if(hp>4.5)pr*=1.-aMat.y;if(hp>1.5&&hp<2.5)pr=min(pr,.8)*aMat.y;if(hp>3.5&&hp<4.5)pr=.35;vec3 transformed=position+normal*uInk*pr;if(hp>4.5&&hp!=5.+uShout)transformed=vec3(0.,1.7,0.);', '.014', true));
    // flat licks of flame that climb off the silhouette
    const lick = (r: string, n: string) => `float fn=n3(vec3(aBind.x*9.,aBind.y*7.-uTime*${n},aBind.z*9.)+3.);float fl=pow(fn,2.2)*${r};vec3 transformed=position+(normal*(.012+fl*.55)+vec3(-.25,1.,0.)*fl)*uFlame;`;
    const mA = hull('#ffffff', lick('.34', '3.1'), '.06'), mB = hull('#ffffff', lick('.62', '2.3'), '.12'); mA.color = this.u.uFlameA.value; mB.color = this.u.uFlameB.value;
    this.flames = [new THREE.SkinnedMesh(geo, mA), new THREE.SkinnedMesh(geo, mB)]; this.flames.forEach(f => { f.visible = false; });
    for (const m of [this.mesh, this.ink, ...this.flames]) { m.frustumCulled = false; m.bindMode = 'detached'; m.bind(skel, new THREE.Matrix4()); this.group.add(m); }
    this.group.add(...this.bones);
    // bones already live in this group, so skinning must happen in group space
    for (const b of this.bones) b.matrixAutoUpdate = true;
    const inv = new THREE.Matrix4(), tmp = new THREE.Matrix4();
    skel.update = function (this: THREE.Skeleton) { const p = this.bones[0].parent!; inv.copy(p.matrixWorld).invert(); this.bones.forEach((b, i) => { tmp.multiplyMatrices(inv, b.matrixWorld).multiply(this.boneInverses[i]).toArray(this.boneMatrices!, i * 16); }); if (this.boneTexture) this.boneTexture.needsUpdate = true; };
  }
  apply(p: Pose, dx: number, dy: number, dt: number, wind = 0) {
    this.poser.solve(p, dx, dy, dt, wind);
    this.bones.forEach((b, i) => { b.position.copy(this.poser.pos[i]); b.quaternion.copy(this.poser.quat[i]); });
    this.bones[4].scale.setScalar(this.headScale); this.swing(dx, dy, Math.min(dt, 0.05), wind);
  }
  /** hair lags behind the head, overshoots, settles, and falls the right way when he is upside down */
  private swing(dx: number, dy: number, dt: number, wind: number) {
    const q = this.poser.quat[4], at = new THREE.Vector3(-0.1, 0.2, 0).multiplyScalar(this.headScale).applyQuaternion(q).add(this.poser.pos[4]), move = at.clone().sub(this.hat); if (!(move.length() < 0.6)) move.set(0, 0, 0); this.hat.copy(at); move.x += dx; move.y += dy;
    const inv = q.clone().invert(), down = new THREE.Vector3(0, -1, 0), sag = down.clone().sub(down.clone().applyQuaternion(q)), n = Math.max(1, Math.round(dt * 240)), h = dt / n;
    this.hair.forEach((s, i) => { const w = i ? 12 : 17, z = i ? 0.26 : 0.4, rest = sag.clone().multiplyScalar(i ? 0.045 : 0.012);
      for (let k = 0; k < n; k++) { s.x.addScaledVector(move, -1 / n); s.v.addScaledVector(s.x.clone().sub(rest), -w * w * h).multiplyScalar(Math.exp(-2 * z * w * h)); s.x.addScaledVector(s.v, h); s.x.clampLength(0, i ? 0.07 : 0.026); }
      (i ? this.u.uHairB : this.u.uHairA).value.copy(s.x).applyQuaternion(inv).divideScalar(this.headScale); });
    this.u.uWind.value = 0.006 + wind * 0.012;
  }
  /** change expression: the drawn eyes switch at once, the mouth and cheeks ease over a few frames */
  express(face: THREE.Texture, [open, a, b, c = 0]: Shape, ease = 1, kaima?: THREE.Texture) { const u = this.u, x = u.uExp.value; u.uFace.value = face; if (kaima) u.uFaceK.value = kaima; if (u.uShout.value !== open) ease = 1; u.uShout.value = open; x.x += (a - x.x) * ease; x.y += (b - x.y) * ease; x.z += (c - x.z) * ease; }
  bone(i: number) { return this.bones[i]; }
}
