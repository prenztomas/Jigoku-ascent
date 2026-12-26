// Faces are drawn on a canvas and projected onto the head, so they stay sharp in close-ups.
import * as THREE from 'three';
export type Mood = 'calm' | 'shout' | 'hurt';
const S = 512;
function tex(draw: (c: CanvasRenderingContext2D) => void) { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d')!; x.scale(2, 2); draw(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }
const poly = (c: CanvasRenderingContext2D, col: string, p: number[][]) => { c.fillStyle = col; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
const Z = (z: number) => 128 + z * 1280, Y = (y: number) => 256 - (y - 1.57) * 1280;
function eyes(c: CanvasRenderingContext2D, mood: Mood, white: string, iris: string, ring: string) {
  const I = '#0a0709', w = mood === 'shout' ? 1 : 0, hurt = mood === 'hurt' ? 1 : 0;
  for (const s of [-1, 1]) {
    const e = (z: number, y: number) => [Z(s * z), Y(y)] as [number, number], up = 0.0016 * w - 0.0055 * hurt;
    // narrow eyes: the lid cuts across the top of the iris
    const top = [e(0.0115, 1.6895), e(0.019, 1.6948 + up), e(0.033, 1.6975 + up), e(0.047, 1.698 + up), e(0.059, 1.6955)], low = [e(0.057, 1.6925), e(0.047, 1.6872), e(0.035, 1.6852), e(0.023, 1.686), e(0.0115, 1.6885)];
    poly(c, white, [...top, ...low]); c.save(); c.beginPath(); [...top, ...low].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip();
    const [ix, iy] = e(0.0368, 1.6926), r = 7.2; c.fillStyle = ring; c.beginPath(); c.arc(ix, iy, r + 1.6, 0, 7); c.fill(); c.fillStyle = iris; c.beginPath(); c.arc(ix, iy + 1, r, 0, 7); c.fill(); c.fillStyle = I; c.beginPath(); c.arc(ix, iy, 3.1 - w * 0.6, 0, 7); c.fill();
    c.fillStyle = 'rgba(40,14,16,.5)'; c.fillRect(ix - 45, Y(1.6985 + up), 90, 7.5); c.fillStyle = '#f4efe2'; c.beginPath(); c.arc(ix - 3.4, iy - 1.6, 1.5, 0, 7); c.fill(); c.restore();
    poly(c, I, [e(0.0095, 1.6878), e(0.0125, 1.6918), e(0.019, 1.6972 + up), e(0.033, 1.7004 + up), e(0.048, 1.701 + up), e(0.0608, 1.6968), e(0.0585, 1.6946), e(0.047, 1.6974 + up), e(0.033, 1.6966 + up), e(0.02, 1.6938 + up)]); // upper lashes
    c.strokeStyle = 'rgba(52,18,20,.9)'; c.lineWidth = 1.3; c.lineCap = 'round'; c.beginPath(); c.moveTo(...e(0.057, 1.692)); c.lineTo(...e(0.047, 1.6866)); c.lineTo(...e(0.034, 1.6846)); c.stroke();
    // a straight, heavy brow sitting almost on the lid, angled down to the nose
    const a = 0.0024 * w, h = hurt ? -0.004 : 0; poly(c, I, [e(0.0085, 1.6978 - a - h), e(0.0098, 1.7052 - a - h), e(0.03, 1.7085 - a * 0.3), e(0.053, 1.7122 + a + h), e(0.0685, 1.7098 + a + h), e(0.055, 1.7075 + a + h), e(0.032, 1.7022 - a * 0.3), e(0.0145, 1.6985 - a - h)]);
    if (s < 0) poly(c, '#c98f7a', [e(0.0455, 1.7155), e(0.0495, 1.7155), e(0.0465, 1.7015), e(0.043, 1.7015)]); // old cut through the brow
  }
}
export function kaoumaFace(mood: Mood) {
  return tex(c => {
    const e = (z: number, y: number) => [Z(z), Y(y)] as [number, number], open = mood === 'shout'; eyes(c, mood, '#d8d0c2', '#2f8f64', '#12382a');
    c.strokeStyle = 'rgba(134,62,52,.75)'; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(...e(-0.0455, 1.7055)); c.lineTo(...e(-0.0425, 1.735)); c.moveTo(...e(-0.0455, 1.683)); c.lineTo(...e(-0.0475, 1.668)); c.stroke(); // its scar, above and below the eye
    // lips are painted: a dark upper, a lit lower, a firm line between
    const lip = (col: string, up: number[][], dn: number[][]) => poly(c, col, [...up.map(([z, y]) => e(-z, y)), ...up.slice(0, -1).reverse().map(([z, y]) => e(z, y)), ...dn.map(([z, y]) => e(z, y)), ...dn.slice(0, -1).reverse().map(([z, y]) => e(-z, y))]);
    if (open) for (const s of [-1, 1]) { poly(c, 'rgba(120,48,40,.7)', [e(s * 0.0165, 1.662), e(s * 0.025, 1.6545), e(s * 0.0375, 1.636), e(s * 0.037, 1.624), e(s * 0.034, 1.637), e(s * 0.024, 1.6505)]); poly(c, 'rgba(120,48,40,.6)', [e(s * 0.002, 1.7075), e(s * 0.0055, 1.7055), e(s * 0.0045, 1.696), e(s * 0.0032, 1.7005)]); }
    else {
      lip('rgba(142,72,62,.75)', [[0.0215, 1.6262], [0.0085, 1.6352], [0, 1.6338]], [[0.0215, 1.6262], [0.01, 1.6255], [0, 1.625]]); lip('rgba(196,128,110,.6)', [[0.019, 1.6258], [0.01, 1.6262], [0, 1.6256]], [[0.019, 1.6258], [0.011, 1.6146], [0, 1.6132]]);
      c.strokeStyle = '#1c0a0c'; c.lineWidth = 2.3; c.beginPath(); c.moveTo(...e(-0.0232, 1.6245)); c.quadraticCurveTo(...e(-0.012, 1.6266), ...e(0, 1.6252)); c.quadraticCurveTo(...e(0.012, 1.6266), ...e(0.0236, 1.6256)); c.stroke();
    }
    c.strokeStyle = 'rgba(140,68,56,.42)'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(...e(-0.0085, 1.6075 - (open ? 0.021 : 0))); c.lineTo(...e(0.008, 1.6078 - (open ? 0.021 : 0))); c.stroke(); // under the lower lip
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
