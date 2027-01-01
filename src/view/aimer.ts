// Aiming a skill in a 3D fight. Hold its button and a shape lights up on the ground; turn it by dragging the thumb, moving the
// mouse, or with the stick, then let go. A short tap still goes for the foe by itself. Drag onto the cross, dodge, guard or
// right-click and nothing happens. Which way it points is an angle over the ground of the arena, so it stays put when the picture turns.
import * as THREE from 'three';
import './aimer.css';
import type { Free } from '../engine/free';
import { IN, nextMove, type Sim } from '../engine/sim';
import { shapeOf, type Shape } from '../engine/shape';
import type { Input } from '../game/input';
const SKILLS = [IN.b, IN.c, IN.s] as const, TAP = 11, wrap = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
const VERT = 'varying vec2 p; uniform vec2 size; void main(){ p = position.xz * size; vec3 q = vec3(p.x, position.y, p.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }';
// everything in metres, x is where he aims. kind 0: lane, 1: sweep, 2: ring
const FRAG = `varying vec2 p; uniform float kind, len, wide, t, o, lock; uniform vec3 ink; 
float edge(float d, float w){ return smoothstep(w, w * .25, abs(d)) + .42 * smoothstep(w * 6., 0., abs(d)); }
void main(){ float r = length(p), a = abs(atan(p.y, p.x)), g = 0., body = 0., L = len; g += edge(r - L, .035) * (kind > 1.5 ? 1.2 : .34); if (kind > 1.5) { body = step(r, L) * (.06 + .16 * smoothstep(L * .45, L, r)); float w = fract(r / L - t * .7); body += step(r, L) * .3 * smoothstep(.12, 0., abs(w - .5)); }
 else if (kind < .5) { float tip = .85 * min(1., L * .3), y = abs(p.y), W = wide * (1. + .0 * p.x), head = L - tip; // two long edges, a blade-shaped end, and arrows running along it
  float in_ = step(.35, p.x) * step(p.x, head) * step(y, W), hw = W * 1.75 * (L - p.x) / tip, hin = step(head, p.x) * step(p.x, L) * step(y, hw); g += edge(y - W, .035) * step(.35, p.x) * step(p.x, head); g += edge((y - hw) * tip / length(vec2(tip, W * 1.75)), .04) * step(head, p.x) * step(p.x, L + .02); g += edge(p.x - head, .035) * step(W, y) * step(y, W * 1.75);
  float v = fract((p.x - y * .8) / 1.15 - t * 1.5); body = in_ * (.16 + .1 * p.x / L + .4 * smoothstep(.0, .5, v) * step(v, .52)) + hin * .5; }
 else { float q = a - wide; float in_ = step(a, wide) * step(.35, r) * step(r, L); g += edge(q * r, .035) * step(.35, r) * step(r, L); g += edge(r - L, .06) * step(a, wide); float w = fract(r / 1.0 - t * 1.4); body = in_ * (.14 + .2 * r / L + .3 * smoothstep(0., .5, w) * step(w, .52)); }
 g += edge(r - .42, .03) * .8; float k = (g + body * (1. + .6 * lock)) * o; if (k < .01) discard; vec3 c = mix(ink, vec3(1.), clamp(g * .45 - .1, 0., .6)); gl_FragColor = vec4(c * (1. + .35 * lock), min(.92, k)); }`;
export class Aimer {
  /** the mark on the ground: put it where he stands */ mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; /** which skill he is holding */ private bit = 0; private held = 0; private a = 0; private steered = false; /** held on after it was called off, so it stays quiet until it is let go */ private dead = 0; private through = 0; private was = 0; private id = ''; private shape: Shape = { kind: 'self', len: 0, wide: 0 };
  private cross = document.createElement('div'); private how = document.createElement('p'); private seen = 0; private told = 0; private right = false; private near = false; private shown = 0; private inks = '#62e6ff';
  constructor(game: HTMLElement, private input: Input, private rules: Free) {
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { size: { value: new THREE.Vector2(1, 1) }, kind: { value: 0 }, len: { value: 1 }, wide: { value: 1 }, t: { value: 0 }, o: { value: 0 }, lock: { value: 0 }, ink: { value: new THREE.Color() } } })); this.mesh.visible = false; this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
    this.cross.className = 'aimx'; this.cross.hidden = true; this.cross.setAttribute('aria-label', 'Cancel'); this.how.className = 'aimhow'; this.how.hidden = true; game.append(this.cross, this.how); this.input.cancel = this.cross;
    addEventListener('pointerdown', e => { if (e.button === 2) this.right = true; }); addEventListener('contextmenu', e => { if (this.rules.on) e.preventDefault(); });
  }
  /** he is holding a skill and has had time to look at the mark */ get on() { return this.bit > 0 && (this.held >= TAP || this.steered); }
  /** the colour of whoever he is */ ink(c: string) { this.inks = c; }
  /** the picture was turned by this much, by the mouse or the right stick: the aim goes with it */ turned(by: number, thumb: boolean) { if (this.bit && !thumb && Math.abs(by) > 1e-4) { this.a = wrap(this.a + by); this.steered = true; } }
  stop() { this.dead = this.bit; this.bit = 0; this.input.drag = null; }
  /** a new fight */ fresh() { this.stop(); this.dead = this.was = 0; this.seen = this.told < 2 ? 7 : 0; this.told++; }
  /** once for every frame of the duel. look: where the picture looks, as an angle over the arena. Gives back the buttons the duel should see, and the aim when one is let go */
  read(s: Sim, bits: number, look: number, leaving: boolean): { bits: number; sent: { id: string; a: number } | null } {
    const r = this.rules, p = s.p[0], skills = bits & (IN.b | IN.c | IN.s), fresh = skills & ~this.was; this.was = skills; this.dead &= skills; this.through &= skills; const foe = () => Math.atan2(r.foe.z - r.me.z, r.foe.x - r.me.x), drag = this.input.drag, right = this.right; this.right = false;
    if (this.bit && (bits & IN.a || leaving || right || p.hp <= 0 || s.ride)) { const guard = bits & IN.a; if (guard) { this.through = this.bit; this.bit = 0; } else this.stop(); }
    if (!this.bit && fresh && !(bits & IN.a) && !this.dead) for (const b of SKILLS) if (fresh & b) { const id = nextMove(s, 0, b), q = shapeOf(id, s.p[0].long); if (q.kind === 'self') { this.through |= b; continue; } this.bit = b; this.id = id; this.shape = q; this.held = 0; this.steered = false; const f = foe(); this.a = Math.abs(wrap(f - look)) < 0.95 ? f : look; break; }
      else if (!this.through) this.through = 0;
    if (bits & IN.a) this.through |= skills & ~this.dead;
    let out = bits & ~(skills & ~this.through), sent: { id: string; a: number } | null = null; if (!this.bit) { this.near = false; return { bits: out, sent }; }
    if (skills & this.bit) { // still held
      this.held++; out &= ~this.bit; { const id = nextMove(s, 0, this.bit); if (id && id !== this.id) { this.id = id; this.shape = shapeOf(id, s.p[0].long); if (this.shape.kind === 'self') { this.stop(); return { bits: out, sent }; } } }
      if (drag?.bit === this.bit) { const l = Math.hypot(drag.x, drag.y); if (l > 13) { this.a = look + Math.atan2(drag.x, -drag.y); this.steered = true; } }
      else if (!document.pointerLockElement && this.held > 5) { const q = this.input.stick(); if (Math.hypot(q.x, q.y) > 0.35) { this.a = wrap(this.a + wrap(look + Math.atan2(q.x, q.y) - this.a) * 0.22); this.steered = true; } }
      if (!this.steered) { const f = foe(); if (Math.abs(wrap(f - look)) < 0.95) this.a = f; } this.near = this.shape.kind === 'ring' ? r.gap * 100 < this.shape.len + 40 : r.under(this.id, this.a) > 0; return { bits: out, sent };
    }
    const b = this.bit, off = !!drag?.off; this.bit = 0; this.near = false; this.input.drag = null; if (off) return { bits: out, sent }; this.seen = Math.min(this.seen, this.steered ? 0 : 99); if (this.steered && (this.held >= 5 || drag)) sent = { id: this.id, a: wrap(this.a) }; return { bits: out | b, sent };
  }
  /** once for every picture. x: where he is drawn, in metres */
  update(dt: number, x: number, y: number, thumbs: boolean) {
    const on = this.on, off = !!this.input.drag?.off, u = this.mesh.material.uniforms; this.shown += ((on ? 1 : 0) - this.shown) * (1 - Math.exp(-dt * (on ? 26 : 18))); this.mesh.visible = this.shown > 0.02; this.cross.hidden = !(on && thumbs); this.cross.classList.toggle('over', off); document.documentElement.classList.toggle('steering', on);
    if (this.seen > 0 && this.rules.on) { this.seen -= dt; this.how.textContent = thumbs ? 'Hold a skill and drag to aim. Let go to use it.' : 'Hold a skill and move the mouse to aim. Let go to use it, right-click to stop.'; } this.how.hidden = !(this.seen > 0 && this.rules.on);
    if (!this.mesh.visible) return; const q = this.shape, L = q.len / 100, c = Math.cos(this.a), n = Math.sin(this.a); u.t.value += dt; u.o.value = this.shown; if (on) { u.kind.value = q.kind === 'lane' ? 0 : q.kind === 'fan' ? 1 : 2; u.len.value = L; u.wide.value = q.kind === 'fan' ? q.wide : q.wide / 100; (u.size.value as THREE.Vector2).setScalar(L + 0.5); (u.ink.value as THREE.Color).set(off ? '#ff4a3c' : this.inks); u.lock.value = this.near ? 1 : 0; }
    this.mesh.position.set(x, y + 0.06, 0); this.mesh.rotation.y = this.rules.way(c, n);
  }
}
