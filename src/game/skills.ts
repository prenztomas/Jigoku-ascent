// The four skill buttons and the parry button. The same tiles are key hints on a computer and thumb buttons on a phone.
import { BREAKER_CD, IN, PURSUIT_CD, RECAST_WINDOW, type Fighter } from '../engine/sim';
import { KIT, MOVES } from '../engine/moves';
export const SLOTS = [['Basic Attack', 'F', 'L', IN.a], ['Main Skill', 'G', 'H', IN.b], ['Launcher', 'H', 'U', IN.c], ['Ultimate', 'J', 'S', IN.s]] as const;
export class Skills {
  private tiles: { b: HTMLButtonElement; sweep: HTMLElement; num: HTMLElement; pips: HTMLElement }[] = []; private was = ['', '', '', ''];
  constructor(root: HTMLElement) {
    for (const [name, key, slot, bit] of [...SLOTS, ['Parry', 'Space', 'P', IN.a | IN.b] as const]) {
      const b = document.createElement('button'), sweep = document.createElement('i'), t = document.createElement('span'), k = document.createElement('kbd'), num = document.createElement('strong'), pips = document.createElement('em');
      b.dataset.bit = String(bit); b.dataset.slot = slot; b.tabIndex = -1; t.textContent = name; k.textContent = key; b.append(sweep, t, k, num, pips); root.append(b); if (slot !== 'P') this.tiles.push({ b, sweep, num, pips });
    }
  }
  update(p: Fighter) {
    const need = MOVES[KIT.S[p.kit[3]]].cost ?? 100, open = p.rc > 0, chain = p.st === 'move' && p.mv === 'S1';
    this.show(1, open ? 1 - p.rcT / RECAST_WINDOW : p.cd > 0 ? p.cd / (KIT.H[p.kit[1]] === 'H1' ? PURSUIT_CD : BREAKER_CD) : 0, !open && p.cd > 0 ? (p.cd / 60).toFixed(1) : '', open ? 4 - p.rc : 0, open ? 'again' : p.cd > 0 ? 'wait' : 'ready');
    this.show(3, chain ? 0 : Math.max(0, 1 - p.sin / need), !chain && p.sin < need ? Math.floor(p.sin / need * 100) + '%' : '', chain ? 1 : 0, chain ? 'again' : p.sin < need ? 'wait' : 'ready');
  }
  private show(i: number, fill: number, text: string, pips: number, state: string) {
    const f = Math.round(Math.min(1, fill) * 100), key = f + text + pips + state; if (this.was[i] === key) return; this.was[i] = key;
    const t = this.tiles[i]; t.sweep.style.transform = `scaleY(${f / 100})`; t.num.textContent = text; t.pips.textContent = '●'.repeat(pips); t.b.dataset.state = state;
  }
}
