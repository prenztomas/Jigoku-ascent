// Faces are drawn on a canvas and projected onto the head, so they stay sharp in close-ups.
import * as THREE from 'three';
export type Mood = 'calm' | 'smirk' | 'focus' | 'strain' | 'shout' | 'hurt' | /** only in talks */ 'sad' | 'soft' | 'shock' | 'tear' | 'shut';
/** the ones a fight needs, drawn before the game starts. The rest are drawn the first time somebody makes that face */
export const FIERCE: Mood[] = ['calm', 'smirk', 'focus', 'strain', 'shout', 'hurt'];
/** which head to show (0 lips closed, 1 open) and how far to push its two shapes: smirk and set jaw, or pain and gritted teeth */
export const SHAPE: Record<Mood, [open: number, a: number, b: number]> = { calm: [0, 0.32, 0], smirk: [0, 1, 0], focus: [0, 0, 1], strain: [1, 0, 1], shout: [1, 0, 0], hurt: [1, 0.55, 0.65], sad: [0, 0, 0.22], soft: [0, 0.85, 0], shock: [0, 0, 0], tear: [0, 0.6, 0.1], shut: [0, 0.1, 0.1] };
interface Eye { /** upper lid, lower lid, inner and outer brow, iris size, 1 = shut */ up: number; low: number; bi: number; bo: number; r: number; shut?: number; /** the iris: how far it looks down */ dy?: number }
// Anger lives in the brow and a narrowed eye. Never open the lids past the iris: white all round it reads as startled
const EYES: Record<Mood, [his_left: Eye, his_right: Eye]> = {
  calm: [{ up: -0.0012, low: 0.0004, bi: 0, bo: 0.0014, r: 1 }, { up: -0.0015, low: 0.0005, bi: -0.0006, bo: 0, r: 1 }],
  smirk: [{ up: -0.0008, low: 0.0014, bi: 0.0018, bo: 0.0058, r: 1 }, { up: -0.0024, low: 0.0014, bi: -0.0012, bo: -0.0008, r: 1 }],
  focus: [{ up: -0.0026, low: 0.0010, bi: -0.0028, bo: 0.0006, r: 1 }, { up: -0.0026, low: 0.0010, bi: -0.0028, bo: 0.0006, r: 1 }],
  strain: [{ up: -0.0022, low: 0.0022, bi: -0.0048, bo: 0.0026, r: 0.96 }, { up: -0.0022, low: 0.0022, bi: -0.0048, bo: 0.0026, r: 0.96 }],
  shout: [{ up: -0.0004, low: 0.0008, bi: -0.0062, bo: 0.0046, r: 0.92 }, { up: -0.0004, low: 0.0008, bi: -0.0062, bo: 0.0046, r: 0.92 }],
  hurt: [{ up: 0, low: 0, bi: -0.0046, bo: -0.0044, r: 1, shut: 1 }, { up: -0.0022, low: 0.0022, bi: -0.0036, bo: 0.0004, r: 0.96 }],
  // grief lives in the inner end of the brow, which goes up, and in eyes that can't stay on anybody
  sad: [{ up: -0.0026, low: 0.0004, bi: 0.0078, bo: -0.0050, r: 0.98, dy: 3 }, { up: -0.0028, low: 0.0004, bi: 0.0084, bo: -0.0050, r: 0.98, dy: 2.4 }],
  soft: [{ up: -0.0014, low: 0.0030, bi: 0.0044, bo: 0.0014, r: 1.04 }, { up: -0.0014, low: 0.0030, bi: 0.0042, bo: 0.0012, r: 1.03 }],
  shock: [{ up: 0.0016, low: -0.0012, bi: 0.0088, bo: 0.0076, r: 0.78 }, { up: 0.0016, low: -0.0012, bi: 0.0084, bo: 0.0074, r: 0.78 }],
  tear: [{ up: -0.0014, low: 0.0022, bi: 0.0080, bo: -0.0034, r: 1.08 }, { up: -0.0014, low: 0.0022, bi: 0.0084, bo: -0.0034, r: 1.04 }],
  shut: [{ up: 0, low: 0, bi: 0.0030, bo: -0.0016, r: 1, shut: 1 }, { up: 0, low: 0, bi: 0.0032, bo: -0.0016, r: 1, shut: 1 }],
};
/** eyes that fill up: a bright line along the lower lid, and one drop that got away */
function wet(c: CanvasRenderingContext2D, low: number) {
  c.lineCap = 'round'; for (const s of [-1, 1]) { c.strokeStyle = 'rgba(236,250,255,.95)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(Z(s * 0.021), Y(low + 0.0004)); c.quadraticCurveTo(Z(s * 0.035), Y(low - 0.0016), Z(s * 0.050), Y(low + 0.0010)); c.stroke(); }
  const x = Z(-0.040), g = c.createLinearGradient(0, Y(low), 0, Y(low - 0.034)); g.addColorStop(0, 'rgba(206,236,255,.25)'); g.addColorStop(1, 'rgba(226,246,255,.85)'); c.strokeStyle = g; c.lineWidth = 3.6; c.beginPath(); c.moveTo(x, Y(low - 0.001)); c.quadraticCurveTo(x - 2.5, Y(low - 0.018), x - 0.5, Y(low - 0.034)); c.stroke(); c.fillStyle = 'rgba(240,251,255,.95)'; c.beginPath(); c.ellipse(x - 0.4, Y(low - 0.035), 3.2, 4.2, 0, 0, 7); c.fill();
}
const S = 512;
function tex(draw: (c: CanvasRenderingContext2D) => void, k = 1) { const c = document.createElement('canvas'); c.width = c.height = S * k; const x = c.getContext('2d')!; x.scale(2 * k, 2 * k); draw(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }
const poly = (c: CanvasRenderingContext2D, col: string, p: number[][]) => { c.fillStyle = col; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
const Z = (z: number) => 128 + z * 1280, Y = (y: number) => 256 - (y - 1.57) * 1280;
/** what makes one fighter's eyes differ from another's: opening height, droop of the outer corner, brow weight and how low it sits */
interface Cut { h: number; droop: number; brow: number; low: number; scar: boolean; tired: boolean; /** hair-coloured brows, and long lashes at the outer corner */ hue?: string; lash?: boolean; /** wider eyes and irises, and brows that rise toward the middle */ wide?: number; kind?: number }
const HIS: Cut = { h: 1.2, droop: 0, brow: 1, low: 0, scar: true, tired: false };
function eyes(c: CanvasRenderingContext2D, mood: Mood, white: string, iris: string, ring: string, o: Cut = HIS, blink = false) {
  const I = '#0a0709'; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const E = { ...EYES[mood][s < 0 ? 0 : 1], ...(blink ? { shut: 1 } : {}) }, W = o.wide ?? 1, e = (z: number, y: number) => [Z(s * (0.0328 + (z - 0.0368) * 0.84 * W)), Y(1.6905 + (y - 1.692) * o.h - o.droop * Math.max(0, z - 0.030))] as [number, number], w = (z: number, y: number): [number, number] => { const m = 1.7068 + (z - 0.034) * 0.06; return [Z(s * (0.0338 + (z - 0.0368) * 0.98)), Y(1.6905 + (m + (y - m) * o.brow - 1.692) * 1.2 - o.low - o.droop * 0.6 * Math.max(0, z - 0.030))]; }, up = E.up, lo = E.low;
    const line = (col: string, w: number, p: number[][]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); p.forEach(([z, y], i) => i ? c.lineTo(...e(z, y)) : c.moveTo(...e(z, y))); c.stroke(); };
    if (E.shut && mood !== 'hurt') { // only closed: the lashes rest on the cheek
      line(I, 3.4, [[0.0120, 1.6880], [0.0220, 1.6858], [0.0360, 1.6850], [0.0500, 1.6872], [0.0610, 1.6915]]); line('rgba(120,52,44,.6)', 1.2, [[0.0200, 1.6945], [0.0340, 1.6962], [0.0500, 1.6955]]);
    } else if (E.shut) { // squeezed shut: one thick crease, bent up in the middle, with folds at the corner
      poly(c, I, [e(0.0105, 1.6905), e(0.022, 1.6918), e(0.036, 1.6905), e(0.05, 1.6922), e(0.061, 1.6975), e(0.052, 1.6905), e(0.037, 1.6876), e(0.022, 1.6890)]); for (const d of [-0.0022, 0.0022]) line('rgba(70,24,22,.75)', 1.5, [[0.0628, 1.6955 + d * 0.5], [0.0685, 1.6965 + d * 1.6]]);
    } else {
      const top = [e(0.0115, 1.6895), e(0.019, 1.6948 + up), e(0.033, 1.6975 + up), e(0.047, 1.698 + up), e(0.059, 1.6955 + up * 0.5)], low = [e(0.057, 1.6925 + lo * 0.5), e(0.047, 1.6872 + lo), e(0.035, 1.6852 + lo), e(0.023, 1.686 + lo), e(0.0115, 1.6885)];
      poly(c, white, [...top, ...low]); c.save(); c.beginPath(); [...top, ...low].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip();
      // the iris fills the opening from lid to lid, a touch inward, so both eyes meet on the same point ahead
      const [ix, iy0] = e(0.0352, 1.6920 + up * 0.45 + lo * 0.3), iy = iy0 + (E.dy ?? 0), rx = 9.7 * E.r * (W > 1 ? W * 1.12 : 1), ry = 10.8 * E.r * (W > 1 ? 1.34 : 1), disc = (k: number, more = 0) => { c.beginPath(); c.ellipse(ix, iy, rx * k + more, ry * k + more, 0, 0, 7); c.fill(); }; c.fillStyle = ring; disc(1, 1.3);
      const g = c.createLinearGradient(0, iy - ry, 0, iy + ry); g.addColorStop(0, ring); g.addColorStop(0.45, iris); g.addColorStop(1, iris === '#2f8f64' ? '#7fe0a4' : iris); c.fillStyle = g; disc(1);
      c.strokeStyle = ring; c.lineWidth = 0.6; for (let a = 0; a < 6.28; a += 0.45) { c.beginPath(); c.moveTo(ix + Math.cos(a) * rx * 0.5, iy + Math.sin(a) * ry * 0.5); c.lineTo(ix + Math.cos(a) * rx * 0.85, iy + Math.sin(a) * ry * 0.85); c.stroke(); }
      c.fillStyle = I; disc(0.4); c.fillStyle = 'rgba(40,14,24,.5)'; c.beginPath(); c.moveTo(...e(0.008, 1.692)); [[0.019, 1.6948], [0.033, 1.6975], [0.047, 1.698], [0.062, 1.695]].forEach(([z, y]) => c.lineTo(...e(z, y + up - 0.0028))); c.lineTo(...e(0.062, 1.71)); c.lineTo(...e(0.008, 1.71)); c.fill(); // the lid's own shadow
      c.fillStyle = '#fbf8ee'; c.beginPath(); c.arc(ix - 3.4, iy - 2.4, 1.9, 0, 7); c.fill(); c.beginPath(); c.arc(ix + 3, iy + 3.2, 0.9, 0, 7); c.fill(); c.restore();
      const th = o.lash ? 0.0017 : 0; poly(c, I, [e(0.0095, 1.6878), e(0.0125, 1.6922), e(0.019, 1.6975 + up - th * 1.3), e(0.033, 1.7006 + up - th), e(0.048, 1.7012 + up - th * 0.6), e(0.0635, 1.6978 + up * 0.5), e(0.0585, 1.6946 + up * 0.5), e(0.047, 1.6974 + up), e(0.033, 1.6966 + up), e(0.02, 1.6938 + up)]);
      if (o.lash) { for (const [z, y, l] of [[0.054, 1.7000, 0.0045], [0.0600, 1.6975, 0.0058]]) poly(c, I, [e(z - 0.004, y + up - 0.0022), e(z + 0.0025, y + up - 0.0014), e(z + l, y + up * 0.5 + 0.0052)]); }
      line('rgba(120,52,44,.7)', 1.2, [[0.02, 1.7005 + up], [0.034, 1.7030 + up], [0.05, 1.7030 + up]]); // crease of the lid
      line('rgba(52,18,20,.85)', 1.3, [[0.057, 1.692 + lo * 0.5], [0.047, 1.6866 + lo], [0.034, 1.6846 + lo]]); if (mood === 'strain' || mood === 'shout' || mood === 'hurt') line('rgba(140,60,50,.6)', 1.4, [[0.018, 1.6818], [0.030, 1.6796], [0.044, 1.6808]]);
    }
    // brow: a wedge that thins outward, with a few hairs breaking its edge
    const a = E.bi + (o.kind ?? 0), b = E.bo - (o.kind ?? 0) * 0.5, m = (a + b) / 2, B = o.hue ?? I; poly(c, B, [w(0.0085, 1.6995 + a), w(0.0098, 1.7066 + a), w(0.02, 1.7082 + a * 0.6 + b * 0.2), w(0.034, 1.7104 + m), w(0.053, 1.7130 + b), w(0.0685, 1.7098 + b), w(0.055, 1.7084 + b), w(0.034, 1.7046 + m), w(0.0145, 1.6998 + a)]);
    for (const [z, y] of [[0.0125, 1.7066], [0.021, 1.7082], [0.031, 1.7098]]) { c.strokeStyle = B; c.lineWidth = o.hue ? 0 : 1.1; if (o.hue) continue; c.beginPath(); c.moveTo(...w(z, y + a * 0.7 + b * 0.2 - 0.001)); c.lineTo(...w(z + 0.0055, y + a * 0.6 + b * 0.3 + 0.0018)); c.stroke(); };
    if (s < 0 && o.scar) poly(c, '#d29a84', [w(0.0465, 1.7155 + b), w(0.0498, 1.7155 + b), w(0.0468, 1.7035 + m), w(0.0437, 1.7035 + m)]); // old cut through the brow
  }
}
/** Nishoto: older, tired, unimpressed. Heavy lids, thick straight brows, a nose somebody broke for him */
export function nishotoFace(mood: Mood, blink = false, open = SHAPE[mood][0] > 0) {
  return tex(c => {
    eyes(c, mood, '#ddd4c4', '#a8691f', '#3a1c08', { h: 0.98, droop: 0.09, brow: mood === 'shout' || mood === 'strain' ? 1.12 : 1.38, low: 0.0032, scar: false, tired: true }, blink); if (mood === 'tear') wet(c, 1.6835); c.lineCap = 'round';
    const e = (z: number, y: number) => [Z(z), Y(y)] as [number, number], ln = (col: string, w: number, ...p: [number, number][]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...e(...p[0])); if (p.length === 3) c.quadraticCurveTo(...e(...p[1]), ...e(...p[2])); else p.slice(1).forEach(q => c.lineTo(...e(...q))); c.stroke(); };
    const R = 'rgba(104,44,34,.78)', two = (w: number, ...p: [number, number][]) => { ln(R, w, ...p); ln(R, w, ...p.map(([z, y]) => [-z, y] as [number, number])); }, loud = mood === 'shout' || mood === 'strain' || mood === 'hurt';
    two(1.7, [0.0165, 1.6800], [0.0300, 1.6735], [0.0460, 1.6782]); two(1.1, [0.0230, 1.6735], [0.0320, 1.6700], [0.0410, 1.6712]); // he hasn't slept
    two(1.2, [0.0600, 1.6905], [0.0665, 1.6885]); two(1.2, [0.0600, 1.6870], [0.0655, 1.6835]);
    two(loud ? 2.4 : 1.8, [0.0200, 1.6530], [0.0320, 1.6400], [0.0345, loud ? 1.6120 : 1.6190]); // the years, either side of the mouth
    if (mood !== 'smirk') two(1.8, [0.0040, 1.7085], [0.0062, 1.7010], [0.0045, 1.6950]); ln('rgba(104,44,34,.42)', 1.3, [-0.0260, 1.7310], [0, 1.7285], [0.0240, 1.7315]);
    if (loud) { two(1.5, [0.0070, 1.6740], [0.0125, 1.6700]); ln('rgba(104,44,34,.5)', 1.3, [-0.0200, 1.7385], [0, 1.7365], [0.0200, 1.7385]); }
    poly(c, '#e2b79c', [[-0.0160, 1.6700], [-0.0010, 1.6765], [0.0150, 1.6722], [0.0010, 1.6742]].map(q => e(...(q as [number, number])))); ln('rgba(120,48,40,.8)', 1.1, [-0.0165, 1.6692], [-0.0010, 1.6750], [0.0155, 1.6714]); // old split across the bridge
    c.fillStyle = '#3f1d14'; c.beginPath(); c.ellipse(...e(-0.0405, 1.6625), 2.5, 2.2, 0.3, 0, 7); c.fill(); c.fillStyle = 'rgba(214,150,120,.55)'; c.beginPath(); c.arc(Z(-0.0405) - 0.7, Y(1.6625) - 0.8, 0.7, 0, 7); c.fill(); // a small mole under his left eye
    if (!open) { const y = 1.6066; ln('#2a0e10', 2.4, [-0.0245, y - 0.0012], [0, y + 0.0010], [0.0245, y - 0.0012]); two(2.2, [0.0235, y - 0.0008], [0.0275, y - 0.0040]); ln('rgba(110,52,42,.5)', 3, [-0.0100, y - 0.0125], [0, y - 0.0135], [0.0100, y - 0.0125]); }
  });
}
/** Goro: small dark eyes under one enormous brow, a nose that has been hit by everybody once, and a cut that shut badly across the left cheek */
export function goroFace(mood: Mood, blink = false, open = SHAPE[mood][0] > 0) {
  return tex(c => {
    eyes(c, mood, '#e2d6c0', '#7a3a16', '#2a1008', { h: 0.92, droop: 0.02, brow: mood === 'shout' || mood === 'strain' ? 1.55 : 1.85, low: 0.0036, scar: false, tired: false }, blink); if (mood === 'tear') wet(c, 1.6835); c.lineCap = 'round';
    const e = (z: number, y: number) => [Z(z), Y(y)] as [number, number], ln = (col: string, w: number, ...p: [number, number][]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...e(...p[0])); if (p.length === 3) c.quadraticCurveTo(...e(...p[1]), ...e(...p[2])); else p.slice(1).forEach(q => c.lineTo(...e(...q))); c.stroke(); };
    const R = 'rgba(92,38,24,.75)', two = (w: number, ...p: [number, number][]) => { ln(R, w, ...p); ln(R, w, ...p.map(([z, y]) => [-z, y] as [number, number])); }, loud = mood === 'shout' || mood === 'strain' || mood === 'hurt';
    two(1.6, [0.0185, 1.6795], [0.0310, 1.6745], [0.0450, 1.6785]); two(loud ? 2.6 : 2, [0.0205, 1.6540], [0.0320, 1.6430], [0.0350, 1.6330]); two(2, [0.0042, 1.7090], [0.0066, 1.7010], [0.0048, 1.6950]); ln('rgba(92,38,24,.45)', 1.5, [-0.0300, 1.7330], [0, 1.7300], [0.0280, 1.7335]); if (loud) ln('rgba(92,38,24,.5)', 1.5, [-0.0230, 1.7410], [0, 1.7385], [0.0230, 1.7410]);
    poly(c, '#dba182', [[-0.0290, 1.6770], [-0.0420, 1.6600], [-0.0520, 1.6420], [-0.0440, 1.6610]].map(q => e(...(q as [number, number])))); for (const [z, y] of [[-0.0345, 1.6690], [-0.0415, 1.6590], [-0.0470, 1.6500]] as [number, number][]) ln('rgba(110,46,34,.7)', 1.1, [z - 0.0040, y + 0.0018], [z + 0.0040, y - 0.0022]);
    if (!open) { const y = 1.6066; ln('#2a0e10', 2.6, [-0.0245, y - 0.0016], [0, y + 0.0010], [0.0245, y - 0.0016]); }
  });
}
/** a hellspawn guard: yellow eyes with a small burning iris, a brow like a shelf, and creases a man's face doesn't have. who: 11 Genba, 12 Dobu, 13 Hibachi */
export function oniFace(who: number, mood: Mood, blink = false, open = SHAPE[mood][0] > 0) {
  const her = who === 13, blue = who === 12, dark = blue ? '14,26,66' : her ? '104,34,8' : '62,6,12', loud = mood === 'shout' || mood === 'strain' || mood === 'hurt';
  return tex(c => {
    eyes(c, mood, '#ffe08a', blue ? '#e8641c' : her ? '#c22a18' : '#d8261c', blue ? '#4a1206' : '#3a0608', { h: her ? 1.18 : 0.98, droop: her ? -0.10 : blue ? 0.10 : -0.06, brow: her ? 1.25 : loud ? 1.8 : 2.15, low: her ? 0.0012 : 0.0040, scar: false, tired: blue, hue: blue ? '#c9c5c0' : her ? '#5e1210' : undefined, lash: her }, blink); if (mood === 'tear') wet(c, 1.6835); c.lineCap = 'round';
    const e = (z: number, y: number) => [Z(z), Y(y)] as [number, number], ln = (a: number, w: number, ...p: [number, number][]) => { c.strokeStyle = `rgba(${dark},${a})`; c.lineWidth = w; c.beginPath(); c.moveTo(...e(...p[0])); if (p.length === 3) c.quadraticCurveTo(...e(...p[1]), ...e(...p[2])); else p.slice(1).forEach(q => c.lineTo(...e(...q))); c.stroke(); }, two = (a: number, w: number, ...p: [number, number][]) => { ln(a, w, ...p); ln(a, w, ...p.map(([z, y]) => [-z, y] as [number, number])); };
    for (const s of [-1, 1]) { const g = c.createRadialGradient(Z(s * 0.036), Y(1.690), 4, Z(s * 0.036), Y(1.690), 40); g.addColorStop(0, `rgba(${dark},.55)`); g.addColorStop(1, `rgba(${dark},0)`); c.globalCompositeOperation = 'destination-over'; c.fillStyle = g; c.fillRect(Z(s * 0.036) - 42, Y(1.690) - 42, 84, 84); c.globalCompositeOperation = 'source-over'; } // sunken sockets
    if (her) { two(0.7, 1.5, [0.0190, 1.6800], [0.0310, 1.6760], [0.0440, 1.6795]); two(0.6, 1.6, [0.0215, 1.6520], [0.0315, 1.6420], [0.0335, 1.6310]); c.fillStyle = 'rgba(40,14,10,.55)'; for (const [z, y, r] of [[0.046, 1.655, 4.5], [0.052, 1.649, 3], [-0.050, 1.662, 3.6]]) { c.beginPath(); c.ellipse(...e(z, y), r * 1.5, r, 0.5, 0, 7); c.fill(); } } // soot from the pan
    else { two(0.85, 2.4, [0.0175, 1.6795], [0.0310, 1.6725], [0.0480, 1.6785]); two(0.6, 1.5, [0.0230, 1.6715], [0.0330, 1.6675], [0.0440, 1.6700]); two(0.85, loud ? 3.2 : 2.6, [0.0205, 1.6540], [0.0345, 1.6430], [0.0375, 1.6260]); two(0.5, 1.8, [0.0470, 1.6560], [0.0530, 1.6440], [0.0500, 1.6300]); two(0.9, 2.6, [0.0045, 1.7110], [0.0075, 1.7010], [0.0050, 1.6930]); ln(0.55, 2, [-0.0340, 1.7330], [0, 1.7280], [0.0340, 1.7330]); ln(0.45, 1.8, [-0.0280, 1.7425], [0, 1.7385], [0.0280, 1.7425]); }
    if (loud) { two(0.8, 2, [0.0070, 1.6750], [0.0135, 1.6700]); two(0.7, 1.8, [0.0080, 1.6660], [0.0145, 1.6630]); }
    if (!open) { const y = 1.6066; ln(0.95, 2.8, [-0.0245, y - (her ? -0.001 : 0.002)], [0, y + (her ? -0.0006 : 0.0014)], [0.0245, y - (her ? -0.001 : 0.002)]); }
  });
}
/** Mang Kanor: sun-lined and gentle. Heavy lids, brows going grey that lift in the middle, crow's feet from years of squinting at a bright field */
export function kanorFace(mood: Mood, blink = false, open = SHAPE[mood][0] > 0) {
  return tex(c => {
    eyes(c, mood, '#e6dcc8', '#a86c1c', '#2e1608', { h: 1.0, droop: 0.12, brow: 1.22, low: 0.0014, scar: false, tired: true, hue: '#3b363b', kind: mood === 'shout' || mood === 'strain' ? 0.0006 : 0.0030 }, blink); if (mood === 'tear') wet(c, 1.6845); c.lineCap = 'round';
    const e = (z: number, y: number) => [Z(z), Y(y)] as [number, number], ln = (col: string, w: number, ...p: [number, number][]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...e(...p[0])); if (p.length === 3) c.quadraticCurveTo(...e(...p[1]), ...e(...p[2])); else p.slice(1).forEach(q => c.lineTo(...e(...q))); c.stroke(); };
    const R = 'rgba(92,40,24,.72)', T = 'rgba(92,40,24,.48)', two = (col: string, w: number, ...p: [number, number][]) => { ln(col, w, ...p); ln(col, w, ...p.map(([z, y]) => [-z, y] as [number, number])); }, loud = mood === 'shout' || mood === 'strain' || mood === 'hurt';
    two(R, 1.6, [0.0170, 1.6795], [0.0310, 1.6735], [0.0460, 1.6785]); two(T, 1.1, [0.0230, 1.6725], [0.0330, 1.6690], [0.0430, 1.6712]);
    two(R, 1.3, [0.0600, 1.6925], [0.0680, 1.6950]); two(R, 1.3, [0.0605, 1.6895], [0.0690, 1.6890]); two(R, 1.2, [0.0595, 1.6865], [0.0670, 1.6828]);
    two(R, loud ? 2.4 : 1.9, [0.0195, 1.6535], [0.0320, 1.6420], [0.0340, loud ? 1.6120 : 1.6200]); two(T, 1.3, [0.0480, 1.6560], [0.0500, 1.6440], [0.0460, 1.6330]);
    ln(T, 1.4, [-0.0280, 1.7265], [0, 1.7235], [0.0270, 1.7270]); ln(T, 1.2, [-0.0220, 1.7345], [0, 1.7320], [0.0230, 1.7345]); if (loud) two(R, 1.7, [0.0040, 1.7085], [0.0062, 1.7010], [0.0045, 1.6950]); two(R, 1.5, [0.0040, 1.6480], [0.0080, 1.6500], [0.0115, 1.6465]);
    { const g = c.createLinearGradient(0, Y(1.668), 0, Y(1.640)); g.addColorStop(0, 'rgba(176,78,44,0)'); g.addColorStop(0.5, 'rgba(176,78,44,.26)'); g.addColorStop(1, 'rgba(176,78,44,0)'); c.fillStyle = g; c.fillRect(Z(-0.058), Y(1.668), 0.116 * 1280, 0.028 * 1280); }
    if (!open) { const y = 1.6120, k = mood === 'smirk' || mood === 'soft' ? 0.0022 : mood === 'focus' || mood === 'sad' ? -0.0016 : 0.0004; ln('#2c100c', 2.2, [-0.0215, y + k], [0, y - k * 0.4], [0.0215, y + k]); ln(T, 2.6, [-0.0090, y - 0.0115], [0, y - 0.0125], [0.0090, y - 0.0115]); }
  });
}
/** Leto: amber eyes, a little too awake, heavy underneath. One brow sits higher than the other, there is an old burn on his left cheek, and two days of stubble */
export function letoFace(mood: Mood, blink = false, open = SHAPE[mood][0] > 0) {
  return tex(c => {
    eyes(c, mood, '#efe4d4', '#e8801c', '#5a1606', { h: 1.52, droop: 0.0, brow: 0.80, low: 0.0016, scar: false, tired: true, hue: '#2a1416' }, blink); if (mood === 'tear') wet(c, 1.6850); c.lineCap = 'round';
    const e = (z: number, y: number) => [Z(z), Y(y)] as [number, number], ln = (col: string, w: number, ...p: [number, number][]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...e(...p[0])); if (p.length === 3) c.quadraticCurveTo(...e(...p[1]), ...e(...p[2])); else p.slice(1).forEach(q => c.lineTo(...e(...q))); c.stroke(); }, loud = mood === 'shout' || mood === 'strain' || mood === 'hurt';
    const R = 'rgba(122,48,34,.6)', two = (w: number, ...p: [number, number][]) => { ln(R, w, ...p); ln(R, w, ...p.map(([z, y]) => [-z, y] as [number, number])); }; let q = 9; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 110; i++) { const a = rnd() * 2 - 1, z = a * 0.030, y = 1.5840 + rnd() * 0.018 - Math.abs(a) * -0.018; if (Math.hypot(z / 0.026, (y - 1.6120) / 0.0075) < 1.1) continue; ln(`rgba(44,22,22,${0.14 + rnd() * 0.22})`, 0.9, [z, y], [z + (rnd() - 0.5) * 0.0012, y - 0.0016 - rnd() * 0.0014]); }
    // the old burn: one tight, shiny patch that runs back from the cheekbone, with a pale ridge through it
    const scar = (k: number) => [[-0.0420, 1.6620], [-0.0500, 1.6655], [-0.0600, 1.6640], [-0.0640, 1.6560], [-0.0600, 1.6500], [-0.0560, 1.6430], [-0.0505, 1.6480], [-0.0470, 1.6540]].map(([z, y]) => e(-0.0545 + (z + 0.0545) * k, 1.6555 + (y - 1.6555) * k)); poly(c, 'rgba(176,72,50,.30)', scar(1)); poly(c, 'rgba(176,72,50,.26)', scar(0.72));
    ln('rgba(244,206,180,.8)', 1.3, [-0.0460, 1.6600], [-0.0540, 1.6590], [-0.0600, 1.6530]); ln('rgba(112,40,30,.5)', 1.1, [-0.0480, 1.6560], [-0.0530, 1.6545], [-0.0560, 1.6480]);
    if (loud) { two(1.6, [0.0038, 1.7085], [0.0058, 1.7015], [0.0043, 1.6960]); two(1.7, [0.0190, 1.6555], [0.0300, 1.6460], [0.0345, 1.6280]); }
    if (!open) { const y = 1.6128, k = mood === 'smirk' || mood === 'soft' ? 0.0026 : mood === 'sad' || mood === 'focus' ? -0.0012 : 0.0006; ln('#3a1410', 2.1, [-0.0210, y - 0.0004], [-0.002, y + 0.0004], [0.0215, y + k * 1.3]); ln('rgba(150,70,56,.45)', 2.5, [-0.0080, 1.6020], [0, 1.6010], [0.0080, 1.6022]); }
  });
}
/** Agario: level, clear blue eyes under straight dark-gold brows. He is hard to alarm, so even angry he only narrows them */
export function agarioFace(mood: Mood, blink = false, open = SHAPE[mood][0] > 0) {
  return tex(c => {
    eyes(c, mood, '#eceaf0', '#4a9fe0', '#123a6e', { h: 1.26, droop: -0.03, brow: 0.72, low: -0.0014, scar: false, tired: false, hue: '#8a5f2a' }, blink); if (mood === 'tear') wet(c, 1.6860); c.lineCap = 'round';
    const e = (z: number, y: number) => [Z(z), Y(y)] as [number, number], ln = (col: string, w: number, ...p: [number, number][]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...e(...p[0])); if (p.length === 3) c.quadraticCurveTo(...e(...p[1]), ...e(...p[2])); else p.slice(1).forEach(q => c.lineTo(...e(...q))); c.stroke(); };
    const R = 'rgba(150,72,60,.55)', two = (w: number, ...p: [number, number][]) => { ln(R, w, ...p); ln(R, w, ...p.map(([z, y]) => [-z, y] as [number, number])); };
    if (mood === 'shout' || mood === 'strain' || mood === 'hurt') { two(1.6, [0.0035, 1.7085], [0.0056, 1.7020], [0.0042, 1.6965]); two(1.5, [0.0185, 1.6565], [0.0290, 1.6475], [0.0350, 1.6320]); }
    if (!open) { const y = 1.6136, k = mood === 'smirk' ? 0.0010 : 0; ln('#3a1218', 1.9, [-0.0205, y - 0.0008 + k], [0, y + 0.0012], [0.0205, y - 0.0008 + k * 2]); ln('rgba(160,84,72,.4)', 2.6, [-0.0075, 1.6028], [0, 1.6020], [0.0075, 1.6028]); }
  });
}
/** Shizue: narrow dark-red eyes, a long flat lash line and red at the corner. Nothing in it moves that she doesn't want moved */
export const shizueFace = (mood: Mood, blink = false, open = SHAPE[mood][0] > 0) => soft(mood, blink, SHIZUES, open);
/** the Ito twins: big quick eyes. Ren's are violet, Rin's are pink with a painted corner and a mole under the left one */
export function itoFace(rin: boolean, mood: Mood, blink = false, open = SHAPE[mood][0] > 0) {
  return tex(c => {
    eyes(c, mood, '#f0ebf2', rin ? '#ee6aa6' : '#9478f4', rin ? '#5a1438' : '#2c1a66', { h: 1.28, droop: -0.03, brow: 0.66, low: -0.0012, scar: false, tired: false, hue: '#2a2136' }, blink); if (mood === 'tear') wet(c, 1.6860); c.lineCap = 'round';
    const e = (z: number, y: number) => [Z(z), Y(y)] as [number, number], ln = (col: string, w: number, ...p: [number, number][]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...e(...p[0])); if (p.length === 3) c.quadraticCurveTo(...e(...p[1]), ...e(...p[2])); else p.slice(1).forEach(q => c.lineTo(...e(...q))); c.stroke(); };
    const R = 'rgba(160,76,78,.5)', two = (col: string, w: number, ...p: [number, number][]) => { ln(col, w, ...p); ln(col, w, ...p.map(([z, y]) => [-z, y] as [number, number])); };
    if (rin) { two('#c8306c', 2.6, [0.0560, 1.6885], [0.0625, 1.6915], [0.0675, 1.6960]); c.fillStyle = '#4a2028'; c.beginPath(); c.arc(...e(-0.0420, 1.6655), 2.2, 0, 7); c.fill(); } if (mood === 'shout' || mood === 'strain' || mood === 'hurt') two(R, 1.4, [0.0035, 1.7085], [0.0054, 1.7020], [0.0042, 1.6965]);
    if (!open) { const y = 1.6136, k = mood === 'smirk' || mood === 'calm' ? 0.0016 : 0; ln('#3a1218', 1.9, [-0.0190, y + k], [0, y - k * 0.4], [0.0190, y + k * 2]); ln('rgba(170,84,82,.4)', 2.4, [-0.0070, 1.6030], [0, 1.6022], [0.0070, 1.6030]); }
  });
}
/** a Kaimaren man: all you get to see is the brow over the dark glasses, and a mouth that is not impressed */
export function kaimarenFace(mood: Mood, blink = false, open = SHAPE[mood][0] > 0) {
  return tex(c => {
    eyes(c, mood, '#ded4c6', '#6a4a2a', '#1a0e08', { h: 0.95, droop: 0, brow: 1.35, low: 0.003, scar: true, tired: false }, blink); c.lineCap = 'round';
    const e = (z: number, y: number) => [Z(z), Y(y)] as [number, number], ln = (col: string, w: number, ...p: [number, number][]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...e(...p[0])); if (p.length === 3) c.quadraticCurveTo(...e(...p[1]), ...e(...p[2])); else p.slice(1).forEach(q => c.lineTo(...e(...q))); c.stroke(); };
    const R = 'rgba(98,44,32,.7)', two = (w: number, ...p: [number, number][]) => { ln(R, w, ...p); ln(R, w, ...p.map(([z, y]) => [-z, y] as [number, number])); }; two(1.8, [0.0200, 1.6530], [0.0310, 1.6420], [0.0335, 1.6300]); two(1.8, [0.0040, 1.7085], [0.0062, 1.7010], [0.0046, 1.6950]);
    if (!open) { const y = 1.6120; ln('#2a0e10', 2.4, [-0.0225, y - 0.0016], [0, y + 0.0010], [0.0225, y - 0.0016]); ln('rgba(110,52,42,.5)', 2.8, [-0.0090, y - 0.0120], [0, y - 0.0130], [0.0090, y - 0.0120]); }
  });
}
/** the Station Master, once he is a man again: teal eyes that check everything twice, thin silver brows, and the lines of someone who has worked every night shift there is */
export function conductorFace(mood: Mood, blink = false, open = SHAPE[mood][0] > 0) {
  return tex(c => {
    eyes(c, mood, '#ece8ea', '#1fa89a', '#0b3f48', { h: 1.12, droop: 0.05, brow: 0.86, low: 0, scar: false, tired: true, hue: '#8d82bb' }, blink); if (mood === 'tear') wet(c, 1.6860); c.lineCap = 'round';
    const e = (z: number, y: number) => [Z(z), Y(y)] as [number, number], ln = (col: string, w: number, ...p: [number, number][]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...e(...p[0])); if (p.length === 3) c.quadraticCurveTo(...e(...p[1]), ...e(...p[2])); else p.slice(1).forEach(q => c.lineTo(...e(...q))); c.stroke(); };
    const R = 'rgba(140,72,66,.6)', two = (w: number, ...p: [number, number][]) => { ln(R, w, ...p); ln(R, w, ...p.map(([z, y]) => [-z, y] as [number, number])); };
    two(1.3, [0.0190, 1.6795], [0.0310, 1.6745], [0.0450, 1.6785]); two(1.1, [0.0600, 1.6905], [0.0660, 1.6890]); two(1.1, [0.0600, 1.6870], [0.0650, 1.6840]); two(1.4, [0.0225, 1.6545], [0.0290, 1.6500], [0.0335, 1.6440]); two(1.7, [0.0040, 1.6475], [0.0075, 1.6500], [0.0110, 1.6465]); ln(R, 1.5, [0.0075, 1.6780], [0.0105, 1.6680], [0.0085, 1.6610]); if (mood !== 'smirk') two(1.3, [0.0038, 1.7075], [0.0054, 1.7010], [0.0042, 1.6965]);
    { // the shade his moustache throws on the lip and the cheeks
      c.fillStyle = 'rgba(120,54,58,.50)'; c.beginPath(); c.moveTo(...e(0, 1.6285)); for (const [z, y] of [[0.012, 1.6205], [0.024, 1.6195], [0.036, 1.6260], [0.030, 1.6340], [0, 1.6360], [-0.030, 1.6340], [-0.036, 1.6260], [-0.024, 1.6195], [-0.012, 1.6205]] as [number, number][]) c.lineTo(...e(z, y)); c.closePath(); c.fill(); }
    if (!open) { const y = 1.6136, k = mood === 'smirk' ? 0.0018 : mood === 'focus' ? -0.0010 : 0; ln('#3a1218', 1.9, [-0.0190, y + k], [0, y], [0.0190, y + k]); ln('rgba(150,80,72,.4)', 2.4, [-0.0075, 1.6028], [0, 1.6020], [0.0075, 1.6028]); }
  });
}
/** Cecilia: gentle and sure of herself. Large eyes with a lifted outer corner, long lashes, soft arched brows, small rose lips.
 *  The iris always meets both lids, so the size never turns into a stare */
export const ceciliaFace = (mood: Mood, blink = false, open = SHAPE[mood][0] > 0) => soft(mood, blink, CECILIAS, open);
/** Mikouri: the same soft drawing on a child. Her brother's blue eyes, rounder and brighter, no paint on the lids, light brows, pink cheeks and a small mouth that can't keep a secret */
export const mikouriFace = (mood: Mood, blink = false, open = SHAPE[mood][0] > 0) => soft(mood, blink, MIKOURIS, open);
interface Look { lash: string; ring: string; iris: [string, string, string, string]; brow: string; /** thickness of the brow */ thick: number; /** colour on the lids, and in the cheeks */ lid: number; cheek: number; /** how much rounder the eye is, in metres */ round: number; wing: boolean; child?: boolean; /** red at the outer corner of the eye, as a bride paints it */ rouge?: string }
/** the Bridge Bride as she was: brown-gold eyes, black brows and lashes, and the red a bride wears at the corner of the eye */
export const hashiFace = (mood: Mood, blink = false, open = SHAPE[mood][0] > 0) => soft(mood, blink, HASHIS, open);
const SHIZUES: Look = { lash: '#0d0a12', ring: '#2a0610', iris: ['#3a0812', '#7c1626', '#c23a48', '#ff9aa0'], brow: '#15111c', thick: 0.95, lid: 0.26, cheek: 0.10, round: -0.0012, wing: true, rouge: '#b01c30' };
const HASHIS: Look = { lash: '#140d16', ring: '#3a1608', iris: ['#4a1c08', '#a85a14', '#e8a432', '#ffe6a0'], brow: '#1c1420', thick: 0.85, lid: 0.20, cheek: 0.22, round: 0, wing: true, rouge: '#c81f36' };
const CECILIAS: Look = { lash: '#1b1426', ring: '#14265e', iris: ['#16296b', '#2f6fd8', '#62b4f6', '#c4f0ff'], brow: '#5479b4', thick: 1, lid: 0.42, cheek: 0.28, round: 0, wing: true }, MIKOURIS: Look = { lash: '#2c1a1e', ring: '#123a6e', iris: ['#174a8e', '#2f86dc', '#58bdf4', '#c8f4ff'], brow: '#a8793a', thick: 0.8, lid: 0.10, cheek: 0.46, round: 0.0012, wing: false, child: true };
function soft(mood: Mood, blink: boolean, L: Look, open: boolean) {
  return tex(c => {
    c.lineCap = c.lineJoin = 'round'; const LASH = L.lash;
    for (const s of [-1, 1]) {
      const E = { ...EYES[mood][s < 0 ? 0 : 1], ...(blink ? { shut: true } : {}) }, e = (z: number, y: number): P2 => !L.child || y < 1.672 ? [Z(s * z), Y(y)] : y > 1.7066 ? [Z(s * z), Y(y + 0.0034)] : [Z(s * (0.0362 + (z - 0.0362) * 1.12)), Y(1.6868 + (y - 1.6868) * 1.3)], up = E.up * 1.1 + 0.0006 + L.round, lo = E.low * 1.2 - 0.0005 - L.round * 0.4;
      const glow = (z: number, y: number, rx: number, ry: number, col: string, a: number) => { const [x, v] = e(z, y); c.save(); c.translate(x, v); c.scale(rx * 1280, ry * 1280); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.5, `rgba(${col},${a * 0.55})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); };
      const path = (p: P2[]) => { const q = p.map(([z, y]) => e(z, y)); c.moveTo(...q[0]); for (let i = 0; i < q.length - 1; i++) { const a = q[Math.max(0, i - 1)], b = q[i], d = q[i + 1], f = q[Math.min(q.length - 1, i + 2)]; c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (f[0] - b[0]) / 6, d[1] - (f[1] - b[1]) / 6, d[0], d[1]); } };
      const line = (col: string, w: number, p: P2[]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); path(p); c.stroke(); };
      /** a brush stroke: thickness given at each point, above the line */
      const band = (col: string, p: [number, number, number][]) => { c.fillStyle = col; c.beginPath(); path(p.map(([z, y]) => [z, y])); const r = p.map(([z, y, t]) => [z, y + t] as P2).reverse(); c.lineTo(...e(...r[0])); const q = r; for (let i = 0; i < q.length - 1; i++) { const a = e(...q[Math.max(0, i - 1)]), b = e(...q[i]), d = e(...q[i + 1]), f = e(...q[Math.min(q.length - 1, i + 2)]); c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (f[0] - b[0]) / 6, d[1] - (f[1] - b[1]) / 6, d[0], d[1]); } c.closePath(); c.fill(); };
      glow(0.0465, 1.6640, 0.0190, 0.0110, '238,104,112', L.cheek); glow(0.0400, 1.6985, 0.0260, 0.0110, '196,96,128', L.lid); // colour in the cheek, and over the lid
      const top: P2[] = [[0.0165, 1.6832], [0.0205, 1.6900 + up * 0.6], [0.0275, 1.6955 + up], [0.0365, 1.6975 + up], [0.0455, 1.6955 + up], [0.0530, 1.6902 + up * 0.4]], low: P2[] = [[0.0530, 1.6902 + up * 0.4], [0.0490, 1.6842 + lo], [0.0420, 1.6803 + lo], [0.0335, 1.6793 + lo], [0.0245, 1.6806 + lo], [0.0165, 1.6832]];
      if (E.shut) { band(LASH, [[0.0165, 1.6835, 0.0004], [0.0260, 1.6808, 0.0018], [0.0370, 1.6806, 0.0024], [0.0480, 1.6838, 0.0022], [0.0585, 1.6900, 0.0002]]); line('rgba(150,70,80,.6)', 1.1, [[0.022, 1.6890], [0.036, 1.6885], [0.049, 1.6915]]); }
      else {
        c.save(); c.beginPath(); path(top); { const q = low.map(k => e(...k)); for (let i = 0; i < q.length - 1; i++) { const a = q[Math.max(0, i - 1)], b = q[i], d = q[i + 1], f = q[Math.min(q.length - 1, i + 2)]; c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (f[0] - b[0]) / 6, d[1] - (f[1] - b[1]) / 6, d[0], d[1]); } } c.closePath(); c.fillStyle = '#f4f1f6'; c.fill(); c.clip();
        const [ix, iy0] = e(0.0342, 1.6887 + up * 0.5 + lo * 0.4), iy = iy0 + (E.dy ?? 0) * 1.2, rx = 12.2 * E.r * (L.child ? 1.14 : 1), ry = 13.6 * E.r * (L.child ? 1.3 : 1), disc = (k: number, dx = 0, dy = 0) => { c.beginPath(); c.ellipse(ix + dx, iy + dy, rx * k, ry * k, 0, 0, 7); c.fill(); };
        c.fillStyle = L.ring; disc(1); const g = c.createLinearGradient(0, iy - ry, 0, iy + ry); g.addColorStop(0, L.iris[0]); g.addColorStop(0.42, L.iris[1]); g.addColorStop(0.75, L.iris[2]); g.addColorStop(1, L.iris[3]); c.fillStyle = g; disc(0.88);
        c.strokeStyle = 'rgba(20,44,120,.45)'; c.lineWidth = 0.6; for (let a = 0; a < 6.28; a += 0.37) { c.beginPath(); c.moveTo(ix + Math.cos(a) * rx * 0.46, iy + Math.sin(a) * ry * 0.46); c.lineTo(ix + Math.cos(a) * rx * 0.74, iy + Math.sin(a) * ry * 0.74); c.stroke(); }
        c.fillStyle = '#0c1233'; disc(0.40, 0, -0.4);
        const sh = c.createLinearGradient(0, e(0, 1.6990 + up)[1], 0, e(0, 1.6895 + up)[1]); sh.addColorStop(0, 'rgba(44,22,66,.78)'); sh.addColorStop(1, 'rgba(44,22,66,0)'); c.fillStyle = sh; c.fillRect(0, 0, 256, 256); // shade under the lashes
        c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(ix - 4.2, iy - 4.6, 2.9, 3.4, 0.3, 0, 7); c.fill(); c.beginPath(); c.arc(ix + 4.4, iy + 5.0, 1.5, 0, 7); c.fill(); c.restore();
        // upper lashes: one full stroke, thickest past the middle, drawn out into a wing
        band(LASH, [[0.0150, 1.6815, 0.0004], [0.0205, 1.6894 + up * 0.6, 0.0016], [0.0275, 1.6947 + up, 0.0026], [0.0365, 1.6966 + up, 0.0034], [0.0455, 1.6944 + up, 0.0043], [0.0535, 1.6900 + up * 0.4, L.wing ? 0.0048 : 0.0030], L.wing ? [0.0618, 1.6968 + up * 0.4, 0.0004] : [0.0568, 1.6890, 0.0003]]);
        if (L.rouge) band(L.rouge, [[0.0490, 1.6985 + up, 0.0006], [0.0560, 1.6962 + up * 0.4, 0.0040], [0.0650, 1.7010 + up * 0.4, 0.0004]]);
        if (L.wing) for (const [z, y, dz, dy] of [[0.0425, 1.6992, 0.0050, 0.0042], [0.0480, 1.6975, 0.0070, 0.0050], [0.0530, 1.6935, 0.0100, 0.0025]]) poly(c, LASH, [e(z - 0.0022, y + up), e(z + 0.0022, y + up - 0.0012), e(z + dz, y + up * 0.6 + dy)]);
        line('rgba(146,66,84,.75)', 1.1, [[0.0205, 1.6950 + up], [0.0280, 1.7003 + up], [0.0375, 1.7026 + up], [0.0480, 1.7016 + up]]); // fold of the lid
        line('rgba(92,40,62,.85)', 1.1, [[0.0520, 1.6886 + lo * 0.5], [0.0485, 1.6837 + lo], [0.0420, 1.6798 + lo], [0.0335, 1.6788 + lo], [0.0270, 1.6796 + lo]]); for (const z of [0.0452, 0.0494]) line('rgba(60,28,50,.8)', 0.9, [[z, 1.6816 + (z - 0.0452) * 0.8 + lo], [z + 0.0022, 1.6790 + (z - 0.0452) * 0.9 + lo]]);
      }
      const a = E.bi * 0.8, b = E.bo * 0.6; band(L.brow, [[0.0140, 1.7078 + a + (L.child ? 0.0026 : 0), 0.0022 * L.thick], [0.0230, 1.7108 + (L.child ? 0.0016 : 0) + a * 0.6 + b * 0.3, 0.0029 * L.thick], [0.0350, 1.7138 + b * 0.8, 0.0025 * L.thick], [0.0465, 1.7139 + b, 0.0017 * L.thick], [0.0580, 1.7088 + b, 0.0002]]);
      glow(0.0062, 1.6470, 0.0060, 0.0042, '188,84,80', 0.40); line('rgba(128,48,52,.85)', 1.2, [[0.0034, 1.6447], [0.0056, 1.6456], [0.0076, 1.6450]]); // nostrils
      if (mood === 'strain' || mood === 'shout') line('rgba(176,92,92,.55)', 1.1, [[0.0030, 1.7080], [0.0046, 1.7030], [0.0036, 1.6985]]);
    }
    if (mood === 'tear') wet(c, L.child ? 1.6770 : 1.6795);
    const m = (z: number, y: number): P2 => [Z(z), Y(y)]; c.fillStyle = 'rgba(255,246,238,.38)'; c.beginPath(); c.ellipse(...m(-0.0012, 1.6560), 2.2, 4.2, 0, 0, 7); c.fill(); // light on the tip of the nose
    if (L.child) { // no lips to speak of: a line that curls at the ends, and a grin that shows one tooth
      const y = 1.6215, q = (w: number, col: string, ...p: P2[]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...m(...p[0])); c.quadraticCurveTo(...m(...p[1]), ...m(...p[2])); c.stroke(); };
      if (!open && (mood === 'smirk' || mood === 'soft')) { c.beginPath(); c.moveTo(...m(-0.0150, y + 0.0026)); c.quadraticCurveTo(...m(0, y - 0.0016), ...m(0.0165, y + 0.0038)); c.quadraticCurveTo(...m(0.0060, y - 0.0125), ...m(-0.0150, y + 0.0026)); c.fillStyle = '#8e2f3e'; c.fill(); c.save(); c.clip(); c.fillStyle = '#f08a92'; c.beginPath(); c.ellipse(...m(0.0025, y - 0.0085), 7, 4, 0, 0, 7); c.fill(); c.fillStyle = '#fffaf4'; c.fillRect(m(-0.012, 0)[0], m(0, y + 0.004)[1], 34, 6.2); c.restore(); q(1.5, '#7c2a3a', [-0.0160, y + 0.0032], [0, y - 0.0016], [0.0175, y + 0.0044]); }
      else if (!open) { const k = mood === 'focus' || mood === 'sad' || mood === 'shut' ? -0.0020 : 0.0024; q(1.7, '#8a3644', [-0.0115, y + k], [0, y - k], [0.0115, y + k]); q(1.8, 'rgba(214,120,116,.45)', [-0.0050, y - 0.0085], [0, y - 0.0095], [0.0050, y - 0.0085]); }
      return;
    }
    if (!open) {
      const y = 1.6232, k = mood === 'smirk' || mood === 'soft' || mood === 'tear' ? 0.0016 : mood === 'focus' ? -0.0006 : mood === 'sad' || mood === 'shut' ? -0.0010 : 0.0013, w = 0.0150, curve = (...p: P2[]) => { c.moveTo(...m(...p[0])); for (let i = 1; i + 1 < p.length; i += 2) c.quadraticCurveTo(...m(...p[i]), ...m(...p[i + 1])); };
      c.fillStyle = '#e4838c'; c.beginPath(); curve([-w, y + k], [-0.0100, y - 0.0094], [0, y - 0.0092], [0.0100, y - 0.0094], [w, y + k], [0, y + 0.0010], [-w, y + k]); c.fill();
      c.fillStyle = '#cf6272'; c.beginPath(); curve([-w, y + k], [-0.0095, y + 0.0054], [-0.0042, y + 0.0062], [-0.0015, y + 0.0062], [0, y + 0.0048], [0.0015, y + 0.0062], [0.0042, y + 0.0062], [0.0095, y + 0.0054], [w, y + k], [0.0070, y - 0.0012], [0, y + 0.0002], [-0.0070, y - 0.0012], [-w, y + k]); c.fill();
      c.strokeStyle = '#7c2a40'; c.lineWidth = 1.3; c.beginPath(); curve([-w - 0.0006, y + k + 0.0003], [-0.0070, y - 0.0014], [0, y], [0.0070, y - 0.0014], [w + 0.0006, y + k + 0.0003]); c.stroke();
      c.fillStyle = 'rgba(255,236,236,.75)'; c.beginPath(); c.ellipse(...m(-0.0030, y - 0.0044), 4.6, 1.25, 0.06, 0, 7); c.fill(); c.strokeStyle = 'rgba(176,92,88,.35)'; c.lineWidth = 2; c.beginPath(); curve([-0.0060, y - 0.0118], [0, y - 0.0128], [0.0060, y - 0.0118]); c.stroke();
    }
  }, 2);
}
export function kaoumaFace(mood: Mood, blink = false, open = SHAPE[mood][0] > 0) {
  return tex(c => {
    const e = (z: number, y: number) => [Z(z), Y(y)] as [number, number]; eyes(c, mood, '#e6dfd2', '#2f8f64', '#0e3526', HIS, blink); if (mood === 'tear') wet(c, 1.6850); c.lineCap = 'round';
    const ln = (col: string, w: number, ...p: [number, number][]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...e(...p[0])); if (p.length === 3) c.quadraticCurveTo(...e(...p[1]), ...e(...p[2])); else p.slice(1).forEach(q => c.lineTo(...e(...q))); c.stroke(); };
    ln('rgba(134,62,52,.75)', 1.6, [-0.0455, 1.7085], [-0.0425, 1.735]); ln('rgba(134,62,52,.75)', 1.6, [-0.0455, 1.681], [-0.0475, 1.665]); // the scar, above and below the eye
    const R = 'rgba(128,52,42,.62)', two = (w: number, ...p: [number, number][]) => { ln(R, w, ...p); ln(R, w, ...p.map(([z, y]) => [-z, y] as [number, number])); };
    if (mood === 'shout' || mood === 'strain') { two(2, [0.0035, 1.7105], [0.0060, 1.7030], [0.0042, 1.6965]); two(1.8, [0.0185, 1.6575], [0.0300, 1.6480], [0.0365, 1.6300]); two(1.3, [0.007, 1.669], [0.013, 1.6655]); }
    if (mood === 'focus') { two(1.6, [0.0035, 1.7075], [0.0050, 1.7025], [0.0040, 1.6975]); }
    if (mood === 'hurt') { two(1.7, [0.0185, 1.6560], [0.0290, 1.6470], [0.0350, 1.6330]); two(1.8, [0.0035, 1.7085], [0.0056, 1.7020], [0.0042, 1.6965]); ln(R, 1.4, [-0.012, 1.7135], [0, 1.7155], [0.012, 1.7135]); }
    if (mood === 'smirk') { ln(R, 1.7, [-0.0190, 1.6560], [-0.0300, 1.6450], [-0.0325, 1.6300]); }
    // painted mouth: line, corners, and the shade under the lip. The lips themselves are modelled
    if (!open) { ln('#2a0e10', 2, [-0.0225, 1.6146], [0, 1.6162], [0.0225, 1.6146]); two(2, [0.0205, 1.6147], [0.0248, 1.6132]); ln('rgba(140,68,56,.42)', 3, [-0.0085, 1.6030], [0, 1.6022], [0.0085, 1.6032]); }
  });
}
/** Kaima, when he looks out through Kaouma's face: he enjoys this. Same bones, another person behind the eyes */
export type KaimaMood = 'grin' | 'calm' | 'rage';
export const KAIMA_SHAPE: Record<KaimaMood, readonly [number, number, number, number]> = { grin: [1, 0, 0, 1], calm: [0, 1.05, 0, 0], rage: [1, 0, 0, 0] };
type P2 = [number, number];
/** one brush stroke along a curve: thin where it lands, full in the belly, drawn out to a point */
function brush(c: CanvasRenderingContext2D, col: string, [a, b, d, e]: [P2, P2, P2, P2], w: number, belly = 0.4) {
  const L: P2[] = [], R: P2[] = [], n = 28; for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t, q = (k: 0 | 1) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * d[k] + t * t * t * e[k], g = (k: 0 | 1) => 3 * u * u * (b[k] - a[k]) + 6 * u * t * (d[k] - b[k]) + 3 * t * t * (e[k] - d[k]);
    const l = Math.hypot(g(0), g(1)) || 1, h = w / 2 * Math.pow(Math.sin(Math.PI * Math.pow(t, Math.log(0.5) / Math.log(belly))), 0.8); L.push([q(0) - g(1) / l * h, q(1) + g(0) / l * h]); R.push([q(0) + g(1) / l * h, q(1) - g(0) / l * h]);
  } poly(c, col, [...L, ...R.reverse()].map(([z, y]) => [Z(z), Y(y)] as P2));
}
export function kaimaFace(mood: KaimaMood = 'grin') {
  return tex(c => {
    const M = '#12050a', I = '#08040a'; c.lineJoin = c.lineCap = 'round';
    const both = (col: string, p: [P2, P2, P2, P2], w: number, belly?: number) => { for (const s of [-1, 1]) brush(c, col, p.map(([z, y]) => [z * s, y]) as [P2, P2, P2, P2], w, belly); };
    // ---- his marks: the blades of the Kaimaren crest, let loose over the bones of the face
    for (let k = 0; k < 3; k++) { const t = Math.PI / 2 + k * Math.PI * 2 / 3, at = (r: number, o: number): P2 => [r * Math.cos(t + o), 1.7365 + r * 1.05 * Math.sin(t + o)]; brush(c, M, [at(0.0038, 0.2), at(0.0100, -0.5), at(0.0150, 0.1), at(0.0160, 1.15)], 0.0066, 0.45); } // the crest itself, turning, between the brows and the hair
    // (past z .06 the picture wraps round the side of the head. The mark along the jaw is drawn in the shader, which can see the side)
    both(M, [[0.097, 1.706], [0.088, 1.670], [0.062, 1.6610], [0.0290, 1.6685]], 0.0088, 0.52); // under the cheekbone, sweeping in to the nose
    both(M, [[0.096, 1.686], [0.088, 1.655], [0.068, 1.6470], [0.0460, 1.6520]], 0.0070, 0.5);
    // ---- eyes
    for (const s of [-1, 1]) {
      const lead = s < 0, e = (z: number, y: number): P2 => [Z(s * z), Y(y)], ln = (col: string, w: number, ...p: P2[]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...e(...p[0])); if (p.length === 3) c.quadraticCurveTo(...e(...p[1]), ...e(...p[2])); else p.slice(1).forEach(q => c.lineTo(...e(...q))); c.stroke(); };
      const r = mood === 'rage', k = mood === 'calm', up = k ? (lead ? 0.0006 : -0.0012) : r ? 0.0012 : 0, lo = k ? 0.0010 : r ? -0.0004 : 0.0008, bi = k ? (lead ? 0.0040 : 0.0016) : r ? -0.0022 : 0, bo = k ? (lead ? 0.0065 : -0.0030) : r ? 0.0040 : 0.0015;
      // the upper lid cuts down toward the nose like a blade. Calm, it only rests
      const top: P2[] = k ? [[0.0135, 1.6868], [0.021, 1.6925 + up], [0.034, 1.6952 + up], [0.047, 1.6955 + up], [0.0560, 1.6935 + up * 0.5]] : [[0.0125, 1.6845], [0.021, 1.6893 + up], [0.034, 1.6945 + up], [0.047, 1.6978 + up], [0.0565, 1.6985 + up]];
      const low: P2[] = [[0.0545, 1.6905 + lo], [0.046, 1.6850 + lo], [0.034, 1.6826 + lo], [0.022, 1.6828 + lo], [0.0135, 1.6845]];
      const brow: P2[] = [[0.0075, 1.6945 + bi], [0.0085, 1.7012 + bi], [0.021, 1.7052 + bi * 0.7 + bo * 0.3], [0.037, 1.7105 + bi * 0.3 + bo * 0.7], [0.053, 1.7150 + bo], [0.0690, 1.7160 + bo * 0.8], [0.054, 1.7098 + bo], [0.037, 1.7042 + bi * 0.3 + bo * 0.7], [0.019, 1.6975 + bi * 0.7 + bo * 0.3]];
      poly(c, k ? 'rgba(112,44,38,.62)' : 'rgba(74,20,24,.88)', [[0.0105, 1.6880] as P2, ...top.slice(1, 4), [0.050, 1.7075 + bo * 0.6] as P2, [0.030, 1.7010 + bi * 0.4 + bo * 0.5] as P2, [0.0095, 1.6960 + bi] as P2].map(q => e(...q))); // the hollow under the brow, one flat dark
      const shape = [...top, ...low].map(q => e(...q)); poly(c, '#f3efe6', shape); c.save(); c.beginPath(); shape.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip();
      const [ix, iy] = e(k ? 0.0338 : 0.0318, (k ? 1.6900 : 1.6892) + up * 0.5), R = r ? 4.9 : k ? 6.2 : 5.5, dot = (q: number) => { c.beginPath(); c.arc(ix, iy, q, 0, 7); c.fill(); };
      c.fillStyle = '#4a0310'; dot(R + 1); c.fillStyle = '#ff1c30'; dot(R); c.fillStyle = '#a80a1e'; c.beginPath(); c.arc(ix, iy, R, Math.PI, 0); c.fill(); c.fillStyle = I; dot(R * 0.42); c.fillStyle = '#fff'; c.beginPath(); c.arc(ix - 2, iy - 2, 1.15, 0, 7); c.fill();
      poly(c, 'rgba(40,14,30,.42)', [...top.map(([z, y]) => e(z, y - 0.0022)), e(0.0565, 1.712), e(0.012, 1.712)]); c.restore(); // shadow the lid throws on the white
      poly(c, I, [e(0.0095, 1.6822), ...top.map(([z, y], i) => e(z, y + [0.0010, 0.0026, 0.0032, 0.0034, 0.0030][i])), e(0.0655, k ? 1.6968 : 1.7022), ...top.slice(1).reverse().map(([z, y]) => e(z, y - 0.0004)), e(0.0135, 1.6846)]); // heavy upper lid
      ln(I, 1.2, [0.0545, 1.6905 + lo], [0.044, 1.6832 + lo], [0.031, 1.6823 + lo]); ln('rgba(122,48,42,.75)', 1.2, [0.018, 1.6785], [0.032, 1.6752 + lo], [0.048, 1.6800]);
      poly(c, I, brow.map(q => e(...q))); if (s < 0) poly(c, '#d29a84', [e(0.0462, 1.7185 + bo), e(0.0494, 1.7185 + bo), e(0.0468, 1.7055 + bo), e(0.0438, 1.7055 + bo)]);
      if (!k) { ln('rgba(98,30,30,.8)', 1.6, [0.0030, 1.7060], [0.0062, 1.6990], [0.0040, 1.6925]); ln('rgba(98,30,30,.7)', 1.3, [0.0055, 1.6860], [0.0105, 1.6800], [0.0170, 1.6775]); }
      // the cheek pushed up by the mouth
      if (mood === 'grin') { ln('rgba(98,30,30,.85)', 1.8, [0.0190, 1.6540], [0.0400, 1.6480], [0.0445, 1.6240]); ln('rgba(98,30,30,.6)', 1.3, [0.0300, 1.6760], [0.0420, 1.6735], [0.0520, 1.6780]); }
      if (r) { ln('rgba(98,30,30,.8)', 1.8, [0.0185, 1.6575], [0.0310, 1.6480], [0.0370, 1.6280]); ln('rgba(98,30,30,.7)', 1.3, [0.0065, 1.6700], [0.0130, 1.6655], [0.0150, 1.6620]); }
      if (k && lead) ln('rgba(98,30,30,.75)', 1.7, [0.0190, 1.6560], [0.0300, 1.6450], [0.0325, 1.6290]);
    }
    if (mood === 'calm') { c.strokeStyle = '#2a0e10'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(Z(-0.0235), Y(1.6146)); c.lineTo(Z(0), Y(1.6162)); c.lineTo(Z(0.0225), Y(1.6146)); c.stroke(); }
  }, 2);
}
export function nohFace() {
  return tex(c => {
    for (const s of [-1, 1]) { const X = (d: number) => 128 + s * d; poly(c, '#141015', [[X(16), 104], [X(34), 97], [X(56), 100], [X(48), 108], [X(26), 110]]); poly(c, '#b9ad97', [[X(18), 114], [X(38), 116], [X(56), 108], [X(40), 120]]); c.fillStyle = 'rgba(30,24,30,.75)'; c.beginPath(); c.ellipse(X(36), 58, 17, 7, s * 0.15, 0, 7); c.fill(); c.fillStyle = 'rgba(196,60,52,.5)'; c.beginPath(); c.ellipse(X(56), 146, 13, 10, 0, 0, 7); c.fill(); }
    poly(c, '#a02a2a', [[98, 178], [118, 172], [128, 175], [138, 172], [158, 178], [128, 194]]); poly(c, '#1a0f10', [[104, 179], [152, 179], [128, 184]]);
    c.strokeStyle = 'rgba(120,96,78,.8)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(168, 26); c.lineTo(158, 52); c.lineTo(170, 74); c.lineTo(160, 92); c.stroke();
  });
}
