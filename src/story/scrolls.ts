// C3. Scrolls: found on the way, one of them can be opened in every big fight. Each does one thing, for a short while. Only in the story.
import './scrolls.css';
import type { Fighter, Sim } from '../engine/sim';
import { FORMS, FORM_IDS, type FormId } from '../engine/forms';
export type ScrollId = 'husk' | 'red' | 'drum' | FormId; /** FORMS: does this one turn somebody into something, for the rest of the fight? */ const changes = (i: ScrollId): i is FormId => i in FORMS;
const SIGN: Record<FormId, [string, string]> = { reiki: ['霊', '#2fc986'], kaima: ['魁', '#e0182f'], guardian: ['守', '#d39a1c'], fujin: ['風', '#7d93a8'], astral: ['月', '#6d82e0'] }, FORM_SCROLLS = Object.fromEntries(FORM_IDS.map(i => [i, { name: FORMS[i].name + ' Scroll', kanji: SIGN[i][0], color: SIGN[i][1], about: FORMS[i].about, last: 1 }])) as Record<FormId, { name: string; kanji: string; color: string; about: string; last: number }>;
export const SCROLLS: Record<ScrollId, { name: string; kanji: string; color: string; about: string; /** how long it lasts, in frames */ last: number }> = { ...FORM_SCROLLS,
  husk: { name: 'Husk Scroll', kanji: '殻', color: '#5fae6a', about: 'Hits only do half for 12 seconds.', last: 720 },
  red: { name: 'Red Ink Scroll', kanji: '朱', color: '#e0342f', about: 'Everything you land hurts half as much again for 10 seconds.', last: 600 },
  drum: { name: 'Thunder Drum Scroll', kanji: '雷', color: '#f0b830', about: 'Strikes every enemy at once.', last: 50 } };
const ORDER: ScrollId[] = [...FORM_IDS, 'husk', 'red', 'drum'], RULE = { shield: 0.5, extra: 0.5, bolt: 260, boss: 0.11 };
const el = (c: string, t = '') => { const d = document.createElement('div'); d.className = c; d.textContent = t; return d; };
export class Scrolls {
  root = document.createElement('div'); private b = document.createElement('button'); private swap = document.createElement('button'); private ring = el('ring'); private big = el('kan'); private word = el('word');
  private id: ScrollId = 'husk'; private left = 0; private used = false; private shown = false; private fight: unknown = null; private hp = new Map<Fighter, number>(); private told = 0; private had: ScrollId[] = [];
  constructor(private o: { open: (id: ScrollId, s: Sim) => void; sound: (n: string) => void }) {
    this.root.className = 'scrolls'; this.root.hidden = true; const k = document.createElement('kbd'); k.textContent = 'T'; this.b.className = 'use'; this.b.append(this.ring, this.big, k); this.swap.className = 'swap'; this.swap.textContent = '⟳'; this.swap.setAttribute('aria-label', 'Another scroll'); this.root.append(this.b, this.swap, this.word);
    for (const [q, f] of [[this.b, () => this.want = true], [this.swap, () => this.turn()]] as const) q.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(); });
    addEventListener('keydown', e => { if (!this.shown || e.repeat) return; if (e.code === 'KeyT') this.want = true; else if (e.code === 'KeyY') this.turn(); });
  }
  private want = false; private tries = 0; private hero: unknown = -1;
  private turn() { if (this.used || this.had.length < 2) return; this.id = this.had[(this.had.indexOf(this.id) + 1) % this.had.length]; this.told = 240; this.o.sound('step'); this.draw(); }
  private draw() { const S = SCROLLS[this.id]; this.root.style.setProperty('--ink', S.color); this.big.textContent = S.kanji; this.word.replaceChildren(el('n', S.name), el('a', S.about)); this.swap.hidden = this.used || this.had.length < 2; this.root.classList.toggle('spent', this.used && this.left <= 0); this.root.classList.toggle('live', this.left > 0); this.root.classList.toggle('form', changes(this.id)); }
  /** every frame of a story fight. fight: which one, or null when there is none that is big enough */
  tick(s: Sim, fight: unknown, done: string[]) {
    const who = s.p[0].hero; if (fight !== this.fight || who !== this.hero && !this.used) { this.hero = who; this.fight = fight; this.left = 0; this.used = this.want = false; this.hp.clear(); this.had = ORDER.filter(i => done.includes('scroll_' + i) && (!changes(i) || FORMS[i].hero === who)); this.id = this.had[0] ?? 'husk'; this.told = 420; this.draw(); }
    const on = !!fight && this.had.length > 0; if (on !== this.shown) { this.shown = on; this.root.hidden = !on; } if (!on) return;
    if (this.told > 0) this.told--; this.root.classList.toggle('told', this.told > 0 && !this.used);
    const me = s.p[0]; if (this.want && !this.used && changes(this.id) && me.hp > 0) { // FORMS. Kaima waits behind his Ultimate; the others begin at once, or as soon as both feet are on the ground
      const id = this.id; if (id === 'kaima' && !me.form) { me.pocket = 'kaima'; me.ucd = 0; this.o.open(id, s); } else if (me.form !== id) { me.call = id; if (++this.tries > 45) { me.call = ''; this.want = false; this.tries = 0; } return; }
      this.want = false; this.tries = 0; this.used = true; this.told = 0; this.draw(); return; }
    if (this.want && !this.used && me.hp > 0) { this.used = true; this.left = SCROLLS[this.id].last; this.told = 0; this.o.open(this.id, s); if (this.id === 'drum') for (const p of s.p.slice(1)) if (!p.out && p.hp > 0) { const n = p.max > 1000 ? p.max * RULE.boss : RULE.bolt; p.hp = Math.max(1, p.hp - Math.round(n)); } this.draw(); } this.want = false;
    me.husk = this.left > 0 && this.id === 'husk' ? 1 - RULE.shield : undefined; // so that it also counts for the blow that would have been the last
    // what everybody lost since the last frame: more of it for them, less of it for him
    if (this.left > 0) { this.left--; this.ring.style.setProperty('--f', String(1 - this.left / SCROLLS[this.id].last)); if (!this.left) this.draw(); if (this.id !== 'drum') s.p.forEach((p, i) => { const was = this.hp.get(p), d = was === undefined || p.out ? 0 : was - p.hp; if (d <= 0 || p.hp <= 0) return; if (i > 0 && this.id === 'red') p.hp = Math.max(1, p.hp - Math.round(d * RULE.extra)); }); }
    this.hp.clear(); for (const p of s.p) if (!p.out) this.hp.set(p, p.hp);
  }
  hide() { this.fight = null; this.shown = false; this.root.hidden = true; this.left = 0; }
}
/** the paper rolls open over the picture for a moment */
export function unroll(game: HTMLElement, id: ScrollId) { const S = SCROLLS[id], r = el('unroll'); r.style.setProperty('--ink', S.color); r.append(el('paper'), el('sign', S.kanji), el('name', S.name)); game.append(r); setTimeout(() => r.remove(), 1000); }
