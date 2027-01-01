# puts the boss's hooks into whatever main.ts, audio.ts, index.html and publish-demo.py are there now
import sys,re
R=sys.argv[1]
def sub(f,pairs):
    p=R+'/'+f;t=open(p).read()
    for a,b in pairs:
        if b in t: continue
        assert t.count(a)==1,(f,t.count(a),a[:90]); t=t.replace(a,b)
    open(p,'w').write(t)
sub('src/view/audio.ts',[("music = true; sfx = true;","music = true; sfx = true; /** recorded music is playing, so the drums here rest */ score = false; // BOSS\n "),("      if (this.music) {\n        if (b === 0) this.taiko","      if (this.music && !this.score) {\n        if (b === 0) this.taiko")])
sub('src/main.ts',[
("import { FIRST, RISE } from './story/souls';","import { FIRST, RISE } from './story/souls';\nimport { Bout, type Options } from './boss/bout'; // BOSS"),
("  if (!playing) { tp.set(","  if (bout.on && !shot) { const b = bout.camera(dt, gx(0), gx(1)); tp.copy(b.pos); tl.copy(b.look); f = b.fov; r = 0; k = 1; } // BOSS\n  if (!playing) { tp.set("),
("  const p = s.p[0]; sx(bars.rk,","  if (bout.on) foeName('Station Master'); // BOSS\n  const p = s.p[0]; sx(bars.rk,"),
("function on(e: Ev) {\n","function on(e: Ev) {\n  if (bout.on) { bout.event(e); if (e.type === 'ko') { audio.play('heavy'); slow = 0.8; flash = 0.3; if (e.who) say('Defeated', 1, 1.6); return; } } // BOSS\n"),
("function tick(bits: number) {\n","function tick(bits: number) {\n  if (bout.on) { const frozen = s.stop > 0 || s.cine > 0, was = s; step(s, [bout.before(bits), 0]); for (const e of [...s.ev]) on(e); bout.after(frozen); if (was === s) idle++; return; } // BOSS\n"),
("  s.p.forEach((p, i) => {\n    if (tale.on && i) {","  s.p.forEach((p, i) => {\n    if (bout.on && i) { C[i].group.position.set(gx(i), 0, 0); C[i].group.updateMatrixWorld(true); return; } // BOSS: he has his own body\n    if (tale.on && i) {"),
("  camera(dt); shots.update(","  if (bout.on) bout.draw(dt, gx(0), gx(1), frozen); // BOSS\n  camera(dt); shots.update("),
("stage.renderMirror(gl, cam); post.render","if (!bout.on) stage.renderMirror(gl, cam); post.render"),
("/** walk from the title into the story, or out of it again */","""// ---- BOSS: the Station Master
const bout: Bout = new Bout({ scene, stage, audio, brush, cam, game: $('#game'), thumbs, calm, hero: () => hero, eyes: () => [eyesG, eyesN, eyesC][hero], shake: n => { shake = Math.max(shake, n); }, flash: n => { flash = n; }, shout: t => say(t, 1, 1.8), warm: list => { const off: THREE.Object3D[] = []; for (const o of list) o.traverse(q => { if (!q.visible) { off.push(q); q.visible = true; } }); post.render(scene, cam); for (const q of off) q.visible = false; } });
/** fight him with whoever is playing now. The station and its music come back by themselves before win or lose is called */
function boss(o: Options) {
  if (tale.on) tale.pause?.(); s = create(hero); shot = held = null; ink = 0; koT = kaimaOn = ghostT = slow = 0; $('#combo').classList.remove('on'); B.group.visible = false; for (const c of lost) c.group.visible = false; shades.forEach((l, i) => { if (i) l.forEach(m => { m.visible = false; }); }); if (phys) { phys.tidy(); phys.walled(false); phys.root.visible = false; } beacon.visible = false; $('.foe').classList.remove('none'); $('.mid').textContent = 'Engine Graveyard'; $('#menuB').firstChild!.textContent = 'Pause ';
  bout.begin(s, { ...o, win: () => { unboss(); o.win(); }, lose: n => { unboss(); o.lose(n); } }); C.forEach((_, i) => { was[i] = s.p[i]?.x ?? 0; wasY[i] = 0; prevX[i] = was[i] / 100; prevY[i] = 0; }); acc = 0;
}
/** out of his shed, back to the station */
function unboss() { bout.end(); if (phys) { phys.root.visible = true; phys.walled(!tale.on); } B.group.visible = !tale.on; shades[1].forEach(m => { m.visible = !tale.on; }); $('.mid').textContent = tale.on ? 'Limbo' : 'Fog Station'; s = create(hero); fresh(); }
/** straight from the title: lose and it starts again from the half you reached */
function bossOnly(intro: boolean, phase: 1 | 2 = 1) { boss({ intro, phase, win: () => leave(), lose: n => bossOnly(false, n), after: [['Fight him again', () => bossOnly(false)], ['Title screen', () => { unboss(); leave(); }]] }); }
/** walk from the title into the story, or out of it again */"""),
("function leave() { tale.stop();","function leave() { bout.end(); if (phys) phys.root.visible = true; B.group.visible = true; shades[1].forEach(m => { m.visible = true; }); tale.stop();"),
("  if (tale.on) seg(opt, 'Circle 1',","  if (bout.on) seg(opt, 'Station Master', [['Start the fight again', () => { bossOnly(false); show(false); }, () => false], ['Watch his entrance', () => { bossOnly(true); show(false); }, () => false], ['Second half', () => { bossOnly(false, 2); show(false); }, () => false], ['Title screen', () => leave(), () => false]]); // BOSS\n  else if (tale.on) seg(opt, 'Circle 1',"),
("textContent = tale.on ? 'Paused' : 'Training menu'","textContent = tale.on || bout.on ? 'Paused' : 'Training menu'"),
("input.onKey = c => {","input.onKey = c => { if (bout.waiting && !menu && (c === 'Enter' || c === 'Space')) { bout.tap(); return true; } if (bout.on && c === 'KeyR') return false;"),
("tales.addEventListener('click',","$('#boss').addEventListener('click', () => { $('#go').click(); bossOnly(true); }); // BOSS\ntales.addEventListener('click',"),
("g.disabled = tales.disabled = false;","g.disabled = tales.disabled = $<HTMLButtonElement>('#boss').disabled = false;"),
("G: { get s()","G: { bout, boss, bossOnly, audio, get s()"),
])
t=open(R+'/src/main.ts').read(); t=t.replace("if (tale.on) tale.pause?.(); ",""); open(R+'/src/main.ts','w').write(t)
sub('index.html',[('<button id="go" disabled>Loading…</button>','<button id="boss" disabled>Boss</button> <button id="go" disabled>Loading…</button>')])
sub('src/style.css',[("#title #tale,#title #go{border:0;","#title #tale,#title #go,#title #boss{border:0;"),(".thumbs #title .small{",".thumbs #title h1{margin-top:0;font-size:7.4em}.thumbs #title .small{"),("#title #go:hover{","#title #boss{background:#b3282a;color:#fff3dc;font-size:1.2em;margin-left:.5em}#title #boss:hover{background:#fff;color:#b3282a}#title #boss:disabled{opacity:.5}#title #go:hover{")])
sub('tools/publish-demo.py',[("glob.glob('dist/assets/*.webp')","glob.glob('dist/assets/*.webp')+glob.glob('dist/assets/*.mp3')")])
