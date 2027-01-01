// Keyboard, gamepad and touch, all turned into the same eight bits the duel understands.
import { IN } from '../engine/sim';
const KEYS: Record<string, number> = { KeyA: IN.L, KeyD: IN.R, KeyW: IN.U, KeyS: IN.D, ArrowLeft: IN.L, ArrowRight: IN.R, ArrowUp: IN.U, ArrowDown: IN.D, KeyF: IN.a, KeyG: IN.b, KeyH: IN.c, KeyJ: IN.s, KeyK: IN.h, KeyB: IN.h, KeyZ: IN.a, KeyX: IN.b, KeyC: IN.c, KeyV: IN.s, Space: IN.a | IN.b, KeyL: IN.a | IN.b };
const PAD: [number, number][] = [[14, IN.L], [15, IN.R], [12, IN.U], [13, IN.D], [2, IN.a], [3, IN.b], [0, IN.c], [1, IN.s], [6, IN.h], [5, IN.a | IN.b], [4, IN.a | IN.b]];
export class Input {
  private held = new Set<string>(); private tapped = 0; private touch = 0; 
  /** set when the game lies on its side on an upright phone, so finger moves have to be turned to match */
  turned = false; onKey: (code: string) => boolean = () => false; private padPrev = 0;
  constructor() {
    addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (!e.repeat && this.onKey(e.code)) { e.preventDefault(); return; } if (this.free && /^(Shift(Left|Right)|Key[QE])$/.test(e.code)) { this.held.add(e.code); return; } const b = KEYS[e.code]; if (b === undefined || (e.target as HTMLElement)?.closest?.('#menu,#title')) return; e.preventDefault(); if (!e.repeat) { this.held.add(e.code); this.tapped |= b; } });
    addEventListener('keyup', e => this.held.delete(e.code)); addEventListener('pointerdown', e => { if (this.eager && !(e.target as HTMLElement)?.closest?.('#menu,#title,#skills,button')) this.tapped |= IN.a; }); addEventListener('blur', () => this.clear());
  }
  /** thumb controls: a stick that appears wherever the left thumb lands, and the skill buttons */
  bind(stick: HTMLElement, skills: HTMLElement) {
    for (const b of skills.querySelectorAll<HTMLElement>('button')) { const bit = Number(b.dataset.bit), off = () => { this.touch &= ~bit; b.classList.remove('down'); }; let hold = -1, x0 = 0, y0 = 0; const pull = document.createElement('div'), nub = document.createElement('i'); pull.className = 'pull'; pull.append(nub); if (bit === IN.b || bit === IN.c || bit === IN.s) b.append(pull);
      b.addEventListener('pointerdown', e => { e.preventDefault(); this.touch |= bit; this.tapped |= bit; b.classList.add('down'); /* in a 3D fight the finger may slide off the button to aim */ if (this.guide && pull.isConnected) { hold = e.pointerId; try { b.setPointerCapture(hold); } catch { /* it still taps */ } x0 = e.clientX; y0 = e.clientY; nub.style.transform = ''; this.drag = { bit, x: 0, y: 0, off: false }; } });
      b.addEventListener('pointermove', e => { const d = this.drag; if (e.pointerId !== hold || d?.bit !== bit) return; const sx = e.clientX - x0, sy = e.clientY - y0, r = this.cancel?.getBoundingClientRect(); d.x = this.turned ? sy : sx; d.y = this.turned ? -sx : sy; d.off = !!r && r.width > 0 && Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * 0.75; const k = Math.min(1, (pull.offsetWidth || 90) * 0.5 / Math.max(1, Math.hypot(d.x, d.y))); nub.style.transform = `translate(${d.x * k}px,${d.y * k}px)`; });
      b.addEventListener('pointercancel', () => { if (this.drag?.bit === bit) this.drag.off = true; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, e => { if (n === 'pointerleave' && hold === (e as PointerEvent).pointerId && b.hasPointerCapture(hold)) return; hold = -1; off(); }); }
    let id = -1, x0 = 0, y0 = 0; const knob = stick.firstElementChild as HTMLElement, DIR = IN.L | IN.R | IN.U | IN.D, end = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; this.ax = this.ay = 0; this.touch &= ~DIR; stick.classList.remove('on'); };
    stick.addEventListener('pointerdown', e => { e.preventDefault(); if (id >= 0) return; id = e.pointerId; stick.setPointerCapture(id); x0 = e.clientX; y0 = e.clientY; const r = stick.getBoundingClientRect(); stick.style.setProperty('--x', `${this.turned ? y0 - r.top : x0 - r.left}px`); stick.style.setProperty('--y', `${this.turned ? r.right - x0 : y0 - r.top}px`); knob.style.transform = ''; stick.classList.add('on'); });
    stick.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return; const sx = e.clientX - x0, sy = e.clientY - y0, l = Math.hypot(sx, sy), R = 46, k = l > R ? R / l : 1; if (k < 1) x0 += this.turned ? 0 : sx * (1 - k) * 0.5, y0 += this.turned ? sy * (1 - k) * 0.5 : 0; const dx = (this.turned ? sy : sx) * k, dy = (this.turned ? -sx : sy) * k; knob.style.transform = `translate(${dx}px,${dy}px)`;
      this.ax = dx / R; this.ay = -dy / R; let v = 0; if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 0.55) v |= dx > 0 ? IN.R : IN.L; if (Math.abs(dy) > 26 && Math.abs(dy) > Math.abs(dx) * 0.8) v |= dy < 0 ? IN.U : IN.D; this.tapped |= v & ~this.touch; this.touch = this.touch & ~DIR | v;
    });
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
  }
  /** the Jump button while he walks about: the same as Space */
  leap(b: HTMLElement) { b.addEventListener('pointerdown', e => { e.preventDefault(); this.tapped |= IN.a | IN.b; b.classList.add('down'); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('down')); }
  // ---- walking about: a stick with every direction in it, and turning the camera
  private ax = 0; private ay = 0; private lx = 0; private ly = 0; /** only while he walks about */ free = false; /** a 3D fight: the mouse turns the picture without a button held, and its left button is Basic Attack */ guide = false;
  /** only one button counts just now, so a tap or a click anywhere is as good as that button */ eager = false;
  /** drag the picture, or click it and move the mouse, to look around */
  looks(pic: HTMLElement) {
    let id = -1, x = 0, y = 0; const add = (dx: number, dy: number, k: number) => { this.lx += (this.turned ? dy : dx) * k; this.ly += (this.turned ? -dx : dy) * k; };
    pic.addEventListener('pointerdown', e => { if (!(this.free || this.guide) || id >= 0) return; id = e.pointerId; if (this.guide && e.pointerType === 'mouse' && e.button === 0) { this.touch |= IN.a; this.tapped |= IN.a; } x = e.clientX; y = e.clientY; if (e.pointerType === 'mouse') { try { void (pic.requestPointerLock?.() as unknown as Promise<void> | undefined)?.catch?.(() => {}); } catch { /* dragging still works */ } } });
    addEventListener('pointermove', e => { if (!(this.free || this.guide)) return; if (document.pointerLockElement) { add(e.movementX, e.movementY, 0.0028); return; } if (this.guide && e.pointerType === 'mouse') { if (pic.contains(e.target as Node)) add(e.movementX, e.movementY, 0.0034); return; } if (e.pointerId !== id) return; add(e.clientX - x, e.clientY - y, e.pointerType === 'mouse' ? 0.005 : 0.0075); x = e.clientX; y = e.clientY; });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if ((e as PointerEvent).pointerId !== id) return; id = -1; if (this.guide && (e as PointerEvent).pointerType === 'mouse') this.touch &= ~IN.a; });
  }
  /** let go of the mouse */
  release() { this.free = false; this.lx = this.ly = 0; if (document.pointerLockElement) document.exitPointerLock(); }
  private get pad() { return navigator.getGamepads?.().find(x => x); }
  get sprint() { return this.held.has('ShiftLeft') || this.held.has('ShiftRight') || !!this.pad?.buttons[7]?.pressed; }
  stick() { let x = this.ax, y = this.ay; const k = (...c: string[]) => c.some(q => this.held.has(q)) ? 1 : 0; x += k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'); y += k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'); const g = this.pad; if (g) { x += Math.abs(g.axes[0]) > 0.15 ? g.axes[0] : 0; y -= Math.abs(g.axes[1]) > 0.15 ? g.axes[1] : 0; } return { x, y }; }
  turnBy(dt: number) { const g = this.pad, k = (c: string) => this.held.has(c) ? 1 : 0; const r = [this.lx + (k('KeyE') - k('KeyQ')) * dt * 2.4 + (g && Math.abs(g.axes[2] ?? 0) > 0.15 ? g.axes[2] * dt * 2.8 : 0), this.ly + (g && Math.abs(g.axes[3] ?? 0) > 0.15 ? g.axes[3] * dt * 1.8 : 0)]; this.lx = this.ly = 0; return r; }
  /** 3D fights: a finger that aims a skill: how far it has gone from where it came down, and whether it is on the cross that calls it off */ drag: { bit: number; x: number; y: number; off: boolean } | null = null; cancel: HTMLElement | null = null;
  /** how far the mouse, a finger or the right stick has turned the picture in a 3D fight since the last call */
  aim(dt: number) { const g = this.pad, s = (i: number, k: number) => g && Math.abs(g.axes[i] ?? 0) > 0.15 ? g.axes[i] * dt * k : 0, r = [this.lx + s(2, 2.8), this.ly + s(3, 1.8)]; this.lx = this.ly = 0; return r; }
  /** a 3D fight begins or ends */ steer(on: boolean) { if (on === this.guide) return; this.guide = on; this.lx = this.ly = 0; this.touch &= ~IN.a; if (!on && !this.free && document.pointerLockElement) document.exitPointerLock(); }
  clear() { this.held.clear(); this.ax = this.ay = 0; this.tapped = 0; this.touch = 0; }
  /** what is pressed this frame, including taps shorter than a frame */
  read() {
    let v = this.touch; for (const k of this.held) v |= KEYS[k] ?? 0;
    const g = navigator.getGamepads?.().find(x => x); if (g) { let p = 0; for (const [i, b] of PAD) if (g.buttons[i]?.pressed) p |= b; const [x, y] = g.axes; if (x < -0.45) p |= IN.L; if (x > 0.45) p |= IN.R; if (y < -0.6) p |= IN.U; if (y > 0.6) p |= IN.D; v |= p; this.padPrev = p; }
    v |= this.tapped; this.tapped = 0; if ((v & 3) === 3) v &= ~3; return v;
  }
}
