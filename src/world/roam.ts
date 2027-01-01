// Walking about between the fights: any direction, with a camera on a leash behind him that the player can turn. It knows nothing about the duel. The game asks it where he is, and puts the camera where it says.
import { MathUtils, Vector3 } from 'three';
import type { Land } from './land';
export interface Room { x: [number, number]; z: [number, number]; /** round things he walks around, in metres */ solid: [x: number, z: number, r: number][]; /** how far past the two ends the camera may go */ past?: number; /** C2: hills, stairs, roofs and walls. Without it the ground is flat */ land?: Land }
export interface Stick { x: number; y: number }
const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), { clamp, lerp } = MathUtils;
export const WALK = 1.45, RUN = 3.9, SPRINT = 5.6;
export class Roam {
  room: Room = { x: [-12, 12], z: [-1, 5], solid: [] }; x = 0; z = 0; private px = 0; private pz = 0;
  /** where he faces, and where the camera looks. 0 is along the platform, and it grows to the left */ yaw = 0; look = 0; pitch = 0.16;
  speed = 0; /** what his legs show: his speed, or less when something is in the way */ pace = 0; phase = 0; private was = 0; /** metres in two steps, set by whoever is walking */ stride: (run: number, on: number) => number = () => 1.4;
  /** speeding up or slowing down, and how fast he is turning, both smoothed. His body leans with them */ push = 0; bend = 0; private leash = 3.4; private idle = 9; /** the people and things that are only here now */ extra: Room['solid'] = [];
  // ---- C2: up and down
  /** how high his feet are, the ground under him, and how fast he rises */ y = 0; under = 0; vy = 0; private py = 0; eye = 0; private air = 0; private jam = 0; /** he owns an umbrella, and it is open */ umbrella = false; glide = false; /** no running: a quiet walk */ slow = false; /** sitting in the bath, at a table, dancing: he stays exactly here */ seat: [x: number, y: number, z: number, yaw: number] | null = null; /** sliding down a thread */ slide: { from: Vector3; to: Vector3; t: number } | null = null; private good = new Vector3(); /** things worth a sound, read once by the game */ news: string[] = [];
  /** the jump button: off the ground, and in the air the umbrella opens and shuts */
  jump() { if (this.slide) return; if (this.air < 6) { this.vy = 6.9; this.air = 6; this.y += 0.02; this.news.push('jump'); } else if (this.umbrella) { this.glide = !this.glide; this.news.push(this.glide ? 'open' : 'shut'); } }
  get aloft() { return !!this.room.land && (this.air > 5 || !!this.slide); } get rises() { return this.vy; }
  height(ahead: number) { return lerp(this.py, this.y, ahead); }
  private rise(x: number, z: number): [number, number] {
    const L = this.room.land!, dt = 1 / 60; /* never held fast: somebody wedged into a corner may push his way out */ const in_ = !!L.solids && !L.solids.free(this.x, this.z, 0.19, this.y + 0.55, this.y + 1.5); this.jam = in_ && this.speed > 0.8 ? this.jam + 1 : in_ ? this.jam : 0; [x, z] = this.jam > 30 ? L.clear(x, z, 0.3, this.y + 0.45, this.y + 1.5) : L.go(this.x, this.z, x, z, this.y); const d = Math.hypot(x - this.x, z - this.z), ok = (a: number, b: number) => L.hill(a, b) <= this.y + (this.air > 5 ? 0.3 : 0.03 + d * 1.15); if (!ok(x, z)) { if (ok(x, this.z)) z = this.z; else if (ok(this.x, z)) x = this.x; else { x = this.x; z = this.z; } }
    const f = this.under = L.floor(x, z, this.y, 0.5, true), w = this.glide ? L.draft(x, z, this.y) : undefined;
    if (this.glide) this.vy += ((w ? 4.6 : -1.25) - this.vy) * (1 - Math.exp(-dt * (w ? 3.2 : 6))); else this.vy -= 17 * dt; let y = this.y + this.vy * dt;
    if (y <= f || this.vy <= 0 && this.air < 6 && this.y - f < 0.42) { if (this.air > 5) this.news.push('land'); y = f; this.vy = 0; this.air = 0; this.glide = false; if (f > L.low) this.good.set(x, f, z); } else this.air++;
    if (y < L.low) { this.news.push('splash'); this.glide = false; this.vy = 0; this.air = 0; y = this.good.y; x = this.good.x; z = this.good.z; this.px = x; this.pz = z; this.py = y; this.speed = 0; }
    this.y = y; return [x, z];
  }
  /** put him somewhere at once */
  drop(x: number, z: number, y = 99) { /* a raised floor he couldn't stand under is the one he stands on */ const L = this.room.land; if (L && y >= 50) { const g = L.floor(x, z, y, 0.5, false), f = L.floor(x, z, g + 1.2, 0.5, true); if (f > g + 0.05 && f < g + 1.75) y = f + 0.1; } this.x = this.px = x; this.z = this.pz = z; this.y = this.py = this.eye = this.under = this.room.land?.floor(x, z, y, 0.5, y < 50) ?? 0; this.good.set(x, this.y, z); this.vy = this.air = 0; this.glide = false; this.slide = null; }
  /** y: how high the ground is here. Without it he lands on whatever is highest */
  start(x: number, face: number, z = 0, y = 99) { this.x = this.px = x; this.z = this.pz = z; this.yaw = this.look = face > 0 ? 0 : Math.PI; this.speed = this.push = this.bend = 0; this.pitch = 0.16; this.leash = 3.4; this.idle = 9; this.drop(x, z, y); }
  move(x: number) { this.x = this.px = x; }
  /** the player turns the camera, in radians */
  aim(dx: number, dy: number) { if (!dx && !dy) return; this.look = turn(0, this.look - dx); this.pitch = clamp(this.pitch + dy, -0.12, 0.75); this.idle = 0; }
  /** one sixtieth of a second. push: how far a kick or a dash of his own carried him forward */
  step(s: Stick, sprint: boolean, push = 0) {
    const dt = 1 / 60, m = Math.min(1, Math.hypot(s.x, s.y)); this.px = this.x; this.pz = this.z; this.py = this.y;
    if (this.seat) { const [a, b, c, w] = this.seat; this.x = this.px = a; this.y = this.py = b; this.z = this.pz = c; this.yaw = w; this.speed = this.pace = this.push = this.bend = this.vy = this.air = 0; this.phase = this.was = 4.4; this.idle += dt; this.eye += (b - this.eye) * (1 - Math.exp(-dt * 8)); return; }
    if (this.slide) { const q = this.slide, l = q.from.distanceTo(q.to); q.t = Math.min(1, q.t + dt * Math.min(9, 3 + q.t * l) / l); this.x = lerp(q.from.x, q.to.x, q.t); this.z = lerp(q.from.z, q.to.z, q.t); this.y = lerp(q.from.y, q.to.y, q.t) - Math.sin(q.t * Math.PI) * l * 0.03; this.yaw = Math.atan2(-(q.to.z - q.from.z), q.to.x - q.from.x); this.look += turn(this.look, this.yaw) * 0.05; if (q.t >= 1) { this.slide = null; this.vy = 0; this.air = 8; } this.eye += (this.y - this.eye) * 0.2; return; } this.idle += dt; const v0 = this.speed, y0 = this.yaw;
    const want = m < 0.12 ? 0 : this.glide ? 6.4  : m < 0.6 || this.slow ? WALK * (this.slow ? 1.17 : 1) : sprint ? SPRINT : RUN; this.speed += (want - this.speed) * (1 - Math.exp(-dt * (want > this.speed ? 7 : 12))); if (want) { const to = this.look + Math.atan2(-s.x, s.y); this.yaw += turn(this.yaw, to) * (1 - Math.exp(-dt * 11)); if (this.idle > 1.1) this.look += clamp(turn(this.look, this.yaw), -1.2, 1.2) * dt * 0.7 * Math.abs(s.x); }
    const d = this.speed * dt + push; let x = this.x + Math.cos(this.yaw) * d, z = this.z - Math.sin(this.yaw) * d;
    for (const [cx, cz, r] of [...this.room.solid, ...this.extra]) { const ex = x - cx, ez = z - cz, l = Math.hypot(ex, ez), R = r + 0.3; if (l < R && l > 1e-4) { x = cx + ex / l * R; z = cz + ez / l * R; } }
    if (this.room.land) { [x, z] = this.rise(clamp(x, ...this.room.x), clamp(z, ...this.room.z)); this.eye += (this.y - this.eye) * (1 - Math.exp(-dt * (this.air > 5 ? 6 : 11))); }
    this.x = clamp(x, ...this.room.x); this.z = clamp(z, ...this.room.z); this.was = this.phase; const gone = Math.hypot(this.x - this.px, this.z - this.pz); this.pace += (Math.min(this.speed, gone / dt * 1.05) - this.pace) * (gone / dt > this.speed * 0.9 ? 1 : 0.18); this.phase += gone * Math.PI * 2 / this.stride(this.run, this.on); if (this.pace < 0.05) this.phase = this.was = 4.4; // the left foot is about to swing, so that is how he sets off
    this.push += ((this.speed - v0) / dt - this.push) * (1 - Math.exp(-dt * 9)); this.bend += (turn(y0, this.yaw) / dt * Math.min(1, this.speed / 3) - this.bend) * (1 - Math.exp(-dt * 8));
  }
  /** 0 standing, 1 on the move */
  get on() { return Math.min(1, this.pace / 1.4); }
  /** how far through a step he is, between two ticks, so the feet move as evenly as the body does */ step2(ahead: number) { return lerp(this.was, this.phase, ahead); }
  /** how much higher the ground is there than under him */ rises2(x: number, z: number, ahead: number) { return this.room.land ? clamp(this.room.land.floor(x, z, this.y + 0.1, 0.5, true) - this.height(ahead), -0.3, 0.3) : 0; }
  /** 0 walking, 1 running */
  get run() { return clamp((this.pace - WALK) / (RUN - WALK), 0, 1.25); }
  at(ahead: number): [number, number] { return [lerp(this.px, this.x, ahead), lerp(this.pz, this.z, ahead)]; }
  /** behind his shoulder. It comes closer rather than go through a wall or a post */
  private lift = 0; private lean = 0; /** in a tight corner the lens opens up instead */ get tight() { return Math.max(0, 2.1 - this.leash) * 13; } camera(dt: number, ahead: number, far: number): { pos: Vector3; look: Vector3 } {
    const [x, z] = this.at(ahead), fx = Math.cos(this.look), fz = -Math.sin(this.look), hx = x - fz * 0.32, hz = z + fx * 0.32, seen = (l: number, up: number, side: number) => { const c = Math.cos(up), cx = hx - Math.cos(this.look + side) * c * l, cz = hz + Math.sin(this.look + side) * c * l; if (this.room.land) return this.room.land.open(cx, this.eye + 1.42 + Math.sin(up) * l, cz) && /* a post or a sign in between: closer, so it never fills the picture */ (this.room.land.solids?.free(cx, cz, 0.12, this.eye + 1.32 + Math.sin(up) * l, this.eye + 1.52 + Math.sin(up) * l) ?? true) && !this.room.solid.some(([sx, sz, r]) => r > 0.4 && Math.hypot(cx - sx, cz - sz) < r + 0.25); if (cx < this.room.x[0] - (this.room.past ?? 0.9) || cx > this.room.x[1] + (this.room.past ?? 0.9) || cz < this.room.z[0] - 0.35 || cz > this.room.z[1] + 0.5) return false; return !this.room.solid.some(([sx, sz, r]) => r > 0.4 && Math.hypot(cx - sx, cz - sz) < r + 0.25); };
    const reach = (up: number, side = 0) => { let l = 1.0; while (l < far && seen(l + 0.1, up, side)) l += 0.1; return l; }; let l = reach(this.pitch), lift = 0, side = 0;
    // a wall close behind him: look from higher up, or a little from one side, wherever there is more room
    if (l < 2.1) for (const [u, w] of [[0.2, 0], [0.4, 0], [0.55, 0], [0.1, 0.4], [0.1, -0.4], [0.1, 0.8], [0.1, -0.8], [0.35, 0.8], [0.35, -0.8]]) { const q = reach(this.pitch + u, w); if (q > l + (this.lean && Math.sign(this.lean) === Math.sign(w) ? 0.2 : 0.5)) { l = q; lift = u; side = w; } if (l >= 2.1) break; }
    this.lift += (lift - this.lift) * (1 - Math.exp(-dt * 5)); this.lean += (side - this.lean) * (1 - Math.exp(-dt * 4)); if (Math.abs(this.lean) < 0.002) this.lean = 0; const up = this.pitch + this.lift, c = Math.cos(up), bx = Math.cos(this.look + this.lean), bz = -Math.sin(this.look + this.lean); this.leash += (l - this.leash) * (1 - Math.exp(-dt * (l < this.leash ? 14 : 2.6)));
    return { pos: new Vector3(hx - bx * c * this.leash, this.eye + 1.42 + Math.sin(up) * this.leash, hz - bz * c * this.leash), look: new Vector3(hx + bx * 2.4, this.eye + 1.36 - Math.sin(up) * 2.4 * 0.9, hz + bz * 2.4) };
  }
  /** for a talk: both of them from the side, on the side with more room */
  pair(ox: number, oz: number): { pos: Vector3; look: Vector3 } {
    const dx = ox - this.x, dz = oz - this.z, l = Math.max(0.3, Math.hypot(dx, dz)), mx = (this.x + ox) / 2, mz = (this.z + oz) / 2; let nx = -dz / l, nz = dx / l; const mid = (this.room.z[0] + this.room.z[1]) / 2; if (nz * (mid - mz) + nx * -mx * 0.12 < 0) { nx = -nx; nz = -nz; }
    if (this.room.land) {
      // round the two of them until there is room to step back, with nothing in between. The side it is on now goes first
      const L = this.room.land, y = this.eye + 1.62, a0 = Math.atan2(nz * 2.7 - dz / l * 1.1, nx * 2.7 - dx / l * 1.1), b0 = Math.atan2(-nz * 2.7 - dz / l * 1.1, -nx * 2.7 - dx / l * 1.1), full = 2.92; let best = 0, at = a0; const reach = (a: number) => { let r = 0.9; while (r < full && L.open(mx + Math.cos(a) * (r + 0.1), y, mz + Math.sin(a) * (r + 0.1)) && (L.solids?.free(mx + Math.cos(a) * (r + 0.1), mz + Math.sin(a) * (r + 0.1), 0.14, y - 0.1, y + 0.1) ?? true)) r += 0.1; return r; };
      for (const a of [a0, b0, a0 + 0.35, a0 - 0.35, b0 + 0.35, b0 - 0.35, a0 + 0.7, a0 - 0.7]) { const r = reach(a); if (r > best + 0.25) { best = r; at = a; } if (best > full - 0.15) break; } const q = new Vector3(mx + Math.cos(at) * best, y, mz + Math.sin(at) * best); return this.both(q, ox, oz, this.eye + 0.98);
    }
    const p = new Vector3(mx + nx * 2.7 - dx / l * 1.1, 1.62, mz + nz * 2.7 - dz / l * 1.1); p.x = clamp(p.x, this.room.x[0] - 0.8, this.room.x[1] + 0.8); p.z = clamp(p.z, this.room.z[0] - 0.3, this.room.z[1] + 0.5); return this.both(p, ox, oz, 0.98);
  }
  /** both of them the same way from the middle of the picture, however near one of them is */
  private both(p: Vector3, ox: number, oz: number, y: number): { pos: Vector3; look: Vector3 } { const a = Math.atan2(this.z - p.z, this.x - p.x), b = turn(a, Math.atan2(oz - p.z, ox - p.x)), m = a + b / 2, d = Math.hypot((this.x + ox) / 2 - p.x, (this.z + oz) / 2 - p.z); this.apart = Math.abs(b) / 2 + Math.atan(0.42 / Math.max(0.6, Math.min(Math.hypot(this.x - p.x, this.z - p.z), Math.hypot(ox - p.x, oz - p.z)))); return { pos: p, look: new Vector3(p.x + Math.cos(m) * d, y, p.z + Math.sin(m) * d) }; }
  private apart = 0; /** how wide the lens has to be for both of them to fit */ wide(aspect: number, least: number) { return Math.min(66, Math.max(least, 2 * Math.atan(Math.tan(Math.min(1.1, this.apart)) / aspect) * 180 / Math.PI)); }
  /** where a friend stands while he talks to somebody there: the first behind him, the others on the side away from the camera, or past whoever he talks to */
  beside(ox: number, oz: number, k: number, taken: [number, number][] = []): [x: number, z: number, y: number, yaw: number] {
    const dx = ox - this.x, dz = oz - this.z, l = Math.max(0.3, Math.hypot(dx, dz)), u = dx / l, w = dz / l, p = this.pair(ox, oz).pos, n = -(p.x - this.x) * w + (p.z - this.z) * u > 0 ? -1 : 1, far = [-w * n, u * n], L = this.room.land, tries = k === 1 ? [[-0.95, 0.25], [-0.8, 0.9], [-1.3, 0]] : [[-0.25, 1.1], [l + 0.95, 0.2], [l + 0.8, 0.8], [-1.75, 0.2], [l + 0.4, 1.3], [-1.6, 1.0], [l + 1.7, 0.2]]; let q: [number, number] = [this.x, this.z];
    for (const [a, b] of tries) { q = [this.x + u * a + far[0] * b, clamp(this.z + w * a + far[1] * b, this.room.z[0] - 0.35, this.room.z[1] + 0.35)]; if (taken.every(([a, b]) => Math.hypot(q[0] - a, q[1] - b) > 0.65) && Math.hypot(q[0] - this.x, q[1] - this.z) > 0.6 && Math.hypot(q[0] - ox, q[1] - oz) > 0.6 && q[0] > this.room.x[0] && q[0] < this.room.x[1] && q[1] > this.room.z[0] - 0.4 && q[1] < this.room.z[1] + 0.4 && !this.room.solid.some(([x, z, r]) => Math.hypot(q[0] - x, q[1] - z) < r + 0.2) && (!L || (!L.solids || L.solids.free(...q, 0.24, this.y + 0.55, this.y + 1.5)) && Math.abs(L.floor(...q, this.y, 0.5) - this.y) < 0.4)) break; }
    return [...q, L ? L.floor(...q, this.y, 0.5) : 0, Math.atan2(-(oz - q[1]), ox - q[0])];
  }
  face(ox: number, oz: number) { this.yaw = Math.atan2(-(oz - this.z), ox - this.x); }
}
