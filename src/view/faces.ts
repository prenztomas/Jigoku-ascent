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
function tex(draw: (c: CanvasRenderingContext2D) => void, k = 1) { const c = document.createElement('canvas'); c.width = c.height = S * k; const x = c.getContext('2d')!; x.scale(2 * k, 2 * k); draw(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }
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
