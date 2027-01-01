import * as THREE from 'three';
import { Bride } from './model';
import type { Rite } from './fight';
import { Freed } from '../view/freed';
import type { Mood } from '../view/faces';
/** The Bridge Bride outside her fight: a body for talk scenes. Add `root` to the scene and call `update` every frame.
 *  She stands at (x, z) in metres and looks toward `me`, the x of whoever she talks to. `mood` 'calm' is the freed woman, at a person's size, 'hood' is before the fight. */
export class BrideGuest {
  root = new THREE.Group(); x = 2.3; z = -0.6; me = -2; private f = { t: 0, act: 'rest', phase: 1, face: -1, zone: null, swerve: 0, z: 0, steps: [], hz: [], dark: { found: 0, her: 0, look: 0, near: 0, open: false }, s: { p: [], ev: [], f: 0 } } as unknown as Rite;
  /** she is herself again */ freed = false;
  constructor(private bride: Bride, private lady: Freed, mood: 'calm' | 'hood' = 'hood') { this.root.add(bride.group, bride.neck.group, lady.root); this.mood = mood; }
  static async load(mood: 'calm' | 'hood' = 'hood') { return new BrideGuest(...await Promise.all([Bride.load(), Freed.load(8)]), mood); }
  set mood(m: 'calm' | 'hood') { this.freed = m === 'calm'; this.bride.reset(1); this.bride.calm = 0; this.bride.group.visible = !this.freed; this.lady.root.visible = this.freed; }
  /** the woman's face, and whether she is speaking */ play(m: Mood, says: boolean) { this.lady.mood = m; this.lady.says = says; }
  /** her body, to have her picture taken */ get person() { return this.lady.c; }
  /** where her face is */ get face() { return this.freed ? this.lady.head : this.bride.face; }
  /** 1 is about six metres; in her fight she is 1.42 */ set size(k: number) { this.bride.size = k; this.bride.neck.group.visible = k > 0.95 && !this.freed; }
  update(dt: number, eye: THREE.Vector3) { if (this.freed) { const L = this.lady, d = this.me < this.x ? -1 : 1; if (L.x !== this.x || L.root.position.z !== this.z || L.face !== d) L.place(this.x, this.z, d); L.update(dt); return; } const f = this.f as { t: number; face: number }; f.t += dt * 60; f.face = this.me < this.x ? -1 : 1; /* half toward whoever she talks to, half toward the viewer */ this.bride.place = { x: this.x, z: this.z, yaw: this.me < this.x ? -0.8 : 0.8 }; this.bride.update(dt, this.f, this.x, this.me, eye, false); this.bride.group.position.z = this.z; }
}
