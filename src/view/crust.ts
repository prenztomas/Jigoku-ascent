// What stands out of a wall and lies on the ground: stones that sit proud of the others, slabs of plaster that are still holding on, boards nailed over a gap, cobbles pushed up by frost. Real pieces with sides and shadows, a few triangles each.
import * as THREE from 'three';
import { M as SKINS, type Skin } from './surface';

export interface Spot { key: string; at: THREE.Vector3; x: THREE.Vector3; y: THREE.Vector3; n: THREE.Vector3; skin: Skin; color: THREE.Color }
/** which walls get what: how many to the square metre, how wide, how far they stand out */
const KIND: Partial<Record<Skin, [many: number, small: number, big: number, out: number, skin: Skin]>> = { rock: [0.8, 0.12, 0.32, 0.055, 'plain'], plaster: [0.34, 0.12, 0.42, 0.020, 'plaster'], plain: [0.30, 0.10, 0.30, 0.026, 'plain'], planks: [0.20, 0.10, 0.17, 0.024, 'beam'] };
/** the upright sides of a box, before it is moved */
export function sides(w: number, h: number, d: number, m: THREE.Matrix4, skin: Skin, color: THREE.Color, key: string, r: (a?: number, b?: number) => number, to: Spot[]) {
  const K = KIND[skin]; if (!K || h < 1.1) return; const turn = new THREE.Matrix3().setFromMatrix4(m), up = new THREE.Vector3(0, 1, 0).applyMatrix3(turn).normalize(); if (up.y < 0.95) return;
  for (const [ax, az, wide, deep] of [[1, 0, d, w], [-1, 0, d, w], [0, 1, w, d], [0, -1, w, d]]) { if (wide < 1.2) continue; let n = wide * h * K[0]; n = Math.min(26, Math.floor(n) + (r() < n % 1 ? 1 : 0)); const N = new THREE.Vector3(ax, 0, az), X = new THREE.Vector3(az, 0, -ax);
    for (let i = 0; i < n; i++) { const u = (r() - 0.5) * (wide - 0.5), v = (r() ** 1.5 - 0.5) * (h - 0.4), at = N.clone().multiplyScalar(deep / 2).addScaledVector(X, u); at.y = v; to.push({ key, at: at.applyMatrix4(m), x: X.clone().applyMatrix3(turn).normalize(), y: up, n: N.clone().applyMatrix3(turn).normalize(), skin, color }); } }
}
/** one flat, broken piece: k corners, thinner at the rim */
function piece(k: number, w: number, h: number, out: number, r: (a?: number, b?: number) => number, board: boolean): [number, number, number][] {
  const rim: [number, number][] = board ? [[-w, -h * r(1.05, 0.95)], [w * r(1.05, 0.9), -h], [w, h * r(1.05, 0.9)], [-w * r(1.02, 0.9), h]] : Array.from({ length: k }, (_, i) => { const a = (i + r(0.35, -0.35)) / k * 6.283, q = r(1, 0.68); return [Math.cos(a) * w * q, Math.sin(a) * h * q]; }), n = rim.length, t = board ? 0.96 : r(0.84, 0.62), p: [number, number, number][] = [], lift = rim.map(() => out * r(1.15, 0.7)), top = rim.map(([x, y], i): [number, number, number] => [x * t, y * t, lift[i]]), low = rim.map(([x, y]): [number, number, number] => [x, y, -0.03]);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; p.push(low[i], low[j], top[j], low[i], top[j], top[i]); } for (let i = 1; i < n - 1; i++) p.push(top[0], top[i], top[i + 1]); return p;
}
export function chip(s: Spot, r: (a?: number, b?: number) => number, lying?: [w: number, h: number, out: number, skin: Skin]): THREE.BufferGeometry {
  const K = KIND[s.skin], board = !lying && s.skin === 'planks', w = lying ? lying[0] : r(K![2], K![1]) / 2, h = lying ? lying[1] : board ? r(0.62, 0.3) : w * r(1, 0.6), pts = piece(lying || s.skin === 'plaster' ? 6 : 5, w, h, lying ? lying[2] : K![3], r, board), a = board ? r(0.16, -0.16) : r(6.3), ca = Math.cos(a), sa = Math.sin(a), n = pts.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), S = new Float32Array(n * 3), C = new Float32Array(n * 3), id = SKINS[lying ? lying[3] : K![4]], v = r(1.16, 0.80), o = r(3), q = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3();
  pts.forEach(([x, y, z], i) => { const X = x * ca - y * sa, Y = x * sa + y * ca; q.copy(s.at).addScaledVector(s.x, X).addScaledVector(s.y, Y).addScaledVector(s.n, z).toArray(P, i * 3); S.set([(x + z) * 0.6 + o, (y + z) * 0.6 + o * 1.7, id], i * 3); C.set([s.color.r * v, s.color.g * v, s.color.b * v], i * 3); });
  for (let i = 0; i < n; i += 3) { A.fromArray(P, i * 3); B.fromArray(P, i * 3 + 3).sub(A); D.fromArray(P, i * 3 + 6).sub(A); B.cross(D).normalize(); for (let j = 0; j < 3; j++) B.toArray(N, (i + j) * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('st', new THREE.BufferAttribute(S, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
}
