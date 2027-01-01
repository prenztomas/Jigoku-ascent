// Clothes that hang off the body instead of being painted onto it. Two things: extra sheets of cloth over each fighter's own clothes (coat tails, overskirts, ribbons), and a looseness for every point of cloth, so hems, sleeves and skirts start late, swing past and settle after he has stopped, with ripples running through them.
// Springs and a few sums in the shader, no real cloth simulation, so phones can take it. Picture only: the fight never reads it.
import * as THREE from 'three';
import { BI } from './rig';

/** one sheet: hung from y0 down to y1 round the hips, `mid` the way it faces (0 front, PI back) and `half` how far round it goes. gap: how far off the clothes below. deep: how deep the pleats are. points: the hem is cut in this many scallops. late: 0 follows at once, 1 comes last */
interface Sheet { y0: number; y1: number; mid: number; half: number; gap: number; flare: number; col: [number, number, number]; lining: [number, number, number]; hem?: [number, number, number]; pleats?: number; deep?: number; points?: number; late?: number; loose?: number; slant?: number; taper?: number }
const { PI, abs, atan2, cos, exp, floor, hypot, max, min, sin } = Math, GOLD: Sheet['col'] = [0.9, 0.7, 0.3], ease = (x: number, a: number, b: number) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const back = { mid: PI, pleats: 9, deep: 0.012 };
/** who wears what on top of what they had */
const WEAR: Record<number, Sheet[]> = {
  0: [{ ...back, y0: 0.99, y1: 0.66, half: 2.2, gap: 0.012, flare: 0.05, col: [0.2, 0.3, 0.4], lining: [0.1, 0.1, 0.2], slant: 0.08, late: 0.6 }, { ...back, y0: 0.985, y1: 0.78, half: 1.9, gap: 0.030, flare: 0.065, col: [0.1, 0.1, 0.2], lining: [0.2, 0.3, 0.4], slant: 0.05, late: 1 }, { mid: 2.75, y0: 1.0, y1: 0.50, half: 0.17, gap: 0.05, flare: 0.10, col: [0.1, 0.6, 0.4], lining: [0.1, 0.6, 0.4], pleats: 1, deep: 0.006, late: 1, loose: 1.3, slant: 0.03 }, { mid: 3.25, y0: 1.0, y1: 0.62, half: 0.15, gap: 0.055, flare: 0.11, col: [0.1, 0.6, 0.4], lining: [0.1, 0.6, 0.4], pleats: 1, deep: 0.006, late: 0.8, loose: 1.3, slant: 0.03 }],
  1: [{ ...back, y0: 0.93, y1: 0.60, half: 1.25, gap: 0.014, flare: 0.075, col: [0.4, 0.3, 0.1], lining: [0.1, 0.1, 0.2], late: 0.7, slant: 0.05, pleats: 5 }, { ...back, y0: 0.95, y1: 0.74, half: 1.15, gap: 0.034, flare: 0.075, col: [0.4, 0.3, 0.1], lining: [0.1, 0.1, 0.2], late: 1, pleats: 4 }],
  2: [{ ...back, y0: 1.0, y1: 0.42, half: 2.45, gap: 0.014, flare: 0.05, col: [0.5, 0.7, 1.0], lining: [0.9, 0.9, 1.0], hem: GOLD, pleats: 13, deep: 0.016, slant: 0.14, late: 0.6 }, { ...back, y0: 1.0, y1: 0.68, half: 2.2, gap: 0.034, flare: 0.075, col: [0.9, 0.9, 1.0], lining: [0.5, 0.7, 1.0], hem: GOLD, pleats: 11, deep: 0.016, slant: 0.12, late: 1 }],
  /* a Lost Soul: what is left of a burial shroud, torn into strips */ 3: [{ mid: PI, half: PI, y0: 1.02, y1: 0.34, gap: 0.014, flare: 0.10, col: [0.12, 0.13, 0.16], lining: [0.1, 0.1, 0.1], pleats: 9, deep: 0.02, points: 7, late: 0.8, loose: 1.5 }, { mid: 2.6, half: 1.3, y0: 1.04, y1: 0.62, gap: 0.045, flare: 0.13, col: [0.12, 0.13, 0.16], lining: [0.1, 0.1, 0.1], pleats: 5, deep: 0.02, points: 5, late: 1, loose: 1.7, slant: 0.1 }],
  5: [{ ...back, y0: 1.0, y1: 0.64, half: 2.2, gap: 0.014, flare: 0.055, col: [0.6, 0.7, 0.9], lining: [0.2, 0.2, 0.4], slant: 0.1, late: 0.6 }, { ...back, y0: 1.0, y1: 0.79, half: 2.0, gap: 0.034, flare: 0.065, col: [0.9, 0.9, 1.0], lining: [0.6, 0.7, 0.9], slant: 0.07, late: 1 }],
  6: [{ mid: PI, half: PI, y0: 0.99, y1: 0.80, gap: 0.016, flare: 0.05, col: [1.0, 0.6, 0.7], lining: [0.9, 0.9, 1.0], hem: [0.9, 0.9, 1.0], pleats: 15, deep: 0.013, points: 5, late: 1 }],
  11: [{ ...back, y0: 1.0, y1: 0.56, half: 1.5, gap: 0.016, flare: 0.07, col: [0.15, 0.19, 0.3], lining: [0.56, 0.11, 0.15], hem: GOLD, late: 0.7, slant: 0.08, pleats: 7 }, { ...back, y0: 1.0, y1: 0.74, half: 1.2, gap: 0.036, flare: 0.085, col: [0.15, 0.19, 0.3], lining: [0.56, 0.11, 0.15], hem: GOLD, late: 1, pleats: 5 }],
  12: [{ ...back, y0: 1.0, y1: 0.66, half: 1.7, gap: 0.016, flare: 0.08, col: [0.23, 0.17, 0.25], lining: [0.73, 0.54, 0.21], late: 0.8, slant: 0.12, pleats: 7 }],
  13: [{ ...back, y0: 1.0, y1: 0.50, half: 1.6, gap: 0.016, flare: 0.07, col: [0.49, 0.12, 0.13], lining: [0.91, 0.87, 0.78], late: 0.7, slant: 0.10, pleats: 8 }, { ...back, y0: 1.0, y1: 0.72, half: 1.3, gap: 0.036, flare: 0.085, col: [0.49, 0.12, 0.13], lining: [0.91, 0.87, 0.78], late: 1, pleats: 6 }],
  14: [{ ...back, y0: 1.02, y1: 0.40, half: 2.2, gap: 0.016, flare: 0.075, col: [0.13, 0.12, 0.18], lining: [0.62, 0.10, 0.16], hem: [0.62, 0.10, 0.16], pleats: 11, deep: 0.014, slant: 0.14, late: 0.7 }, { mid: 2.85, y0: 1.06, y1: 0.42, half: 0.16, gap: 0.075, flare: 0.09, col: [0.70, 0.12, 0.18], lining: [0.70, 0.12, 0.18], hem: GOLD, pleats: 1, deep: 0.006, late: 1, loose: 1.3, slant: 0.03 }, { mid: 3.35, y0: 1.06, y1: 0.52, half: 0.15, gap: 0.080, flare: 0.09, col: [0.70, 0.12, 0.18], lining: [0.70, 0.12, 0.18], hem: GOLD, pleats: 1, deep: 0.006, late: 1, loose: 1.3, slant: -0.03 }],
  15: [{ ...back, y0: 1.0, y1: 0.62, half: 1.25, gap: 0.046, flare: 0.065, col: [0.17, 0.16, 0.29], lining: [0.55, 0.45, 0.94], pleats: 5, deep: 0.010, points: 2, slant: 0.05, late: 0.8 }],
  9: [{ ...back, y0: 0.90, y1: 0.62, half: 2.3, gap: 0.012, flare: 0.05, col: [0.2, 0.3, 0.4], lining: [0.2, 0.3, 0.4], slant: 0.07, pleats: 7, late: 0.7 }],
};
/** the lowest edge of a jacket or shirt that ends above the hips, and how far up it is loose */
const HEMS: Record<number, [number, number]> = { 0: [1.06, 0.2], 1: [0.88, 0.22] };
const SKIRT = ['kB1', 'kB2', 'kL1', 'kL2', 'kR1', 'kR2'].map(n => BI[n]), ARM = ['L', 'R'].map(S => ['up', 'fo', 'sl'].map(n => BI[n + S]));

/** small corrections to how two of them wear their things */
function fit(g: THREE.BufferGeometry, who: number) {
  if (who !== 5 && who !== 9) return; const P = g.getAttribute('position'), N = g.getAttribute('normal'), C = g.getAttribute('color'), I = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), M = g.getAttribute('aMat');
  for (let i = 0; i < P.count; i++) {
    const part = Math.round(M.getW(i) * 255 / 40), x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (part !== 1 && part !== 4) continue;
    if (who === 5) { const k = C.getX(i) > 0.35 ? 0.012 * ease(y, 1.26, 1.36) * ease(y, 1.54, 1.5) * ease(abs(z), 0.30, 0.24) : 0; if (k) P.setXYZ(i, x + N.getX(i) * k, y + max(0, N.getY(i)) * k, z + N.getZ(i) * k); continue; } // his coat sits over his shirt at the shoulders, not in it
    let own = 0; for (let j = 0; j < 4; j++) if (I.getComponent(i, j) === BI.chest || I.getComponent(i, j) === BI.spine) own += W.getComponent(i, j); if (own < 0.9 || x > -0.17 || y < 0.98) continue; // the basket leans back and rides lower, clear of his hat
    const k = ease(-x, 0.17, 0.25), a = 0.24 * k, X = x + 0.22, Y = y - 1.0; P.setXYZ(i, -0.22 + X * cos(a) - Y * sin(a) - 0.02 * k, 1.0 + X * sin(a) + Y * cos(a) - 0.05 * k, z);
  }
}
/** adds the sheets, and gives every point its looseness. Once for each model */
export function drape(g: THREE.BufferGeometry, who: number) {
  if (g.userData.drape) return; g.userData.drape = true; const n0 = g.getAttribute('position').count; for (const s of WEAR[who] ?? []) sheet(g, s, n0, who === 3);
  fit(g, who);
  const P = g.getAttribute('position'), I = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), M = g.getAttribute('aMat'), had = g.userData.late as number[] | undefined, L = new Float32Array(P.count * 3), hem = HEMS[who], inner = g.getAttribute('aExB');
  for (let i = 0; i < P.count; i++) {
    const part = Math.round(M.getW(i) * 255 / 40), x = P.getX(i), y = P.getY(i), z = P.getZ(i), az = abs(z); if (i >= n0) { L.set([had![(i - n0) * 2], 0, had![(i - n0) * 2 + 1]], i * 3); continue; } if (part !== 1 && part !== 4) continue; let skirt = 0, sash = 0, arm = 0, torso = 0;
    for (let k = 0; k < 4; k++) { const b = I.getComponent(i, k), w = W.getComponent(i, k); if (SKIRT.includes(b)) skirt += w; else if ((b === BI.s1 || b === BI.s2) && who !== 1 && x < 0.32) sash += w; else if (ARM[z < 0 ? 0 : 1].includes(b)) arm += w; else if (b < 3) torso += w; }
    if (skirt + sash > 0.05) { L.set([(skirt * 0.5 + sash) * ease(y, 0.95, 0.45), 0, 0.35], i * 3); continue; }
    if (arm > 0.5) { // how far the cloth stands off the arm inside it, and a little more towards the cuff
      const t = ((1.435 - y) + (az - 0.215)) * Math.SQRT1_2, r = hypot(x, ((1.435 - y) - (az - 0.215)) * Math.SQRT1_2) + (inner && inner.getW(i) > 0.5 ? 0.0068 : 0); /* a lining swings with its own cloth */ L.set([arm * ease(t, 0.06, 0.2) * ease(r, 0.05, 0.12) * 0.55, z < 0 ? 2 : 3, ease(t, 0.15, 0.5)], i * 3); continue; }
    if (hem && part === 1 && torso > 0.5 && y > hem[0] - 0.06 && y < hem[0] + hem[1]) L.set([0.32 * torso * ease(y, hem[0] + hem[1], hem[0]), 1, 0.6], i * 3);
  }
  g.setAttribute('aLoose', new THREE.BufferAttribute(L, 3));
}
function sheet(g: THREE.BufferGeometry, s: Sheet, n0: number, /** nothing on underneath */ bare = false) {
  const P = g.getAttribute('position'), C = g.getAttribute('color'), M = g.getAttribute('aMat'), I = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), A = 48, rows = 26, top = 1.04, bin = 0.04, far = Array.from({ length: rows }, () => new Float32Array(A));
  const near = (c: Sheet['col']) => { let best = 9, k = 0; for (let i = 0; i < n0; i += 3) { const m = Math.round(M.getW(i) * 255 / 40); if (m !== 1 && m !== 4) continue; const d = hypot(C.getX(i) - c[0], C.getY(i) - c[1], C.getZ(i) - c[2]); if (d < best) { best = d; k = i; } } return best < 0.2 ? [C.getX(k), C.getY(k), C.getZ(k), M.getY(k)] : [...c, 0.5]; };
  // how far out the clothes below already reach, all the way round
  for (let i = 0; i < n0; i++) { const y = P.getY(i), x = P.getX(i), z = P.getZ(i), r = hypot(x, z), m = Math.round(M.getW(i) * 255 / 40); if (!bare && m !== 1 && m !== 4 || y > top || r > 0.62) continue; let ok = 0; for (let k = 0; k < 4; k++) { const b = I.getComponent(i, k); if (b < 2 || SKIRT.includes(b) || b === BI.thL || b === BI.thR) ok += W.getComponent(i, k); } if (ok < 0.8 || y > 0.6 && r > 0.33) continue; const j = min(rows - 1, max(0, floor((top - y) / bin))), a = (floor((atan2(z, x) / (2 * PI) + 1) * A)) % A; if (j < rows) far[j][a] = max(far[j][a], r); }
  for (let j = 0; j < rows; j++) { for (let n = 0; n < 6; n++) { const o = far[j].slice(); for (let a = 0; a < A; a++) if (!o[a]) far[j][a] = max(o[(a + 1) % A], o[(a + A - 1) % A]); } for (let n = 0; n < 3; n++) { const o = far[j].slice(); for (let a = 0; a < A; a++) far[j][a] = max(o[a] * 0.97, (o[a] * 2 + o[(a + 1) % A] + o[(a + A - 1) % A]) / 4); } if (j) for (let a = 0; a < A; a++) far[j][a] = max(far[j][a], far[j - 1][a]); }
  const rad = (y: number, th: number) => { const u = max(0, min(rows - 1.001, (top - y) / bin - 0.5)), v = ((th / (2 * PI) + 2) * A - 0.5) % A, j = floor(u), a = floor(v), f = u - j, h = v - a, F = (J: number) => far[J][a] * (1 - h) + far[J][(a + 1) % A] * h; return F(j) * (1 - f) + F(min(rows - 1, j + 1)) * f; };
  const cols = max(6, Math.round(s.half * 22)), down = 12, wide = cols + 1, col = near(s.col), lin = near(s.lining), hem = s.hem && near(s.hem), pos: number[] = [], nor: number[] = [], rgb: number[] = [], mat: number[] = [], uv: number[] = [], bone: number[] = [], wei: number[] = [], late: number[] = [], idx: number[] = [], at: THREE.Vector3[] = [];
  const tall = s.y0 - s.y1; for (let r = 0; r <= down; r++) for (let c = 0; c <= cols; c++) {
    const e = c / cols * 2 - 1, th = s.mid + e * s.half, cut = tall * (1 - (s.slant ?? 0) / tall * e * e) - (s.points ? 0.035 * (1 - abs(cos(th * s.points / 2))) : 0), v = r === down ? 1 : r === down - 1 ? 1 - 0.014 / tall : r / (down - 1), y = s.y0 - cut * v, R = rad(y, th) + s.gap * ease(v, 0, 0.12) + s.flare * v * v + (s.deep ?? 0) * v * sin(th * (s.pleats ?? 0) + sin(th * 2.3)) + 0.004; at.push(new THREE.Vector3(cos(th) * R, y, sin(th) * R));
  }
  const N = at.map((_, i) => { const r = floor(i / wide), c = i % wide, d = at[min(down, r + 1) * wide + c].clone().sub(at[max(0, r - 1) * wide + c]), q = at[r * wide + min(cols, c + 1)].clone().sub(at[r * wide + max(0, c - 1)]), n = q.cross(d).normalize(), p = at[i]; return n.x * p.x + n.z * p.z < 0 ? n.negate() : n; });
  for (const side of [1, -1]) at.forEach((p, i) => {
    const r = floor(i / wide), c = i % wide, n = N[i], v = (s.y0 - p.y) / tall, q = side > 0 ? p : p.clone().addScaledVector(n, -0.005), k = side > 0 ? hem && r >= down - 1 ? hem : col : lin, edge = min(c, cols - c) / cols * s.half * 2 * hypot(p.x, p.z), th = atan2(p.z, p.x); pos.push(q.x, q.y, q.z); nor.push(n.x * side * 127, n.y * side * 127, n.z * side * 127); rgb.push(k[0] * 255, k[1] * 255, k[2] * 255);
    mat.push(0, min(0.9, k[3]) * 255, (side > 0 ? 0.92 : 0.55) * 255, 40); uv.push(255, min(1, min(tall * (1 - v), s.half > 0.4 ? edge : 1) / 0.04) * 255); late.push((s.loose ?? 1) * ease(v, 0, 1), s.late ?? 0.5);
    // it hangs on the same springs as the skirts, but later
    const b = ease(-cos(th), -0.1, 0.8), one = ease(p.y, 1.0, 0.86), two = ease(p.y, 0.8, 0.45), sd = p.z < 0 ? 'L' : 'R', w: [number, number][] = [[BI.hips, 1 - one], [BI.kB1, one * b * (1 - two)], [BI.kB2, one * b * two], [BI[`k${sd}1`], one * (1 - b) * (1 - two)], [BI[`k${sd}2`], one * (1 - b) * two]]; w.sort((x, y) => y[1] - x[1]); const sum = w[0][1] + w[1][1] + w[2][1] + w[3][1]; for (let j = 0; j < 4; j++) { bone.push(w[j][0]); wei.push(w[j][1] / sum * 255); }
  });
  const m = at.length, o = P.count, tri = (a: number, b: number, c: number, flip: boolean) => idx.push(a + o, (flip ? c : b) + o, (flip ? b : c) + o); { const a = at[0], e1 = at[1].clone().sub(a), e2 = at[wide].clone().sub(a), turn = e1.cross(e2).dot(N[0]) < 0; for (let r = 0; r < down; r++) for (let c = 0; c < cols; c++) { const i = r * wide + c; tri(i, i + 1, i + wide, turn); tri(i + 1, i + wide + 1, i + wide, turn); tri(m + i, m + i + 1, m + i + wide, !turn); tri(m + i + 1, m + i + wide + 1, m + i + wide, !turn); }
    const rim = (i: number, j: number) => { tri(i, j, m + i, !turn); tri(j, m + j, m + i, !turn); }; for (let c = 0; c < cols; c++) rim(down * wide + c + 1, down * wide + c); if (s.half < 3.1) for (let r = 0; r < down; r++) { rim(r * wide, (r + 1) * wide); rim((r + 1) * wide + cols, r * wide + cols); } }
  const add = (name: string, more: number[]) => { const a = g.getAttribute(name) as THREE.BufferAttribute, T = a.array.constructor as new (n: number) => Float32Array, out = new T(a.array.length + more.length); out.set(a.array as unknown as Float32Array); out.set(more, a.array.length); g.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize, a.normalized)); };
  add('position', pos); add('normal', nor); add('color', rgb.map(Math.round)); add('aMat', mat.map(Math.round)); add('aUv', uv.map(Math.round)); add('skinIndex', bone); add('skinWeight', wei); for (const k of ['aExA', 'aExB', 'aExC']) add(k, Array.from({ length: pos.length / 3 * 4 }, (_, i) => k === 'aExB' && i % 4 === 3 && i >= at.length * 4 ? 127 : 0)); /* the second half is the lining */ g.setAttribute('aBind', g.getAttribute('position'));
  const ix = g.index!, all = new Uint32Array(ix.count + idx.length); all.set(ix.array); all.set(idx, ix.count); g.setIndex(new THREE.BufferAttribute(all, 1)); (g.userData.late ??= []).push(...late);
}
export const DRAPE_IN = '\n#ifdef LOOSE\nattribute vec3 aLoose;uniform vec3 uLag[8];uniform vec4 uFlut;uniform float uWave;\n#endif\n';
/** goes after the skinning, where the point and its normal are already where the body put them. Cloth is thrown outward freely, but hardly ever into the body */
export const DRAPE = `#include <skinning_vertex>
#ifdef LOOSE
if(aLoose.x>.002){int r_=int(aLoose.y+.5);vec3 o_=mix(uLag[r_*2],uLag[r_*2+1],aLoose.z)*aLoose.x,n_=normalize(objectNormal)*(aExB.w>.5?-1.:1.);float f_=r_==0?uFlut.x:r_==1?uFlut.y:r_==2?uFlut.z:uFlut.w,a_=atan(aBind.z,aBind.x+.0001);
  o_+=n_*f_*aLoose.x*(sin(aBind.y*17.+a_*4.+uWave)+.5*sin(aBind.y*29.-a_*7.+uWave*1.7)+.4);float k_=dot(o_,n_);if(k_<0.)o_-=n_*k_*.88;transformed+=o_;}
#endif`;
const SPRING = [[170, 15], [62, 7.5]] as const;
/** where the cloth is, against where the body is: a quick spring and a slow one for the hips, the chest and each arm */
export class Drape {
  u = { uLag: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) }, uFlut: { value: new THREE.Vector4(0.002, 0.002, 0.002, 0.002) }, uWave: { value: 0 } };
  private p = Array.from({ length: 8 }, () => new THREE.Vector3(NaN)); private v = Array.from({ length: 8 }, () => new THREE.Vector3()); private clock = 0;
  /** dx, dy: how far the body itself moved this frame */
  step(bones: THREE.Bone[], dx: number, dy: number, dt: number, wind = 0) {
    if (dt <= 0) return; this.clock += dt; const at = [bones[BI.hips].position.clone(), new THREE.Vector3(0.14, -0.12, 0).applyQuaternion(bones[BI.chest].quaternion).add(bones[BI.chest].position), bones[BI.haL].position.clone().lerp(bones[BI.foL].position, 0.4), bones[BI.haR].position.clone().lerp(bones[BI.foR].position, 0.4)], n = max(1, Math.ceil(dt * 120)), h = dt / n, f = new THREE.Vector3(); let fast = 0;
    { const q = new THREE.Vector3(0.1, 0, 0.05).applyQuaternion(bones[BI.hips].quaternion); at[0].add(q); }
    at.forEach((a, r) => { let move = 0; for (const k of [0, 1]) { const j = r * 2 + k, p = this.p[j], v = this.v[j], [stiff, drag] = SPRING[k]; if (Number.isNaN(p.x) || p.distanceTo(a) > 1) { p.copy(a); v.set(0, 0, 0); } p.x -= dx; p.y -= dy; for (let i = 0; i < n; i++) { f.copy(a).sub(p).multiplyScalar(stiff).addScaledVector(v, -drag); v.addScaledVector(f, h); p.addScaledVector(v, h); }
        const lag = this.u.uLag.value[j].copy(p).sub(a), l = lag.length(), most = (r > 1 ? 0.10 : 0.19) * (k ? 1 : 0.7); lag.multiplyScalar(most * Math.tanh(l * 0.75 / most) / max(l, 1e-5)); if (!r && lag.x > 0) lag.x *= 0.35; /* going backwards, the legs are in the way */ lag.x += (0.006 + 0.010 * wind) * sin(this.clock * 1.7 + r) - 0.004 * wind; move = max(move, lag.length()); }
      const F = this.u.uFlut.value, want = 0.0022 + min(0.016, move * 0.11); F.setComponent(r, F.getComponent(r) + (want - F.getComponent(r)) * (1 - exp(-dt * 8))); fast = max(fast, move); });
    this.u.uWave.value = (this.u.uWave.value + dt * (2.2 + 60 * min(0.16, fast))) % (PI * 200);
  }
}
