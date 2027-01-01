// Sculpts the characters from signed distance fields and writes skinned meshes the game loads.
// Run: npm run models
import { writeFileSync } from 'node:fs'; import { deflateSync } from 'node:zlib';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { BONES, BI, DIM as DIMS, type V3 } from '../src/view/rig';

type Col = [number, number, number];
const hex = (h: string): Col => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
interface Prim { d: (p: V3) => number; bone: number; k: number; dig?: boolean }
interface Group { raw?: (out: Out) => void; part?: number; uv?: (p: V3) => [number, number]; fine?: boolean; prims: Prim[]; res: number; lo: V3; hi: V3; paint: (p: V3, n: V3) => { c: Col; e?: number; g?: number }; cut?: (p: V3) => number; weights?: (p: V3) => [number, number][] | null; warp?: (p: V3) => number }
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

const cone = (bone: string, a: V3, b: V3, r1: number, r2: number, k = 0.03): Prim => {
  const ba = sub(b, a), l2 = dot(ba, ba);
  return { bone: BI[bone], k, d: p => { const pa = sub(p, a), h = cl(dot(pa, ba) / l2); return len([pa[0] - ba[0] * h, pa[1] - ba[1] * h, pa[2] - ba[2] * h]) - (r1 + (r2 - r1) * h); } };
};
const ell = (bone: string, c: V3, r: V3, k = 0.03): Prim => ({ bone: BI[bone], k, d: p => { const q = sub(p, c); const a = len([q[0] / r[0], q[1] / r[1], q[2] / r[2]]), b = len([q[0] / r[0] ** 2, q[1] / r[1] ** 2, q[2] / r[2] ** 2]); return b < 1e-9 ? -Math.min(...r) : a * (a - 1) / b; } });
const box = (bone: string, c: V3, h: V3, r = 0.01, k = 0.01): Prim => ({ bone: BI[bone], k, d: p => { const q: V3 = [Math.abs(p[0] - c[0]) - h[0] + r, Math.abs(p[1] - c[1]) - h[1] + r, Math.abs(p[2] - c[2]) - h[2] + r]; return len([Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)]) + Math.min(Math.max(...q), 0) - r; } });
const B = (n: string) => BONES[BI[n]];
const along = (n: string, t: number, o: V3 = [0, 0, 0]): V3 => { const m = mix(B(n).a, B(n).b, t); return [m[0] + o[0], m[1] + o[1], m[2] + o[2]]; };

function field(g: Group, p: V3) {
  let d = 1e9;
  for (const q of g.prims) { const e = q.d(p), k = q.k; if (d > 1e8) { d = e; continue; } if (q.dig) { const h = cl(0.5 - 0.5 * (d + e) / k); d = d + (-e - d) * h + k * h * (1 - h); continue; } const h = cl(0.5 + 0.5 * (e - d) / k); d = e + (d - e) * h - k * h * (1 - h); if (h <= 0) d = Math.min(d, e); }
  if (g.warp) d += g.warp(p);
  if (g.cut) d = Math.max(d, g.cut(p));
  return d;
}

interface Out { pos: number[]; nor: number[]; col: number[]; mat: number[]; uv: number[]; bi: number[]; bw: number[]; idx: number[] }
function mesh(g: Group, out: Out) {
  if (g.raw) return g.raw(out);
  g.res *= g.fine ? 1 : g.res > 0.008 ? 1.3 : 1.12;
  const { res, lo, hi } = g, n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / res) + 1), [nx, ny, nz] = n;
  const f = new Float32Array(nx * ny * nz), id = (x: number, y: number, z: number) => x + nx * (y + ny * z);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) f[id(x, y, z)] = field(g, [lo[0] + x * res, lo[1] + y * res, lo[2] + z * res]);
  const vid = new Int32Array(nx * ny * nz).fill(-1), base = out.pos.length / 3; let count = 0;
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    let mask = 0; const v: number[] = [];
    for (let c = 0; c < 8; c++) { const q = f[id(x + (c & 1), y + ((c >> 1) & 1), z + (c >> 2))]; v.push(q); if (q < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (let c = 0; c < 8; c++) for (const ax of [1, 2, 4]) { if (c & ax) continue; const d = c | ax; if ((v[c] < 0) === (v[d] < 0)) continue; const t = v[c] / (v[c] - v[d]); sx += (c & 1) + (ax === 1 ? t : 0); sy += ((c >> 1) & 1) + (ax === 2 ? t : 0); sz += (c >> 2) + (ax === 4 ? t : 0); m++; }
    let p: V3 = [lo[0] + (x + sx / m) * res, lo[1] + (y + sy / m) * res, lo[2] + (z + sz / m) * res];
    const e = res * 0.4, gr = (q: V3): V3 => { const g3: V3 = [field(g, [q[0] + e, q[1], q[2]]) - field(g, [q[0] - e, q[1], q[2]]), field(g, [q[0], q[1] + e, q[2]]) - field(g, [q[0], q[1] - e, q[2]]), field(g, [q[0], q[1], q[2] + e]) - field(g, [q[0], q[1], q[2] - e])]; const l = len(g3); if (l < 1e-7) return [0, 1, 0]; return [g3[0] / l, g3[1] / l, g3[2] / l]; };
    const nn = gr(p);
    vid[id(x, y, z)] = count++;
    out.pos.push(...p); out.nor.push(...nn);
    const c = g.paint(p, nn); out.col.push(...c.c); out.mat.push(Math.round((c.e ?? 0) * 255), Math.round((c.g ?? 0) * 255), 0, (g.part ?? 0) * 40); const uv = g.uv?.(p) ?? [0, 0]; out.uv.push(Math.round(cl(uv[0]) * 255), Math.round(cl(uv[1]) * 255));
    let w = g.weights?.(p);
    if (!w) {
      const acc = new Map<number, number>(); const ds = g.prims.map(q => q.dig ? 9 : q.d(p)), dm = Math.min(...ds);
      ds.forEach((d, i) => { const q = Math.exp(-(d - dm) / 0.016); const b = g.prims[i].bone; acc.set(b, Math.max(acc.get(b) ?? 0, q)); });
      w = [...acc];
    }
    w = w.sort((a, b) => b[1] - a[1]).slice(0, 4); const tot = w.reduce((a, b) => a + b[1], 0);
    for (let i = 0; i < 4; i++) { out.bi.push(w[i]?.[0] ?? 0); out.bw.push(Math.round((w[i] ? w[i][1] / tot : 0) * 255)); }
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; const q = [a, b, c, d].map(i => i + base); flip ? out.idx.push(q[0], q[2], q[1], q[0], q[3], q[2]) : out.idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const s = f[id(x, y, z)] < 0;
    if (s !== f[id(x + 1, y, z)] < 0) quad(vid[id(x, y - 1, z - 1)], vid[id(x, y, z - 1)], vid[id(x, y, z)], vid[id(x, y - 1, z)], !s);
    if (s !== f[id(x, y + 1, z)] < 0) quad(vid[id(x - 1, y, z - 1)], vid[id(x - 1, y, z)], vid[id(x, y, z)], vid[id(x, y, z - 1)], !s);
    if (s !== f[id(x, y, z + 1)] < 0) quad(vid[id(x - 1, y - 1, z)], vid[id(x, y - 1, z)], vid[id(x, y, z)], vid[id(x - 1, y, z)], !s);
  }
  return count;
}

const mir = (fn: (s: number, S: 'L' | 'R') => Prim[]) => [...fn(-1, 'L'), ...fn(1, 'R')];
const armBits = (r: number, s: number, S: 'L' | 'R'): Prim[] => { const u = 'up' + S, f = 'fo' + S, k = Math.SQRT1_2; const off = (n: string, t: number, x: number, w: number): V3 => along(n, t, [x, -k * w, -s * k * w]); return [ // w points to the underside of the arm
  cone(u, along(u, 0.02), along(u, 1), 0.05 * r, 0.036 * r, 0.03),
  ell(u, off(u, 0.12, -0.002, -0.022), [0.062 * r, 0.074 * r, 0.062 * r], 0.022), ell(u, off(u, 0.1, 0.036, -0.004), [0.034 * r, 0.06 * r, 0.04 * r], 0.012),
  cone(u, off(u, 0.38, 0.03, 0.002), off(u, 0.76, 0.024, 0.004), 0.034 * r, 0.026 * r, 0.012), cone(u, off(u, 0.3, -0.03, 0.006), off(u, 0.72, -0.024, 0), 0.032 * r, 0.024 * r, 0.012),
  cone(f, along(f, -0.02), along(f, 1), 0.038 * r, 0.027 * r, 0.025), cone(f, off(f, 0.06, 0.018, -0.014), off(f, 0.5, 0.01, -0.004), 0.034 * r, 0.026 * r, 0.014), cone(f, off(f, 0.08, -0.014, 0.012), off(f, 0.46, -0.008, 0.006), 0.032 * r, 0.024 * r, 0.014),
]; };
const fist = (S: 'L' | 'R', r = 1): Prim[] => {
  const o = B('ha' + S).a, s = S === 'L' ? -1 : 1, q = Math.SQRT1_2, h = 'ha' + S;
  const at = (d: number, x: number, w: number): V3 => [o[0] + x * r, o[1] - q * (d + w) * r, o[2] + s * q * (d - w) * r];
  return [cone(h, at(-0.01, 0, 0), at(0.02, 0, 0), 0.028 * r, 0.031 * r, 0.015), cone(h, at(0.03, 0.013, 0.004), at(0.058, 0.017, 0.002), 0.027 * r, 0.023 * r, 0.02), cone(h, at(0.03, -0.013, 0.004), at(0.054, -0.017, 0.002), 0.027 * r, 0.022 * r, 0.02),
    ...[0.0345, 0.0118, -0.0108, -0.0318].flatMap((x, i) => { const e = [0, 0.004, 0.001, -0.005][i], R = [0.0122, 0.0126, 0.012, 0.0108][i] * r; return [cone(h, at(0.035, x * 0.75, -0.012), at(0.07 + e, x, -0.016), R * 0.75, R * 1.08, 0.006), cone(h, at(0.07 + e, x, -0.016), at(0.086 + e, x, 0.014), R * 1.05, R, 0.002), cone(h, at(0.086 + e, x, 0.014), at(0.052, x * 0.95, 0.034), R, R * 0.92, 0.002)]; }),
    cone(h, at(0.008, 0.03, 0.012), at(0.044, 0.046, 0.024), 0.017 * r, 0.0145 * r, 0.01), cone(h, at(0.044, 0.046, 0.024), at(0.07, 0.018, 0.04), 0.0142 * r, 0.0118 * r, 0.003)];
};

const GREEN = hex('#2f9a68'), DGREEN = hex('#1c6b49'), BLACK = hex('#121319'), COAL = hex('#2a2d38'), SKIN = hex('#dcac95'), SKIN2 = hex('#c79a82');
const HAIR = hex('#262b38'), WRAP = hex('#cdc8bc'), TROU = hex('#23252f'), GOLD = hex('#c9a24a');

/** coat skirt: a folded, flared shell weighted to the cloth bones by angle and height */
function skirt(yTop: number, yBot: number, r0: V3, r1: V3): Prim {
  return { bone: 0, k: 0.001, d: p => {
    const t = cl((yTop - p[1]) / (yTop - yBot), 0, 1), a = Math.atan2(p[2], p[0]);
    const rx = r0[0] + (r1[0] - r0[0]) * t, rz = r0[2] + (r1[2] - r0[2]) * t, fold = 0.019 * Math.sqrt(t) * Math.sin(a * 9 + 0.6) + 0.007 * t * Math.sin(a * 17);
    const cx = -0.02 * t, l = Math.hypot((p[0] - cx) / rx, p[2] / rz), d = Math.abs((l - 1) * Math.min(rx, rz) - fold) - 0.0105;
    return Math.max(d * 0.8, p[1] - yTop, yBot + 0.03 * Math.sin(a * 5) - p[1]);
  } };
}
const clothW = (p: V3): [number, number][] => {
  const a = Math.atan2(p[2], p[0]); // 0 = front, +-pi = back
  const back = Math.max(0, -Math.cos(a)) ** 1.2, side = Math.sin(a), L = Math.max(0, -side), R = Math.max(0, side), front = Math.max(0, Math.cos(a));
  const y = p[1], h = cl((0.98 - y) / 0.1), lo = cl((0.72 - y) / 0.12), up = 1 - h;
  const w: [number, number][] = [[BI.hips, up + 0.001]];
  const add = (n: string, v: number) => { if (v > 0.01) { w.push([BI[n + '1'], v * h * (1 - lo)]); w.push([BI[n + '2'], v * h * lo]); } };
  add('kB', back); add('kL', L + front * (p[2] < 0 ? 0.8 : 0)); add('kR', R + front * (p[2] >= 0 ? 0.8 : 0));
  return w;
};

function kaouma(): Group[] {
  const front = (p: V3) => cl(p[0] * 20);
  const two = (f: (s: number) => Prim[]) => [...f(-1), ...f(1)];
  const torso: Group = { fine: true, res: 0.0074, lo: [-0.22, 0.96, -0.72], hi: [0.24, 1.6, 0.72], prims: [
    ell('hips', [0, 0.97, 0], [0.098, 0.1, 0.13], 0.05), ell('spine', [-0.002, 1.09, 0], [0.084, 0.13, 0.11], 0.05), ell('chest', [-0.012, 1.29, 0], [0.1, 0.15, 0.152], 0.06), ell('chest', [-0.03, 1.36, 0], [0.085, 0.1, 0.175], 0.05),
    ...two(s => [ell('chest', [0.066, 1.335, s * 0.075], [0.048, 0.058, 0.078], 0.01), ell('chest', [0.052, 1.37, s * 0.1], [0.045, 0.045, 0.07], 0.02),
      ...[1.232, 1.176, 1.12, 1.058].map((y, i) => ell('spine', [0.078 - i * 0.003, y, s * 0.029], [0.0165, i === 3 ? 0.042 : 0.029, 0.031], 0.011)),
      cone('spine', [0.055, 1.19, s * 0.092], [0.062, 1.03, s * 0.075], 0.036, 0.03, 0.012), ...[0, 1, 2].map(i => cone('chest', [0.03, 1.262 - i * 0.034, s * (0.138 - i * 0.007)], [0.068, 1.24 - i * 0.034, s * (0.098 - i * 0.004)], 0.018, 0.012, 0.007)),
      cone('chest', [0.05, 1.432, s * 0.018], [0.02, 1.452, s * 0.15], 0.0115, 0.013, 0.012), cone('neck', [0.045, 1.44, s * 0.012], [-0.03, 1.59, s * 0.053], 0.014, 0.021, 0.014),
      cone('chest', [-0.02, 1.47, s * 0.05], [-0.01, 1.43, s * 0.17], 0.045, 0.045, 0.05), cone('chest', [-0.07, 1.4, s * 0.06], [-0.05, 1.2, s * 0.1], 0.05, 0.04, 0.03)]),
    cone('neck', [-0.014, 1.42, 0], [0.008, 1.585, 0], 0.062, 0.054, 0.035), ...mir((s, S) => armBits(1.14, s, S)),
  ], cut: p => Math.abs(p[2]) < 0.2 ? 0.985 - p[1] : -1, paint: () => ({ c: SKIN }) };
  const wraps: Group = { part: 3, fine: true, res: 0.008, lo: [-0.09, 0.86, -0.72], hi: [0.1, 1.24, 0.72], prims: mir((s, S) => [cone('fo' + S, along('fo' + S, 0.3), along('fo' + S, 1.02), 0.058, 0.041, 0.01)]),
    paint: p => { return { c: Math.abs(p[2]) - p[1] > -0.41 ? BLACK : WRAP }; } };
  const hands: Group = { fine: true, res: 0.0046, lo: [-0.08, 0.82, -0.78], hi: [0.1, 1.06, 0.78], prims: mir((_s, S) => fist(S, 1.2)), paint: () => ({ c: SKIN }) };
  // the head is sculpted twice, mouth shut and mouth open; the game shows whichever fits
  const face = (open: boolean): Group[] => {
    const part = open ? 6 : 5, o = open ? 1 : 0, jw = (y: number) => y - o * 0.021, jx = -o * 0.006;
    const dig = (c: V3, r: V3, k: number): Prim => ({ ...ell('head', c, r, k), dig: true }), arc = (pts: V3[], r: number[], k: number) => pts.slice(1).map((b, i) => cone('head', pts[i], b, r[i], r[i + 1], k));
    const skull: Group = { part, fine: true, res: 0.003, lo: [-0.13, 1.5, -0.112], hi: [0.135, 1.8, 0.112], prims: [
      ell('head', [-0.012, 1.722, 0], [0.098, 0.09, 0.079], 0.03), ell('head', [0.022, 1.672, 0], [0.064, 0.064, 0.058], 0.03),
      ell('head', [0.05, jw(1.628), 0], [0.0385, 0.037, 0.034], 0.024), ell('head', [0.072, jw(1.607), 0], [0.0165, 0.013, 0.02], 0.012), ell('head', [0.078 + o * 0.0035, 1.644 + o * 0.002, 0], [0.0165, 0.013, 0.018 + o * 0.006], 0.012), // muzzle
      ...two(s => [cone('head', [-0.02, 1.66, s * 0.0595], [-0.01, jw(1.625) + o * 0.008, s * 0.05], 0.013, 0.0125, 0.024), cone('head', [-0.01, jw(1.625) + o * 0.008, s * 0.05], [0.057 + jx, jw(1.59), s * 0.015], 0.0125, 0.012, 0.016), // jaw corner to chin
        ell('head', [0.026, jw(1.626), s * 0.034], [0.034, 0.034, 0.018], 0.026), // one clean plane from cheek to jaw
        cone('head', [0.058, 1.668, s * 0.043], [0.004, 1.682, s * 0.069], 0.013, 0.0095, 0.018), // cheekbone
        cone('head', [0.0865, 1.7045, s * 0.011], [0.0835, 1.7105, s * 0.036], 0.0098, 0.0108, 0.008), cone('head', [0.0835, 1.7105, s * 0.036], [0.056, 1.713, s * 0.062], 0.0108, 0.0085, 0.008)]), // low, straight brow
      ell('head', [0.071 + jx, jw(1.5915), 0], [0.0195, 0.0165, 0.0215], 0.012), ell('head', [0.042, jw(1.602), 0], [0.035, 0.024, 0.038], 0.02), // chin
      ...two(s => [dig([0.097, 1.6908, s * 0.036], [0.0215, 0.0112, 0.0245], 0.011)]), // sockets
      ...arc([[0.0835, 1.7045, 0], [0.0975, 1.6865, 0], [0.112, 1.662, 0]], [0.0074, 0.0072, 0.0078], 0.0055), ell('head', [0.107, 1.6575, 0], [0.0105, 0.0075, 0.0092], 0.005), // straight nose
      ...two(s => [ell('head', [0.0955, 1.6548, s * 0.0102], [0.0115, 0.0072, 0.006], 0.005), dig([0.104, 1.6498, s * 0.0058], [0.0068, 0.003, 0.0034], 0.002)]),
      ...two(s => { const w = open ? 0.031 : 0.0215; return [ // full lips, at rest
        ...arc([[0.0935, 1.6315, 0], [0.0905, 1.6325, s * (0.0095 + o * 0.006)], [0.077 - o * 0.006, 1.6268 + o * 0.0035, s * w]], [0.0036, 0.0036, 0.002], 0.006), ...arc([[0.0918 + jx, jw(1.6185), 0], [0.088 + jx, jw(1.6195), s * 0.011], [0.077 - o * 0.006, 1.6245 + o * 0.002, s * w]], [0.0052, 0.0047, 0.0022], 0.006)]; }),
      ...(open ? [dig([0.09, 1.6225, 0], [0.036, 0.0092, 0.0285], 0.003), dig([0.09, 1.613, 0], [0.036, 0.0148, 0.0195], 0.006), ...two(s => [cone('head', [0.0905, 1.655, s * 0.0215], [0.071, 1.635, s * 0.0385], 0.0085, 0.011, 0.012)])] : [dig([0.099, 1.6255, 0], [0.011, 0.0009, 0.021], 0.0015)]),
      ...two(s => { const e = (x: number, y: number, d: number): V3 => [-0.018 + x, 1.68 + y, s * (0.0735 + d)]; return [ // ear: outer rim, inner fold, bowl, lobe
        ell('head', e(-0.002, 0, 0), [0.017, 0.028, 0.006], 0.006), ...arc([e(0.012, 0.006, 0.006), e(0.013, 0.024, 0.008), e(0.0, 0.034, 0.0105), e(-0.016, 0.026, 0.0125), e(-0.019, 0.004, 0.0115), e(-0.01, -0.018, 0.0085), e(0.003, -0.028, 0.006)], [0.0036, 0.004, 0.0044, 0.0046, 0.0042, 0.0042, 0.0065], 0.0025), ...arc([e(0.0, 0.02, 0.009), e(-0.0095, 0.004, 0.0095), e(-0.003, -0.012, 0.0075)], [0.0028, 0.0032, 0.0032], 0.002), ell('head', e(0.0125, -0.004, 0.006), [0.0045, 0.0065, 0.0045], 0.003), dig(e(0.003, 0.0, 0.0125), [0.0085, 0.0105, 0.006], 0.003)]; }),
      cone('neck', [-0.014, 1.5, 0], [-0.01, 1.62, 0], 0.06, 0.053, 0.02),
    ], paint: p => { const hole = open && p[0] > 0.05 && (((p[0] - 0.09) / 0.037) ** 2 + ((p[1] - 1.6225) / 0.0098) ** 2 + (p[2] / 0.0292) ** 2 < 1.02 || ((p[0] - 0.09) / 0.037) ** 2 + ((p[1] - 1.613) / 0.0155) ** 2 + (p[2] / 0.0202) ** 2 < 1.02); return { c: hole ? hex('#3a0d12') : SKIN }; } };
    const balls: Group = { part, fine: true, res: 0.0034, lo: [0.03, 1.66, -0.07], hi: [0.1, 1.73, 0.07], prims: two(s => [ell('head', [0.0605, 1.6925, s * 0.0335], [0.021, 0.0175, 0.0235], 0.0001)]), paint: () => ({ c: hex('#d9d2c4') }) };
    const lids: Group = { part, fine: true, res: 0.0024, lo: [0.03, 1.665, -0.075], hi: [0.105, 1.73, 0.075], prims: two(s => { const h = open ? 0.0016 : 0; return [...arc([[0.078, 1.69, s * 0.0115], [0.0855, 1.6968 + h, s * 0.022], [0.0855, 1.7002 + h, s * 0.036], [0.0735, 1.6995 + h * 0.6, s * 0.049], [0.06, 1.6955, s * 0.0565]], [0.002, 0.0036, 0.0042, 0.0036, 0.0012], 0.0015)]; }), paint: () => ({ c: SKIN }) };
    // two plain, even rows of teeth
    const row = (y: number, x: number, w: number, r: number) => arc([[x - 0.0195, y, -w], [x - 0.004, y, -w * 0.55], [x, y, 0], [x - 0.004, y, w * 0.55], [x - 0.0195, y, w]], [r, r, r, r, r], 0.001);
    const teeth: Group = { part, fine: true, res: 0.0024, lo: [0.04, 1.585, -0.03], hi: [0.1, 1.645, 0.03], prims: [...row(1.6275, 0.0865, 0.0245, 0.0044), ...row(1.6235, 0.0862, 0.024, 0.0036), ...row(1.6015, 0.0785, 0.0165, 0.0042)], paint: () => ({ c: hex('#ddd6c4') }) };
    return open ? [skull, balls, lids, teeth] : [skull, balls, lids];
  };
  // hair: tapered blades grown off the scalp. They leave the hairline, lift, then sweep back in overlapping layers
  const SC: V3 = [-0.015, 1.722, 0], SR: V3 = [0.101, 0.092, 0.082];
  let sr = 29; const rr = () => (sr = (sr * 16807) % 2147483647) / 2147483647, jit = (k: number) => (rr() - 0.5) * 2 * k;
  const unit = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const out3 = (p: V3) => unit([(p[0] - SC[0]) / SR[0] ** 2, (p[1] - SC[1]) / SR[1] ** 2, (p[2] - SC[2]) / SR[2] ** 2]);
  interface Blade { pts: V3[]; w: number; flat: number }
  const blades: Blade[] = [];
  const grow = (root: V3, dir: V3, to: V3, l: number, w: number, o: { turn?: number; lift?: number; flick?: number; flat?: number; clear?: number } = {}) => {
    const N = 9, { turn = 0.3, lift = 0, flick = 0, flat = 0.42, clear = 0.03 } = o; let p = root, d = unit(dir); const pts: V3[] = [p];
    for (let i = 1; i <= N; i++) { const t = i / N, n = out3(p); d = unit(add(add(mix(d, unit(to), turn), n, lift * (1 - t)), n, flick * Math.max(0, t - 0.55))); p = add(p, d, l / N); const q: V3 = [(p[0] - SC[0]) / SR[0], (p[1] - SC[1]) / SR[1], (p[2] - SC[2]) / SR[2]], e = len(q), m = 1 + clear * Math.min(1, t * 2); if (e < m && p[1] > 1.66) p = [SC[0] + (p[0] - SC[0]) * m / e, SC[1] + (p[1] - SC[1]) * m / e, SC[2] + (p[2] - SC[2]) * m / e]; pts.push(p); }
    blades.push({ pts, w, flat });
  };
  // one lock is a wide blade, two narrower ones that split away from it, and now and then a loose strand
  const tuft = (root: V3, dir: V3, to: V3, l: number, w: number, o: Parameters<typeof grow>[5] = {}, loose = 0.5) => {
    grow(root, dir, to, l, w, o); const off = (k: number): V3 => [jit(k), jit(k), jit(k)];
    for (let i = 0; i < 2; i++) grow(add(root, off(w * 0.7)), add(dir, off(0.25)), add(to, off(0.32)), l * (0.72 + rr() * 0.42), w * (0.42 + rr() * 0.25), o);
    if (rr() < loose) grow(add(root, off(w * 0.7)), add(dir, off(0.3)), add(to, off(0.4)), l * (0.85 + rr() * 0.3), 0.0018, { ...o, flat: 0.8 });
  };
  const line: [number, number][] = [[0, 0.50], [0.55, 0.52], [0.95, 0.42], [1.25, 0.12], [1.42, -0.12], [1.62, 0.12], [2.0, -0.05], [2.35, -0.55], [3.15, -0.72]]; // hairline height round the head
  const edge = (a: number) => { let i = 0; while (i < line.length - 2 && line[i + 1][0] < a) i++; const [p, q] = [line[i], line[i + 1]]; return p[1] + (q[1] - p[1]) * cl((a - p[0]) / (q[0] - p[0])); };
  const scalp = (a: number, v: number, s: number): V3 => { const e = edge(a) + (1.5 - edge(a)) * v; return [SC[0] + SR[0] * Math.cos(e) * Math.cos(a), SC[1] + SR[1] * Math.sin(e), SC[2] + s * SR[2] * Math.cos(e) * Math.sin(a)]; };
  for (const s of [-1, 1]) for (let r = 0; r < 6; r++) { const v = r / 6.2, n = Math.round(11 - r * 1.3); for (let i = 0; i < n; i++) {
    const a = ((i + 0.3 + rr() * 0.5) / n) * 3.1, p = scalp(a, v + jit(0.035), s), nrm = out3(p), f = cl((1.15 - a) / 0.7), b = cl((a - 1.7) / 0.9), low = 1 - v;
    const wild = rr() < 0.3 ? 1 : 0, to: V3 = [-1 + b * 0.45, -0.12 * f - 0.3 * (1 - f) * low - b * (0.45 + 0.6 * low), s * (0.05 * (1 - b) + 0.03) + 0.34 * f];
    const dir = add(add([-0.6 + b * 0.2, 0.7 * f * low - 0.25 * b, s * 0.05], nrm, 0.15 + 0.45 * f * low), [jit(0.1), jit(0.1), jit(0.14)]);
    tuft(p, dir, to, (0.13 + 0.068 * f + 0.012 * v + 0.03 * b) * (0.85 + rr() * 0.35) * (1 - 0.3 * cl(1 - Math.abs(a - 1.4) * 3) * low), 0.0175 + rr() * 0.006, { turn: 0.34, lift: 0.05 * wild, flick: 0.05 + wild * 0.4, flat: 0.36, clear: 0.09 + 0.08 * v + 0.19 * f * low }, b > 0.3 || low > 0.8 && f < 0.5 ? 0.4 : 0);
  } }
  for (const s of [-1, 1]) for (const [z, l] of [[0.012, 0.115], [0.034, 0.13], [0.054, 0.1]]) tuft([-0.082 + z * 0.4, 1.672, s * z], [-0.6, -0.5, s * 0.2], [-0.5, -1, s * 0.12], l, 0.014, { turn: 0.3, flick: 0.35 });
  // forelocks: a few break loose from the sweep and drop across the far side of his brow
  const drop = (z: number, l: number, w: number, zt: number, x = 0.35) => tuft([0.068, 1.771, z], [0.7, 0.75, zt * 0.5], [x, -1, zt], l, w, { turn: 0.36, clear: 0.02 }, 1);
  drop(-0.004, 0.088, 0.0085, -0.3); drop(-0.02, 0.112, 0.0095, -0.2, 0.18); drop(-0.038, 0.1, 0.0085, -0.1, 0.08); drop(-0.052, 0.09, 0.007, -0.04, 0.04); drop(0.018, 0.074, 0.0065, 0.22, 0.25); drop(0.036, 0.092, 0.0075, 0.2, 0.12); drop(0.05, 0.1, 0.0075, 0.12, 0.05);
  for (const s of [-1, 1]) { tuft([0.022, 1.752, s * 0.068], [0.25, -0.2, s * 0.5], [0.12, -1, s * 0.02], 0.082, 0.008, { turn: 0.4, clear: 0.02 }, 1); tuft([0.004, 1.735, s * 0.074], [-0.1, -0.5, s * 0.4], [-0.1, -1, 0], 0.062, 0.009, { turn: 0.4, clear: 0.02 }); }
  const hair: Group = { part: 2, res: 0.005, lo: [-0.13, 1.6, -0.1], hi: [0.1, 1.84, 0.1], prims: [ell('head', [SC[0] - 0.012, SC[1] + 0.012, 0], [0.092, 0.092, 0.083], 0.02)], paint: () => ({ c: HAIR }), raw: out => {
    const put = (p: V3, n: V3, u: number, t: number, ao: number, ink = 0) => { out.pos.push(...p); out.nor.push(...n); out.col.push(...HAIR); out.mat.push(0, Math.round(cl(ink) * 255), Math.round(ao * 255), 80); out.uv.push(Math.round(u * 255), Math.round(t * 255)); out.bi.push(BI.head, 0, 0, 0); out.bw.push(255, 0, 0, 0); };
    // the scalp underneath, so no skin shows between locks
    { const b = out.pos.length / 3, U = 40, W = 14; for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) { const a = (i / U - 0.5) * 6.2832, s = Math.sign(a) || 1, v = j / W, p = scalp(Math.abs(a), v, s), n = out3(p); put(add(p, n, 0.0035 * cl(v * 6)), n, 0.5, 0.1, 0.5); }
      for (let j = 0; j < W; j++) for (let i = 0; i < U; i++) { const q = b + j * (U + 1) + i; out.idx.push(q, q + U + 1, q + 1, q + 1, q + U + 1, q + U + 2); } }
    blades.forEach((bl, k) => { const { pts, w, flat } = bl, b = out.pos.length / 3, S = 6, N = pts.length - 1, id = ((k * 37) % 100) / 100;
      pts.forEach((p, i) => { const t = i / N, T = unit(sub(pts[Math.min(N, i + 1)], pts[Math.max(0, i - 1)])), n0 = out3(p), n = unit(add(n0, T, -dot(n0, T))), B = cross(T, n), W = w * Math.min(1, 0.08 + t * 3.2) * (1 - t) ** 0.62 * (1 + 0.25 * t) + 0.0002, H = W * flat;
        for (let j = 0; j < S; j++) { const a = j / S * 6.2832, c = Math.cos(a), s = Math.sin(a); put(add(add(p, B, c * W), n, s * H), unit(add(add([0, 0, 0], B, c * flat), n, s)), id * 0.6 + 0.4 * (c * 0.5 + 0.5), t, 0.55 + 0.45 * cl(t * 2.5), W / 0.012); } });
      for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const p = b + i * S + j, q = b + i * S + (j + 1) % S; out.idx.push(p, p + S, q, q, p + S, q + S); } });
  } };
  // cropped jacket, worn open, with a tall split collar and torn half sleeves
  const open = (p: V3) => p[0] > 0 ? 0.062 + cl((p[1] - 1.1) / 0.3) * 0.028 - cl((p[1] - 1.41) / 0.05) * 0.035 - Math.abs(p[2]) : -1;
  const hem = (p: V3) => 1.085 + 0.022 * Math.abs(((Math.atan2(p[2], p[0]) * 2.6) % 1 + 1) % 1 - 0.5) + Math.max(0, p[0]) * 0.25;
  const crest = (p: V3) => { if (p[0] > -0.03) return false; const y = p[1] - 1.29, r = Math.hypot(y, p[2]), a = Math.atan2(y, p[2]); return (r > 0.092 && r < 0.107) || (r < 0.078 && r > 0.018 && Math.sin(a * 3 + r * 70) > 0.3); };
  const slv = (p: V3) => (Math.abs(p[2]) - DIMS.shoulderW) * Math.SQRT1_2 + (DIMS.shoulderY - p[1]) * Math.SQRT1_2; // distance down the arm
  const cuff = (p: V3) => 0.045 + 0.035 * Math.abs(((Math.atan2(p[0], p[1] + Math.abs(p[2]) - 1.61) * 1.6) % 1 + 1) % 1 - 0.5);
  const coat: Group = { part: 1, fine: true, res: 0.0078, lo: [-0.2, 1.04, -0.42], hi: [0.22, 1.6, 0.42], prims: [
    ell('spine', [0, 1.09, 0], [0.118, 0.16, 0.15], 0.05), ell('chest', [-0.004, 1.29, 0], [0.13, 0.16, 0.182], 0.06), ell('chest', [-0.025, 1.38, 0], [0.11, 0.097, 0.208], 0.05),
    ell('chest', [0.05, 1.33, -0.07], [0.08, 0.077, 0.092], 0.03), ell('chest', [0.05, 1.33, 0.07], [0.08, 0.077, 0.092], 0.03),
    cone('chest', [-0.02, 1.468, -0.06], [-0.01, 1.43, -0.17], 0.066, 0.07, 0.04), cone('chest', [-0.02, 1.468, 0.06], [-0.01, 1.43, 0.17], 0.066, 0.07, 0.04),
    ...mir((_s, S) => [ell('up' + S, along('up' + S, 0.05), [0.098, 0.098, 0.098], 0.04)]),
    { bone: BI.neck, k: 0.02, d: p => { const y = cl((p[1] - 1.45) / 0.11), r = 0.074 + 0.03 * y, l = Math.hypot(p[0] + 0.014 + 0.012 * y, p[2]); return Math.max(Math.abs(l - r) - 0.009, 1.42 - p[1], p[1] - 1.575 + (p[0] > 0 ? p[0] * 0.75 : 0)); } },
  ], warp: p => { const a = Math.atan2(p[2], p[0]); return 0.004 * (1 - 2 * Math.abs(Math.sin(p[1] * 22 + a * 2.2 + Math.sin(a * 5) * 0.7))) * cl((1.3 - p[1]) * 7); }, cut: p => Math.max(open(p), hem(p) - p[1], Math.abs(p[2]) > 0.2 ? slv(p) - cuff(p) : -1),
    paint: p => (p[0] > 0 && Math.abs(open(p)) < 0.014) || p[1] < hem(p) + 0.016 || (Math.abs(p[2]) > 0.2 && slv(p) > cuff(p) - 0.018) || p[1] > 1.556 - (p[0] > 0 ? p[0] * 0.75 : 0) ? { c: BLACK } : crest(p) ? { c: GREEN, e: 0.1 } : { c: p[1] > 1.47 && Math.hypot(p[0] + 0.02, p[2]) < 0.088 ? DGREEN : COAL } };
  // two long torn tails hanging from the belt, behind him only
  const tail: Group = { part: 1, fine: true, res: 0.0095, lo: [-0.36, 0.26, -0.36], hi: [0.12, 1.02, 0.36], prims: [skirt(1.0, 0.24, [0.132, 0, 0.162], [0.24, 0, 0.25])], cut: p => { const w = p[2], t = cl((1 - p[1]) / 0.7); return Math.max(p[0] - 0.035 + t * 0.11, 0.004 + t * 0.03 - Math.abs(w), 0.34 + 1.5 * Math.abs(Math.abs(w) - 0.085) - p[1] + 0.02 * Math.sin(w * 90)); },
    weights: clothW, paint: p => { const t = cl((1 - p[1]) / 0.7), w = Math.abs(p[2]), lo = 0.34 + 1.5 * Math.abs(w - 0.085) + 0.02 * Math.sin(p[2] * 90); return p[1] - lo < 0.03 || (w - 0.004 - t * 0.03 < 0.014 && p[1] < 0.93) ? { c: BLACK } : { c: p[0] > -0.02 - t * 0.12 - w * 0.15 ? DGREEN : COAL }; } };
  const legs: Group = { part: 1, fine: true, res: 0.0092, lo: [-0.2, 0.2, -0.24], hi: [0.2, 1.06, 0.24], prims: [ell('hips', [0, 0.95, 0], [0.112, 0.1, 0.14], 0.05), ...mir((s, S) => [cone('th' + S, along('th' + S, 0.05), along('th' + S, 0.9), 0.092, 0.082, 0.03), cone('sh' + S, along('sh' + S, 0.0), along('sh' + S, 0.42), 0.083, 0.088, 0.03), cone('sh' + S, along('sh' + S, 0.42), along('sh' + S, 0.62), 0.088, 0.052, 0.03)])],
    cut: p => p[1] < 0.86 ? 0.009 * cl((0.86 - p[1]) * 20) - Math.abs(p[2]) : -1, warp: p => { // cloth gathers in folds: rings stacked above the ankle, pulls around the knee, long drapes on the thigh
      const z = p[2] - Math.sign(p[2]) * 0.095, a = Math.atan2(z, p[0]), y = p[1], ridge = (v: number) => 1 - 2 * Math.abs(Math.sin(v)) ** 0.7;
      return 0.0085 * ridge(y * 34 + Math.sin(a * 2 + 0.6) * 0.9) * cl((0.44 - y) * 9) + 0.0065 * ridge(y * 26 - a * 1.1 + Math.sin(a * 3) * 0.5) * cl(1 - Math.abs(y - 0.53) * 8) + 0.0055 * ridge(a * 2.5 + y * 11) * cl((y - 0.56) * 6) * cl((0.95 - y) * 8); }, paint: p => { const z = Math.abs(p[2]); const strap = p[2] > 0 && (Math.abs(p[1] - 0.74 - p[0] * 0.25) < 0.012 || Math.abs(p[1] - 0.68 - p[0] * 0.25) < 0.012); return strap ? { c: BLACK } : { c: TROU }; } };
  const shins: Group = { part: 3, fine: true, res: 0.0085, lo: [-0.1, 0.06, -0.18], hi: [0.12, 0.36, 0.18], prims: mir((_s, S) => [cone('sh' + S, along('sh' + S, 0.55), along('sh' + S, 0.98), 0.054, 0.043, 0.01)]), paint: () => ({ c: WRAP }) };
  const feet: Group = { part: 4, fine: true, res: 0.007, lo: [-0.09, -0.01, -0.17], hi: [0.23, 0.14, 0.17], prims: mir((s, S) => { const z = s * 0.095; return [cone('sh' + S, [0, 0.1, z], [-0.005, 0.06, z], 0.046, 0.044, 0.03), cone('ft' + S, [-0.03, 0.042, z], [0.09, 0.04, z], 0.041, 0.042, 0.03), cone('ft' + S, [0.09, 0.038, z], [0.165, 0.032, z], 0.043, 0.03, 0.03)]; }), cut: p => 0.002 - p[1], paint: p => p[1] < 0.018 ? { c: WRAP } : { c: BLACK, g: 0.35 } };
  const sash: Group = { part: 1, fine: true, res: 0.0085, lo: [-0.18, 0.5, -0.2], hi: [0.22, 1.08, 0.21], prims: [
    { bone: BI.hips, k: 0.01, d: p => { const l = Math.hypot(p[0] / 0.136, p[2] / 0.166); return Math.max(Math.abs((l - 1) * 0.14) - 0.014, Math.abs(p[1] - 1.005) - 0.036); } },
    ell('hips', [0.115, 1.0, 0.105], [0.032, 0.034, 0.034], 0.015),
    box('s1', [0.118, 0.88, 0.12], [0.011, 0.12, 0.03], 0.008, 0.02), box('s2', [0.14, 0.66, 0.135], [0.01, 0.12, 0.034], 0.008, 0.02), box('s2', [0.118, 0.72, 0.075], [0.01, 0.1, 0.022], 0.008, 0.01)],
    paint: p => ({ c: p[1] < 0.56 ? GOLD : Math.abs(p[1] - 1.005) < 0.006 && p[1] > 0.95 ? GREEN : DGREEN, e: 0 }) };
  const beads: Group = { part: 4, fine: true, res: 0.006, lo: [-0.12, 1.28, -0.14], hi: [0.17, 1.52, 0.14], prims: Array.from({ length: 19 }, (_, i) => { const a = i / 19 * Math.PI * 2, f = Math.max(0, Math.cos(a)); return ell('chest', [-0.01 + 0.024 * f + Math.cos(a) * (0.088 + 0.047 * f - 0.02 * Math.sin(f * Math.PI)), 1.478 - 0.13 * f ** 1.2, Math.sin(a) * 0.098], i === 0 ? [0.021, 0.021, 0.021] : [0.0165, 0.0165, 0.0165], 0.001); }), paint: p => ({ c: p[0] > 0.1 && Math.abs(p[2]) < 0.02 ? GREEN : hex('#4a3a34'), g: 0.8, e: p[0] > 0.1 && Math.abs(p[2]) < 0.02 ? 0.3 : 0 }) };
  return [torso, wraps, hands, ...face(false), ...face(true), hair, coat, tail, legs, shins, feet, sash, beads];
}

function dummy(): Group[] {
  const ST = hex('#b7a27a'), ST2 = hex('#8c774f'), ROPE = hex('#5e2b30'), WOOD = hex('#6b4a34'), MASK = hex('#efe6d4');
  const straw = (p: V3, ax: number) => { const n = Math.sin(Math.atan2(p[2] * 40, p[0] * 40) * 9 + ax * 7); return n > 0.3 ? ST : n < -0.55 ? ST2 : hex('#a48e66'); };
  const rope = (t: number, f = 7) => { const q = ((t * f) % 1 + 1) % 1; return q < 0.17; };
  const shag = (p: V3) => 0.005 * Math.sin(p[1] * 90 + p[0] * 40) * Math.sin(p[2] * 80 + p[0] * 50);
  const body: Group = { res: 0.0098, lo: [-0.24, 0.82, -0.74], hi: [0.24, 1.6, 0.74], prims: [
    ell('hips', [0, 0.95, 0], [0.13, 0.12, 0.15], 0.05), cone('spine', [0, 1.05, 0], [0, 1.18, 0], 0.115, 0.125, 0.05), ell('chest', [0, 1.31, 0], [0.135, 0.16, 0.185], 0.05), cone('neck', [0, 1.42, 0], [0, 1.56, 0], 0.055, 0.05, 0.03),
    ...mir((s, S) => [cone('up' + S, along('up' + S, 0), along('up' + S, 0.95), 0.07, 0.056, 0.02), cone('fo' + S, along('fo' + S, 0.05), along('fo' + S, 1), 0.056, 0.05, 0.02), cone('ha' + S, along('ha' + S, 0.1), along('ha' + S, 0.75), 0.056, 0.05, 0.02)])],
    warp: shag, paint: p => { const armT = Math.abs(p[2]) > 0.25 ? (Math.abs(p[2]) - p[1]) : p[1]; return { c: rope(armT, Math.abs(p[2]) > 0.25 ? 6 : 6.4) ? ROPE : straw(p, armT * 30) }; } };
  const legs: Group = { res: 0.0098, lo: [-0.2, -0.01, -0.24], hi: [0.24, 1.0, 0.24], prims: mir((_s, S) => [cone('th' + S, along('th' + S, 0), along('th' + S, 0.95), 0.085, 0.066, 0.02), cone('sh' + S, along('sh' + S, 0.05), along('sh' + S, 1), 0.066, 0.055, 0.02), cone('ft' + S, along('ft' + S, 0), along('ft' + S, 0.9), 0.055, 0.045, 0.02)]), warp: shag, cut: p => 0.002 - p[1], paint: p => ({ c: rope(p[1], 6) ? ROPE : straw(p, p[1] * 30) }) };
  const head: Group = { res: 0.006, lo: [-0.15, 1.5, -0.13], hi: [0.16, 1.85, 0.13], prims: [ell('head', [-0.015, 1.69, 0], [0.095, 0.11, 0.09], 0.02)], warp: shag, paint: p => ({ c: straw(p, p[1] * 30) }) };
  const mask: Group = { res: 0.0055, lo: [0.0, 1.55, -0.11], hi: [0.16, 1.83, 0.11], prims: [ell('head', [0.02, 1.69, 0], [0.09, 0.118, 0.088], 0.02), cone('head', [0.1, 1.71, 0], [0.114, 1.675, 0], 0.007, 0.012, 0.014)], cut: p => 0.035 - p[0], paint: () => ({ c: MASK, g: 0.4 }) };
  const hat: Group = { res: 0.008, lo: [-0.3, 1.7, -0.3], hi: [0.3, 1.98, 0.3], prims: [{ bone: BI.head, k: 0.01, d: p => { const r = Math.hypot(p[0] + 0.01, p[2]), y = 1.945 - r * 0.62; return Math.max(Math.abs(p[1] - y) * 0.82 - 0.0085, r - 0.262 - 0.006 * Math.sin(Math.atan2(p[2], p[0]) * 24)); } }], paint: p => { const r = Math.hypot(p[0], p[2]), a = Math.atan2(p[2], p[0]); return { c: r > 0.245 || Math.abs(r - 0.15) < 0.007 ? ROPE : Math.sin(a * 30) > 0 ? hex('#6f6048') : hex('#85745a') }; } };
  const cloth: Group = { res: 0.0098, lo: [-0.2, 1.38, -0.25], hi: [0.2, 1.6, 0.25], prims: [{ bone: BI.chest, k: 0.02, d: p => { const l = Math.hypot(p[0] / 0.105, p[2] / 0.115); return Math.hypot((l - 1) * 0.1, (p[1] - 1.49 + p[0] * 0.18) * 0.8) - 0.03; } }], warp: p => 0.005 * Math.sin(Math.atan2(p[2], p[0]) * 8 + p[1] * 40), paint: () => ({ c: hex('#8e2c33') }) };
  void WOOD;
  return [body, legs, head, mask, hat, cloth];
}

/** a Lost Soul: only the shape of a person is left. One smooth figure, no clothes, no hair, no face, nothing to say who it was */
function soul(): Group[] {
  return [{ part: 0, uv: () => [1, 1], res: 0.011, lo: [-0.2, 0.0, -0.92], hi: [0.22, 1.88, 0.92], prims: [
    ell('hips', [0, 0.98, 0], [0.074, 0.12, 0.096], 0.07), cone('spine', [0, 1.0, 0], [0, 1.2, 0], 0.088, 0.098, 0.08), ell('chest', [-0.004, 1.32, 0], [0.098, 0.16, 0.148], 0.06), cone('chest', [-0.012, 1.42, -0.16], [-0.012, 1.42, 0.16], 0.052, 0.052, 0.06),
    cone('neck', [0, 1.46, 0], [0.02, 1.62, 0], 0.04, 0.036, 0.04), ell('head', [0.026, 1.715, 0], [0.084, 0.118, 0.074], 0.03),
    ...mir((_s, S) => { const f = (x: number, l: number) => cone('ha' + S, along('ha' + S, 0.35, [x, 0, 0]), along('ha' + S, l, [x * 1.7, 0, 0]), 0.0125, 0.005, 0.012); return [cone('up' + S, along('up' + S, 0), along('up' + S, 1), 0.05, 0.036, 0.05), cone('fo' + S, along('fo' + S, 0), along('fo' + S, 1), 0.036, 0.023, 0.03), cone('ha' + S, along('ha' + S, 0), along('ha' + S, 0.5), 0.023, 0.027, 0.02), f(-0.026, 1.25), f(-0.009, 1.5), f(0.009, 1.52), f(0.026, 1.3),
      cone('th' + S, along('th' + S, 0), along('th' + S, 1), 0.056, 0.044, 0.07), cone('sh' + S, along('sh' + S, 0), along('sh' + S, 1), 0.044, 0.018, 0.04)]; })], paint: () => ({ c: hex('#101114') }) }];
}

function build(name: string, groups: Group[], keep = 1) {
  const o: Out = { pos: [], nor: [], col: [], mat: [], uv: [], bi: [], bw: [], idx: [] };
  for (const g of groups) mesh(g, o);
  // soft contact shading: how much of the space just above each point is filled by other parts
  const near = (p: V3, own: number) => { let d = 0.12; for (const g of groups) { if (own > 4 && (g.part ?? 0) > 4 && g.part !== own) continue; let out = 0; for (let i = 0; i < 3; i++) out = Math.max(out, g.lo[i] - p[i], p[i] - g.hi[i]); if (out < d) d = Math.min(d, field(g, p)); } return d; };
  for (let i = 0; i < o.pos.length / 3; i++) { if (o.mat[i * 4 + 3] === 80) continue; let occ = 0; for (const [d, w] of [[0.008, 0.9], [0.02, 0.8], [0.045, 0.6], [0.09, 0.45]]) occ += w * cl((d - near([0, 1, 2].map(k => o.pos[i * 3 + k] + o.nor[i * 3 + k] * d) as V3, Math.round(o.mat[i * 4 + 3] / 40))) / d); o.mat[i * 4 + 2] = Math.round(cl(1 - occ * 0.62) * 255); }
  if (keep < 1) for (let i = 2; i < o.mat.length; i += 4) o.mat[i] = Math.max(165, o.mat[i]); // thin cloth shades itself too much
  if (keep < 1) { // spend triangles only where the shape turns, for figures that appear several at a time
    const [idx] = MeshoptSimplifier.simplify(new Uint32Array(o.idx), new Float32Array(o.pos), 3, Math.floor(o.idx.length * keep / 3) * 3, 0.02), to = new Map<number, number>(), pick = (a: number[], w: number) => [...to.keys()].flatMap(i => a.slice(i * w, i * w + w));
    o.idx = [...idx].map(i => { if (!to.has(i)) to.set(i, to.size); return to.get(i)!; }); o.pos = pick(o.pos, 3); o.nor = pick(o.nor, 3); o.col = pick(o.col, 3); o.mat = pick(o.mat, 4); o.uv = pick(o.uv, 2); o.bi = pick(o.bi, 4); o.bw = pick(o.bw, 4);
  }
  const n = o.pos.length / 3, q = 16000;
  const parts = [new Int16Array(o.pos.map(v => Math.round(v * q))), new Int8Array(o.nor.map(v => Math.round(v * 127))), new Uint8Array(o.col), new Uint8Array(o.mat), new Uint8Array(o.uv), new Uint8Array(o.bi), new Uint8Array(o.bw), new Uint32Array(o.idx)];
  const buf = Buffer.concat(parts.map(a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); const pad = (4 - b.length % 4) % 4; return Buffer.concat([b, Buffer.alloc(pad)]); }));
  const z = deflateSync(buf, { level: 9 }); writeFileSync(`src/view/models/${name}.ts`, `// Generated by tools/build-models.ts\nexport default { n: ${n}, i: ${o.idx.length}, q: ${q}, data: '${z.toString('base64')}' };\n`);
  console.log(name, n, 'verts', o.idx.length / 3, 'tris', (z.length * 1.334 / 1024 | 0) + 'KB');
}
// Kaouma himself is built by tools/char/char.py now; `k` rebuilds the old sculpt for comparison only
if (process.argv[2] === 'k') build('kaouma-old', kaouma());
if (!process.argv[2]) build('dummy', dummy());
if (!process.argv[2] || process.argv[2] === 'soul') void MeshoptSimplifier.ready.then(() => build('soul', soul(), 0.6));
if (!process.argv[2]) build('fist', [{ res: 0.0035, lo: [-0.08, 0.84, 0.5], hi: [0.1, 1.1, 0.76], prims: [...fist('R', 1.12), cone('foR', along('foR', 0.55), along('foR', 1), 0.045, 0.034, 0.02)], paint: () => ({ c: GREEN, e: 1 }) }]);
