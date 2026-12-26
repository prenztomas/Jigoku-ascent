import './fonts';
import * as THREE from 'three';
import { create, step, IN, HP, REIKI_MAX, type Ev, type Sim } from './engine/sim';
import { KIT, MOVES } from './engine/moves';
import { Character, unpack } from './view/character';
import { Post } from './view/post';
import { Stage } from './view/stage';
import { Fx, PAL } from './view/fx';
import { Brush, INKS, Stroke, mat } from './view/brush';
import { Physics } from './view/physics';
import { Ghost, SpiritFist } from './view/ghost';
import { KAIMA_SHAPE, SHAPE, kaimaFace, kaoumaFace, nohFace, type KaimaMood, type Mood } from './view/faces';
import { MOVE_POSES, poseFor, track } from './view/poses';
import { BI } from './view/rig';
import K from './view/models/kaouma';
import D from './view/models/dummy';
import FIST from './view/models/fist';
import { Audio } from './view/audio';
import { Input } from './game/input';
import { Dummy, type Mode } from './game/dummy';
import { cutIn, print } from './game/cutin';
import { KAIMA, KAOUMA, WARDEN, cutout, type Papers } from './game/cutout';
import { Skills, SLOTS } from './game/skills';

const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!;
const thumbs = matchMedia('(pointer:coarse)').matches; document.documentElement.classList.toggle('thumbs', thumbs);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const set = { mode: 'stand' as Mode, refill: true, reiki: false, nocd: false, boxes: false, speed: 1, music: true, sfx: true, sharp: thumbs ? 1 : 0 };

await unpack(K, D, FIST); let phys: Physics | null = null;
const canvas = $<HTMLCanvasElement>('#c'), gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.NoToneMapping; gl.autoClear = false;
const post = new Post(gl), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 90), stage = new Stage(scene), fx = new Fx(), brush = new Brush(), audio = new Audio(), input = new Input(), dummy = new Dummy();
const faces = Object.fromEntries((Object.keys(SHAPE) as Mood[]).map(m => [m, kaoumaFace(m)])) as unknown as Record<Mood, THREE.Texture>;
const kaimas = { grin: kaimaFace('grin'), calm: kaimaFace('calm'), rage: kaimaFace('rage') };
const A = new Character('k', K, faces.calm, kaimas.grin), B = new Character('d', D, nohFace()), ghost = new Ghost(K), fists = [new SpiritFist()], C = [A, B];
A.u.uRim.value.set('#8fe8d8'); scene.add(A.group, B.group, ghost.c.group, fists[0].m, fx.root, brush.root);
const comet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat('comet', INKS.kaima)); comet.renderOrder = 12; comet.visible = false; scene.add(comet);
const LIMBS = [BI.haL, BI.haR, BI.ftL, BI.ftR], trails = LIMBS.map(() => new Stroke()), last = LIMBS.map(() => new THREE.Vector3()); trails.forEach(t => scene.add(t.mesh));

let dev = false, skip = false, rig: (() => void) | null = null, s: Sim = create(), acc = 0, clock = 0, playing = false, menu = false, shake = 0, flash = 0, invert = 0, slow = 0;
const kinds = ['light', 'light'], prevX = [s.p[0].x, s.p[1].x], prevY = [0, 0]; let openT = 0, kaima = 0, kaimaOn = 0, idle = 0, koT = 0, brokeT = 0, ghostT = 0, comboT = 0, pw = 1; let eyesG = '', eyesK = '';

// ---------- camera ----------
interface Shot { pos: THREE.Vector3; look: THREE.Vector3; fov: number; t: number; roll: number }
let shot: Shot | null = null; let open = 0; const cp = new THREE.Vector3(0, 1.3, 6), cl = new THREE.Vector3(0, 1, 0); let cf = 30, cr = 0;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
function snap(pos: THREE.Vector3, look: THREE.Vector3, fov: number, t: number, roll = 0) { if (!calm) shot = { pos, look, fov, t, roll }; openT = t + 0.12; }
function camera(dt: number) {
  const [p, q] = s.p, ax = p.x / 100, bx = q.x / 100, gap = Math.abs(ax - bx), mid = Math.max(-5.6, Math.min(5.6, (ax + bx) / 2)), hi = Math.max(p.y, q.y) / 100, d = Math.max(4.15, Math.min(9.5, 2.75 + gap * 0.98 + hi * 0.35));
  const tp = V(mid, 1.2 + d * 0.035 + hi * 0.3, d), tl = V(mid, 1.06 + hi * 0.32, 0); let k = 1 - Math.exp(-dt * 8.5), f = 30, r = 0; tp.z *= (thumbs ? 1.06 : 1.05) * Math.max(1, 1.7 / cam.aspect); tl.y -= thumbs ? 0.2 : 0.17; // keep the fighters clear of the buttons
  if (shot) { shot.t -= dt; tp.copy(shot.pos); tl.copy(shot.look); f = shot.fov; r = shot.roll; k = 1 - Math.exp(-dt * 26); if (shot.t <= 0) shot = null; }
  if (!playing) { tp.set(-2.05 + Math.sin(clock * 0.25) * 0.05, 1.35, 2.35); tl.set(-1.72, 1.28, 0); f = 38; k = 1; }
  cp.lerp(tp, k); cl.lerp(tl, k); cf += (f - cf) * k; cr += (r - cr) * k;
  shake *= Math.exp(-dt * 11); const j = calm ? 0 : shake; cam.fov = cf; cam.position.copy(cp).add(V((Math.random() - 0.5) * j, (Math.random() - 0.5) * j, 0)); cam.lookAt(cl); cam.rotateZ(cr); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}

// ---------- HUD ----------
const bars = { hp: [$('.me .fill'), $('.foe .fill')], lag: [$('.me .lag'), $('.foe .lag')], gd: [$('.me .gd b'), $('.foe .gd b')], rk: $('.rk b'), sn: $('.sn b') };
const sx = (e: HTMLElement, v: number) => { e.style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`; };
/** the cards a fighter's call-outs are cut from. Kaouma's change colour while Kaima is out */
const papers = (who = 0): Papers => who ? WARDEN : kaimaOn > 0 || kaima > 0.4 ? KAIMA : KAOUMA;
/** a big call-out, top centre, above everyone's head */
function say(t: string, who = 0, slam = 1.4) { cutout($('#say'), t, papers(who), slam, 850); }
let called = '', calledT = 0, combo = 0, counterT = 0;
/** the move's name, at the side of the screen. A string of the same move only says it once */
function callMove(t: string, p = papers()) { if (t === called && calledT > 0) { calledT = 1.3; return; } called = t; calledT = 1.3; aside(); cutout($('#call'), t, p, 0.6, 1100); }
/** keep the side call-outs on whichever half of the screen the fighters have left free */
function aside() { const v = V(0, 1, 0); let c = 0; for (const f of C) c += v.setFromMatrixPosition(f.group.matrixWorld).project(cam).x / 2; $('#side').classList.toggle('right', c < -0.12); }
const sign = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n);
function hud() {
  s.p.forEach((p, i) => { sx(bars.hp[i], p.hp / HP); sx(bars.lag[i], (p.hp + p.grey) / HP); sx(bars.gd[i], p.guard / 100); });
  const p = s.p[0]; sx(bars.rk, p.reiki / REIKI_MAX); sx(bars.sn, p.sin / 100); $('.rk').classList.toggle('full', p.reiki >= REIKI_MAX); $('.sn').classList.toggle('full', p.sin >= 100); skills.update(p);
}
const skills = new Skills($('#skills')); input.bind($('#stick'), $('#skills'));
const keyHelp = thumbs ? [] : [['A D', 'move, back to guard'], ['W', 'jump'], ['S', 'sidestep']];
$('#keys').append(...keyHelp.map(([k, t]) => { const e = document.createElement('span'), b = document.createElement('kbd'); b.textContent = k; e.append(b, t); return e; }));

// ---------- events from the duel ----------
const world = (e: Ev) => [e.x / 100, e.y / 100] as const;
function on(e: Ev) {
  const [x, y] = world(e), a = s.p[e.who], dir = a.face, me = e.who === 0, ink = me ? (kaimaOn > 0 ? INKS.kaima : INKS.jade) : INKS.bone;
  switch (e.type) {
    case 'start': { const m = MOVES[e.move!]; audio.play('whoosh', m.slot === 'H' ? 1.6 : 1); if (me) { pw = a.power; $('#dmove').textContent = m.name; if (m.slot !== 'L' && m.id !== 'H4') callMove(m.name, m.id === 'S1' || m.id === 'S2' ? KAIMA : papers()); $('#dinfo').textContent = m.id === 'Sa' ? 'fills Reiki, costs half the Ultimate charge' : `starts in ${m.startup}f · on block ${m.block === null ? 'none' : sign(m.block)}`; if (e.move === 'S2') { kaimaOn = 1.6; snap(V(x - dir * 1.5, 1.5, 1.5), V(x + dir * 2.2, 1.2, 0), 52, 0.5, dir * 0.05); cutIn(eyesK, 'YOU CANNOT ESCAPE ME', '', ['#ff2446', '#f1ead6', ''], 620, KAIMA); audio.play('cut'); } if (e.move === 'Sa') { brush.wall(x, INKS.jade, 0.5, 0.85, 1.9, 0.9); audio.play('charge'); } } break; }
    case 'cine': kaimaOn = 1.9; ghostT = 1.7; audio.play('charge'); invert = calm ? 0 : 0.1; if (me) { snap(V(x + dir * 1.75, 0.5, 2.0), V(x + dir * 0.1, 1.55, -0.35), 50, 0.92, -dir * 0.08); setTimeout(() => { cutIn(eyesK, pw > 1 ? 'FEEL THE WRATH OF KAIMA!' : 'LEND ME YOUR STRENGTH!', 'KAIMA!', ['#ff2446', '#f1ead6', ''], 760, KAIMA); audio.play('cut'); }, 130); } brush.wall(x, INKS.kaima, 0.55, 0.75, 1.7, 1.0); phys?.blast(x, 0.6, 1.2, 2.5); break;
    case 'shock': shake = 0.22; flash = 0.35; invert = calm ? 0 : 0.07; stage.flashL.position.set(x, 1.4, 0.8); stage.flashL.intensity = 60; stage.flashL.color.set('#c43cff'); audio.play('shock'); brush.wall(x, INKS.kaima, 0.4, 2.5, 2.1, 0.62); brush.wall(x, INKS.kaima, 0.3, 1.5, 2.9, 0.5); brush.burst(x, 1.15, INKS.kaima, 3.6, 0.4); phys?.blast(x, 0.5, 7.5, 5); break;
    case 'shot': audio.play('shock'); shake = 0.12; break;
    case 'hit': {
      kinds[1 - e.who] = e.kind!; const big = e.kind === 'heavy' || e.kind === 'sin' || (e.power ?? 1) > 1; C[1 - e.who].u.uFlash.value = 0.85; idle = 0; stage.flashL.position.set(x, y, 1); stage.flashL.color.set(me ? (kaimaOn > 0 ? '#ff3a6a' : '#36e07a') : '#ffb56a'); stage.flashL.intensity = big ? 34 : 13;
      brush.burst(x, y, ink, big ? 2.1 : e.kind === 'launch' ? 1.7 : 1.25, big ? 0.36 : 0.26); if (big || e.kind === 'launch') if (e.kind !== 'sin') brush.crescent(x - dir * 0.3, y - 0.1, ink, big ? 2.6 : 2.4, dir, e.kind === 'launch' ? 0.9 : 0); if (!big) fx.play('hitSpark', x, y, 0.55, { flip: dir < 0, pal: PAL.gold, scale: 0.55 }); knock(1 - e.who, e.kind!, dir, e.power ?? 1); if (big) phys?.blast(x, y - 0.4, 3.4, 2.6); audio.play(big ? 'heavy' : e.kind === 'launch' ? 'launch' : 'light'); shake = Math.max(shake, big ? 0.16 : 0.05);
      if (e.move === 'H4' || (e.move === 'Ha' && me)) { flash = 0.18; if (me) { snap(V(x - dir * 0.75, 0.7, 2.15), V(x + dir * 0.35, 1.22, 0), 52, 0.42, dir * 0.09); slow = 0.3; if (e.move === 'H4') { cutIn(eyesG, 'RELENTLESS PURSUIT', '', ['#37b083', '#f1ead6', ''], 560, KAOUMA); audio.play('cut'); } } }
      if ((e.power ?? 1) > 1 && e.kind === 'light') { brush.wall(x - dir * 0.4, ink, 0.3, 0.9, 1.9, 0.4); say('Reiki strike', e.who); }
      if (me) { if (counterT > 0) { counterT = 0; say('Counter!', 0, 1.8); } comboT = 1.1; if (a.combo > 1 && a.combo !== combo) { if (!$('#combo').classList.contains('on')) aside(); cutout($('#hits'), `${a.combo} hits`, papers(), big ? 1.8 : 1); } combo = a.combo; $('#dmg').textContent = `${a.comboDmg} damage`; $('#combo').classList.toggle('on', a.combo > 1); const m = MOVES[e.move!]; $('#dinfo').textContent = `${e.dmg} damage · ${m.hits[0]?.launch ? 'launches' : m.hits[0]?.splat ? 'throws at the wall' : `on hit ${sign(m.onHit)}`}`; } break; }
    case 'block': brush.burst(x, y, INKS.steel, 0.8, 0.22); fx.play('hitSpark', x, y, 0.5, { flip: dir < 0, pal: PAL.blue, scale: 0.5 }); audio.play('block'); idle = 0; if (me) $('#dinfo').textContent = `blocked · ${sign(e.adv ?? 0)} frames`; break;
    case 'parry': { if (me) smug = 1.6; brush.burst(x, 1.3, INKS.gold, 2, 0.4); brush.crescent(x, 1.25, INKS.gold, 2.6, dir, 0.4, 0.4); phys?.blast(x, 1, 1.5, 2.2); audio.play('parry'); flash = 0.25; slow = 0.35; shake = 0.1; if (me) counterT = 1.1; say('Parry!', e.who); const f = a.face; snap(V(a.x / 100 - f * 1.25, 1.75, 0.85), V(a.x / 100 + f * 1.4, 1.2, -0.1), 52, 0.62, -f * 0.04); break; }
    case 'clash': brush.burst(x, y, INKS.gold, 3, 0.45); phys?.blast(x, 1, 3, 3); audio.play('parry'); audio.play('heavy'); flash = 0.3; shake = 0.2; say('Clash!', 0, 1.8); snap(V(s.p[0].x / 100 - s.p[0].face * 1.2, 1.7, 0.95), V(x + s.p[0].face * 0.6, 1.25, 0), 52, 0.55); break;
    case 'crush': brush.burst(x, y, INKS.steel, 2.6, 0.45); audio.play('crush'); shake = 0.18; slow = 0.25; say('Guard crush!', e.who, 1.8); break;
    case 'splat': say('Wall splat!', 1 - e.who, 1.8); audio.play('splat'); shake = 0.2; brush.burst(x, y, INKS.bone, 2, 0.4); phys?.blast(x, y, 3, 2.6); break;
    case 'break': { say('Wall break!', 1 - e.who, 2.2); audio.play('break'); shake = 0.34; slow = 0.4; stage.setWall(e.dmg! > 0 ? 'R' : 'L', false); brokeT = 14; phys?.shatter(e.dmg!); snap(V(x - e.dmg! * 2.6, 0.9, 2.6), V(x, 1.2, 0), 46, 0.6, e.dmg! * 0.06); break; }
    case 'land': case 'jump': audio.play('step', 2); brush.dust(x, INKS.bone, 0.9); break;
    case 'fall': audio.play('fall'); shake = Math.max(shake, 0.06); brush.dust(x, INKS.bone, 1.7, 0.7); phys?.blast(x, 0, 1.6, 1.6); break;
    case 'dash': audio.play('whoosh', 1.3); brush.dust(x - dir * 0.3, INKS.bone, 1.1, 0.4); break;
    case 'step': audio.play('whoosh', 0.8); break;
    case 'full': if (me) { audio.play('full'); brush.wall(x, INKS.jade, 0.35, 0.6, 1.3, 0.6); } break;
    case 'reiki': if (me) { flash = 0.08; } break;
    case 'ko': audio.play('heavy'); slow = 1.1; flash = 0.4; koT = 2.6; say('K.O.!', e.who, 2.4); snap(V(x - dir * 1.6, 0.7, 2.2), V(x + dir * 0.6, 1.2, 0), 50, 1.0, dir * 0.1); break;
  }
}
function reset() { const k = s.p[0].kit; s = create(); s.p[0].kit = k; if (set.refill) s.p[0].sin = 100; stage.setWall('L', true); stage.setWall('R', true); phys?.tidy(); shot = null; koT = kaimaOn = ghostT = brokeT = slow = 0; $('#combo').classList.remove('on'); $('#dmove').textContent = 'Move to fill Reiki'; $('#dinfo').textContent = 'It powers up your next Basic Attack or Ultimate'; }

/** one sixtieth of a second */
function tick(bits: number) {
  const foe = dummy.think(s, set.mode); step(s, [bits, foe]); for (const e of [...s.ev]) on(e);
  idle++; const [p, q] = s.p, quiet = idle > 80 && p.combo === 0;
  if (set.refill && quiet) p.sin = Math.min(100, p.sin + 2); if (set.nocd) { p.cd = 0; } if (set.reiki && p.st !== 'move') p.reiki = REIKI_MAX;
  if (koT > 0) { koT -= 1 / 60; if (koT <= 0) for (const z of s.p) { z.hp = HP; z.grey = 0; } } else if (quiet) for (const z of s.p) if (z.hp > 0) { z.hp = Math.min(HP, z.hp + 14); z.grey = Math.max(0, z.grey - 14); }
  if (brokeT > 0 && (brokeT -= 1 / 60) <= 0) { stage.setWall('L', true); stage.setWall('R', true); s.wallL = s.wallR = 1; if (s.p.every(z => z.st === 'idle' || z.st === 'walk')) phys?.tidy(); }
}

/** what his face is doing right now */
function mood(): Mood {
  const p = s.p[0], q = s.p[1]; if (s.cine > 0) return s.cine > 34 ? 'strain' : 'shout';
  switch (p.st) {
    case 'hit': case 'air': case 'splat': case 'down': case 'crush': return 'hurt';
    case 'block': case 'getup': return 'strain'; case 'parry': return p.t < 14 ? 'focus' : 'smirk'; case 'dash': case 'step': case 'jump': return 'focus';
    case 'move': { const m = MOVES[p.mv], w = m.startup - 4; if (p.t < w) return m.slot === 'L' ? 'focus' : 'strain'; return p.t < m.startup + 14 ? (m.slot === 'L' && p.mv !== 'L3' ? 'strain' : 'shout') : 'focus'; }
  }
  return smug > 0 || q.st === 'down' || q.st === 'splat' || q.hp <= 0 ? 'smirk' : Math.abs(p.x - q.x) < 170 ? 'calm' : (clock % 9) > 6.2 ? 'smirk' : 'calm';
}
let smug = 0, tilt = 0; // tilt: he cocks his head when he is pleased with himself
/** Kaima grins while he builds it up, roars when it lands, and looks down on what is left */
function possessed(): KaimaMood { const p = s.p[0]; if (s.cine > 0) return s.cine > 12 ? 'grin' : 'rage'; return p.st === 'move' && p.t < MOVES[p.mv].startup + 16 ? 'rage' : p.st === 'move' ? 'grin' : 'calm'; }

// ---------- drawing ----------
const tmp = V(0, 0, 0), dirv = V(0, 0, 0), boxM = [0x36e07a, 0x4aa8ff, 0xff3344].map(c => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.38, depthTest: false })); m.renderOrder = 30; m.visible = false; scene.add(m); return m; });
const put = (m: THREE.Mesh, x0: number, x1: number, y0: number, y1: number) => { m.visible = true; m.position.set((x0 + x1) / 200, (y0 + y1) / 200, 0.6); m.scale.set(Math.max(0.02, Math.abs(x1 - x0) / 100), Math.max(0.02, (y1 - y0) / 100), 1); };
/** throw the struck body's limbs in the direction of the blow */
function knock(i: number, kind: string, dir: number, power: number) { const d = phys?.dolls[i]; if (!d) return; pending[i] = { kind, dir, power }; }
const pending: ({ kind: string; dir: number; power: number } | null)[] = [null, null], limp = [false, false], limbs = C.map(() => LIMBS.map(() => V(0, -9, 0)));
function bodies(dt: number, frozen: boolean) {
  if (!phys) return; s.p.forEach((p, i) => {
    const d = phys!.dolls[i], falling = p.st === 'air' || p.st === 'splat' || p.st === 'down', o = C[i].group.position; limp[i] = falling;
    if (falling && !d.on) { d.start(o, p.face, 1 / 60, p.vx * 0.6, p.vy * 0.6); d.air = 0; } if (!falling && d.on) d.stop(); if (!d.on) { d.w = Math.max(0, d.w - dt / 0.3); d.remember(o, p.face); }
    const k = pending[i]; if (k && d.on) { const f = (k.kind === 'heavy' || k.kind === 'sin' ? 3.4 : k.kind === 'launch' ? 2.4 : 1.5) * Math.min(1.5, k.power); d.push(k.kind === 'launch' ? 'head' : 'chest', V(k.dir * f, k.kind === 'launch' ? f * 1.2 : f * 0.3, 0)); d.push('foL', V(k.dir * f * 0.8, f, -f * 0.5)); d.push('foR', V(k.dir * f * 0.8, f, f * 0.5)); d.push('shR', V(-k.dir * f * 0.6, f * 0.3, 0)); } pending[i] = null;
    LIMBS.forEach((b, j) => limbs[i][j].setFromMatrixPosition(C[i].bone(b).matrixWorld)); phys!.hull(i, p.x / 100, p.y / 100, limbs[i], !falling);
  });
  if (!frozen) phys.update(dt, () => s.p.forEach((p, i) => { const d = phys!.dolls[i]; if (!d.on) return; d.air++; const down = p.st === 'down', lie = down ? 0.13 : Math.max(0.3, 0.95 - d.air * 0.02), hold = p.st === 'splat'; d.drive(V(p.x / 100 + (hold ? 0.16 * Math.sign(p.x) : 0), p.y / 100 + (hold ? 0.95 : lie), 0), C[i].group.position, p.face, !down, down ? 0 : hold ? 0.5 : Math.max(0.12, 0.55 - d.air * 0.02), 1 / 60); }));
}
/** soft painted shade where feet and body meet the ground, so nobody floats */
const blob = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(6,10,16,1)'); g.addColorStop(0.45, 'rgba(6,10,16,.72)'); g.addColorStop(1, 'rgba(6,10,16,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const shades = C.map(() => [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.renderOrder = 2; scene.add(m); return m; }));
function shade(i: number) {
  shades[i].forEach((m, k) => {
    const lie = C[i].bone(BI.chest).matrixWorld.elements[13] < 0.6; tmp.setFromMatrixPosition(C[i].bone(k === 0 ? BI.hips : k === 1 ? BI.ftL : BI.ftR).matrixWorld); const h = Math.max(0, tmp.y - (k ? 0.1 : lie ? 0.15 : 0.95));
    m.position.set(tmp.x + (k ? 0.05 * C[i].group.scale.x : 0), 0.012, tmp.z); const g = 1 + h * 0.5; if (k) m.scale.set(0.46 * g, 1, 0.26 * g); else m.scale.set((lie ? 2.0 : 1.35) * g, 1, 0.62 * g); m.material.opacity = (k ? 0.85 : 0.5) * Math.max(0, 1 - h * (k ? 2.2 : 0.55));
  });
}
function draw(dt: number) {
  const frozen = s.stop > 0 || s.cine > 0; clock += dt; smug = Math.max(0, smug - dt); calledT -= dt; counterT -= dt;
  kaimaOn = Math.max(0, kaimaOn - (s.cine > 0 ? 0 : dt)); kaima += ((kaimaOn > 0 ? 1 : 0) - kaima) * (1 - Math.exp(-dt * (kaimaOn > 0 ? 9 : 4))); if (kaima < 0.004) kaima = 0;
  bodies(dt, frozen);
  s.p.forEach((p, i) => {
    const c = C[i], cine = s.cine > 0 && p.st === 'move' && p.mv === 'S1', t = p.st === 'move' && p.mv === 'S1' ? (cine ? Math.min(13, (50 - s.cine) * 0.4) : Math.max(13, p.t)) : p.t;
    const P = poseFor(p.st, t, p.stun, p.mv, p.walk, clock + i * 1.3, p.vy, kinds[i], p.y), jig = s.stop > 0 && (p.st === 'hit' || p.st === 'air' || p.st === 'block' || p.st === 'crush' || p.st === 'splat') ? (Math.random() - 0.5) * 0.045 : 0;
    const dx = (p.x - prevX[i]) / 100 * p.face, dy = (p.y - prevY[i]) / 100; prevX[i] = p.x; prevY[i] = p.y;
        c.group.scale.x = p.face; c.group.position.set(p.x / 100 + jig, p.y / 100, p.st === 'step' ? Math.sin(Math.min(1, p.t / 26) * Math.PI) * (i ? -0.7 : 0.7) : i ? -0.02 : 0.02);
    c.apply(P, Math.abs(dx) > 1 ? 0 : dx, Math.abs(dy) > 1 ? 0 : dy, dt, 0.35 + (kaima && !i ? 1.6 : 0)); if (!i) { const want = p.st === 'idle' ? (kaima > 0.35 ? 0.16 : A.u.uExp.value.x * (A.u.uShout.value ? 0 : 0.09)) : 0; tilt += (want - tilt) * (1 - Math.exp(-dt * 7)); c.bone(BI.head).rotateX(-tilt); } c.u.uTime.value = clock; c.u.uFlash.value *= Math.exp(-dt * 22); c.group.updateMatrixWorld(true); shade(i);
  });
  const p = s.p[0], fcs = mood(); if (kaima > 0.35) { const k = possessed(); A.express(faces[fcs], KAIMA_SHAPE[k], 1 - Math.exp(-dt * 18), kaimas[k]); } else A.express(faces[fcs], SHAPE[fcs], 1 - Math.exp(-dt * 18)); for (const c of C) c.u.uFaceL.value.set(0.5 * c.group.scale.x, 0.62, 0.72).normalize();
  A.u.uKaima.value = kaima; A.u.uRim.value.set('#8fe8d8').lerp(new THREE.Color('#c85ad8'), kaima); const full = p.reiki >= REIKI_MAX ? 0.2 + 0.1 * Math.sin(clock * 9) : 0; A.u.uGlow.value = 1 + (full ? 2.5 : 0); const fl = Math.max(full * 1.6, kaima); A.u.uFlame.value += (fl - A.u.uFlame.value) * 0.2; A.flames.forEach(f => { f.visible = A.u.uFlame.value > 0.05; }); A.u.uFlameA.value.set(kaima > 0.3 ? '#e01838' : '#7fe0ae'); A.u.uFlameB.value.set(kaima > 0.3 ? '#4a14a8' : '#1f7a52');
  // ribbons follow whichever limb is really moving
  LIMBS.forEach((b, i) => { tmp.setFromMatrixPosition(A.bone(b).matrixWorld); dirv.copy(tmp).sub(last[i]); const v = dirv.length() / Math.max(dt, 1 / 240); last[i].copy(tmp); if (dt <= 0 || s.stop > 0 && p.st === 'move') return; const on = p.st === 'move' && s.cine <= 0 ? THREE.MathUtils.smoothstep(v, 4, 9) : 0; const w = V(-dirv.y, dirv.x, 0); if (w.lengthSq() < 1e-8) w.set(0, 1, 0); trails[i].color(kaima > 0.4 ? INKS.kaima : p.power > 1 ? INKS.gold : INKS.jade); trails[i].push(tmp, w.normalize().multiplyScalar((i > 1 ? 0.24 : 0.19) * (p.power > 1 ? 1.35 : 1)), on, dt); });
  // the spirit at his back
  ghostT = Math.max(0, ghostT - dt); const g = ghost.c, want = ghostT > 0 || p.st === 'move' && p.mv === 'S2' && p.t < 34 ? 1 : 0; ghost.u.o.value += (want - ghost.u.o.value) * (1 - Math.exp(-dt * 7)); ghost.u.t.value = clock; g.group.visible = ghost.u.o.value > 0.01;
  if (g.group.visible) { const mv = p.st === 'move' && (p.mv === 'S1' || p.mv === 'S2') ? p.mv : 'S1', t = mv === 'S1' ? (s.cine > 0 ? Math.min(13, (50 - s.cine) * 0.3) : Math.max(13, p.st === 'move' ? p.t - 1 : 40)) : p.t - 2; g.group.scale.set(p.face * 2.15, 2.15, 2.15); g.group.position.set(p.x / 100 - p.face * 0.55, -0.35, -1.25); g.apply(track(MOVE_POSES[mv], Math.max(0, t)), 0, 0, dt, 2); }
  const b = s.shots[0], F = fists[0]; if (b && !b.hit) { F.m.visible = true; F.u.o.value = Math.min(1, b.t / 5) * 1.0; F.u.t.value = clock; const k = 5.4 * Math.min(1, 0.4 + b.t / 9); F.m.scale.set(k * b.dir, k, k); F.m.position.set(b.x / 100 - b.dir * 0.2, 1.15, 0.1); comet.visible = true; comet.position.set(b.x / 100 - b.dir * 1.05, 1.15, -0.05); comet.scale.set(3.6 * b.dir * Math.min(1, b.t / 8), 1.7, 1); comet.material.uniforms.t.value = 0.5; comet.material.uniforms.time.value = clock; if (s.f % 4 === 0 && !frozen) phys?.blast(b.x / 100, 0.6, 2.2, 1.8); } else { F.m.visible = false; comet.visible = false; }
  boxM.forEach(m => { m.visible = false; }); if (set.boxes) { put(boxM[0], p.x - 22, p.x + 22, p.y, p.y + 170); const q = s.p[1]; put(boxM[1], q.x - 22, q.x + 22, q.y, q.y + 170); if (p.st === 'move') { const h = MOVES[p.mv].hits.find(h => p.t >= h.at && p.t <= h.at + 2); if (h) { put(boxM[2], p.x + h.x0 * p.face, p.x + h.x1 * p.face, p.y + h.y0, p.y + h.y1); boxM[2].material.opacity = 0.6; } } }
  camera(dt); fx.update(dt, frozen, cam.quaternion); brush.update(frozen ? dt * 0.35 : dt, cam.quaternion); stage.update(dt, (s.p[0].x + s.p[1].x) / 200);
  flash = Math.max(0, flash - dt * 2.6); invert = Math.max(0, invert - dt); const u = post.fin.uniforms; u.flash.value = calm ? 0 : flash * 0.7; u.flashCol.value.set(kaima > 0.3 ? '#ffd8f0' : '#eafff2'); u.invert.value = invert > 0 ? 1 : 0; u.invA.value.set(kaima > 0.5 || s.cine > 0 ? '#ff2446' : '#36e07a'); u.time.value = clock; openT = Math.max(0, openT - dt); open += (openT > 0 ? 1 : -1) * dt * (openT > 0 ? 6.5 : 3.2); open = Math.max(0, Math.min(1, open)); u.open.value = open; A.u.uOpen.value = B.u.uOpen.value = open; { const m = V((s.p[0].x + s.p[1].x) / 200, 1.2, 0).project(cam); u.tear.value.set(m.x * 0.5 + 0.5, m.y * 0.5 + 0.5); }
  u.ca.value = calm ? 0 : shake * 2.4 + kaima * 0.15; u.vig.value = 0.12 + open * 0.4 + (slow > 0 ? 0.1 : 0);
  if (comboT > 0 && p.combo === 0 && (comboT -= dt) <= 0) $('#combo').classList.remove('on');
  if (rig) rig();
  if (!skip) { stage.renderMirror(gl, cam); post.render(scene, cam); } hud();
}
/** picture quality: how much of the window's own resolution gets drawn */
const GRID = [1, 0.75, 0.5]; function grid(i: number) { set.sharp = i; size(); }
function size() { const r = { width: canvas.clientWidth, height: canvas.clientHeight }, d = Math.min(thumbs ? 1.5 : 2, devicePixelRatio || 1); cam.aspect = r.height ? r.width / r.height : 16 / 9; cam.updateProjectionMatrix(); gl.setSize(Math.max(320, Math.round(Math.min(2560, r.width * d))), Math.max(180, Math.round(Math.min(1440, r.height * d))), false); const k = GRID[set.sharp]; post.size(Math.round(canvas.width * k), Math.round(canvas.height * k)); }

/** his eyes, photographed once from the real model and printed in three tones */
function portraits() {
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#050308'); const l = new THREE.DirectionalLight('#fff', 3.4); l.position.set(3, 3, 3.5); sc.add(l, new THREE.HemisphereLight('#889', '#223', 0.5)); const old = A.group.parent!; sc.add(A.group); A.express(faces.shout, SHAPE.shout); A.group.scale.x = 1; A.group.position.set(0, 0, 0);
  for (let i = 0; i < 20; i++) A.apply(poseFor('idle', 0, 0, '', 0, 0, 0, '', 0), 0, 0, 1 / 60); const hd = A.bone(BI.head).position.clone(), q = A.bone(BI.head).quaternion, f = V(1, 0, 0).applyQuaternion(q), eye = hd.clone().add(V(0.1, 0.052, 0).multiplyScalar(A.headScale).applyQuaternion(q)); const c = new THREE.PerspectiveCamera(10, 16 / 9, 0.05, 10); c.position.copy(eye).addScaledVector(f, 1.35).add(V(0, -0.05, 0.22)); c.lookAt(eye);
  gl.setSize(1280, 720, false); post.size(1280, 720); for (const k of [0, 1]) { A.u.uKaima.value = k; if (k) A.express(faces.shout, KAIMA_SHAPE.grin, 1, kaimas.grin); post.fin.uniforms.wood.value = 0; post.render(sc, c); const im = print(canvas, 0, 190, 1280, 330, '#050a08', k ? '#c3102e' : '#118a50', '#f4ecd8'); if (k) eyesK = im; else eyesG = im; } old.add(A.group); post.fin.uniforms.wood.value = 1; size();
}

// ---------- menu ----------
function seg(par: HTMLElement, title: string, opts: [string, () => void, () => boolean][]) { const h = document.createElement('h3'); h.textContent = title; const d = document.createElement('div'); d.className = 'seg'; for (const [t, f, is] of opts) { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', String(is())); b.classList.toggle('on', is()); b.addEventListener('click', () => { f(); audio.play('ui'); build(title + t); }); b.dataset.id = title + t; d.append(b); } par.append(h, d); }
function build(focus?: string) {
  const kit = $('#kit'), opt = $('#opts'); kit.replaceChildren(); opt.replaceChildren(); const h = document.createElement('h3'); h.textContent = 'His moves. Pick one per button'; kit.append(h);
  SLOTS.forEach(([n, k, slot], i) => { const r = document.createElement('div'); r.className = 'row'; const l = document.createElement('b'), kb = document.createElement('kbd'); kb.textContent = k; l.append(kb, ` ${n}`); r.append(l); KIT[slot].forEach((id, j) => { const m = MOVES[id], b = document.createElement('button'), sm = document.createElement('small'); b.textContent = m.name; sm.textContent = m.note; b.append(sm); const is = s.p[0].kit[i] === j; b.classList.toggle('on', is); b.setAttribute('aria-pressed', String(is)); b.dataset.id = id; b.addEventListener('click', () => { s.p[0].kit[i] = j; audio.play('ui'); build(id); }); r.append(b); }); kit.append(r); });
  const p = document.createElement('p'); p.textContent = thumbs ? 'Slide your left thumb to move, and flick it twice to dash. Slide away from the warden to guard, up to jump, down to sidestep. Tap Parry just before a hit lands. In the air, tap Basic Attack for Falling Heel. After Wrath of Kaima Reiki, tap Ultimate again for the spirit fist.' : 'Hold away from the warden to guard. Press Space just before a hit lands to parry. Double-tap A or D to dash. In the air, press Basic Attack for Falling Heel. After Wrath of Kaima Reiki, press Ultimate again for the spirit fist.'; kit.append(p);
  seg(opt, 'Straw warden', ([['Stands still', 'stand'], ['Guards', 'guard'], ['Guards after a hit', 'after'], ['Fights back', 'fight']] as [string, Mode][]).map(([t, m]) => [t, () => { set.mode = m; }, () => set.mode === m]));
  seg(opt, 'Meters', [['Ultimate recharges by itself', () => { set.refill = !set.refill; }, () => set.refill], ['Reiki always full', () => { set.reiki = !set.reiki; }, () => set.reiki], ['No cooldowns', () => { set.nocd = !set.nocd; }, () => set.nocd]]);
  seg(opt, 'Practice', [['Show hitboxes', () => { set.boxes = !set.boxes; }, () => set.boxes], ['Half speed', () => { set.speed = set.speed === 1 ? 0.5 : 1; }, () => set.speed !== 1], ['Reset positions (R)', () => { reset(); show(false); }, () => false]]);
  seg(opt, 'Picture', [['Sharpest', () => grid(0), () => set.sharp === 0], ['Balanced', () => grid(1), () => set.sharp === 1], ['Fast', () => grid(2), () => set.sharp === 2], ['Wet floor reflections', () => { stage.reflect = !stage.reflect; }, () => stage.reflect]]);
  seg(opt, 'Sound', [['Music', () => { set.music = !set.music; audio.setMusic(set.music); }, () => set.music], ['Effects', () => { audio.sfx = !audio.sfx; }, () => audio.sfx]]);
  if (focus) document.querySelector<HTMLElement>(`[data-id="${CSS.escape(focus)}"]`)?.focus();
}
function show(v: boolean) { if (!playing) return; menu = v; input.clear(); $('#menu').hidden = !v; if (v) { build(); $('#close').focus(); } else (document.activeElement as HTMLElement)?.blur(); }
$('#menuB').addEventListener('click', () => show(true)); $('#close').addEventListener('click', () => show(false));
input.onKey = c => { if (c === 'Escape') { show(!menu); return playing; } if (c === 'KeyR' && playing && !menu) { reset(); return true; } return false; };
/** the whole screen, where the browser lets a page have it. iPhones mostly don't, so there the way in is the Home Screen */
type Fs = { webkitRequestFullscreen?: () => void; webkitExitFullscreen?: () => void; webkitFullscreenElement?: Element; webkitFullscreenEnabled?: boolean };
const root = document.documentElement as HTMLElement & Fs, doc = document as Document & Fs, canFill = !!(document.fullscreenEnabled || doc.webkitFullscreenEnabled) && !!(root.requestFullscreen || root.webkitRequestFullscreen);
const filled = () => !!(document.fullscreenElement || doc.webkitFullscreenElement), installed = matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const fill = () => { const lock = () => { void (screen.orientation as unknown as { lock?: (o: string) => Promise<void> } | undefined)?.lock?.('landscape').catch(() => {}); }; if (root.requestFullscreen) root.requestFullscreen({ navigationUI: 'hide' }).then(lock).catch(() => {}); else { root.webkitRequestFullscreen?.(); lock(); } };
const fulls = document.querySelectorAll<HTMLElement>('.full'); for (const b of fulls) { b.hidden = !canFill || installed; b.addEventListener('click', () => { if (!filled()) fill(); else if (document.exitFullscreen) void document.exitFullscreen(); else doc.webkitExitFullscreen?.(); b.blur(); }); }
for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { for (const b of fulls) b.textContent = filled() ? 'Leave full screen' : 'Full screen'; });
/** an upright phone gets the game on its side instead of a small strip or a "please rotate" page */
function turn() { const t = thumbs && innerHeight > innerWidth; input.turned = t; root.classList.toggle('turned', t); }
addEventListener('resize', turn); turn();
if (thumbs) $('#hint').textContent = canFill || installed || window.top !== window ? 'Hold your phone sideways. Turn your sound on.' : 'Hold your phone sideways. For the full screen, open the browser’s Share menu and choose Add to Home Screen.';
$('#go').addEventListener('click', () => { audio.start(); playing = true; $('#title').hidden = true; $('#hud').hidden = false; $('#skills').hidden = false; $('#stick').hidden = !thumbs; if (thumbs) { stage.reflect = false; if (canFill && !filled()) fill(); } $('#go').blur(); reset(); cp.copy(cam.position); audio.play('ui'); });
document.addEventListener('visibilitychange', () => { if (audio.ctx) void (document.hidden ? audio.ctx.suspend() : audio.ctx.resume()); input.clear(); });
new ResizeObserver(size).observe($('#game'));

let t0 = performance.now(), slowFrames = 0, seen = 0, auto = true;
function frame(now: number) {
  let dt = Math.min(0.1, (now - t0) / 1000); t0 = now; if (Math.abs(dt - 1 / 60) < 0.003) dt = 1 / 60; if (!document.hidden && !dev) advance(dt); requestAnimationFrame(frame);
  // if the computer can't keep up, drop reflections first, then pixels
  if (playing && auto && !menu) { seen++; if (dt > 0.026) slowFrames++; if (seen > 150) { if (slowFrames > 90) { if (stage.reflect) stage.reflect = false; else if (set.sharp !== 2) grid(set.sharp + 1); else auto = false; } seen = slowFrames = 0; } }
}
function advance(dt: number) {
  if (menu) { draw(0); return; } slow = Math.max(0, slow - dt); const rate = (slow > 0 && s.stop <= 0 ? 0.38 : 1) * set.speed;
  if (playing) { acc += dt * rate; let n = 0; while (acc >= 1 / 60 - 1e-6 && n++ < 5) { acc -= 1 / 60; tick(input.read()); } if (n >= 5) acc = 0; }
  draw(dt * (playing ? rate : 1));
}

async function boot() {
  try { await Promise.race([Promise.all([document.fonts.load('60px "Dela Gothic One"', '霧の駅'), document.fonts.load('30px "DotGothic16"', 'FOG')]), new Promise(r => setTimeout(r, 2500))]); } catch { /* fonts are decoration */ }
  stage.build(); portraits();
  try { await Physics.load(); phys = new Physics(C); phys.lanterns(stage.lanterns); scene.add(phys.root); phys.onKnock = (k, kind) => audio.play(kind === 'crate' ? 'break' : kind === 'can' ? 'tin' : 'knock', k); C.forEach((c, i) => { c.poser.override = (a, b) => phys!.dolls[i].apply(a, b, c.group.position, s.p[i].face); }); } catch (e) { console.warn('physics is off', e); } size(); reset(); const g = $<HTMLButtonElement>('#go'); g.disabled = false; g.textContent = 'Enter the station'; requestAnimationFrame(frame);
  if (location.hash === '#dev') Object.assign(window, { G: { get s() { return s; }, set, IN, advance, reset, stage, hold: (v: boolean) => { dev = v; }, cam, post, A, B, THREE, get phys() { return phys; }, rig: (f: (() => void) | null) => { rig = f; }, skip: (v: boolean) => { skip = v; }, get eyes() { return [eyesG, eyesK]; } } });
}
void boot().catch(e => { $('#go').textContent = 'This browser can’t show 3D graphics'; console.error(e); });
