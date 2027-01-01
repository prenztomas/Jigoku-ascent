// C4. The shop, Piko's board and the train map, in one set of papers that lies over the game. From the menu once Circle 4 is over, or from the people in the city.
import './market.css';
import type { Hero } from '../engine/moves';
import { FORMS, FORM_IDS } from '../engine/forms';
import { SCROLLS, type ScrollId } from './scrolls';
import { HUBS, TIPS } from './circle4d';
export type Panel4 = 'shop' | 'tips' | 'travel';
export interface Wallet { purse?: number; luck?: number; done: string[]; letters: number[]; /** hired for the next job */ mate?: Hero; /** noodles eaten: the Ultimate is ready when the next fight starts */ fed4?: boolean }
const el = (c: string, t = '') => { const d = document.createElement('div'); d.className = c; d.textContent = t; return d; };
const PRICES: Partial<Record<ScrollId, number>> = { husk: 350, red: 450, drum: 550 }, FORM = 800, LUCK = 150, LUCKS = 3, HIRE = 250, BOWL = 90;
const CREW: [Hero, string, string][] = [[1, 'Nishoto', 'He’ll want it in writing.'], [2, 'Cecilia', 'She says the money’s for the candles.'], [5, 'Agario', 'Half now. Half when nobody’s looking.'], [6, 'Mikouri', 'Will also accept cake.'], [9, 'Kanor', 'He tried to give it back.'], [17, 'Leto', 'Count your change.'], [0, 'Kaouma', 'For when somebody else leads.']];
export class Market {
  root = el('market'); on = false; private tab: Panel4 = 'tips'; private circle = 4;
  constructor(private o: { bag: () => Wallet; save: () => void; sound: (n: string) => void; eyes: (h: Hero) => string; /** every note and letter of a Circle: found, and how many there are */ notes: (c: number) => [number, number]; go: (part: string) => void; shut: () => void }) { this.root.hidden = true; for (const k of ['pointerdown', 'click'] as const) this.root.addEventListener(k, e => e.stopPropagation()); addEventListener('keydown', e => { if (this.on && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.close(); } }, true); }
  open(tab: Panel4) { this.on = true; this.tab = tab; this.root.hidden = false; this.o.sound('swish'); this.draw(); this.root.querySelector<HTMLElement>('.tabs .on')?.focus(); }
  close(quiet = false) { if (!this.on) return; this.on = false; this.root.hidden = true; if (!quiet) { this.o.sound('ui'); this.o.shut(); } }
  private buy(price: number, f: (b: Wallet) => void) { const b = this.o.bag(); if ((b.purse ?? 0) < price) { this.o.sound('tin'); return; } b.purse = (b.purse ?? 0) - price; f(b); this.o.save(); this.o.sound('coin'); this.draw(); }
  private button(t: string, f: () => void, off = false) { const b = document.createElement('button'); b.textContent = t; b.disabled = off; b.addEventListener('click', f); return b; }
  private draw() {
    const b = this.o.bag(), top = el('top'), tabs = el('tabs'), body = el('body'); tabs.setAttribute('role', 'tablist');
    for (const [k, t] of [['tips', 'Tip board'], ['shop', 'Shop'], ['travel', 'Travel']] as const) { const x = this.button(t, () => { this.tab = k; this.o.sound('ui'); this.draw(); }); x.setAttribute('role', 'tab'); x.setAttribute('aria-selected', String(k === this.tab)); x.classList.toggle('on', k === this.tab); tabs.append(x); }
    const purse = el('coins'); purse.append(el('c'), document.createTextNode((b.purse ?? 0).toLocaleString('en'))); const shut = this.button('Close', () => this.close()); shut.className = 'shut'; top.append(tabs, purse, shut); this.root.replaceChildren(top, body); body.className = `body ${this.tab}`; this[this.tab](body, b);
  }
  private tips(body: HTMLElement, b: Wallet) {
    const row = el('circles'), list = el('slips'); for (const c of [4, 3, 2, 1]) { const l = TIPS.filter(t => t.circle === c), n = l.filter(t => !b.done.includes(t.id)).length, x = this.button(`Circle ${c}`, () => { this.circle = c; this.o.sound('ui'); this.draw(); }); x.append(el('n', n ? String(n) : '✓')); x.classList.toggle('on', c === this.circle); row.append(x); }
    TIPS.filter(t => t.circle === this.circle).sort((p, q) => +b.done.includes(p.id) - +b.done.includes(q.id)).forEach((t, i) => { const did = b.done.includes(t.id), s = el(`slip s${i % 5}${did ? ' did' : ''}${t.big ? ' big' : ''}`), foot = el('foot'); s.append(el('from', t.from), el('nm', t.name), el('tx', t.text)); foot.append(el('pay', did ? `Done. Again for ${Math.round(t.pay / 4)}` : `Pays ${t.pay}`), this.button(did ? 'Again' : 'Take it', () => { this.close(true); this.o.go(t.id); })); s.append(foot); list.append(s); });
    const [n, of] = this.o.notes(this.circle); const q = el('slip note'); q.append(el('from', 'Nobody in particular'), el('nm', n >= of ? 'All the paper is found' : 'Loose paper'), el('tx', n >= of ? `All ${of} notes of Circle ${this.circle} are in your pocket.` : `${n} of ${of} notes of Circle ${this.circle} found. The rest are still lying about.`)); list.append(q); body.append(row, list);
  }
  private shop(body: HTMLElement, b: Wallet) {
    const grid = el('shelf'), item = (ink: string, sign: string, name: string, about: string, price: number, have: string, f: (w: Wallet) => void, pic = '') => { const e = el('item'), s = el('sign', sign), foot = el('foot'); e.style.setProperty('--ink', ink); if (pic) { s.className = 'sign pic'; s.textContent = ''; s.style.backgroundImage = `url(${pic})`; } foot.append(el('pay', have || String(price)), this.button(have ? 'Yours' : (b.purse ?? 0) < price ? `${price - (b.purse ?? 0)} short` : 'Buy', () => this.buy(price, f), !!have || (b.purse ?? 0) < price)); e.append(s, el('nm', name), el('tx', about), foot); grid.append(e); };
    const head = (t: string) => grid.append(el('head', t)); head('Scrolls'); const owns = (i: string) => b.done.includes('scroll_' + i);
    item('#f0b030', '福', 'Lucky Scroll', `Works once. Better odds at one table, or at the cat’s machine. You have ${b.luck ?? 0}.`, LUCK, (b.luck ?? 0) >= LUCKS ? `${LUCKS} is plenty` : '', w => { w.luck = (w.luck ?? 0) + 1; });
    for (const i of ['husk', 'red', 'drum'] as const) item(SCROLLS[i].color, SCROLLS[i].kanji, SCROLLS[i].name, SCROLLS[i].about, PRICES[i]!, owns(i) ? 'In your bag' : '', w => { w.done.push('scroll_' + i); });
    for (const i of FORM_IDS) item(SCROLLS[i].color, SCROLLS[i].kanji, SCROLLS[i].name, FORMS[i].about, FORM, owns(i) ? 'In your bag' : '', w => { w.done.push('scroll_' + i); });
    head('Somebody to fight beside you, for one job'); for (const [h, n, t] of CREW) item('#37b083', '', n, t, HIRE, b.mate === h ? 'Hired' : b.mate !== undefined ? 'One at a time' : '', w => { w.mate = h; }, this.o.eyes(h));
    head('From the noodle shop'); item('#ff7a4a', '麺', 'A bowl at Tama’s', 'Eat it now. Your Ultimate is ready the moment the next fight starts.', BOWL, b.fed4 ? 'You’re full' : '', w => { w.fed4 = true; }); body.append(grid);
  }
  private travel(body: HTMLElement, b: Wallet) { const line = el('rail4'); for (const h of HUBS) { const e = el(`stop c${h.circle}`), left = TIPS.filter(t => t.circle === h.circle && !b.done.includes(t.id)).length; e.append(el('no', String(h.circle)), el('nm', h.name), el('tx', h.small), el('left', left ? `${left} ${left === 1 ? 'tip' : 'tips'} waiting` : 'Nothing left to do. Go anyway'), this.button('Go', () => { this.close(true); this.o.go(h.id); })); line.append(e); } body.append(line, el('small', 'Pick three people when you get there. Everything in your purse and your bag comes along.')); }
}
