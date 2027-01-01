// The five skill buttons: a round picture of the move itself, dark while it recharges, with the seconds left counting down on top.
// The same buttons are key hints on a computer and thumb buttons on a phone. The pictures are painted by tools/icons.mjs.
import { HAUL_CD, HARVEST, HARVEST_CD, FIST_WINDOW, ULT_CD, IN, PURSUIT_CD, GALE_CD, RECAST_WINDOW, BASICS, gathered, type Fighter } from '../engine/sim';
import { GREEN, STORM } from '../engine/forms';
import { RIDE } from '../engine/ride';
import { MOVES, type Hero } from '../engine/moves';
import L1 from '../icons/L1.webp'; import H1 from '../icons/H1.webp'; import H4 from '../icons/H4.webp'; import U1 from '../icons/U1.webp'; import S1 from '../icons/S1.webp'; import S2 from '../icons/S2.webp'; import PA from '../icons/P.webp';
export const SLOTS = [['Basic Attack', 'F', 'L', IN.a], ['Main Skill', 'G', 'H', IN.b], ['Launcher', 'H', 'U', IN.c], ['Ultimate', 'J', 'S', IN.s]] as const;
/** one more button, only for Mang Kanor: the blessing in his passive, given when he chooses */ export const HEAL = ['Blessing', 'K', 'G', IN.h] as const;
import nL1 from '../icons/nL1.webp'; import nLg from '../icons/nLg.webp'; import nH1 from '../icons/nH1.webp'; import nHg from '../icons/nHg.webp'; import nU1 from '../icons/nU1.webp'; import nS1 from '../icons/nS1.webp'; import nP from '../icons/nP.webp';
import cL1 from '../icons/cL1.webp'; import cH1 from '../icons/cH1.webp'; import cU1 from '../icons/cU1.webp'; import cS1 from '../icons/cS1.webp'; import cP from '../icons/cP.webp';
import aL1 from '../icons/aL1.webp'; import aH1 from '../icons/aH1.webp'; import aU1 from '../icons/aU1.webp'; import aS1 from '../icons/aS1.webp'; import aS2 from '../icons/aS2.webp'; import aP from '../icons/aP.webp';
import kL1 from '../icons/kL1.webp'; import kH1 from '../icons/kH1.webp'; import kU1 from '../icons/kU1.webp'; import kS1 from '../icons/kS1.webp'; import kG1 from '../icons/kG1.webp'; import kP from '../icons/kP.webp';
import fL1 from '../icons/fL1.webp'; import fH1 from '../icons/fH1.webp'; import fU1 from '../icons/fU1.webp'; import fS1 from '../icons/fS1.webp'; import fP from '../icons/fP.webp';
import eL1 from '../icons/eL1.webp'; import eH1 from '../icons/eH1.webp'; import eU1 from '../icons/eU1.webp'; import eS1 from '../icons/eS1.webp'; import eP from '../icons/eP.webp';
const ART: Record<string, string> = { L1, H1, H4, U1, S1, S2, P: PA, nL1, nLg, nH1, nHg, nU1, nS1, nP, cL1, cH1, cU1, cS1, cP, aL1, aH1, aU1, aS1, aS2, aP, fL1, fH1, fU1, fS1, fP, kL1, kH1, kU1, kS1, kG1, kP, eL1, eH1, eU1, eS1, eP };
/** what comes before the names of each fighter's pictures */ const OWN: Record<Hero, string> = { 0: '', 1: 'n', 2: 'c', 5: 'a', 6: 'f', 9: 'k', 17: 'e' };
/** Whole seconds, then tenths for the last one */
export const countdown = (frames: number) => frames > 60 ? String(Math.ceil(frames / 60)) : (Math.ceil(frames / 6) / 10).toFixed(1);
interface Tile { b: HTMLButtonElement; art: Record<string, HTMLImageElement>; num: HTMLElement; pips: HTMLElement; was: string }
export class Skills {
  private tiles: Tile[] = [];
  private form = '-'; constructor(private root: HTMLElement) {
    for (const [name, key, slot, bit] of [...SLOTS, ['Parry', 'Space', 'P', IN.a | IN.b] as const, HEAL]) {
      const el = <K extends keyof HTMLElementTagNameMap>(k: K) => document.createElement(k), b = el('button'), face = el('div'), sweep = el('i'), t = el('span'), k = el('kbd'), num = el('strong'), pips = el('em'), art: Record<string, HTMLImageElement> = {};
      // every picture a slot can show is loaded at the start, so a change of move never blinks
      for (const id of Object.keys(ART).filter(id => id.replace(/^[ncafke]/, '')[0] === slot)) { const im = art[id] = el('img'); im.src = ART[id]; im.alt = ''; im.draggable = false; face.append(im); }
      b.dataset.bit = String(bit); b.dataset.slot = slot; b.tabIndex = -1; b.setAttribute('aria-label', name); t.textContent = name; k.textContent = key; face.append(sweep); b.append(face, num, pips, k, t); root.append(b); const tile = { b, art, num, pips, was: '' }; this.tiles.push(tile); 
    }
  }
  private who: Hero = 0;
  hero(h: Hero) { this.who = h; this.show(this.tiles[4], OWN[h] + 'P'); this.tiles[5].b.hidden = h !== 9; }
  /** guns: Nishoto's first two buttons show his pistols while the enemy is at mid range */
  update(p: Fighter, guns: boolean, riding = false, mate?: Fighter) { const kanor = this.who === 9 ? p : mate?.hero === 9 ? mate : null, heal = this.tiles[5].b; if (heal.hidden === !!kanor) heal.hidden = !kanor;
    const [L, H, U, S, , G] = this.tiles, n = this.who === 1, own = OWN[this.who], cd = this.who === 17 ? HAUL_CD : this.who === 9 ? HARVEST_CD : this.who === 5 ? GALE_CD : PURSUIT_CD, open = p.rc > 0, chain = p.sr > 0, storm = p.storm > 0, call = p.pocket === 'kaima' && !chain; /* FORMS */ if (this.form !== p.form) { this.form = p.form; this.root.dataset.form = p.form; }
    const breath = p.st === 'move' ? 0 : p.lull, wind = gathered(p); if (wind >= 0) this.show(L, own + 'L1', 1 - wind, '', 0, wind >= 1 ? 'loaded' : 'again'); else this.show(L, n && guns ? 'nLg' : own + 'L1', breath / BASICS[this.who].whole, '', 0, breath > 0 ? 'wait' : 'ready'); this.show(U, own + 'U1'); if (kanor) { const out = kanor.hp <= 0; this.show(G, 'kG1', out ? 1 : kanor.gcd / HARVEST.cd, !out && kanor.gcd > 0 ? countdown(kanor.gcd) : '', 0, out || kanor.gcd > 0 ? 'wait' : 'ready'); }
    if (storm) this.show(H, own + 'H1', 1 - p.storm / STORM.window, '', 1, 'again'); else this.show(H, n && guns ? 'nHg' : open && p.rc === 3 ? 'H4' : own + 'H1', open ? 1 - p.rcT / RECAST_WINDOW : p.cd > 0 ? p.cd / cd : 0, !open && p.cd > 0 ? countdown(p.cd) : '', open ? 4 - p.rc : 0, open ? 'again' : p.cd > 0 ? 'wait' : 'ready');
    if (p.sealed) this.show(S, own + 'S1', 0, '封', 0, 'sealed'); else if (call && p.ucd <= 0) this.show(S, own + 'S1', 0, '', -2, 'again'); else this.show(S, p.form === 'reiki' ? 'S1' : riding || chain && this.who === 5 ? 'aS2' : chain ? 'S2' : own + 'S1', riding ? 0 : chain ? 1 - p.sr / (p.form === 'reiki' ? GREEN.window : this.who === 5 ? RIDE.window : FIST_WINDOW) : p.ucd / ULT_CD, !chain && !riding && p.ucd > 0 ? countdown(p.ucd) : '', chain || riding ? -1 : 0, chain || riding ? 'again' : p.ucd > 0 ? 'wait' : 'ready');
  }
  /** fill: how much of the wait is left, 0 to 1. pips: presses left, or -1 for one last big one */
  private show(t: Tile, id: string, fill = 0, text = '', pips = 0, state = 'ready') {
    const f = Math.round(Math.min(1, fill) * 200) / 200, key = id + f + text + pips + state; if (t.was === key) return; t.was = key;
    for (const k in t.art) t.art[k].hidden = k !== id; t.b.style.setProperty('--f', String(f)); t.num.textContent = text; t.pips.textContent = pips === -2 ? 'Kaima!' : pips < 0 ? 'Again!' : '●'.repeat(pips); t.b.dataset.state = state;
  }
}
