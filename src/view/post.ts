// The finishing pass. Everyday play is a woodblock print on paper: flat washes, brush lines, pale fog.
// When fighters clash the paper tears (open = 1) and the same scene shows with its real light and depth.
import * as THREE from 'three';
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new THREE.Scene(); qs.add(quad); quad.frustumCulled = false;
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mk = (fs: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v;' + fs, uniforms: u, depthTest: false, depthWrite: false });
const col = (h: string) => ({ value: new THREE.Color(h) });
export class Post {
  w = 1280; h = 720; /** fewer blur passes, for phones */ light = false; rt!: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget[] = []; samples = 4;
  private bright = mk('uniform sampler2D t;void main(){vec4 s=texture2D(t,v);vec3 c=min(s.rgb,vec3(6.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.85,1.7,l),1.);}', { t: { value: null } });
  private blur = mk('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t: { value: null }, d: { value: new THREE.Vector2() } });
  fin = mk(`uniform sampler2D t,b0,b1,b2,dep;uniform vec2 px;uniform float time,flash,rage,noir,invert,red,vig,ca,bloom,sat,open,near,far,camx,wood,focus,plain;uniform vec3 invA,invB,flashCol,dusk,lamp;uniform vec2 tear;
  float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){return ns(p)*.5+ns(p*2.03+7.)*.27+ns(p*4.1+3.)*.15+ns(p*8.3)*.08;}
  float lin(float d){float z=d*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
  float D(vec2 p){return lin(texture2D(dep,p).r);}
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  vec3 pal(float l){ // sumi black, indigo, slate, fog, paper
    vec3 a=vec3(.055,.058,.075),b=vec3(.125,.175,.22),c=vec3(.33,.41,.43),d=vec3(.67,.67,.59),e=vec3(.905,.865,.755);
    return l<.25?mix(a,b,l*4.):l<.5?mix(b,c,l*4.-1.):l<.75?mix(c,d,l*4.-2.):mix(d,e,l*4.-3.);}
  void main(){
    vec2 asp=vec2(px.x/px.y,1.);vec2 o=(v-.5)*ca*.012;vec4 s=texture2D(t,v);vec3 c=s.rgb;if(ca>.001){c.r=texture2D(t,v+o).r;c.b=texture2D(t,v-o).b;}
    if(plain>.5){ // no smoothing in the card at this level: soften the stairs along edges here
      vec2 e=1./px;vec3 W=vec3(.3,.59,.11);vec3 a=min(texture2D(t,v+vec2(-.5,-.5)*e).rgb,2.),b=min(texture2D(t,v+vec2(.5,-.5)*e).rgb,2.),g=min(texture2D(t,v+vec2(-.5,.5)*e).rgb,2.),h=min(texture2D(t,v+vec2(.5,.5)*e).rgb,2.);float A=dot(a,W),B=dot(b,W),G=dot(g,W),H=dot(h,W),lo=min(min(A,B),min(G,H)),hi=max(max(A,B),max(G,H));
      if(hi-lo>.05+hi*.12){vec2 q=vec2(-(A+B-G-H),A+G-B-H);q=clamp(q/(min(abs(q.x),abs(q.y))+.03),-4.,4.)*e;c=min((texture2D(t,v+q*.17).rgb+texture2D(t,v-q*.17).rgb+texture2D(t,v+q*.5).rgb+texture2D(t,v-q*.5).rgb)*.25,max(c,vec3(2.)));}}
    float man=1.-smoothstep(.0,.6,s.a);
    vec3 g=texture2D(b0,v).rgb*.5+texture2D(b1,v).rgb*.45+texture2D(b2,v).rgb*.55;
    // ---- the lit world
    vec3 W=pow(aces((c+g*bloom)*.95),vec3(1./2.2));W=mix(W,W*W*(3.-2.*W),.35);{float wl=dot(W,vec3(.3,.59,.11));W*=mix(mix(vec3(1.),dusk,.30),mix(vec3(1.),lamp,.22),smoothstep(.10,.62,wl));} // each place has its own shade and its own light
    vec3 F=pow(clamp(c,0.,1.),vec3(1./2.2));{float fl=dot(F,vec3(.3,.59,.11));F*=mix(mix(vec3(1.),dusk,.27),mix(vec3(1.),lamp,.24),smoothstep(.16,.60,fl));} // fighters keep their flat colours, but stand in the light of the place: its haze in their shadows, its lamps on their skin
    vec3 real=mix(W,F+pow(g*bloom*.3,vec3(1./2.2))*.35,man);
    // ---- the print
    vec3 print=real;float grain=ns(v*asp*vec2(210.,300.));
    if(wood>.5){ // only worked out when the paper is on show: it is by far the dearest part of the picture
    grain=fb(v*asp*vec2(210.,300.));float fib=ns(v*asp*vec2(34.,900.)+ns(v*asp*40.)*3.),wash=fb(v*asp*5.+vec2(camx*.12,0.));
    float dd=D(v),R=1.3/px.y;vec2 wob=(vec2(ns(v*asp*42.),ns(v*asp*42.+9.))-.5)*R*2.6;
    vec2 q=v+wob;float e=0.,z=D(q);for(int i=0;i<4;i++){float a=float(i)*.7854;vec2 k=vec2(cos(a)/asp.x,sin(a))*R*(1.+.9*ns(v*asp*11.));float n1=D(q+k),n2=D(q-k);e=max(e,abs(n1+n2-2.*z)/max(min(z,min(n1,n2)),.1));}
    float line=smoothstep(.012,.035,e)*smoothstep(34.,12.,z)*smoothstep(.16,.36,ns(v*asp*vec2(60.,46.)+4.)+.22);
    float l=pow(clamp(dot(W,vec3(.35,.5,.15))*1.22,0.,1.),.82);
    float air=smoothstep(6.5,24.,dd),sky=smoothstep(40.,60.,dd);l=mix(l*.95+.06,.62+.30*l,air*.92); // distance fades to bare paper
    float st=5.,tq=l*st+(grain-.5)*.55+(wash-.5)*.5;float lq=(floor(tq)+smoothstep(.40,.60,fract(tq)))/st;
    vec3 P=pal(clamp(lq,0.,1.));
    float mx=max(W.r,max(W.g,W.b)),mn=min(W.r,min(W.g,W.b)),chr=(mx-mn)/max(mx,.05),redness=smoothstep(.12,.34,W.r-max(W.g,W.b)*1.05)*smoothstep(.3,.62,chr);
    P=mix(P,mix(vec3(.36,.075,.065),vec3(.80,.20,.13),smoothstep(.25,.7,W.r)),redness*.92*(1.-air*.45)); // vermilion is the one loud ink
    P=mix(P,vec3(.93,.70,.40),smoothstep(.62,.9,mx)*smoothstep(.08,.3,W.r-W.b)*(1.-redness)*.8*(1.-air)); // lamp ochre
    // drifting mist, drawn as cut bands the way scroll painters did
    vec2 m=vec2(v.x*asp.x+camx*.16,v.y);float band=0.;for(int i=0;i<4;i++){float f=float(i),y=.60-f*.085+.012*sin(m.x*3.+f*2.),x=m.x*(1.1+f*.25)+f*3.7+time*(.012+.006*f)*(mod(f,2.)*2.-1.);float th=.021*smoothstep(.42,.6,ns(vec2(x,f*5.)))+.006*ns(vec2(x*6.,f));band=max(band,smoothstep(.0025,-.0015,abs(m.y-y)-th)*step(.008,th));}
    float behind=smoothstep(7.,9.,dd);P=mix(P,vec3(.90,.865,.765),band*behind*.72);
    // the scene is washed lighter behind the fighters, and lightest right around them, so they stand in front of it
    float halo=0.,near=0.;for(int i=0;i<8;i++){float a=float(i)*.7854+.3;vec2 k=vec2(cos(a)/asp.x,sin(a));near+=1.-smoothstep(0.,.6,texture2D(t,v+k*.007).a);halo+=1.-smoothstep(0.,.6,texture2D(t,v+k*.017).a);}near=smoothstep(.3,2.,near);halo=smoothstep(.0,5.,halo);
    float back=smoothstep(.4,2.,dd-focus)*(1.-redness*.45);P=mix(P,mix(P,vec3(.86,.835,.735),.29),back);P=mix(P,vec3(.93,.90,.80),halo*step(.3,dd-focus+.8)*.27);
    P=mix(P,vec3(.05,.05,.065),line*.93*(1.-back*.22)*(1.-near*.85)); // their own outline is enough
    P*=.93+.10*fib*grain+.05*grain;P=mix(P,P*vec3(.90,.86,.78),smoothstep(.55,.95,length((v-.5)*vec2(1.05,1.2))));
    P+=pow(g*bloom,vec3(.6))*.22*(1.-air*.7);
    vec3 inkman=F*(.99+.018*grain);
    print=mix(P,inkman,man);}
    // ---- the tear between them
    float r=length((v-tear)*asp)+(fb(v*asp*7.)-.5)*.34+(ns(v*asp*60.)-.5)*.02,ed=open*1.75-.12;float in_=smoothstep(ed+.003,ed-.003,r),lip=smoothstep(ed+.030,ed+.024,r)*(1.-in_)*step(.001,open)*step(open,.999);
    vec3 outc=mix(print,real,max(in_,1.-wood));outc=mix(outc,vec3(.95,.925,.86)*(.9+.12*grain),lip);
    if(rage>0.){float rl=dot(outc,vec3(.3,.59,.11)),rr=length((v-.5)*vec2(1.,1.1))+(grain-.5)*.05;vec3 red=mix(vec3(.045,.0,.015),vec3(.80,.055,.085),smoothstep(.22,.80,rl+(grain-.5)*.12))*smoothstep(.78,.26,rr);if(noir>.5){float s2=smoothstep(.10,.86,rl+(grain-.5)*.10),wm=smoothstep(.05,.22,outc.r-outc.b)*smoothstep(.34,.75,rl);red=mix(mix(vec3(.010,.010,.013),vec3(.84,.82,.77),s2),vec3(1.,.74,.26)*(.35+.9*s2),wm*.85)*smoothstep(.92,.30,rr);}outc=mix(outc,red,rage*(1.-man)*(.72+.28*smoothstep(.1,.4,rr)));} // No Mercy: everything but the fighters turns red and black
    c=outc;c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,sat);
    float d2=length((v-.5)*vec2(1.05,1.));c*=1.-vig*smoothstep(.4,.9,d2);
    float lu=dot(c,vec3(.3,.59,.11));if(invert>0.)c=mix(c,mix(invB,invA,man>.5?step(.12,lu):0.),invert);
    c=mix(c,flashCol,flash);c+=(h2(v*px+fract(time)*7.)-.5)/200.;gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, dep: { value: null }, px: { value: new THREE.Vector2() }, time: { value: 0 }, flash: { value: 0 }, flashCol: col('#fff'), rage: { value: 0 }, /** FORMS: the Guardian sees it in black and white, with gold left in the lamps */ noir: { value: 0 }, invert: { value: 0 }, dusk: { value: new THREE.Color(1, 1, 1) }, lamp: { value: new THREE.Color(1, 1, 1) }, invA: col('#2f9a68'), invB: col('#050508'), red: { value: 0 }, vig: { value: 0.25 }, plain: { value: 0 }, ca: { value: 0 }, bloom: { value: 0.6 }, sat: { value: 1 }, open: { value: 0 }, wood: { value: 1 }, focus: { value: 5 }, near: { value: 0.1 }, far: { value: 90 }, camx: { value: 0 }, tear: { value: new THREE.Vector2(0.5, 0.5) } });
  constructor(public gl: THREE.WebGLRenderer) { this.fin.uniforms.invA.value.convertLinearToSRGB(); this.fin.uniforms.invB.value.convertLinearToSRGB(); }
  size(w: number, h: number) { if (this.rt && w === this.w && h === this.h && this.rt.samples === this.samples) return; this.w = w; this.h = h; this.rt?.dispose(); this.rt?.depthTexture?.dispose(); const depthTexture = new THREE.DepthTexture(w, h); this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.samples, depthTexture }); this.b.forEach(x => x.dispose()); this.b = [3, 3, 8, 8, 20, 20].map(k => new THREE.WebGLRenderTarget(Math.ceil(w / k), Math.ceil(h / k), { type: THREE.HalfFloatType, depthBuffer: false })); }
  private aim = [new THREE.Color(1, 1, 1), new THREE.Color(1, 1, 1)]; private from = ''; private c = new THREE.Color();
  /** the colours of the light: sky, haze, lamps. They slide over, so walking from place to place never jumps */
  light_(t: [string, string, string], dt: number) { const key = t.join(); if (key !== this.from) { this.from = key; const even = (o: THREE.Color) => { o.convertLinearToSRGB(); const l = Math.max(0.05, o.r * 0.3 + o.g * 0.59 + o.b * 0.11); o.multiplyScalar(1 / l); const f = (v: number) => Math.max(0.55, Math.min(1.7, v)); o.setRGB(f(o.r), f(o.g), f(o.b)); return o; }; even(this.aim[0].set(t[0])).lerp(even(this.c.set(t[1])), 0.5); even(this.aim[1].set(t[2])); } const k = 1 - Math.exp(-dt * 3); this.fin.uniforms.dusk.value.lerp(this.aim[0], k); this.fin.uniforms.lamp.value.lerp(this.aim[1], k); }
  private pass(m: THREE.Material, to: THREE.WebGLRenderTarget | null) { quad.material = m; this.gl.setRenderTarget(to); this.gl.render(qs, cam); }
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    const g = this.gl; g.setRenderTarget(this.rt); g.clear(); g.render(scene, camera); let src = this.rt.texture;
    for (let i = 0; i < 6; i += 2) {
      const [a, b] = [this.b[i], this.b[i + 1]], B = this.blur.uniforms;
      if (i === 0) { this.bright.uniforms.t.value = src; this.pass(this.bright, a); } else { B.t.value = src; B.d.value.set(1 / a.width, 0); this.pass(this.blur, a); }
      for (let k = 0; k < (this.light ? 1 : 2); k++) { B.t.value = a.texture; B.d.value.set(1.2 / a.width, 0); this.pass(this.blur, b); B.t.value = b.texture; B.d.value.set(0, 1.2 / a.height); this.pass(this.blur, a); }
      src = a.texture;
    }
    const u = this.fin.uniforms; u.t.value = this.rt.texture; u.dep.value = this.rt.depthTexture; u.b0.value = this.b[0].texture; u.b1.value = this.b[2].texture; u.b2.value = this.b[4].texture; u.px.value.set(this.w, this.h); u.plain.value = this.samples ? 0 : 1; u.near.value = camera.near; u.far.value = camera.far; u.camx.value = camera.position.x; u.focus.value = Math.max(1, camera.position.z); this.pass(this.fin, null);
  }
}
