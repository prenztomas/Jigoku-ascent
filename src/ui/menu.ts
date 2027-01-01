// Every menu of the game: the title, chapters, boss fights, training, settings and the pause menu. One sheet of ink, a plain list, one brushed mark.
// The game itself (main.ts) only answers the questions in Game; nothing in here knows about fights or the story.
import LOGO from './logo.svg?inline';
import { keep, opens, prefs, wear } from './prefs';
export interface Chapter { id: string; name: string }
export interface Circle { name: string; parts: Chapter[] }
export interface Boss { name: string; /** the part where he waits: locked until the story has been there */ part: string; /** straight to the fight, without the story */ go?: () => void }
export type Choice = [label: string, pick: () => void, on: () => boolean];
export interface Game {
  title: HTMLElement; menu: HTMLElement; thumbs: boolean; sound: () => void; hint: () => string;
  circles: Circle[]; bosses: Boss[]; films: [name: string, play: () => void][];
  fighters: [name: string, about: string, pick: () => void, on: () => boolean][];
  saved: () => string | null; /** the part he is in, or saved in */ here: () => string; play: () => void; chapter: (id: string) => void; train: () => void; wipe: () => void;
  quality: (n: number) => void; reflect: (on?: boolean) => boolean; paper: () => void; volume: () => void; full: () => { on: boolean; flip: () => void } | null;
  /** the pause menu: what can be done here besides the usual */ now: () => { letters?: [have: number, all: number]; town?: Choice[]; tools?: string; story: boolean; extra: [string, () => void][]; where: [small: string, big: string, todo: string] };
  moves: (to: HTMLElement) => void; letters: (to: HTMLElement) => void; tools: (to: HTMLElement) => void; resume: () => void; quit: () => void;
}
type Item = { t: string; small?: string; go?: () => void; off?: boolean; gap?: boolean; on?: boolean };
const el = <K extends keyof HTMLElementTagNameMap>(k: K, c = '', t = '') => { const e = document.createElement(k); if (c) e.className = c; if (t) e.textContent = t; return e; };
export class Menus {
  private back: (() => void) | null = null; private host: HTMLElement; private ready = false; private order: string[];
  constructor(private g: Game) { this.host = g.title; this.order = g.circles.flatMap(c => c.parts.map(p => p.id)); wear(); addEventListener('keydown', e => this.key(e), true); this.title(); }
  get open() { return !this.g.title.hidden || !this.g.menu.hidden; }
  /** everything is loaded: the lists come alive */
  live() { this.ready = true; if (!prefs.far) { const s = this.g.saved(); if (s) { prefs.far = s; keep(); } } this.title(); }
  /** the story was saved in this part. Skipping ahead as a developer doesn't count as having played there */
  reached(id: string) { if (!prefs.dev && this.order.indexOf(id) > this.order.indexOf(prefs.far)) { prefs.far = id; keep(); } }
  private locked(id: string) { return !prefs.dev && this.order.indexOf(id) > Math.max(0, this.order.indexOf(prefs.far)); }
  // ---- the pieces
  private page(kind: string, back: (() => void) | null, ...parts: (HTMLElement | null)[]) { const p = el('div', `page ${kind}`); p.append(...parts.filter(x => x !== null)); this.back = back; this.host.replaceChildren(p); const f = p.querySelector<HTMLElement>('.ls .on') ?? p.querySelector<HTMLElement>('button:not(:disabled)'); if (!this.g.thumbs) f?.focus({ preventScroll: true }); return p; }
  private press(b: HTMLButtonElement, go: () => void) { b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); this.g.sound(); go(); }); return b; }
  /** fixed: the mark stays on the chosen one instead of following the pointer */
  private list(items: Item[], fixed = false) {
    const u = el('div', 'ls'), all: HTMLButtonElement[] = []; let first = true;
    for (const i of items) { const b = this.press(el('button', i.gap ? 'gap' : ''), () => i.go?.()); b.append(el('span', '', i.t)); if (i.small) b.append(el('small', '', i.small)); b.disabled = !!i.off; if (fixed ? i.on : first && !i.off) { b.classList.add('on'); first = false; } if (!fixed) for (const n of ['pointerenter', 'focus']) b.addEventListener(n, () => { if (!b.disabled) for (const o of all) o.classList.toggle('on', o === b); }); all.push(b); u.append(b); }
    return u;
  }
  private choice(opts: Choice[], again: () => void) { const d = el('div', 'op'); for (const [t, f, on] of opts) { const b = this.press(el('button', on() ? 'on' : '', t), () => { f(); again(); }); b.setAttribute('aria-pressed', String(on())); d.append(b); } return d; }
  private row(name: string, c: HTMLElement | null, small = '') { const r = el('div', 'rw'), l = el('div', '', name); if (small) l.append(el('p', '', small)); r.append(l); if (c) r.append(c); return r; }
  private slide(name: string, get: () => number, set: (v: number) => void) { const i = el('input', 'sl'); i.type = 'range'; i.min = '0'; i.max = '100'; i.step = '5'; i.value = String(Math.round(get() * 100)); i.setAttribute('aria-label', name); const n = el('output', '', i.value), w = el('div', 'vol'); i.style.setProperty('--v', i.value + '%'); i.addEventListener('input', () => { set(Number(i.value) / 100); n.textContent = i.value; i.style.setProperty('--v', i.value + '%'); this.g.volume(); }); i.addEventListener('change', () => { keep(); this.g.sound(); }); w.append(i, n); return w; }
  private h(t: string) { return el('h1', '', t); }
  private out(f: () => void) { const b = this.press(el('button', 'back', this.g.thumbs ? 'Back' : ''), f); if (!this.g.thumbs) b.append(el('kbd', '', 'Esc'), 'Back'); return b; }
  // ---- title
  title() {
    this.host = this.g.title; const g = this.g, r = this.ready, saved = r && !!g.saved(), logo = el('img', 'lg'); logo.src = LOGO; logo.alt = 'Jigoku Ascent'; logo.draggable = false;
    const mode = el('div', 'mode'); mode.append(this.choice([['Players', () => { prefs.dev = false; keep(); }, () => !prefs.dev], ['Developer', () => { if (!prefs.dev) this.password(); }, () => prefs.dev]], () => { if (!this.host.querySelector('.askpw')) this.title(); }));
    this.page('ti', null, logo, el('span', 'beta', 'Beta'), this.list([{ t: !r ? 'Loading…' : saved ? 'Continue' : 'Play the story', go: () => g.play(), off: !r }, { t: 'Chapters', go: () => this.chapters(), off: !r }, { t: 'Boss fights', go: () => this.bosses(), off: !r }, { t: 'Training', go: () => this.training(), off: !r }, { t: 'Settings', go: () => this.settings(), off: !r }]), el('p', 'hintline', g.hint()), mode);
  }
  /** something went wrong at the start */
  broken(t: string) { const b = this.host.querySelector('.ls button span'); if (b) b.textContent = t; }
  private password() {
    const a = el('div', 'askpw'), f = el('form'), i = el('input'), no = el('p', 'no'); i.type = 'password'; i.inputMode = 'numeric'; i.autocomplete = 'off'; i.setAttribute('aria-label', 'Password');
    const yes = el('button', 'yes', 'Open'), x = this.press(el('button', '', 'Cancel'), () => this.title()), bs = el('div', 'bt'); yes.type = 'submit'; bs.append(yes, x); f.append(el('h2', '', 'Developer mode'), el('p', '', 'Opens every chapter, boss and testing tool.'), i, no, bs); a.append(f); this.host.firstElementChild!.append(a); this.back = () => this.title(); i.focus();
    f.addEventListener('submit', e => { e.preventDefault(); yes.disabled = true; opens(i.value).then(ok => { if (ok) { prefs.dev = true; keep(); this.g.sound(); this.title(); } else { no.textContent = 'That isn’t it. Try again.'; i.value = ''; i.focus(); } }).catch(() => { no.textContent = 'This browser can’t check the password.'; }).finally(() => { yes.disabled = false; }); });
  }
  // ---- chapters
  chapters(k?: number, back: () => void = () => this.title()) {
    const g = this.g, here = g.here(), C = g.circles, mine = Math.max(0, C.findIndex(c => c.parts.some(p => p.id === here))), n = k ?? mine, shut = (c: Circle) => this.locked(c.parts[0].id), rows = el('div', 'rows chp');
    if (n < C.length) C[n].parts.forEach((p, i) => { const off = this.locked(p.id), b = this.press(el('button', 'rw'), () => g.chapter(p.id)), l = el('span'); l.append(el('em', '', String(i + 1)), off ? 'Not reached yet' : p.name); b.append(l, el('small', '', off ? 'Locked' : p.id === here ? 'You are here' : prefs.dev && this.order.indexOf(p.id) > this.order.indexOf(prefs.far) ? '' : 'Played')); b.disabled = off; rows.append(b); });
    else g.films.forEach(([t, play], i) => { const b = this.press(el('button', 'rw'), play), l = el('span'); l.append(el('em', '', String(i + 1)), t); b.append(l, el('small', '', 'Watch')); rows.append(b); });
    const tabs: Item[] = C.map((c, i) => ({ t: shut(c) ? `${i + 1} Locked` : `${i + 1} ${c.name}`, off: shut(c), on: i === n, go: () => this.chapters(i, back) })); if (prefs.dev) tabs.push({ t: 'Films', on: n === C.length, gap: true, go: () => this.chapters(C.length, back) });
    this.page('full', back, this.h('Chapters'), this.list(tabs, true), rows, this.out(back), el('p', 'note', 'Your save moves to the chapter you start.'));
  }
  // ---- bosses
  bosses() {
    const back = () => this.title(), rows = el('div', 'rows chp one'); for (const b of this.g.bosses) { const off = this.locked(b.part), r = this.press(el('button', 'rw'), () => b.go ? b.go() : this.g.chapter(b.part)); r.append(el('span', '', off ? 'Not met yet' : b.name), el('small', '', off ? 'Locked' : b.go ? 'Straight to the fight' : 'Starts that chapter')); r.disabled = off; rows.append(r); }
    this.page('full', back, this.h('Boss fights'), rows, this.out(back));
  }
  // ---- training
  training() {
    const back = () => this.title(), F = this.g.fighters, now = F.find(f => f[3]()) ?? F[0], w = el('div', 'where'); w.append('Training with', el('b', '', now[0]), now[1], this.press(el('button', 'yes', 'Start'), () => this.g.train()));
    this.page('mid2', back, this.h('Training'), this.list(F.map(f => ({ t: f[0], on: f === now, go: () => { f[2](); this.training(); } })), true), w, this.out(back));
  }
  // ---- settings
  settings(tab = 0, back: () => void = () => this.title()) {
    const g = this.g, rows = el('div', 'rows'), again = () => this.settings(tab, back), flip = (get: () => boolean, set: (v: boolean) => void) => this.choice([['On', () => set(true), get], ['Off', () => set(false), () => !get()]], again);
    if (tab === 0) {
      rows.append(this.row('Picture quality', this.choice(['Sharpest', 'Balanced', 'Fast'].map((t, i) => [t, () => { prefs.sharp = i; keep(); g.quality(i); }, () => (prefs.sharp ?? (g.thumbs ? 1 : 0)) === i] as Choice), again), 'Choose Fast if the game stutters'), this.row('Wet floor reflections', flip(() => g.reflect(), v => { prefs.reflect = v; keep(); g.reflect(v); })), this.row('Paper print scenery', flip(() => prefs.paper, v => { prefs.paper = v; keep(); g.paper(); })));
      const f = g.full(); if (f) rows.append(this.row('Full screen', flip(() => f.on, v => { if (v !== g.full()!.on) { f.flip(); window.setTimeout(() => { if (rows.isConnected) again(); }, 350); } }))); if (g.thumbs) rows.append(this.row('Button size', this.choice((['small', 'medium', 'large'] as const).map(s => [s[0].toUpperCase() + s.slice(1), () => { prefs.size = s; keep(); wear(); }, () => prefs.size === s] as Choice), again))); else rows.append(this.row('Key hints', flip(() => prefs.keys, v => { prefs.keys = v; keep(); wear(); })));
    } else if (tab === 1) rows.append(this.row('Music', this.slide('Music', () => prefs.music, v => { prefs.music = v; })), this.row('Effects', this.slide('Effects', () => prefs.sfx, v => { prefs.sfx = v; }), 'Hits, steps and voices'));
    else if (tab === 2) for (const [a, b, c] of g.thumbs ? [['Move', 'Left thumb, anywhere on the left'], ['Dash', 'Flick the stick twice, or the Dash button in a 3D fight'], ['Guard', 'Slide away from the enemy'], ['Parry', 'Just before a hit lands'], ['Aim a skill', 'Hold it and slide, in a 3D fight'], ['Look around', 'Drag the picture']] : [['Move', 'W A S D or the arrow keys', ''], ['Basic Attack', 'F'], ['Main Skill', 'G'], ['Launcher', 'H'], ['Ultimate', 'J'], ['Parry, or jump while walking', 'Space'], ['Dash', 'Shift, or A or D twice'], ['Jump in a 3D fight', 'E'], ['Look at the enemy', 'R'], ['Switch fighter', '1 to 5'], ['Menu', 'Esc']]) rows.append(this.row(a, el('span', 'keyname', b), c));
    else {
      const id = g.saved(), at = id ? g.circles.findIndex(c => c.parts.some(p => p.id === id)) : -1, part = at >= 0 ? g.circles[at].parts.find(p => p.id === id)! : null; rows.append(this.row('Your save', el('span', 'keyname', part ? `Circle ${at + 1}, ${part.name}` : 'Nothing saved yet'), 'Kept on this device. The game saves by itself.'));
      if (part) { let sure = false; const b = this.press(el('button', 'danger', 'Erase'), () => { if (!sure) { sure = true; b.textContent = 'Really erase everything?'; return; } g.wipe(); prefs.far = ''; keep(); this.settings(tab, back); }); rows.append(this.row('Start over', b, 'Erases the story, letters and coins')); }
    }
    this.page('full', back, this.h('Settings'), this.list(['Picture', 'Sound', 'Controls', 'Saves'].map((t, i) => ({ t, on: i === tab, go: () => this.settings(i, back) })), true), rows, this.out(back));
  }
  // ---- pause
  pause() {
    this.host = this.g.menu; const g = this.g, n = g.now(), again = () => this.pause(), w = el('div', 'where'); w.append(n.where[0], el('b', '', n.where[1]), n.where[2]);
    const sheet = (title: string, fill: (to: HTMLElement) => void) => () => { const to = el('div', 'rows old'); fill(to); this.page('full', again, this.h(title), to, this.out(again)); };
    const items: Item[] = [{ t: 'Resume', go: g.resume }, { t: 'Moves', go: sheet('Moves', g.moves) }];
    if (n.letters) items.push({ t: 'Letters', small: `${n.letters[0]} of ${n.letters[1]}`, go: sheet('Letters', g.letters), off: !n.letters[0] });
    if (n.town) items.push({ t: 'Ogon-kyo', small: 'shop, tips, travel', go: () => this.page('mid2', again, this.h('Ogon-kyo'), this.list(n.town!.map(([t, f]) => ({ t, go: f }))), this.out(again)) });
    if (n.tools) items.push({ t: n.tools, go: sheet(n.tools, g.tools) }); if (n.story) items.push({ t: 'Chapters', go: () => this.chapters(undefined, again) });
    items.push({ t: 'Settings', go: () => this.settings(0, again) }); n.extra.forEach(([t, f], i) => items.push({ t, go: f, gap: !i })); items.push({ t: 'Main menu', go: g.quit, gap: !n.extra.length }); this.page('mid2' + (items.length > 8 ? ' many' : ''), () => g.resume(), this.h('Paused'), this.list(items), w);
  }
  // ---- keys
  private key(e: KeyboardEvent) {
    if (!this.open || document.querySelector('.reel:not([hidden]),.picker')) return; const typing = (e.target as HTMLElement)?.tagName === 'INPUT' && (e.target as HTMLInputElement).type !== 'range'; e.stopPropagation();
    if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) this.back?.(); return; } if (typing) return;
    const d = ({ ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] } as Record<string, [number, number]>)[e.code]; if (!d) return; if ((e.target as HTMLElement)?.tagName === 'INPUT' && d[0]) return; e.preventDefault(); this.move(d[0], d[1]);
  }
  private move(x: number, y: number) {
    const all = [...this.host.querySelectorAll<HTMLElement>('button:not(:disabled),input')].filter(b => b.offsetParent), was = document.activeElement as HTMLElement, c = (b: HTMLElement) => { const r = b.getBoundingClientRect(); return [x ? r.left + r.width / 2 : r.left, r.top + r.height / 2]; }; if (!all.includes(was)) { (this.host.querySelector<HTMLElement>('.ls .on') ?? all[0])?.focus(); return; }
    const [a, b] = c(was); let best: HTMLElement | null = null, least = 1e9; for (const o of all) { if (o === was) continue; const [p, q] = c(o), on = (p - a) * x + (q - b) * y, off = Math.abs((p - a) * y + (q - b) * x); if (on < 4) continue; const s = on + off * (x ? 5 : 2.5); if (s < least) { least = s; best = o; } } best?.focus(); best?.scrollIntoView({ block: 'nearest' });
  }
}
