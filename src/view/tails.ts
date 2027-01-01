// Pigtails that really swing: a short chain of joints down each one. Every joint wants to keep its angle to the one above it, less and less toward the tip,
// so a turn of the head runs down the hair as a wave and leaves at the end. The air drags on it too, which lays it out behind her when she runs.
import * as THREE from 'three';

const N = 7, STEP = 1 / 240, DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0);
export const TAIL_IN = `uniform vec3 uTailP[${2 * N}],uTailR[${2 * N}];uniform vec4 uTailQ[${2 * N}];uniform float uFlow;vec3 tq(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}`;
/** aExA of a pigtail: how far down it is, 1, which lock. `transformed` is moved by the two nearest joints, and each lock ripples a little out of step with the next */
export const TAIL = `{float tt=clamp(aExA.x,0.,1.)*${N - 1}.;int ti=int(min(floor(tt),${N - 2}.)),tj=ti+(aBind.z<0.?0:${N});float tf=smoothstep(0.,1.,tt-float(ti));vec3 a=uTailP[tj]+tq(uTailQ[tj],transformed-uTailR[tj]),b=uTailP[tj+1]+tq(uTailQ[tj+1],transformed-uTailR[tj+1]);transformed=mix(a,b,tf);
  float tw=aExA.x*6.5-uTime*8.5+abs(aExA.z)*6.3;transformed+=vec3(.55*sin(tw),.2*cos(tw*.8),sin(tw+1.1))*uFlow*aExA.x*(.4+.6*aExA.x);}`;

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export class Tails {
  /** all of it relative to the head, at its unscaled size: joints now, joints as modelled, and how far each has turned */
  p = Array.from({ length: 2 * N }, () => new THREE.Vector3()); r: THREE.Vector3[]; q = Array.from({ length: 2 * N }, () => new THREE.Vector4(0, 0, 0, 1)); flow = { value: 0 };
  private x = this.p.map(() => new THREE.Vector3()); private v = this.p.map(() => new THREE.Vector3()); private to = this.p.map(() => new THREE.Vector3()); private from = this.p.map(() => new THREE.Vector3());
  private last = new THREE.Vector3(NaN); private clock = 0; private left = 0; private speed = 0;
  /** tie: where the right pigtail is tied. head: the head joint, both as modelled */
  constructor(tie: THREE.Vector3, private head: THREE.Vector3) {
    this.r = this.p.map((_p, i) => { const s = i < N ? -1 : 1, t = (i % N) / (N - 1); return new THREE.Vector3(tie.x - 0.004 - 0.045 * t, tie.y + 0.06 * Math.sin(Math.PI * t ** 0.55 * 0.75) - 0.31 * t ** 1.55, s * (tie.z + 0.01 + 0.095 * Math.sin(t * 2.3) + 0.012 * t)); });
    this.p.forEach((p, i) => p.copy(this.r[i]));
  }
  /** at, turn, size: the head now. dx, dy: how far she moved over the ground. twist: how far she turned on the spot */
  step(at: THREE.Vector3, turn: THREE.Quaternion, size: number, chest: THREE.Vector3, dx: number, dy: number, twist: number, dt: number, wind: number) {
    const { x, v, r, to, from } = this, a = new THREE.Vector3(), b = new THREE.Vector3(), qa = new THREE.Quaternion(), inv = turn.clone().invert(), was = new THREE.Vector3(), none = new THREE.Quaternion(), ideal = new THREE.Vector3();
    from.forEach((f, i) => f.copy(to[i])); to.forEach((t, i) => t.copy(r[i]).sub(this.head).multiplyScalar(size).applyQuaternion(turn).add(at));
    if (!(a.copy(at).sub(this.last).length() < 0.6)) { x.forEach((p, i) => { p.copy(to[i]); v[i].set(0, 0, 0); from[i].copy(to[i]); }); }
    this.last.copy(at); if (twist) for (const l of [x, v, from]) l.forEach(p => p.applyAxisAngle(UP, -twist));
    this.left = Math.min(this.left + dt, 0.05); const n = Math.floor(this.left / STEP); this.left -= n * STEP;
    if (!n) x.forEach((p, i) => { p.x -= dx; p.y -= dy; if (i % N === 0) p.copy(to[i]); }); // a step too short to work out: just go along
    if (n) { const span = Math.max(dt, n * STEP), skull = b.set(0.012, 0.075, 0).multiplyScalar(size).applyQuaternion(turn).add(at).clone(), R = 0.098 * size, sag = DOWN.clone().sub(DOWN.clone().applyQuaternion(turn)), run = Math.min(4, Math.hypot(dx, dy) / Math.max(dt, 1e-3));
      const balls: [THREE.Vector3, number][] = [[skull, R], [chest, 0.13]], air = new THREE.Vector3(dx, dy, 0).multiplyScalar(-0.35 / span); this.speed = mix(this.speed, run, 1 - Math.exp(-dt * 6));
      for (let k = 1; k <= n; k++) { this.clock += STEP; const c = this.clock;
        for (let i = 0; i < 2 * N; i++) { const j = i % N, t = j / (N - 1), p = x[i]; p.x -= dx / n; p.y -= dy / n;
          if (!j) { p.copy(from[i]).lerp(to[i], k / n); v[i].copy(to[i]).sub(from[i]).multiplyScalar(1 / span); v[i].x += dx / span; v[i].y += dy / span; continue; }
          // where it wants to be: its modelled angle to the joint above, as that one hangs now, and a little of the modelled shape
          const seg = a.copy(to[i]).sub(to[i - 1]), len = seg.length(); if (j > 1) { qa.setFromUnitVectors(b.copy(to[i - 1]).sub(to[i - 2]).normalize(), seg.clone().copy(x[i - 1]).sub(x[i - 2]).normalize()); seg.applyQuaternion(qa.slerp(none, 0.3)); }
          ideal.copy(seg).normalize(); seg.add(x[i - 1]).lerp(to[i], mix(0.6, 0.35, t)); const w = mix(22, 13, t ** 0.7), f = seg.sub(p).multiplyScalar(w * w); f.addScaledVector(sag, 5 * t).addScaledVector(b.copy(v[i]).sub(v[i - 1]), -mix(17, 11, t));
          // (the last term calms whipping) a gust runs down the chain, stronger the faster she moves
          const g = (wind * 0.9 + Math.min(this.speed, 3) * 4) * t, ph = c * 8.5 - j * 0.95 + (i < N ? 0 : 0.7); f.x += g * 0.55 * Math.sin(ph) - wind * 0.5 * t; f.y += g * 0.5 * Math.sin(ph * 0.83 + 1); f.z += g * Math.sin(ph * 1.07 + 2);
          f.addScaledVector(b.copy(v[i]).sub(air), -mix(7, 4.6, t)); v[i].addScaledVector(f, STEP); was.copy(p); p.addScaledVector(v[i], STEP);
          // hair doesn't stretch or fold sharply, and it stays out of her head and shoulders
          b.copy(p).sub(x[i - 1]).normalize(); const bend = Math.acos(Math.min(1, Math.max(-1, b.dot(ideal)))), most = j > 1 ? 0.34 : 0.75; if (bend > most) { qa.setFromUnitVectors(b, ideal); b.applyQuaternion(qa.slerp(none, most / bend)); } b.multiplyScalar(len).add(x[i - 1]); p.copy(b);
          for (const [o, rad] of balls) { const keep = Math.min(rad, to[i].distanceTo(o)); b.copy(p).sub(o); const d = b.length(); if (d < keep && d > 1e-5) p.addScaledVector(b, keep / d - 1); }
          v[i].copy(p).sub(was).divideScalar(STEP);
        } } }
    x.forEach((p, i) => { this.p[i].copy(p).sub(at).applyQuaternion(inv).divideScalar(size).add(this.head); });
    for (let i = 0; i < 2 * N; i++) { const j = i % N, lo = j ? i - 1 : i, hi = j < N - 1 ? i + 1 : i; qa.setFromUnitVectors(a.copy(this.r[hi]).sub(this.r[lo]).normalize(), b.copy(this.p[hi]).sub(this.p[lo]).normalize()); if (!j) qa.slerp(none, 0.6); this.q[i].set(qa.x, qa.y, qa.z, qa.w); }
    this.flow.value = 0.004 + wind * 0.004 + Math.min(this.speed, 3) * 0.009;
  }
}
