"""The themes of the five enhanced forms: for each a cue cut to its transformation scene and a loop for the fight after it. All of it is original and made in code."""
from synth import *
# how loud each part is against the others
GAIN = dict(taiko=.55, taiko2=.6, hat=2.8, tick=2.4, snare=2.6, wood=2.4, pluck=2.0, koto=1.7, string=2.6, teeth=2.6, iron=1.8, air=1.6, bow=1.5, bow2=1.5, low=1.6, wind=2.0, harp=1.4, bell=1.6, horn2=1.4, voice=1.3, up=3.0, choir=1.3, gong=1.6, whisper=2.0)
class Song:
    def __init__(s, bpm, beats, tail=4.0): s.b = 60 / bpm; s.m = Mix(beats * s.b, tail, GAIN); s.n = beats
    def at(s, stem, beat, x, vol=1.0, pan=0.0, rev=0.2): s.m.add(stem, beat * s.b, x, vol, pan, rev)
    def tune(s, stem, inst, beat, notes, vol=0.3, pan=0.0, rev=0.3, up=0, legato=1.0):
        """notes: 'D5:1.5 A4:.5 -:1', letters with # or b"""
        for q in notes.split():
            if q == '|': continue
            n, d = q.split(':'); d = float(d)
            if n != '-': s.at(stem, beat, inst(name(n) + up, round(d * s.b * legato, 3)), vol, pan, rev)
            beat += d
        return beat
    def pat(s, stem, x, bars, hits, per=4, vol=0.3, pan=0.0, rev=0.15):
        """hits: 'x..o' over one bar, x loud, o soft"""
        for b in bars:
            for i, c in enumerate(hits):
                if c != '.': s.at(stem, b * per + i * per / len(hits), x, vol * (1 if c == 'x' else 0.5), pan, rev)
def name(n): return {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[n[0]] + n.count('#') - n[1:].count('b') + 12 * (int(n[-1]) + 1)
def ch(t): return [name(x) for x in t.split(',')]
flute = lambda m, d: shaku(m, d); string = lambda m, d: shamisen(m, max(d, .35)); horn = lambda m, d: brass(m, d, .8); bow = lambda m, d: strings(m, d); box = lambda m, d: musicbox(m, 1.8); harp = lambda m, d: koto(m, 1.2)
def gong(p=.35, d=4.0):
    t = tt(d); y = 0
    for r, a, q in ((1, 1, 1.6), (1.48, .8, 1.3), (2.09, .7, 1.0), (2.77, .6, .8), (3.55, .5, .5), (4.7, .35, .35), (6.1, .25, .2)): y = y + a * np.sin(2 * np.pi * 180 * p * 2 * r * t * (1 + .002 * np.sin(5 * t)) + r) * np.exp(-t / q)
    return norm(y + noise(d, 900, 7000) * np.exp(-t / .5) * .5 * np.clip(t / .05, 0, 1)) * adsr(len(t), .001, .5)
def bell(m, d=3.5):
    """a tower bell"""
    f = hz(m); t = tt(d); y = 0
    for r, a, q in ((.5, .5, 1.6), (1, 1, 1.1), (1.19, .55, .9), (1.5, .35, .7), (2, .6, .5), (2.67, .25, .3), (4.1, .2, .12)): y = y + a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / q)
    return norm(y + noise(d, 2000, 8000) * np.exp(-t / .006)) * adsr(len(t), .001, .5)
def wind(d, lo=300, hi=2200):
    t = tt(d); return norm(noise(d, lo, hi) * (.4 + .6 * np.sin(np.pi * t / d) ** 2) * (1 + .4 * np.sin(2 * np.pi * .9 * t)))
def snare(v=0):
    t = tt(.22); return norm(noise(.22, 700, 8000) * np.exp(-t / .05) * 1.6 + np.sin(2 * np.pi * 190 * t) * np.exp(-t / .03))
def pad(s, stem, inst, beat, d, notes, vol, rev=.35):
    for i, n in enumerate(ch(notes)): s.at(stem, beat, inst(n, round(d * s.b, 3)), vol, (i - 1) * .35, rev)

# ---------- Lord Reiki: jade water. Shamisen that never stops, a bamboo flute over it
def reiki_loop():
    s = Song(132, 64); C = ['D,A,F', 'D,A,F', 'Bb,F,D', 'C,G,E', 'D,A,F', 'F,C,A', 'G,D,Bb', 'A,E,A', 'Bb,F,D', 'C,G,E', 'D,A,F', 'D,A,F', 'G,D,Bb', 'Bb,F,D', 'C,G,E', 'A,E,C#']
    for b, c in enumerate(C):
        r, f, t = c.split(','); lo = name(r + '2') if name(r + '2') < name('F2') + 1 else name(r + '1'); four = b * 4
        for i, (q, n) in enumerate(zip((0, .75, 1.5, 2, 2.75, 3.5), (0, 0, 12, 0, 7, 12))): s.at('bass', four + q, bass(lo + n, .3), .30)
        R, F, T = name(r + '4'), name(f + '4'), name(t + '4'); run = (R, F, R + 12, T, F, R, T, F, R + 12, F, T, R, F, T, F, R + 12)
        for i, n in enumerate(run): s.at('pluck', four + i / 4, shamisen(n, .35), .17 if i % 4 else .25, .35 if i % 2 else -.2, .18)
        pad(s, 'air', bow, four, 4, f'{r}3,{f}4,{t}4', .06)
    s.pat('taiko', taiko(1), range(16), 'x..o..x.x.o.x...', vol=.42); s.pat('taiko', taiko(1.7, .5), range(16), '..x...o...x...oo', vol=.2, pan=.3); s.pat('hat', shime(), range(16), '..x.x.o...x.x.oo', vol=.12, pan=-.4)
    A = 'D5:1.5 A4:.5 C5:1 D5:1 | F5:1.5 G5:.5 F5:1 D5:1 | D5:1 F5:1 Bb5:1.5 A5:.5 | G5:3 -:1 | '
    end = s.tune('flute', flute, 0, A + 'D5:1.5 A4:.5 C5:1 D5:1 | A5:2 G5:.5 F5:.5 C5:1 | D5:1 G5:1.5 F5:.5 G5:1 | A5:3.5 -:.5', .30, .1, .5)
    s.tune('flute', flute, end, 'D6:2 C6:1 Bb5:1 | G5:1 C6:2 G5:1 | A5:1.5 F5:.5 D5:1 F5:1 | A5:3 -:1 | Bb5:1.5 A5:.5 G5:1 D5:1 | F5:1 G5:1 Bb5:1 D6:1 | C6:2 G5:1 E5:1 | C#5:1.5 E5:.5 A5:2', .30, .1, .5); s.tune('low', bow, end, 'D5:4 C5:4 A4:4 A4:4 Bb4:4 D5:4 E5:4 E5:4', .16, -.3, .4)
    for b in (0, 8): s.at('bell', b * 4, chime(name('D6'), 3), .10, .4, .6); s.at('gong', b * 4, gong(), .14, 0, .4)
    return s, s.m.render(True)
def reiki_rite():
    s = Song(60, 5.5, 2.5); h = 4.4; s.at('air', 0, wind(4.3), .07, 0, .5); s.at('gong', .05, gong(.3), .2, 0, .5)
    for i, (t, n) in enumerate(((0.1, 'D5'), (.9, 'A5'), (1.5, 'G5'), (1.9, 'F5'), (2.4, 'A5'), (2.9, 'D6'))): s.at('flute', t, shaku(name(n), .8 if i > 4 else .5), .3, .1, .6)
    t, g = 1.2, .4
    while t < h - .05: s.at('taiko', t, taiko(1 + (t - 1.2) * .1), .18 + .06 * t, 0, .3); t += g; g = max(.09, g * .87)
    for i in range(26): s.at('pluck', 2.7 + i * .065, shamisen((62, 65, 69, 72, 74)[i % 5] + 12 * (i // 13), .35), .05 + .006 * i, np.sin(i) * .5, .25)
    s.at('up', h - 1.6, swell(1.6), .2); pad(s, 'choir', choir, 2.6, 1.8, 'D4,A4,F5', .11, .5)
    s.at('hit', h, taiko(.8), .8, 0, .4); s.at('hit', h, gong(.42), .4, 0, .6); pad(s, 'horn', horn, h, .95, 'D3,A3,D4', .2, .4); s.at('flute', h, shaku(name('D6'), 1.0), .4, 0, .7)
    for i in range(6): s.at('bell', h + i * .07, chime(name(('D6', 'A6', 'F6', 'D7', 'C7', 'A6')[i]), 1.5), .10, (-1) ** i * .5, .7)
    return s, s.m.render(False)

# ---------- Kaima Supreme: something with too many teeth. Slow, low, and it limps
def growl(m, d): y = strings(m, d); return norm(np.tanh(5 * y + 1.2 * y * y)) * adsr(len(y), .006, .06)
def kaima_loop():
    s = Song(104, 52); riff = [('E2:.5 E2:.5 -:.5 F2:.5 E2:.5 -:.5 Bb2:1 '), ('E2:.5 E2:.5 -:.5 F2:.5 A2:.5 G#2:.5 F2:1 ')]
    for b in range(13):
        s.tune('riff', growl, b * 4, riff[b % 2] if b < 12 else 'F2:1 E2:1 D#2:1 E2:1', .30, -.15, .12, legato=.8); s.tune('riff', growl, b * 4, riff[b % 2] if b < 12 else 'F2:1 E2:1 D#2:1 E2:1', .14, .3, .12, up=12, legato=.7)
        s.at('bass', b * 4, bass(28, 1.2), .45); s.at('bass', b * 4 + 2.5, bass(29 if b % 2 else 28, .6), .4)
        for q in ((0, 1.5, 2.5, 3.25) if b % 2 else (0, .75, 2.5)): s.at('taiko', b * 4 + q, taiko(.8, 1.1), .55, 0, .2)
        for q in (1, 3): s.at('iron', b * 4 + q, clank(.5 + .1 * (b % 3)), .26, .25, .3); s.at('snare', b * 4 + q, snare(), .24, -.1, .25)
        for i in range(8): s.at('tick', b * 4 + i / 2, shime(), .08 if i % 2 else .05, .5)
    for b in (0, 4, 8): s.at('gong', b * 4, gong(.22, 5), .3, 0, .5)
    for b, c in ((1, 'E3,B3,F4'), (3, 'F3,C4,E4'), (5, 'E3,Bb3,E4'), (7, 'D#3,A3,F4')): pad(s, 'choir', choir, b * 4, 3.4, c, .15, .5)
    v = 'E5:.5 F5:.5 -:.5 E5:.5 C5:1 B4:1 | -:.5 B4:.5 C5:.5 F5:.5 E5:2 | '; s.tune('teeth', string, 16, v + 'E5:.5 F5:.5 -:.5 G#5:.5 A5:1 F5:1 | E5:.25 F5:.25 E5:.25 D#5:.25 E5:1 -:2 |', .34, .2, .25)
    s.tune('horn', horn, 32, 'E4:1.5 F4:.5 Bb4:2 | A4:1 G#4:1 F4:2 | E4:1.5 F4:.5 B4:1 C5:1 | D#5:1 E5:3 | F5:1 E5:1 D#5:1 E5:1', .26, 0, .35); s.tune('choir', choir, 32, 'E4:4 F4:4 E4:4 G#4:4 E4:4', .16, -.2, .5)
    return s, s.m.render(True, 1.1)
def kaima_rite():
    s = Song(60, 6.2, 2.5); a, h = 190 / 60, 298 / 60
    for i in range(5): t = .15 + i * .62; s.at('heart', t, taiko(.62, 1), .42 + i * .05, 0, .3); s.at('heart', t + .2, taiko(.55, .8), .3, 0, .3)
    pad(s, 'under', lambda m, d: growl(m, d), 0, a, 'E1,F2,Bb2', .08, .5); s.at('up', a - 1.4, swell(1.4, 100, 3000), .3)
    for i in range(9): s.at('whisper', .3 + i * .3, choir(name('F4') + (i * 5) % 7, .4), .05, np.sin(i * 2) * .8, .7)
    s.at('hit', a, taiko(.6, 1.2), .8, 0, .4); s.at('hit', a, clank(.35, 1.6), .35, 0, .6); pad(s, 'choir', choir, a, 1.5, 'E3,Bb3,F4,B4', .15, .6)
    t, g = a + .3, .26
    while t < h - .04: s.at('iron', t, clank(.5 + (t - a) * .3, .5), .16, np.sin(t * 9) * .5, .3); s.at('taiko', t, taiko(.9), .3, 0, .2); t += g; g = max(.08, g * .88)
    for i in range(14): s.at('teeth', h - 1.0 + i * .07, shamisen(64 + i, .35), .06 + .012 * i, .2, .2)
    s.at('up', h - 1.0, swell(1.0), .28); s.at('hit', h, taiko(.55, 1.3), .95, 0, .4); s.at('hit', h, gong(.2, 3.5), .5, 0, .6); pad(s, 'horn', lambda m, d: brass(m, d, 1.3), h, 1.0, 'E2,Bb2,E3,F3', .22, .4); pad(s, 'choir', choir, h, 1.0, 'E4,F4,B4', .16, .7); s.at('riff', h, growl(28, 1.2), .4)
    return s, s.m.render(False, 1.1)

# ---------- Guardian Nishoto: a tower bell, a slow march, and brass that means it
def guardian_loop():
    s = Song(96, 48); C = ['D,A,F#', 'A,E,C#', 'B,F#,D', 'G,D,B', 'D,A,F#', 'F#,C#,A', 'G,D,B', 'A,E,C#', 'B,F#,D', 'G,D,B', 'E,B,G', 'A,E,C#']
    for b, c in enumerate(C):
        r, f, t = c.split(','); lo = name(r + '2') if name(r + '2') <= name('G2') else name(r + '1'); q = b * 4
        for i, d in ((0, 1.5), (1.5, .5), (2, 1), (3, 1)): s.at('bass', q + i, bass(lo + (7 if i == 3 else 0), d * s.b), .32)
        pad(s, 'bow', bow, q, 4, f'{r}3,{f}4,{t}4,{r}5', .085); pad(s, 'choir', choir, q, 3.8, f'{r}4,{t}4,{f}5', .055, .6)
        for i in range(8): s.at('harp', q + i / 2, koto([name(r + '4'), name(f + '4'), name(t + '5'), name(f + '4')][i % 4], .8), .10, (-1) ** i * .4, .3)
        if b % 2 == 0: s.at('bell', q, bell(name(r + '3')), .17, -.3, .6)
    s.pat('taiko', taiko(.95), range(12), 'x..x..x.x...x.x.', vol=.42); s.pat('snare', snare(), range(12), '....x..oo...x.oo', vol=.17, pan=.15, rev=.3); s.pat('snare', snare(), (3, 7, 11), 'oooooooooooooooo', vol=.12, pan=.15, rev=.3)
    A = 'D4:1.5 E4:.5 F#4:1 A4:1 | C#5:2 B4:.5 A4:.5 E4:1 | F#4:1 B4:1 D5:1.5 C#5:.5 | B4:3 A4:1 | D5:1.5 C#5:.5 A4:1 F#4:1 | A4:2 C#5:1 F#5:1 | E5:1 D5:1 B4:1 G4:1 | A4:3 -:1 | '
    B = 'F#5:2 E5:.5 D5:.5 B4:1 | D5:1.5 E5:.5 D5:1 B4:1 | G5:1.5 F#5:.5 E5:1 D5:1 | C#5:1 E5:1 A4:2'
    s.tune('horn', horn, 0, A + B, .28, .05, .4); s.tune('horn2', horn, 16, 'F#4:4 F#4:4 G4:4 E4:4 D5:4 B4:4 B4:4 A4:4', .13, -.35, .4); s.tune('bow2', bow, 32, B, .10, .3, .4, up=12)
    s.at('gong', 0, gong(.4), .15, 0, .5)
    return s, s.m.render(True)
def guardian_rite():
    s = Song(60, 5.9, 3); h = 288 / 60
    for t, n in ((.05, 'D3'), (1.25, 'A3'), (2.4, 'D3'), (3.5, 'G3')): s.at('bell', t, bell(name(n)), .32, 0, .7)
    pad(s, 'choir', choir, .2, 1.9, 'D4,F#4,A4', .10, .7); pad(s, 'choir', choir, 2.2, 1.2, 'B3,D4,G4', .13, .7); pad(s, 'choir', choir, 3.5, 1.2, 'C#4,E4,A4,E5', .17, .7)
    for i in range(30): s.at('snare', 2.4 + i * .08, snare(), .02 + .006 * i, .1, .3)
    for i, n in enumerate(('A3', 'D4', 'F#4', 'A4')): s.at('horn', 3.55 + i * .3, brass(name(n), .3, .7), .17 + .03 * i, 0, .5)
    for t in (2.4, 3.0, 3.5, 3.9, 4.2, 4.5): s.at('taiko', t, taiko(.9), .4, 0, .3)
    s.at('up', h - 1.2, swell(1.2), .16); s.at('hit', h, taiko(.7, 1.1), .8, 0, .4); s.at('hit', h, gong(.45), .35, 0, .6); s.at('bell', h, bell(name('D4')), .4, 0, .7); pad(s, 'horn', horn, h, 1.0, 'D3,A3,D4,F#4,A4', .16, .5); pad(s, 'choir', choir, h, 1.0, 'D5,F#5,A5', .13, .8)
    return s, s.m.render(False)

# ---------- Fujin Agario: never touches the ground. Fast, thin, and all of it moving
def fujin_loop():
    s = Song(152, 76); C = ['E,B', 'E,B', 'C,G', 'C,G', 'G,D', 'G,D', 'B,F#', 'B,F#'] ; bars = 19
    for b in range(bars):
        r, f = (C * 3)[b].split(',') if b < 16 else (('C', 'G'), ('D', 'A'), ('B', 'F#'))[b - 16]; q = b * 4; lo = name(r + '2') if name(r + '2') <= name('G2') else name(r + '1')
        for i in (0, 1, 1.5, 2, 3, 3.5): s.at('bass', q + i, bass(lo + (12 if i == 1.5 else 0), .22), .28)
        sc = [name(x) for x in ('E4', 'F#4', 'G4', 'B4', 'C5', 'E5', 'F#5', 'G5', 'B5', 'C6')]
        for i in range(8): s.at('koto', q + i / 2, koto(sc[(i * 3 + b * 2) % 8 if b % 4 != 3 else min(9, i + 2)], .5), .15, np.sin(q + i) * .6, .3)
        pad(s, 'bow', lambda m, d: strings(m, d, True), q, 4, f'{r}4,{f}4', .055)
        if b % 2 == 0: s.at('wind', q, wind(4 * s.b * 2, 500, 4500), .055, np.sin(b) * .7, .4)
    s.pat('taiko', taiko(1.25, .6), range(bars), 'x.oox.oox.oox.xo', vol=.30); s.pat('taiko2', taiko(.85), range(bars), 'x.......x.......', vol=.36); s.pat('hat', shime(), range(bars), 'o.x.o.x.o.x.o.xx', vol=.11, pan=.4); s.pat('wood', block(1.3), range(0, bars, 2), '...x..x....x....', vol=.1, pan=-.5)
    v = 'B5:3 G5:.5 F#5:.5 | E5:2 B5:2 | C6:1 B5:1 G5:1 E5:1 | F#5:.5 G5:.5 F#5:2 -:1 | B4:.5 E5:.5 F#5:.5 G5:.5 B5:2 | D6:1.5 B5:.5 G5:2 | F#5:3 G5:.5 F#5:.5 | B5:3 -:1 | '
    w = 'E6:1.5 B5:.5 G5:1 B5:1 | C6:.5 B5:.5 G5:.5 F#5:.5 E5:2 | G5:1.5 C6:.5 E6:2 | D6:.5 C6:.5 B5:.5 G5:.5 C6:2 | B5:1 D6:1 G5:2 | E5:.5 F#5:.5 G5:.5 B5:.5 D6:2 | F#6:2 E6:1 B5:1 | F#5:3 -:1 | G5:1 C6:1 E6:2 | F#6:1 D6:1 A5:2 | B5:3 -:1'
    s.tune('flute', flute, 0, v + w, .30, .15, .55); s.tune('string', string, 32, w, .13, -.3, .3, up=-12)
    for b in (0, 8, 16): s.at('gong', b * 4, gong(.6, 3), .12, 0, .5)
    return s, s.m.render(True)
def fujin_rite():
    s = Song(60, 5.7, 2.5); h = 258 / 60; s.at('wind', 0, wind(h, 250, 1600), .22, -.4, .4); s.at('wind', 1.0, wind(h - 1.0, 900, 6000), .16, .5, .4)
    for i, (t, n, d) in enumerate(((.2, 'E5', .9), (1.2, 'G5', .3), (1.5, 'F#5', .3), (1.8, 'B5', 1.0), (2.9, 'C6', .25), (3.15, 'B5', .25), (3.4, 'E6', .85))): s.at('flute', t, shaku(name(n), d), .3, .1, .7)
    for i in range(40): s.at('koto', 1.9 + i * .06, koto((64, 66, 67, 71, 72)[i % 5] + 12 * (i // 14), .4), .03 + .004 * i, np.sin(i * .9) * .8, .35)
    for i in range(24): s.at('taiko', h - 1.9 + i * .079, taiko(1.3, .5), .06 + .012 * i, np.sin(i) * .3, .25)
    s.at('up', h - 1.8, swell(1.8, 600, 9000), .3); s.at('hit', h, taiko(.75), .85, 0, .4); s.at('hit', h, gong(.65, 3), .35, 0, .6); s.at('hit', h, block(.8), .3); s.at('flute', h, shaku(name('B5'), 1.2), .32, .2, .8); s.at('flute', h, shaku(name('E6'), 1.2), .32, -.2, .8); pad(s, 'bow', lambda m, d: strings(m, d, True), h, 1.2, 'E4,B4,E5,G5', .12, .5); s.at('wind', h, wind(1.4, 1200, 8000), .3, 0, .4)
    return s, s.m.render(False)

# ---------- Astral Spirit: three beats to the bar, a music box, and the moon doing nothing at all
def astral_loop():
    s = Song(92, 48); C = ['Db,F,Ab,C', 'Eb,G,Bb,Db', 'Bb,Db,F,Ab', 'Ab,C,Eb,G', 'Gb,Bb,Db,F', 'Ab,C,Eb,Gb', 'F,Ab,C,Eb', 'Bb,Db,F,Ab', 'Gb,Bb,Db,F', 'Db,F,Ab,Eb', 'Eb,Gb,Bb,Db', 'Ab,Db,Eb,Gb', 'Gb,Bb,Db,F', 'Ab,C,Eb,Gb', 'Db,F,Ab,C', 'Db,F,Ab,Eb']
    for b, c in enumerate(C):
        a = c.split(','); q = b * 3; r = name(a[0] + '2'); r -= 12 if r > name('Ab2') - 1 else 0; n = [name(x + '4') for x in a]; n = [x + 12 if i and x < n[0] else x for i, x in enumerate(n)]
        s.at('harp', q, koto(r, 1.8), .30, -.2, .4); s.at('bass', q, bass(r, 2.4 * s.b), .22); s.at('harp', q + 1, koto(n[1], 1), .13, .2, .4); s.at('harp', q + 2, koto(n[2], 1), .13, .3, .4)
        for i, k in enumerate((0, 1, 2, 3, 2, 1)): s.at('box', q + i / 2, musicbox(n[k] + 12, 1.6), .12, np.sin(i + b) * .6, .5)
        for i, k in enumerate(n[:3]): s.at('choir', q, choir(k, 3 * s.b, 'oo'), .075, (i - 1) * .5, .7); s.at('bow', q, strings(k - (12 if i == 0 else 0), 3 * s.b), .045, (1 - i) * .4, .5)
        s.at('taiko', q, taiko(1.0, .8), .17, 0, .4); s.at('hat', q + 2, shime(), .045, .4, .5); s.at('hat', q + 2.5, shime(), .03, -.4, .5)
        if b % 4 == 0: s.at('bell', q, chime(name('Db7') if b % 8 else name('Ab6'), 3), .06, .5, .8); s.at('gong', q, gong(.8, 3), .05, 0, .7)
    v = 'Ab5:2 F5:1 | G5:1.5 Bb5:.5 Eb5:1 | F5:2 Db5:1 | C5:3 | Bb4:1 Db5:1 F5:1 | Eb5:1.5 Gb5:.5 C5:1 | Eb5:2 Ab5:1 | F5:3 | '
    w = 'Bb5:2 F5:1 | Ab5:1.5 Eb5:.5 F5:1 | Gb5:1 Bb5:1 Db6:1 | C6:1 Ab5:2 | Bb5:1.5 Ab5:.5 F5:1 | Eb5:1 C5:1 Eb5:1 | F5:1.5 Ab5:.5 C6:1 | Ab5:3'
    s.tune('bow2', bow, 0, v + w, .20, .1, .55); s.tune('box2', box, 24, w, .16, -.2, .6, up=12); s.tune('voice', lambda m, d: choir(m, d), 24, w, .12, 0, .7)
    return s, s.m.render(True, .95)
def astral_rite():
    s = Song(60, 6.3, 3.5); h = 302 / 60
    for i, n in enumerate(('Db6', 'Ab5', 'F6', 'Eb6', 'C6', 'Ab5', 'Bb5', 'Db6', 'F6', 'Ab6')): s.at('box', .1 + i * .42, musicbox(name(n), 2), .24, (-1) ** i * .4, .7)
    pad(s, 'choir', lambda m, d: choir(m, d, 'oo'), .3, 1.9, 'Db4,Ab4,C5', .13, .8); pad(s, 'choir', choir, 2.2, 1.4, 'Gb3,Bb4,F5', .13, .8); pad(s, 'choir', choir, 3.6, 1.4, 'Ab3,Eb5,Gb5', .15, .8); s.tune('bow', bow, 1.2, 'F5:1 Ab5:1.1 Gb5:.9 Eb5:.8', .16, 0, .6)
    for i in range(34): s.at('harp', h - 1.7 + i * .05, koto((61, 65, 68, 72, 75)[i % 5] + 12 * (i // 12), .5), .04 + .004 * i, np.sin(i) * .7, .5)
    s.at('up', h - 1.5, swell(1.5, 1500, 9000), .10); s.at('hit', h, taiko(.7, 1.2), .5, 0, .5); s.at('hit', h, gong(.7, 4), .3, 0, .7); pad(s, 'choir', choir, h, 1.2, 'Db4,F4,Ab4,C5,F5', .13, .8); pad(s, 'bow', bow, h, 1.2, 'Db3,Ab3,F5,Ab5', .09, .6)
    for i in range(8): s.at('bell', h + i * .06, chime(name(('Db6', 'F6', 'Ab6', 'C7', 'Eb7', 'F7', 'Ab7', 'C8')[i]), 2.2), .08, (-1) ** i * .6, .8)
    return s, s.m.render(False, .95)
