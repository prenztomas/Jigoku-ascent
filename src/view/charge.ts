// Agario holding his Basic Attack: a ring on the ground that closes as the wind gathers, thin arcs that wind tighter and faster around him,
// and splinters drawn in toward the sword. When the ring is whole it flashes white once and stays lit: let go now.
import * as THREE from 'three';
import { light, type Edges } from './edge';
const RING = `varying vec2 v;uniform float k,t,flash;void main(){vec2 p=(v-.5)*2.;float r=length(p),a=atan(p.y,-p.x)/6.2832+.5,aa=fwidth(r)*1.3,full=step(.999,k);
float w=.030+.018*full,on=step(a,k),body=smoothstep(w+aa,w-aa,abs(r-.80)),rail=smoothstep(aa,0.,abs(r-.90)-.004)+smoothstep(aa,0.,abs(r-.70)-.004),tip=exp(-abs(a-k)*60.)*(1.-full)*body;
float n=.5+.5*sin(a*6.2832*3.-t*14.+r*9.),streak=full*smoothstep(.96,1.,n)*smoothstep(.2,.7,r)*step(r,.70);float halo=exp(-abs(r-.80)*(16.-8.*flash))*(on*.55+flash)*smoothstep(1.,.92,r);
vec3 c=mix(vec3(.16,.95,1.75),vec3(1.9,2.1,2.2),max(full*(.65+.35*sin(t*22.)),tip))*body*on+vec3(.10,.45,1.2)*rail*.6+vec3(.03,.30,1.)*halo+vec3(.3,1.,1.8)*streak*.7;gl_FragColor=vec4(c,max(body*on,rail*.35)*.95);}`;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export class Charge {
  ring = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5), new THREE.ShaderMaterial({ ...light, uniforms: { k: { value: 0 }, t: { value: 0 }, flash: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: RING }));
  private next = 0; private n = 0; private was = 0;
  constructor(private edges: Edges) { this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.03; this.ring.visible = false; this.ring.renderOrder = 22; }
  /** k: how much wind has gathered, 0 to 1, or below 0 when he isn't charging. sword: the middle of his blade */
  update(dt: number, k: number, x: number, dir: number, sword: THREE.Vector3) {
    const u = this.ring.material.uniforms; this.ring.visible = k >= 0; if (k < 0) { this.was = this.next = 0; u.flash.value = 0; return; }
    this.ring.position.x = x; u.k.value = k; u.t.value += dt; u.flash.value = Math.max(0, u.flash.value - dt * 3.5); const e = this.edges;
    if (k >= 1 && this.was < 1) { u.flash.value = 1; e.glint(sword, 2.3, 0.3); e.shards(sword, 40, V(0, 1, 0), 5, 0.9); for (const j of [0, 1]) e.arc(V(x, 0.35 + j * 0.8, 0), 1.3, new THREE.Euler(-1.25, j * 2.4, 0.2 - j * 0.4, 'YXZ'), 0, { span: 5.6, fat: 0.13, d: 0.36, spin: 12, grow: 0.5 }); }
    this.was = k; this.next -= dt; if (this.next > 0) return; this.next = 0.10 - 0.045 * k; const n = this.n++, a = n * 2.4;
    if (n % 2 === 0) e.arc(V(x, 0.25 + (n / 2 % 4) * 0.45, 0), 1.25 - 0.35 * k, new THREE.Euler(-1.28, a, 0.22 * Math.sin(n), 'YXZ'), 0, { span: 2.6 + 2.2 * k, fat: 0.05 + 0.08 * k, d: 0.3, spin: 7 + 8 * k, grow: -0.45 });
    for (let i = 0; i < 2; i++) { const b = a + i * 3.3, from = sword.clone().add(V(Math.cos(b) * 1.5, 0.35 + Math.abs(Math.sin(b * 1.7)) * 0.9, Math.sin(b) * 0.9)); e.shards(from, 1, sword.clone().sub(from).normalize(), 3.5 + 2 * k, 0.04, 0.011); }
    void dir;
  }
}
