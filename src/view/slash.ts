// The slashing part of Agario's Ultimate, seen through his eyes, or through the eyes of whoever he is cutting. His sword follows the finger or
// the mouse. Quick strokes along the glowing lines cut the enemy, any stroke cuts what flies past. The rules are in engine/ride.ts.
import * as THREE from 'three';
import './slash.css';
import { FALL, live, RIDE, slice, type Mark } from '../engine/ride';
import type { Sim } from '../engine/sim';
import { over, NOISE } from './brush';
import type { Pose } from './poser';
import { ASTANCE } from './agario-poses';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), INK = '#0b1230', el = (c: string) => { const e = document.createElement('div'); e.className = c; return e; };
/** metres from his eyes to the enemy, and to the sheet of air his sword tip moves on */ const GAP = 1.95, SHEET = 1.45;
interface Dot { at: THREE.Vector3; t: number; go: boolean }
interface Half { m: THREE.Object3D; v: THREE.Vector3; w: THREE.Vector3; t: number }
/** the storm around them: long torn streaks of white on navy, rushing past, and light where they are heading */
const storm = () => new THREE.ShaderMaterial({ ...over, side: THREE.BackSide, depthWrite: false, uniforms: { time: { value: 0 }, o: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 v;uniform float time,o;${NOISE}void main(){float a=v.x+v.y*.22,d=v.y;float n=ns(vec2(mod(a*40.,40.),d*1.7-time*2.6)),m=ns(vec2(mod(a*150.,150.),d*2.6-time*5.2)),k=ns(vec2(mod(a*9.,9.),d*1.2-time*1.2));float s=n*.45+m*.55;vec3 c=mix(vec3(.004,.008,.040),vec3(.010,.035,.16),smoothstep(.40,.62,k));c=mix(c,vec3(.03,.20,.75),smoothstep(.60,.622,s));c=mix(c,vec3(.35,.90,1.5),smoothstep(.68,.694,s));c=mix(c,vec3(1.5,1.7,1.8),smoothstep(.755,.768,s));c=mix(c,vec3(.55,.85,1.15),pow(smoothstep(.55,1.,d),1.8));gl_FragColor=vec4(c,o);}` });
const paper = (color: string) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.25 });
/** what the storm has torn loose: a paper lantern, a roof plank, a crate */
function thing(kind: number, cut: THREE.Plane[]): THREE.Group {
  const g = new THREE.Group(), add = (geo: THREE.BufferGeometry, c: string, at = V(), glow = 0) => { const m = paper(c); m.clippingPlanes = cut; if (glow) m.emissiveIntensity = glow; const e = new THREE.Mesh(geo, m); e.position.copy(at); g.add(e); const k = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#070a14', side: THREE.BackSide, clippingPlanes: cut })); k.position.copy(at); k.scale.setScalar(1.09); g.add(k); };
  if (kind === 1) { add(new THREE.SphereGeometry(0.13, 14, 10).scale(1, 1.15, 1), '#e8473c', V(), 0.75); for (const y of [-0.15, 0.15]) add(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12), '#1a1c2c', V(0, y, 0)); }
  else if (kind === 2) { add(new THREE.BoxGeometry(0.5, 0.09, 0.05), '#a8713f'); add(new THREE.BoxGeometry(0.07, 0.1, 0.06), '#5a3820', V(0.16, 0, 0)); }
  else { add(new THREE.BoxGeometry(0.24, 0.24, 0.24), '#c08a4e'); for (const y of [-0.1, 0.1]) add(new THREE.BoxGeometry(0.255, 0.035, 0.255), '#6e4526', V(0, y, 0)); }
  return g;
}
export class Slash {
  on = false; /** whose eyes: the one who cuts, or the one being cut */ foe = false; root = new THREE.Group(); /** the finger, in half screen heights from the middle */ private at = { x: 0.35, y: -0.2 }; private down = false; private box = el('slash'); private pic = document.createElement('canvas'); private x = this.pic.getContext('2d')!; private how = el('how'); private left = el('left'); private many = el('many');
  private tip = V(); private aimed = V(); private dots: Dot[] = []; private things = new Map<number, THREE.Group>(); private halves: Half[] = []; private storm = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 1.5, 15, 40, 1, true).rotateZ(-Math.PI / 2), storm()); private seen = new Set<number>(); private flashes: { a: THREE.Vector3; b: THREE.Vector3; t: number; good: boolean }[] = []; private stroke: { a: THREE.Vector3; b: THREE.Vector3; t: number } | null = null; private jolt = V(); private t = 0; private s!: Sim; private cam = { pos: V(), look: V(), fov: 62 }; private chain = 0;
  constructor(game: HTMLElement, private eye: THREE.PerspectiveCamera, private thumbs: boolean, private input: { turned: boolean }, private ui: { swish: (k: number) => void; spark: (at: THREE.Vector3, way: THREE.Vector3, big: boolean) => void }) {
    this.box.hidden = true; this.box.append(this.pic, this.left, this.how, this.many); game.insertBefore(this.box, game.querySelector('#hud')); this.root.add(this.storm); const end = new THREE.Mesh(new THREE.CircleGeometry(3.5, 40).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#c9ebff', side: THREE.DoubleSide })); end.position.x = 7.45; this.storm.add(end); this.storm.renderOrder = -5; this.storm.frustumCulled = false; this.root.visible = false;
    const to = (e: PointerEvent) => { const b = game.getBoundingClientRect(), t = this.input.turned, w = t ? b.height : b.width, h = t ? b.width : b.height, x = t ? e.clientY - b.top : e.clientX - b.left, y = t ? b.right - e.clientX : e.clientY - b.top; this.at = { x: (x - w / 2) / (h / 2), y: -(y - h / 2) / (h / 2) }; };
    let id = -1; this.box.addEventListener('pointerdown', e => { e.preventDefault(); if (id >= 0 && e.pointerType !== 'mouse') return; id = e.pointerId; to(e); this.down = true; this.stroke = null; if (e.pointerType !== 'mouse') this.put(); try { this.box.setPointerCapture(id); } catch { /* already gone */ } });
    this.box.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && e.pointerId !== id) return; for (const q of e.getCoalescedEvents?.() ?? [e]) to(q); this.stroke = null; if (e.pointerType === 'mouse') this.down = true; }); for (const n of ['pointerup', 'pointercancel'] as const) this.box.addEventListener(n, e => { if (e.pointerId === id) { id = -1; if (e.pointerType !== 'mouse') this.down = false; } });
  }
  private dir() { return this.s.p[this.s.ride!.by].face; }
  /** the middle of everything: the enemy's chest */ heart = V();
  /** a place on the enemy, given as he sees it */ private spot(m: { x: number; y: number }, near = 0.3) { const d = this.dir(); return V(this.heart.x - d * near, this.heart.y + m.y * 0.8, this.heart.z + m.x * 0.8 * d); }
  private put() { this.tip.copy(this.under()); this.dots.length = 0; }
  /** where the finger is on the sheet of air */
  private under() { const E = this.eye, o = E.position, r = V(this.at.x / E.aspect, this.at.y, 0.5).unproject(E).sub(o), x = this.heart.x - this.dir() * (GAP - SHEET), k = Math.abs(r.x) > 1e-4 ? (x - o.x) / r.x : 1; return o.clone().addScaledVector(r, Math.max(0.1, Math.min(4, k))); }
  start(s: Sim, foe: boolean) { this.s = s; this.on = true; this.foe = foe; this.t = 0; this.box.hidden = false; this.root.visible = true; this.seen.clear(); this.dots = []; this.flashes = []; this.stroke = null; this.down = false; this.chain = 0; this.jolt.set(0, 0, 0); document.documentElement.classList.add('slashing'); this.how.textContent = foe ? '' : this.thumbs ? 'Swipe along the lines' : 'Swing the mouse along the lines, or use the arrow keys'; this.heart.set(s.p[s.ride!.to].x / 100, 1.62, 0); this.tip.copy(this.heart); this.many.textContent = ''; }
  stop() { if (!this.on) return; this.on = false; this.box.hidden = true; this.root.visible = false; for (const g of this.things.values()) this.root.remove(g); this.things.clear(); for (const h of this.halves) this.root.remove(h.m); this.halves = []; document.documentElement.classList.remove('slashing'); }
  /** a stroke from the keys: through this line, in this direction */
  swing(id: number, a: number) { const m = this.s.ride?.marks.find(q => q.id === id), c = m ? this.spot(m) : this.heart.clone(), d = this.dir(), l = 0.62, v = V(0, Math.sin(a) * l, Math.cos(a) * l * d); c.x = this.heart.x - d * (GAP - SHEET); this.stroke = { a: c.clone().sub(v), b: c.add(v), t: 0 }; }
  /** something was cut, or stopped */
  cut(id: number, power: number, chain: number) {
    const m = this.s.ride?.marks.find(q => q.id === id); if (!m) return; const d = this.dir(), c = this.spot(m, m.thing ? 0.55 : 0.3), last = this.dots.slice(-5), v = m.thing && last.length > 1 ? last.at(-1)!.at.clone().sub(last[0].at).setX(0) : V(0, Math.sin(m.a), Math.cos(m.a) * d); if (v.lengthSq() < 1e-6) v.set(0, 0.5, 1); v.normalize(); this.chain = chain;
    if (m.thing) { const old = this.things.get(id); if (old) { this.root.remove(old); this.things.delete(id); for (const k of [1, -1]) { const n = V(0, -v.z, v.y).multiplyScalar(k), pl = new THREE.Plane(), g = thing(m.thing, [pl]), h = new THREE.Group(); g.quaternion.copy(old.quaternion); h.add(g); h.position.copy(old.position); (h.userData as { n: THREE.Vector3; pl: THREE.Plane }).n = n; h.userData.pl = pl; this.root.add(h); this.halves.push({ m: h, v: n.clone().multiplyScalar(1.1).add(V(d * 0.8, 0.6, 0)), w: V(k * 3.4, 0, 0), t: 0 }); } } }
    else this.jolt.copy(v).multiplyScalar(power > 1 ? 1 : 0.5).setX(d * 0.6);
    const l = m.thing ? 0.75 : power > 1 ? 1.45 : 0.65; if (power > 0) this.ui.spark(c, v, power > 1 && !m.thing); this.flashes.push({ a: c.clone().addScaledVector(v, -l), b: c.clone().addScaledVector(v, l), t: 0, good: power > 1 }); if (chain > 1) { this.many.textContent = `${chain} cuts`; this.many.classList.remove('on'); void this.many.offsetWidth; this.many.classList.add('on'); }
  }
  /** his body while he rides: his eyes stay level, and the sword reaches for the tip */
  pose(head: THREE.Vector3): Pose {
    const d = this.dir(), u = (this.tip.z - this.heart.z) * d, v = this.tip.y - this.heart.y, fast = Math.min(1, this.speed / 7), hx = 0.46 + 0.16 * fast, hy = 1.2 + v * 0.5, hz = 0.2 + u * 0.46, b = V(SHEET + 0.1 - hx + head.x * 0, head.y + 0.02 + v - hy, u - hz).normalize();
    return { ...ASTANCE, yaw: 0.22 - u * 0.35, cy: 0.05 - u * 0.2, cp: 0.05, lean: 0.12, hx: 0, hy: 0.93, rx: hx, ry: hy, rz: hz, re: 0.45, bx: b.x, by: b.y, bz: b.z, lx: 0.02, ly: 1.02, lz: -0.42, le: 0.3, fx: 0.22, fy: 0.3, fz: -0.1, fp: 0.6, gx: -0.4, gy: 0.36, gz: 0.12, gp: 1.2, ny: 0, np: 0.02 };
  }
  /** the enemy, hanging in the wind */
  hang(P: Pose): Pose { const t = this.t, j = this.jolt, w = (k: number, f: number) => Math.sin(t * f + k) * 0.05; return { ...P, spin: 0.2 + w(0, 1.7) + j.y * 0.12, yaw: j.z * 0.3, cy: j.z * 0.35, cp: -0.22 - Math.abs(j.x) * 0.1, lean: -0.1, hx: 0, hy: 0.92, np: -0.12 - j.y * 0.2, ny: j.z * 0.3, lx: 0.14 + w(1, 2.3), ly: 1.32 + w(2, 2.1), lz: -0.52, rx: 0.12 + w(3, 2), ry: 1.22 + w(4, 2.4), rz: 0.54, fx: 0.18, fy: 0.24 + w(5, 2), fz: -0.14, gx: -0.16, gy: 0.34 + w(6, 1.8), gz: 0.16, gp: 0.8 }; }
  private speed = 0;
  /** where he is on the way in: 1 far away, 0 there */ get far() { const k = Math.max(0, 1 - this.t / (RIDE.intro / 60)); return k * k; }
  /** dt: real seconds. head: his eyes, once his body has been put in place */
  update(dt: number, s: Sim) {
    this.s = s; const r = s.ride; if (!r) { this.stop(); return; } this.t = r.t / 60; const d = this.dir(); this.jolt.multiplyScalar(Math.exp(-dt * 7)); const e = this.foe ? -d : d; this.storm.position.set(this.heart.x + e * 2.4, this.heart.y, 0); this.storm.rotation.y = e > 0 ? 0 : Math.PI; const u = this.storm.material.uniforms; u.time.value += dt * (1 + 3 * this.far); u.o.value = Math.min(1, this.t * 5);
    const before = this.tip.clone(); if (this.stroke) { const q = this.stroke; q.t = Math.min(1, q.t + dt * 8); const k = q.t * q.t * (3 - 2 * q.t); this.tip.lerpVectors(q.a, q.b, k); if (q.t >= 1) { this.stroke = null; const p = this.tip.clone().project(this.eye); this.at = { x: p.x * this.eye.aspect, y: p.y }; } } else if (this.down || !this.thumbs) this.tip.copy(this.under());
    const w = this.tip; w.y = Math.max(this.heart.y - 1.1, Math.min(this.heart.y + 1.1, w.y)); w.z = Math.max(-1.7, Math.min(1.7, w.z)); this.speed = dt > 0 ? before.distanceTo(w) / dt : 0; const go = this.speed > 1.6; if (go && !this.dots.at(-1)?.go) this.ui.swish(Math.min(1.6, this.speed / 5)); if (dt > 0) this.dots.push({ at: w.clone(), t: 0, go });
    for (const q of this.dots) q.t += dt; this.dots = this.dots.filter(q => q.t < 0.3); if (go && !this.stroke) this.touch(before, w);
    for (const m of r.marks) if (m.thing && live(m)) { let g = this.things.get(m.id); if (!g) { g = thing(m.thing, []); this.things.set(m.id, g); this.root.add(g); } g.position.copy(this.spot(m, 0.55)); g.rotation.set(m.a + m.t * 0.05, m.t * 0.03, m.a + m.t * 0.04); } else if (m.thing) { const g = this.things.get(m.id); if (g) { this.root.remove(g); this.things.delete(m.id); } }
    for (const h of this.halves) { h.t += dt; h.v.y -= FALL * 3600 * 0.8 * dt; h.m.position.addScaledVector(h.v, dt); h.m.rotateX(h.w.x * dt); h.m.updateMatrixWorld(true); const n = (h.m.userData.n as THREE.Vector3).clone().applyQuaternion(h.m.quaternion); (h.m.userData.pl as THREE.Plane).setFromNormalAndCoplanarPoint(n, h.m.position); } this.halves = this.halves.filter(h => { if (h.t > 0.9) this.root.remove(h.m); return h.t <= 0.9; });
    for (const f of this.flashes) f.t += dt; this.flashes = this.flashes.filter(f => f.t < 0.34); this.left.style.transform = `scaleX(${Math.max(0, 1 - (r.t - RIDE.intro) / (r.len - RIDE.intro))})`; this.how.classList.toggle('gone', r.t > RIDE.intro + 70);
  }
  /** did the stroke run through something? */
  private touch(a: THREE.Vector3, b: THREE.Vector3) {
    const r = this.s.ride!, E = this.eye, on = (p: THREE.Vector3) => { const q = p.clone().project(E); return new THREE.Vector2(q.x * E.aspect, q.y); }, old = this.dots.length > 4 ? this.dots.at(-5)!.at : a, A = on(a), B = on(b), O = on(old), way = B.clone().sub(O); if (way.length() < 0.06) return;
    for (const m of r.marks) { if (!live(m) || m.t < 6) continue; const c = this.spot(m, m.thing ? 0.55 : 0.3), C = on(c), size = on(c.clone().add(V(0, 0.2, 0))).distanceTo(C), l = B.clone().sub(A), k = l.lengthSq() ? Math.max(0, Math.min(1, C.clone().sub(A).dot(l) / l.lengthSq())) : 0; if (A.clone().addScaledVector(l, k).distanceTo(C) > size * (m.thing ? 0.95 : 0.62)) continue;
      const g = on(c.clone().add(V(0, Math.sin(m.a) * 0.1, Math.cos(m.a) * 0.1 * this.dir()))).sub(C), off = Math.abs(way.x * g.y - way.y * g.x) / (way.length() * g.length() || 1); slice(this.s, m.id, off < 0.5); }
  }
  camera(his: THREE.Vector3, theirs: THREE.Vector3) {
    const d = this.dir(), c = this.cam, k = 1 - Math.min(1, this.t / 0.3), lean = (this.tip.z - this.heart.z) * 0.05; if (!this.foe) { c.pos.set(his.x + d * 0.17, his.y + 0.03, his.z); c.look.set(this.heart.x, this.heart.y - 0.03 + (this.tip.y - this.heart.y) * 0.05, this.heart.z + lean); c.fov = 62 + 26 * k; }
    else { c.pos.set(theirs.x - d * 0.2 + this.jolt.x * -0.03, theirs.y + 0.02 - this.jolt.y * 0.05, theirs.z - this.jolt.z * 0.05); c.look.set(his.x, his.y - 0.24, his.z * 0.3); c.fov = 58; } return c;
  }
  /** lines, strokes and sparks, painted over the picture */
  paint(w: number, h: number) {
    const P = this.pic, dpr = Math.min(1.5, devicePixelRatio || 1), X = this.x, r = this.s.ride; if (!r) return; if (P.width !== Math.round(w * dpr) || P.height !== Math.round(h * dpr)) { P.width = Math.round(w * dpr); P.height = Math.round(h * dpr); } X.setTransform(dpr, 0, 0, dpr, 0, 0); X.clearRect(0, 0, w, h); X.lineCap = X.lineJoin = 'round';
    const on = (p: THREE.Vector3): [number, number] => { const q = p.clone().project(this.eye); return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h]; }, d = this.dir();
    const blade = (a: [number, number], b: [number, number], t: number, c: string) => { const nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny) || 1, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; X.fillStyle = c; X.beginPath(); X.moveTo(...a); X.quadraticCurveTo(mx + nx / l * t, my + ny / l * t, ...b); X.quadraticCurveTo(mx - nx / l * t, my - ny / l * t, ...a); X.fill(); };
    for (const m of r.marks as Mark[]) { if (m.thing || !live(m)) continue; const c = this.spot(m), v = V(0, Math.sin(m.a) * 0.36, Math.cos(m.a) * 0.36 * d), u = Math.min(1, m.t / 9), e = 1 - (1 - u) ** 3, a = on(c.clone().addScaledVector(v, -e)), b = on(c.clone().addScaledVector(v, e)), z = h * 0.021, late = m.t / RIDE.life, k = 1 - Math.max(0, late - 0.72) / 0.28; X.globalAlpha = k; blade(a, b, z * 1.55, INK); blade(a, b, z, late > 0.6 ? '#ffb23e' : '#ffd76a'); blade(a, b, z * 0.42, '#fffdf2');
      const C = on(c), R = h * 0.075 * (1.9 - 0.9 * Math.min(1, late * 1.5)); X.lineWidth = h * 0.009; X.strokeStyle = INK; X.beginPath(); X.arc(...C, R, 0, 7); X.stroke(); X.lineWidth = h * 0.004; X.strokeStyle = '#ffe9ae'; X.beginPath(); X.arc(...C, R, 0, 7); X.stroke(); X.globalAlpha = 1; }
    // light on light: a wide blue breath, a cyan body, a white core. No outline
    X.globalCompositeOperation = 'lighter'; const GLOW = [[3.4, 'rgba(20,80,255,.16)'], [2.1, 'rgba(30,130,255,.28)'], [1.15, '#22b4ff'], [0.62, '#ffffff']] as const;
    const path = this.dots.filter(q => q.go).map(q => ({ p: on(q.at), t: q.t })), n = path.length; if (n > 2) for (const [k, c] of GLOW) { const L: [number, number][] = [], R: [number, number][] = []; path.forEach((q, i) => { const e = path[Math.min(n - 1, i + 1)].p, o = path[Math.max(0, i - 1)].p, dx = e[0] - o[0], dy = e[1] - o[1], l = Math.hypot(dx, dy) || 1, u = i / (n - 1), z = h * 0.017 * k * u ** 1.5 * Math.min(1, (1 - u) * 5 + (k > 1.2 ? 0.1 : 0)) * (1 - q.t / 0.3); L.push([q.p[0] - dy / l * z, q.p[1] + dx / l * z]); R.push([q.p[0] + dy / l * z * 0.35, q.p[1] - dx / l * z * 0.35]); }); X.fillStyle = c; X.beginPath(); [...L, ...R.reverse()].forEach((q, i) => i ? X.lineTo(...q) : X.moveTo(...q)); X.fill(); }
    for (const f of this.flashes) { const u = f.t / 0.34, a = on(f.a), b = on(f.b), z = h * (f.good ? 0.030 : 0.013) * (1 - u) ** 2, k = Math.min(1, f.t * 22), B: [number, number] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; for (const [w2, c] of GLOW) blade(a, B, z * w2 + (w2 < 1 ? h * 0.0016 * (1 - u) : 0), c);
      if (f.t > 0.05) for (const e of [-1, 1]) { const o = e * h * (0.012 + 0.075 * u), t = (p: number): [number, number] => [a[0] + (b[0] - a[0]) * p + nx * o, a[1] + (b[1] - a[1]) * p + ny * o]; blade(t(0.12 + 0.2 * u + (e > 0 ? 0.1 : 0)), t(0.9 - 0.25 * u), h * 0.0045 * (1 - u), f.good ? '#ffcf5e' : '#5cc8ff'); } }
    X.globalCompositeOperation = 'source-over';
  }
}
