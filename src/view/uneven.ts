// Nothing built by hand is flat or level. Every point of a place is pushed a little, so walls lean and belly, eaves sag and floors dip. Real shape, not paint.
// How far a point goes changes in straight steps between knots a few metres apart, and every piece is cut where a step begins. So whatever touches before still touches after, exactly: no gaps open, and a window stays a finger's breadth in front of its wall.
import * as THREE from 'three';

/** on a phone the pieces are left straight, which costs nothing to draw */ export const FEW = { on: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches };
const TABLE = Float64Array.from({ length: 32 * 256 }, (_, i) => { const v = Math.sin((i & 255) * 127.1 + (i >> 8) * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }), wild = (i: number, s: number) => TABLE[s * 256 + (i & 255)];
/** the knots along an axis: about every 3.4 metres, never quite */ const GAP = 3.4, knot = (i: number, axis: number) => (i + 0.32 * wild(i, axis + 20)) * GAP;
const cellOf = (v: number, axis: number) => { let i = Math.floor(v / GAP); if (v < knot(i, axis)) i--; else if (v >= knot(i + 1, axis)) i++; return i; };
/** how far things go sideways or up at a knot, in metres. s: which of the six bends */ const SIZE = [0.038, 0.032, 0.011, 0.011, 0.032, 0.038];
const bend = (v: number, axis: number, s: number, out: Float64Array) => { const i = cellOf(v, axis), a = knot(i, axis), b = knot(i + 1, axis), p = wild(i, s) * SIZE[s], q = wild(i + 1, s) * SIZE[s], k = (q - p) / (b - a); out[0] = p + (v - a) * k; out[1] = k; };
const T = new Float64Array(2), S = new Float64Array(6), D = new Float64Array(6), AX = [1, 2, 0, 2, 0, 1];
/** moves every point and leans its normal along. Where a whole piece lies between two knots, the steps are the same for all of it */
function move(P: Float32Array, N: Float32Array | null) {
  for (let i = 0; i < P.length; i += 3) {
    for (let s = 0; s < 6; s++) { bend(P[i + AX[s]], AX[s], s, T); S[s] = T[0]; D[s] = T[1]; } P[i] += S[0] + S[1]; P[i + 1] += S[2] + S[3]; P[i + 2] += S[4] + S[5];
    if (N) { const a = N[i], b = N[i + 1], c = N[i + 2], k = 1.8, X = a - (D[2] * b + D[4] * c) * k, Y = b - (D[0] * a + D[5] * c) * k, Z = c - (D[1] * a + D[3] * b) * k, l = Math.hypot(X, Y, Z) || 1; N[i] = X / l; N[i + 1] = Y / l; N[i + 2] = Z / l; }
  }
}
export function uneven(g: THREE.BufferGeometry): THREE.BufferGeometry {
  if (FEW.on) return g; const pos = g.attributes.position.array as Float32Array, nor = g.attributes.normal?.array as Float32Array | undefined, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i++) { const k = i % 3; if (pos[i] < lo[k]) lo[k] = pos[i]; if (pos[i] > hi[k]) hi[k] = pos[i]; }
  const first = lo.map((v, ax) => cellOf(v, ax) + 1), near = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) < 60; if (!near || first.every((i, ax) => knot(i, ax) >= hi[ax])) { move(pos, nor ?? null); g.boundingBox = null; return g; }
  const names = Object.keys(g.attributes), size = names.map(n => g.attributes[n].itemSize), at: number[] = []; let w = 0; for (const s of size) { at.push(w); w += s; } const ip = at[names.indexOf('position')], n0 = pos.length / 3; let v: number[][] = [];
  for (let i = 0; i < n0; i++) { const q = new Array<number>(w); for (let k = 0; k < names.length; k++) { const a = g.attributes[names[k]].array, s = size[k]; for (let j = 0; j < s; j++) q[at[k] + j] = a[i * s + j]; } v.push(q); }
  for (let ax = 0; ax < 3; ax++) for (let i = first[ax]; knot(i, ax) < hi[ax]; i++) {
    const K = knot(i, ax), j = ip + ax, out: number[][] = [], cut = (a: number[], b: number[]) => { const t = (K - a[j]) / (b[j] - a[j]), q = a.map((x, k) => x + (b[k] - x) * t); q[j] = K; return q; }, side3 = (p: number[]) => p[j] > K + 1e-3 ? 1 : p[j] < K - 1e-3 ? -1 : 0;
    for (let t = 0; t < v.length; t += 3) { const s0 = side3(v[t]), s1 = side3(v[t + 1]), s2 = side3(v[t + 2]); if (Math.max(s0, s1, s2) < 1 || Math.min(s0, s1, s2) > -1) { out.push(v[t], v[t + 1], v[t + 2]); continue; } const q = [v[t], v[t + 1], v[t + 2]], s = [s0, s1, s2];
      for (const side of [1, -1]) { const r: number[][] = []; for (let e = 0; e < 3; e++) { const f = (e + 1) % 3; if (s[e] !== -side) r.push(q[e]); if (s[e] * s[f] < 0) r.push(cut(q[e], q[f])); } for (let k = 1; k < r.length - 1; k++) out.push(r[0], r[k], r[k + 1]); } }
    v = out;
  }
  const r = new THREE.BufferGeometry(); names.forEach((n, k) => { const s = size[k], a = new Float32Array(v.length * s); for (let i = 0; i < v.length; i++) for (let j = 0; j < s; j++) a[i * s + j] = v[i][at[k] + j]; r.setAttribute(n, new THREE.BufferAttribute(a, s)); });
  move(r.attributes.position.array as Float32Array, (r.attributes.normal?.array as Float32Array | undefined) ?? null); return r;
}
