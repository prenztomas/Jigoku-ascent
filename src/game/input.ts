// Keyboard, gamepad and touch, all turned into the same eight bits the duel understands.
import { IN } from '../engine/sim';
const KEYS: Record<string, number> = { KeyA: IN.L, KeyD: IN.R, KeyW: IN.U, KeyS: IN.D, ArrowLeft: IN.L, ArrowRight: IN.R, ArrowUp: IN.U, ArrowDown: IN.D, KeyF: IN.a, KeyG: IN.b, KeyH: IN.c, KeyJ: IN.s, KeyZ: IN.a, KeyX: IN.b, KeyC: IN.c, KeyV: IN.s, Space: IN.a | IN.b, KeyL: IN.a | IN.b };
const PAD: [number, number][] = [[14, IN.L], [15, IN.R], [12, IN.U], [13, IN.D], [2, IN.a], [3, IN.b], [0, IN.c], [1, IN.s], [5, IN.a | IN.b], [4, IN.a | IN.b]];
export class Input {
  private held = new Set<string>(); private tapped = 0; private touch = 0; 
  /** set when the game lies on its side on an upright phone, so finger moves have to be turned to match */
  turned = false; onKey: (code: string) => boolean = () => false; private padPrev = 0;
  constructor() {
    addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (!e.repeat && this.onKey(e.code)) { e.preventDefault(); return; } const b = KEYS[e.code]; if (b === undefined || (e.target as HTMLElement)?.closest?.('#menu,#title')) return; e.preventDefault(); if (!e.repeat) { this.held.add(e.code); this.tapped |= b; } });
    addEventListener('keyup', e => this.held.delete(e.code)); addEventListener('blur', () => this.clear());
  }
  /** thumb controls: a stick that appears wherever the left thumb lands, and the skill buttons */
  bind(stick: HTMLElement, skills: HTMLElement) {
    for (const b of skills.querySelectorAll<HTMLElement>('button')) { const bit = Number(b.dataset.bit), off = () => { this.touch &= ~bit; b.classList.remove('down'); }; b.addEventListener('pointerdown', e => { e.preventDefault(); this.touch |= bit; this.tapped |= bit; b.classList.add('down'); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, off); }
    let id = -1, x0 = 0, y0 = 0; const knob = stick.firstElementChild as HTMLElement, DIR = IN.L | IN.R | IN.U | IN.D, end = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; this.touch &= ~DIR; stick.classList.remove('on'); };
    stick.addEventListener('pointerdown', e => { e.preventDefault(); if (id >= 0) return; id = e.pointerId; stick.setPointerCapture(id); x0 = e.clientX; y0 = e.clientY; const r = stick.getBoundingClientRect(); stick.style.setProperty('--x', `${this.turned ? y0 - r.top : x0 - r.left}px`); stick.style.setProperty('--y', `${this.turned ? r.right - x0 : y0 - r.top}px`); knob.style.transform = ''; stick.classList.add('on'); });
    stick.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return; const sx = e.clientX - x0, sy = e.clientY - y0, l = Math.hypot(sx, sy), R = 46, k = l > R ? R / l : 1; if (k < 1) x0 += this.turned ? 0 : sx * (1 - k) * 0.5, y0 += this.turned ? sy * (1 - k) * 0.5 : 0; const dx = (this.turned ? sy : sx) * k, dy = (this.turned ? -sx : sy) * k; knob.style.transform = `translate(${dx}px,${dy}px)`;
      let v = 0; if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 0.55) v |= dx > 0 ? IN.R : IN.L; if (Math.abs(dy) > 26 && Math.abs(dy) > Math.abs(dx) * 0.8) v |= dy < 0 ? IN.U : IN.D; this.tapped |= v & ~this.touch; this.touch = this.touch & ~DIR | v;
    });
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
  }
  clear() { this.held.clear(); this.tapped = 0; this.touch = 0; }
  /** what is pressed this frame, including taps shorter than a frame */
  read() {
    let v = this.touch; for (const k of this.held) v |= KEYS[k] ?? 0;
    const g = navigator.getGamepads?.().find(x => x); if (g) { let p = 0; for (const [i, b] of PAD) if (g.buttons[i]?.pressed) p |= b; const [x, y] = g.axes; if (x < -0.45) p |= IN.L; if (x > 0.45) p |= IN.R; if (y < -0.6) p |= IN.U; if (y > 0.6) p |= IN.D; v |= p; this.padPrev = p; }
    v |= this.tapped; this.tapped = 0; if ((v & 3) === 3) v &= ~3; return v;
  }
}
