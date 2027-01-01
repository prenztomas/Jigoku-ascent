// Over-the-shoulder aiming, for set moments only: the camera drops in behind the fighter, time crawls, and the player puts
// a sight on a glowing weak point. Drag on a phone, move the mouse, or use the arrow keys, then let go.
// Whoever uses it calls start(), update() once per picture with real time, looks through camera(), and runs the game at `rate`.
import * as THREE from 'three';
import './aim.css';
import { cutout, KAOUMA, type Papers } from '../game/cutout';
export interface Spot { at: THREE.Vector3; /** how wide it is, in metres */ size: number; /** 0 to 1: what a perfect shot at it is worth */ worth: number }
export interface Shoot {
  /** where the fighter stands, in metres, and which way they face */ x: number; dir: 1 | -1;
  /** the weak points, asked for on every picture, so they may move */ spots: () => Spot[];
  /** what the camera keeps in the middle. Left out, the first weak point */ look?: () => THREE.Vector3;
  /** how much of the world's height should fit in the picture around it, in metres */ tall?: number;
  /** real seconds before it goes off by itself */ seconds?: number; /** the big word, and the colours of its cards */ word?: string; papers?: Papers;
  /** score: 0 a miss, 1 a perfect shot. at: the point that was hit, or where the shot went */ done: (score: number, at: THREE.Vector3) => void;
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), el = (c: string) => { const e = document.createElement('div'); e.className = c; return e; };
const KEYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] }, FIRE = /^(Enter|Space|KeyJ|KeyK|KeyL|KeyI|KeyU|KeyO)$/;
export class Aim {
  on = false; private o!: Shoot; private t = 0; private fired = 0; /** the sight, in half screen heights from the middle */ private r = { x: 0, y: 0 }; private held = new Set<string>(); private grab: { id: number; x: number; y: number } | null = null; private cam = { pos: V(), look: V(), fov: 40 }; private root = el('aim'); private word = el('word'); private how = el('how'); private ring: SVGElement; private marks: HTMLElement[] = []; private last: { score: number; at: THREE.Vector3 } = { score: 0, at: V() };
  constructor(private game: HTMLElement, private eye: THREE.PerspectiveCamera, private thumbs: boolean, private ui: { ready?: () => void; fire?: () => void } = {}) {
    const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'); s.setAttribute('class', 'ret'); s.setAttribute('viewBox', '-60 -60 120 120'); s.innerHTML = '<circle class="edge" r="34"/><circle class="in" r="34"/><path class="edge" d="M0-54V-22M0 54V22M-54 0H-22M54 0H22"/><path class="in" d="M0-54V-22M0 54V22M-54 0H-22M54 0H22"/><circle class="edge" r="46"/><circle class="left" r="46" pathLength="100" stroke-dasharray="100" transform="rotate(-90)"/><circle class="dot" r="4.5"/>'; this.ring = s.querySelector('.left')!;
    this.root.hidden = true; this.root.append(s, this.word, this.how); game.append(this.root); const at = (e: PointerEvent) => { const b = game.getBoundingClientRect(); return { x: (e.clientX - b.left - b.width / 2) / (b.height / 2), y: -(e.clientY - b.top - b.height / 2) / (b.height / 2) }; };
    this.root.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (this.fired) return; const p = at(e); if (e.pointerType === 'mouse') { this.r = p; if (this.t > 0.25) this.shoot(); return; } this.grab = { id: e.pointerId, ...p }; try { this.root.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ } });
    this.root.addEventListener('pointermove', e => { const p = at(e); if (e.pointerType === 'mouse') { this.move(p.x - this.r.x, p.y - this.r.y); return; } const g = this.grab; if (!g || g.id !== e.pointerId) return; this.move((p.x - g.x) * 1.35, (p.y - g.y) * 1.35); g.x = p.x; g.y = p.y; });
    this.root.addEventListener('pointerup', e => { if (this.grab?.id === e.pointerId) { this.grab = null; if (this.t > 0.35) this.shoot(); } }); this.root.addEventListener('pointercancel', () => { this.grab = null; });
    addEventListener('keydown', e => { if (!this.on || e.repeat) return; if (KEYS[e.code]) this.held.add(e.code); else if (FIRE.test(e.code) && this.t > 0.35) this.shoot(); }); addEventListener('keyup', e => this.held.delete(e.code)); addEventListener('blur', () => this.held.clear());
  }
  /** how fast the game should run just now */ get rate() { return this.on && !this.fired ? 0.06 : 1; }
  start(o: Shoot) {
    this.o = o; this.on = true; this.t = this.fired = 0; this.held.clear(); this.grab = null; this.r = { x: -0.05 * o.dir, y: -0.42 }; this.marks.forEach(m => m.remove()); this.marks = o.spots().map(() => { const m = el('spot'); this.root.prepend(m); return m; }); this.root.classList.remove('fired', 'lock'); this.root.hidden = false; document.documentElement.classList.add('aiming'); cutout(this.word, o.word ?? 'Aim!', o.papers ?? KAOUMA, 2); this.how.textContent = this.thumbs ? 'Drag onto the glow, then let go' : 'Point at the glow, then click'; this.ui.ready?.(); this.frame(); this.draw();
  }
  /** put it away without a shot */ stop() { this.on = false; this.root.hidden = true; document.documentElement.classList.remove('aiming'); }
  /** move the sight by this much, in half screen heights */ move(x: number, y: number) { const w = this.eye.aspect * 0.94; this.r.x = Math.max(-w, Math.min(w, this.r.x + x)); this.r.y = Math.max(-0.94, Math.min(0.94, this.r.y + y)); }
  /** dt: real seconds, not slowed ones */
  update(dt: number) {
    if (!this.on) return; if (this.fired) { this.fired += dt; if (this.fired > 0.24) this.stop(); return; } this.t += dt; for (const k of this.held) this.move(KEYS[k][0] * dt * 1.25, KEYS[k][1] * dt * 1.25); this.frame(); this.draw(); if (this.t > (this.o.seconds ?? 4)) this.shoot();
  }
  camera() { return this.on ? this.cam : null; }
  shoot() { if (!this.on || this.fired) return; this.draw(); this.fired = 1e-6; this.root.classList.add('fired'); this.ui.fire?.(); this.o.done(this.last.score, this.last.at); }
  private frame() { // behind the shoulder, far enough back to see the fighter from the waist up
    const o = this.o, look = o.look?.() ?? o.spots()[0].at, d = o.dir, in_ = 1 - Math.pow(1 - Math.min(1, this.t / 0.45), 3), pos = V(o.x - d * 2.05, 1.72, 1.0); pos.x -= d * (1 - in_) * 1.6; pos.z += (1 - in_) * 1.4; const far = Math.max(3, pos.distanceTo(look)); this.cam.pos.copy(pos); this.cam.look.copy(look); this.cam.fov = Math.max(24, Math.min(58, 2 * Math.atan((o.tall ?? 5) / 2 / far) * 57.3)); this.eye.updateMatrixWorld();
  }
  private draw() {
    const E = this.eye, a = E.aspect, w = this.game.clientHeight / 2, hit = { score: 0, at: V(this.r.x / a, this.r.y, 0.985).unproject(E) }; let on = false;
    this.o.spots().forEach((s, i) => { const p = s.at.clone().project(E), dist = s.at.distanceTo(E.position), size = s.size / 2 / (dist * Math.tan(E.fov / 114.6)), m = this.marks[i], x = p.x * a, d = Math.hypot(x - this.r.x, p.y - this.r.y) / size; if (m) { m.style.cssText = `left:${(p.x + 1) * 50}%;top:${(1 - p.y) * 50}%;width:${size * 2 * w}px;height:${size * 2 * w}px`; } const score = d < 0.45 ? s.worth : d < 1.15 ? s.worth * (1 - (d - 0.45) / 0.7 * 0.55) : 0; if (score > hit.score) { hit.score = score; hit.at = s.at.clone(); on = true; } });
    this.last = hit; const st = this.root.style; st.setProperty('--x', `${(this.r.x / a + 1) * 50}%`); st.setProperty('--y', `${(1 - this.r.y) * 50}%`); this.root.classList.toggle('lock', on); this.ring.setAttribute('stroke-dashoffset', String(100 * Math.min(1, this.t / (this.o.seconds ?? 4))));
  }
}
