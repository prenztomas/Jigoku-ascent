// The corn maze of Circle 3, as plain numbers: where the paths run, which way is right, who points where. Nothing is drawn here, so the story and the scenery can both ask it.
import { ease, Land } from './land';
export type P2 = [x: number, z: number];
export interface Node { x: number; z: number; r: number; to: number[]; /** steps left to the end of its stretch */ left: number }
export interface Way { pts: P2[]; w: number; a: number; b: number }
/** clearings: the train stop, three places to fight, and the last one is the way into the city */
export const CLEAR: { x: number; z: number; w: number; d: number }[] = [{ x: 0, z: 53, w: 13, d: 6.4 }, { x: -26, z: 12, w: 8.4, d: 5.2 }, { x: 24, z: -29.4, w: 8.8, d: 5.4 }, { x: -8, z: -65.5, w: 9.6, d: 6.2 }];
export const FIELD = { x: [-53, 53] as P2, z: [-76, 64] as P2 };
const PITCH = 7.6; let q = 1; const r = (a = 1, b = 0) => { q = q * 16807 % 2147483647; return b + q / 2147483647 * (a - b); };
/** three small mazes in a row, joined only by the clearings, so the story always comes in the right order */
const ZONES = [{ x0: -45.6, cols: 13, z: [42.5, 35, 27.6, 20.4], from: 6, to: 3, long: [15, 21] }, { x0: -45.6, cols: 13, z: [3, -4.6, -12.2, -19.6], from: 2, to: 10, long: [17, 24] }, { x0: -22.8, cols: 10, z: [-39.6, -47, -54.4], from: 7, to: 2, long: [12, 18] }];
export const NODES: Node[] = [], WAYS: Way[] = [], ROUTE: number[][] = [];
const near = (a: P2, b: P2, w: number, wave: number, na = -1, nb = -1) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), n = Math.max(3, Math.ceil(l / 1.2)), pts: P2[] = []; for (let i = 0; i <= n; i++) { const u = i / n, o = Math.sin(u * Math.PI) * wave + Math.sin(u * Math.PI * 2) * wave * 0.4; pts.push([a[0] + dx * u - dz / l * o, a[1] + dz * u + dx / l * o]); } WAYS.push({ pts, w, a: na, b: nb }); };
ZONES.forEach((o, zi) => {
  const rows = o.z.length, n = o.cols * rows, at = (c: number, w: number) => w * o.cols + c, first = NODES.length, start = at(o.from, 0), end = at(o.to, rows - 1); let links: number[][] = [], path: number[] = [];
  // try until the way through is neither a stroll nor a chore
  for (let seed = 7 + zi * 100; ; seed++) {
    q = seed * 7919; for (let i = 0; i < 4; i++) r(); links = Array.from({ length: n }, () => []); const seen = new Set([start]), stack = [start];
    while (stack.length) { const i = stack[stack.length - 1], c = i % o.cols, w = Math.floor(i / o.cols), next = [[c - 1, w], [c + 1, w], [c, w - 1], [c, w + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < o.cols && b < rows && !seen.has(at(a, b))); if (!next.length) { stack.pop(); continue; } const [a, b] = next[Math.floor(r(next.length))], j = at(a, b); links[i].push(j); links[j].push(i); seen.add(j); stack.push(j); }
    const from = new Map([[start, -1]]), queue = [start]; while (queue.length) { const i = queue.shift()!; for (const j of links[i]) if (!from.has(j)) { from.set(j, i); queue.push(j); } } path = []; for (let i = end; i >= 0; i = from.get(i)!) path.unshift(i); if (path.length >= o.long[0] && path.length <= o.long[1]) break;
  }
  // a few rings, so that nobody walks the same dead end twice
  for (let k = 0; k < 3; k++) { const i = Math.floor(r(n)), c = i % o.cols; if (c < o.cols - 1 && !links[i].includes(i + 1) && !path.includes(i) && !path.includes(i + 1)) { links[i].push(i + 1); links[i + 1].push(i); } }
  const left = new Map([[end, 0]]), queue = [end]; while (queue.length) { const i = queue.shift()!; for (const j of links[i]) if (!left.has(j)) { left.set(j, left.get(i)! + 1); queue.push(j); } }
  links.forEach((l, i) => NODES.push({ x: o.x0 + (i % o.cols) * PITCH + r(1.25, -1.25), z: o.z[Math.floor(i / o.cols)] + r(0.95, -0.95), r: r(2.5, 1.9), to: l.map(j => j + first), left: left.get(i)! })); ROUTE.push(path.map(i => i + first));
  links.forEach((l, i) => { for (const j of l) if (j > i) { const a = NODES[first + i], b = NODES[first + j]; near([a.x, a.z], [b.x, b.z], r(1.95, 1.5), r(1.1, -1.1), first + i, first + j); } });
  const s = NODES[first + start], e = NODES[first + end], A = CLEAR[zi], B = CLEAR[zi + 1]; near([A.x + (s.x - A.x) * 0.3, A.z - A.d * 0.7], [s.x, s.z], 1.8, 0.6); near([e.x, e.z], [B.x + (e.x - B.x) * 0.3, B.z + B.d * 0.7], 1.8, -0.5);
});
/** the way nobody shows you: out of the second clearing through thin corn, round the west side, past an old chest */
export const SECRET: P2[] = [[17, -29.6], [8, -28.6], [-4, -30.4], [-16, -29], [-28, -31.4], [-35.6, -37], [-37.4, -46], [-35.4, -55], [-29, -62.6], [-19.6, -65.2]];
for (let i = 1; i < SECRET.length; i++) near(SECRET[i - 1], SECRET[i], 1.45, i % 2 ? 0.5 : -0.5);
/** out through the arch */ near([-8, -69], [-8, -80], 2.6, 0.2);
/** corn grows here too, but thin enough to walk through */ export const VEILS: [x: number, z: number, r: number][] = [[13.4, -29.2, 1.9], [-20.4, -65.1, 1.7]];
/** the path closes behind them here */ export const PLUG: [x: number, z: number, r: number] = (() => { const n = NODES[ROUTE[0][0]]; return [n.x * 0.55, (n.z + 47) / 2 + 0.4, 2.6]; })();
const off = (n: Node) => NODES.indexOf(n), onWay = new Set(ROUTE.flat());
/** dead ends, nearest to the middle of their stretch first */ export const ENDS = ROUTE.map((p, z) => { const a = p[0] - p[0] % 1, first = ZONES.slice(0, z).reduce((s, o) => s + o.cols * o.z.length, 0), last = first + ZONES[z].cols * ZONES[z].z.length; void a; return NODES.slice(first, last).filter(n => n.to.length === 1 && !onWay.has(off(n))); });
/** a scarecrow at a fork. to: where its arm points. lies: a crow sits on its shoulder */
export interface Crow { x: number; z: number; yaw: number; to: number; lies: boolean; zone: number }
export const SCARES: Crow[] = ROUTE.flatMap((p, zone) => { const forks = p.slice(1, -1).map((i, k) => ({ i, next: p[k + 2], prev: p[k] })).filter(f => NODES[f.i].to.length > 2); return forks.map((f, k) => {
  const n = NODES[f.i], lies = k % 3 === 1, wrong = n.to.find(j => j !== f.next && j !== f.prev)!, t = NODES[lies ? wrong : f.next], back = NODES[f.prev], /* it stands on the side where no path leaves, facing whoever arrives */ dirs = n.to.map(j => Math.atan2(NODES[j].z - n.z, NODES[j].x - n.x)); let best = 0, gap = -1;
  for (let a = 0; a < 6.28; a += 0.2) { const g = Math.min(...dirs.map(d => Math.abs(Math.atan2(Math.sin(a - d), Math.cos(a - d))))); if (g > gap) { gap = g; best = a; } } const x = n.x + Math.cos(best) * (n.r - 0.35), z = n.z + Math.sin(best) * (n.r - 0.35); return { x, z, yaw: Math.atan2(-(back.z - z), back.x - x), to: Math.atan2(-(t.z - z), t.x - x), lies, zone }; }); });
/** how far into the corn a point is, in metres. Below 0 it is on a path */
class Cells { private S = 0.4; private nx = Math.ceil((FIELD.x[1] - FIELD.x[0] + 12) / this.S); private nz = Math.ceil((FIELD.z[1] - FIELD.z[0] + 12) / this.S); private d = new Float32Array(this.nx * this.nz).fill(5); private x0 = FIELD.x[0] - 6; private z0 = FIELD.z[0] - 6;
  private lay(x0: number, x1: number, z0: number, z1: number, f: (x: number, z: number) => number) { const S = this.S; for (let j = Math.max(0, Math.floor((z0 - this.z0) / S)); j <= Math.min(this.nz - 1, (z1 - this.z0) / S); j++) for (let i = Math.max(0, Math.floor((x0 - this.x0) / S)); i <= Math.min(this.nx - 1, (x1 - this.x0) / S); i++) { const v = f(this.x0 + i * S, this.z0 + j * S), k = j * this.nx + i; if (v < this.d[k]) this.d[k] = v; } }
  constructor() {
    for (const n of NODES) this.lay(n.x - 8, n.x + 8, n.z - 8, n.z + 8, (x, z) => Math.hypot(x - n.x, z - n.z) - n.r + 0.18 * Math.sin(Math.atan2(z - n.z, x - n.x) * 5 + n.x));
    for (const w of WAYS) for (let i = 1; i < w.pts.length; i++) { const [ax, az] = w.pts[i - 1], [bx, bz] = w.pts[i], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; this.lay(Math.min(ax, bx) - 7, Math.max(ax, bx) + 7, Math.min(az, bz) - 7, Math.max(az, bz) + 7, (x, z) => { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)); return Math.hypot(x - ax - dx * t, z - az - dz * t) - w.w + 0.16 * Math.sin(x * 1.3 + z * 0.9); }); }
    for (const c of CLEAR) this.lay(c.x - c.w - 7, c.x + c.w + 7, c.z - c.d - 7, c.z + c.d + 7, (x, z) => { const a = Math.max(Math.abs(x - c.x) - c.w + 2.6, 0), b = Math.max(Math.abs(z - c.z) - c.d + 2.6, 0); return Math.hypot(a, b) - 2.6 + 0.2 * Math.sin(x * 0.9) * Math.cos(z * 0.8); });
  }
  at(x: number, z: number): number { const S = this.S, u = Math.max(0, Math.min(this.nx - 1.001, (x - this.x0) / S)), v = Math.max(0, Math.min(this.nz - 1.001, (z - this.z0) / S)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * this.nx + i, d = this.d; return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + this.nx] * (1 - a) + d[k + this.nx + 1] * a) * b; }
}
let cells: Cells | null = null; export const depth = (x: number, z: number) => (cells ??= new Cells()).at(x, z);
/** how tall the corn stands */ export const TALL = 2.95;
/** ground that corn grows on: it holds him in the paths, and the camera too, up to the top of the plants */
export class Corn extends Land {
  /** the path behind them has grown shut */ shut = false;
  constructor() { super(FIELD.x, FIELD.z); }
  private deep(x: number, z: number) { const d = depth(x, z), [a, b, r] = PLUG; return this.shut ? Math.max(d, r - Math.hypot(x - a, z - b)) : d; }
  override clear(x: number, z: number, r: number, foot: number, head: number): [number, number] {
    [x, z] = super.clear(x, z, r, foot, head); if (foot > this.hill(x, z) + TALL - 0.4) return [x, z]; /* leaves give way, stalks don't */ const lim = 0.1 - r; for (let i = 0; i < 5; i++) { const d = this.deep(x, z); if (d <= lim) break; const e = 0.3, gx = this.deep(x + e, z) - this.deep(x - e, z), gz = this.deep(x, z + e) - this.deep(x, z - e), l = Math.hypot(gx, gz); if (l < 1e-4) break; const m = Math.min(0.5, d - lim) + 1e-3; x -= gx / l * m; z -= gz / l * m; } return [x, z];
  }
  override go(px: number, pz: number, x: number, z: number, y: number, r = 0.3): [number, number] { const [a, b] = PLUG; if (r === 0.3) { if (pz < b - 5.5 && Math.hypot(px - a, pz - b) > 5) this.shut = true; else if (pz > b + 4) this.shut = false; } return super.go(px, pz, x, z, y, r); }
  override open(x: number, y: number, z: number): boolean { return super.open(x, y, z) && (y > this.hill(x, z) + TALL || this.deep(x, z) < -0.12); }
}
/** low swells over the whole field, and ruts down the middle of the paths. Clearings are level */
export const swell = (x: number, z: number) => { let k = 1; for (const c of CLEAR) k = Math.min(k, ease(0, 5, Math.max(Math.abs(x - c.x) - c.w, Math.abs(z - c.z) - c.d))); return k * (1.05 * Math.sin(x * 0.085 + 0.6) * Math.cos(z * 0.074) + 0.55 * Math.sin(x * 0.17 - z * 0.13) + 1.0) * 0.9 + k * 0.09 * (Math.sin(x * 1.3 + Math.sin(z * 0.9)) * Math.sin(z * 1.1) + 0.6 * Math.sin(x * 2.7 + z * 2.1)); };
/** two hay carts to look out from */ export const CARTS: Node[] = [0, 1].map(z => [...ENDS[z]].sort((a, b) => Math.hypot(a.x, 0) - Math.hypot(b.x, 0))[0]);
/** the other wrong turns: small finds */ export const FINDS: Node[][] = ENDS.map((l, z) => l.filter(n => n !== CARTS[z]));
export const CHEST: P2 = [-37.6, -46.4], GATE: P2 = [-8, -73.4];
