// Close-up detail for the characters. The models travel small; on a machine that can take it every long triangle is split and bent to the curve its corners already describe,
// so shoulders, folds, hems and locks of hair are round instead of cornered. Nothing extra to download, and slower phones keep the light version.
import * as THREE from 'three';
const all: { g: THREE.BufferGeometry; most: number; base: number; made: boolean }[] = []; let on = true;
/** hands a finished model over. most: how many triangles it may grow to */
export function fine(g: THREE.BufferGeometry, most = 110000) { if (g.userData.fine) return; g.userData.fine = true; const o = { g, most, base: g.index!.count, made: false }; all.push(o); show(o); }
/** the whole cast at once: rounded, or light */
export function detail(yes: boolean) { if (yes === on) return; on = yes; all.forEach(show); }
function show(o: typeof all[number]) { if (on && !o.made) { split(o.g, o.most); o.made = true; } if (o.made) o.g.setDrawRange(on ? o.base : 0, on ? o.g.index!.count - o.base : o.base); }

const LONG = 0.0105;
function split(g: THREE.BufferGeometry, most: number) {
  const names = Object.keys(g.attributes).filter(k => k !== 'aBind'), att = names.map(k => g.getAttribute(k) as THREE.BufferAttribute), n0 = att[0].count, base = g.index!.array as Uint32Array;
  const pos = Array.from((g.getAttribute('position') as THREE.BufferAttribute).array), pairs: number[] = [], M = g.getAttribute('aMat'), part = new Uint8Array(n0); for (let i = 0; i < n0; i++) part[i] = Math.round(M.getW(i) * 255 / 40);
  let tris: number[] = Array.from(base), n = n0; const kind = Array.from(part);
  for (let pass = 0; pass < 2; pass++) {
    // the surface's own normals, once with corners kept apart and once with every point that shares a place joined up
    const N = new Float64Array(n * 3), at = new Map<string, number>(), weld = new Int32Array(n); for (let i = 0; i < n; i++) { const k = `${Math.round(pos[i * 3] * 8000)},${Math.round(pos[i * 3 + 1] * 8000)},${Math.round(pos[i * 3 + 2] * 8000)},${kind[i]}`, w = at.get(k); if (w === undefined) at.set(k, i); weld[i] = w ?? i; }
    const J = new Float64Array(n * 3), sides = new Map<number, number>(), key = (a: number, b: number) => a < b ? a * 4194304 + b : b * 4194304 + a;
    for (let t = 0; t < tris.length; t += 3) { const [a, b, c] = [tris[t], tris[t + 1], tris[t + 2]], A = a * 3, B = b * 3, C = c * 3, ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2], vx = pos[C] - pos[A], vy = pos[C + 1] - pos[A + 1], vz = pos[C + 2] - pos[A + 2], q = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (const i of [a, b, c]) for (let k = 0; k < 3; k++) { N[i * 3 + k] += q[k]; J[weld[i] * 3 + k] += q[k]; } for (const e of [key(a, b), key(b, c), key(c, a)]) sides.set(e, (sides.get(e) ?? 0) + 1); }
    for (const X of [N, J]) for (let i = 0; i < n; i++) { const l = Math.hypot(X[i * 3], X[i * 3 + 1], X[i * 3 + 2]) || 1; X[i * 3] /= l; X[i * 3 + 1] /= l; X[i * 3 + 2] /= l; }
    const cut = LONG * (pass ? 1.25 : 1), mid = new Map<number, number>(), out: number[] = [];
    const half = (a: number, b: number) => {
      const A = a * 3, B = b * 3, d = [pos[B] - pos[A], pos[B + 1] - pos[A + 1], pos[B + 2] - pos[A + 2]], l = Math.hypot(d[0], d[1], d[2]); if (l < cut) return -1; const k = key(a, b), had = mid.get(k); if (had !== undefined) return had;
      const seam = sides.get(k) !== 2, X = seam ? J : N, p = (seam ? weld[a] : a) * 3, r = (seam ? weld[b] : b) * 3; let da = 0, db = 0; for (let i = 0; i < 3; i++) { da += d[i] * X[p + i]; db -= d[i] * X[r + i]; }
      const hard = kind[a] === 4 && seam, o = [0, 1, 2].map(i => hard ? 0 : -(da * X[p + i] + db * X[r + i]) / 8), s = Math.hypot(o[0], o[1], o[2]), f = s > l * 0.13 ? l * 0.13 / s : 1; for (let i = 0; i < 3; i++) pos.push((pos[A + i] + pos[B + i]) / 2 + o[i] * f); pairs.push(a, b); kind.push(kind[a]); mid.set(k, n); return n++;
    };
    for (let t = 0; t < tris.length; t += 3) {
      const [a, b, c] = [tris[t], tris[t + 1], tris[t + 2]], x = half(a, b), y = half(b, c), z = half(c, a), m = (x >= 0 ? 1 : 0) + (y >= 0 ? 1 : 0) + (z >= 0 ? 1 : 0);
      if (m === 3) out.push(a, x, z, x, b, y, z, y, c, x, y, z); else if (!m) out.push(a, b, c);
      else if (m === 1) { if (x >= 0) out.push(a, x, c, x, b, c); else if (y >= 0) out.push(a, b, y, a, y, c); else out.push(a, b, z, z, b, c); }
      else if (x < 0) out.push(c, z, y, z, a, b, z, b, y); else if (y < 0) out.push(a, x, z, x, b, c, x, c, z); else out.push(b, y, x, y, c, a, y, a, x);
    }
    tris = out; if (tris.length / 3 > most * 0.6) break;
  }
  // everything else a point carries is shared out between its two ends
  const iI = names.indexOf('skinIndex'), iW = names.indexOf('skinWeight'), grown = att.map(a => { const T = a.array.constructor as new (n: number) => Float32Array, o = new T(n * a.itemSize); o.set(a.array as Float32Array); return o; });
  names.forEach((k, j) => { if (j === iI || j === iW) return; const o = grown[j], s = att[j].itemSize; if (k === 'position') { o.set(pos); return; } const whole = !(o instanceof Float32Array); for (let i = n0; i < n; i++) { const a = pairs[(i - n0) * 2], b = pairs[(i - n0) * 2 + 1]; for (let c = 0; c < s; c++) { const v = (o[a * s + c] + o[b * s + c]) / 2; o[i * s + c] = whole ? Math.round(v) : v; } if (k === 'normal') { const l = Math.hypot(o[i * 3], o[i * 3 + 1], o[i * 3 + 2]) || 1; for (let c = 0; c < 3; c++) o[i * 3 + c] = Math.round(o[i * 3 + c] / l * 127); } } });
  const I = grown[iI], W = grown[iW]; for (let i = n0; i < n; i++) { const w = new Map<number, number>(); for (const e of [pairs[(i - n0) * 2], pairs[(i - n0) * 2 + 1]]) for (let c = 0; c < 4; c++) if (W[e * 4 + c]) w.set(I[e * 4 + c], (w.get(I[e * 4 + c]) ?? 0) + W[e * 4 + c]); const l = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = l.reduce((a, b) => a + b[1], 0) || 1; let left = 255; for (let c = 3; c >= 0; c--) { const v = c ? Math.round((l[c]?.[1] ?? 0) / sum * 255) : left; left -= v; I[i * 4 + c] = l[c]?.[0] ?? 0; W[i * 4 + c] = v; } }
  g.dispose(); names.forEach((k, j) => g.setAttribute(k, new THREE.BufferAttribute(grown[j], att[j].itemSize, att[j].normalized))); g.setAttribute('aBind', g.getAttribute('position'));
  const ix = new Uint32Array(base.length + tris.length); ix.set(base); ix.set(tris, base.length); g.setIndex(new THREE.BufferAttribute(ix, 1));
}
