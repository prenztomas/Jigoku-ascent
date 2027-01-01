// Keeps hands and forearms out of the body and the clothes. A few hundred points of each fighter's own skin and cloth are followed every frame, and wherever an arm would sink through that surface it is eased back outside: the shoulder stays put, the elbow and the wrist give. Picture only: the fight never reads it.
import { BufferGeometry, Matrix4, Quaternion, Vector3, type Bone, type Skeleton } from 'three';
import { BI, DIM } from './rig';

const { exp, hypot, max, min } = Math, REACH = 0.17, HAND = 0.1, ARMS = new Set(['up', 'fo', 'ha', 'fi', 'sl'].flatMap(n => [BI[n + 'L'], BI[n + 'R']]));
/** where on the arm it is tested: which stretch (0 elbow to wrist, 1 the hand), how far along */
const SPOTS: [number, number][] = [[0, 0.02], [0, 0.35], [0, 0.7], [1, 0], [1, 0.5], [1, 1]];
interface Skin { n: number; at: Float32Array; bones: Uint8Array; w: Float32Array }
const skins = new WeakMap<BufferGeometry, { skin: Skin; thick: number[] }>();
/** one point for every few centimetres of body and clothing, and how thick the arm is at each spot */
function read(g: BufferGeometry) {
  const old = skins.get(g); if (old) return old; const P = g.getAttribute('position'), N = g.getAttribute('normal'), I = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), M = g.getAttribute('aMat'), cell = new Map<string, number>(), pick: number[] = [], thick: number[][] = SPOTS.map(() => []), a = new Vector3(0, 1.435, 0.215), d = new Vector3(0, -Math.SQRT1_2, Math.SQRT1_2);
  for (let i = 0; i < P.count; i++) {
    const mat = Math.round(M.getW(i) * 255 / 40), x = P.getX(i), y = P.getY(i), z = P.getZ(i); let arm = 0, body = 0; for (let k = 0; k < 4; k++) { const b = I.getComponent(i, k), w = W.getComponent(i, k); if (ARMS.has(b)) arm += w; else if (b < 4 || b > 10 && b < 23 || b === BI.clL || b === BI.clR) body += w; }
    if (arm > 0.9 && z > 0 && mat !== 2 && mat !== 4) { const v = new Vector3(x, y, z).sub(a), l = v.dot(d), r = v.addScaledVector(d, -l).length(); SPOTS.forEach(([s, t], k) => { const c = DIM.upper + (s ? DIM.fore + HAND * t : DIM.fore * t); if (Math.abs(l - c) < 0.03) thick[k].push(r); }); }
    if (mat === 2 || mat > 3 || body < 0.85) continue; const nx = N.getX(i), nz = N.getZ(i); if (nx * x + nz * z < 0.25 * hypot(x, z)) continue; // the lining, and the insides of the legs
    const key = `${Math.round(x / 0.05)},${Math.round(y / 0.05)},${Math.round(z / 0.05)}`, was = cell.get(key); if (was === undefined) { cell.set(key, pick.length); pick.push(i); } else if (hypot(x, z) > hypot(P.getX(pick[was]), P.getZ(pick[was]))) pick[was] = i; // the outermost layer counts
  }
  const n = pick.length, skin: Skin = { n, at: new Float32Array(n * 6), bones: new Uint8Array(n * 4), w: new Float32Array(n * 4) };
  pick.forEach((i, k) => { skin.at.set([P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i)], k * 6); let s = 0; for (let j = 0; j < 4; j++) s += W.getComponent(i, j); for (let j = 0; j < 4; j++) { skin.bones[k * 4 + j] = I.getComponent(i, j); skin.w[k * 4 + j] = W.getComponent(i, j) / (s || 1); } });
  const out = { skin, thick: thick.map(t => t.length ? min(0.085, t.sort((x, y) => x - y)[Math.floor(t.length * 0.7)]) : 0.04) }; skins.set(g, out); return out;
}
export class Clear {
  private s: Skin; private thick: number[]; private now: Float32Array; private mats: Matrix4[]; private hems: Vector3[][] = [[], []]; private swept = [new Quaternion(), new Quaternion()]; private give = [0, 1].map(() => [0, 1, 2].map(() => new Vector3()));
  constructor(g: BufferGeometry, private bones: Bone[], private skel: Skeleton, sleeves = false) { if (sleeves) this.hem(g); const r = read(g); this.s = r.skin; this.thick = r.thick; this.now = new Float32Array(this.s.n * 6); this.mats = bones.map(() => new Matrix4()); }
  /** the rim of a wide sleeve, as seen from the elbow */
  private hem(g: BufferGeometry) {
    const P = g.getAttribute('position'), I = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'); ['L', 'R'].forEach((S, s) => { const el = new Vector3(0, DIM.shoulderY - DIM.upper * Math.SQRT1_2, (s ? 1 : -1) * (DIM.shoulderW + DIM.upper * Math.SQRT1_2)), d = new Vector3(0, -Math.SQRT1_2, (s ? 1 : -1) * Math.SQRT1_2), up = new Vector3().crossVectors(new Vector3(1, 0, 0), d), best = new Map<number, [number, Vector3]>();
      for (let i = 0; i < P.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (I.getComponent(i, k) === BI['sl' + S]) w += W.getComponent(i, k); if (w < 0.7) continue; const v = new Vector3().fromBufferAttribute(P, i).sub(el), l = v.dot(d), x = v.x, y = v.dot(up); if (hypot(x, y) < 0.05) continue; const a = Math.round(Math.atan2(y, x) / (Math.PI / 4)) & 7, far = l + hypot(x, y); for (const [key, score] of [[a, far], [a + 8, -Math.abs(l - 0.16) + hypot(x, y)]]) { const was = best.get(key); if (!was || was[0] < score) best.set(key, [score, v]); } }
      this.hems[s] = [...best.values()].map(b => b[1]); });
  }
  private pose() {
    const { n, at, bones, w } = this.s, one = new Vector3(1, 1, 1), X = this.now; this.bones.forEach((b, i) => { if (!ARMS.has(i)) this.mats[i].compose(b.position, b.quaternion, one).multiply(this.skel.boneInverses[i]); });
    for (let i = 0; i < n; i++) { const o = i * 6, x = at[o], y = at[o + 1], z = at[o + 2], a = at[o + 3], b = at[o + 4], c = at[o + 5]; let px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0;
      for (let k = 0; k < 4; k++) { const f = w[i * 4 + k]; if (!f) continue; const e = this.mats[bones[i * 4 + k]].elements; px += f * (e[0] * x + e[4] * y + e[8] * z + e[12]); py += f * (e[1] * x + e[5] * y + e[9] * z + e[13]); pz += f * (e[2] * x + e[6] * y + e[10] * z + e[14]); nx += f * (e[0] * a + e[4] * b + e[8] * c); ny += f * (e[1] * a + e[5] * b + e[9] * c); nz += f * (e[2] * a + e[6] * b + e[10] * c); }
      X[o] = px; X[o + 1] = py; X[o + 2] = pz; X[o + 3] = nx; X[o + 4] = ny; X[o + 5] = nz; }
  }
  /** how far, and which way, a ball at q has to move to be outside. The surface is smoothed over its nearest points, so nothing jumps as he moves */
  private out(q: Vector3, r: number, side: number, to: Vector3): boolean {
    const X = this.now; let sum = 0, gap = 0, nx = 0, ny = 0, nz = 0; for (let o = 0; o < X.length; o += 6) { const x = q.x - X[o], y = q.y - X[o + 1], z = q.z - X[o + 2], d = x * x + y * y + z * z; if (d > REACH * REACH) continue; const e = 1 / (d + 0.0003), w = e * e * e; sum += w; gap += w * (x * X[o + 3] + y * X[o + 4] + z * X[o + 5]); nx += w * X[o + 3]; ny += w * X[o + 4]; nz += w * X[o + 5]; }
    if (!sum) return false; const need = r - gap / sum; if (need <= 0) return false; to.set(nx, ny * 0.5, nz).divideScalar(sum); to.z += side * 0.5 * max(0, min(1, (need - 0.06) / 0.06)); to.normalize().multiplyScalar(min(0.2, need)); return true; // out to his own side rather than through to the other
  }
  /** k: 0 leaves the arms alone. strike: he is hitting something, so an arm that reaches out is held straight to the knuckles */
  step(dt: number, k: number, strike = false) {
    if (k > 0) this.pose(); const push = new Vector3(), q = new Vector3();
    ['L', 'R'].forEach((S, s) => {
      const side = s ? 1 : -1, bs = ['up', 'fo', 'ha'].map(n => this.bones[BI[n + S]]), A = bs[0].position, along = new Vector3(0, -Math.SQRT1_2, side * Math.SQRT1_2), tip0 = along.clone().applyQuaternion(bs[2].quaternion).multiplyScalar(HAND).add(bs[2].position), rest = [bs[1].position.clone(), bs[2].position.clone(), tip0], X = rest.map((v, i) => v.clone().add(this.give[s][i])), len = [rest[0].distanceTo(A), rest[1].distanceTo(rest[0]), HAND];
      const tie = () => { for (let i = 0; i < 3; i++) { const a = i ? X[i - 1] : A, d = X[i].clone().sub(a), l = d.length() || 1, e = (l - len[i]) / l; if (i) { a.addScaledVector(d, e * 0.4); X[i].addScaledVector(d, -e * 0.6); } else X[i].addScaledVector(d, -e); } };
      // the wrist folds only so far. What is left over moves the wrist and the elbow instead of the hand
      const reach = strike ? max(0, min(1, (rest[1].distanceTo(A) / (len[0] + len[1]) - 0.6) / 0.2)) : 0, own = rest[1].clone().sub(rest[0]).angleTo(tip0.clone().sub(rest[1])), most = max(own, 0.5 - 0.44 * reach), f = new Vector3(), h = new Vector3();
      const wrist = (hard: boolean) => { f.copy(X[1]).sub(X[0]).normalize(); h.copy(X[2]).sub(X[1]).normalize(); const a = f.angleTo(h); if (a <= most) return; h.lerpVectors(f, h, most / a).normalize(); if (hard) { X[2].copy(X[1]).addScaledVector(h, HAND); return; } h.multiplyScalar(HAND).add(X[1]).sub(X[2]); X[2].addScaledVector(h, 0.35); X[1].addScaledVector(h, -0.65); };
      const want = rest.map(v => v.clone()); X.forEach((v, i) => v.copy(want[i]));
      if (k > 0) for (let n = 0; n < 8; n++) { let hit = false; SPOTS.forEach(([b, t], j) => { q.copy(X[b]).lerp(X[b + 1], t); if (!this.out(q, this.thick[j] * 0.75, side, push)) return; hit = true; X[b].addScaledVector(push, (1 - t) * 0.8); X[b + 1].addScaledVector(push, max(0.25, t) * 0.8); }); if (!hit) break; wrist(false); tie(); }
      // it goes out at once and comes back slowly, so an arm slides round the body instead of flickering against it
      const G = this.give[s]; X.forEach((v, i) => { const d = v.sub(rest[i]).multiplyScalar(k), more = d.lengthSq() > G[i].lengthSq(); G[i].lerp(d, dt > 0 ? 1 - exp(-dt * (more ? 45 : 14)) : 0); v.copy(rest[i]).add(G[i]); });
      if (G.every(g => g.lengthSq() < 1e-8)) return; for (let i = 0; i < 3; i++) { const a = i ? X[i - 1] : A; X[i].sub(a).setLength(len[i]).add(a); } wrist(true);
      const from = [A, rest[0], rest[1]], to = [A, X[0], X[1]], w = new Quaternion(); rest.forEach((e, i) => { w.setFromUnitVectors(e.clone().sub(from[i]).normalize(), X[i].clone().sub(to[i]).normalize()); bs[i].quaternion.premultiply(w); }); bs[1].position.copy(X[0]); bs[2].position.copy(X[1]);
    });
    // a wide sleeve gives way before the arm does: it swings about the elbow until its rim hangs outside the gown
    ['L', 'R'].forEach((S, s) => { const f = this.bones[BI['fo' + S]], b = this.bones[BI['sl' + S]], rim = this.hems[s], turn = new Quaternion(), w = new Quaternion(), ax = new Vector3(), none = new Quaternion(); b.position.copy(f.position); b.quaternion.copy(f.quaternion); if (!rim.length) return;
      if (k > 0) for (let n = 0; n < 5; n++) { let hit = false; for (const h of rim) { q.copy(h).applyQuaternion(f.quaternion).applyQuaternion(turn); const l = q.lengthSq(); ax.copy(q); q.add(f.position); if (!this.out(q, 0.008, s ? 1 : -1, push)) continue; hit = true; ax.cross(push); const a = ax.length() / l; if (a > 1e-4) turn.premultiply(w.setFromAxisAngle(ax.normalize(), min(0.3, a * 0.7))); } if (!hit) break; }
      const a = turn.angleTo(none); const f1 = this.bones[BI['up' + S]].position.distanceTo(this.bones[BI['ha' + S]].position) / (DIM.upper + DIM.fore), cap = 0.42 - 0.3 * max(0, min(1, (f1 - 0.6) / 0.25)); /* on an arm that reaches out it stays on the arm */ if (a > cap) turn.slerp(none, 1 - cap / a); this.swept[s].slerp(turn, dt > 0 ? 1 - exp(-dt * (a > this.swept[s].angleTo(none) ? 26 : 14)) : 0); { const l = this.swept[s].angleTo(none); if (l > cap) this.swept[s].slerp(none, 1 - cap / l); } b.quaternion.premultiply(this.swept[s]); });
  }
}
/** joints the models were not built with: toes, collarbones and, on an open hand, fingers. Their skin is taken from the bone next to them, once for each model */
export function joints(g: BufferGeometry, open: boolean, sleeves = false) {
  if (g.userData.joints) return; g.userData.joints = true; const P = g.getAttribute('position'), I = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), M = g.getAttribute('aMat'), ease = (x: number, a: number, b: number) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const move = (i: number, from: number, to: number, part: number) => { if (part <= 0.01) return; let k = -1, f = -1; for (let j = 0; j < 4; j++) { if (W.getComponent(i, j) <= 0.002) { if (f < 0) f = j; } else if (I.getComponent(i, j) === from) k = j; } if (k < 0) return; const w = W.getComponent(i, k); if (f < 0) { if (part > 0.5) I.setComponent(i, k, to); return; } W.setComponent(i, k, w * (1 - part)); I.setComponent(i, f, to); W.setComponent(i, f, w * part); };
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), S = z < 0 ? 'L' : 'R', az = Math.abs(z); move(i, BI['ft' + S], BI['to' + S], ease(x, 0.085, 0.125)); if (y > 1.28 && y < 1.56 && x > -0.175) move(i, BI.chest, BI['cl' + S], ease(az, 0.05, 0.16) * ease(y, 1.3, 1.41) * 0.85); if (open) { const l = ((az - DIM.shoulderW) + (DIM.shoulderY - y)) * Math.SQRT1_2 - DIM.upper - DIM.fore; const cloth = sleeves && Math.round(M.getW(i) * 255 / 40) === 1; if (cloth) for (const n of ['fo', 'ha']) move(i, BI[n + S], BI['sl' + S], ease(l + DIM.fore, 0.02, 0.12)); else move(i, BI['ha' + S], BI['fi' + S], ease(l, 0.07, 0.11)); } }
  I.needsUpdate = W.needsUpdate = true;
}
