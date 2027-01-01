// What Kaouma's, Nishoto's and Cecilia's moves look like in the new style. Only pictures: when a blow lands and what it does is decided in the engine.
// Each fighter has a style of their own in STYLE. The training menu switches it for one sitting.
import * as THREE from 'three';
import type { Ev, Fighter } from '../engine/sim';
import { MOVES } from '../engine/moves';
import { BI } from './rig';
import { Stroke } from './brush';
import { DEMON, GOLD, MOON, NOIR, SPIRIT } from './forms/paint'; // FORMS
import { EMBER, Glow, relight, SPLINTER, STAR, tint, type Paint } from './glow';
/** old: inked brush strokes. new: all light. blend: the inked strokes, with the light's thin edges, sparks, rings and lightning over them. inked: the light leads, with a dry stroke of ink under its big shapes (ink.ts) */
export type Style = 'old' | 'blend' | 'inked' | 'new';
export const STYLE: Record<number, Style> = { 0: 'blend', 1: 'blend', 2: 'inked', 5: 'inked', 6: 'inked', 9: 'inked', 17: 'inked' };
const JADE: Paint = { hot: [1.75, 2.25, 1.8], mid: [0.08, 1.25, 0.52], deep: [0.0, 0.26, 0.17], halo: [0.03, 0.85, 0.36], spark: [1.95, 1.7, 0.5] };
const BLOOD: Paint = { hot: [2.3, 1.55, 1.25], mid: [1.6, 0.03, 0.09], deep: [0.22, 0.015, 0.55], halo: [0.8, 0.03, 0.2], spark: [1.25, 0.16, 2.1] };
/** his next blow, when the Reiki in it is full */
const REIKI: Paint = { hot: [2.3, 2.2, 1.5], mid: [1.75, 1.2, 0.14], deep: [0.06, 0.5, 0.26], halo: [0.7, 0.75, 0.12], spark: [0.2, 1.8, 0.8] };
const POWDER: Paint = { hot: [2.35, 2.1, 1.55], mid: [1.9, 0.40, 0.03], deep: [0.55, 0.07, 0.01], halo: [1.0, 0.24, 0.03], spark: [2.3, 1.5, 0.5] };
const WRATH: Paint = { hot: [2.35, 1.5, 1.3], mid: [1.9, 0.05, 0.05], deep: [0.3, 0.0, 0.03], halo: [1.0, 0.03, 0.04], spark: [2.3, 0.75, 0.15] };
const SKY: Paint = { hot: [2.15, 2.15, 2.25], mid: [0.24, 0.82, 1.85], deep: [0.10, 0.16, 1.05], halo: [0.28, 0.5, 1.0], spark: [2.1, 1.45, 0.42] };
const LEAF: Paint = { hot: [2.3, 2.15, 1.65], mid: [1.95, 1.22, 0.28], deep: [0.8, 0.34, 0.03], halo: [0.95, 0.58, 0.14], spark: [0.6, 1.3, 2.1] };
/** the moon's own silver, where Cecilia had gold */ const PALE: Paint = { hot: [2.3, 2.3, 2.3], mid: [1.35, 1.35, 1.7], deep: [0.34, 0.36, 0.95], halo: [0.6, 0.65, 1.1], spark: [2.2, 1.9, 1.2] };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), FLAT = new THREE.Euler(-Math.PI / 2, 0, 0), ROUND = Math.PI * 2;
/** a ring or a seal standing across the way he is facing, so it is seen nearly from its edge */
const across = (dir: number) => new THREE.Euler(0, dir * 1.12, 0);
/** what a limb draws as it strikes. thrust: straight, at this limb. arc: a sweep on a tipped disc, like Agario's cuts */
interface Swing { at: number; thrust?: number; arc?: { tip: number; lean?: number; roll?: number; r: number; y: number; x?: number; back?: boolean; flat?: boolean; span?: number; fat?: number }; big?: boolean; rush?: boolean }
const FISTL = BI.haL, FISTR = BI.haR, FOOT = BI.ftR;
const SWINGS: Record<string, Swing[]> = {
  L1: [{ at: 9, thrust: FISTL }], L2: [{ at: 9, thrust: FISTR, arc: { tip: -1.22, lean: 0.08, r: 0.98, y: 1.36, flat: true, span: 2.4, fat: 0.24 } }], L3: [{ at: 12, arc: { tip: -1.02, lean: 0.24, r: 1.22, y: 1.12, back: true, flat: true, span: 3.3, fat: 0.36 }, big: true }],
  H1: [{ at: 15, thrust: FISTL, rush: true }], H2: [{ at: 10, arc: { tip: -1.2, lean: 0.05, r: 1.02, y: 1.22, flat: true, span: 2.9, fat: 0.32 }, rush: true }], H3: [{ at: 11, arc: { tip: -0.2, roll: 0.55, r: 0.98, y: 1.15, span: 2.8, fat: 0.36 } }], H4: [{ at: 16, thrust: FISTR, arc: { tip: -1.2, lean: 0.1, r: 1.3, y: 1.26, flat: true, span: 3.0, fat: 0.34 }, big: true, rush: true }],
  U1: [{ at: 11, arc: { tip: -0.16, roll: 0.42, r: 1.42, y: 0.98, span: 3.2, fat: 0.36 }, big: true }], J1: [{ at: 6, arc: { tip: -0.2, roll: -0.1, r: 1.15, y: 0.9, back: true, span: 2.7, fat: 0.34 } }], S2: [{ at: 18, thrust: FISTR, big: true }],
  zR1: [{ at: 14, thrust: FISTR, big: true, rush: true }], zR2: [{ at: 15, arc: { tip: -0.95, lean: 0.1, r: 1.45, y: 1.15, flat: true, span: 3.6, fat: 0.42 }, big: true, rush: true }],
  nL1: [{ at: 8, thrust: FISTL }], nL2: [{ at: 10, thrust: FISTR }], nL3: [{ at: 13, thrust: FISTR, arc: { tip: -0.95, lean: 0.35, r: 0.95, y: 1.05, flat: true, span: 2.2, fat: 0.16 }, big: true }],
  nH1: [{ at: 15, thrust: FISTR, rush: true }, { at: 27, thrust: FISTL }, { at: 41, thrust: FISTR, big: true }, { at: 58, thrust: FOOT, big: true, rush: true }], nU1: [{ at: 12, arc: { tip: -0.16, roll: 0.6, r: 1.02, y: 1.25, span: 2.5, fat: 0.2 }, big: true }], nJ1: [{ at: 6, arc: { tip: -0.2, roll: -0.2, r: 1.05, y: 0.85, back: true, span: 2.2, fat: 0.18 } }],
};
/** what an event needs to know about the fight to be painted */
export interface Scene { e: Ev; hero: number; me: Fighter; foe: Fighter; x: number; y: number; dir: number; /** Kaima is out */ possessed: boolean; hand: (bone: number) => THREE.Vector3; chest: () => THREE.Vector3 }
export class Arts {
  glow = new Glow(); trails: Stroke[]; private done = ''; private tail; private orbs; private halo; private clock = 0; private next = 0;
  constructor(limbs: number) {
    this.trails = Array.from({ length: limbs }, () => relight(new Stroke())); this.tail = this.glow.mesh('comet', 12); tint(this.tail.material, BLOOD); this.halo = this.glow.mesh('seal', 17); tint(this.halo.material, LEAF);
    this.orbs = Array.from({ length: 6 }, (_, i) => { const tail = this.glow.mesh('comet', 19), ball = this.glow.mesh('orb', 20); for (const m of [tail, ball]) { tint(m.material, SKY); m.material.uniforms.seed.value = i * 2.7; } return { tail, ball }; });
  }
  /** Astral Spirit: more light, no ink */ pure = false; private was = false;
  private late: { at: number; f: () => void }[] = [];
  on(hero: number) { return hero < 3 && STYLE[hero] !== 'old'; }
  /** the first inked effects stay away */ full(hero: number) { return this.pure && hero === 2 || STYLE[hero] === 'new' || STYLE[hero] === 'inked'; }
  paint(hero: number, p: Fighter, possessed: boolean): Paint { if (p.form) switch (p.form) { case 'reiki': return p.power > 1 ? REIKI : SPIRIT; case 'kaima': return DEMON; case 'guardian': return p.rage > 0 ? NOIR : GOLD; case 'astral': return MOON; } return hero === 2 ? SKY : hero === 1 ? p.rage > 0 ? WRATH : POWDER : possessed ? BLOOD : p.power > 1 ? REIKI : JADE; }
  /** a straight blow: a spike of light through the fist, and the air it pushes ahead of it */
  private thrust(c: Paint, hero: number, at: THREE.Vector3, dir: number, big: boolean) {
    const g = this.glow, k = big ? 1.35 : 1, f = at.clone().add(V(dir * 0.16, 0, 0.12)); g.line(c, f.clone().add(V(-dir * 0.22 * k, 0, 0)), 1.5 * k, 0, { w: 0.34 * k, d: 0.18 }); g.ring(c, f, 0.62 * k, across(dir), { d: 0.24 });
    if (hero) { for (const s of [-1, 1]) g.line(c, f.clone().add(V(-dir * 0.42, s * 0.15 * k, 0)), 0.95 * k, 0, { w: 0.08, d: 0.2, wait: 0.015 }); } else g.arc(c, f.clone().add(V(-dir * 0.34, 0, 0)), 0.46 * k, new THREE.Euler(0.25, dir > 0 ? 0 : Math.PI, 0.3, 'YXZ'), 0.2, { span: 3.2, fat: 0.42, d: 0.24, fire: true, grow: 0.3 });
  }
  /** once a frame: opens each move's sweep on the frame it belongs to */
  swing(p: Fighter, hero: number, possessed: boolean, bone: Scene['hand']) {
    const list = p.st === 'move' ? SWINGS[p.mv] : undefined, i = list ? list.filter(w => p.t >= w.at).length - 1 : -1; if (!list || i < 0) { this.done = ''; return; } const key = p.mv + i, w = list[i]; if (key === this.done || p.t > w.at + 5) return; this.done = key;
    const g = this.glow, c = this.paint(hero, p, possessed), d = p.face; g.over = !this.full(hero); const x = p.x / 100, y = p.y / 100, fire = hero === 0; if (w.thrust !== undefined) this.thrust(c, hero, bone(w.thrust), d, !!w.big);
    if (w.arc) { const a = w.arc, back = !!a.back !== (!!a.flat && d < 0), at = V(x + d * (a.x ?? 0.1), y + a.y, 0), e = (tip: number, lean: number) => new THREE.Euler(tip, d > 0 ? 0 : Math.PI, lean, 'YXZ'), L = a.lean ?? 0, R = a.roll ?? 0, s = a.span ?? 3, F = a.fat ?? 0.3;
      g.arc(c, at, a.r, e(a.tip, L), R, { back, span: s, fat: F, d: w.big ? 0.36 : 0.3, fire }); g.arc(c, at, a.r * 1.14, e(a.tip - 0.06, L - 0.04), R + 0.1, { back, span: s * 0.72, fat: 0.05, d: 0.32, wait: 0.03 }); if (w.big) g.arc(c, at, a.r * 0.8, e(a.tip + 0.12, L + 0.06), R - 0.12, { back, span: s * 0.8, fat: 0.13, d: 0.26, wait: 0.02 });
      g.spray(c, fire ? EMBER : SPLINTER, at.clone().add(V(d * a.r * 0.6, 0, 0.1)), w.big ? 16 : 8, V(d * 0.7, a.flat ? 0.2 : 1, 0), 3, 0.6, { room: 0.5 }); }
    if (w.rush) { for (let k = 0; k < 5; k++) g.line(c, V(x - d * (0.75 + (k * 37 % 10) * 0.06), y + 0.4 + k * 0.27, 0.3 - (k % 3) * 0.3), 2.3 - (k % 3) * 0.5, 0, { w: k % 2 ? 0.07 : 0.14, d: 0.28, wait: (k % 3) * 0.012 }); g.ring(c, V(x - d * 0.25, y + 0.03, 0), 1.3, FLAT, { d: 0.34 }); }
  }
  /** paints an event. True when the inked strokes should stay away */
  event(q: Scene): boolean { this.glow.over = !this.full(q.hero); return this.show(q) && !this.glow.over; }
  private show(q: Scene): boolean {
    const { e, hero, me, x, y, dir } = q, g = this.glow, moon = me.form === 'astral', AETHER = moon ? MOON : SKY, GILT = moon ? PALE : LEAF, RAGE = me.form === 'guardian' ? NOIR : WRATH, KAIMA = me.form === 'reiki' ? SPIRIT : BLOOD; if (!this.on(hero)) return false; const c = this.paint(hero, me, q.possessed), M = (z: number) => V(x, y, z);
    switch (e.type) {
      case 'hit': this.late.push({ at: this.clock + 0.04, f: () => { const o = this.glow.over; this.glow.over = !this.full(hero); this.land(q, c); this.glow.over = o; } }); return true; // the body gives first, then the light opens
      case 'full': if (hero) return false; g.pillar(JADE, V(x, 0, 0), 0.42, 0.6, 1.5, { d: 0.6, thick: 0.4 }); g.ring(JADE, V(x, 0.03, 0), 2.0, FLAT, { d: 0.5 }); g.spray(REIKI, EMBER, V(x, 0.5, 0), 22, UP, 2.2, 0.6, { room: 0.7 }); return true;
      case 'cine': if (hero === 2) { const at = V(x - dir * 0.1, 1.55, -0.7); g.seal(GILT, at, 3.5, new THREE.Euler(), { d: 1.7 }); g.seal(AETHER, at.clone().add(V(0, 0, -0.1)), 2.2, new THREE.Euler(0, 0, 0.4), { d: 1.6, wait: 0.12, o: 0.8 }); g.seal(GILT, V(x, 0.03, 0), 2.2, FLAT, { d: 1.6 }); g.spray(GILT, STAR, V(x, 1.2, -0.2), 44, UP, 0.9, 1, { room: 2.4, life: 1.7, size: 0.034 }); g.line(AETHER, V(x, 1.7, -0.3), 5, Math.PI / 2, { w: 0.5, d: 0.5, wait: 0.1 }); return true; }
        if (hero) { g.ring(RAGE, V(x, 0.03, 0), 2.6, FLAT, { d: 0.6 }); g.spray(RAGE, EMBER, V(x, 0.4, 0), 34, UP, 1.8, 0.6, { room: 1.1, life: 1.2 }); return true; }
        g.pillar(KAIMA, V(x, 0, 0), 0.62, 0.8, 1.8, { d: 1.0, thick: 0.42 }); g.ring(KAIMA, V(x, 0.03, 0), 3.0, FLAT, { d: 0.6 }); g.spray(KAIMA, EMBER, V(x, 0.5, 0), 40, UP, 2.4, 0.7, { room: 1.1, life: 1.2, size: 0.018 }); for (let i = 0; i < 5; i++) g.zap(KAIMA, V(x + Math.sin(i * 2.4) * 0.6, 0.6 + i * 0.32, 0.35), 1.1, i * 1.3, { wait: 0.08 + i * 0.12, d: 0.24 }); return true;
      case 'shock': if (hero) return false; { const at = V(x, 1.1, 0.35);
        g.pillar(KAIMA, V(x, 0, 0), 0.4, 2.45, 1.7, { d: 0.6, thick: 0.75 }); g.pillar(KAIMA, V(x, 0, 0), 0.3, 1.3, 2.9, { d: 0.5, thick: 0.55 }); g.burst(KAIMA, at, 5.2, 0.5, 1, { d: 0.46, rays: 23 }); g.glint(KAIMA, at, 4.6, 0.34);
        for (const k of [0, 1]) g.ring(KAIMA, V(x, 0.04, 0), 5.0 - k * 1.8, FLAT, { d: 0.62, wait: k * 0.06 }); for (let i = 0; i < 4; i++) g.arc(KAIMA, V(x, 0.45 + i * 0.5, 0), 1.35 + 0.25 * (i % 2), new THREE.Euler(-1.32 + 0.12 * (i % 2), i * 1.6, 0.13 * (i - 1.5), 'YXZ'), 0, { span: 5.2, fat: i % 2 ? 0.14 : 0.28, d: 0.52, wait: i * 0.025, spin: (i % 2 ? -1 : 1) * 6, grow: 0.9, fire: true });
        for (let i = 0; i < 7; i++) { const a = i / 7 * ROUND + 0.3; g.zap(KAIMA, at.clone().add(V(Math.cos(a) * 1.25, Math.sin(a) * 0.85, 0.1)), 2.1, a, { d: 0.32, wait: 0.03 * (i % 4) }); } g.spray(KAIMA, SPLINTER, at, 70, V(0, 0.4, 0), 8, 1, { size: 0.017, life: 0.5 }); g.spray(KAIMA, EMBER, at, 50, UP, 5, 0.9, { room: 1, life: 1.3, size: 0.02 }); return true; }
      case 'shot': if (hero) return false; { const at = V(x + dir * 0.9, 1.3, 0.35); g.burst(KAIMA, at, 3.8, dir > 0 ? 0 : Math.PI, 1, { d: 0.4, rays: 21 }); for (const k of [0, 1, 2]) g.ring(KAIMA, at.clone().add(V(dir * k * 0.55, 0, -0.3)), 2.7 - k * 0.55, across(dir), { d: 0.4, wait: k * 0.045 }); for (const k of [-1, 1]) g.zap(KAIMA, at.clone().add(V(dir * 0.5, k * 0.5, 0.1)), 2, k * 0.3 * dir, { d: 0.26 }); g.spray(KAIMA, SPLINTER, at, 44, V(dir, 0.1, 0), 8, 0.55, { size: 0.016 }); return true; }
      case 'gun': { const from = q.hand(e.move === 'nLh' || e.move === 'nHg' && e.y % 2 ? BI.haR : BI.haL).add(V(dir * 0.3, 0.06, 0.05)); from.z = 0.35; const d = (q.foe.x - me.x) * dir, aimed = d > 0 && d < (me.form === 'guardian' ? 690 : 470), to = V(aimed ? q.foe.x / 100 - dir * 0.1 : from.x + dir * 4.4, aimed ? q.foe.y / 100 + 1.28 : from.y, 0.35), way = to.clone().sub(from), len = way.length(), a = Math.atan2(way.y, way.x), mid = from.clone().addScaledVector(way, 0.5);
        g.burst(c, from.clone().addScaledVector(way, 0.24 / Math.max(0.3, len)), 1.15, a, 0, { d: 0.16, rays: 11 }); g.glint(c, from, 1.1, 0.12); g.line(c, mid, len * 1.12, a, { w: 0.15, d: 0.15 }); g.line(c, mid.clone().add(V(0, 0.035, 0)), len * 0.8, a, { w: 0.05, d: 0.26, wait: 0.03 }); g.spray(c, SPLINTER, from, 14, way.normalize(), 7, 0.4); g.spray(c, EMBER, from.clone().add(V(-dir * 0.16, 0.05, 0)), 3, V(-dir * 0.6, 1, 0.3), 2.6, 0.2, { size: 0.018, life: 0.5 }); return true; }
      case 'rage': { const at = V(x, 1.15, 0.35); g.pillar(RAGE, V(x, 0, 0), 0.32, 2.2, 1.5, { d: 0.58, thick: 0.72 }); g.pillar(RAGE, V(x, 0, 0), 0.4, 0.75, 2.4, { d: 0.5, thick: 0.45 }); g.burst(RAGE, V(x, 1.15, -0.55), 4.4, Math.PI / 2, 0, { d: 0.42, rays: 21 }); for (const k of [0, 1]) g.ring(RAGE, V(x, 0.04, 0), 4.8 - k * 1.8, FLAT, { d: 0.55, wait: k * 0.07 }); for (let i = 0; i < 4; i++) g.line(RAGE, at.clone().add(V(0, 0, 0.05)), 4.4 - i * 0.5, 0.45 + i * 0.75, { w: i % 2 ? 0.12 : 0.3, d: 0.4, wait: i * 0.025 }); g.spray(RAGE, SPLINTER, at, 60, V(0, 0.4, 0), 8, 1, { size: 0.016 }); g.spray(RAGE, EMBER, V(x, 0.7, 0), 34, UP, 3.4, 0.8, { room: 0.9, life: 1.2 }); return true; }
      case 'orb': if (hero !== 2) return false; { const big = e.move === 'cL3', at = M(0.35); g.seal(GILT, at.clone().add(V(-dir * 0.04, 0, -0.1)), big ? 1.5 : 0.95, across(dir), { d: 0.42 }); g.glint(AETHER, at, big ? 1.5 : 0.95, 0.18); g.spray(GILT, STAR, at, big ? 12 : 6, V(dir, 0.2, 0), 1.6, 0.8, { life: 0.8 }); if (big) g.ring(AETHER, at, 1.5, across(dir), { d: 0.3 }); return true; }
      case 'beam': this.ray(q); return true;
      case 'lift': { g.seal(GILT, V(x, 0.03, 0), 3.2, FLAT, { d: 1.2 }); g.seal(AETHER, V(x, 2.35, 0), 1.7, FLAT, { d: 1.0, wait: 0.1, o: 0.8 }); g.pillar(AETHER, V(x, 0, 0), 0.9, 1.35, 1.7, { d: 0.6, thick: 0.4, soft: 0.5 }); g.ring(GILT, V(x, 0.05, 0), 3.4, FLAT, { d: 0.5 }); for (let i = 0; i < 6; i++) g.line(i % 2 ? AETHER : GILT, V(x + (i - 2.5) * 0.42, 1.15 + (i % 3) * 0.25, 0.25 - (i % 2) * 0.6), 2.5 - (i % 3) * 0.4, Math.PI / 2, { w: 0.12, d: 0.42, wait: (i % 3) * 0.03 }); g.spray(GILT, STAR, V(x, 0.5, 0), 34, UP, 3, 0.5, { room: 1.7, life: 1.5 }); return true; }
      case 'heal': { const X = me.x / 100; g.pillar(AETHER, V(X, 0, 0), 0.42, 0.62, 1.2, { d: 0.65, thick: 0.3, soft: 0.5 }); g.ring(GILT, V(X, 0.04, 0), 1.8, FLAT, { d: 0.5 }); g.spray(GILT, STAR, V(X, 0.6, 0.1), 18, UP, 1.8, 0.4, { room: 0.8, life: 1.3 }); return true; }
      case 'switch': { const n = e.dmg === 2 ? AETHER : e.dmg ? POWDER : JADE; g.pillar(n, V(x, 0, 0), 0.4, 0.7, 1.8, { thick: 0.6 }); g.ring(n, V(x, 0.04, 0), 2.4, FLAT, { d: 0.5 }); g.glint(n, V(x, 1.15, 0.4), 2.4, 0.26); g.spray(n, hero === 2 ? STAR : EMBER, V(x, 0.8, 0), 26, UP, 2.6, 0.7, { room: 0.8 }); return true; }
    }
    return false;
  }
  /** what a blow leaves where it lands: fire for Kaouma, hard sparks for Nishoto, a star for Cecilia */
  private land(q: Scene, c: Paint) {
    const AETHER = q.me.form === 'astral' ? MOON : SKY, GILT = q.me.form === 'astral' ? PALE : LEAF, { e, hero, me, dir } = q, g = this.glow, m = MOVES[e.move!], gun = !!m?.hits[0]?.gun, lift = e.kind === 'launch', big = e.kind === 'heavy' || e.kind === 'sin' || (e.power ?? 1) > 1, /* a basic is small enough to leave the enemy in view */ k = big ? 1 : lift ? 0.7 : 0.3, S = big ? 1 : lift ? 0.85 : 0.6, at = V(q.x + dir * 0.06, q.y, 0.42), a = lift ? Math.PI / 2 - dir * 0.25 : dir > 0 ? 0 : Math.PI, way = lift ? V(dir * 0.25, 1, 0) : V(dir, 0.18, 0);
    if (hero === 2) {
      g.glint(AETHER, at, (1.4 + 1.9 * k) * S * (big ? 1 : 0.8), 0.2 + 0.1 * k); g.burst(AETHER, at, (1.1 + 1.9 * k) * S, a, 0, { d: 0.32, rays: 8 }); g.ring(GILT, at, (1.0 + 1.6 * k) * S * (big ? 1 : 0.85), null, { d: 0.34 }); g.spray(GILT, STAR, at, big ? 22 : 9, way, 2.6, 0.9, { life: 1.1 }); g.spray(AETHER, SPLINTER, at, big ? 24 : 10, way, 5.5, 0.6); if (lift) for (const s of [-1, 1]) g.line(AETHER, at.clone().add(V(s * 0.28, 0.2, 0)), 2.4, Math.PI / 2, { w: 0.18, d: 0.3 });
      if (e.kind === 'sin') { g.seal(GILT, at.clone().add(V(0, 0, -0.5)), 3.0, across(dir), { d: 0.7 }); g.ring(AETHER, at, 3.6, null, { d: 0.42, wait: 0.05 }); } return;
    }
    if (hero === 1) {
      if (gun) { g.burst(c, at, big ? 1.5 : 1.0, a, 0, { d: 0.2, rays: 11 }); g.spray(c, SPLINTER, at, 14, V(-dir * 0.7, 0.4, 0), 5, 0.6); return; }
      g.burst(c, at, (1.25 + 2.0 * k) * S, a, 0, { d: big ? 0.34 : 0.24, rays: big ? 19 : 13 }); g.glint(c, at, (1.0 + 1.5 * k) * S, 0.17); g.line(c, at.clone().addScaledVector(way, 0.4), 1.5 + 2.2 * k, lift ? a : 0, { w: 0.16 + 0.18 * k, d: 0.22 }); g.ring(c, at.clone().add(V(dir * 0.1, 0, -0.1)), 1.0 + 1.5 * k, lift ? FLAT : across(dir), { d: 0.28 }); g.spray(c, SPLINTER, at, Math.round(14 + 30 * k), way, 5 + 4 * k, 0.5, { size: 0.014 }); if (big) g.spray(c, EMBER, at, 14, way, 3, 0.8, { life: 1 });
      if (big) g.ring(c, V(at.x, 0.04, 0), 3, FLAT, { d: 0.42 }); if (me.rage > 0) { g.line(c, at.clone().add(V(0, 0, 0.05)), 3.1, 0.65 * dir, { w: 0.24, d: 0.24 }); g.line(c, at.clone().add(V(0, 0, 0.05)), 2.5, -0.75 * dir, { w: 0.14, d: 0.24, wait: 0.03 }); } return;
    }
    g.burst(c, at, (1.3 + 2.2 * k) * S, a, 1, { d: big ? 0.4 : 0.28, rays: big ? 21 : 15 }); g.glint(c, at, (0.9 + 1.5 * k) * S, 0.18); g.spray(c, SPLINTER, at, Math.round(10 + 22 * k), way, 5 + 3 * k, 0.55); g.spray(c, EMBER, at, Math.round(5 + 14 * k), way, 2.6, 0.85, { life: 1 });
    if (big || lift) { g.arc(c, at.clone().add(V(-dir * 0.35, -0.05, -0.1)), lift ? 1.2 : 1.25, new THREE.Euler(lift ? -0.15 : 0.1, dir > 0 ? 0 : Math.PI, 0, 'YXZ'), lift ? 0.6 : 0, { span: 2.8, fat: 0.34, d: 0.34, fire: true, grow: 0.35 }); g.ring(c, V(at.x, 0.04, 0), big ? 3.2 : 2.2, FLAT, { d: 0.44 }); } if (big) { g.ring(c, at.clone().add(V(dir * 0.25, 0, -0.1)), 2.5, across(dir), { d: 0.34 }); g.line(c, at, 3.6, 0, { w: 0.3, d: 0.24 }); }
    if (q.possessed) for (let i = 0; i < 3; i++) g.zap(c, at.clone().add(V((i - 1) * 0.3, (i - 1) * 0.25, 0.05)), 1.7, i * 1.1 + 0.3, { wait: i * 0.03, d: 0.22 }); if ((e.power ?? 1) > 1) g.pillar(c, V(at.x - dir * 0.4, 0, 0), 0.32, 0.9, 1.7, { d: 0.42, thick: 0.5 });
  }
  /** Prism Lance, and Celestial Judgment, which flies through a row of seals */
  private ray(q: Scene) {
    const AETHER = q.me.form === 'astral' ? MOON : SKY, GILT = q.me.form === 'astral' ? PALE : LEAF, { e, me, foe, dir } = q, ult = e.move === 'cS1', g = this.glow; if (e.y && !ult) { g.glint(AETHER, V(me.x / 100 + dir * 0.7, 1.35, 0.4), 1.3, 0.16); return; } const from = q.hand(BI.haL).add(V(dir * 0.16, 0.02, 0)), far = (foe.x - me.x) * dir / 100, len = ult ? 15 : 4.3, to = q.chest(), ang = far > 0.5 && foe.y > 20 ? Math.max(-0.3, Math.min(0.6, Math.atan2(to.y - from.y, Math.max(0.6, (to.x - from.x) * dir)))) : 0; from.z = 0.3;
    const on = (d: number) => from.clone().add(V(Math.cos(ang) * d * dir, Math.sin(ang) * d, 0)); g.beam(AETHER, from, len, dir, ang, ult ? 1.9 : 0.85, ult ? 0.66 : 0.44); g.glint(AETHER, from, ult ? 3.4 : 1.7, 0.3);
    for (let i = 0; i < (ult ? 3 : 1); i++) g.seal(i % 2 ? AETHER : GILT, on(0.15 + i * 1.15), ult ? 2.7 - i * 0.55 : 1.25, across(dir), { d: ult ? 0.8 : 0.55, wait: i * 0.04 }); for (let i = 0; i < (ult ? 4 : 2); i++) g.ring(i % 2 ? GILT : AETHER, on(0.6 + i * (ult ? 1.5 : 1.3)), (ult ? 2.8 : 1.2) - i * 0.2, across(dir), { d: 0.4, wait: 0.03 + i * 0.045 });
    for (let i = 0; i < (ult ? 6 : 3); i++) g.spray(i % 2 ? AETHER : GILT, STAR, on((i + 0.6) * (ult ? 1.1 : 1.2)), ult ? 12 : 7, V(dir * 0.4, 0.5, 0), 1.6, 1, { room: ult ? 0.9 : 0.4, life: 1.3 }); g.spray(AETHER, SPLINTER, from, ult ? 40 : 16, V(dir, 0, 0), ult ? 9 : 6, 0.4);
  }
  /** everything that is there from frame to frame. fist: Kaouma's thrown spirit fist. held: whoever Suspension is holding */
  update(dt: number, cam: THREE.Quaternion, now: { orbs: { x: number; y: number; dir: number; size: number; t: number }[]; fist: { x: number; y: number; dir: number; t: number } | null; held: THREE.Vector3 | null; moving: boolean }) {
    this.clock += dt; const AETHER = this.pure ? MOON : SKY, GILT = this.pure ? PALE : LEAF; if (this.pure !== this.was) { this.was = this.pure; tint(this.halo.material, GILT); for (const { tail, ball } of this.orbs) for (const m of [tail, ball]) tint(m.material, AETHER); } if (this.late.length) { const due = this.late.filter(l => l.at <= this.clock); this.late = this.late.filter(l => l.at > this.clock); due.forEach(l => l.f()); } const beat = now.moving && (this.next -= dt) < 0, g = this.glow; if (beat) this.next = 0.045;
    { const f = now.fist, m = this.tail; m.visible = !!f && !g.over; if (f) { const L = 5.4 * Math.min(1, f.t / 8); m.position.set(f.x - f.dir * (L * 0.5 - 0.5), f.y, -0.45); m.scale.set(L * f.dir, 2.9, 1); m.material.uniforms.t.value = 0.5; m.material.uniforms.time.value = this.clock; if (beat) { g.spray(BLOOD, EMBER, V(f.x - f.dir * 0.7, f.y, 0.2), 4, V(-f.dir, 0.3, 0), 2.5, 0.8, { room: 1.1, size: 0.022, life: 1 }); g.zap(BLOOD, V(f.x - f.dir * Math.random() * 1.6, f.y + (Math.random() - 0.5) * 1.3, 0.5), 1.3, Math.random() * 3, { d: 0.14 }); if (Math.floor(f.t) % 9 < 3) g.ring(BLOOD, V(f.x + f.dir * 0.3, f.y, -0.2), 2.6, across(f.dir), { d: 0.34 }); } } }
    this.orbs.forEach(({ tail, ball }, i) => { const b = now.orbs[i]; tail.visible = ball.visible = !!b; if (!b) return; const u = Math.min(1, b.t / 5), L = 1.45 * b.size * u; ball.position.set(b.x, b.y, 0.3); ball.scale.setScalar(0.86 * b.size * (0.5 + 0.5 * u)); tail.position.set(b.x - b.dir * L * 0.44, b.y, 0.25); tail.scale.set(L * b.dir + 0.001, 0.5 * b.size, 1); for (const m of [tail, ball]) m.material.uniforms.time.value = this.clock; if (beat) g.spray(i % 2 ? AETHER : GILT, STAR, V(b.x - b.dir * 0.3, b.y, 0.3), 1, V(-b.dir * 0.4, 0.3, 0), 0.7, 1, { life: 0.7, size: 0.024 }); });
    { const h = now.held, m = this.halo; m.visible = !!h; if (h) { m.position.copy(h); m.rotation.copy(FLAT); m.scale.setScalar(1.9); m.material.uniforms.t.value = 0.5; m.material.uniforms.time.value = this.clock * 3; if (beat) g.spray(GILT, STAR, h.clone().add(V(0, -0.4, 0.1)), 1, UP, 1.2, 0.4, { room: 1.1, life: 1.1 }); } }
    g.update(dt, cam);
  }
}
