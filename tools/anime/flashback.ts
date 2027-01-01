// Warehouse Three, five years ago. Nobody has any powers. Nishoto remembers a hero and a villain; Kaouma remembers a tired man in the rain.
import { films, stand, walk, mv, st, pose, mixP, bone, spot, V, type Act, type Cam, type Shot, type View } from './studio'; import * as D from './draw'; import { BI } from '../../src/view/rig'; import { READY } from '../../src/view/nishoto-poses';
const PI = Math.PI, K = 0, N = 1, BLUE = { dark: '#0c1c4a', light: '#dff0ff', mix: 0.5 }, RED = { dark: '#3a0a1c', light: '#ffe4d0', mix: 0.5 }, GREY = { dark: '#16203a', light: '#e6e4f0', mix: 0.55, sat: 0.72 };
const go = (a: Cam, b: Cam, u: number): Cam => { const e = D.ease(u), f = (p: [number, number, number], q: [number, number, number]) => p.map((v, i) => v + (q[i] - v) * e) as [number, number, number]; return { at: f(a.at, b.at), to: f(a.to, b.to), fov: D.mix(a.fov, b.fov, e), roll: D.mix(a.roll ?? 0, b.roll ?? 0, e), shake: a.shake }; };
const guns = (o: object = {}) => pose(N, { ...READY, ...o }), AIM = { yaw: 0.55, cp: 0.02, lean: 0.03, ny: 0.3, np: 0.04, hy: 0.86, lx: 0.72, ly: 1.42, lz: -0.13, rx: 0.68, ry: 1.38, rz: 0.17, le: 0.02, re: 0.02, fx: 0.28, gx: -0.3, gp: 0.3 };
/** a muzzle, in the picture */ const muzzle = (side: 'haL' | 'haR', way: number) => { const p = bone(N, BI[side]); return spot(p.add(V(0.3 * way, 0.05, 0))); };
const eyes = (id: number, turn: number, o: Partial<Cam> = {}): Cam => { const s = Math.cos(turn); return { at: [s * 1.15, 1.63, 0.62], to: [0.02 * s, 1.55, 0.03], fov: 13, ...o } as Cam; };

/** arms wide, head back */ const villain = (t: number) => { const b = Math.sin(t * 19) * 0.03; return pose(K, { hy: 0.93, yaw: 0.15, cy: 0, cp: -0.26 + b, lean: -0.08, ny: 0, np: -0.34 + b, nr: 0, cr: 0, lx: 0.12, ly: 1.34 + b, lz: -0.62, rx: 0.12, ry: 1.38 + b, rz: 0.62, le: 0.2, re: 0.2, fx: 0.1, fz: -0.2, gx: -0.1, gz: 0.2 }); };
// ---------- as Nishoto tells it
const n1: Shot[] = [
  { // boots in the rain
    dur: 1.9, rainy: true, act: t => ({ [N]: { p: walk(N, 0.6 + t * 1.15), x: -3.4 + t * 1.15, z: 0.5, face: 'focus', wind: 1.2, rim: ['#ff5a8a', 0.8] } }),
    views: (t, u) => [{ cam: go({ at: [-0.6, 0.16, 1.75], to: [-3.0, 0.42, 0.4], fov: 38, roll: 0.05 }, { at: [0.15, 0.22, 1.9], to: [-1.2, 1.0, 0.4], fov: 38, roll: 0.02 }, u) }], over: (c, t) => { D.rain(c, t, { a: 0.4 }); D.tear(c, 1 - D.out(t * 3), '#0a0a10', 1); } },
  { // the hero shot
    dur: 1.7, rainy: true, act: t => ({ [N]: { p: walk(N, 2.8 + t * 1.0), x: -1.6 + t * 1.0, z: 0.3, face: 'focus', wind: 1.6, rim: ['#8fd0ff', 0.9] } }),
    views: (t, u) => [{ cam: go({ at: [2.3, 0.75, 1.5], to: [-1.4, 1.25, 0.2], fov: 30, roll: -0.09 }, { at: [2.2, 0.85, 1.2], to: [-0.2, 1.3, 0.2], fov: 27, roll: -0.05 }, u) }], over: (c, t) => { D.rain(c, t, { a: 0.4 }); D.say(c, 'I had no badge. I had no backup.', t - 0.15); } },
  { // the villain, as he remembers him
    dur: 2.0, rainy: true, act: t => ({ [K]: { p: mixP({ ...stand(K, t), np: 0.3 }, villain(t), D.ease((t - 0.25) * 5)), x: 1.2, z: 0, turn: PI, face: 'smirk', open: t > 0.4, wind: 2.4, rim: ['#ff2a4a', 1] } }),
    views: (t, u) => [{ flat: true, cam: go({ at: [-1.3, 0.45, 0.85], to: [1.1, 1.24, 0.1], fov: 34, roll: 0.13 }, { at: [-0.75, 0.5, 0.65], to: [1.1, 1.36, 0.1], fov: 34, roll: 0.17 }, u), mood: { dark: '#2a0008', light: '#ffd8d0', mix: 0.7 }, under: c => { D.fill(c, '#c40d22'); D.rush(c, t, { x: 700, y: 330, color: '#0a0508', n: 44, inner: 330, thick: 26, a: 1 }); D.dots(c, '#0a0508', { from: [0, 720], to: [420, 330], size: 20 }); } }],
    over: (c, t) => { if (t > 0.4) { const w = Math.sin(D.twos(t) * 2.1) * 0.02; D.cards(c, 'MWAHAHA!', 420, 560, 104, t - 0.4, '#17a566', { angle: -0.1 + w, seed: 2 }); } } },
  { // his eyes
    dur: 0.95, act: t => ({ [N]: { p: pose(N, { ny: 0, np: 0, yaw: 0, cy: 0 }), x: 0, face: t > 0.3 ? 'strain' : 'focus', open: false, wind: 1 } }),
    views: (t, u) => [{ flat: true, cam: eyes(N, 0, { fov: 12 - u * 1.4 }), poly: [[-20, D.mix(360, 190, D.out(t * 9))], [1300, D.mix(360, 130, D.out(t * 9))], [1300, D.mix(360, 540, D.out(t * 9))], [-20, D.mix(360, 600, D.out(t * 9))]], mood: BLUE, under: c => { D.streak(c, t, { bg: '#123a8c', colors: ['#2f6fe0', '#0a1c50', '#8fc4ff'], angle: -0.05, speed: 5200 }); } }],
    over: (c, t) => { const k = D.out(t * 9); c.save(); c.strokeStyle = '#f7f3e8'; c.lineWidth = 9; c.beginPath(); c.moveTo(-20, D.mix(360, 190, k)); c.lineTo(1300, D.mix(360, 130, k)); c.moveTo(1300, D.mix(360, 540, k)); c.lineTo(-20, D.mix(360, 600, k)); c.stroke(); c.restore(); } },
  { // guns
    dur: 1.9, rainy: true, act: t => { const s = (t * 5.2) % 1, i = Math.floor(t * 5.2), on = t > 0.42, k = on ? (1 - s) ** 2 : 0, l = i % 2; return { [N]: { p: t < 0.3 ? guns({ lean: 0.1, hy: 0.8 }) : pose(N, { ...AIM, lx: AIM.lx - (l ? k : 0) * 0.13, ly: AIM.ly + (l ? k : 0) * 0.1, rx: AIM.rx - (l ? 0 : k) * 0.13, ry: AIM.ry + (l ? 0 : k) * 0.1, cp: 0.02 - k * 0.05, lean: 0.03 - k * 0.06 }), x: -1.5, z: 0.2, face: on ? 'shout' : 'strain', arm: true, wind: 1.5, rim: ['#ffb040', on ? 0.4 + k : 0.5] } }; },
    views: (t, u) => [{ cam: { ...go({ at: [1.35, 1.0, 1.15], to: [-1.25, 1.32, 0.12], fov: 36, roll: 0.1 }, { at: [0.95, 1.1, 0.95], to: [-1.2, 1.36, 0.12], fov: 36, roll: 0.07 }, u), shake: t > 0.42 ? 0.018 : 0 }, mood: { ...BLUE, gain: t > 0.42 && (t * 5.2) % 1 < 0.35 ? 1.7 : 1.32 } }],
    over: (c, t) => { D.rain(c, t, { a: 0.4 }); const s = (t * 5.2) % 1, i = Math.floor(t * 5.2); if (t > 0.42 && s < 0.42) { const [x, y] = muzzle(i % 2 ? 'haL' : 'haR', 1); D.burst(c, x, y, 190 * (1 - s), i); D.rush(c, t, { x, y, n: 26, inner: 260, color: '#ffe9b0', a: 0.7 }); } } },
  { // he slides between the shots
    dur: 1.6, rainy: true, slow: 0.55, act: t => ({ [K]: { p: t < 0.35 ? st('step', t * 60) : mixP(st('step', 21 + (t - 0.35) * 14), pose(K, { hy: 0.62, lean: 0.5, yaw: 0.4, cp: 0.2, lx: 0.4, ly: 0.9, rx: -0.2, ry: 0.95, rz: 0.42, fx: 0.44, gx: -0.46, gp: 0.8 }), D.ease((t - 0.35) * 3)), x: 1.3 - t * 0.5, z: 0.1 + D.ease(t * 2.4) * 0.35, turn: PI, face: 'smirk', wind: 2.5, rim: ['#ff4a5a', 0.9] } }),
    views: (t, u) => [{ cam: go({ at: [-1.3, 0.8, 2.1], to: [1.0, 1.1, 0.2], fov: 34, roll: -0.12 }, { at: [-0.9, 0.7, 1.8], to: [0.95, 1.0, 0.3], fov: 32, roll: -0.16 }, u), mood: BLUE }],
    over: (c, t) => { D.drops(c, t); for (let i = 0; i < 4; i++) { const r = D.rnd(i + 11), y = [130, 610, 215, 665][i], p = (t * 1500 * (0.8 + r() * 0.3) + i * 340 - 200) % 1900 - 200, l = 420; c.save(); const g = c.createLinearGradient(p - l, 0, p, 0); g.addColorStop(0, 'rgba(255,220,140,0)'); g.addColorStop(1, 'rgba(255,246,214,.95)'); c.strokeStyle = g; c.lineWidth = 7; c.beginPath(); c.moveTo(p - l, y - l * 0.05); c.lineTo(p, y); c.stroke(); c.fillStyle = '#fffdf0'; c.beginPath(); c.ellipse(p, y, 15, 5, 0.05, 0, 7); c.fill(); c.restore(); } } },
  { // both of them, cut in half
    dur: 1.25, act: t => ({ [N]: { p: mv('nL2', 3 + t * 2.6), x: -4, turn: 0, face: 'shout', wind: 3 }, [K]: { p: mv('L2', 3 + t * 2.6), x: 4, turn: PI, face: 'shout', wind: 3 } }),
    views: t => { const k = D.out(t * 7), d = (1 - k) * 760, f = t * 0.12; const v: View[] = [
      { flat: true, only: [N], cam: { at: [-2.3 - f, 1.36, 1.25], to: [-3.82, 1.46, -0.12], fov: 24, roll: 0.08 }, poly: [[-60 - d, -20], [760 - d, -20], [540 - d, 740], [-60 - d, 740]], mood: BLUE, under: c => D.streak(c, t, { bg: '#0e2f7a', colors: ['#3f86f0', '#071436', '#cfe4ff'], angle: -0.25, thick: 20 }) },
      { flat: true, only: [K], cam: { at: [2.3 + f, 1.3, 1.25], to: [3.84, 1.42, -0.5], fov: 24, roll: -0.08 }, poly: [[760 + d, -20], [1340 + d, -20], [1340 + d, 740], [540 + d, 740]], mood: { ...RED, mix: 0.4 }, under: c => D.streak(c, t, { bg: '#a80f20', colors: ['#ff4a4a', '#26040a', '#ffd0c0'], angle: 0.25, thick: 20, speed: -3800 }) }]; return v; },
    over: (c, t) => { const d = (1 - D.out(t * 7)) * 760; if (d < 40) D.poly(c, [[752, -20], [770, -20], [550, 740], [530, 740]], '#f7f3e8'); D.fill(c, '#fff', 1 - t * 9); D.fill(c, '#fff', (t - 1.13) * 9); } },
  { // the first blow
    dur: 0.75, on: 1, slow: 0.4, act: t => ({ [N]: { p: mv('nL2', 9.5 + t * 14), x: -0.52, face: 'shout', wind: 3 }, [K]: { p: st('block', 1 + t * 10), x: 0.55, turn: PI, face: 'strain', wind: 3 } }),
    views: t => [{ cam: { at: [0.1, 1.15, 3.0], to: [0.02, 1.12, 0], fov: 32, roll: -0.1, shake: 0.03 * (1 - t) }, mood: t < 0.075 ? { inv: 1, invA: '#ffffff', invB: '#0a0a0c' } : t < 0.13 ? { inv: 1, invA: '#0a0a0c', invB: '#e8203a' } : BLUE }],
    over: (c, t, u) => { const [x, y] = spot(V(0.18, 1.32, 0.1)); D.burst(c, x, y, 210 * (1 - t * 1.6), 3, ['#fff', '#fff', '#ffcf5a'], 13); D.rush(c, t, { x, y, inner: 260, n: 80, color: t < 0.13 ? '#e8203a' : '#ffffff' }); D.fill(c, '#fff', (u - 0.72) * 4); } },
];
/** "I had him. And then he cheated." */
const n2: Shot[] = [
  { dur: 1.3, rainy: true, act: t => ({ [N]: { p: mixP(mv('nL3', 14 + t * 5), stand(N, t), D.ease((t - 0.5) * 2)), x: -0.75, face: 'focus', wind: 1 }, [K]: { p: pose(K, { hy: 0.5, lean: 0.4, cp: 0.35, np: 0.5, lx: 0.34, ly: 0.5, lz: -0.2, rx: 0.1, ry: 0.62, rz: 0.3, fx: 0.32, gx: -0.36, gy: 0.02, gp: 1.1 }), x: 0.5, turn: PI, face: 'hurt', wind: 1 } }),
    views: (t, u) => [{ cam: go({ at: [-2.1, 1.9, 1.7], to: [0.2, 0.75, 0], fov: 32, roll: 0.06 }, { at: [-1.7, 1.75, 1.6], to: [0.3, 0.72, 0], fov: 30, roll: 0.03 }, u), mood: BLUE }], over: (c, t) => { D.rain(c, t, { a: 0.4 }); D.fill(c, '#fff', 1 - t * 6); } },
  { dur: 1.1, act: t => ({ [K]: { p: pose(K, { yaw: 0, cy: 0, ny: 0, np: 0.32 - t * 0.2 }), x: 0, turn: PI, face: t > 0.45 ? 'smirk' : 'calm', dark: 0.0, wind: 1 } }),
    views: (t, u) => [{ flat: true, cam: eyes(K, PI, { at: [-1.15, 1.5, 0.5], to: [-0.02, 1.545, 0.02], fov: 17 - u * 2, roll: 0.06 }), mood: { dark: '#120006', light: '#ff9a90', mix: 0.85 }, under: c => { D.fill(c, '#0a0508'); D.dots(c, '#c40d22', { from: [1280, 0], to: [300, 500], size: 22 }); } }], over: (c, t) => { if (t > 0.5) { const [x, y] = [835, 300]; void x; void y; } } },
  { dur: 1.1, on: 1, act: t => ({ [K]: { p: mv('H4', 13 + Math.min(t * 40, 12 + t * 4)), x: 0.4 - D.out(t * 6) * 0.5, turn: PI, face: 'shout', wind: 4 } }),
    views: t => [{ flat: true, cam: { at: [-2.0, 0.95, 0.9], to: [-0.2, 1.22, 0], fov: 40, roll: -0.14, shake: 0.02 }, mood: t < 0.17 ? { inv: 1, invA: '#ffffff', invB: '#c40d22' } : { inv: 1, invA: '#c40d22', invB: '#0a0508' }, under: c => { D.fill(c, t < 0.17 ? '#c40d22' : '#0a0508'); D.rush(c, t, { x: 560, y: 380, color: t < 0.17 ? '#fff' : '#c40d22', n: 60, inner: 240, thick: 20 }); } }],
    over: (c, t) => { if (t > 0.1) D.cards(c, 'CHEATER', 860, 590, 96, t - 0.1, '#9c5a1e', { seed: 5, angle: -0.08 }); D.tear(c, D.seg(t, 0.85, 1.1), '#050508', 1, 8); } },
];

// ---------- as Kaouma tells it
const tired = (t: number) => pose(N, { ...READY, hy: 0.84 + Math.sin(t * 2.4) * 0.008, lean: 0.14, cp: 0.22 + Math.sin(t * 2.4) * 0.03, np: 0.12, lx: 0.44, ly: 1.02, rx: 0.36, ry: 0.98 });
const k1: Shot[] = [
  { // two small men in a big wet street
    dur: 2.4, rainy: true, act: t => ({ [K]: { p: stand(K, t), x: 1.9, z: 0, turn: PI, face: 'calm', wind: 0.6 }, [N]: { p: tired(t), x: -1.9, z: 0, face: 'calm', arm: true, wind: 0.6 } }),
    views: (t, u) => [{ cam: go({ at: [0.4, 1.4, 9.6], to: [0, 2.0, 0], fov: 34 }, { at: [0.1, 1.3, 8.4], to: [0, 1.75, 0], fov: 32 }, u), mood: GREY }], over: (c, t) => { D.rain(c, t, { a: 0.3, angle: 0.1 }); D.tear(c, 1 - D.out(t * 2.4), '#0a0a10', -1); D.say(c, 'Go home, Nishoto.', t - 0.9, { color: '#bff5d6' }); } },
  { // he hasn't slept
    dur: 2.0, rainy: true, act: t => ({ [N]: { p: { ...tired(t), ny: 0.1, yaw: 0.2 }, x: 0, face: t > 1.25 && t < 1.42 ? 'shut' : 'sad', arm: true, wind: 0.5 } }),
    views: (t, u) => [{ cam: go({ at: [1.5, 1.52, 0.85], to: [0.05, 1.5, 0.02], fov: 21 }, { at: [1.35, 1.52, 0.78], to: [0.06, 1.5, 0.02], fov: 20 }, u), mood: GREY }], over: (c, t) => { D.rain(c, t, { a: 0.28, angle: 0.1 }); D.say(c, 'Not without you in cuffs.', t - 0.1, { color: '#f3dcc0' }); } },
  { // the gun shakes
    dur: 1.35, rainy: true, act: t => { const s = Math.sin(D.twos(t) * 2.7) * 0.012; return { [N]: { p: pose(N, { ...AIM, rx: AIM.rx + s, ry: 1.34 + s * 1.4, lx: 0.3, ly: 1.0, lz: -0.24 }), x: 0, face: 'strain', open: false, arm: true, wind: 0.5 } }; },
    views: (t, u) => [{ cam: go({ at: [1.35, 1.38, 0.42], to: [0.3, 1.38, 0.14], fov: 30 }, { at: [1.25, 1.38, 0.38], to: [0.3, 1.39, 0.14], fov: 29 }, u), mood: GREY }], over: (c, t) => D.rain(c, t, { a: 0.28, angle: 0.1 }) },
  { // a shot, wide by a metre. He doesn't even move
    dur: 1.5, rainy: true, act: t => ({ [K]: { p: stand(K, t), x: 0, turn: PI, face: t < 0.5 ? 'calm' : 'sad', wind: t > 0.1 && t < 0.4 ? 3 : 0.6 } }),
    views: (t, u) => [{ cam: { at: [-1.55 + u * 0.1, 1.5, 0.8], to: [-0.02, 1.5, 0], fov: 22 }, mood: { ...GREY, gain: t < 0.09 ? 1.9 : 1.32 } }], over: (c, t) => { D.rain(c, t, { a: 0.28, angle: 0.1 }); if (t < 0.13) D.brush(c, [-60, 130], [1340, 190], 16, '#fff6d8'); D.fill(c, '#fff', 0.8 - t * 9); D.say(c, 'You missed.', t - 0.5, { color: '#bff5d6' }); } },
  { // and then the old cop swings
    dur: 1.25, rainy: true, act: t => ({ [N]: { p: mv('nL2', t * 15), x: -1.5 + D.ease(t * 1.3) * 0.75, face: 'shout', wind: 1.6 }, [K]: { p: mixP(stand(K, t), st('block', 6), D.ease((t - 0.35) * 5)), x: 0.55, turn: PI, face: 'sad', wind: 1 } }),
    views: (t, u) => [{ cam: go({ at: [1.6, 1.5, 1.9], to: [-0.3, 1.2, 0], fov: 34, roll: 0.05 }, { at: [1.3, 1.45, 1.7], to: [-0.1, 1.22, 0], fov: 32, roll: 0.02 }, u), mood: GREY }], over: (c, t, u) => { D.rain(c, t, { a: 0.3, angle: 0.1 }); D.fill(c, '#fff', (u - 0.86) * 8); } },
];
/** how it ended */
const down = pose(N, { hy: 0.5, lean: 0.2, cp: 0.42, np: 0.62, ny: 0.1, yaw: 0.2, cy: 0, lx: 0.2, ly: 0.52, lz: -0.3, rx: 0.2, ry: 0.5, rz: 0.3, fx: 0.24, gx: -0.34, gy: 0.02, gp: 1.1 });
const seat = (t: number) => pose(K, { hy: 0.36, hx: -0.1, lean: 0.1, yaw: 0, cy: 0, cp: 0.42 + Math.sin(t * 1.6) * 0.015, cr: 0, ny: 0, np: 0.5, nr: 0, lx: 0.3, ly: 0.62, lz: -0.16, rx: 0.3, ry: 0.62, rz: 0.16, fx: 0.44, fz: -0.16, gx: 0.36, gz: 0.18, gp: 0, fp: 0 });
const siren = (t: number) => { const s = Math.sin(t * 5.2); return s > 0 ? { dark: '#4a0a20', light: '#ffc8c8', mix: 0.35 + 0.4 * s } : { dark: '#0a1a6a', light: '#c8d8ff', mix: 0.35 - 0.4 * s }; };
const k2: Shot[] = [
  { // one hit. No lines, no colour
    dur: 0.7, on: 1, slow: 0.35, act: t => ({ [K]: { p: mv('L2', 9.5 + t * 14), x: 0.5, turn: PI, face: 'sad', wind: 2 }, [N]: { p: st('hit', t * 6, 30, 'heavy', { high: 1, side: 1 }), x: -0.42, face: 'hurt', wind: 2 } }),
    views: t => [{ cam: { at: [0, 1.15, 2.7], to: [0, 1.12, 0], fov: 33, shake: 0.02 * (1 - t) }, mood: t < 0.07 ? { inv: 1, invA: '#0a0a0c', invB: '#f4f2ee' } : { ...GREY, sat: 0.25 } }], over: (c, t) => D.drops(c, t) },
  { // a pistol in a puddle
    dur: 1.0, rainy: true, act: t => ({ [N]: { p: mixP(st('hit', 4, 30, 'heavy', { high: 1, side: 1 }), down, D.ease(t * 2.4)), x: -0.2, face: 'hurt', wind: 0.6 } }),
    views: (t, u) => [{ cam: go({ at: [2.3, 0.4, 1.9], to: [-0.1, 0.82, 0], fov: 32 }, { at: [2.2, 0.32, 1.85], to: [-0.1, 0.62, 0], fov: 31 }, u), mood: { ...GREY, sat: 0.45 } }], over: (c, t) => D.rain(c, t, { a: 0.3, angle: 0.08 }) },
  { // his face, when he sees what he did
    dur: 2.2, rainy: true, act: t => ({ [K]: { p: { ...stand(K, t), np: 0.22, ny: 0 }, x: 0, turn: PI, face: t < 0.9 ? 'shock' : t > 1.7 ? 'shut' : 'sad', wind: 0.5 } }),
    views: (t, u) => [{ cam: go({ at: [-1.5, 1.42, 0.8], to: [-0.03, 1.5, 0], fov: 21 }, { at: [-1.3, 1.42, 0.7], to: [-0.03, 1.51, 0], fov: 19 }, u), mood: GREY }], over: (c, t) => { D.rain(c, t, { a: 0.28, angle: 0.08 }); D.say(c, 'You were supposed to run.', t - 0.8, { color: '#bff5d6' }); } },
  { // he stays
    dur: 3.6, rainy: true, act: t => ({ [K]: { p: seat(t), x: 0.62, z: 0.1, turn: PI, face: 'shut', wind: 0.4 }, [N]: { p: { ...down, cp: 0.5, np: 0.7 }, x: -0.35, z: 0, face: 'shut', wind: 0.3 } }),
    views: (t, u) => [{ cam: go({ at: [0.3, 1.3, 4.4], to: [0.1, 0.72, 0], fov: 32 }, { at: [0.6, 3.6, 8.6], to: [0.1, 1.0, 0], fov: 34 }, u), mood: { ...GREY, ...(t > 1.5 ? siren(t) : {}) } }], over: (c, t) => { D.rain(c, t, { a: 0.34, angle: 0.06 }); if (t > 1.5) { const s = Math.sin(t * 5.2), g = c.createRadialGradient(s > 0 ? 1280 : 1180, 420, 20, 1230, 420, 700); g.addColorStop(0, s > 0 ? 'rgba(255,40,60,.55)' : 'rgba(50,90,255,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.abs(s) * D.clamp((t - 1.5) * 1.2); c.fillStyle = g; c.fillRect(0, 0, 1280, 720); c.restore(); } D.fill(c, '#000', D.seg(t, 3.0, 3.6)); } },
];
films({ id: 'flash_n1', shots: n1, grade: BLUE }, { id: 'flash_n2', shots: n2, grade: BLUE }, { id: 'flash_k1', shots: k1, grade: GREY }, { id: 'flash_k2', shots: k2, grade: GREY });
void ({} as Act);
