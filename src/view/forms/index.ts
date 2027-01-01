// The enhanced forms as they are seen in a fight. Every fighter who has one is dressed when the engine says so, and undressed when the next fight begins.
import * as THREE from 'three';
import type { Fighter } from '../../engine/sim';
import type { FormId } from '../../engine/forms';
import { gearOf, EYE, type Gear } from './gear';
import type { Character } from '../character';
export const NUMBER: Record<FormId, number> = { reiki: 1, kaima: 2, guardian: 3, fujin: 4, astral: 5 };
interface Suit { id: FormId; gear: Gear; k: number; at: THREE.Vector3; push: THREE.Vector3 }
export class Wardrobe {
  private on = new Map<Character, Suit>(); private seen = new Set<Character>();
  /** dressed this frame. k: how far the change has come, 0 to 1 */
  wear(c: Character, id: FormId | '', dt: number, t: number, cam: THREE.Vector3, k = 1) {
    let s = this.on.get(c); if (s && s.id !== id) { this.off(c); s = undefined; } if (!id) return; this.seen.add(c);
    if (!s) { const gear = gearOf(id, c); c.group.add(gear.worn.root, ...gear.parts.map(p => p.root)); s = { id, gear, k, at: new THREE.Vector3(NaN), push: new THREE.Vector3() }; this.on.set(c, s); } s.k = k;
    c.u.uFormId.value = NUMBER[id]; c.u.uForm.value = k; s.gear.worn.show.value = k; c.group.updateMatrixWorld(true);
    const inv = c.group.matrixWorld.clone().invert(); EYE.copy(cam).applyMatrix4(inv).sub(new THREE.Vector3(0, 1.2, 0)).normalize();
    const p = c.group.position, v = p.clone().sub(s.at); if (!(v.length() < 1)) v.set(0, 0, 0); s.at.copy(p); const want = v.divideScalar(Math.max(dt, 1 / 120)).clampLength(0, 9).multiplyScalar(-0.055).transformDirection_(inv); s.push.lerp(want, 1 - Math.exp(-dt * 8));
    for (const q of s.gear.parts) q.step(dt, t, k, c, s.push);
  }
  /** whoever wasn't dressed this frame takes it off */ tidy() { for (const c of [...this.on.keys()]) if (!this.seen.has(c)) this.off(c); this.seen.clear(); }
  off(c: Character) { const s = this.on.get(c); if (!s) return; c.group.remove(s.gear.worn.root, ...s.gear.parts.map(p => p.root)); c.u.uForm.value = c.u.uFormId.value = 0; this.on.delete(c); }
  form(c: Character) { return this.on.get(c)?.id ?? ''; }
  gear(c: Character) { return this.on.get(c)?.gear; }
}
declare module 'three' { interface Vector3 { /** turned by a matrix, its length kept */ transformDirection_(m: THREE.Matrix4): this } }
THREE.Vector3.prototype.transformDirection_ = function (m) { const l = this.length(); if (l > 1e-6) this.transformDirection(m).multiplyScalar(l); return this; };
