// Faces are drawn on a canvas and projected onto the head, so they stay sharp in close-ups.
import * as THREE from 'three';
export type Mood = 'calm' | 'smirk' | 'focus' | 'strain' | 'shout' | 'hurt';
/** which head to show (0 lips closed, 1 open) and how far to push its two shapes: smirk and set jaw, or pain and gritted teeth */
export const SHAPE: Record<Mood, [open: number, a: number, b: number]> = { calm: [0, 0.32, 0], smirk: [0, 1, 0], focus: [0, 0, 1], strain: [1, 0, 1], shout: [1, 0, 0], hurt: [1, 0.55, 0.65] };
interface Eye { /** upper lid, lower lid, inner and outer brow, iris size, 1 = shut */ up: number; low: number; bi: number; bo: number; r: number; shut?: number }
// Anger lives in the brow and a narrowed eye. Never open the lids past the iris: white all round it reads as startled
const EYES: Record<Mood, [his_left: Eye, his_right: Eye]> = {
  calm: [{ up: -0.0012, low: 0.0004, bi: 0, bo: 0.0014, r: 1 }, { up: -0.0015, low: 0.0005, bi: -0.0006, bo: 0, r: 1 }],
  smirk: [{ up: -0.0008, low: 0.0014, bi: 0.0018, bo: 0.0058, r: 1 }, { up: -0.0024, low: 0.0014, bi: -0.0012, bo: -0.0008, r: 1 }],
  focus: [{ up: -0.0026, low: 0.0010, bi: -0.0028, bo: 0.0006, r: 1 }, { up: -0.0026, low: 0.0010, bi: -0.0028, bo: 0.0006, r: 1 }],
  strain: [{ up: -0.0022, low: 0.0022, bi: -0.0048, bo: 0.0026, r: 0.96 }, { up: -0.0022, low: 0.0022, bi: -0.0048, bo: 0.0026, r: 0.96 }],
  shout: [{ up: -0.0004, low: 0.0008, bi: -0.0062, bo: 0.0046, r: 0.92 }, { up: -0.0004, low: 0.0008, bi: -0.0062, bo: 0.0046, r: 0.92 }],
  hurt: [{ up: 0, low: 0, bi: -0.0046, bo: -0.0044, r: 1, shut: 1 }, { up: -0.0022, low: 0.0022, bi: -0.0036, bo: 0.0004, r: 0.96 }],
};
const S = 512;
function tex(draw: (c: CanvasRenderingContext2D) => void) { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d')!; x.scale(2, 2); draw(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }
const poly = (c: CanvasRenderingContext2D, col: string, p: number[][]) => { c.fillStyle = col; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
const Z = (z: number) => 128 + z * 1280, Y = (y: number) => 256 - (y - 1.57) * 1280;
function eyes(c: CanvasRenderingContext2D, mood: Mood, white: string, iris: string, ring: string) {
  const I = '#0a0709'; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const E = EYES[mood][s < 0 ? 0 : 1], e = (z: number, y: number) => [Z(s * (0.0328 + (z - 0.0368) * 0.84)), Y(1.6905 + (y - 1.692) * 1.2)] as [number, number], w = (z: number, y: number) => [Z(s * (0.0338 + (z - 0.0368) * 0.98)), Y(1.6905 + (y - 1.692) * 1.2)] as [number, number], up = E.up, lo = E.low;
    const line = (col: string, w: number, p: number[][]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); p.forEach(([z, y], i) => i ? c.lineTo(...e(z, y)) : c.moveTo(...e(z, y))); c.stroke(); };
    if (E.shut) { // squeezed shut: one thick crease, bent up in the middle, with folds at the corner
      poly(c, I, [e(0.0105, 1.6905), e(0.022, 1.6918), e(0.036, 1.6905), e(0.05, 1.6922), e(0.061, 1.6975), e(0.052, 1.6905), e(0.037, 1.6876), e(0.022, 1.6890)]); for (const d of [-0.0022, 0.0022]) line('rgba(70,24,22,.75)', 1.5, [[0.0628, 1.6955 + d * 0.5], [0.0685, 1.6965 + d * 1.6]]);
    } else {
      const top = [e(0.0115, 1.6895), e(0.019, 1.6948 + up), e(0.033, 1.6975 + up), e(0.047, 1.698 + up), e(0.059, 1.6955 + up * 0.5)], low = [e(0.057, 1.6925 + lo * 0.5), e(0.047, 1.6872 + lo), e(0.035, 1.6852 + lo), e(0.023, 1.686 + lo), e(0.0115, 1.6885)];
      poly(c, white, [...top, ...low]); c.save(); c.beginPath(); [...top, ...low].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip();
      // the iris fills the opening from lid to lid, a touch inward, so both eyes meet on the same point ahead
      const [ix, iy] = e(0.0352, 1.6920 + up * 0.45 + lo * 0.3), rx = 9.7 * E.r, ry = 10.8 * E.r, disc = (k: number, more = 0) => { c.beginPath(); c.ellipse(ix, iy, rx * k + more, ry * k + more, 0, 0, 7); c.fill(); }; c.fillStyle = ring; disc(1, 1.3);
      const g = c.createLinearGradient(0, iy - ry, 0, iy + ry); g.addColorStop(0, ring); g.addColorStop(0.45, iris); g.addColorStop(1, iris === '#2f8f64' ? '#7fe0a4' : iris); c.fillStyle = g; disc(1);
      c.strokeStyle = ring; c.lineWidth = 0.6; for (let a = 0; a < 6.28; a += 0.45) { c.beginPath(); c.moveTo(ix + Math.cos(a) * rx * 0.5, iy + Math.sin(a) * ry * 0.5); c.lineTo(ix + Math.cos(a) * rx * 0.85, iy + Math.sin(a) * ry * 0.85); c.stroke(); }
      c.fillStyle = I; disc(0.4); c.fillStyle = 'rgba(40,14,24,.5)'; c.beginPath(); c.moveTo(...e(0.008, 1.692)); [[0.019, 1.6948], [0.033, 1.6975], [0.047, 1.698], [0.062, 1.695]].forEach(([z, y]) => c.lineTo(...e(z, y + up - 0.0028))); c.lineTo(...e(0.062, 1.71)); c.lineTo(...e(0.008, 1.71)); c.fill(); // the lid's own shadow
      c.fillStyle = '#fbf8ee'; c.beginPath(); c.arc(ix - 3.4, iy - 2.4, 1.9, 0, 7); c.fill(); c.beginPath(); c.arc(ix + 3, iy + 3.2, 0.9, 0, 7); c.fill(); c.restore();
      poly(c, I, [e(0.0095, 1.6878), e(0.0125, 1.6922), e(0.019, 1.6975 + up), e(0.033, 1.7006 + up), e(0.048, 1.7012 + up), e(0.0635, 1.6978 + up * 0.5), e(0.0585, 1.6946 + up * 0.5), e(0.047, 1.6974 + up), e(0.033, 1.6966 + up), e(0.02, 1.6938 + up)]);
      line('rgba(120,52,44,.7)', 1.2, [[0.02, 1.7005 + up], [0.034, 1.7030 + up], [0.05, 1.7030 + up]]); // crease of the lid
      line('rgba(52,18,20,.85)', 1.3, [[0.057, 1.692 + lo * 0.5], [0.047, 1.6866 + lo], [0.034, 1.6846 + lo]]); if (mood === 'strain' || mood === 'shout' || mood === 'hurt') line('rgba(140,60,50,.6)', 1.4, [[0.018, 1.6818], [0.030, 1.6796], [0.044, 1.6808]]);
    }
    // brow: a wedge that thins outward, with a few hairs breaking its edge
    const a = E.bi, b = E.bo, m = (a + b) / 2; poly(c, I, [w(0.0085, 1.6995 + a), w(0.0098, 1.7066 + a), w(0.02, 1.7082 + a * 0.6 + b * 0.2), w(0.034, 1.7104 + m), w(0.053, 1.7130 + b), w(0.0685, 1.7098 + b), w(0.055, 1.7084 + b), w(0.034, 1.7046 + m), w(0.0145, 1.6998 + a)]);
    for (const [z, y] of [[0.0125, 1.7066], [0.021, 1.7082], [0.031, 1.7098]]) { c.strokeStyle = I; c.lineWidth = 1.1; c.beginPath(); c.moveTo(...w(z, y + a * 0.7 + b * 0.2 - 0.001)); c.lineTo(...w(z + 0.0055, y + a * 0.6 + b * 0.3 + 0.0018)); c.stroke(); };
    if (s < 0) poly(c, '#d29a84', [w(0.0465, 1.7155 + b), w(0.0498, 1.7155 + b), w(0.0468, 1.7035 + m), w(0.0437, 1.7035 + m)]); // old cut through the brow
  }
}
export function kaoumaFace(mood: Mood) {
  return tex(c => {
    const e = (z: number, y: number) => [Z(z), Y(y)] as [number, number]; eyes(c, mood, '#e6dfd2', '#2f8f64', '#0e3526'); c.lineCap = 'round';
    const ln = (col: string, w: number, ...p: [number, number][]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...e(...p[0])); if (p.length === 3) c.quadraticCurveTo(...e(...p[1]), ...e(...p[2])); else p.slice(1).forEach(q => c.lineTo(...e(...q))); c.stroke(); };
    ln('rgba(134,62,52,.75)', 1.6, [-0.0455, 1.7085], [-0.0425, 1.735]); ln('rgba(134,62,52,.75)', 1.6, [-0.0455, 1.681], [-0.0475, 1.665]); // the scar, above and below the eye
    const R = 'rgba(128,52,42,.62)', two = (w: number, ...p: [number, number][]) => { ln(R, w, ...p); ln(R, w, ...p.map(([z, y]) => [-z, y] as [number, number])); };
    if (mood === 'shout' || mood === 'strain') { two(2, [0.0035, 1.7105], [0.0060, 1.7030], [0.0042, 1.6965]); two(1.8, [0.0185, 1.6575], [0.0300, 1.6480], [0.0365, 1.6300]); two(1.3, [0.007, 1.669], [0.013, 1.6655]); }
    if (mood === 'focus') { two(1.6, [0.0035, 1.7075], [0.0050, 1.7025], [0.0040, 1.6975]); }
    if (mood === 'hurt') { two(1.7, [0.0185, 1.6560], [0.0290, 1.6470], [0.0350, 1.6330]); two(1.8, [0.0035, 1.7085], [0.0056, 1.7020], [0.0042, 1.6965]); ln(R, 1.4, [-0.012, 1.7135], [0, 1.7155], [0.012, 1.7135]); }
    if (mood === 'smirk') { ln(R, 1.7, [-0.0190, 1.6560], [-0.0300, 1.6450], [-0.0325, 1.6300]); }
    // painted mouth: line, corners, and the shade under the lip. The lips themselves are modelled
    if (!SHAPE[mood][0]) { ln('#2a0e10', 2, [-0.0225, 1.6146], [0, 1.6162], [0.0225, 1.6146]); two(2, [0.0205, 1.6147], [0.0248, 1.6132]); ln('rgba(140,68,56,.42)', 3, [-0.0085, 1.6030], [0, 1.6022], [0.0085, 1.6032]); }
  });
}
/** Kaima's mark: his old brow scar tears open into black flame that climbs one side of the face */
export function kaimaFace() {
  return tex(c => {
    const ink = (p: number[][]) => { const q = p.map(([z, y]) => [Z(z), Y(y)]); c.strokeStyle = '#ff1226'; c.lineWidth = 2.6; c.lineJoin = 'miter'; c.beginPath(); q.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.stroke(); poly(c, '#0a0408', q); };
    // off the scar on his left: up through the brow, down the cheek
    ink([[-0.031, 1.735], [-0.04, 1.752], [-0.036, 1.751], [-0.043, 1.768], [-0.026, 1.75], [-0.03, 1.75], [-0.024, 1.736]]); ink([[-0.03, 1.676], [-0.045, 1.655], [-0.041, 1.654], [-0.056, 1.628], [-0.034, 1.65], [-0.037, 1.651], [-0.023, 1.671]]); ink([[-0.05, 1.68], [-0.066, 1.66], [-0.062, 1.659], [-0.074, 1.636], [-0.056, 1.656], [-0.059, 1.657], [-0.043, 1.676]]);
    ink([[0.036, 1.676], [0.052, 1.654], [0.048, 1.653], [0.062, 1.624], [0.04, 1.648], [0.043, 1.649], [0.028, 1.67]]); ink([[0.054, 1.682], [0.07, 1.664], [0.066, 1.663], [0.078, 1.642], [0.06, 1.66], [0.063, 1.661], [0.047, 1.677]]);
    eyes(c, 'shout', '#1a0508', '#ff1a2c', '#5a0410');
  });
}
export function nohFace() {
  return tex(c => {
    for (const s of [-1, 1]) { const X = (d: number) => 128 + s * d; poly(c, '#141015', [[X(16), 104], [X(34), 97], [X(56), 100], [X(48), 108], [X(26), 110]]); poly(c, '#b9ad97', [[X(18), 114], [X(38), 116], [X(56), 108], [X(40), 120]]); c.fillStyle = 'rgba(30,24,30,.75)'; c.beginPath(); c.ellipse(X(36), 58, 17, 7, s * 0.15, 0, 7); c.fill(); c.fillStyle = 'rgba(196,60,52,.5)'; c.beginPath(); c.ellipse(X(56), 146, 13, 10, 0, 0, 7); c.fill(); }
    poly(c, '#a02a2a', [[98, 178], [118, 172], [128, 175], [138, 172], [158, 178], [128, 194]]); poly(c, '#1a0f10', [[104, 179], [152, 179], [128, 184]]);
    c.strokeStyle = 'rgba(120,96,78,.8)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(168, 26); c.lineTo(158, 52); c.lineTo(170, 74); c.lineTo(160, 92); c.stroke();
  });
}
