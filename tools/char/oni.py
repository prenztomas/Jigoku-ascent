"""Assembles the three hellspawn guards on Goro's frame. python oni.py genba | dobu | hibachi
Genba: red, two horns through a conductor's cap, a sleeveless uniform coat over a bare chest. Dobu: blue, one horn, a belly, a white mane, a paper-seller's vest. Hibachi: orange, she, a headband, a wrapped chest and a cook's apron. All three wear a tiger's hide."""
import sys, bpy, oni_shape, time, numpy as np, body, head, hair, char as C
from oni_shape import WHO
import goro as G
from tailor import *
import clean; clean.MORE = 1.2  # there is a lot of them already
G_, D_, H_ = (WHO == k for k in ('genba', 'dobu', 'hibachi')); pick = lambda *a: a[0] if G_ else a[1] if D_ else a[2]
SKIN7, LIP, HAIR7 = map(hexc, pick(('#b8322a', '#7c1a1c', '#1b151c'), ('#44659f', '#2a4272', '#d9d5cf'), ('#d9812c', '#a24a16', '#8e1d1a')))
COAT, LINE = map(hexc, pick(('#26304c', '#8f1d26'), ('#3a2b3f', '#b98a35'), ('#7d1f22', '#e9dfc8')))
TIGER, GOLD, CREAM, BONE, IRON, HIDE, BLACK = map(hexc, ('#dc8a2c', '#d8a43c', '#e6dcc6', '#d8c49a', '#4a4754', '#5a3a26', '#1d1a24'))
C.SKIN, C.MOUTH, C.TEETH, C.LIPS = hexc('#b9835f'), -.008, .0045, '#94503e'  # painted like a man first, because the shared code finds the mouth by its colour. flat() dyes them
WR = D['upper'] + D['fore']; hd = one(1, ('head', 1)); rng = np.random.default_rng(pick(3, 5, 8)); j = lambda k: rng.uniform(-k, k)
def demon():
    """ears drawn out to a point, wings to the nose, creases that a man's face doesn't have"""
    for p in P:
        if p['name'] not in ('head', 'headopen'): continue
        v = p['V'] = p['V'].copy(); s = np.sign(v[:, 2]); az = np.abs(v[:, 2]); k = S(.070, .084, az) * S(.095, .06, v[:, 0]) * S(1.628, 1.66, v[:, 1]) * S(1.75, 1.72, v[:, 1]); u = np.clip((v[:, 1] - 1.640) / .060, 0, 1) ** 1.4
        v += np.c_[-.026 * u, .034 * u, .030 * u * s] * k[:, None]; g = lambda y, z, ry, rz: np.exp(-((v[:, 1] - y) / ry) ** 2 - ((az - z) / rz) ** 2) * S(.09, .13, v[:, 0])
        v[:, 0] += .006 * g(1.712, .026, .009, .020) - .004 * g(1.704, 0, .010, .006) + .005 * g(1.648, .017, .007, .008) + .004 * g(1.664, .052, .012, .014); v[:, 2] += s * .006 * g(1.647, .017, .007, .009); p['N'] = vnorm(v, p['F'])
def bulk(V):
    """what a hell's guard has and a man hasn't: hands like shovels, forearms and calves to match, and on Dobu a belly he is proud of"""
    V = V.copy(); s = np.sign(V[:, 2]); t = C.arm_t(V); arm = S(.0, .05, t) * (np.abs(V[:, 2]) > .2) * (V[:, 1] > .80) * (np.abs(np.abs(V[:, 2]) - D['shoulderW'] - D['shoulderY'] + V[:, 1]) < .30); d = np.stack([0 * s, 0 * s - Q, s * Q], 1); sh = np.stack([0 * s, 0 * s + D['shoulderY'], s * D['shoulderW']], 1); ax = sh + d * t[:, None]
    k = pick(.16, .20, .06) * S(.24, .36, t) * arm; V = V + (V - ax) * k[:, None]; wr = sh + d * WR; h = S(WR - .03, WR + .01, t) * arm * pick(.30, .34, .16); V = V + (V - wr) * h[:, None]
    if not G_:
        lg = S(.90, .70, V[:, 1]) * (np.abs(V[:, 2]) < .28) * (1 - arm); c = np.stack([0 * s, V[:, 1], s * D['hipW']], 1); V = V + (V - c) * (lg * pick(0, .30, .14) * (1 - .25 * S(.16, .10, V[:, 1])))[:, None]
    if D_: y = np.exp(-((V[:, 1] - 1.105) / .125) ** 2) * (1 - arm) * (np.abs(V[:, 2]) < .30); V[:, 0] += .125 * y * S(-.04, .10, V[:, 0]) * np.clip(1 - (V[:, 2] / .26) ** 2, 0, 1) ** .6; V[:, 2] *= 1 + .16 * y
    return V
def bare():
    """the shared body leaves out what trousers and bandages hide. Nothing hides it here"""
    from scipy.spatial import cKDTree
    cen = a[F].mean(1); had = np.concatenate([p['V'][p['F']].mean(1) for p in P if p['name'] in ('skin', 'head')]); V, Q_, w = compact(a, F[(cKDTree(had).query(cen)[0] > 1e-4) & (cen[:, 1] < 1.45)], W); part('skin', V, Q_, w, C.SKIN, 0)
def cone(name, path, r, col=BONE, ridges=0., m=10, flat=1., W=hd):
    """a horn, a tusk or a claw along a path. ridges: how deep the growth rings are"""
    p = np.asarray(path, float); n = len(p); t = np.linspace(0, 1, n); T = unit(np.gradient(p, axis=0)); a0 = np.array([0, 0, 1.]); s = unit(np.cross(T, a0)); v = np.cross(s, T); a_ = np.linspace(0, 2 * np.pi, m, endpoint=False); R = r * (1 - t ** 1.6 * .96) * (1 + ridges * np.sin(t ** .8 * 46) * S(.85, .5, t))
    X = (p[:, None] + (s[:, None] * np.cos(a_)[None, :, None] * flat + v[:, None] * np.sin(a_)[None, :, None]) * R[:, None, None]).reshape(-1, 3); F = np.array([f for i in range(n - 1) for q in range(m) for f in ([i * m + q, i * m + (q + 1) % m, (i + 1) * m + (q + 1) % m], [i * m + q, (i + 1) * m + (q + 1) % m, (i + 1) * m + q])]); ao = np.repeat(np.clip(.55 + t * 1.2, 0, 1), m)
    part(name, X, N.fix(X, F, X - np.repeat(p, m, 0)), np.repeat(W, len(X), 0), np.repeat(np.asarray(col)[None], n * m, 0), 4, ao=ao, uv=np.c_[np.tile(np.linspace(0, 1, m), n), np.repeat(t, m)])
def curve(*q, n=30): q = np.array(q, float); t = np.linspace(0, len(q) - 1, n); k = np.arange(len(q)); from scipy.interpolate import CubicSpline; return CubicSpline(k, q)(t)
def horns():
    if D_: cone('horn', curve([.085, 1.745, 0], [.142, 1.830, 0], [.160, 1.912, 0], [.128, 1.995, 0]), .035, ridges=.09)
    else:
        for s in (-1, 1): cone('horn', curve(*pick(([.080, 1.752, s * .048], [.122, 1.822, s * .098], [.150, 1.905, s * .112], [.132, 1.990, s * .082]), None, ([.078, 1.752, s * .046], [.080, 1.825, s * .090], [.040, 1.900, s * .112], [.020, 1.985, s * .088]))), pick(.029, 0, .024), ridges=.09)
    for s in (-1, 1):  # tusks up out of the lower jaw
        x, l = .1345, pick(.036, .044, .024); cone('tusk', curve([x - .010, 1.598, s * .0245], [x + .006, 1.606, s * .0265], [x + .009, 1.606 + l * .6, s * .0300], [x + .003, 1.606 + l, s * .0320], n=9), pick(.0070, .0082, .0056), CREAM, m=7)
def mane():
    """rows of heavy locks that overlap from the crown to the nape"""
    hair.C, hair.R = np.array([.050, 1.7085, 0]), np.array([.1115, .0930, .0800]); cp = W[:, BI['head']][F].min(1) > .6; cen = a[F].mean(1); az = np.degrees(np.arctan2(np.abs(cen[:, 2]), cen[:, 0] - .05)); line = np.interp(az, [0, 25, 45, 60, 72, 85, 97, 112, 135, 180], [1.766, 1.762, 1.750, 1.724, 1.690, 1.660, 1.690, 1.672, 1.626, 1.606]); n0 = vnorm(a, F)
    V, Q_, n = compact(a, F[cp & (cen[:, 1] > line) & (np.abs(cen[:, 2]) < .0840)], n0); part('scalp', V + n * .004, Q_, np.repeat(hd, len(V), 0), HAIR7, 2, uv=np.zeros((len(V), 2)), g=.3); L = []; up, l0 = pick(.1, .55, .9), pick(1.15, 1.25, .8)
    rows = ((66, range(-160, 181, 40), .17, .040), (42, range(-172, 181, 26), .20, .042), (24, [q for q in range(-176, 181, 22) if abs(q) > 62], .22, .042), (6, [q for q in range(-176, 181, 22) if abs(q) > 88], .23, .040), (-12, [q for q in range(-170, 181, 24) if abs(q) > 118], .22, .034))
    for el, azs, l, w in rows:
        for q in azs:
            if G_ and el > 50: continue  # that is where the cap goes
            f = abs(q) < 60; _, n = hair.on(q + j(4), el); z = np.sin(np.radians(q)); L.append(hair.lock(q + j(5), el + j(3), l * l0 * (1 + j(.18)) * (.62 if f else 1), w * (1 + j(.12)), n * .95 + [-.25, up, 0], [-.62 if not f else -.9, pick(-1.0, -.75, .55) if not f else up * .8, z * pick(.55, .85, .75)], bend=1.25, twist=j(.3), wave=.09))
    for s in (-1, 1):  # whiskers down the jaw
        if not H_:
            for q, el, l, w in ((60, 14, .115, .018), (68, 4, .125, .020), (78, -4, .130, .021)): _, n = hair.on(s * q, el); L.append(hair.lock(s * q, el, l, w, n * .8 + [.1, -.2, 0], [-.15, -1, s * .32], bend=1.5, thick=.4, wave=.08))
        else: _, n = hair.on(s * 58, 30); L.append(hair.lock(s * 58, 30, .19, .017, n * .9 + [.2, .1, 0], [-.02, -1, s * .12], bend=2., thick=.36, wave=.10)); L.append(hair.lock(s * 70, 22, .16, .015, n * .8 + [0, 0, 0], [-.2, -1, s * .25], bend=1.8, thick=.36, wave=.10))
    for V, Q_, uv in L: n = vnorm(V, Q_); c = unit(V - hair.C); part('lock', V, Q_, np.repeat(hd, len(V), 0), HAIR7, 2, N=unit(n * .6 + c * .4), uv=uv, g=1.)
def hide(B):
    """a tiger's skin round the hips, the edge as it was cut"""
    rag = lambda t: .040 * np.sin(t * 3 + 1) + .020 * np.sin(t * 11) + .012 * np.sin(t * 23)
    X, w, out = skirts('hide', B, 1.045, pick(.66, .60, .66), 0, .085, 6, .016, TIGER, HIDE, off=.034, hem=rag, n=120, m=20, t=.008); NN = CE.norms(X, True, out)
    X, w, out = skirts('hideover', B, 1.050, .80, .9, .075, 5, .012, TIGER, HIDE, off=.050, hem=lambda t: rag(t + 2), n=90, m=14, t=.008)
def strap(B):
    """a hand-wide belt with an iron buckle in the shape of a face"""
    w = one(1, ('hips', .8), ('spine', .2)); th = np.linspace(0, 2 * np.pi, 72, endpoint=False); X = np.stack([B.at(1.035 + y, th, .062 + o) for y, o in ((-.036, -.004), (-.030, .004), (.030, .004), (.036, -.004))], 1); out = np.stack([np.cos(th), 0 * th, np.sin(th)], -1)[:, None] * np.ones((1, 4, 1)); CE.sheet('strap', X, True, out, np.broadcast_to(w[0], (72, 4, len(C.NAMES))), HIDE, 1, .008)
    for y in (-.028, .028): p = B.at(1.035 + y, np.linspace(0, 2 * np.pi, 73), .070); CE.sweep('strapline', p, [0, 1, 0], .0035, .003, w, GOLD, 4)
    o = B.at(1.035, 0., .078); b, g = ball(2); part('buckle', b * [.016, .052, .062] + o, g, np.repeat(w, len(b), 0), GOLD, 4); part('buckle', b * [.012, .034, .044] + o + [.010, 0, 0], g, np.repeat(w, len(b), 0), IRON, 4)
    for t in np.linspace(.42, 2 * np.pi - .42, 14): part('stud', ball(1)[0] * .0105 + B.at(1.035, t, .072), ball(1)[1], np.repeat(w, len(ball(1)[0]), 0), GOLD, 4)
def bracers(col, line):
    cuff('bracer', WR - .150, WR - .012, *pick((.074, .060), (.077, .062), (.066, .053)), col, 4, .006); [cuff('bracerline', WR - x, WR - x + .012, r, r, line, 4, .005) for x, r in ((.158, pick(.0775, .0805, .0695)), (.020, pick(.0635, .0655, .0565)))]
def vest(open_, y1, hem, c=.62):
    """an open, sleeveless coat, with its armholes torn"""
    K = layer('coat', a, W, F, lambda c_, arm, t: (arm < c) & (c_[:, 1] > .985) & (c_[:, 1] < 1.545) & ~((c_[:, 1] > 1.47) & (np.hypot(c_[:, 0] - .004, c_[:, 2]) < .098)) & ~((c_[:, 0] > -.01) & (np.abs(c_[:, 2]) < open_(c_[:, 1]))), .024, COAT, soft=12, inside=LINE, t=.006); B = CE.Torso(a, W, F)
    X, w, out = skirts('skirts', B, 1.05, y1, 1.05, .15, 7, .026, COAT, LINE, off=.052, hem=hem); return K, B, X, w, out
def edge(K, open_, c, w=.009, d=.004):
    """a border down both front edges, laid on the cloth"""
    for s in (-1, 1): K.braid('edge', [(y, s * (open_(y) + .014)) for y in np.linspace(1.455, 1.03, 26)], w, c, .006, d)
def genba():
    op = lambda y: np.interp(y, [.98, 1.15, 1.34, 1.46, 1.56], [.150, .135, .118, .085, .070]); K, B, X, w, out = vest(op, .44, lambda t: .03 * np.cos(t) + .02 * np.sin(t * 5)); NN = CE.norms(X, False, out); CE.trim('hem', X, NN, w, (slice(None), slice(22, 25)), .003, .004); edge(K, op, GOLD)
    for s in (-1, 1): [K.button(v, s * (op(v) + .045), .0150, GOLD) for v in np.linspace(1.405, 1.10, 5)]
    for s, S_ in ((-1, 'L'), (1, 'R')):  # shoulder boards with a fringe
        z = np.linspace(.110, .262, 8); h = [x for x in (K.hit((-.012, 1.8, s * v), (0, -1, 0)) for v in z) if x]; p = np.array([x[0] for x in h]) + [0, .010, 0]; w_ = K.weights(p); CE.sweep('board', p, [1, 0, 0], .046, .007, w_, LINE, 1); [CE.sweep('boardedge', p + [k * .045, .004, 0], [1, 0, 0], .0050, .005, w_, GOLD, 4) for k in (-1, 1)]
        for x in np.linspace(-.055, .035, 10): q = p[-1] + [x, .002 - 1.6 * (x + .01) ** 2, 0]; CE.sweep('fringe', np.array([q, q + [0, -.016, s * .014], q + [0, -.048, s * .022]]), [1, 0, 0], .0044, .0044, w_[-1:], GOLD, 4)
    for r, wd in ((.105, .0070), (.036, .0055)): t = np.linspace(0, 2 * np.pi, 33); K.braid('wheel', [(1.300 + r * np.sin(x), r * np.cos(x)) for x in t], wd, GOLD, .005, back=True)
    for i in range(8): x = i * np.pi / 4; K.braid('wheel', [(1.300 + r * np.sin(x), r * np.cos(x)) for r in np.linspace(.036, .105, 5)], .0046, GOLD, .004, back=True)
    hide(B); strap(B); bracers(IRON, GOLD); k = len(P); trousers(a, W, F, BLACK); G.wide(P[k:], 1.24); N.BOOT, N.SOLE = HIDE, BLACK; k = len(P); N.boots(a); P[k:] = [p for p in P[k:] if p['name'].startswith('boot') and p['name'] != 'bootstrap']; G.wide(P[k:], 1.2); [p.update(g=0 * p['g'], uv=np.ones_like(p['uv'])) for p in P[k:]]
    # the cap, two sizes too small, with holes cut for the horns
    o = np.array([.040, 1.762, 0]); n = 48; th = np.linspace(0, 2 * np.pi, n, endpoint=False); c, s = np.cos(th), np.sin(th); q = np.radians(9); M = np.array([[np.cos(q), -np.sin(q), 0], [np.sin(q), np.cos(q), 0], [0, 0, 1]])
    def lay(name, prof, col, pt=1): X = np.stack([np.stack([rx * c + dx, 0 * c + y + u * c, rz * s], -1) for rx, rz, y, dx, u in prof], 1) @ M.T + o; ou = np.stack([c, 0 * c + .2, s], -1)[:, None] * np.ones((1, len(prof), 1)); V = X.reshape(-1, 3); part(name, V, N.fix(V, grid(n, len(prof), True), ou.reshape(-1, 3)), np.repeat(hd, len(V), 0), col, pt)
    lay('capband', ((.121, .104, -.012, 0, 0), (.125, .108, -.008, 0, 0), (.125, .108, .034, 0, .004), (.121, .104, .036, 0, .004)), BLACK); [lay('capline', ((.125, .108, y, 0, .003), (.129, .112, y + .002, 0, .003), (.129, .112, y + .009, 0, .003), (.125, .108, y + .011, 0, .003)), GOLD, 4) for y in (-.008, .025)]
    lay('capcrown', ((.121, .104, .034, 0, .004), (.139, .122, .050, 0, .008), (.156, .140, .072, 0, .014), (.161, .145, .084, 0, .017), (.155, .139, .095, 0, .018), (.120, .106, .098, 0, .012), (.060, .053, .092, 0, .006), (.001, .001, .090, 0, 0)), COAT); lay('cappipe', ((.159, .143, .080, 0, .016), (.164, .148, .082, 0, .017), (.164, .148, .087, 0, .017), (.159, .143, .089, 0, .017)), LINE)
    t = np.linspace(-1.05, 1.05, 25); q = np.linspace(0, 1, 6); e = np.cos(t / 1.05 * np.pi / 2) ** .6; X = np.stack([np.stack([(.125 + .062 * e * k) * np.cos(t), -.004 - .030 * e * k ** 1.3, (.108 + .030 * e * k) * np.sin(t)], -1) for k in q], 1) @ M.T + o; u = np.zeros_like(X); u[..., 1] = 1; CE.sheet('visor', X, False, u, np.broadcast_to(hd[0], (25, 6, len(C.NAMES))), BLACK, 1, .005); CE.sweep('visoredge', X[:, -1], [0, 1, 0], .0042, .0042, hd, GOLD)
    p = np.array([.130, .016, 0]) @ M.T + o; b, g = ball(1); part('badge', b * [.008, .024, .024] + p, g, np.repeat(hd, len(b), 0), GOLD, 4)
    return lambda c, t: (t > -.012) & (np.abs(c[:, 2]) > .19) | (c[:, 1] > 1.478) | (c[:, 0] > .0) & (c[:, 1] > 1.055) & (np.abs(c[:, 2]) < op(c[:, 1]) + .035)
def feet(c, y): return c[:, 1] < y
def beads(r, lo, n, c, cut):
    """a rosary with beads as big as plums"""
    for x in np.linspace(0, 2 * np.pi, n, endpoint=False):
        k = .5 + .5 * np.cos(x); y = 1.500 - lo * k ** 1.3; z = (.112 + .030 * np.sin(k * np.pi)) * np.sin(x); h = SK.front(y, z, back=np.cos(x) < 0); q = h[0] + h[1] * r * .8 if h else np.array([.10 * np.cos(x), y, z]); b, g = ball(2); part('bead', b * r + q, g, np.repeat(one(1, ('chest', 1)), len(b), 0), c if int(x * n / 6.2832 + .5) % 7 else GOLD, 4)
def dobu():
    op = lambda y: np.interp(y, [.98, 1.15, 1.34, 1.46, 1.56], [.200, .185, .150, .100, .080]); K, B, X, w, out = vest(op, .60, lambda t: .03 * np.sin(t * 4)); edge(K, op, LINE, .020, .005); hide(B); G.RED = CREAM; G.belt(B)
    p, n = K.run([(1.33, z) for z in np.linspace(-.105, .105, 9)], .006, back=True); X = np.stack([K.run([(y, z) for z in np.linspace(-.105, .105, 9)], .006, back=True)[0] for y in np.linspace(1.38, 1.22, 6)], 1); o = np.zeros_like(X); o[..., 0] = -1; CE.sheet('patch', X, False, o, K.weights(X.reshape(-1, 3)).reshape(9, 6, -1), CREAM, 1, .004)
    beads(.021, .150, 26, HIDE, 0); bracers(HIDE, CREAM); [p.update(part=1) for p in P if p['name'] == 'bracer']
    return lambda c, t: (t > -.012) & (np.abs(c[:, 2]) > .19) | (c[:, 1] > 1.478) | (c[:, 0] > .0) & (c[:, 1] > 1.03) & (np.abs(c[:, 2]) < op(c[:, 1]) + .035) | feet(c, .74)
def hibachi():
    op = lambda y: np.interp(y, [.98, 1.15, 1.34, 1.46, 1.56], [.150, .150, .140, .105, .080]); layer('sarashi', a, W, F, lambda c, arm, t: (arm < .3) & (c[:, 1] > 1.185) & (c[:, 1] < 1.405), .013, CREAM, soft=9, wrinkle=.0015); P[-1]['part'] = 3
    K, B, X, w, out = vest(op, .58, lambda t: .03 * np.cos(t * 2)); edge(K, op, LINE, .017, .005); hide(B)
    # the apron: tied over the hide, scorched along the bottom
    th = np.linspace(-.78, .78, 31); q = np.linspace(0, 1, 18); Y = np.stack([1.045 - (.455 + .02 * np.sin(th * 9)) * v for v in q], 1); base = np.stack([np.linalg.norm(B.at(np.maximum(Y[:, i], .89), th, 0) - np.stack([np.interp(np.maximum(Y[:, i], .89), B.y, B.x0), np.maximum(Y[:, i], .89), 0 * th], -1), axis=-1) for i in range(18)], 1); r = base + .100 + .085 * q[None] ** 1.2 + .008 * np.sin(th * 13)[:, None] * q[None]; X = np.stack([np.interp(np.maximum(Y, .89), B.y, B.x0) + r * np.cos(th)[:, None], Y, r * np.sin(th)[:, None]], -1); o = np.stack([np.cos(th), 0 * th, np.sin(th)], -1)[:, None] * np.ones((1, 18, 1)); CE.sheet('apron', X, False, o, hang(X), CREAM, 1, .005); G.RED = hexc('#7d1f22'); G.belt(B)
    n = 40; x = np.linspace(0, 2 * np.pi, n, endpoint=False)  # the headband, twisted, with a knot over one ear
    for k in range(2): f = x * 9 + k * np.pi; p = np.stack([.050 + (.1190 + .006 * np.cos(f)) * np.cos(x), 1.7400 + .010 * np.cos(x) + .008 * np.sin(f), (.0930 + .006 * np.cos(f)) * np.sin(x)], -1); p = np.r_[p, p[:1]]; CE.sweep('band', p, [0, 1, 0], .0115, .0095, hd, CREAM, 1)
    b, g = ball(2); kn = np.array([.088, 1.752, .100]); part('band', b * [.018, .016, .014] + kn, g, np.repeat(hd, len(b), 0), CREAM, 1); [CE.sweep('band', np.array([kn, kn + [.012, .030 * u + .01, .030], kn + [.004, .050 * u + .004, .062]]), [1, .3, 0], [.008, .015, .012], .004, hd, CREAM, 1) for u in (1, -.6)]
    bracers(HIDE, GOLD); [p.update(part=1) for p in P if p['name'] == 'bracer']
    return lambda c, t: (t > -.012) & (np.abs(c[:, 2]) > .19) | (c[:, 1] > 1.36) | (c[:, 0] > .0) & (c[:, 1] > 1.055) & (c[:, 1] < 1.24) & (np.abs(c[:, 2]) < .185) | feet(c, .74)
def one_skin():
    q = [p for p in P if p['name'] == 'skin']; k = q[0]; o = np.cumsum([0] + [len(p['V']) for p in q]); k['F'] = np.concatenate([p['F'] + i for p, i in zip(q, o)])
    for x in ('V', 'N', 'W', 'c', 'e', 'g', 'ao', 'uv', 'xa', 'xb', 'xc'): k[x] = np.concatenate([p[x] for p in q])
    P[:] = [p for p in P if p['name'] != 'skin' or p is k]
def flat():
    C.seven(SKIN7, hexc('#2c0a10'), LIP, .22)
    for p in P:
        n = p['name']; k = len(p['c'])
        if 'teeth' in n or n == 'sarashi': p['c'] = np.repeat(CREAM[None], k, 0)
        elif n == 'skin': p['c'] = np.repeat(SKIN7[None], k, 0)
        elif n.startswith('boot'): p['c'] = np.repeat(HIDE[None], k, 0)
def plan(name, ps):
    r, m, mir, deg = C.plan(name, ps); r = dict(coat=.5, skirts=.55, hide=.6, hideover=.6, apron=.6, skin=.8, trousers=.35, rope=.45, bootL=.35, bootR=.35, lock=.85, sarashi=.35, knot=.5, tassel=.5, capband=.6, capcrown=.7, bead=.55, buckle=.5, wheel=.6, horn=1., tusk=1.).get(name, r if name in ('head', 'headopen') or name.startswith('helper') else .7); return r, m, name in ('head', 'headopen', 'skin', 'helper-upper-teeth', 'helper-lower-teeth'), 45 if ps[0]['part'] == 4 else 60 if ps[0]['part'] == 1 else deg
if __name__ == '__main__':
    t0 = time.time(); a, W, F = C.skin(); a = bulk(a); [p.update(V=bulk(p['V'])) for p in P if p['name'] == 'skin']; [p.update(N=vnorm(p['V'], p['F'])) for p in P if p['name'] == 'skin' and not G_]; SK = Skin(a, F, W); bare(); demon(); keep = pick(genba, dobu, hibachi)(); horns(); mane(); P[:] = [p for p in P if p['name'] not in ('wrap-shin', 'wrap-fore')]; print('built', time.time() - t0); C.bake()
    for p in P:
        if p['name'] in ('coat', 'skirts', 'sarashi', 'hide', 'hideover', 'apron'): p['ao'] = np.maximum(p['ao'], .5)
    one_skin(); undress(keep); flat(); clean.recipe(P, plan, [SKIN7, LIP, hexc('#2c0a10'), hexc('#b75450'), HAIR7, COAT, LINE, TIGER, GOLD, CREAM, BONE, IRON, HIDE, BLACK, hexc('#7d1f22')], ('head', 'headopen', 'skin', 'lock', 'scalp')); C.write(WHO, f'{C.here}/../../src/view/models/{WHO}.ts'); print('done', time.time() - t0)
    if 'clay' in sys.argv:
        import clay; clay.reset(); [clay.add(p['name'], p['V'], p['F'].tolist(), tuple(p['c'][0] ** 2.2)) for p in P if p['name'] != 'headopen']; clay.sheet(f'/tmp/w/clay-{WHO}.png', [(-25, 1.02, 2.2), (-155, 1.02, 2.2), (-20, 1.72, .62)], (520, 760))
