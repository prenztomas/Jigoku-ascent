// C3. Butamaro's food, fought over with the player's own eyes: the trough is kicked, dinner flies up left, in the middle and right, and has to be knocked away before it lands in his mouth. The chillies he may keep.
import * as THREE from 'three';
import './plate.css';
import { ball, Body, cone, fat, ring, tube } from './bigfoes';
import type { SHOW } from '../world/mill3';
type Show = NonNullable<typeof SHOW.plate>;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, el = (c: string, p?: HTMLElement) => { const e = document.createElement('div'); e.className = c; p?.append(e); return e; };
/** what is for dinner: a leg, a pumpkin, a fish, dumplings, a rice ball. The last one is the chilli */
const MENU = [
  () => [tube('#efe2c0', 0.045, 0.05, 0.62, 0, -0.2, 0, undefined, 8), ball('#efe2c0', 0.05, -0.5, 0, 0.075), ball('#efe2c0', -0.05, -0.51, 0, 0.075), fat('#9a4a24', 0, 0.16, 0, 0.23, 0.31, 0.22, 16), ball('#d88a5a', 0.14, 0.16, 0.08, 0.1, 0.17, 0.12, 10)],
  () => [...[0, 1, 2, 3, 4, 5].map(i => ball(i % 2 ? '#e08a28' : '#c87020', 0.13 * Math.cos(i * PI / 3), 0, 0.13 * Math.sin(i * PI / 3), 0.19, 0.22, 0.19, 12)), tube('#5a6a2a', 0.03, 0.045, 0.16, 0.02, 0.26, 0, g => { g.rotateZ(-0.3); }, 6)],
  () => [fat('#8fa6b4', 0, 0, 0, 0.34, 0.16, 0.1, 18), ball('#e8e4d0', 0.02, -0.06, 0, 0.27, 0.1, 0.09, 14), cone('#6a8494', 0.17, 0.24, -0.4, 0, 0, g => { g.scale(1, 1, 0.25); g.rotateZ(-PI / 2); }, 8), ball('#fff4d8', 0.24, 0.04, 0.075, 0.035, 0.035, 0.02, 8, undefined, 0), ball('#101418', 0.25, 0.04, 0.092, 0.017, 0.017, 0.01, 6, undefined, 0), ring('#6a3a1c', 0.12, 0.012, 0.02, 0, 0, g => g.rotateZ(PI / 2))],
  () => [...[-0.17, 0, 0.17].map((y, i) => ball(['#e8a8b0', '#f0ead0', '#9ab45a'][i], 0, y, 0, 0.13, 0.12, 0.13, 14)), tube('#c8a060', 0.018, 0.018, 0.82, 0, -0.14, 0, undefined, 6)],
  () => [fat('#f4efe0', 0, 0, 0, 0.24, 0.21, 0.13, 16), ball('#f4efe0', 0, 0.14, 0, 0.12, 0.13, 0.1, 12), ball('#1e2a24', 0, -0.13, 0, 0.13, 0.1, 0.145, 10)],
  () => [ball('#e01c14', 0, 0.1, 0, 0.14, 0.2, 0.14, 14, undefined, 0.05), ball('#d01810', 0.03, -0.1, 0, 0.1, 0.18, 0.1, 12, undefined, 0.05), cone('#a80e0a', 0.075, 0.26, 0.09, -0.31, 0, g => { g.rotateZ(PI + 0.35); }, 9), cone('#4a8a2a', 0.13, 0.1, 0, 0.28, 0), tube('#4a8a2a', 0.02, 0.03, 0.16, 0.02, 0.38, 0, g => { g.rotateZ(-0.4); }, 6)]];
interface Piece { g: THREE.Group; key: number; was: number; spin: THREE.Vector3; at: THREE.Vector3; way: THREE.Vector3; gone: number }
export class Plate {
  readonly root = new THREE.Group(); private dishes: THREE.Group[] = []; private body = new Body(); private red: THREE.MeshBasicMaterial; private live: Piece[] = []; private hud = el('plate'); private word = el('w', this.hud); private keys: HTMLElement[] = []; private pips = el('p', this.hud); private row: HTMLElement; private was = ''; private on = false; private meet = [V(), V(), V()];
  constructor(game: HTMLElement, private cam: THREE.PerspectiveCamera, private thumbs: boolean, swat: (lane: number) => void, private fx: (at: THREE.Vector3, way: number, hot: boolean, hit: boolean) => void) {
    this.root.visible = false; this.hud.hidden = true; this.row = el('row', this.hud); for (const t of ['A', 'W', 'D']) { const k = el('k', this.row); el('f', k).textContent = thumbs ? '' : t; this.keys.push(k); } game.append(this.hud); this.red = new THREE.MeshBasicMaterial({ color: '#ff3a1c', transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending });
    addEventListener('keydown', e => { if (!this.on || e.repeat) return; const l = { KeyA: -1, ArrowLeft: -1, KeyW: 0, ArrowUp: 0, KeyF: 0, Space: 0, KeyD: 1, ArrowRight: 1 }[e.code]; if (l !== undefined) { e.preventDefault(); swat(l); } });
    addEventListener('pointerdown', e => { if (!this.on || (e.target as HTMLElement).closest?.('button')) return; const r = game.getBoundingClientRect(), x = (e.clientX - r.left) / r.width; swat(x < 0.38 ? -1 : x > 0.62 ? 1 : 0); }, true);
  }
  private build() { for (const f of MENU) this.dishes.push(this.body.joint(new THREE.Group(), 0, 0, 0, f(), 0.016)); const s = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), this.red); this.dishes[5].add(s); }
  /** from: the trough. right: the player's right hand, over the ground. mouth: where it all wants to go */
  update(dt: number, clock: number, o: Show | null, from: THREE.Vector3, right: THREE.Vector3, near: THREE.Vector3, mouth: THREE.Vector3) {
    this.on = !!o; this.root.visible = this.on; this.hud.hidden = !o; if (!o) { if (this.live.length) { this.root.clear(); this.live = []; } return; } if (!this.dishes.length) this.build();
    this.red.opacity = 0.32 + 0.16 * Math.sin(clock * 16);
    for (const q of o.list) { let p = this.live.find(l => l.key === q.id); if (!p) { const g = this.dishes[q.hot ? 5 : q.id * 7 % 5].clone(); g.scale.setScalar(1.25); this.root.add(g); p = { g, key: q.id, was: 0, spin: V(3 + q.id % 3, 2 - q.id % 4, 4 - q.id % 5), at: V(), way: V(), gone: 0 }; this.live.push(p); }
      const k = q.k, a = from.clone().addScaledVector(right, q.lane * 0.5), c = from.clone().addScaledVector(right, q.lane * 1.9).addScaledVector(near, 1.5); c.y = 3.9; const at = a.multiplyScalar((1 - k) * (1 - k)).addScaledVector(c, 2 * k * (1 - k)).addScaledVector(mouth, k * k);
      if (q.state === 1 || q.state === 3) { if (p.was !== q.state) { p.at.copy(at); p.way.copy(right).multiplyScalar(q.lane * 9 + (q.lane ? 0 : q.id % 2 ? 3 : -3)).addScaledVector(near, q.lane ? 1.5 : -2); p.way.y = q.lane ? 3 : 9; this.fx(at, q.lane, q.hot, true); } p.gone += dt; p.way.y -= 14 * dt; p.at.addScaledVector(p.way, dt); p.g.position.copy(p.at); p.g.scale.setScalar(1.25 * Math.max(0.01, 1 - p.gone / 1.1)); p.g.rotation.x += dt * 16; p.g.rotation.z += dt * 13; }
      else { p.g.visible = q.state !== 2; if (q.state === 2 && p.was !== 2) this.fx(mouth, 0, q.hot, false); p.g.position.copy(at); p.g.rotation.x += p.spin.x * dt; p.g.rotation.y += p.spin.y * dt; p.g.rotation.z += p.spin.z * dt; }
      p.was = q.state; }
    for (let i = this.live.length - 1; i >= 0; i--) if (!o.list.some(q => q.id === this.live[i].key)) { this.root.remove(this.live[i].g); this.live.splice(i, 1); }
    // a mark for each hand, under the place where the food comes past: it lights up when that is the right one, and turns red when it is better left alone
    this.keys.forEach((e, i) => { const v = this.meet[i].copy(from).addScaledVector(right, (i - 1) * 1.05).addScaledVector(near, 0.7); v.y = 1.55; v.project(this.cam); e.style.left = `${(Math.max(-0.86, Math.min(0.86, v.x)) + 1) * 50}%`; const q = o.list.filter(l => l.lane === i - 1 && l.state === 0).sort((a, b) => b.k - a.k)[0], s = !q ? '' : q.hot ? 'no' : q.live ? 'now' : 'come'; e.style.setProperty('--k', q && !q.hot ? String(Math.min(1, q.k / q.from)) : '0'); if (e.dataset.s !== s) e.dataset.s = s; });
    const w = o.word || (o.t < 0 ? this.thumbs ? 'Tap the food away! Leave him the chillies!' : 'Knock it away! Leave him the chillies!' : ''), key = w + o.hits + '/' + o.ate + '/' + o.need; if (key !== this.was) { this.was = key; this.word.textContent = w; this.word.classList.toggle('long', w.length > 16); this.pips.innerHTML = '<i class="y"></i>'.repeat(o.hits) + '<i></i>'.repeat(Math.max(0, o.need - o.hits)); }
  }
}
