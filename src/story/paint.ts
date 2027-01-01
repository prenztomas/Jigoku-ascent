// The ink paintings of the opening. Everything is brushed here in code: paper, washes, dry strokes. No picture files.
export type Card = 'door' | 'crest' | 'umbrella' | 'fallen' | 'descent';
/** his outline, cut from the real model: 'front' stands ready, 'back' walks away from us */
export type Figure = (view: 'front' | 'back') => HTMLCanvasElement;
type C = CanvasRenderingContext2D; const W = 1280, H = 720, INK = '#15131a', RED = '#a8241f';
let sd = 11; const R = (a = 1, b = 0) => { sd = (sd * 16807) % 2147483647; return b + (sd / 2147483647) * (a - b); };
const sheet = (): [HTMLCanvasElement, C] => { const e = document.createElement('canvas'); e.width = W; e.height = H; return [e, e.getContext('2d')!]; };
const rgba = (h: string, a: number) => `rgba(${[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join()},${a})`;
/** a pool of thinned ink with an uneven, darker edge */
function wash(c: C, x: number, y: number, rx: number, ry: number, col: string, a: number, rough = 0.16) {
  for (let k = 0; k < 7; k++) { c.fillStyle = rgba(col, a / 5); c.beginPath(); const n = 72, ph = R(6.3), g = 1 - k * 0.055; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, r = g * (1 + rough * (Math.sin(t * 3 + ph) * 0.5 + Math.sin(t * 7 + ph * 2) * 0.3) + (R() - 0.5) * rough * 0.3); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(t) * rx * r, y + Math.sin(t) * ry * r); } c.fill(); }
}
/** one loaded stroke: separate bristles that run dry toward the end. dry: 0 wet, 1 scratchy */
function stroke(c: C, p: [number, number][], w: number, col = INK, dry = 0.35, taper = true) {
  const at = (t: number): [number, number, number, number] => { const f = t * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)), u = f - i, q = (k: number) => p[Math.max(0, Math.min(p.length - 1, k))], cr = (k: 0 | 1) => { const [a, b, d, e] = [q(i - 1)[k], q(i)[k], q(i + 1)[k], q(i + 2)[k]]; return [0.5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u ** 3), 0.5 * (d - a + 2 * (2 * a - 5 * b + 4 * d - e) * u + 3 * (3 * b - a - 3 * d + e) * u * u)]; }, [x, dx] = cr(0), [y, dy] = cr(1), l = Math.hypot(dx, dy) || 1; return [x, y, -dy / l, dx / l]; };
  const len = p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0), n = Math.max(8, Math.round(len / 7)), B = Math.max(5, Math.round(w * 0.8)); c.lineCap = 'round';
  for (let b = 0; b < B; b++) { const o = (b / (B - 1) - 0.5) * w, load = 1 - dry * R(1.5, 0.1), wob = R(6); c.strokeStyle = rgba(col, R(1, 0.7)); c.lineWidth = w / B * R(2.3, 1.2); let on = false; c.beginPath();
    for (let i = 0; i <= n; i++) { const t = i / n, [x, y, nx, ny] = at(t), k = taper ? Math.min(1, t * 9 + 0.35, (1 - t) * 5 + 0.12) : 1, gap = t > load && Math.sin(t * 40 + wob * 9) > 0.1 - (t - load) * 1.5; if (gap) { on = false; continue; } const X = x + nx * (o * k + Math.sin(t * 9 + wob) * 0.7), Y = y + ny * (o * k + Math.sin(t * 9 + wob) * 0.7); c[on ? 'lineTo' : 'moveTo'](X, Y); on = true; } c.stroke(); }
}
const spatter = (c: C, x: number, y: number, r: number, n: number, col = INK) => { for (let i = 0; i < n; i++) { const a = R(6.3), d = r * R() ** 0.6; c.fillStyle = rgba(col, R(0.9, 0.4)); c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, R(4.5, 0.6) * (1 - d / r * 0.6), 0, 7); c.fill(); } };
function paper(c: C, tone = '#e9dfc8') {
  c.fillStyle = tone; c.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { c.strokeStyle = `rgba(${R() > 0.5 ? '120,96,60' : '255,250,235'},${R(0.10, 0.03)})`; c.lineWidth = R(1.6, 0.5); const x = R(W), y = R(H), a = R(3.1), l = R(46, 8); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + R(6, -6), y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  const g = c.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 820); g.addColorStop(0, 'rgba(90,60,30,0)'); g.addColorStop(1, 'rgba(70,44,24,.45)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
}
const rain = (c: C, n: number, a = 0.35) => { for (let i = 0; i < n; i++) { const x = R(W + 100, -40), y = R(H), l = R(90, 26); c.strokeStyle = rgba('#2a3440', R(a, a * 0.3)); c.lineWidth = R(1.8, 0.6); c.beginPath(); c.moveTo(x, y); c.lineTo(x - l * 0.16, y + l); c.stroke(); } };
/** a red spider lily */
function lily(c: C, x: number, y: number, s: number) { stroke(c, [[x, y], [x + s * 0.06, y - s * 0.6], [x, y - s]], 3 + s * 0.012, '#25342a', 0.2); for (let i = 0; i < 11; i++) { const a = -Math.PI * i / 10, l = s * R(0.42, 0.3); stroke(c, [[x, y - s], [x + Math.cos(a) * l * 0.7, y - s + Math.sin(a) * l], [x + Math.cos(a) * l * 1.15, y - s + Math.sin(a) * l * 0.35]], 4.5, i % 3 ? RED : '#c93a2c', 0.15); } }
/** the umbrella: a wide paper shade, its ribs, and a hub */
function brolly(c: C, x: number, y: number, r: number, turn: number) {
  c.save(); c.translate(x, y); c.rotate(turn); const top = (u: number) => -r * 0.52 * Math.cos(u * 1.45); c.fillStyle = '#b02a22'; c.beginPath(); c.moveTo(-r, 0); for (let i = 0; i <= 24; i++) { const u = i / 12 - 1; c.lineTo(u * r, top(u) - 0.04 * r); } for (let i = 8; i > 0; i--) { const a = -1 + i / 4, b = -1 + (i - 1) / 4; c.quadraticCurveTo((a + b) / 2 * r, -r * 0.05, b * r, r * 0.015 * (4 - Math.abs(4 - i))); } c.fill();
  c.save(); c.clip(); wash(c, r * 0.5, -r * 0.05, r * 0.7, r * 0.4, '#5a0f12', 0.7); wash(c, -r * 0.4, -r * 0.34, r * 0.5, r * 0.15, '#e2604a', 0.5); c.restore(); for (let i = 0; i <= 8; i++) { const u = -1 + i / 4; stroke(c, [[0, top(0) - r * 0.04], [u * r * 0.62, top(u * 0.62) * 0.98 - r * 0.03], [u * r, 0]], 2.6, '#3a0a0c', 0.3); } stroke(c, [[-r * 1.01, 0], [-r * 0.5, -r * 0.44], [0, -r * 0.57], [r * 0.5, -r * 0.44], [r * 1.01, 0]], 6, INK, 0.45); stroke(c, [[0, -r * 0.66], [0, -r * 0.54]], 11, INK, 0); c.restore();
}
/** seen from behind, under the umbrella: a long coat, a long dress. No faces: they are only his memory */
function person(c: C, x: number, y: number, h: number, w: number, dress: boolean, col = INK) { c.fillStyle = col; c.beginPath(); c.moveTo(x - w * 0.34, y - h); c.quadraticCurveTo(x - w * 0.62, y - h * 0.93, x - w * 0.56, y - h * 0.62); c.quadraticCurveTo(x - w * (dress ? 0.4 : 0.52), y - h * 0.5, x - w * (dress ? 0.82 : 0.6), y - h * (dress ? 0.16 : 0.2)); c.quadraticCurveTo(x, y - h * 0.12, x + w * (dress ? 0.82 : 0.6), y - h * (dress ? 0.17 : 0.21)); c.quadraticCurveTo(x + w * (dress ? 0.4 : 0.52), y - h * 0.5, x + w * 0.56, y - h * 0.62); c.quadraticCurveTo(x + w * 0.62, y - h * 0.93, x + w * 0.34, y - h); c.fill(); for (const s of [-1, 1]) stroke(c, [[x + s * w * 0.2, y - h * 0.2], [x + s * w * 0.19, y]], w * (dress ? 0.1 : 0.26), col, 0.15, false); }
function torii(c: C, x: number, y: number, s: number, col: string, a: number) { c.globalAlpha = a; stroke(c, [[x - s * 0.62, y], [x - s * 0.55, y - s * 0.95]], s * 0.1, col, 0.25, false); stroke(c, [[x + s * 0.62, y], [x + s * 0.55, y - s * 0.95]], s * 0.1, col, 0.25, false); stroke(c, [[x - s * 0.74, y - s * 0.74], [x + s * 0.74, y - s * 0.74]], s * 0.07, col, 0.3, false); stroke(c, [[x - s * 1.0, y - s * 1.06], [x, y - s * 0.97], [x + s * 1.0, y - s * 1.06]], s * 0.13, col, 0.35); c.globalAlpha = 1; }
/** Kaima's mark: a ring and three blades turning */
function crest(c: C, x: number, y: number, r: number, col: string) { const p: [number, number][] = Array.from({ length: 13 }, (_, i) => [x + Math.cos(i * 0.5 - 1) * r, y + Math.sin(i * 0.5 - 1) * r]); stroke(c, p, r * 0.12, col, 0.5); for (let k = 0; k < 3; k++) stroke(c, [0, 1, 2, 3, 4].map(i => { const q = 0.2 + i * 0.15, a = k * 2.094 + i * 0.42 - 0.8; return [x + Math.cos(a) * r * q, y + Math.sin(a) * r * q] as [number, number]; }), r * 0.24, col, 0.2); }

/** paint a card in two sheets, so the near one can drift over the far one */
export function paint(card: Card, figure: Figure): [HTMLCanvasElement, HTMLCanvasElement] {
  sd = 11 + card.length * 97 + card.charCodeAt(0); const [A, a] = sheet(), [B, b] = sheet();
  const put = (f: HTMLCanvasElement, x: number, foot: number, h: number) => { const w = h * f.width / f.height; b.drawImage(f, x - w / 2, foot - h, w, h); };
  if (card === 'door') { // night, snow, a gate far too large for what was left in front of it
    paper(a, '#d8d2c4'); wash(a, 640, 130, 900, 300, '#27303e', 1.6); wash(a, 300, 60, 600, 170, '#161c28', 1.3); wash(a, 1000, 330, 380, 120, '#3a4452', 0.6); a.fillStyle = '#e9e5d9'; a.fillRect(0, 590, W, 130); wash(a, 640, 605, 800, 26, '#8b94a0', 0.8);
    a.fillStyle = rgba('#1a1a22', 0.97); a.fillRect(470, 190, 500, 420); const g = a.createRadialGradient(720, 430, 10, 720, 430, 330); g.addColorStop(0, 'rgba(240,160,70,.38)'); g.addColorStop(1, 'rgba(240,160,70,0)'); a.fillStyle = g; a.fillRect(380, 100, 700, 560);
    for (let i = 0; i < 11; i++) stroke(a, [[492 + i * 46, 200], [490 + i * 46, 604]], 5, '#07070b', 0.3, false); stroke(a, [[720, 196], [720, 606]], 9, '#050508', 0, false); for (const y of [300, 470]) stroke(a, [[474, y], [968, y]], 12, '#08080c', 0.15, false);
    stroke(b, [[456, 620], [452, 170]], 46, INK, 0.1, false); stroke(b, [[984, 620], [988, 170]], 46, INK, 0.1, false); stroke(b, [[340, 176], [720, 128], [1100, 176]], 58, INK, 0.25); stroke(b, [[330, 142], [720, 92], [1110, 142]], 24, '#e8e6de', 0.35); crest(b, 720, 222, 46, '#1f8a56');
    for (const x of [410, 1030]) { const l = b.createRadialGradient(x, 330, 4, x, 330, 130); l.addColorStop(0, 'rgba(255,180,90,.75)'); l.addColorStop(1, 'rgba(255,150,60,0)'); b.fillStyle = l; b.fillRect(x - 130, 200, 260, 260); b.fillStyle = '#e8923c'; b.beginPath(); b.ellipse(x, 330, 25, 36, 0, 0, 7); b.fill(); b.fillStyle = INK; b.fillRect(x - 15, 290, 30, 8); b.fillRect(x - 15, 362, 30, 8); stroke(b, [[x, 290], [x, 200]], 3, INK, 0, false); }
    b.fillStyle = '#5b3a26'; b.beginPath(); b.ellipse(664, 624, 62, 25, 0, 0, 7); b.fill(); for (let i = 0; i < 9; i++) stroke(b, [[608 + i * 14, 612], [614 + i * 13, 640]], 4, '#2c1a12', 0.2); b.fillStyle = '#ece4d2'; b.beginPath(); b.ellipse(664, 606, 50, 21, -0.05, 0, 7); b.fill(); stroke(b, [[620, 610], [662, 592], [706, 606]], 9, '#1f8a56', 0.3); b.fillStyle = '#d9b49c'; b.beginPath(); b.arc(628, 601, 14, 0, 7); b.fill(); stroke(b, [[614, 598], [628, 584], [644, 596]], 8, INK, 0.1);
    for (let i = 0; i < 260; i++) { b.fillStyle = `rgba(250,248,240,${R(0.95, 0.4)})`; b.beginPath(); b.arc(R(W), R(H), R(4.2, 0.8), 0, 7); b.fill(); }
  } else if (card === 'crest') {
    paper(a); wash(a, 640, 330, 292, 288, '#b32a20', 3.2, 0.03); wash(a, 740, 430, 210, 190, '#7c1514', 0.8); crest(a, 640, 318, 205, '#17130f'); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = 640 + s * (330 + i * 92), h = 250 - i * 12; stroke(a, [[x, 700], [x + s * 6, 700 - h]], 34, '#2b2a33', 0.3); wash(a, x + s * 4, 700 - h - 18, 20, 24, '#2b2a33', 1.9, 0.05); }
    wash(a, 640, 716, 900, 70, '#1c1a22', 1.9); put(figure('front'), 640, 716, 560); spatter(b, 860, 170, 190, 46); stroke(b, [[0, 704], [400, 694], [900, 702], [1280, 692]], 26, INK, 0.5);
  } else if (card === 'umbrella') {
    paper(a, '#e4ddcb'); wash(a, 640, 180, 820, 240, '#7f97a0', 0.8); wash(a, 980, 420, 330, 200, '#a9b6b2', 0.7); for (let i = 0; i < 5; i++) { const x = 90 + i * 270; stroke(a, [[x, 640], [x + 4, 260 + (i % 2) * 50]], 13, '#5c6b74', 0.6); wash(a, x, 262 + (i % 2) * 50, 26, 20, '#e2a45a', 1.4); } wash(a, 640, 672, 860, 62, '#4a5862', 1.1); rain(a, 300);
    wash(b, 650, 684, 250, 22, '#1c2028', 1.4); person(b, 566, 690, 338, 118, false); person(b, 716, 690, 296, 92, true, '#3a2a35'); stroke(b, [[634, 372], [636, 250]], 7, INK, 0, false); brolly(b, 636, 398, 282, -0.05); rain(b, 90, 0.5);
  } else if (card === 'fallen') {
    paper(a, '#ddd8ca'); wash(a, 760, 240, 760, 250, '#8d979c', 0.7); wash(a, 640, 640, 900, 110, '#3a4048', 1.5); wash(a, 540, 586, 330, 40, '#6c1c1c', 0.9); rain(a, 340, 0.45);
    brolly(b, 520, 500, 205, 2.72); stroke(b, [[540, 540], [440, 384], [424, 360]], 9, INK, 0.1); for (const [x, y, s] of [[820, 690, 150], [890, 705, 190], [962, 690, 130], [1040, 708, 170], [250, 706, 140], [180, 698, 105], [1130, 700, 120]]) lily(b, x, y, s); for (let i = 0; i < 26; i++) { b.fillStyle = rgba('#b8302a', R(0.9, 0.5)); b.beginPath(); b.ellipse(R(1180, 120), R(690, 560), R(9, 4), 2.6, R(3), 0, 7); b.fill(); } rain(b, 80, 0.5);
  } else { // the way down
    paper(a, '#c9b9a0'); wash(a, 640, 420, 900, 520, '#4a1214', 1.5); wash(a, 640, 420, 420, 300, '#8e1f1a', 1.5); wash(a, 640, 400, 170, 150, '#ef8a4a', 2.6, 0.06); wash(a, 640, 400, 100, 90, '#ffe0a8', 2.4, 0.05); for (let i = 0; i < 6; i++) torii(a, 640 + Math.sin(i * 0.9) * 10, 470 + i * i * 7.4, 74 + i * i * 13, i % 2 ? '#3a0d10' : '#5a1414', 0.55 + i * 0.09);
    for (let i = 0; i < 15; i++) { const y = 486 + i * i * 1.25, w = 70 + i * 31; stroke(a, [[640 - w, y], [640 + w, y + 2]], 4 + i * 1.1, '#1a0b0e', 0.3); }
    torii(b, 640, 770, 640, '#12090c', 1); put(figure('back'), 640, 690, 330); spatter(b, 240, 160, 200, 40, '#2a0c0e');
  }
  return [A, B];
}
