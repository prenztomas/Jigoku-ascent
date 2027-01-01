"""Assembles the Bridge Bride as she was in life: a white bridal kimono whose hems run red, a red obi, black hair to the waist and a bride's round white hood."""
import bpy, cecilia as CE, tailor, pickle, time, numpy as np, body, head, hair, char as C, clean
from tailor import *
SKIN7, ROSE, HAIR7, WHITE, RED, DEEP, GOLD = map(hexc, ('#fae0d2', '#cf5a68', '#1d1724', '#f4eef0', '#c01f33', '#701226', '#edb443'))
WR = D['upper'] + D['fore']
def open_(c): return (c[:, 1] > 1.47) & (np.hypot(c[:, 0] + .005, c[:, 2]) < .078) | (c[:, 0] > .01) & (np.abs(c[:, 2]) < np.interp(c[:, 1], [1.33, 1.47], [.0, .066]))  # the V at the throat
def kimono(a, W, F, low=(.035, .030), gap=.20):
    K = layer('kimono', a, W, F, lambda c, arm, t: (arm < .5) & (c[:, 1] > .99) & (c[:, 1] < 1.56) & ~open_(c) | (arm >= .5) & (t < .16), .010, WHITE, soft=40, wrinkle=.0012, inside=RED); B = CE.Torso(a, W, F)
    X, w, _ = skirts('underrobe', B, 1.03, low[0], .0, .045, 7, .010, RED, DEEP, off=.012, n=96, m=22); X, w, out = skirts('robe', B, 1.05, low[1], gap, .085, 6, .014, WHITE, RED, off=.024, n=121, m=30, lead=.012, hem=lambda t: .05 * S(.75, .20, np.minimum(t, 2 * np.pi - t))); NN = CE.norms(X, False, out)
    for k in ((0, 5), (116, 121)): CE.trim('robeedge', X, NN, w, (slice(*k), slice(None)), .003, .005, c=RED)
    # collars: red against the skin, white over it, left crossed over right
    for name, off, wd, sh, col in (('undercollar', .004, .0120, .019, WHITE), ('collar', .009, .0150, 0., RED)):
        for s in (-1, 1):  # up the front, over the shoulder, round the back of the neck
            y = np.linspace(1.17, 1.470, 18); z = s * (np.interp(y, [1.17, 1.24, 1.36, 1.470], [-.034, .004, .044, .068]) - sh); p, n = [], []
            for v, u in zip(y, z): h = K.front(v, u) or Sk.front(v, u); p.append(h[0]); n.append(h[1])
            for t in np.linspace(.25, 1, 7): g = t * np.pi / 2; q = np.array([.030 - .098 * np.sin(g), 1.478 + .028 * np.sin(g), s * (.070 - sh * .6) * np.cos(g) ** .8]); p.append(q); n.append(unit(np.array([-.75 * np.sin(g) + .2, .35, s * np.cos(g)])))
            p, n = np.array(p), unit(np.array(n))
            for _ in range(5): p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4; n[1:-1] = (n[:-2] + 2 * n[1:-1] + n[2:]) / 4
            T = unit(np.gradient(p, axis=0)); side = unit(np.cross(T, unit(n))); q_ = p + unit(n) * (off + .003 * (s > 0)); CE.sweep(name, q_, side, wd, .0032, K.weights(p), col, 1); name == 'collar' and [CE.sweep('piping', q_ + side * wd * e + unit(n) * .001, side, .0022, .0034, K.weights(p), GOLD, 4) for e in (-1, 1)]
    # the obi: a stiff red band, a gold cord, the knot that held everything together
    th = np.linspace(0, 2 * np.pi, 96, endpoint=False); O = lambda ys, off: np.stack([B.at(np.full(96, y), th, off) for y in ys], 1); o = np.stack([np.cos(th), 0 * th, np.sin(th)], -1); ow = np.broadcast_to(one(1, ('spine', .7), ('chest', .15), ('hips', .15))[0], (96, 8, len(C.NAMES))); ys = np.linspace(1.035, 1.185, 8); mid = np.linalg.norm(B.at(np.full(96, 1.13), th, 0.) - [0, 1.13, 0], axis=1)
    X = np.stack([(lambda q: q)(B.at(np.full(96, y), th, .024)) for y in ys], 1); r = np.linalg.norm((X - [0, 0, 0]) * [1, 0, 1], axis=-1); r = .35 * r + .65 * r.max(1, keepdims=True); X = np.stack([r * np.cos(th)[:, None], X[..., 1], r * np.sin(th)[:, None]], -1); oo = np.broadcast_to(o[:, None], X.shape); CE.sheet('obi', X, True, oo, ow, RED, 1, .008); NN = CE.norms(X, True, oo)
    for i in ((0, 2), (6, 8)): CE.trim('obiedge', X, NN, ow, (slice(None), slice(*i)), .003, .004, True)
    cord = X[:, 4] + o * .008; CE.sweep('cord', np.r_[cord, cord[:1]], [0, 1, 0], .0065, .006, ow[0, :1], GOLD); f = cord[0] + [.006, 0, 0]; W1 = ow[0, :1]; b, g = ball(2); part('pearl', b * [.013, .019, .019] + f + [.008, 0, 0], g, np.repeat(W1, len(b), 0), GOLD, 4)
    for s in (-1, 1):  # a flat bow in front, small, and its two long ends
        q = np.linspace(0, 2 * np.pi, 21); L = f + np.c_[.012 + .010 * np.sin(q / 2), .026 * np.sin(q) * np.sin(q / 2) ** 2 + .012 * np.sin(q / 2), s * .078 * np.sin(q / 2) ** 1.5]; CE.sweep('bow', L, [1, 0, 0], .0085, .0045, W1, RED, 1); t = np.linspace(0, 1, 16); E = f + np.c_[.010 + .030 * np.sin(t * 1.6) + .035 * t, -.34 * t, s * (.012 + .040 * t + .010 * np.sin(t * 7))]; CE.sweep('bowend', E, [0, 0, 1], .0075 + .004 * t, .003, hang(E[None])[0], RED, 1); b2 = b * [.008, .012, .008] + E[-1]; part('pearl', b2, g, np.repeat(hang(E[-1][None, None])[0], len(b), 0), GOLD, 4)
    # a scarf of tied-dyed silk tucked in over the obi, a bride's mirror case with its tassel, and the red thread round her wrist
    for i, (y, o_, r_) in enumerate(((1.192, .020, .0105), (1.203, .012, .0085))): p = B.at(y + .003 * np.sin(th * 9 + i), th, o_ + .004 * np.sin(th * 7 + 2 * i)); CE.sweep('scarf', np.r_[p, p[:1]], [0, 1, 0], r_ * (1 + .25 * np.sin(np.r_[th, th[:1]] * 13 + i)), .012, ow[0, :1], hexc('#e8848e') if i else hexc('#f0b4b4'), 1)
    c_ = K.front(1.232, -.062)[0] + [.008, 0, 0]; V, G = N.box(c_, [.007, 0, 0], [0, .034, .006], [0, -.005, .026], .2); part('case', V, G, np.repeat(K.weights(c_[None]), len(V), 0), RED, 1); [CE.sweep('caseedge', np.array([c_ + [.008, y, z] for z in (-.026, .026)]), [0, 1, 0], .0024, .002, K.weights(c_[None]), GOLD, 4) for y in (.012, .029)]
    for i in range(7): q = np.linspace(0, 1, 7); z = -.040 - .003 * i; CE.sweep('tassel', np.c_[c_[0] + .004 + .022 * np.sin(q * 1.5), 1.226 - .115 * q, z + .004 * (i - 3) * q], [0, 0, 1], .0018, .0018, ow[0, :1], RED if i % 3 else GOLD, 4)
    # the great drum bow behind
    k = np.array([X[48, 4, 0] - .035, 1.115, 0]); V, G = N.box(k, [.040, 0, 0], [0, .085, 0], [0, 0, .105], .30); part('drum', V, G, np.repeat(ow[0, :1], len(V), 0), RED, 1); [CE.sweep('drumedge', np.array([k + [-.041, y, z] for z in np.linspace(-.100, .100, 9)]), [0, 1, 0], .0045, .003, ow[0, :1], GOLD) for y in (-.052, .052)]; V, G = N.box(k + [-.018, -.115, 0], [.012, 0, 0], [0, .060, 0], [0, 0, .062], .3); part('drum', V, G, np.repeat(one(1, ('hips', .6), ('kB1', .4)), len(V), 0), DEEP, 1); return K, B
def sleeves(a, W, F, k_=1.):
    """long swinging sleeves, square at the bottom, white outside and red within"""
    X_ = np.array([1., 0, 0])
    for s, S_ in ((-1, 'L'), (1, 'R')):
        d = np.array([0, -Q, s * Q]); e2 = np.array([0, -Q, -s * Q]); sh = np.array([0, D['shoulderY'], s * D['shoulderW']]); n = 60; ph = np.linspace(0, 2 * np.pi, n, endpoint=False); low = np.clip(.5 + .5 * np.sin(ph) * 1.25, 0, 1)[:, None]
        for name, u1, grow, drop, col, ins, seed in (('undersleeve', .512, -.020, .280, RED, DEEP, 1), ('sleeve', .500, 0., .310, WHITE, RED, 0)):
            m = 22; u = np.linspace(0, 1, m); t = .060 + (u1 - .060) * u[None] * np.ones((n, 1)); R = np.interp(u, [0, .15, .4, 1], [.058, .068, .072, .076]) + grow; H = drop * k_ * S(.18, .42, u); wv = np.sin(ph * 3 + s + seed)[:, None] * .006 * S(.2, 1, u)[None]; r = R[None] + wv; deep = low ** .9 * H[None]
            X = sh + d * t[..., None] + X_ * (np.cos(ph)[:, None] * r * (1 - .45 * S(.2, .6, u)[None] * low))[..., None] + e2 * (np.sin(ph)[:, None] * r + deep)[..., None]; out = np.broadcast_to(X_ * np.cos(ph)[:, None, None] + e2 * np.sin(ph)[:, None, None], X.shape); k, q = S(.21, .33, t), S(.0, .05, t); w = (1 - k)[..., None] * (one(1, ('up' + S_, 1))[0] * q[..., None] + one(1, ('chest', 1))[0] * (1 - q)[..., None]) + k[..., None] * one(1, ('fo' + S_, 1))[0]; CE.sheet(name, X, True, out, w, col, t=.005, ao=1 - .35 * np.clip(-wv / .006 - .3, 0, 1), inside=ins); P[-1]['g'][:] = 1
def headdress():
    """the round white hood of a bride, gold pins, and red strings that swing beside her face"""
    hd = one(1, ('head', 1)); f = np.radians(np.linspace(-128, 128, 45)); q = np.linspace(0, 1, 12); X = []  # f runs round the face from one shoulder over the top to the other, q from the rim to the back of the head
    for g in f:
        up = np.cos(g); side = np.sin(g); rz = .148 + .012 * np.sin(q * np.pi); ry = np.where(up > 0, .152, .165); shut = np.sqrt(np.clip(1 - np.clip((q - .30) / .70, 0, 1) ** 2.2, 0, 1)); roll = .010 * np.exp(-(q / .06) ** 2); x = .098 - .020 * np.abs(side) - .030 * (up < 0) * up ** 2 - .275 * q ** 1.05; X.append(np.stack([x, 1.700 + up * (ry + roll) * (.10 + .90 * shut) + .012 * np.sin(q * np.pi), side * (rz + roll) * (.10 + .90 * shut)], -1))
    X = np.array(X); O = X - [-.03, 1.70, 0]; w = np.broadcast_to(hd[0], (45, 12, len(C.NAMES))); CE.sheet('hood', X, False, O, w, WHITE, 1, .007, inside=RED); NN = CE.norms(X, False, O); CE.sweep('hoodedge', X[:, 0], O[:, 0], .0095, .0110, hd, WHITE, 1); CE.sweep('hoodgold', X[:, 1] + unit(O[:, 1]) * .006, O[:, 1], .0022, .0030, hd, GOLD, 4); CE.sweep('hoodgold', X[:, 0] * [1, 1, 1] - unit(O[:, 0]) * .0125 + [.001, 0, 0], O[:, 0], .0022, .0030, hd, GOLD, 4)
    for s in (-1, 1):
        p, n = hair.on(s * 58, 30, .034)
        for i in range(6): g = i * np.pi / 3; u = unit(np.cross([0, 1, 0], n)); v = np.cross(n, u); M = np.stack([u * np.cos(g) + v * np.sin(g), -u * np.sin(g) + v * np.cos(g), n], 1); CE.plate('flower', [(.004, 0), (.014, -.010), (.026, -.008), (.030, 0), (.026, .008), (.014, .010)], .0035, M, p, hd, RED)
        b, g = ball(1); part('pearl', b * .0085 + p + n * .005, g, np.repeat(hd, len(b), 0), GOLD, 4)
        for i in range(3):  # strings of beads
            o = p + np.array([.012 - .012 * i, -.020, s * .004]); l = .120 - .018 * i; CE.sweep('string', np.array([o + [0, -l * t, s * .004 * np.sin(t * 3)] for t in np.linspace(0, 1, 6)]), [1, 0, 0], .0016, .0016, hd, RED); [part('pearl', b * (.0052 if j % 2 else .0066) + o + [0, -l * (j + 1) / 5, 0], g, np.repeat(hd, len(b), 0), GOLD if j % 2 else RED, 4) for j in range(5)]
        q = np.linspace(0, 1, 5); CE.sweep('pin', p + np.outer(q, [-.045, .055, s * .030]), n, .0026, .0026, hd, GOLD)
def flat():
    for p in P:
        n = p['name']; c = p['c']; k = len(c)
        if n.startswith('head'): lip = (c[:, 0] - c[:, 1] > .29) & (c[:, 0] > .5); dark = c[:, 0] < .5; p['c'] = np.where(lip[:, None], ROSE, SKIN7); p['c'][dark] = ROSE * .45
        elif n in ('skin', 'skin2'): p['c'] = np.repeat(SKIN7[None], k, 0)
        elif n.startswith('helper'): p['c'] = np.repeat((ROSE if 'tongue' in n else WHITE)[None], k, 0)
        elif p['part'] == 2: p['c'] = np.repeat(HAIR7[None], k, 0)
def plan(name, ps):
    r = dict(robe=.42, underrobe=.3, sleeve=.40, undersleeve=.28, kimono=.35, obi=.4, obiedge=1., scarf=.7, case=.9, tassel=.8, hood=.8, hoodline=.6, pearl=.4, drum=.5, robeedge=.5).get(name); base = CE.plan(name, ps); return (base[0] if r is None else r), base[1], name in ('head', 'headopen', 'skin', 'skin2') or name.startswith('helper') and 'tongue' not in name, base[3]
if __name__ == '__main__':
    t = time.time(); a, W, F = CE.skin(); CE.soften(); Sk = Skin(a, F, W); K, B = kimono(a, W, F); sleeves(a, W, F); CE.RIPPLE = .25; loose = CE.path; CE.path = lambda az, el, l, w, out, fall, wave, seg=22, end=0., seed=0, front=False: loose(az, el, l * .96, w * 1.1, out * .7, (fall[0] * .7, fall[1] * .25), wave * .18, seg, end * .12, seed, front); CE.hairs(a, W, F); headdress(); print('built', time.time() - t); C.bake()
    for p in P:
        if p['name'] in ('kimono', 'robe', 'sleeve', 'collar', 'hood'): p['ao'] = np.maximum(p['ao'], .56)
    undress(lambda c, u: (np.abs(c[:, 2]) > .19) & (u > .34) | (c[:, 1] > 1.24) & (np.abs(c[:, 2]) < .13)); flat(); clean.recipe(P, plan, [SKIN7, ROSE, ROSE * .45, HAIR7, WHITE, RED, DEEP, GOLD, hexc('#e8848e'), hexc('#f0b4b4')], ('head', 'headopen', 'lock', 'scalp')); C.write('hashi', f'{C.here}/../../src/view/models/hashi.ts'); print('done', time.time() - t)
