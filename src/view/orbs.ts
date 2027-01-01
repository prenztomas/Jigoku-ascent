// Cecilia's orbs in flight: a star of light with a comet's tail, one pair of meshes for each orb that can be in the air.
import * as THREE from 'three';
import { ORB_REACH, ORB_SPEED, type Shot } from '../engine/sim';
import { INKS, mat, type Pal } from './brush';
const quad = new THREE.PlaneGeometry(1, 1);
export class Orbs {
  root = new THREE.Group(); private pool; constructor(pal: Pal = INKS.sky) { this.pool = Array.from({ length: 6 }, () => { const tail = new THREE.Mesh(quad, mat('comet', pal)), ball = new THREE.Mesh(quad, mat('orb', pal)); tail.renderOrder = 19; ball.renderOrder = 20; tail.visible = ball.visible = false; tail.frustumCulled = ball.frustumCulled = false; this.root.add(tail, ball); return { tail, ball }; }); }
  update(list: Shot[], clock: number) {
    this.pool.forEach(({ tail, ball }, i) => { const b = list[i]; tail.visible = ball.visible = !!b && !b.hit; if (!b) return; const spent = Math.max(0, Math.min(1, (b.t * ORB_SPEED - ORB_REACH.full) / (ORB_REACH.end - ORB_REACH.full))), k = (b.orb === 'cL3' ? 1.5 : 1) * (1 - 0.55 * spent), x = b.x / 100, y = b.y / 100 + 1.25, u = Math.min(1, b.t / 5);
      ball.position.set(x, y, 0.3 + (b.z ?? 0) / 100); ball.scale.setScalar(0.82 * k * (0.5 + 0.5 * u)); tail.position.set(x - b.dir * 0.62 * k * u, y, 0.25 + (b.z ?? 0) / 100); tail.scale.set(1.5 * k * u * b.dir + 0.001, 0.5 * k, 1);
      for (const m of [tail, ball]) { m.material.uniforms.t.value = 0.5; m.material.uniforms.time.value = clock + i; } });
  }
}
