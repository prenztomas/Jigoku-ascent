// The duel itself. Deterministic: same inputs, same result, on any machine. It draws nothing.
import { KIT, MOVES, REIKI_LIGHT, REIKI_SIN, type Hit, type Move } from './moves';
export const IN = { L: 1, R: 2, U: 4, D: 8, a: 16, b: 32, c: 64, s: 128 } as const;
export type State = 'idle' | 'walk' | 'dash' | 'bdash' | 'jump' | 'move' | 'hit' | 'block' | 'air' | 'down' | 'getup' | 'splat' | 'parry' | 'step' | 'crush';
export interface Fighter {
  x: number; y: number; vx: number; vy: number; face: 1 | -1; st: State; t: number; stun: number; mv: string; done: number; hp: number; grey: number; sin: number; reiki: number; guard: number;
  prev: number; buf: number; bufT: number; tapL: number; tapR: number; kit: [number, number, number, number]; juggle: number; combo: number; comboDmg: number; power: number; walk: number; rest: number; splatted: number; inv: number;
  /** Main Skill: frames until it is ready, the next Pursuit recast (0 = none), its short wait, and how long it stays available */
  cd: number; rc: number; rcCd: number; rcT: number;
}
export interface Shot { x: number; y: number; dir: 1 | -1; t: number; own: number; dmg: number; hit: number }
export type Ev = { f: number; type: 'hit' | 'block' | 'parry' | 'clash' | 'whiff' | 'start' | 'splat' | 'break' | 'crush' | 'launch' | 'land' | 'dash' | 'jump' | 'step' | 'cine' | 'shot' | 'shock' | 'reiki' | 'full' | 'ko' | 'reset' | 'fall'; who: number; x: number; y: number; move?: string; kind?: Hit['kind']; dmg?: number; power?: number; adv?: number };
export interface Sim { f: number; stop: number; cine: number; p: [Fighter, Fighter]; shots: Shot[]; ev: Ev[]; wallL: number; wallR: number }
/** Main Skill timing, in frames. The 6.5 second recast window is from the character sheet */
export const PURSUIT_CD = 240, BREAKER_CD = 180, RECAST_WAIT = 14, RECAST_WINDOW = 390;
export const EDGE = 700, HP = 1000, REIKI_MAX = 1000;
const mk = (x: number, face: 1 | -1): Fighter => ({ x, y: 0, vx: 0, vy: 0, face, st: 'idle', t: 0, stun: 0, mv: '', done: 0, hp: HP, grey: 0, sin: 50, reiki: 0, guard: 100, prev: 0, buf: 0, bufT: 0, tapL: 99, tapR: 99, kit: [0, 0, 0, 0], juggle: 0, combo: 0, comboDmg: 0, power: 1, walk: 0, rest: 0, splatted: 0, inv: 0, cd: 0, rc: 0, rcCd: 0, rcT: 0 });
export const create = (): Sim => ({ f: 0, stop: 0, cine: 0, p: [mk(-130, 1), mk(130, -1)], shots: [], ev: [], wallL: 1, wallR: 1 });
const free = (p: Fighter) => p.st === 'idle' || p.st === 'walk';
const grounded = (p: Fighter) => p.y <= 0;
const set = (p: Fighter, st: State, stun = 0) => { p.st = st; p.t = 0; p.stun = stun; };
/** can this fighter be juggled right now? */
export const airborne = (p: Fighter) => p.st === 'air' || (p.st === 'splat');

function start(s: Sim, i: number, id: string) {
  const p = s.p[i], m = MOVES[id]; if (m.cost) { if (p.sin < m.cost) return false; p.sin -= m.cost; }
  p.st = 'move'; p.t = 0; p.mv = id; p.done = 0; p.vx = 0; p.power = 1;
  if (p.reiki >= REIKI_MAX && (m.slot === 'L' || id === 'S1')) { p.power = m.slot === 'L' ? REIKI_LIGHT : REIKI_SIN; p.reiki = 0; s.ev.push({ f: s.f, type: 'reiki', who: i, x: p.x, y: 120 }); }
  s.ev.push({ f: s.f, type: 'start', who: i, x: p.x, y: p.y, move: id });
  if (m.slot === 'S') { s.cine = id === 'S1' ? 50 : 0; if (id === 'S1') s.ev.push({ f: s.f, type: 'cine', who: i, x: p.x, y: 0, move: id }); }
  return true;
}
/** Main Skill: the first press opens Relentless Pursuit, then up to three recasts, back to back or spaced out */
function main(s: Sim, i: number): boolean {
  const p = s.p[i];
  if (p.rc > 0) {
    if (p.rcCd > 0) return false; const k = p.rc; start(s, i, 'H' + (k + 1));
    if (k === 3) { p.rc = p.rcT = 0; p.cd = PURSUIT_CD; } else { p.rc = k + 1; p.rcCd = RECAST_WAIT; } return true;
  }
  if (p.cd > 0) return false; const id = KIT.H[p.kit[1]]; start(s, i, id);
  if (id === 'H1') { p.rc = 1; p.rcCd = RECAST_WAIT; p.rcT = RECAST_WINDOW; } else p.cd = BREAKER_CD; return true;
}
function pick(s: Sim, i: number): boolean {
  const p = s.p[i], b = p.bufT > 0 ? p.buf : 0; if (!b) return false;
  let ok = false;
  if ((b & (IN.a | IN.b)) === (IN.a | IN.b)) { set(p, 'parry', 30); p.vx = 0; ok = true; }
  else if (b & IN.s) ok = start(s, i, KIT.S[p.kit[3]]); else if (b & IN.c) ok = start(s, i, KIT.U[p.kit[2]]); else if (b & IN.b) ok = main(s, i); else if (b & IN.a) ok = start(s, i, KIT.L[p.kit[0]]);
  if (ok) p.bufT = 0; return ok;
}
const wallX = (s: Sim, dir: number) => dir > 0 ? EDGE : -EDGE;

function damage(s: Sim, a: Fighter, d: Fighter, raw: number) {
  const scale = Math.max(0.4, 1 - a.combo * 0.09), dm = Math.round(raw * scale);
  d.hp = Math.max(0, d.hp - dm); d.grey = Math.min(HP - d.hp, d.grey * 0.5 + dm * 0.3); a.grey > 0 && (a.hp = Math.min(HP, a.hp + Math.min(a.grey, dm * 0.12)), a.grey = Math.max(0, a.grey - dm * 0.12));
  a.combo++; a.comboDmg += dm; a.sin = Math.min(100, a.sin + 5 + dm * 0.06); d.sin = Math.min(100, d.sin + dm * 0.05); return dm;
}
function connect(s: Sim, i: number, m: Move, h: Hit, power: number, fx: number, dir: 1 | -1) {
  const a = s.p[i], d = s.p[1 - i], left = m.total - h.at, away = dir, cy = d.y + (h.kind === 'launch' ? 130 : 125);
  const at = { f: s.f, who: i, x: d.x - away * 22, y: cy, move: m.id, kind: h.kind, power };
  if (d.st === 'parry' && d.t <= 9) {
    s.stop = 16; set(d, 'idle'); d.inv = 12; a.st = 'crush'; a.t = 0; a.stun = 34; a.vx = -a.face * 5; d.sin = Math.min(100, d.sin + 20); s.ev.push({ ...at, type: 'parry', who: 1 - i }); return;
  }
  const holdBack = (d.prev & (away > 0 ? IN.R : IN.L)) !== 0;
  if (grounded(d) && (free(d) && holdBack || d.st === 'block')) {
    const stun = left + (m.block ?? 0); d.guard -= (m.guard ?? 8) * power; d.rest = 0; s.stop = Math.max(4, h.stop - 3); d.vx = away * Math.min(12, h.push * 0.75); a.sin = Math.min(100, a.sin + 3);
    if (d.guard <= 0) { d.guard = 100; set(d, 'crush', 58); s.stop = 14; s.ev.push({ ...at, type: 'crush' }); return; }
    set(d, 'block', Math.max(8, stun)); s.ev.push({ ...at, type: 'block', adv: m.block ?? 0 }); return;
  }
  const inAir = !grounded(d) || d.st === 'air' || d.st === 'splat', counter = d.st === 'move';
  const dm = damage(s, a, d, h.dmg * power * (counter ? 1.15 : 1)); d.rest = 0; s.stop = h.stop + (power > 1 ? 4 : 0) + (counter ? 2 : 0);
  s.ev.push({ ...at, type: 'hit', dmg: dm, adv: m.onHit });
  if (d.hp <= 0) { s.stop = 30; s.ev.push({ ...at, type: 'ko' }); }
  if (h.launch && d.juggle < 2) { d.juggle++; set(d, 'air'); d.vy = h.launch * (d.juggle > 1 ? 0.72 : 1); d.vx = away * h.push; d.y = Math.max(d.y, 4); s.ev.push({ ...at, type: 'launch' }); }
  else if (inAir) { const k = Math.max(0.3, 1 - a.combo * 0.1); set(d, 'air'); d.vy = h.splat ? 4.5 : 6.6 * k; d.vx = away * (h.splat ? h.push * 0.9 : 3.2); if (h.splat) d.splatted = Math.max(d.splatted, 1); d.y = Math.max(d.y, 4); }
  else if (h.splat || power > 1.5 || d.hp <= 0) { set(d, 'air'); d.vy = 4.6; d.vx = away * Math.max(13, h.push); d.y = 4; d.splatted = Math.max(d.splatted, 1); }
  else { set(d, 'hit', left + m.onHit); d.vx = away * h.push; }
  d.face = (-away) as 1 | -1; void fx;
}

export function step(s: Sim, inp: [number, number]) {
  s.f++; s.ev = [];
  // inputs are read even while the screen is frozen, so nothing you press is lost
  for (let i = 0; i < 2; i++) {
    const p = s.p[i], now = inp[i], hit = now & ~p.prev, btn = hit & 0xf0;
    if (btn) { p.buf = p.bufT > 5 ? p.buf | btn : btn; p.bufT = 9; } else if (s.stop <= 0 && s.cine <= 0 && p.bufT > 0) p.bufT--;
    if (s.stop > 0 || s.cine > 0) { p.prev = now; continue; }
    p.tapL++; p.tapR++;
    const act = free(p) && grounded(p);
    if (act) {
      const o = s.p[1 - i]; p.face = o.x >= p.x ? 1 : -1; if (pick(s, i)) { p.prev = now; continue; }
      const dir = (now & IN.R ? 1 : 0) - (now & IN.L ? 1 : 0);
      if (hit & IN.R) { if (p.tapR < 14) { set(p, p.face > 0 ? 'dash' : 'bdash', p.face > 0 ? 16 : 20); s.ev.push({ f: s.f, type: 'dash', who: i, x: p.x, y: 0 }); } p.tapR = 0; }
      if (hit & IN.L) { if (p.tapL < 14) { set(p, p.face < 0 ? 'dash' : 'bdash', p.face < 0 ? 16 : 20); s.ev.push({ f: s.f, type: 'dash', who: i, x: p.x, y: 0 }); } p.tapL = 0; }
      if (free(p)) {
        if (hit & IN.U) { set(p, 'jump'); p.vy = 10.6; p.vx = dir * 5.2; p.y = 1; s.ev.push({ f: s.f, type: 'jump', who: i, x: p.x, y: 0 }); }
        else if (hit & IN.D) { set(p, 'step', 26); p.vx = 0; s.ev.push({ f: s.f, type: 'step', who: i, x: p.x, y: 0 }); }
        else { p.vx = dir * (dir === p.face ? 4.3 : 3.2); const w: State = dir ? 'walk' : 'idle'; if (p.st !== w) set(p, w); }
      }
    } else if (p.st === 'dash' && p.t > 4 && p.bufT > 0) { p.vx = 0; pick(s, i); }
    p.prev = now;
  }
  if (s.cine > 0) { s.cine--; return s; }
  if (s.stop > 0) { s.stop--; return s; }
  const queue: (() => void)[] = [];
  for (let i = 0; i < 2; i++) {
    const p = s.p[i], o = s.p[1 - i]; p.t++; if (p.inv > 0) p.inv--; p.rest++;
    if (p.cd > 0) p.cd--; if (p.rcCd > 0) p.rcCd--; if (p.rcT > 0 && --p.rcT === 0) { p.rc = 0; p.cd = PURSUIT_CD; }
    const x0 = p.x;
    switch (p.st) {
      case 'dash': p.vx = p.face * (p.t < 12 ? 11 : 6); if (p.t >= p.stun) { set(p, 'idle'); p.vx = 0; } break;
      case 'bdash': p.vx = -p.face * (p.t < 10 ? 10 : 3); if (p.t >= p.stun) { set(p, 'idle'); p.vx = 0; } break;
      case 'step': if (p.t >= p.stun) set(p, 'idle'); break;
      case 'parry': if (p.t >= p.stun) set(p, 'idle'); break;
      case 'hit': case 'block': case 'crush': p.vx *= 0.84; if (p.t >= p.stun) { set(p, 'idle'); p.vx = 0; } break;
      case 'splat': p.vx = 0; p.vy = 0; if (p.t >= 34) { set(p, 'air'); p.vy = 1.5; } break;
      case 'down': p.vx *= 0.85; p.inv = 2; if (p.t >= 32 && p.hp > 0) set(p, 'getup', 22); break;
      case 'getup': p.vx = 0; p.inv = 2; if (p.t >= p.stun) { set(p, 'idle'); p.juggle = 0; p.splatted = 0; } break;
      case 'move': {
        const m = MOVES[p.mv]; if (m.slot !== 'air') { p.vx = 0; for (const [a, b, v] of m.dash ?? []) if (p.t > a && p.t <= b) p.vx = v * p.face; if (v0(p, o) && p.vx * p.face > 0) p.vx = 0; }
        for (let k = p.done; k < m.hits.length; k++) {
          const h = m.hits[k]; if (p.t < h.at || p.t > h.at + 2) continue;
          const rx = (o.x - p.x) * p.face, ok = rx > h.x0 - 22 && rx < h.x1 + 22 && o.y + 170 > p.y + h.y0 && o.y < p.y + h.y1 && o.inv <= 0 && o.st !== 'down' && o.st !== 'getup' && !(o.st === 'step' && o.t < 18 && h.kind !== 'sin');
          if (p.t === h.at && h.kind === 'sin') s.ev.push({ f: s.f, type: 'shock', who: i, x: p.x, y: 0, power: p.power });
          if (ok) { p.done = k + 1; const dir = (h.x0 < 0 ? (o.x >= p.x ? 1 : -1) : p.face) as 1 | -1, pw = p.power; queue.push(() => connect(s, i, m, h, pw, p.x, dir)); }
          else if (p.t === h.at + 2) s.ev.push({ f: s.f, type: 'whiff', who: i, x: p.x + p.face * 70, y: 120, move: m.id });
        }
        if (p.mv === 'S2' && p.t === m.startup) { s.shots.push({ x: p.x + p.face * 90, y: 0, dir: p.face, t: 0, own: i, dmg: 110 * p.power, hit: 0 }); s.ev.push({ f: s.f, type: 'shot', who: i, x: p.x, y: 120 }); }
        if (p.mv === 'Sa' && p.t === m.startup) { p.reiki = REIKI_MAX; s.ev.push({ f: s.f, type: 'full', who: i, x: p.x, y: 110 }); }
        // strings and cancels
        const btn = p.bufT > 0 ? p.buf : 0;
        if (btn && m.next && p.t >= m.window![0] && p.t <= m.window![1] && (btn & (m.slot === 'L' ? IN.a : m.slot === 'H' ? IN.b : IN.s)) && !((btn & IN.a) && (btn & IN.b))) { const pw = p.power; if (m.slot === 'H') { if (main(s, i)) p.bufT = 0; } else { start(s, i, m.next); if (m.slot === 'S') p.power = pw; p.bufT = 0; } }
        else if (btn && m.slot === 'L' && p.done > 0 && p.t <= m.startup + 12 && (btn & (IN.b | IN.c | IN.s)) && !(btn & IN.a)) pick(s, i);
        else if (btn & IN.s && m.slot === 'H' && p.done > 0 && p.t <= m.startup + 14) pick(s, i);
        if (p.st === 'move' && m.slot !== 'air' && p.t >= m.total) { set(p, 'idle'); p.vx = 0; }
        break;
      }
      case 'jump': if ((p.bufT > 0) && (p.buf & 0xf0) && p.t > 3) { p.bufT = 0; const vx = p.vx; start(s, i, 'J1'); p.vx = vx; } break;
    }
    // gravity
    const aerial = p.st === 'jump' || p.st === 'air' || (p.st === 'move' && MOVES[p.mv].slot === 'air');
    if (aerial) {
      p.vy -= p.st === 'air' ? 0.44 : 0.56; p.y += p.vy;
      if (p.y <= 0) { p.y = 0; p.vy = 0; if (p.st === 'air') { set(p, 'down'); s.ev.push({ f: s.f, type: 'fall', who: i, x: p.x, y: 0 }); } else { set(p, 'idle'); p.vx = 0; s.ev.push({ f: s.f, type: 'land', who: i, x: p.x, y: 0 }); } }
    }
    p.x += p.vx;
    // walls
    const w = p.x > EDGE ? 1 : p.x < -EDGE ? -1 : 0;
    if (w) {
      p.x = wallX(s, w);
      if (p.st === 'air' && p.splatted === 1 && Math.abs(p.vx) > 5) {
        p.splatted = 2; set(p, 'splat'); p.y = Math.max(20, p.y); s.stop = 10; o.combo = Math.max(0, o.combo - 1);
        const key = w > 0 ? 'wallR' : 'wallL'; s.ev.push({ f: s.f, type: 'splat', who: i, x: p.x, y: p.y + 90 }); if (s[key]) { s[key] = 0; s.stop = 16; s.ev.push({ f: s.f, type: 'break', who: i, x: p.x, y: p.y + 90, dmg: w }); }
      }
    }
    // Reiki fills by moving; guard and grey health recover when left alone
    const moved = Math.abs(p.x - x0); if (p.reiki < REIKI_MAX && (p.st === 'walk' || p.st === 'dash' || p.st === 'bdash' || p.st === 'move')) { p.reiki = Math.min(REIKI_MAX, p.reiki + moved); if (p.reiki >= REIKI_MAX) s.ev.push({ f: s.f, type: 'full', who: i, x: p.x, y: 110 }); }
    p.walk += (p.x - x0) * p.face; if (p.rest > 90 && p.guard < 100) p.guard += 0.5;
    if (free(o) || o.st === 'getup' || o.st === 'block' || o.st === 'down' && o.t > 4) { p.combo = 0; p.comboDmg = 0; if (free(o)) { o.juggle = 0; o.splatted = 0; } }
  }
  if (queue.length === 2 && MOVES[s.p[0].mv]?.hits[0].kind !== 'sin' && MOVES[s.p[1].mv]?.hits[0].kind !== 'sin') { // both landed on the same frame
    s.stop = 14; for (const p of s.p) { p.vx = -p.face * 8; p.st = 'block'; p.t = 0; p.stun = 16; } s.ev.push({ f: s.f, type: 'clash', who: 0, x: (s.p[0].x + s.p[1].x) / 2, y: 125 });
  } else for (const q of queue) q();
  for (const b of s.shots) {
    b.t++; b.x += b.dir * 15; const d = s.p[1 - b.own], a = s.p[b.own];
    if (!b.hit && Math.abs(d.x - b.x) < 75 && d.y < 200 && d.inv <= 0 && d.st !== 'down' && d.st !== 'getup' && !(d.st === 'step' && d.t < 18)) { b.hit = 1; const combo = a.combo; connect(s, b.own, MOVES.S2, { at: 20, dmg: b.dmg, x0: 0, x1: 0, y0: 0, y1: 0, push: 22, splat: true, kind: 'sin', stop: 15 }, 1, b.x, b.dir); void combo; b.t = Math.max(b.t, 60); }
  }
  s.shots = s.shots.filter(b => b.t < 72 && Math.abs(b.x) < EDGE + 200);
  // bodies push apart
  const [p, q] = s.p, gap = q.x - p.x, solid = (z: Fighter) => z.st !== 'down' && z.st !== 'getup' && z.y < 110 && !(z.st === 'step' && z.t < 20);
  if (solid(p) && solid(q) && Math.abs(gap) < 58) { const m = (58 - Math.abs(gap)) / 2 * (gap >= 0 ? 1 : -1); p.x -= m; q.x += m; for (const [a, b] of [[p, q], [q, p]]) if (Math.abs(a.x) > EDGE) { b.x -= a.x - Math.sign(a.x) * EDGE; a.x = Math.sign(a.x) * EDGE; } }
  return s;
}
/** stop forward movement once touching, so dashes end in punching range */
const v0 = (p: Fighter, o: Fighter) => Math.abs(o.x - p.x) < 66 && Math.abs(o.y - p.y) < 120 && (o.x - p.x) * p.face > 0;
