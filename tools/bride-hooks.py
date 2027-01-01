raise SystemExit("Out of date: main.ts now has the practice (drill) version of these hooks. Copy the // BRIDE parts from main.ts instead.")
# Puts the hooks for the Bridge Bride and for free 3D fights into src/main.ts and index.html. It changes nothing if they are already there.
# usage: python3 tools/bride-hooks.py <folder of the game>
import sys
root = sys.argv[1] if len(sys.argv) > 1 else '.'
p = f'{root}/src/main.ts'; s = open(p).read()
def r(a, b, n=1):
    global s
    assert a in s, 'missing: ' + a[:90]
    s = s.replace(a, b, n)
if '// BRIDE' not in s:
    r("import { Bout, type Options } from './boss/bout'; // BOSS", "import { Bout, type Options } from './boss/bout'; // BOSS\nimport { choose, Wedding } from './bride/bout'; // BRIDE\nimport { FreeView } from './view/free'; // BRIDE: fighting with room on every side")
    r("/** the change between walking and fighting: a slash", "/** fights seen from behind, in any direction */ const free = new FreeView($('#game'), input); free.rules.stride = (run, on) => strideOf(GAITS[hero], run, on) * SIZE[hero]; // BRIDE\n/** the change between walking and fighting: a slash")
    r("  if (bout.on && !shot) {", "  if (free.on && !bout.on && !over && !shot) { const b = free.camera(dt, gx(0), gx(s.aim), gy(0)); tp.copy(b.pos); tl.copy(b.look); f = b.fov; r = 0; k = 1; } // BRIDE\n  if (bout === wedding && bout.on) shot = null;\n  if (bout.on && !shot) {")
    r("if (bout.on) foeName('Station Master'); // BOSS", "if (bout.on) foeName(bout === wedding ? 'Bridge Bride' : 'Station Master'); // BOSS")
    r("if (e.who) say('Defeated', 1, 1.6); return;", "if (e.who && bout !== wedding) say('Defeated', 1, 1.6); return;")
    r("const inp = tale.before(bits), x0 = s.p[0].x;", "const inp = tale.before(bits); if (free.on) { free.rules.use(s); inp[0] = free.before(inp[0]); } const x0 = s.p[0].x;")
    r("s.p[0].face = 1; } step(s, inp);", "s.p[0].face = 1; } step(s, inp); if (free.on) free.after();")
    r("A.group.visible = here;", "A.group.visible = here && !(bout === wedding && wedding.hidden);")
    r("P = onBody(i, alive(i, flow(i, P, dt)", "if (!i && free.on && !over && (p.st === 'walk' || p.st === 'idle')) { const q = free.rules; if (q.going > 0.04) P = stroll(P, GAITS[hero], q.phase, q.pace, q.going, Math.max(-0.16, Math.min(0.14, q.push * 0.012)), Math.max(-0.22, Math.min(0.22, q.bend * 0.05))); } /* BRIDE */ if (!i && bout === wedding && wedding.on && wedding.fight.act === 'run' && (p.st === 'walk' || p.st === 'idle')) P = stroll(P, GAITS[hero], wedding.fight.t * 0.30, 1.1, 1, 0.05, 0); P = onBody(i, alive(i, flow(i, P, dt)")
    r("else if (bout.on) c.group.position.z += bout.aside; /* BOSS: off the track */", "else if (bout.on && !free.on) c.group.position.z += bout.aside; /* BOSS: off the track */")
    r("    if (!i) { const was = facing;", "    if (!i && free.on && !over) { const q = free.rules, moving = (p.st === 'idle' || p.st === 'walk' || p.st === 'step') && q.running || p.st === 'step'; c.group.position.z = 0; if (moving || q.speed > 0.4 && p.st === 'idle') { c.group.scale.set(k, k, k); c.group.rotation.y = q.yaw; } else { c.group.rotation.y = turned[0] = 0; } } // BRIDE\n    if (!i && bout === wedding && wedding.on && wedding.fight.act === 'run') c.group.rotation.y = 0;\n    if (!i) { const was = facing;")
    r("dx = !i && over ? roam.speed * dt :", "dx = !i && over ? roam.speed * dt : !i && free.on ? free.rules.speed * dt :")
    r("const bout: Bout = new Bout({", "const host = {")
    i = s.index("const host = {"); j = s.index("for (const q of off) q.visible = false; } });", i); e = "for (const q of off) q.visible = false; } });"
    s = s[:j] + "for (const q of off) q.visible = false; } }; const station = new Bout(host), wedding = new Wedding({ ...host, free, input }); /** whichever boss is up */ let bout: Bout | Wedding = station; // BRIDE" + s[j + len(e):]
    s = s.replace("eyes: h => ({ 0: eyesG, 1: eyesN, 2: eyesC, 5: eyesA, 6: eyesM })[h ?? hero], use: h => use(h), event: e => on(e), shot: to =>", "eyes: (h?: Hero) => ({ 0: eyesG, 1: eyesN, 2: eyesC, 5: eyesA, 6: eyesM } as Partial<Record<Hero, string>>)[h ?? hero] ?? '', use: (h: Hero) => use(h), event: (e: Ev) => on(e), shot: (to: THREE.Vector3) =>").replace("shake: n => { shake = Math.max(shake, n); }, flash: n => { flash = n; }, shout: t => say(t, 1, 1.8), warm: list =>", "shake: (n: number) => { shake = Math.max(shake, n); }, flash: (n: number) => { flash = n; }, shout: (t: string) => say(t, 1, 1.8), warm: (list: THREE.Object3D[]) =>")
    r("function boss(o: Options) {\n", "function boss(o: Options) {\n  if (bout.on) bout.end(); bout = o.which === 'bride' ? wedding : station; if (o.team && !o.team.includes(hero as never)) use(o.team[0]); // BRIDE\n")
    r("$('.mid').textContent = 'Engine Graveyard';", "$('.mid').textContent = bout === wedding ? 'Lovers’ Bridge' : 'Engine Graveyard';")
    r("function unboss() { bout.end();", "function unboss() { free.end(); bout.end();")
    r("function leave() { bout.end();", "function leave() { free.end(); bout.end();")
    r("/** walk from the title into the story, or out of it again */", "/** the Bridge Bride, straight from the title */ let crossers: Hero[] = [0, 1, 2]; function brideOnly(intro: boolean, phase: 1 | 2 = 1) { use(crossers[0]); boss({ which: 'bride', team: crossers, intro, phase, win: () => leave(), lose: n => brideOnly(false, n), after: [['Fight her again', () => brideOnly(false)], ['Main menu', () => { unboss(); leave(); }]] }); } // BRIDE\n/** walk from the title into the story, or out of it again */")
    r("  else if (bout.on) seg(opt, 'Station Master',", "  else if (bout.on && bout === wedding) seg(opt, 'Bridge Bride', [['Start the fight again', () => { brideOnly(false); show(false); }, () => false], ['Watch her entrance', () => { brideOnly(true); show(false); }, () => false], ['Second half', () => { brideOnly(false, 2); show(false); }, () => false]]); // BRIDE\n  else if (bout.on) seg(opt, 'Station Master',")
    r("if (bout.on && tale.on) seg(opt, 'Station Master',", "if (bout.on && tale.on) seg(opt, bout === wedding ? 'Bridge Bride' : 'Station Master',")
    r("$('#boss').addEventListener('click',", "$('#bride').addEventListener('click', () => { audio.play('ui'); choose($('#game'), h => host.eyes(h), hero, t => { crossers = t; $('#go').click(); brideOnly(true); }); }); // BRIDE\n$('#boss').addEventListener('click',")
    r("free: () => {}, rain:", "free: o => { if (o) free.begin(s, { scenery: [places.root], ...o }); else free.end(); }, rain:")
    i = s.index("function bride(phase"); j = s.index("\n", i); s = s[:i] + "function bride(phase: 1 | 2, win: () => void, lose: (p: 1 | 2) => void, team: Hero[]) { boss({ which: 'bride', intro: phase === 1, phase, win, lose, team: team.length ? team : undefined }); } // BRIDE" + s[j:]
    r("G: { bout, boss,", "G: { get bout() { return bout; }, wedding, free, brideOnly, cross: (t: Hero[]) => { crossers = t; }, boss,")
    r("$<HTMLButtonElement>('#boss').disabled = false;", "$<HTMLButtonElement>('#boss').disabled = $<HTMLButtonElement>('#bride').disabled = false;")
    open(p, 'w').write(s); print('main.ts: hooks are in')
p = f'{root}/index.html'; s = open(p).read()
if 'id="bride"' not in s:
    r('<button id="boss" disabled>Boss</button>', '<button id="boss" disabled>Station Master</button> <button id="bride" disabled>Bridge Bride</button>'); open(p, 'w').write(s); print('index.html: button is in')
p = f'{root}/src/style.css'; s = open(p).read()
if '#title #bride' not in s:
    r('#title #tale,#title #go,#title #boss{', '#title #tale,#title #go,#title #boss,#title #bride{'); r('#title #boss:disabled{', '#title #bride{background:#5e1430;color:#ffe3ea;font-size:1.2em;margin-left:.5em}#title #bride:hover{background:#fff;color:#8a1238}#title #bride:disabled{opacity:.5}#title #boss:disabled{'); open(p, 'w').write(s); print('style.css: button is dressed')
