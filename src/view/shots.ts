// Pistol fire, drawn: a torn white-hot star at the barrel and one brush line for the bullet's path.
import * as THREE from 'three';
const star = (n: number, inner: number, turn: number) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = turn + i / n * Math.PI, r = i % 2 ? inner : 0.7 + 0.3 * Math.abs(Math.sin(i * 7.3)); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * (Math.cos(a) > 0.5 ? 1.7 : 1), Math.sin(a) * r); } return new THREE.ShapeGeometry(s); };
const line = () => { const s = new THREE.Shape(); s.moveTo(0, 0.5); s.lineTo(0.6, 0.34); s.lineTo(1, 0); s.lineTo(0.5, -0.5); s.lineTo(0, -0.3); return new THREE.ShapeGeometry(s); };
const flat = (c: string, z: number) => { const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }); m.userData.z = z; return m; };
export class Shots {
  root = new THREE.Group(); /** see Brush */ mute = false; private pool: { g: THREE.Group; star: THREE.Group; line: THREE.Group; t: number }[] = []; private next = 0;
  constructor() {
    const big = star(9, 0.34, 0.2), small = star(7, 0.4, 0.6), l = line(), ink = flat('#0a0605', 0), hot = flat('#e08a24', 1), core = flat('#fff4d0', 2);
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(), S = new THREE.Group(), Ln = new THREE.Group(); [[big, ink, 1.16], [big, hot, 1], [small, core, 0.62]].forEach(([a, m, k], j) => { const q = new THREE.Mesh(a as THREE.BufferGeometry, m as THREE.Material); q.scale.setScalar(k as number); q.renderOrder = 22 + j; S.add(q); }); [[ink, 0.055], [hot, 0.036], [core, 0.016]].forEach(([m, w], j) => { const q = new THREE.Mesh(l, m as THREE.Material); q.scale.set(1, w as number, 1); q.renderOrder = 19 + j; Ln.add(q); }); g.add(S, Ln); g.visible = false; this.root.add(g); this.pool.push({ g, star: S, line: Ln, t: 1 }); }
  }
  fire(from: THREE.Vector3, to: THREE.Vector3) { if (this.mute) return; const p = this.pool[this.next++ % 4]; p.t = 0; p.g.visible = true; p.g.position.copy(from); const dx = to.x - from.x, dy = to.y - from.y; p.g.rotation.z = Math.atan2(dy, dx); p.g.userData.len = Math.hypot(dx, dy); this.update(0); }
  update(dt: number) { for (const p of this.pool) { if (!p.g.visible) continue; p.t += dt / 0.11; const u = p.t; if (u >= 1) { p.g.visible = false; continue; } p.star.scale.setScalar(0.34 * (1 - u * u)); p.star.scale.x *= 1.15; const L = p.g.userData.len as number, a = Math.min(0.92, u * 1.1); p.line.position.x = L * a; p.line.scale.set(L * (1 - a), 1 - u * 0.6, 1); } }
}
