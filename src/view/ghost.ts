// The spirit behind him: a giant see-through copy of the fighter, and the fist he throws with it.
import * as THREE from 'three';
import { Character, geometry } from './character';
import { NOISE, over } from './brush';
import fist from './models/fist';
type Model = { n: number; i: number; q: number; data: string };
const FS = `uniform vec3 cA,cB;uniform float o,t;varying vec3 gN,gV,gP;${NOISE}
void main(){vec3 N=normalize(gN+vec3(0.,0.,1e-5)),V=normalize(gV);float f=1.-abs(dot(N,V));float n=ns(vec2(gP.x*7.+gP.z*9.,gP.y*6.-t*2.6)),m=ns(vec2(gP.x*22.+gP.z*20.,gP.y*9.-t*5.));
float k=f+(n-.5)*.55;vec3 c=cB*.22;c=mix(c,cB,step(.42,k));c=mix(c,cA,step(.66,k));c=mix(c,vec3(1.,.62,.40),step(.90,k));c=mix(c,vec3(.0045),step(.86,m)*step(k,.66));
float a=o*(k>.42?1.:.72);a*=step(.18+.55*(1.-min(1.,o*1.25)),n+.25);if(a<.02)discard;gl_FragColor=vec4(c,a);}`;
const uni = () => ({ cA: { value: new THREE.Color('#c2183a') }, cB: { value: new THREE.Color('#3b0f63') }, o: { value: 0 }, t: { value: 0 } });
export class Ghost {
  c: Character; u = uni();
  constructor(model: Model, key = 'k', who = 0) {
    this.c = new Character(key, model, new THREE.Texture(), null, who); const add = () => new THREE.ShaderMaterial({ uniforms: this.u, ...over, side: THREE.FrontSide, vertexShader: `#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 gN,gV,gP;void main(){#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\ngP=position;vec4 m=modelViewMatrix*vec4(transformed,1.);gN=normalMatrix*objectNormal;gV=-m.xyz;gl_Position=projectionMatrix*m;}`.replace('void main(){', 'void main(){\n'), fragmentShader: FS });
    this.c.mesh.material = add(); this.c.mesh.castShadow = this.c.mesh.receiveShadow = false; this.c.mesh.renderOrder = 12;
    // hidden pass first, so the far side of the body never shows through
    this.c.ink.material = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true }); this.c.ink.renderOrder = 11; this.c.flames.forEach(f => { this.c.group.remove(f); }); this.c.group.visible = false;
  }
}
/** the thrown fist: solid enough to read as knuckles at a glance, drawn in black, purple, red and one hot light, with flame eating its wrist */
const FIST = `uniform vec3 cA,cB;uniform float o,t;varying vec3 gN,gV,gP;${NOISE}
void main(){vec3 N=normalize(gN+vec3(0.,0.,1e-5)),V=normalize(gV);float f=1.-abs(dot(N,V)),l=dot(N,normalize(vec3(.25,.8,.55)));float n=ns(vec2(gP.y*2.4+gP.z*2.,gP.x*1.5+t*5.)),m=ns(vec2(gP.y*9.+gP.z*8.,gP.x*3.+t*9.));
float k=l+(m-.5)*.22;vec3 c=mix(vec3(.016,.003,.03),cB*.9,step(-.30,k));c=mix(c,cA,step(.08,k));c=mix(c,vec3(1.,.30,.16),step(.52,k));c=mix(c,vec3(1.,.80,.55),step(.84,k));c=mix(c,vec3(1.,.42,.30),step(.80,f)*step(-.1,N.y));
float wrist=smoothstep(-.55,.05,gP.x+(n-.5)*.5);if(wrist<.5||o<n*.98)discard;gl_FragColor=vec4(c,1.);}`;
export class SpiritFist {
  m = new THREE.Group(); u = uni();
  constructor() {
    const g = geometry('fist', fist as Model).clone(); g.translate(0, -0.97, -0.63); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -Math.SQRT1_2, Math.SQRT1_2), new THREE.Vector3(1, 0, 0)));
    const mk = (hull: number, fragmentShader: string, back = hull > 0) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, ...over, depthTest: true, depthWrite: true, side: back ? THREE.BackSide : THREE.FrontSide, vertexShader: `varying vec3 gN,gV,gP;void main(){gP=position*6.;vec4 m=modelViewMatrix*vec4(position+normal*${hull.toFixed(4)},1.);gN=normalMatrix*normal;gV=-m.xyz;gl_Position=projectionMatrix*m;}`, fragmentShader })); m.frustumCulled = false; m.renderOrder = hull ? 13 : back ? 13.5 : 14; this.m.add(m); };
    mk(0.0034, FIST.replace('gl_FragColor=vec4(c,1.)', 'gl_FragColor=vec4(vec3(.004,.002,.006),1.)')); mk(0, FIST.replace('float wrist', 'c=mix(cA,vec3(1.,.42,.20),step(.45,n));c=mix(c,vec3(1.,.80,.55),step(.70,n));float wrist'), true); /* the open wrist is full of fire */ mk(0, FIST); this.m.visible = false;
  }
}
