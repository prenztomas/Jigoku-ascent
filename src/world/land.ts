// The ground of the bigger places: hills, stairs, roofs and walls, and what lifts you over them. No pictures here, only what is solid and how high it is.
/** something to stand on. y is its height at the low-numbered end, y1 at the other end of that axis when it slopes */
export interface Face { x0: number; x1: number; z0: number; z1: number; y: number; y1?: number; axis?: 'x' | 'z' }
export interface Wall { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number; /** C3: only keeps the camera out. What stops him is the thing itself, cube by cube, so there is never a wall that can't be seen */ cam?: boolean }
/** wind rising out of the ground, for the umbrella */
export interface Draft { x: number; z: number; r: number; top: number }
/** flat, open ground where fights and scenes are seen from the side. The picture is taken from the south, so nothing may stand there. w: how far it reaches to each side, in metres */
export interface Yard { x: number; z: number; w: number; /** the wall behind the fight is this far back */ back?: number }
/** everything built here, cut into small cubes, so that a crate, a post or a table stops him exactly where it looks as if it would, and can be stood on. Filled in by the kit, piece by piece */
export class Solids {
  static S = 0.125; private W = 5; private nx: number; private nz: number; private x0: number; private z0: number; private b: Uint32Array; y0: number;
  constructor(x: [number, number], z: [number, number], low = -3) { const S = Solids.S; this.x0 = x[0] - 1; this.z0 = z[0] - 1; this.y0 = low; this.nx = Math.ceil((x[1] - x[0] + 2) / S); this.nz = Math.ceil((z[1] - z[0] + 2) / S); this.b = new Uint32Array(this.nx * this.nz * this.W); }
  /** p: corners of triangles, three numbers each */
  fill(p: ArrayLike<number>) {
    const S = Solids.S, x1 = this.x0 + this.nx * S, z1 = this.z0 + this.nz * S, top = this.y0 + this.W * 32 * S;
    for (let i = 0; i < p.length; i += 9) {
      const ax = p[i], ay = p[i + 1], az = p[i + 2], ux = p[i + 3] - ax, uy = p[i + 4] - ay, uz = p[i + 5] - az, vx = p[i + 6] - ax, vy = p[i + 7] - ay, vz = p[i + 8] - az;
      if (Math.max(ax, ax + ux, ax + vx) < this.x0 || Math.min(ax, ax + ux, ax + vx) > x1 || Math.max(az, az + uz, az + vz) < this.z0 || Math.min(az, az + uz, az + vz) > z1 || Math.min(ay, ay + uy, ay + vy) > top || Math.max(ay, ay + uy, ay + vy) < this.y0) continue;
      const n = Math.max(1, Math.ceil(Math.hypot(ux, uy, uz) / 0.11)), m = Math.max(1, Math.ceil(Math.hypot(vx, vy, vz) / 0.11)); if (n * m > 60000) continue;
      for (let a = 0; a <= n; a++) { const u = a / n, k = Math.ceil((1 - u) * m); for (let c = 0; c <= k; c++) { const v = k ? (c / k) * (1 - u) : 0, x = Math.floor((ax + ux * u + vx * v - this.x0) / S), z = Math.floor((az + uz * u + vz * v - this.z0) / S), y = Math.floor((ay + uy * u + vy * v - this.y0) / S - 0.02); if (x < 0 || z < 0 || y < 0 || x >= this.nx || z >= this.nz || y >= this.W * 32) continue; this.b[(z * this.nx + x) * this.W + (y >> 5)] |= 1 << (y & 31); } }
    }
  }
  private bit(o: number, y: number) { return (this.b[o + (y >> 5)] >>> (y & 31)) & 1; }
  /** is there anything in this column between these heights? */
  private hit(x: number, z: number, a: number, b: number): boolean { if (x < 0 || z < 0 || x >= this.nx || z >= this.nz) return false; const o = (z * this.nx + x) * this.W; for (let y = a; y <= b; y++) if (this.bit(o, y)) return true; return false; }
  private span(foot: number, head: number): [number, number] { const S = Solids.S; return [Math.max(0, Math.floor((foot - this.y0) / S)), Math.min(this.W * 32 - 1, Math.floor((head - this.y0) / S))]; }
  /** how deep a round body stands in something: the way out of the nearest piece, or null when it is free */
  private into(x: number, z: number, r: number, a: number, b: number): [number, number, number] | null {
    const S = Solids.S, X0 = Math.floor((x - r - this.x0) / S), X1 = Math.floor((x + r - this.x0) / S), Z0 = Math.floor((z - r - this.z0) / S), Z1 = Math.floor((z + r - this.z0) / S); let best: [number, number, number] | null = null;
    for (let j = Z0; j <= Z1; j++) for (let i = X0; i <= X1; i++) { const cx = this.x0 + i * S, cz = this.z0 + j * S, qx = Math.max(cx, Math.min(x, cx + S)), qz = Math.max(cz, Math.min(z, cz + S)), dx = x - qx, dz = z - qz, d = Math.hypot(dx, dz); if (d >= r || best && r - d <= best[2] || !this.hit(i, j, a, b)) continue; best = d > 1e-5 ? [dx / d, dz / d, r - d] : [0, 0, r]; } return best;
  }
  free(x: number, z: number, r: number, foot: number, head: number): boolean { const [a, b] = this.span(foot, head); return !this.into(x, z, r, a, b); }
  /** from (px, pz) to (x, z): as far as it goes, sliding along whatever is in the way. Somebody who already stands in a thing may always walk out of it */
  slide(px: number, pz: number, x: number, z: number, r: number, foot: number, head: number): [number, number] {
    const [a, b] = this.span(foot, head); let X = x, Z = z; for (let i = 0; i < 5; i++) { const h = this.into(X, Z, r, a, b); if (!h) return [X, Z]; if (!h[0] && !h[1]) break; X += h[0] * (h[2] + 1e-4); Z += h[1] * (h[2] + 1e-4); }
    if (!this.into(X, Z, r - 0.02, a, b)) return [X, Z]; const was = this.into(px, pz, r - 0.02, a, b); if (was) { const deep = this.into(x, z, r - 0.02, a, b); return deep && deep[2] > was[2] + 1e-6 && was[2] < r - 0.03 ? [px, pz] : [x, z]; } if (!this.into(x, pz, r, a, b)) return [x, pz]; if (!this.into(px, z, r, a, b)) return [px, z]; return [px, pz];
  }
  /** the top of whatever stands here, no higher than `most` and no lower than `least`, with room above it for a foot */
  top(x: number, z: number, least: number, most: number): number | null { const S = Solids.S, i = Math.floor((x - this.x0) / S), j = Math.floor((z - this.z0) / S); if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return null; const o = (j * this.nx + i) * this.W, a = Math.max(0, Math.floor((least - this.y0) / S)), b = Math.min(this.W * 32 - 3, Math.floor((most - this.y0) / S) - 1); for (let y = b; y >= a; y--) if (this.bit(o, y) && !this.bit(o, y + 1) && !this.bit(o, y + 2)) return this.y0 + (y + 1) * S; return null; }
}
export class Land {
  /** the exact shapes. Left out where a place has none */ solids?: Solids;
  faces: Face[] = []; walls: Wall[] = []; drafts: Draft[] = []; yards: Yard[] = []; /** below this there is only water or air: back to where he last stood */ low = -1.2; /** how high the ground itself is */ hill: (x: number, z: number) => number = () => 0;
  constructor(public x: [number, number], public z: [number, number]) {}
  /** what is under him: the highest thing he could be standing on from where he is now. things: crates, tables and roofs too, exactly as they look */
  floor(x: number, z: number, y: number, step = 0.5, things = false): number {
    let h = this.hill(x, z); for (const f of this.faces) if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) { const t = f.y1 === undefined ? f.y : f.y + (f.y1 - f.y) * (f.axis === 'x' ? (x - f.x0) / (f.x1 - f.x0) : (z - f.z0) / (f.z1 - f.z0)); if (t <= y + step && t > h) h = t; } if (things && this.solids) { const t = this.solids.top(x, z, h + 0.3, y + step); if (t !== null && t > h) h = t; } return h;
  }
  /** push a round body out of every wall. foot and head: how high it reaches */
  clear(x: number, z: number, r: number, foot: number, head: number): [number, number] {
    for (const w of this.walls) { if (w.cam || foot >= w.y1 || head <= w.y0) continue; const a = w.x0 - r, b = w.x1 + r, c = w.z0 - r, d = w.z1 + r; if (x <= a || x >= b || z <= c || z >= d) continue; const l = x - a, q = b - x, n = z - c, s = d - z, m = Math.min(l, q, n, s); if (m === l) x = a; else if (m === q) x = b; else if (m === n) z = c; else z = d; } return [x, z];
  }
  /** the same, and out of everything that was built */
  go(px: number, pz: number, x: number, z: number, y: number, r = 0.3): [number, number] { [x, z] = this.clear(x, z, r, y + 0.45, y + 1.5); return this.solids ? this.solids.slide(px, pz, x, z, Math.min(r, 0.22), y + 0.55, y + 1.5) : [x, z]; }
  /** can the camera be here? */
  open(x: number, y: number, z: number): boolean { if (y < this.hill(x, z) + 0.25) return false; for (const w of this.walls) if (y > w.y0 && y < w.y1 + 0.15 && x > w.x0 - 0.22 && x < w.x1 + 0.22 && z > w.z0 - 0.22 && z < w.z1 + 0.22) return false; return true; }
  draft(x: number, z: number, y: number): Draft | undefined { return this.drafts.find(d => Math.hypot(x - d.x, z - d.z) < d.r && y < d.top); }
  yard(x: number, z: number): Yard { let best = this.yards[0], n = 1e9; for (const y of this.yards) { const d = Math.hypot(x - y.x, z - y.z); if (d < n) { n = d; best = y; } } return best; }
}
/** 0 before a, 1 after b, smooth between. a may be the larger one */
export const ease = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
