// Agario's wind in flight: three spinning blades with a hair-thin wake, and the crescent that lifts an enemy for his Ultimate.
import * as THREE from 'three';
import type { Shot } from '../engine/sim';
import { arcMat, lineMat, starMat } from './edge';
const quad = new THREE.PlaneGeometry(1, 1);
export class Gusts {
  root = new THREE.Group(); private mesh(m: THREE.ShaderMaterial, o: number) { const e = new THREE.Mesh(quad, m); e.renderOrder = o; e.visible = e.frustumCulled = false; this.root.add(e); return e; }
  private stars = [0, 1, 2, 3].map(() => ({ star: this.mesh(starMat(), 21), wake: [0, 1, 2].map(() => this.mesh(lineMat(), 20)) })); private wave = [0, 1, 2].map(() => this.mesh(arcMat(), 21));
  update(list: Shot[], clock: number) {
    const blades = list.filter(b => b.wind === 'blade' && !b.hit), gale = list.find(b => b.wind === 'gale' && !b.hit);
    this.stars.forEach(({ star, wake }, i) => { const b = blades[i]; star.visible = !!b; wake.forEach(m => { m.visible = !!b; }); if (!b) return; const x = b.x / 100, y = b.y / 100 + 1.25, a = b.y <= -95 ? 0 : Math.atan2(b.vy ?? 0, 15), l = Math.min(1.9, 0.3 + b.t * 0.16); star.position.set(x, y, 0.32 + i * 0.01 + (b.z ?? 0) / 100); star.scale.set(0.74 * b.dir, 0.74, 1); star.material.uniforms.time.value = clock + i;
      wake.forEach((m, k) => { const off = (k - 1) * 0.13, ll = l * (k === 1 ? 1 : 0.6); m.position.set(x - b.dir * (Math.cos(a) * ll * 0.5 + 0.05) - Math.sin(a) * off * b.dir, y - Math.sin(a) * ll * 0.5 + Math.cos(a) * off, 0.28); m.rotation.z = a * b.dir; m.scale.set(ll, k === 1 ? 0.26 : 0.13, 1); m.material.uniforms.t.value = 0.2; m.material.uniforms.seed.value = i * 7 + k * 3 + b.t * 0.4; }); });
    this.wave.forEach((m, k) => { m.visible = !!gale; if (!gale) return; const u = m.material.uniforms, x = gale.x / 100 - gale.dir * (0.3 + k * 0.34); u.t.value = 0.2 + 0.05 * k; u.span.value = 2.5 - k * 0.3; u.fat.value = 0.34 - k * 0.09; u.seed.value = k * 9 + Math.floor(gale.t / 2) * 1.7; m.position.set(x, 1.3, 0.3 - k * 0.06); m.rotation.set(0, gale.dir > 0 ? 0 : Math.PI, (k - 1) * 0.16 * (k % 2 ? 1 : -1)); m.scale.setScalar((2.7 - k * 0.45) * Math.min(1, 0.45 + gale.t / 8)); });
  }
}
