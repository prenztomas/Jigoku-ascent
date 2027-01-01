// The brushed signs of the HUD. Each is a few strokes, given as points with a width, smoothed and tapered like a brush would leave them.
// They reach the style sheet as masks (--ring, --jump and so on), so one colour in ink.css paints them.
type P = [number, number, number];
const smooth = (p: P[], n = 14) => { const o: P[] = []; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], d = p[i + 2] ?? c; for (let k = 0; k < n; k++) { const t = k / n, f = (j: 0 | 1 | 2) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push([f(0), f(1), Math.max(0.2, f(2))]); } } o.push(p[p.length - 1]); return o; };
const stroke = (...p: P[]) => { const s = smooth(p), l: string[] = [], r: string[] = []; s.forEach(([x, y, w], i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d * w / 2, ny = (b[0] - a[0]) / d * w / 2; l.push(`${(x + nx).toFixed(1)} ${(y + ny).toFixed(1)}`); r.unshift(`${(x - nx).toFixed(1)} ${(y - ny).toFixed(1)}`); }); return `M${[...l, ...r].join('L')}Z`; };
const ring = (() => { const p: P[] = []; for (let i = 0; i <= 24; i++) { const a = -2.1 + i / 24 * 6.05; p.push([50 + 46 * Math.cos(a), 50 + 46 * Math.sin(a), i < 2 ? 1.2 : i > 20 ? 0.5 + (24 - i) * 0.45 : 2.6 + 1.5 * Math.sin(i * 0.5)]); } return stroke(...p); })();
const SIGNS: Record<string, string> = {
  ring,
  dash: stroke([14, 22, 2], [40, 48, 11], [46, 52, 10], [16, 82, 1]) + stroke([46, 22, 2], [74, 48, 13], [80, 52, 11], [46, 84, 1]),
  jump: stroke([16, 54, 1], [46, 26, 12], [54, 26, 12], [84, 54, 1]) + stroke([50, 34, 11], [49, 62, 8], [47, 90, 1]),
  slide: stroke([16, 40, 1], [46, 68, 12], [54, 68, 12], [84, 40, 1]) + stroke([12, 86, 1], [50, 84, 8], [88, 87, 1]),
  look: stroke([8, 52, 1], [28, 30, 6], [52, 24, 8], [76, 32, 6], [92, 52, 1]) + stroke([12, 56, 1], [34, 74, 5], [62, 76, 5], [90, 56, 1]) + 'M62 50a12 12 0 1 1-24 0a12 12 0 1 1 24 0Z',
  menu: stroke([16, 28, 3], [50, 25, 9], [86, 27, 1]) + stroke([14, 51, 5], [46, 50, 10], [72, 52, 1]) + stroke([16, 76, 3], [50, 74, 9], [84, 77, 1]),
};
export function inkSigns(root: HTMLElement) { for (const [n, d] of Object.entries(SIGNS)) root.style.setProperty(`--${n}`, `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path d='${d}'/></svg>`)}")`); }
/** the round buttons get their sign. Their word stays for whoever has the screen read out */
export function inkButtons(d: Document) { for (const b of d.querySelectorAll('.freepad button,#hop,.hunt .btn.j,.hunt .btn.s')) b.prepend(d.createElement('i')); }
