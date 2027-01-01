"""Circle 4: the chase over the roofs, and the city of gold. Original, made in code. python3 songs4.py OUT_DIR"""
import json, os, sys
from songs import *
GAIN.update(ride=5.0, snare=5.0, walk=.85, rim=4.0, kick=.6, lead=1.4, stab=2.0, gtr=2.2, vibe=1.5, str=1.5, call=1.3, org=1.2)
def stab(s, beat, notes, d=.35, vol=.2): [s.at('stab', beat, brass(n, d, 1.25), vol, (i - 1) * .3, .25) for i, n in enumerate(ch(notes))]
def kit(s, bars, hot=1.0, fill=()):
    for b in bars:
        f = b * 4
        for q in (0, 1, 1.67, 2, 3, 3.67): s.at('ride', f + q, shime(), .10 * hot if q % 1 == 0 else .07 * hot, .45)
        for q in (1, 3): s.at('snare', f + q, snare(), .20 * hot, -.1, .2)
        for q in ((0, 1.67, 2.67) if b % 2 else (0, 2, 2.67)): s.at('kick', f + q, taiko(1.25, .5), .5 * hot, 0, .1)
        if b in fill:
            for i in range(6): s.at('snare', f + 2 + i / 3, snare(), .10 + .025 * i, -.3 + .12 * i, .2)
def chase():
    # D, a raised second and a flat sixth: a street that is slightly wrong. The bass walks, the lute nags, the brass arrives late on purpose
    s = Song(148, 192); W = ['D2 A2 Bb2 G2 D2 C3 A2 F2', 'D2 F2 A2 C3 Bb2 A2 G2 E2', 'G2 Bb2 D3 Bb2 A2 C#3 A2 G2', 'D2 A2 D3 C3 Bb2 G2 A2 C#2']
    for b in range(48):
        if 24 <= b < 28: continue
        notes = W[(b // 2) % 4].split()[(b % 2) * 4:(b % 2) * 4 + 4]
        for i, n in enumerate(notes): s.at('walk', b * 4 + i, bass(name(n), .36), .36); i == 3 and s.at('walk', b * 4 + 3.67, bass(name(n) + (1 if b % 2 else -1), .16), .24)
    kit(s, range(0, 24), .9, (7, 15, 23)); kit(s, range(28, 48), 1.05, (31, 39, 47))
    R = 'D4:.33 -:.34 D4:.33 Eb4:.67 D4:.33 A4:1 G4:.67 Eb4:.33 | -:.67 D4:.33 C4:.67 D4:.33 -:.67 F4:.33 Eb4:.67 C4:.33 | '; R2 = 'G4:.33 -:.34 G4:.33 Ab4:.67 G4:.33 D5:1 C5:.67 Ab4:.33 | -:.67 A4:.33 G4:.67 E4:.33 C#4:.67 E4:.33 A4:1 | '
    for at in (0, 32, 128, 160):
        for v, pan, up in ((.30, -.2, 0), (.12, .35, 12)): e = s.tune('gtr', string, at, R + R + R2 + R, v, pan, .18, up=up, legato=.9)
    for b, c, q in ((1, 'D4,F4,Bb4', 3.67), (3, 'D4,G4,C5', 1.67), (5, 'G4,Bb4,D5', 3.67), (7, 'C#4,G4,Bb4', 2.67)):
        for o in (32, 128): stab(s, o + b * 4 + q, c, .3); stab(s, o + b * 4 + q + .66, c, .16, .14)
    # the tune: a cold little thing on bells, then the strings take it from behind
    T = 'A5:1.67 G5:.33 F5:1 D5:1 | Eb5:2.67 D5:.33 C5:1 | D5:1.67 F5:.33 A5:1 C6:1 | Bb5:3 -:1 | D6:1.67 C6:.33 Bb5:1 G5:1 | A5:1.67 G5:.33 E5:1 C#5:1 | D5:1 Eb5:1 A4:1 C5:1 | D5:3 -:1 | '
    s.tune('vibe', lambda m, d: musicbox(m, 1.3), 64, T, .30, .15, .45); s.tune('str', strings, 64, T, .10, -.3, .4, up=-12)
    # nobody breathes: a clock, a whistle, one drum
    for i in range(32): s.at('rim', 96 + i / 2, block(1.4 if i % 4 else 1), .16 if i % 2 == 0 else .07, .3 if i % 4 else -.3, .3)
    s.tune('call', lambda m, d: shaku(m, d), 96, 'D5:1.5 Eb5:.5 A4:2 | -:1 C5:.5 D5:.5 F5:2 | D5:1.5 Eb5:.5 A5:2 | G5:.5 F5:.5 Eb5:.5 C5:.5 D5:2', .28, 0, .6)
    for b in range(4): s.at('walk', 96 + b * 4, bass(name('D2'), 1.4), .4); s.at('taiko', 96 + b * 4 + 2.67, taiko(.9), .4, 0, .4)
    s.at('up', 108, swell(4 * s.b), .22)
    # off again, higher
    for at, up in ((112, 0), ): e = s.tune('gtr', string, at, R + 'F4:.33 -:.34 F4:.33 Gb4:.67 F4:.33 C5:1 Bb4:.67 Gb4:.33 | -:.67 A4:.33 G4:.67 A4:.33 C#5:.67 E5:.33 G5:1 |', .30, -.2, .18, legato=.9)
    H = 'D5:2.67 A4:1.33 | Bb4:1.67 C5:.33 D5:2 | F5:2.67 Eb5:1.33 | D5:4 | G5:2.67 D5:1.33 | F5:1.67 E5:.33 C#5:2 | D5:1 F5:1 A5:1 C6:1 | A5:3 -:1 '
    s.tune('lead', lambda m, d: brass(m, d, 1.1), 128, H, .22, -.1, .35); s.tune('lead', lambda m, d: brass(m, d, .8), 160, H, .20, -.2, .35); s.tune('str', strings, 160, H, .14, .3, .4, up=12); s.tune('call', lambda m, d: shaku(m, d), 160, T, .16, .3, .5)
    for b in range(40, 48):
        for i in range(12): s.at('gtr', b * 4 + i / 3, shamisen(name(('D5', 'A4', 'Eb5', 'D5', 'C5', 'A4')[i % 6]), .25), .09, .4 if i % 2 else -.4, .2)
    for b in (0, 16, 28, 32, 40): s.at('gong', b * 4, gong(.4, 3), .12, 0, .5)
    return s, s.m.render(True, 1.08)
def city():
    # a hotel bar that never closes: brushes, a slow bass, a wheezing organ, and money falling somewhere
    s = Song(96, 128); W = ['G2 Bb2 D3 E3', 'C2 E2 G2 Bb2', 'F2 A2 C3 D3', 'D2 F#2 A2 C3', 'G2 D3 F3 D3', 'Eb2 G2 Bb2 C3', 'A2 C3 Eb3 C3', 'D2 A2 F#2 D2']; C = ['F4,Bb4,D5', 'E4,Bb4,D5', 'E4,A4,C5', 'F#4,C5,Eb5', 'F4,Bb4,D5', 'G4,Bb4,D5', 'G4,C5,Eb5', 'F#4,C5,E5']
    for b in range(32):
        for i, n in enumerate(W[b % 8].split()): s.at('walk', b * 4 + i, bass(name(n), .5), .32)
        for q in (0, 1, 1.67, 2, 3, 3.67): s.at('ride', b * 4 + q, shime(), .06 if q % 1 else .085, .4, .25)
        for q in (1, 3): s.at('snare', b * 4 + q, snare(), .075, -.2, .3)
        for q in ((1.67, 3.67) if b % 2 else (.67, 2.67)): [s.at('org', b * 4 + q, calliope(n, .28), .085, (i - 1) * .4, .3) for i, n in enumerate(ch(C[b % 8]))]
    A = 'D5:.67 Eb5:.33 D5:1 Bb4:1 G4:1 | -:.67 A4:.33 Bb4:.67 C5:.33 E5:2 | C5:.67 D5:.33 C5:1 A4:1 F4:1 | -:.67 G4:.33 A4:.67 C5:.33 Eb5:1 D5:1 | '; B_ = 'G5:1.67 F5:.33 D5:1 Bb4:1 | Bb4:.67 C5:.33 D5:1 Eb5:1 G5:1 | C5:1.67 Eb5:.33 G5:1 F5:.67 Eb5:.33 | D5:2.67 -:1.33 | '
    s.tune('gtr', harp, 0, A + B_, .30, -.15, .35); s.tune('vibe', lambda m, d: musicbox(m, 1.5), 32, A + B_, .24, .2, .45)
    s.tune('call', lambda m, d: brass(m, d, .6), 64, 'D4:2.67 F4:1.33 | E4:3 -:1 | C4:2.67 Eb4:1.33 | D4:3 -:1 | G4:2.67 F4:1.33 | Eb4:2 D4:2 | C4:1.67 Eb4:.33 G4:2 | F#4:3 -:1', .22, .1, .4); s.tune('gtr', harp, 64, '-:3 D5:.33 G5:.33 Bb5:.34 | -:3 E5:.33 G5:.33 C6:.34 | -:3 C5:.33 F5:.33 A5:.34 | -:3 D5:.33 F#5:.33 C6:.34 | -:3 D5:.33 G5:.33 Bb5:.34 | -:3 Eb5:.33 G5:.33 Bb5:.34 | -:3 C5:.33 Eb5:.33 A5:.34 | -:4', .22, -.3, .4)
    s.tune('gtr', harp, 96, A + B_, .26, -.2, .35); s.tune('call', lambda m, d: shaku(m, d), 96, A + B_, .18, .2, .5)
    for b in (3, 7, 12, 15, 19, 23, 28, 31):
        for i in range(5): s.at('bell', b * 4 + 2 + i * .16, chime(name(('D6', 'G6', 'Bb6', 'D7', 'G6')[i]), .8), .045, .6 - .3 * i, .5)
    return s, s.m.render(True)
def sneak():
    # behind the cage: two hands on tiptoe, a clock, and a tune that looks over its shoulder
    s = Song(112, 96); W = ['G2 - D3 -', 'Gb2 - C3 -', 'F2 - C3 -', 'E2 - Bb2 B2', 'Eb2 - Bb2 -', 'D2 - A2 -', 'G2 - Bb2 C#3', 'D3 - D2 -']
    for b in range(24):
        for i, n in enumerate(W[b % 8].split()):
            if n != '-': s.at('walk', b * 4 + i, pizz(name(n), .4), .5, -.1, .2)
        for i in range(4): s.at('rim', b * 4 + i, block(1.5 if i % 2 else 1.1), .07, .4 if i % 2 else -.4, .35)
        if b % 4 == 3: s.at('snare', b * 4 + 3.5, snare(), .05, .2, .4)
        if b % 8 == 6: s.at('call', b * 4, strings(name('Db4'), 2.2, True), .10, 0, .5)
    A = 'G4:.5 -:.5 Bb4:.5 -:.5 D5:.33 Db5:.34 C5:.33 Bb4:.5 -:.5 | C5:.5 -:1.5 A4:.5 -:1.5 | F4:.5 -:.5 A4:.5 -:.5 C5:.33 B4:.34 Bb4:.33 A4:.5 -:.5 | G#4:.5 -:1.5 E4:.5 -:1.5 | '; B_ = 'Eb4:.5 -:.5 G4:.5 -:.5 Bb4:1 A4:.5 G4:.5 | F#4:.5 -:.5 A4:.5 -:.5 D5:2 | Bb4:.5 -:.5 G4:.5 -:.5 E4:.5 -:.5 C#4:.5 -:.5 | D4:1 -:3 | '
    s.tune('gtr', pizz, 0, A + B_, .34, .15, .3); s.tune('gtr', pizz, 32, A + B_, .30, .15, .3); s.tune('vibe', lambda m, d: musicbox(m, .9), 32, A + B_, .16, -.35, .5, up=12)
    s.tune('call', lambda m, d: shaku(m, d), 64, 'D5:3 Db5:1 | C5:4 | A4:3 B4:1 | G#4:4 | Bb4:3 C5:1 | A4:2 F#4:2 | G4:2 E4:2 | D4:3 -:1', .20, 0, .6)
    for b in (7, 15, 23): [s.at('bell', b * 4 + 1 + i * .33, chime(name(n), .7), .05, .5 - .4 * i, .5) for i, n in enumerate(('D6', 'F#6', 'A6'))]
    return s, s.m.render(True)
def auction():
    # a sale at a gallop: the organ sells, the brass buys, and the hammer always comes three times
    s = Song(176, 160); R = ['A2', 'A2', 'D3', 'E2', 'F2', 'D3', 'E2', 'E2']; C = ['A3,C4,E4', 'A3,C4,E4', 'A3,D4,F4', 'G#3,B3,E4', 'A3,C4,F4', 'A3,D4,F4', 'G#3,B3,D4', 'G#3,B3,E4']
    for b in range(40):
        r = name(R[b % 8]); quiet = 16 <= b < 20
        for q, n in ((0, r), (2, r + 7 if r + 7 < 55 else r - 5)): s.at('walk', b * 4 + q, bass(n, .4), .40)
        if not quiet:
            for q in (1, 3): stab(s, b * 4 + q, C[b % 8], .13, .12); s.at('snare', b * 4 + q, snare(), .14, .1, .2)
            for q in range(8): s.at('ride', b * 4 + q / 2, shime(), .05 if q % 2 else .09, .45)
            for q in (0, 2): s.at('kick', b * 4 + q, taiko(1.2, .45), .42, 0, .1)
        if b % 8 == 7:
            for i in range(3): s.at('rim', b * 4 + i, block(.6), .55, 0, .5); s.at('taiko', b * 4 + i, taiko(1.5, .4), .5, 0, .35)
    A = 'E5:.5 F5:.5 E5:.5 D#5:.5 E5:1 C5:1 | A4:.5 B4:.5 C5:.5 D5:.5 E5:2 | F5:.5 G5:.5 F5:.5 E5:.5 D5:1 A5:1 | G#5:1 E5:1 B4:2 | C5:.5 D5:.5 C5:.5 B4:.5 A4:1 F5:1 | E5:.5 F5:.5 E5:.5 D5:.5 D5:1 A4:1 | B4:.5 C5:.5 D5:.5 E5:.5 F5:.5 D5:.5 B4:.5 G#4:.5 | A4:1 -:3 | '
    H = 'A4:3 E5:1 | C5:3 A4:1 | D5:3 F5:1 | E5:4 | F5:3 C5:1 | A5:2 F5:2 | G#5:2 B4:2 | E5:2 -:2 | '
    s.tune('org', calliope, 0, A, .22, -.1, .25); s.tune('org', calliope, 32, A, .20, -.25, .25); s.tune('gtr', string, 32, A, .22, .3, .2, up=-12)
    # the room holds its breath over one lot
    for i in range(16): s.at('rim', 64 + i, block(1.5 if i % 4 else .8), .2, .3 if i % 2 else -.3, .4)
    s.tune('str', lambda m, d: strings(m, d, True), 64, 'E4:4 | F4:4 | G#4:4 | B4:4', .18, 0, .4); s.at('up', 76, swell(4 * s.b), .22)
    s.tune('lead', lambda m, d: brass(m, d, 1.1), 80, H, .24, -.1, .35); s.tune('org', calliope, 80, A, .12, .4, .25); s.tune('lead', lambda m, d: brass(m, d, 1.2), 112, H, .22, .1, .35); s.tune('str', strings, 112, H, .13, -.3, .4, up=12); s.tune('org', calliope, 112, A, .15, .35, .25, up=12)
    for q in range(144, 160): [s.at('gtr', q + i / 3, shamisen(name(('E5', 'D5', 'B4')[i]), .2), .11, .4 - .4 * i, .2) for i in range(3)]
    return s, s.m.render(True, 1.06)
def cat():
    # the house plays: taiko under a big band, in C minor, and a little bell of his that never stops waving
    s = Song(152, 160); W = ['C2 Eb2 G2 Bb2', 'Ab2 G2 F2 D2', 'C2 G2 C3 Bb2', 'Ab2 F2 G2 B2']; C = ['G4,Bb4,Eb5', 'Ab4,C5,F5', 'G4,C5,Eb5', 'F4,B4,D5']
    kit(s, range(0, 16), .95, (7, 15)); kit(s, range(20, 40), 1.1, (23, 31, 39))
    for b in range(40):
        for i, n in enumerate(W[b % 4].split()): s.at('walk', b * 4 + i, bass(name(n), .36), .36)
        for q, v in ((0, .55), (1.67, .3), (2.67, .4)) if b % 2 == 0 else ((0, .5), (2, .35), (3, .3), (3.67, .4)): s.at('taiko', b * 4 + q, taiko(.8, .8), v * (.55 if 16 <= b < 20 else 1), -.15, .3)
        for q in (0, 2): s.at('bell', b * 4 + q, chime(name('G6' if q else 'C7'), .5), .05, .55 if q else -.55, .4)
        if not 16 <= b < 20: stab(s, b * 4 + .67, C[b % 4], .2, .15); b % 2 and stab(s, b * 4 + 3.67, C[(b + 1) % 4], .3, .17)
    T = 'C5:.67 Eb5:.33 G5:2 F5:.67 Eb5:.33 | F5:1.67 Ab5:.33 C5:2 | G5:.67 Bb5:.33 C6:2 Bb5:.67 G5:.33 | F5:1 D5:1 B4:1 G4:1 | C5:.67 Eb5:.33 G5:1 C6:1 Eb6:1 | D6:.67 C6:.33 Ab5:1 F5:2 | G5:1 Eb5:.67 D5:.33 C5:1 B4:1 | C5:3 -:1 | '
    s.tune('lead', lambda m, d: brass(m, d, 1.15), 0, T, .23, -.1, .3); s.tune('lead', lambda m, d: brass(m, d, 1.15), 32, T, .22, -.1, .3); s.tune('gtr', string, 32, T, .22, .3, .2)
    # he breathes in
    s.tune('str', lambda m, d: strings(m, d, True), 64, 'C4:4 | Db4:4 | Eb4:4 | G4:4', .20, 0, .45); s.at('up', 72, swell(8 * s.b), .28); s.tune('vibe', lambda m, d: musicbox(m, 1.2), 64, 'G5:1 Eb5:1 C5:2 | Ab5:1 F5:1 Db5:2 | G5:1 Eb5:1 C5:1 Eb5:1 | G5:1 B5:1 D6:2', .22, .1, .5)
    s.tune('lead', lambda m, d: brass(m, d, 1.25), 80, T, .24, -.1, .3); s.tune('str', strings, 80, T, .14, .3, .35, up=12); s.tune('lead', lambda m, d: brass(m, d, 1.25), 112, T, .22, -.15, .3); s.tune('call', lambda m, d: shaku(m, d), 112, T, .18, .3, .4); s.tune('org', calliope, 112, T, .12, .45, .25)
    for b in (36, 37, 38, 39):
        for i in range(12): s.at('gtr', b * 4 + i / 3, shamisen(name(('C5', 'G4', 'Eb5', 'D5', 'B4', 'G4')[i % 6]), .22), .10, .4 if i % 2 else -.4, .2)
    for b in (0, 8, 20, 28): s.at('gong', b * 4, gong(.35, 3), .16, 0, .5)
    return s, s.m.render(True, 1.1)
if __name__ == '__main__':
    from build import mp3
    out = sys.argv[1]; PRE = .1; p = int(PRE * SR); J = out + '/loops.json'; L = json.load(open(J))
    for n, f in (('c4-chase', chase), ('c4-city', city), ('c4-sneak', sneak), ('c4-auction', auction), ('c4-cat', cat)):
        if len(sys.argv) > 2 and n not in sys.argv[2:]: continue
        s, y = f(); L[n] = dict(loop=True, loopStart=PRE, loopEnd=round(PRE + y.shape[1] / SR, 6)); y = np.pad(y, ((0, 0), (p, p)), mode='wrap'); mp3(f'{out}/{n}.mp3', y, 96); print(n, round(y.shape[1] / SR, 1), {k: round(float(20 * np.log10(v.std() + 1e-9)), 1) for k, v in s.m.stems.items()})
    json.dump(L, open(J, 'w'), indent=1)
