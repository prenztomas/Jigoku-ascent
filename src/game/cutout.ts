// Fight call-outs built like a ransom note: every letter is its own paper card, tilted, in a mixed face, in the fighter's colour.
/** one fighter's papers: the accent, and a second accent for the odd card */
export interface Papers { a: string; b: string }
export const KAOUMA: Papers = { a: '#17a566', b: '#17a566' }, KAIMA: Papers = { a: '#e0182f', b: '#7a2bd0' }, NISHOTO: Papers = { a: '#9c5a1e', b: '#d39a1c' }, RAGE: Papers = { a: '#d0142c', b: '#d0142c' }, CECILIA: Papers = { a: '#2f86dc', b: '#d6992a' }, AGARIO: Papers = { a: '#1f6fd0', b: '#d6a42a' }, MIKOURI: Papers = { a: '#e0457f', b: '#e2a024' }, KANOR: Papers = { a: '#c98a14', b: '#6d7f2a' }, LETO: Papers = { a: '#c8380e', b: '#3a1614' }, WARDEN: Papers = { a: '#c8892e', b: '#c8892e' };
const INK = '#0a0a0c', PAPER = '#f7f3e8';
const FACES: [family: string, size: number][] = [['"Alfa Slab One"', 0.92], ['"Anton"', 1.08], ['"Abril Fatface"', 1.1], ['"Dela Gothic One"', 0.88], ['"Zen Kaku Gothic New"', 1.08]];
/** the same words always get the same cards, so a call-out becomes something you recognise */
function dice(t: string) { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
/** fill an element with cards. `slam` is how hard they land (1 a jab, 2 a finisher), `ms` how long they stay (0 = until replaced) */
export function cutout(el: HTMLElement, text: string, p: Papers, slam = 1, ms = 0) {
  // cards are for a few big letters. A whole sentence is cut out of the paper in one piece instead, so it can be read at a glance
  const long = text.replace(/ /g, '').length > 22; el.classList.toggle('strip', long); if (long) { const w = document.createElement('span'); w.textContent = text; w.style.setProperty('--ac', p.a); el.setAttribute('aria-label', text); el.classList.add('cutout'); el.style.setProperty('--stay', `${ms ? Math.max(ms, 1300) : 0}ms`); el.classList.toggle('gone', ms > 0); el.replaceChildren(w); return; }
  const r = dice(text), words = text.split(' '); let i = 0, face = -1, tone = -1; const total = text.replace(/ /g, '').length;
  el.setAttribute('aria-label', text); el.classList.add('cutout'); el.style.setProperty('--slam', String(1.4 + slam * 0.7)); el.style.setProperty('--stay', `${ms}ms`); el.classList.toggle('gone', ms > 0);
  el.replaceChildren(...words.map((w, wi) => {
    const row = document.createElement('span'); row.className = 'word'; row.ariaHidden = 'true';
    row.append(...[...w].map((ch, k) => {
      const c = document.createElement('i'), n = document.createElement('b'); let f = Math.floor(r() * FACES.length); if (f === face) f = (f + 1) % FACES.length; face = f;
      // mostly black cards, now and then a white one; the first letter of the line is the big coloured card
      const first = wi === 0 && k === 0, x = r(); let t = first ? 2 : x < 0.56 ? 0 : x < 0.76 ? 1 : x < 0.9 ? 2 : 3; if (t === tone && t !== 0) t = 0; tone = t; const accent = r() < 0.4 ? p.b : p.a;
      const [bg, fg] = t === 0 ? [INK, PAPER] : t === 1 ? [PAPER, INK] : t === 2 ? [first ? p.a : accent, PAPER] : [INK, accent], size = first ? 1.42 : k === 0 ? 1.16 : 0.86 + r() * 0.24;
      n.textContent = first || r() < 0.72 ? ch.toUpperCase() : ch; n.style.cssText = `font-family:${FACES[f][0]},"Dela Gothic One",sans-serif;font-size:${FACES[f][1]}em;background:${bg};color:${fg};border-color:${t === 1 ? INK : PAPER}`;
      c.style.cssText = `font-size:${size.toFixed(2)}em;--r:${((r() - 0.5) * (first ? 18 : 15)).toFixed(1)}deg;--y:${((r() - 0.5) * 0.24).toFixed(2)}em;--in:${i * (total > 12 ? 14 : 24)}ms;--fx:${((r() - 0.5) * 2.4).toFixed(2)}em;--fr:${Math.round((r() - 0.5) * 150)}deg;z-index:${first ? 40 : 30 - k}`; i++;
      c.append(n); return c;
    })); return row;
  }));
}

/** the name of whoever is talking, cut out of paper in their colour. What comes after a comma is their job, set small beside it */
export function nameTag(el: HTMLElement, name: string, color: string) {
  const [who, job] = name.split(', '), c = document.createElement('span'); cutout(c, who, { a: color, b: color }, 0.4); el.replaceChildren(c); el.classList.add('tag'); if (job) { const j = document.createElement('small'); j.textContent = job; el.append(j); }
}
/** a spoken line. The words somebody shouts, and the one name that matters, are cut out; the rest is plain lettering */
export function spoken(el: HTMLElement, text: string, color: string) {
  let left = 2; el.setAttribute('aria-label', text); el.replaceChildren(...text.split(/( )/).map(w => { const bare = w.replace(/[^A-Za-z]/g, ''); if (left > 0 && (bare === 'Monica' || bare.length > 2 && bare.length < 11 && bare === bare.toUpperCase())) { left--; const c = document.createElement('span'); cutout(c, w, { a: color, b: color }, 0.5); c.classList.add('key'); return c; } return document.createTextNode(w); }));
}
