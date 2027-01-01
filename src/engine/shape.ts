// Where a skill goes when it is aimed in a 3D fight: a long lane, a short sweep, a ring all round him, or nowhere (a blessing).
// The shape comes from the move's own numbers. A move that needs another one says so itself, with `aim` in moves.ts. Centimetres.
import { MOVES, type Move } from './moves';
export interface Shape { kind: 'lane' | 'fan' | 'ring' | 'self'; len: number; /** half the width of a lane, or half the opening of a sweep in radians */ wide: number }
/** how far to the side of an aimed blow its target may stand, besides the target's own width */ export const SIDE = { blow: 55, ray: 30, orb: 34 };
/** long: how much longer Leto's whip is just now */
export function shapeOf(id: string, long = 0): Shape { const q = plain(id); return long && id[0] === 'e' && q.len ? { ...q, len: q.len + long } : q; }
function plain(id: string): Shape {
  const m: Move | undefined = MOVES[id], self: Shape = { kind: 'self', len: 0, wide: 0 }; if (!m) return self; if (m.aim) return m.aim;
  if (m.orb) return { kind: 'lane', len: m.orb.reach?.end ?? 500, wide: (m.orb.fan ?? 1) > 3 ? 55 : 40 };
  const h = m.hits[m.hits.length - 1]; if (!h) return self; if (h.x0 < -100 && !m.through) return { kind: 'ring', len: h.x1, wide: 0 }; if (h.gun || h.beam) return { kind: 'lane', len: h.x1, wide: h.kind === 'sin' ? 60 : 38 };
  const run = (m.dash ?? []).reduce((n, [a, b, v]) => n + Math.max(0, v) * (b - a), 0); return run > 90 ? { kind: 'lane', len: run + h.x1, wide: SIDE.blow } : { kind: 'fan', len: run + h.x1 + 30, wide: 0.62 };
}
/** is somebody inside it? off: how far beside the aim, in radians. wide: how fat they are */
export function covers(q: Shape, dist: number, off: number, fat: number): boolean {
  if (q.kind === 'self') return false; if (q.kind === 'ring') return dist < q.len + fat; const on = dist * Math.cos(off), side = Math.abs(dist * Math.sin(off));
  if (dist < 60 + fat && Math.abs(off) < 1.1) return true; return q.kind === 'fan' ? dist < q.len + fat + 30 && (Math.abs(off) < q.wide || on > 0 && side < fat) : on > 0 && on < q.len + fat + 30 && side < q.wide + fat;
}
