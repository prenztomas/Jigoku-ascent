import { cutout, type Papers } from './cutout';
import bird from './firebird.webp';
// Cut-ins: a diagonal slab with his eyes, and slammed lettering.
const box = () => document.getElementById('cut')!; let id = 0;
export function cutIn(eyes: string, a: string, b: string, pal: [string, string, string], ms: number, papers: Papers) {
  const el = box(), me = ++id; el.parentElement!.classList.add('cutting'); el.replaceChildren(); el.style.setProperty('--g', pal[0]); el.style.setProperty('--pa', pal[1]);
  const slab = document.createElement('div'); slab.className = 'slab'; slab.style.animationDuration = `${ms}ms`; const e = document.createElement('div'); e.className = 'eyes'; e.style.backgroundImage = `url(${eyes})`; slab.append(e); el.append(slab);
  for (const [t, c] of [[a, 'a'], [b, 'b']]) if (t) { const l = document.createElement('div'); l.className = `line ${c}`; cutout(l, t, papers, 2); l.style.fontSize = `${Math.min(c === 'a' ? 5 : 3.8, 74 / t.length)}cqw`; l.style.animationDuration = `${ms}ms`; el.append(l); }
  setTimeout(() => { if (me === id) { el.replaceChildren(); el.parentElement!.classList.remove('cutting'); } }, ms + 40);
}
/** Leto shows no face: the bird goes up across the whole screen, in front of a slab of black and orange dots */
export function phoenix(a: string, ms: number, papers: Papers) {
  cutIn('', a, '', ['#ff7016', '#fff6ea', ''], ms, papers); const el = box(), slab = el.firstElementChild!; slab.classList.add('ember');
  const b = document.createElement('img'); b.className = 'phoenix'; b.src = bird; b.alt = ''; b.style.animationDuration = `${ms}ms`; slab.after(b);
}
/** fetched and unpacked before the first Ultimate, so the bird is never late */
export const hatch = () => { const i = new Image(); i.src = bird; void i.decode().catch(() => {}); hatched = i; }; export let hatched: HTMLImageElement | null = null;
/** turn a rendered close-up into a hard three-tone print */
export function print(src: CanvasImageSource, sx: number, sy: number, sw: number, sh: number, dark: string, mid: string, light: string) {
  const c = document.createElement('canvas'); c.width = 1280; c.height = Math.round(1280 * sh / sw); const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height), h = (s: string) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), D = h(dark), M = h(mid), L = h(light);
  for (let i = 0; i < d.data.length; i += 4) { const r = d.data[i], g = d.data[i + 1], b = d.data[i + 2], l = r * 0.35 + g * 0.45 + b * 0.2, red = r > 120 && g < 70, q = l > 135 ? L : l > 62 || red ? M : D; d.data[i] = q[0]; d.data[i + 1] = q[1]; d.data[i + 2] = q[2]; }
  x.putImageData(d, 0, 0); return c.toDataURL('image/png');
}
