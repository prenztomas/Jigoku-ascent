// Pictures of the Station Master in the game's own look, with Kaouma for size. Model: tools/char/station-master.py
import * as THREE from 'three'; import { Character, unpack } from '../src/view/character'; import { Post } from '../src/view/post'; import K from '../src/view/models/kaouma'; import { kaoumaFace } from '../src/view/faces'; import { P } from '../src/view/poses';
import '@fontsource/dela-gothic-one';
const c = document.getElementById('c') as HTMLCanvasElement, gl = new THREE.WebGLRenderer({ canvas: c, antialias: false, preserveDrawingBuffer: true }); gl.shadowMap.enabled = true; gl.toneMapping = THREE.NoToneMapping; gl.autoClear = false;
const post = new Post(gl); post.fin.uniforms.wood.value = 0;
const calm = location.hash === '#calm', file = '/bridge-bride', meta = await (await fetch(file + '.json')).json(), buf = await (await fetch(file + '.bin')).arrayBuffer(); await unpack(K); await document.fonts.load('40px "Dela Gothic One"', '地獄行片道');
const ib = new THREE.InterleavedBuffer(new Float32Array(buf, 0, meta.n * meta.floats), meta.floats), geo = new THREE.BufferGeometry(); let o = 0;
for (const [k, n] of [['position', 3], ['normal', 3], ['aCol', 3], ['aMat', 3], ['aUv', 2]] as const) { geo.setAttribute(k, new THREE.InterleavedBufferAttribute(ib, n, o)); o += n; } geo.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, meta.n * meta.floats * 4, meta.i), 1));
const SC = 1.0, u: any = { uInk: { value: .012 }, uI: { value: 1 }, uBurn: { value: 0 }, uLan: { value: [new THREE.Vector3(3.2, 4.2, 2), new THREE.Vector3(3.6, 3.4, 2), new THREE.Vector3(-3.4, 3.6, 2.4)] } };
const N3 = `float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const mat = new THREE.MeshLambertMaterial({ color: '#fff', side: THREE.DoubleSide });
mat.onBeforeCompile = s => {
  Object.assign(s.uniforms, u);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aCol,aMat;attribute vec2 aUv;varying vec3 vC,vM,vB,vBN;varying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aCol;vM=aMat;vU=aUv;vB=position;vBN=normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vC,vM,vB,vBN;varying vec2 vU;uniform float uI,uBurn;${N3}
  vec3 L(vec3 c){return pow(c,vec3(2.2));}
  // gold waves (seigaiha): distance to the nearest ring of overlapping fans
  float waves(vec2 p){float o=9.;for(int k=0;k<2;k++){vec2 c=vec2(0.);for(int j=2;j>=0;j--){float row=floor(p.y*2.)-float(j)+1.;vec2 q=vec2(p.x-mod(row,2.)*.5,p.y-row*.5);q.x=q.x-floor(q.x+.5);float r=length(q);if(r<.5&&q.y>-.0){o=abs(mod(r+.04,.16)-.08)/.08;}}if(o<8.)break;}return o;}`).replace('#include <opaque_fragment>', `
  int k=int(vM.x+.5);vec3 V=normalize(vViewPosition),N=normalize(normal),b=vB,al=L(vC);vec3 BN=normalize(vBN);float nv=abs(dot(N,V)),q=reflectedLight.directDiffuse.r*3.14159/uI,ao=vM.y;
  const vec3 INK=vec3(.006,.005,.010);float e=fwidth(q)*.8+.004;vec3 tint=vec3(.42,.34,.58);float cut=.30;vec3 c;
  float jag=(n3(b*9.)-.5)*.10+(n3(b*31.)-.5)*.05;q+=jag;
  if(k==2){float x=vM.z+(n3(vec3(b.xz*3.,b.y*2.))-.5)*.22;al=mix(al,L(vec3(.93,.45,.50)),smoothstep(.16,.20,x));al=mix(al,L(vec3(.78,.09,.20)),smoothstep(.36,.40,x));al=mix(al,L(vec3(.42,.02,.13)),smoothstep(.74,.78,x));
    float w=waves(vU*1.0),g=smoothstep(.55,.35,w)*smoothstep(.22,.42,x);al=mix(al,L(vec3(.93,.66,.26)),g*.9);float wh=smoothstep(.5,.35,waves(vU*1.0))*(1.-smoothstep(.10,.2,x));al*=1.-.10*wh;tint=mix(vec3(.50,.47,.72),vec3(.40,.24,.50),smoothstep(.1,.4,x));cut=.34;}
  if(k==1||k==5)tint=vec3(.62,.44,.66);
  if(k==9)tint=vec3(.45,.4,.7);
  c=mix(al*tint,al,smoothstep(cut-e,cut+e,q));
  if(k==1){c=mix(c,al*1.25,smoothstep(.93,.95,q));}
  if(k==5){vec2 p=vU;p.x=abs(p.x);float f=vM.z,w=fwidth(vU.y)+.001;
    c=mix(c,L(vec3(.90,.36,.40)),.45*smoothstep(.13,.0,length((p-vec2(.27,-.16))*vec2(1.,1.5)))*f); // blush
    // the hood's shadow swallows everything above the nose
    float sh=smoothstep(-.12-.03,-.12+.03,vU.y-.05*cos(vU.x*7.)+(n3(b*7.)-.5)*.05);c=mix(c,L(vec3(.16,.05,.15)),sh*.96);
    float hr=vU.y-(.40-.55*p.x*p.x*2.2);c=mix(c,L(vec3(.075,.05,.10)),smoothstep(-w,w,hr));
    // eyes: two thin gold crescents that shine out of the dark, slanting up
    vec2 y=p-vec2(.215,.02+.0);y=mat2(.956,.292,-.292,.956)*y;float lid=y.y-(.052-y.x*y.x*3.2),lo=(-.030+y.x*y.x*1.5)-y.y,ey=max(lid,lo);c=mix(c,vec3(1.9,.95,.22),smoothstep(w,-w,ey)*f);float pu=length(y*vec2(1.7,1.)-vec2(0.,.008))-.030;c=mix(c,vec3(.75,.02,.05),smoothstep(w,-w,max(pu,ey))*f);pu=length(y*vec2(3.4,1.)-vec2(0.,.008))-.026;c=mix(c,INK,smoothstep(w,-w,max(pu,ey))*f);
    float lash=abs(lid)-.010-.012*smoothstep(.0,.13,y.x);c=mix(c,vec3(.55,.03,.05),smoothstep(w,-w,max(lash,abs(y.x-.01)-.135))*f);
    // small red lips, then a smile sewn far too wide in thread
    vec2 m=p-vec2(0.,-.365);float up=m.y-(.040-.9*pow(abs(m.x-.028),1.3)),dn=-.050+4.2*m.x*m.x-m.y;c=mix(c,L(vec3(.80,.05,.12)),smoothstep(w,-w,max(up,dn))*f);float sm=abs(m.y-.55*m.x*m.x*1.8+.004)-.0065;c=mix(c,L(vec3(.45,.0,.06)),smoothstep(w,-w,max(sm,p.x-.33))*f);float st=max(abs(fract(p.x*21.)-.5)-.10,abs(m.y-.55*m.x*m.x*1.8+.004)-.034);c=mix(c,L(vec3(.88,.06,.14)),smoothstep(.02,-.02,st*.6)*step(.095,p.x)*step(p.x,.335)*f);
  }
  if(k==3)c=mix(vec3(1.3,.45,.06),vec3(1.8,1.3,.5),smoothstep(.55,.6,nv));
  if(k==4){c=mix(L(vec3(.55,.02,.12)),L(vec3(.95,.10,.18)),smoothstep(.22,.26,q));c+=vec3(.55,.03,.05)*smoothstep(.45,.75,nv)*.45;}
  if(k==6){float r=length(vU*vec2(.8,1.));c=mix(vec3(.95,.20,.05),vec3(1.55,.72,.20),smoothstep(1.0,.25,r+(n3(b*5.)-.5)*.2));c*=mix(1.,.72,smoothstep(.36,.46,abs(fract(vU.y*4.)-.5)));
    if(vM.z>.5&&BN.z>0.){vec2 p=vec2(abs(vU.x),vU.y);float w=fwidth(vU.y)+.004;float ey=length((p-vec2(.36,.20))*vec2(1.,.72))-.135,mo=length((p-vec2(0.,-.34))*vec2(.85,.8))-.20;c=mix(c,vec3(.10,.004,.012),smoothstep(w,-w,min(ey,mo)));c=mix(c,vec3(1.7,1.2,.5),smoothstep(w,-w,length(p-vec2(.38,.17))-.035));}}
  if(k==7){c=mix(c,al*1.8+.03,smoothstep(.80-e,.80+e,q));c=mix(c,al*tint*.45,1.-smoothstep(.0,.04,q));}
  if(k==8){float gr=n3(b*vec3(2.,2.,14.));c=mix(c,c*.72,step(.62,gr));c=mix(c,al*1.35+.02,smoothstep(.86-e,.86+e,q));}
  if(k==9){float st=n3(vec3(b.x*26.,b.y*1.6,b.z*26.));c=mix(c,L(vec3(.44,.30,.56)),smoothstep(.62,.66,st)*smoothstep(.35,.5,q));}
  if(k!=3&&k!=5&&k!=6){vec3 lm=vec3(0.);for(int i=0;i<3;i++){vec3 m=uLan[i]-b;float d=length(m),h=dot(BN,m/d)/(1.+d*d*1.1),w=fwidth(h)+.004;lm+=vec3(1.7,.62,.16)*smoothstep(.22-w,.22+w,h+jag*.4);}c+=(al+.02)*lm*.55;
    float rm=smoothstep(.36,.30,nv)*smoothstep(.0,.3,N.x*.75+N.y*.5);c+=(al*vec3(1.3,.40,.55)+vec3(.05,.006,.014))*rm*(k==4?.2:.85);}
  outgoingLight=c;
  #include <opaque_fragment>
  gl_FragColor.a=0.;`).replace('uniform float uI,uBurn;','uniform float uI,uBurn;uniform vec3 uLan[3];');
};
const hull = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: u, vertexShader: `attribute vec3 aCol,aMat;varying float k;uniform float uInk;${N3}void main(){k=aMat.x;vec4 m=modelViewMatrix*vec4(position,1.);float w=uInk*(.45+1.1*n3(position*3.))*(k>2.5&&k<4.5?.6:1.);gl_Position=projectionMatrix*(modelViewMatrix*vec4(position+normal*w*clamp(-m.z/14.,.45,1.6),1.));}`, fragmentShader: 'varying float k;void main(){gl_FragColor=vec4(k>2.5&&k<3.5?vec3(.5,.05,.0):k>3.5&&k<4.5?vec3(.05,.0,.012):vec3(.006,.005,.010),0.);}' });
const s = new THREE.Scene(), boss = new THREE.Group(), m1 = new THREE.Mesh(geo, mat), m2 = new THREE.Mesh(geo, hull); m1.castShadow = m1.receiveShadow = true; m1.frustumCulled = m2.frustumCulled = false; boss.add(m1, m2); boss.scale.setScalar(SC); s.add(boss);
s.add(new THREE.HemisphereLight('#6fa9b8', '#1a1420', 1.1)); const k = new THREE.DirectionalLight('#ffd9a8', 2.6); u.uI.value = 2.6; k.position.set(-5, 9, 9); k.target.position.set(0, 2.5, 0); k.castShadow = true; k.shadow.mapSize.set(4096, 4096); Object.assign(k.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, far: 30 }); k.shadow.bias = -.0012; k.shadow.normalBias = .05; s.add(k, k.target);
// plain painted ground and sky, only for these pictures
const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { asp: { value: 1 }, warm: { value: calm ? new THREE.Vector3(.46, .34, .24) : new THREE.Vector3(.42, .10, .09) }, dark: { value: calm ? new THREE.Vector3(.07, .13, .19) : new THREE.Vector3(.040, .016, .050) }, sun: { value: new THREE.Vector2(.5, .6) } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: `varying vec2 v;uniform float asp;uniform vec2 sun;uniform vec3 warm,dark;${N3}void main(){vec2 p=(v-sun)*vec2(asp,1.);float f=n3(vec3(p*vec2(3.,9.),1.))*.6+n3(vec3(p*vec2(9.,30.),4.))*.4;float d=length(p)+(f-.5)*.16;vec3 c=mix(warm,dark,smoothstep(.12,.62,d));c=mix(c,c*.45,smoothstep(.50,.56,f)*.7);gl_FragColor=vec4(c,1.);}` })); sky.frustumCulled = false; sky.renderOrder = -10; s.add(sky);
const fl = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: '#2a2732' })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s.add(fl); s.fog = new THREE.Fog('#160f18', 14, 30);
let A: Character | undefined;
(window as any).shot = (o: any) => {
  const [w, h] = o.size; gl.setPixelRatio(1); gl.setSize(w, h, false); post.size(w, h); const cam = new THREE.PerspectiveCamera(o.fov ?? 28, w / h, .1, 60); cam.position.set(...(o.pos as [number, number, number])); cam.lookAt(...(o.look as [number, number, number])); (sky.material as THREE.ShaderMaterial).uniforms.asp.value = w / h; if (o.sun) (sky.material as THREE.ShaderMaterial).uniforms.sun.value.set(...(o.sun as [number, number]));
  u.uInk.value = o.ink ?? .020; if (A) s.remove(A.group); A = undefined;
  if (o.kaouma) { A = new Character('k', K, kaoumaFace('calm')); for (let i = 0; i < 90; i++) A.apply(P({}), 0, 0, 1 / 60); A.group.position.set(...(o.kaouma as [number, number, number])); A.group.rotation.y = o.turn ?? 0; A.u.uFaceL.value.set(0.5, 0.62, 0.72).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), o.turn ?? 0); s.add(A.group); const bx = new THREE.Box3().setFromObject(A.mesh); console.log('kaouma top', bx.max.y); }
  post.render(s, cam); return c.toDataURL('image/png');
};
(window as any).ready = 1;
