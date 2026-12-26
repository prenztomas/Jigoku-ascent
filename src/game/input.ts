// Keyboard, gamepad and touch, all turned into the same eight bits the duel understands.
import { IN } from '../engine/sim';
const KEYS: Record<string, number> = { KeyA: IN.L, KeyD: IN.R, KeyW: IN.U, KeyS: IN.D, ArrowLeft: IN.L, ArrowRight: IN.R, ArrowUp: IN.U, ArrowDown: IN.D, KeyF: IN.a, KeyG: IN.b, KeyH: IN.c, KeyJ: IN.s, KeyZ: IN.a, KeyX: IN.b, KeyC: IN.c, KeyV: IN.s, Space: IN.a | IN.b, KeyL: IN.a | IN.b };
const PAD: [number, number][] = [[14, IN.L], [15, IN.R], [12, IN.U], [13, IN.D], [2, IN.a], [3, IN.b], [0, IN.c], [1, IN.s], [5, IN.a | IN.b], [4, IN.a | IN.b]];
export class Input {
  private held = new Set<string>(); private tapped = 0; private touch = 0; onKey: (code: string) => boolean = () => false; private padPrev = 0;
  constructor() {
    addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (!e.repeat && this.onKey(e.code)) { e.preventDefault(); return; } const b = KEYS[e.code]; if (b === undefined || (e.target as HTMLElement)?.closest?.('#menu,#title')) return; e.preventDefault(); if (!e.repeat) { this.held.add(e.code); this.tapped |= b; } });
    addEventListener('keyup', e => this.held.delete(e.code)); addEventListener('blur', () => this.clear());
    for (const b of document.querySelectorAll<HTMLElement>('#touch button')) { const bit = IN[b.dataset.k as keyof typeof IN]; const on = (e: Event) => { e.preventDefault(); this.touch |= bit; this.tapped |= bit; }, off = () => { this.touch &= ~bit; }; b.addEventListener('pointerdown', on); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, off); }
  }
  clear() { this.held.clear(); this.tapped = 0; this.touch = 0; }
  /** what is pressed this frame, including taps shorter than a frame */
  read() {
    let v = this.touch; for (const k of this.held) v |= KEYS[k] ?? 0;
    const g = navigator.getGamepads?.().find(x => x); if (g) { let p = 0; for (const [i, b] of PAD) if (g.buttons[i]?.pressed) p |= b; const [x, y] = g.axes; if (x < -0.45) p |= IN.L; if (x > 0.45) p |= IN.R; if (y < -0.6) p |= IN.U; if (y > 0.6) p |= IN.D; v |= p; this.padPrev = p; }
    v |= this.tapped; this.tapped = 0; if ((v & 3) === 3) v &= ~3; return v;
  }
}
