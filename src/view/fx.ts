// Effects: pixelfx sprites, limb trails, spirit projections, debris and drifting lights.
import * as THREE from 'three';
import { clearFrame, composite, createFrame, createFx } from 'pixelfx';
import * as hitSpark from 'pixelfx/fx/impacts/hit-spark'; import * as crit from 'pixelfx/fx/impacts/crit-hit'; import * as parry from 'pixelfx/fx/impacts/parry'; import * as slam from 'pixelfx/fx/impacts/ground-slam'; import * as landing from 'pixelfx/fx/impacts/heavy-landing'; import * as blunt from 'pixelfx/fx/impacts/blunt-hit'; import * as burst from 'pixelfx/fx/arcane/mana-burst'; import * as charge from 'pixelfx/fx/lightning/charge-up'; import * as frameFx from 'pixelfx/fx/impacts/impact-frame'; import * as darkEx from 'pixelfx/fx/shadow/dark-explosion';
export const FXM: Record<string, any> = { hitSpark, crit, parry, slam, landing, blunt, burst, charge, darkEx };
export const PAL = {
  green: ['#04140c', '#0b4a2e', '#138a50', '#2fd07a', '#8dffb6', '#d8ffe6', '#ffffff'], gold: ['#2a1206', '#7a3a10', '#c9781f', '#ffb53a', '#ffe08a', '#fff6cf', '#ffffff'],
  blue: ['#07121f', '#15395a', '#2b74a8', '#58b8e0', '#a6e6ff', '#e2f8ff', '#ffffff'], kaima: ['#12040f', '#4a0c3a', '#9c1650', '#e8324a', '#7dffb0', '#d8ffe6', '#ffffff'], bone: ['#2a2422', '#5a4a40', '#94806a', '#c9b79a', '#efe3c8', '#fff8e8', '#ffffff'],
};
interface Spr { fx: any; f: any; px: Uint8ClampedArray; tex: THREE.DataTexture; m: THREE.Mesh; acc: number }
export class Fx {
  /** the first spark's material is kept, so its shader is never rebuilt mid-fight */
  private spare?: THREE.Material;
  root = new THREE.Group(); private live: Spr[] = []; private bits: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Vector3; w: THREE.Vector3; s: THREE.Vector3; life: number; kind: number }[] = [];
  private inst: THREE.InstancedMesh[]; rings: { m: THREE.Mesh; t: number; d: number; r: number }[] = [];
  constructor() {
    this.inst = [new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#4a3326', roughness: 0.8 }), 90), new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#f0e2c0', emissive: '#7a5a2c', side: THREE.DoubleSide }), 90)];
    this.inst.forEach(i => { i.count = 0; i.frustumCulled = false; i.castShadow = true; this.root.add(i); });
  }
  play(name: string, x: number, y: number, z: number, o: { flip?: boolean; pal?: string[]; scale?: number; skip?: number; angle?: number; opts?: object } = {}) {
    if (this.live.length > 14) this.kill(this.live[0]);
    const mod = FXM[name], [w, h] = mod.meta.size, oy = mod.meta.origin[1], ox = o.flip ? w - mod.meta.origin[0] : mod.meta.origin[0], k = (o.scale ?? 1) * 0.021;
    const fx = createFx(mod, { x: ox, y: oy, flip: o.flip, palette: o.pal ?? PAL.green, angle: o.angle ?? 0, seed: (Math.random() * 1e6) | 0, ...o.opts });
    const f = createFrame(w, h), px = new Uint8ClampedArray(w * h * 4), tex = new THREE.DataTexture(new Uint8Array(px.buffer), w, h); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.flipY = false;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * k, h * k), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: name !== 'landing' && name !== 'slam' ? false : true, uniforms: { t: { value: tex } }, vertexShader: 'varying vec2 v;void main(){v=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D t;void main(){vec4 c=texture2D(t,v);if(c.a<.01)discard;vec3 q=pow(c.rgb,vec3(2.2));gl_FragColor=vec4(q*(1.+1.5*smoothstep(.55,1.,max(q.r,max(q.g,q.b)))),c.a);}' }));
    m.geometry.translate((w / 2 - ox) * k, (oy - h / 2) * k, 0); m.position.set(x, y, z); m.renderOrder = 20; m.userData.flat = name === 'landing' || name === 'slam'; this.root.add(m);
    fx.update((o.skip ?? 0) + 0.02); const s: Spr = { fx, f, px, tex, m, acc: 1 }; this.live.push(s); this.draw(s); return s;
  }
  private draw(s: Spr) { clearFrame(s.f); s.fx.draw(s.f); composite(s.f, s.px, null); s.tex.needsUpdate = true; }
  private kill(s: Spr) { this.root.remove(s.m); s.tex.dispose(); s.m.geometry.dispose(); if (this.spare) (s.m.material as THREE.Material).dispose(); this.spare ??= s.m.material as THREE.Material; this.live = this.live.filter(q => q !== s); }
  ring(x: number, y: number, z: number, r: number, col: string, d = 0.5, flat = true) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 56), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, y, z); if (flat) m.rotation.x = -Math.PI / 2; this.root.add(m); this.rings.push({ m, t: 0, d, r });
  }
  debris(x: number, y: number, z: number, dir: number, n: number, paper = true) {
    for (let i = 0; i < n; i++) { const k = paper && i % 2 ? 1 : 0; this.bits.push({ p: new THREE.Vector3(x, y + (Math.random() - 0.3) * 1.8, z + (Math.random() - 0.5) * 2.4), v: new THREE.Vector3(dir * (1 + Math.random() * 5) * (Math.random() < 0.25 ? -0.6 : 1), 1 + Math.random() * 4.5, (Math.random() - 0.4) * 3.5), r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6), w: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14), s: k ? new THREE.Vector3(0.1 + Math.random() * 0.2, 0.1 + Math.random() * 0.2, 1) : new THREE.Vector3(0.03, 0.1 + Math.random() * 0.45, 0.03), life: 2.6 + Math.random(), kind: k }); }
    this.bits = this.bits.slice(-160);
  }
  update(dt: number, frozen: boolean, face: THREE.Quaternion) {
    for (const s of this.live) if (!s.m.userData.flat) s.m.quaternion.copy(face);
    for (const s of [...this.live]) { s.fx.update(frozen ? dt * 0.35 : dt); s.acc += dt; if (s.acc > 1 / 30) { s.acc = 0; this.draw(s); } if (s.fx.done()) this.kill(s); }
    for (const r of [...this.rings]) { r.t += frozen ? dt * 0.4 : dt; const u = Math.min(1, r.t / r.d), e = 1 - (1 - u) ** 3; r.m.scale.setScalar(0.1 + e * r.r); (r.m.material as THREE.MeshBasicMaterial).opacity = (1 - u) ** 1.5; if (u >= 1) { this.root.remove(r.m); this.rings = this.rings.filter(q => q !== r); } }
    if (!frozen) for (const b of this.bits) { b.life -= dt; b.v.y -= (b.kind ? 5 : 11) * dt; if (b.kind) b.v.multiplyScalar(1 - 1.4 * dt); b.p.addScaledVector(b.v, dt); b.r.addScaledVector(b.w, dt); if (b.p.y < 0.03) { b.p.y = 0.03; b.v.set(b.v.x * 0.5, -b.v.y * 0.25, b.v.z * 0.5); b.w.multiplyScalar(0.4); if (b.kind) b.r.x = Math.PI / 2; } }
    this.bits = this.bits.filter(b => b.life > 0); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), n = [0, 0];
    for (const b of this.bits) { if (n[b.kind] >= 90) continue; e.set(b.r.x, b.r.y, b.r.z); q.setFromEuler(e); sc.copy(b.s).multiplyScalar(Math.min(1, b.life * 2)); this.inst[b.kind].setMatrixAt(n[b.kind]++, M.compose(b.p, q, sc)); }
    this.inst.forEach((i, k) => { i.count = n[k]; i.instanceMatrix.needsUpdate = true; });
  }
}
/** a glowing ribbon that follows a fist or a foot */
export class Trail {
  mesh: THREE.Mesh; private pts: { a: THREE.Vector3; b: THREE.Vector3; k: number }[] = []; private N = 14; private pos: Float32Array; private al: Float32Array; u = { col: { value: new THREE.Color('#2fd07a') } };
  constructor() {
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(this.N * 6); this.al = new Float32Array(this.N * 4); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('al', new THREE.BufferAttribute(this.al, 2));
    const idx: number[] = []; for (let i = 0; i < this.N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: this.u, vertexShader: 'attribute vec2 al;varying vec2 v;void main(){v=al;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform vec3 col;void main(){float e=abs(v.y);float core=smoothstep(.55,.0,e);float a=v.x*(1.-e);gl_FragColor=vec4(col*a*1.6+vec3(.9,1.,.95)*core*pow(v.x,2.)*1.4,1.);}' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 15;
  }
  push(p: THREE.Vector3, w: THREE.Vector3, on: number) { this.pts.unshift({ a: p.clone().add(w), b: p.clone().sub(w), k: on }); this.pts.length = Math.min(this.pts.length, this.N);
    for (let i = 0; i < this.N; i++) { const q = this.pts[Math.min(i, this.pts.length - 1)], f = 1 - i / (this.N - 1), wd = 0.3 + 0.7 * f; const m = q.a.clone().add(q.b).multiplyScalar(0.5), h = q.a.clone().sub(m).multiplyScalar(wd); [m.x + h.x, m.y + h.y, m.z + h.z, m.x - h.x, m.y - h.y, m.z - h.z].forEach((v, j) => this.pos[i * 6 + j] = v); const a = f * q.k; this.al.set([a, 1, a, -1], i * 4); }
    this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.al.needsUpdate = true; }
}
/** full-screen speed-line impact frame, drawn by pixelfx */
export function impactOverlay(c: HTMLCanvasElement, pal: string[]) {
  c.width = 320; c.height = 180; const x = c.getContext('2d')!, img = x.createImageData(320, 180), f = createFrame(320, 180), fx = createFx(frameFx as any, { x: 160, y: 90, palette: pal, seed: (Math.random() * 999) | 0 } as any); let t = 0;
  return (dt: number) => { t += dt; fx.update(dt); clearFrame(f); fx.draw(f); composite(f, img.data as any, null); x.putImageData(img, 0, 0); return t < 0.3; };
}
