"""Assembles the gang. python gang.py ito | kaimaren [clay]
Ito: a slim suit in ink blue, a shirt open at the neck, a loose tie, a quiff with one coloured streak. One model for both twins: the game swaps Ren's violet for Rin's pink. Kaimaren: a cropped black jacket hanging open over a wrapped belly, wide trousers, a pompadour and dark glasses."""
import sys, bpy, gang_shape, time, numpy as np, body, head, hair, char as C
from gang_shape import WHO
from tailor import *
import clean
ITO = WHO == 'ito'; pick = lambda *a: a[0] if ITO else a[1]
C.SKIN, C.LIPS, C.MOUTH, C.TEETH = hexc(pick('#f0cdb8', '#dba884')), pick('#c98082', '#a86654'), -.001, 0.
SKIN7, ROSE, HAIR7 = map(hexc, pick(('#f5d8c8', '#c07478', '#1a1526'), ('#dca582', '#a8685a', '#17131a')))
COAT, TROU, LINE, SHIRT, GOLD, BLACK = map(hexc, pick(('#2a2848', '#232140', '#8c74f0', '#e9e4ee', '#d8a43c', '#17151f'), ('#201e2a', '#2a2733', '#b3202f', '#e6dccb', '#d8a43c', '#131119')))
WR = D['upper'] + D['fore']; hd = one(1, ('head', 1)); rng = np.random.default_rng(pick(6, 9)); j = lambda k: rng.uniform(-k, k)
def bare():
    """the shared body leaves out what trousers and bandages hide. Nothing hides it here"""
    from scipy.spatial import cKDTree
    cen = a[F].mean(1); had = np.concatenate([p['V'][p['F']].mean(1) for p in P if p['name'] in ('skin', 'head')]); V, G, w = compact(a, F[(cKDTree(had).query(cen)[0] > 1e-4) & (cen[:, 1] < 1.45) & (cen[:, 1] > .95)], W); part('skin', V, G, w, C.SKIN, 0)
def one_skin():
    q = [p for p in P if p['name'] == 'skin']; k = q[0]; o = np.cumsum([0] + [len(p['V']) for p in q]); k['F'] = np.concatenate([p['F'] + i for p, i in zip(q, o)])
    for x in ('V', 'N', 'W', 'c', 'e', 'g', 'ao', 'uv', 'xa', 'xb', 'xc'): k[x] = np.concatenate([p[x] for p in q])
    P[:] = [p for p in P if p['name'] != 'skin' or p is k]
def shoes(c, sole):
    N.BOOT, N.SOLE = c, sole; k = len(P); N.boots(a); P[k:] = [p for p in P[k:] if p['name'].startswith('boot') and p['name'] != 'bootstrap']; [p.update(g=0 * p['g'], uv=np.ones_like(p['uv'])) for p in P[k:]]
def lapel(K, edge, y0, y1, wide, c, out=.007):
    """turned back along the opening, widest a hand under the collarbone"""
    y = np.linspace(y1, y0, 16); q = np.linspace(0, 1, 6)
    for s in (-1, 1):
        X = []
        for v in y:
            w = wide * np.sin(np.pi * np.clip((v - y0) / (y1 - y0) * .80 + .04, 0, 1)) ** .7 + .004; X.append([(K.front(v, s * (edge(v) + w * u)) or (np.array([.02, v, s * (edge(v) + w * u)]), 0))[0] + [out + .006 * np.sin(np.pi * u), 0, 0] for u in q])
        X = np.array(X); o = np.zeros_like(X); o[..., 0] = 1; CE.sheet('lapel', X, False, o, K.weights(X.reshape(-1, 3)).reshape(16, 6, -1), c, 1, .004)
def standup(K, c, h, r=.016, gap=.5):
    """a collar round the back of the neck, open in front"""
    an = np.linspace(gap, 2 * np.pi - gap, 48); x = .5 + .5 * np.cos(an); y = 1.500 - .012 * x; R = np.clip(N.around(a, F, an, y + .03), .05, .082); w = one(1, ('neck', .45), ('chest', .55))[0]; X = np.stack([np.stack([.004 + (R + o) * np.cos(an), y + v * (1 - .35 * x ** 2), (R + o) * np.sin(an)], -1) for v, o in ((-.012, r + .010), (h * .5, r), (h, r + .004), (h * .7, r + .013), (h * .15, r + .022))], 1); CE.sheet('collar', X, False, np.stack([np.cos(an), 0 * an, np.sin(an)], -1)[:, None] * np.ones((1, 5, 1)), np.broadcast_to(w, (48, 5, len(w))), c, 1, .003)
def waist(B, y, h, c, off, name='strap', pt=1):
    w = one(1, ('hips', .8), ('spine', .2)); th = np.linspace(0, 2 * np.pi, 64, endpoint=False); X = np.stack([B.at(y + v, th, off + o) for v, o in ((-h, -.004), (-h * .8, .002), (h * .8, .002), (h, -.004))], 1); out = np.stack([np.cos(th), 0 * th, np.sin(th)], -1)[:, None] * np.ones((1, 4, 1)); CE.sheet(name, X, True, out, np.broadcast_to(w[0], (64, 4, len(C.NAMES))), c, pt, .006); return w
def ito():
    Sh = layer('shirt', a, W, F, lambda c, arm, t: (arm < .4) & (np.abs(c[:, 2]) < .098) & (c[:, 0] > -.02) & (c[:, 1] > .985) & (c[:, 1] < 1.525) & ~((c[:, 0] > .0) & (c[:, 1] > 1.435) & (np.abs(c[:, 2]) < (c[:, 1] - 1.435) * .62)) & ~((c[:, 1] > 1.480) & (np.hypot(c[:, 0] - .004, c[:, 2]) < .070)), .008, SHIRT, soft=12); standup(Sh, SHIRT, .034, .017, .42)
    op = lambda y: np.interp(y, [.98, 1.13, 1.20, 1.44, 1.50], [.030, .010, .022, .082, .080])
    K = layer('coat', a, W, F, lambda c, arm, t: (arm < .5) & (c[:, 1] > .985) & (c[:, 1] < 1.545) & ~((c[:, 1] > 1.480) & (np.hypot(c[:, 0] - .004, c[:, 2]) < .082)) & ~((c[:, 0] > -.01) & (np.abs(c[:, 2]) < op(c[:, 1]))) | (arm >= .5) & (t < WR - .012), .016, COAT, soft=16, inside=LINE); B = CE.Torso(a, W, F)
    X, w, out = skirts('skirts', B, 1.045, .800, .16, .040, 4, .006, COAT, LINE, off=.026, hem=lambda t: .012 * np.cos(t), m=12, n=81); lapel(K, op, 1.17, 1.485, .052, COAT * 1.25); [K.braid('piping', [(y, s * (op(y) + .003)) for y in np.linspace(1.475, 1.01, 22)], .0028, LINE, .004) for s in (-1, 1)]
    K.button(1.125, .012, .0085, LINE); K.button(1.065, .016, .0085, LINE)
    # the tie, pulled loose
    n = 16; t = np.linspace(0, 1, n); y = 1.452 - .30 * t; z = .006 * np.sin(t * 4); h = [Sh.front(v, u) for v, u in zip(y, z)]; p = np.array([np.array([q[0][0] + .010 + .004 * np.sin(i * .8), v, u]) for i, (q, v, u) in enumerate(zip(h, y, z))]); [p.__setitem__((slice(1, -1), 0), (p[:-2, 0] + 2 * p[1:-1, 0] + p[2:, 0]) / 4) for _ in range(6)]; CE.sweep('tie', p, [0, 0, 1], np.interp(t, [0, .85, 1], [.011, .022, .002]), .0035, Sh.weights(p), LINE, 1)
    V, G = N.box(p[0] + [.004, .004, 0], [.009, 0, 0], [0, .015, 0], [0, 0, .015], .35, .75); part('tie', V, G, np.repeat(Sh.weights(p[:1]), len(V), 0), LINE, 1); [CE.sweep('tieband', np.array([p[0] + [.002, .006, s * .008], [.060, 1.490, s * .046], [.030, 1.512, s * .066]]), [0, 1, 0], .007, .003, one(1, ('chest', .6), ('neck', .4)), LINE, 1) for s in (-1, 1)]
    # a folded silk in the pocket, a chain from the belt, cuffs with a coloured edge
    q = K.front(1.335, -.085)[0]; [CE.plate('silk', [(-.014, 0), (.014, 0), (.004 * i, .030)], .003, np.stack([[0, 0, -1], [0, 1, 0], [1, 0, 0]], 1), q + [.003 + .002 * i, -.004, .007 * i], K.weights(q[None]), LINE) for i in (-1, 0, 1)]
    for l in (.075, .105): u = np.linspace(0, 1, 13); A_, B_ = B.at(1.005, .55, .052), B.at(1.000, 1.45, .056); g = A_ + (B_ - A_) * u[:, None] - np.outer(np.sin(np.pi * u) * l, [0, 1, 0]) + np.outer(np.sin(np.pi * u) * .035, [.7, 0, .7]); CE.sweep('chain', g, [0, 1, 0], .0030, .0030, one(1, ('hips', 1)), GOLD, 4)
    cuff('shirtcuff', WR - .020, WR + .006, .0385, .0395, SHIRT); cuff('cuffline', WR - .034, WR - .024, .0465, .0470, LINE, 1); trousers(a, W, F, TROU); shoes(BLACK, BLACK * 1.8)
    return lambda c, t: (t > WR - .06) & (np.abs(c[:, 2]) > .19) | (c[:, 1] > 1.42) & (np.abs(c[:, 2]) < .12)
def kaimaren():
    bare(); op = lambda y: np.interp(y, [1.10, 1.30, 1.46, 1.56], [.135, .118, .085, .070])
    layer('sarashi', a, W, F, lambda c, arm, t: (arm < .3) & (c[:, 1] > .985) & (c[:, 1] < 1.215), .012, SHIRT, soft=9, wrinkle=.0015); P[-1]['part'] = 3
    K = layer('coat', a, W, F, lambda c, arm, t: (arm < .5) & (c[:, 1] > 1.105) & (c[:, 1] < 1.545) & ~((c[:, 1] > 1.480) & (np.hypot(c[:, 0] - .004, c[:, 2]) < .086)) & ~((c[:, 0] > -.01) & (np.abs(c[:, 2]) < op(c[:, 1]))) | (arm >= .5) & (t < WR - .085), .020, COAT, soft=16, inside=LINE); B = CE.Torso(a, W, F)
    for s in (-1, 1):
        K.braid('piping', [(y, s * (op(y) + .021)) for y in np.linspace(1.470, 1.125, 18)], .0085, LINE, .005, pt=1); [K.button(v, s * (op(v) + .046), .0095, GOLD) for v in np.linspace(1.385, 1.225, 3)]
    standup(K, COAT, .046, .018, .85); cuff('cuffline', WR - .118, WR - .092, .0560, .0575, LINE, 1); K.braid('back', [(1.31 + .060 * np.sin(x), .060 * np.cos(x)) for x in np.linspace(0, 2 * np.pi, 29)], .0060, LINE, .005, back=True, pt=1)
    [K.braid('back', [(1.31 + y, z) for z in np.linspace(-.052, .052, 7)], .0075, LINE, .005, back=True, pt=1) for y in (-.019, .019)]
    trousers(a, W, F, TROU); w = waist(B, 1.010, .030, BLACK, .027); V, G = N.box(B.at(1.010, 0., .035), [.006, 0, 0], [0, .030, 0], [0, 0, .036], .3); part('buckle', V, G, np.repeat(w, len(V), 0), GOLD, 4)
    t = np.linspace(0, 2 * np.pi, 41); k = .5 + .5 * np.cos(t); c_ = np.array([(lambda y, z, h: (h[0] + h[1] * .004) if h else np.array([.07 * np.cos(x), y, z]))(1.505 - .115 * q ** 1.4, (.074 + .012 * np.sin(q * np.pi)) * np.sin(x), SK.front(1.505 - .115 * q ** 1.4, (.074 + .012 * np.sin(q * np.pi)) * np.sin(x), back=np.cos(x) < 0)) for x, q in zip(t, k)]); CE.sweep('chain', c_, [0, 1, 0], .0038, .0038, one(1, ('chest', 1)), GOLD, 4)
    cuff('wrap', WR - .070, WR - .006, .0390, .0370, SHIRT, 3); shoes(BLACK, SHIRT * .8)
    return lambda c, t: (t > WR - .16) & (np.abs(c[:, 2]) > .19) | (c[:, 1] > 1.14) & (np.abs(c[:, 2]) < .17)
def scalp():
    hair.C, hair.R = np.array([.050, 1.7085, 0]), np.array([.1095, .0920, .0795]); cp = W[:, BI['head']][F].min(1) > .6; cen = a[F].mean(1); az = np.degrees(np.arctan2(np.abs(cen[:, 2]), cen[:, 0] - .05)); line = np.interp(az, [0, 25, 50, 68, 80, 95, 112, 135, 180], [1.757, 1.755, 1.744, 1.720, 1.690, 1.695, 1.675, 1.630, 1.612]); n0 = vnorm(a, F); V, G, n = compact(a, F[cp & (cen[:, 1] > line) & (np.abs(cen[:, 2]) < .0805)], n0); part('scalp', V + n * .0035, G, np.repeat(hd, len(V), 0), HAIR7, 2, uv=np.zeros((len(V), 2)), g=.3)
def lay(L):
    for V, G, uv, c in L: n = vnorm(V, G); part('lock', V, G, np.repeat(hd, len(V), 0), c, 2, N=unit(n * .6 + unit(V - hair.C) * .4), uv=uv, g=1.)
def sides(L, l, w, step=20):
    """short at the sides and the nape, combed back"""
    for el, lo, k in ((30, 58, 1.), (14, 76, .95), (-2, 96, .85), (-14, 122, .7)):
        for q in np.arange(lo, 181, step): 
            for s in ((-1, 1) if q < 175 else (1,)): z = s * np.sin(np.radians(q)); _, n = hair.on(s * q, el); L.append((*hair.lock(s * q + j(3), el + j(2), l * k * (1 + j(.1)), w, n * .4 + [-.8, .05, 0], [-1., -.75, -z * .5], bend=1.3, twist=j(.15), wave=.03, seg=7), HAIR7))
def quiff():
    scalp(); L = []; sides(L, .115, .027, 24)
    for row, (el, l, up) in enumerate(((36, .165, .8), (50, .17, .55), (66, .16, .3), (84, .15, .1))):
        for q in np.linspace(-54, 54, 7) * (1 + .1 * row): _, n = hair.on(q, el); z = np.sin(np.radians(q)); L.append((*hair.lock(q + j(3), el + j(2), l * (1 + j(.1)) * (1 - .25 * abs(q) / 60), .026, np.array([.34 - .1 * row, .85, z * .5 + .1]), [-1.0, .30 * up - .25, z * .35 + .25], bend=1.1, twist=j(.2), wave=.05, seg=9), LINE if row < 2 and 8 < q < 30 else HAIR7))
    for q, l in ((-24, .080), (-38, .100), (44, .092)): _, n = hair.on(q, 36); L.append((*hair.lock(q, 38, l, .0085, n * .9 + [.2, .1, 0], [.12, -1, np.sign(q) * .25], bend=1.8, thick=.35, wave=.05, seg=8), LINE if q > 0 else HAIR7))  # and the bits that got away
    lay(L); b, g = ball(1); e = np.array([.044, 1.650, -.080]); part('ring', b * .0050 + e, g, np.repeat(hd, len(b), 0), GOLD, 4)
def pompadour():
    """a loaf of hair over the forehead that takes an hour every morning"""
    scalp(); L = []; sides(L, .125, .030, 24)
    for row, (r, k) in enumerate(((.052, 1.), (.036, .8), (.020, .6))):
        for q in np.linspace(-1, 1, 7): z = q * .058; o = np.array([.128 - .030 * q * q, 1.792 - .012 * abs(q), z]); t = np.linspace(-2.2, 2.6, 13); X = np.stack([o[0] + r * 1.18 * np.cos(t + .3) * (1 - .15 * q * q), o[1] + r * .86 * np.sin(t + .3), 0 * t + z * (1 + .10 * np.cos(t))], -1); L.append((*hair.strip(X, .0150, .5, 0., 6.), HAIR7))
    for q in np.linspace(-62, 62, 7): z = np.sin(np.radians(q)); p = np.array([[.150 - .06 * abs(q) / 62, 1.822 - .020 * abs(q) / 62, z * .055], [.085, 1.836 - .018 * abs(q) / 62, z * .070], [.010, 1.812, z * .080], [-.050, 1.762, z * .080], [-.075, 1.700, z * .068]]); L.append((*hair.strip(CE.spline(p, 12), .0300, .45, 0., 4.), HAIR7))
    lay(L)
def glasses():
    """thin gold wire and black glass"""
    f = Skin(a, F[W[:, BI['head']][F].min(1) > .6], W); x0 = f.front(1.690, 0)[0][0] + .002
    for s in (-1, 1):
        t = np.linspace(0, 2 * np.pi, 25); y, z = 1.6875 + .0165 * np.sin(t) - .0035 * np.cos(t) * (np.sin(t) < 0), s * (.0325 + .0245 * np.cos(t)); x = x0 + .004 - 4.2 * np.abs(z) ** 2 * 1.1; X = np.c_[x, y, z]; c = X[:-1].mean(0) + [.002, 0, 0]; V = np.r_[X[:-1], [c], X[:-1] - [.0025, 0, 0], [c - [.0025, 0, 0]]]; n = 24; G = np.array([[i, (i + 1) % n, n] for i in range(n)] + [[n + 1 + (i + 1) % n, n + 1 + i, 2 * n + 1] for i in range(n)]); G = N.fix(V, G, np.r_[np.tile([1., 0, 0], (n + 1, 1)), np.tile([-1., 0, 0], (n + 1, 1))]); part('glass', V, G, np.repeat(hd, len(V), 0), BLACK, 4); CE.sweep('frame', X, [1, 0, 0], .0016, .0016, hd, GOLD, 4)
        e = X[0] if s > 0 else X[0]; CE.sweep('frame', np.array([e, [e[0] - .020, 1.692, s * .0735], [.050, 1.690, s * .0800], [.030, 1.684, s * .0800]]), [0, 1, 0], .0018, .0018, hd, GOLD, 4)
    CE.sweep('frame', np.array([[x0 + .003, 1.692, -.009], [x0 + .006, 1.694, 0], [x0 + .003, 1.692, .009]]), [0, 1, 0], .0016, .0016, hd, GOLD, 4)
def flat():
    C.seven(SKIN7, hexc('#2c0a10'), ROSE, .22)
    for p in P:
        n = p['name']; k = len(p['c'])
        if 'teeth' in n or n == 'sarashi': p['c'] = np.repeat(SHIRT[None], k, 0)
        elif n == 'skin': p['c'] = np.repeat(SKIN7[None], k, 0)
        elif n.startswith('boot'): p['c'] = np.repeat(BLACK[None], k, 0)
def plan(name, ps):
    r, m, mir, deg = C.plan(name, ps); r = dict(coat=pick(.42, .34), skirts=.45, shirt=.3, skin=pick(.5, .42), trousers=pick(.35, .28), bootL=.3, bootR=.3, lock=pick(.8, .6), sarashi=.3, glass=1., collar=1., lapel=1., frame=.8, tie=.8).get(name, (r * pick(1., .8) if name in ('head', 'headopen') else r) if name in ('head', 'headopen') or name.startswith('helper') else .6); return r, m, name in ('head', 'headopen', 'skin', 'helper-upper-teeth', 'helper-lower-teeth'), 45 if ps[0]['part'] == 4 else 60 if ps[0]['part'] == 1 else deg
if __name__ == '__main__':
    t0 = time.time(); a, W, F = C.skin(); SK = Skin(a, F, W); keep = pick(ito, kaimaren)(); pick(quiff, pompadour)(); ITO or glasses(); P[:] = [p for p in P if p['name'] not in ('wrap-shin', 'wrap-fore')]; print('built', time.time() - t0); C.bake()
    for p in P:
        if p['name'] in ('coat', 'skirts', 'sarashi', 'shirt'): p['ao'] = np.maximum(p['ao'], .5)
    one_skin(); undress(keep); flat(); clean.recipe(P, plan, [SKIN7, ROSE, hexc('#2c0a10'), hexc('#b75450'), HAIR7, COAT, COAT * 1.25, TROU, LINE, SHIRT, SHIRT * .8, GOLD, BLACK, BLACK * 1.8], ('head', 'headopen', 'skin', 'lock', 'scalp')); C.write(WHO, f'{C.here}/../../src/view/models/{WHO}.ts'); print('done', time.time() - t0)
    if 'clay' in sys.argv:
        import clay; clay.reset(); [clay.add(p['name'], p['V'], p['F'].tolist(), tuple(p['c'][0] ** 2.2)) for p in P if p['name'] != 'headopen']; clay.sheet(f'/tmp/w/clay-{WHO}.png', [(-25, 1.02, 2.2), (-155, 1.02, 2.2), (-20, 1.72, .62)], (520, 760))
