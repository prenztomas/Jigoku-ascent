"""Mang Kanor, the sixth fighter: a dirty white camisa under a checkered shirt with rolled sleeves, brown trousers rolled to the shin, a Katipunero's kerchief, a salakot, a harvest basket on his back and a bolo."""
import bpy, kanor_shape, time, numpy as np, body, head, hair, char as C
from tailor import *
import clean
C.SKIN, C.LIPS, C.MOUTH, C.TEETH = hexc('#b87c54'), '#94553f', -.001, 0.
SKIN7, ROSE, HAIR, CAMISA, SHIRT, BROWN, KERCH, YEL, STRAW, BASKET, WOOD, STEEL, ROPE, DARKST = map(hexc, ('#bd8059', '#9c5a44', '#5c5658', '#e9e0ca', '#33456f', '#64401f', '#dbc393', '#e6a820', '#d9b26a', '#a5743c', '#5b321c', '#a9b3bd', '#b59a6a', '#8f6a34'))
UP, T_ROLL = D['upper'], D['upper'] - .035
RNG = np.random.default_rng(3)
def tube(name, p, r, W, c, pt=1, m=8, prof=None):
    """a round cord along p"""
    p = np.asarray(p, float); n = len(p); T = unit(np.gradient(p, axis=0)); r = np.broadcast_to(r, n); u = np.linalg.svd(p - p.mean(0), full_matrices=True)[2][2] + np.array([.013, .021, .017]); s = unit(np.cross(T, u)); v = np.cross(s, T); an = np.linspace(0, 2 * np.pi, m, endpoint=False)
    X = p[:, None] + (s[:, None] * np.cos(an)[None, :, None] + v[:, None] * np.sin(an)[None, :, None]) * r[:, None, None]; G = np.array([f for i in range(n - 1) for j in range(m) for f in ([i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m], [i * m + j, (i + 1) * m + (j + 1) % m, (i + 1) * m + j])]); X = X.reshape(-1, 3)
    part(name, X, N.fix(X, G, X - np.repeat(p, m, 0)), np.repeat(W, m, 0) if len(W) == n else np.repeat(W[:1], len(X), 0), c, pt)
def roll(name, V, o, ax, e1, e2, w, c, folds=2, h=.030, fat=.010, reach_=.13):
    """a hem turned up twice, sized from the cloth it belongs to. ax points toward the hem"""
    q = V - o; t = q @ ax; q = q[(np.abs(t) < .022) & (np.linalg.norm(q - t[:, None] * ax, axis=1) < reach_)]; an = np.linspace(0, 2 * np.pi, 49)[:-1]; A = np.arctan2(q @ e2, q @ e1); R = np.hypot(q @ e1, q @ e2); r = np.array([R[np.abs(np.angle(np.exp(1j * (A - x)))) < .22].max(initial=np.median(R)) for x in an])
    for _ in range(3): r = (np.roll(r, 1) + 2 * r + np.roll(r, -1)) / 4
    d = np.cos(an)[:, None] * e1 + np.sin(an)[:, None] * e2
    for k in range(folds):
        hh = h * (1 - .22 * k); j = .0028 * np.sin(an * 3 + k * 2) + .0020 * np.sin(an * 7 + k); prof = [(-hh, .000), (-hh * .9, fat * .7), (-hh * .3, fat), (hh * .5, fat * 1.05), (hh * .92, fat * .6), (hh, -.002)]
        X = np.stack([o + ax * (u + (k * -.006) + j)[:, None] + d * (r + v + fat * .75 * (1 - k) * 0 + fat * .8 * k)[:, None] for u, v in prof], 1); out = np.broadcast_to(d[:, None], X.shape); CE.sheet(name, X, True, out, np.broadcast_to(w, (48, 6, len(C.NAMES))), c, 1, .004)
def clothes(a, W, F):
    # the camisa: thin, collarless, with a short split at the throat
    neck = lambda c, r: (c[:, 1] > 1.440) & (np.hypot(c[:, 0] - .004, c[:, 2]) < r)
    M = layer('camisa', a, W, F, lambda c, arm, t: (arm < .5) & (c[:, 1] > .975) & (c[:, 1] < 1.500) & ~neck(c, .092), .013, CAMISA); B = CE.Torso(a, W, F)
    skirts('camisaskirt', B, 1.085, .845, 0, .028, 11, .009, CAMISA, CAMISA, off=.021, hem=lambda t: .012 * np.cos(t * 2) + .006 * np.sin(t * 7))
    M.braid('placket', [(y, 0) for y in np.linspace(1.44, 1.19, 14)], .013, CAMISA, .003, pt=1)
    for y in (1.40, 1.335, 1.27, 1.205): M.button(y, 0, .0065, WOOD)
    # the checkered shirt, worn open
    edge = lambda y: np.interp(y, [1.0, 1.15, 1.30, 1.42, 1.50], [.078, .070, .068, .074, .088])
    K = layer('shirt', a, W, F, lambda c, arm, t: ((arm < .5) & (c[:, 1] > .975) & (c[:, 1] < 1.505) & ~neck(c, .088) & ~((c[:, 0] > 0) & (np.abs(c[:, 2]) < edge(c[:, 1])))) | (arm >= .5) & (t < T_ROLL), .029, SHIRT, wrinkle=.006)
    q = P[-1]; v = q['V']; sg = np.sign(v[:, 2]); m = (q['uv'][:, 1] < .30) & (v[:, 0] > 0) & (np.abs(v[:, 2]) < edge(v[:, 1]) + .030) & (v[:, 1] < 1.445); v[m, 2] = (sg * (edge(v[:, 1]) + .004))[m]; v[:len(v) // 2][q['uv'][:len(v) // 2, 1] == 0] += 0; b_ = K.V; m = m[:len(b_)]; q['N'] = vnorm(v, q['F'])
    X, w, out = skirts('shirtskirt', B, 1.085, .800, .47, .058, 8, .017, SHIRT, SHIRT, off=.037, hem=lambda t: .028 * np.cos(t * 2) - .01)
    for s, S_ in ((-1, 'L'), (1, 'R')):  # sleeves folded up over the elbow
        ax = np.array([0, -Q, s * Q]); sh = np.array([0, D['shoulderY'], s * D['shoulderW']]); roll('cuff', K.V[np.sign(K.V[:, 2]) == s], sh + ax * (T_ROLL - .020), ax, np.array([1., 0, 0]), np.array([0, Q, s * Q]), one(1, ('up' + S_, 1))[0], SHIRT, 3, .032, .009, .100)
    for s in (-1, 1): K.braid('band', [(y, s * (edge(y) + .010)) for y in np.linspace(1.455, 1.035, 40)], .0150, SHIRT, .009, .005, pt=1)
    z = .118  # breast pocket on his left
    g = np.array([[K.front(y, -(z + u * .034))[0] for y in np.linspace(1.335, 1.250, 7)] for u in np.linspace(-1, 1, 7)]); o = np.zeros_like(g); o[..., 0] = 1; CE.sheet('pocket', g + [.004, 0, 0], False, o, K.weights(g.reshape(-1, 3)).reshape(7, 7, -1), SHIRT, 1, .004)
    for s in (-1, 1):
        for y in (1.36, 1.27, 1.18, 1.09):
            if K.front(y, s * (edge(y) + .020)): K.button(y, s * (edge(y) + .011), .0075, YEL)
    return M, K, B
def collar(a, F, K):
    th = np.linspace(.62, 2 * np.pi - .62, 60); r = np.clip(N.around(a, F, (th + np.pi) % (2 * np.pi) - np.pi, 0 * th + 1.535), .055, .09); w = one(1, ('neck', .3), ('chest', .7))[0]; f = .5 + .5 * np.cos(th); d = np.stack([np.cos(th), 0 * th, np.sin(th)], -1); y = 1.530 - .040 * f ** 2
    X = np.stack([[.003, 0, 0] + d * (r + o + g * f)[:, None] + np.array([0, 1, 0]) * (y + v - k * f)[:, None] for v, o, g, k in ((-.030, .026, .012, 0), (.006, .022, .010, 0), (.020, .026, .012, 0), (.016, .036, .020, .004), (-.012, .050, .034, .016), (-.036, .060, .046, .034))], 1); CE.sheet('collar', X, False, np.broadcast_to(d[:, None] + [0, .4, 0], X.shape), np.broadcast_to(w, (60, 6, len(w))), SHIRT, 1, .005)
def kerchief(a, F, K):
    """tied the way the Katipuneros wore it: rolled round the neck, knotted in front, two pointed ends"""
    w = one(1, ('neck', .35), ('chest', .65))[0]; an = np.linspace(-np.pi, np.pi, 90, endpoint=False); c = .5 + .5 * np.cos(an); r = np.clip(N.around(a, F, an, 0 * an + 1.530), .055, .082 ); d = np.stack([np.cos(an), 0 * an, np.sin(an)], -1); y = 1.543 - .056 * c ** 1.5
    prof = [(np.cos(p), np.sin(p)) for p in np.linspace(0, 2 * np.pi, 15)[:-1]]; prof.append(prof[0]); X = []
    for u, v in prof: tw = .0035 * np.sin(an * 5 + np.arctan2(v, u) * 3); X.append([.004, 0, 0] + d * (r + .028 + .016 * c + (.0145 + tw) * u)[:, None] + np.array([0, 1, 0]) * (y + (.022 + tw) * v - .010 * u)[:, None])
    X = np.stack(X, 1); cen = X.mean(1, keepdims=True); CE.sheet('kerchief', X, True, X - cen, np.broadcast_to(w, (90, 15, len(w))), KERCH, 1, 0)
    for v in (1.05,): tube('kerchline', [X[i, int(q)] + (X[i, int(q)] - cen[i, 0]) * .02 for i, q in zip(range(90), np.full(90, 4))] + [X[0, 4]], .0026, w[None], YEL, 1, 6)
    k = np.array([X[45, 0, 0] + .004, y[45] - .012, 0]); V, G = N.box(k, [.014, 0, 0], [0, .015, .003], [0, -.003, .019], .75); part('kerchief', V, G, np.repeat(w[None], len(V), 0), KERCH, 1)
    for s, l, sp in ((-1, .175, .62), (1, .150, .34)):
        q = np.linspace(0, 1, 16); u = np.linspace(-1, 1, 9); X = np.zeros((9, 16, 3)); dr = unit(np.array([0, -1, s * sp])); sd = np.array([0, dr[2], -dr[1]]) 
        for i, uu in enumerate(u):
            p = k + dr * (q * l)[:, None] + sd * (uu * np.interp(q, [0, .12, .55, 1], [.007, .014, .043, .0005]))[:, None]; p[:, 0] = [(M_.front(yy, zz) or [[.09]])[0][0] + .030 for yy, zz in zip(p[:, 1], p[:, 2])]; p[0, 0] = max(p[0, 0], k[0]); p[:, 0] += .010 * np.sin(q * 5 + s) * q + .006 * np.sin(uu * 5 + q * 2) * np.minimum(q * 3, 1); X[i] = p
        for _ in range(8): X[:, 1:-1, 0] = (X[:, :-2, 0] + X[:, 1:-1, 0] + X[:, 2:, 0]) / 3; X[1:-1, :, 0] = (X[:-2, :, 0] + X[1:-1, :, 0] + X[2:, :, 0]) / 3
        o = np.zeros_like(X); o[..., 0] = 1; ww = np.broadcast_to(w, (9, 16, len(w))); CE.sheet('kerchend', X, False, o, ww, KERCH, 1, .004)
        for i in (0, -1): tube('kerchline', X[i][1:] + [.003, 0, 0], .0022, w[None], YEL, 1, 6)
def hat():
    """salakot: split bamboo and straw, wide enough to keep the rain off his shoulders"""
    hd = one(1, ('head', 1)); n = 96; th = np.linspace(0, 2 * np.pi, n, endpoint=False); r = np.concatenate([np.linspace(.001, .27, 30)]); q = r / .27; h = .150 * (1 - q ** 1.12) + .022 * np.exp(-(q / .16) ** 2) - .012 * S(.8, 1, q); o = np.array([.030, 1.757, 0]); tl = np.radians(5); M = np.array([[np.cos(tl), -np.sin(tl), 0], [np.sin(tl), np.cos(tl), 0], [0, 0, 1]])
    wob = lambda t, k: 1 + k ** 6 * (.012 * np.sin(5 * t + 1) + .008 * np.sin(11 * t) + .006 * np.sin(23 * t)); dip = lambda t, k: -.012 * k ** 3 * np.sin(2 * t + .6)
    X = np.stack([np.stack([rr * wob(th, k) * np.cos(th), hh + dip(th, k), rr * wob(th, k) * np.sin(th)], -1) for rr, k, hh in zip(r, q, h)], 1); O = X @ M.T + o; CE.sheet('hat', O, True, np.broadcast_to([0, 1., 0], O.shape), np.broadcast_to(hd[0], (n, 30, len(C.NAMES))), STRAW, 1, .006, inside=DARKST)
    tube('hatrim', np.r_[O[:, -1], O[:1, -1]], .0065, hd, BASKET, 1); tube('hatband', np.r_[O[:, 15], O[:1, 15]] + [0, .003, 0], .0048, hd, YEL, 1); tube('hatband', np.r_[O[:, 16], O[:1, 16]] + [0, .002, 0], .0030, hd, WOOD, 1)
    b, g = ball(2); c = O[0, 0]; part('hatknob', b * [.012, .016, .012] + c + [0, .010, 0], g, np.repeat(hd, len(b), 0), WOOD, 1)
    for i in RNG.choice(n, 13, False): t = th[i]; l = RNG.uniform(.018, .045); e = np.array([np.cos(t + RNG.uniform(-.5, .5)), RNG.uniform(-.5, .1), np.sin(t + RNG.uniform(-.5, .5))]); p = O[i, -1]; tube('straw', np.array([p - e * .01, p + e * l * .5, p + e * l + [0, -.006, 0]]), np.array([.0024, .002, .0008]), hd, STRAW, 1, 4)
    for s in (-1, 1): q_ = np.linspace(0, 1, 16); p0, p1 = np.array([.052, 1.800, s * .088]), np.array([.105, 1.553, s * .012]); p = p0 + (p1 - p0) * q_[:, None]; p[:, 2] += s * .020 * np.sin(np.pi * q_) ** .8; p[:, 0] = .058 + .020 * q_ ** 3; p[:, 1] = 1.800 - .256 * q_ ** .9; p[:, 2] = [s * (abs(h[0][2]) + .004) if (h := FACE.hit((x_, y_, s * .3), (0, 0, -s))) and abs(h[0][2]) > .012 else s * .012 for x_, y_ in p[:, :2]]; p[-1] = [.070, 1.540, 0]; [p.__setitem__((slice(1, -1), 2), (p[:-2, 2] + 2 * p[1:-1, 2] + p[2:, 2]) / 4 + s * .0006) for _ in range(2)]; tube('strap', p, .0030, hd, YEL, 1, 6)
def basket(K, B, a):
    ch = one(1, ('chest', .8), ('spine', .2)); ax = lambda y: np.array([-.335 - .10 * (y - 1.2), y, 0]); n = 72; th = np.linspace(0, 2 * np.pi, n, endpoint=False); e = 2 / 2.7; cx, sx = np.sign(np.cos(th)) * np.abs(np.cos(th)) ** e, np.sign(np.sin(th)) * np.abs(np.sin(th)) ** e
    ys = np.linspace(1.005, 1.445, 24); R = np.interp(ys, [1.0, 1.05, 1.25, 1.45], [.108, .122, .150, .172]); X = np.stack([np.stack([ax(y)[0] + rr * .88 * cx, 0 * th + y, rr * 1.10 * sx], -1) for y, rr in zip(ys, R)], 1); out = X - np.array([ax(y) for y in ys]); W_ = np.broadcast_to(ch[0], (n, 24, len(C.NAMES))); CE.sheet('basket', X, True, out, W_, BASKET, 1, .008, inside=WOOD)
    for i, r_ in ((23, .0125), (21, .0065), (12, .0080), (1, .0110)): p = X[:, i] + unit(out[:, i]) * .004; tube('baskrim', np.r_[p, p[:1]], r_, ch, BASKET * .82 if i != 21 else YEL, 1)
    b, g = ball(3); part('fill', b * [.135, .05, .17] + ax(1.41), g, np.repeat(ch, len(b), 0), WOOD, 1)
    # golden grain, heavy in the head
    an6 = np.arange(5) * 2 * np.pi / 5; b = np.r_[[[1., 0, 0], [-1., 0, 0]], np.c_[0 * an6 + .15, np.cos(an6), np.sin(an6)]]; g = np.array([f for j in range(5) for f in ([0, 2 + j, 2 + (j + 1) % 5], [1, 2 + (j + 1) % 5, 2 + j])])
    for i in range(30):
        t = RNG.uniform(0, 2 * np.pi); rr = RNG.uniform(.1, 1) ** .5; p = ax(1.42) + [.115 * rr * np.cos(t), 0, .145 * rr * np.sin(t)]; lean = np.array([.10 * np.cos(t) - .34, 1, .60 * np.sin(t)]) + RNG.uniform(-.13, .13, 3); l = RNG.uniform(.20, .40); d = unit(lean); q = np.linspace(0, 1, 7); hd = unit(np.array([-.4, 0, np.sin(t) + .1 * RNG.normal()])); P_ = p + d * (l * q)[:, None] + (hd * .11 + np.array([0, -.055, 0])) * (q ** 3)[:, None]; tube('stalk', P_, .0030, ch, YEL * .9, 1, 3); m = len(P_)
        e1 = unit(P_[-1] - P_[-2]); down = np.array([0, -1., 0]); T = P_[-1]; 
        for k in range(9):
            f = unit(e1 + down * k * .10); T = T + f * .0125; sd = unit(np.cross(f, [0.3, .2, 1])); sd2 = np.cross(f, sd); s = sd * np.cos(k * 2.2) + sd2 * np.sin(k * 2.2); c = T + s * .0062; A = np.stack([f * .0125 + s * .003, s * .0060, unit(np.cross(f, s)) * .0060]); V = c + b @ A; part('grain', V, N.fix(V, g, V - c), np.repeat(ch, len(b), 0), YEL, 1)
            if k % 3 == 0: tube('awn', np.array([c, c + f * .055 + s * .020]), np.array([.0014, .0004]), ch, YEL, 1, 3)
    # woven shoulder straps
    for s in (-1, 1):
        p = []
        for ph in np.radians(np.linspace(150, 2, 26)): zz = s * (.120 + .012 * np.cos(ph)); o = np.array([-.01, 1.36, zz]); d = np.array([np.cos(ph), np.sin(ph), 0]); h = K.hit(o + d * .5, -d); p.append(h[0] + d * .008 if h else p[-1])
        y0 = p[-1][1]; t0 = np.arctan2(p[-1][2], p[-1][0]); th_ = np.linspace(t0, s * 2.55, 16)[2:]; yy = np.linspace(y0 - .02, 1.12, 14); p += [B.at(y, t, .046 + .0) for y, t in zip(yy, th_)]; p = np.array(p); p = np.r_[[[ax(1.41)[0] + .13, 1.41, s * .11]], p, [[ax(1.10)[0] + .11, 1.10, s * .09]]]
        for _ in range(5): p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4
        T = unit(np.gradient(p, axis=0)); o = unit(p - np.array([-.02, 0, s * .10]) * 1 - np.array([0, 1, 0]) * np.clip(p[:, 1:2], 1.12, 1.36)); w = K.weights(p); w[0] = w[-1] = ch[0]; CE.sweep('strapback', p, np.cross(T, o), .0185, .0045, w, BASKET, 1); [CE.sweep('strapedge', p + unit(np.cross(T, o)) * k * .0165 + o * .0035, np.cross(T, o), .0028, .0025, w, YEL, 1) for k in (-1, 1)]
def belt(B):
    th = np.linspace(0, 2 * np.pi, 220); hip = one(1, ('hips', 1))
    for k in range(2): tube('rope', B.at(1.082 + .0065 * np.sin(th * 26 + k * np.pi), th, .047 + .0065 * np.cos(th * 26 + k * np.pi)), .0085, hip, ROPE, 1, 6)
    k = B.at(1.082, .22, .056); [tube('rope', k + np.c_[.010 * np.sin(q * 3) + .012 * q, -l * q, dz * q + .008 * np.sin(q * 7)], .0075 - .001 * q, hip, ROPE, 1, 6) for l, dz in ((.17, .035), (.13, -.02)) for q in [np.linspace(0, 1, 12)]]; b, g = ball(1); part('rope', b * [.014, .017, .018] + k, g, np.repeat(hip, len(b), 0), ROPE, 1)
    # the bolo's wooden scabbard on his left hip
    o = np.array([.055, 1.045, -.250]); d = unit(np.array([-.42, -.90, -.10])); s = unit(np.array([.90, -.42, 0])); s = unit(s - d * (s @ d)); n = np.cross(d, s); q = np.linspace(0, 1, 22); wd = .026 + .015 * np.sin(np.pi * q ** 1.6) - .012 * S(.88, 1, q); X = np.stack([o + d * (.43 * q)[:, None] + s * (wd * u + .018 * q ** 2)[:, None] + n * .0125 * v for u, v in ((1, 0), (.8, .8), (0, 1), (-.8, .8), (-1, 0), (-.8, -.8), (0, -1), (.8, -.8))], 0); CE.sheet('scabbard', X, True, X - X.mean(0, keepdims=True), np.broadcast_to(hip[0], (8, 22, len(C.NAMES))), WOOD, 1, 0)
    for i in (1, 2, 3, 9, 10, 18, 19): P_ = X[:, i] + unit(X[:, i] - X[:, i].mean(0)) * .002; tube('scabcord', np.r_[P_, P_[:1]], .0042, hip, YEL if i in (2, 9, 19) else ROPE, 1, 6)
    tube('rope', np.array([X[2, 2], X[2, 2] + [.01, .02, .015], B.at(1.082, -1.35, .050)]), .005, hip, ROPE, 1, 6)
def bolo(at, bone='h2'):
    """along +x from the middle of the fist, edge down: narrow at the hilt, heavy toward the point, like the itak it is"""
    w = one(1, (bone, 1)); q = np.linspace(0, 1, 40); L = .50; back = .017 + .010 * np.sin(q * np.pi * .9) - .040 * S(.86, 1, q) ** 1.5; edge = -(.017 + .040 * S(.10, .72, q) - .047 * S(.80, 1, q) ** 1.6); edge = np.minimum(edge, back - .001); x = .068 + L * q; mid = back * .45 + edge * .55; tk = .0042 * (1 - .75 * S(.7, 1, q))
    X = np.stack([np.stack([x, y, 0 * x + z], -1) for y, z in ((back, tk * .9), (mid, tk), (mid * .30 + edge * .70, tk * .62), (edge, 0 * tk), (mid * .30 + edge * .70, -tk * .62), (mid, -tk), (back, -tk * .9))], 0) + at; V = X.reshape(-1, 3); G = N.fix(V, grid(7, 40, True), V - np.repeat(X.mean(0)[None], 7, 0).reshape(-1, 3)); cc = np.repeat(STEEL[None], len(V), 0); uv = np.c_[np.tile(q, 7), np.repeat([0, .45, .70, 1, .70, .45, 0], 40)]; part('blade', V, G, np.repeat(w, len(V), 0), cc, 1, uv=uv)
    h = np.linspace(-.075, .060, 16); r = .0155 + .0025 * np.sin((h + .075) * 40); r[:3] += [.004, .008, .004]; tube('grip', np.c_[h, -.010 * S(-.02, -.08, h), 0 * h] + at, r, w, WOOD, 1, 10); tube('ferrule', np.c_[np.linspace(.050, .070, 4), 0 * np.arange(4), 0 * np.arange(4)] + at, .0195, w, YEL, 4, 12)
    for k in (-.040, -.015, .012, .036): a_ = np.linspace(0, 2 * np.pi, 13); tube('wrapcord', np.c_[0 * a_ + k, .0185 * np.cos(a_), .0185 * np.sin(a_)] + at, .0028, w, ROPE, 1, 5)
def legs(a, W, F):
    cen = a[F].mean(1); m = (cen[:, 1] < .42) & (np.abs(cen[:, 2]) < .19); n0 = vnorm(a, F); V, G, w, n = compact(a, F[m], W, n0); part('legs', V, G, w, C.SKIN, 0, N=n)
    t = next(p for p in P if p['name'] == 'trousers'); ks = ('N', 'W', 'c', 'e', 'g', 'ao', 'uv', 'xa', 'xb', 'xc'); TV = t['V'].copy()
    t['V'], t['F'], *r = compact(t['V'], t['F'][t['V'][t['F']][:, :, 1].min(1) > .275], *[t[x] for x in ks]); [t.__setitem__(x, y) for x, y in zip(ks, r)]
    for s, S_ in ((-1, 'L'), (1, 'R')):
        side = TV[np.sign(TV[:, 2]) == s]; y = .285 + .020 * (s > 0); q = side[np.abs(side[:, 1] - y) < .02].mean(0); roll('hem', side, np.array([q[0], y, q[2]]), np.array([0, -1., 0]), np.array([1., 0, 0]), np.array([0, 0, 1.]), one(1, ('sh' + S_, 1))[0], BROWN * 1.12, 2, .030, .009)
        # slippers of woven abaca, with a cord between the toes
        f = V[(np.sign(V[:, 2]) == s) & (V[:, 1] < .05)]; an = np.linspace(0, 2 * np.pi, 48, endpoint=False); c = np.array([(f[:, 0].max() + f[:, 0].min()) / 2, 0, (f[:, 2].max() + f[:, 2].min()) / 2]); d = np.c_[np.cos(an), 0 * an, np.sin(an)]; hx, hz = np.ptp(f[:, 0]) / 2 + .010, np.ptp(f[:, 2]) / 2 + .006; ex = np.sign(np.cos(an)) * np.abs(np.cos(an)) ** .8; ez = np.sign(np.sin(an)) * np.abs(np.sin(an)) ** .8; wd = 1 - .16 * S(.2, -.8, ex); ring_ = lambda k, y: np.stack([c[0] + hx * k * ex, 0 * an + y, c[2] + hz * k * ez * wd], -1)
        X = np.stack([ring_(.02, -.004), ring_(.97, -.004), ring_(1.02, .003), ring_(1.02, .010), ring_(.97, .016), ring_(.02, .016)], 1); out = X - (c + [0, .006, 0]); fw = one(1, ('ft' + S_, 1)); CE.sheet('sole', X, True, out, np.broadcast_to(fw[0], (48, 6, len(C.NAMES))), DARKST, 1, 0); tube('solecord', np.r_[ring_(1.03, .010), ring_(1.03, .010)[:1]], .0048, fw, ROPE, 1, 6)
        FS = Skin(V, G, w)
        for e in (-1, 1):
            q = np.linspace(0, 1, 12); px, pz = c[0] + hx * (.50 - .75 * q), c[2] - s * .014 * (1 - q) + e * hz * .98 * np.sin(q * np.pi / 2) ** 1.0; p = [];
            for x_, z_ in zip(px, pz): h = FS.hit((x_, .20, z_), (0, -1, 0)); p.append([x_, max((h[0][1] if h else .012) + .006, .012), z_])
            p = np.array(p); p[-1, 1] = .010; p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4; tube('thong', p, .0068, fw, ROPE, 1, 6)
def hairs(a, W, F):
    hair.C, hair.R = np.array([.050, 1.7085, 0]), np.array([.1085, .0915, .0790]); hd = one(1, ('head', 1)); cp = W[:, BI['head']][F].min(1) > .6; cen = a[F].mean(1); az = np.degrees(np.arctan2(np.abs(cen[:, 2]), cen[:, 0] - .05)); line = np.interp(az, [0, 25, 50, 68, 80, 95, 112, 135, 180], [1.762, 1.760, 1.750, 1.722, 1.690, 1.700, 1.680, 1.630, 1.612]); V, G, n = compact(a, F[cp & (cen[:, 1] > line) & (np.abs(cen[:, 2]) < .0800)], vnorm(a, F)); part('scalp', V + n * .0035, G, np.repeat(hd, len(V), 0), HAIR, 2, uv=np.zeros((len(V), 2)), g=.3); L = []; r = np.random.default_rng(4); j = lambda k: r.uniform(-k, k); B = np.array([-1., 0, 0])
    for el, azs, l, w, fall in ((22, (72, 88, 106, 128, 150, 172, -164, -142, -120, -100, -82), .090, .026, -.85), (2, (100, 118, 138, 160, 180, -170, -150, -128, -108), .082, .026, -1.1), (-16, (122, 142, 164, -174, -152, -130), .070, .023, -1.5)):
        for q in azs: z = np.sin(np.radians(q)); _, n = hair.on(q, el); L.append(hair.lock(q + j(4), el + j(3), l * (1 + j(.22)), w, n * .5 + B * .4, B * .6 + [0, fall, z * .28 + j(.12)], bend=1.3, twist=j(.3), wave=.06))
    for s in (-1, 1):
        for q, el, l, w in ((58, 24, .075, .013), (68, 20, .085, .014), (80, 15, .070, .014)): _, n = hair.on(s * q, el); L.append(hair.lock(s * q, el, l, w, n * .6 + [.05, -.2, 0], [-.15, -1, s * .05], bend=2., thick=.32, wave=.04))
    for q, el, l in ((-22, 34, .062), (-8, 36, .050), (14, 35, .058), (30, 33, .064)): _, n = hair.on(q, el); L.append(hair.lock(q, el, l, .012, n + [.2, 0, 0], [.10, -1, q * .012], bend=1.8, thick=.3, root=.002))
    for V, G, uv in L: n = vnorm(V, G); c = unit(V - hair.C); part('lock', V, G, np.repeat(hd, len(V), 0), HAIR, 2, N=unit(n * .6 + c * .4), uv=uv, g=1.)
def flat():
    C.seven(SKIN7, hexc('#2c0a10'), ROSE, .22)
    for p in P:
        n = p['name']; k = len(p['c'])
        if 'teeth' in n: p['c'] = np.repeat(CAMISA[None], k, 0)
        elif n in ('skin', 'legs', 'wrap-fore'): p['c'] = np.repeat(SKIN7[None], k, 0); p['part'] = 0; p['V'] = p['V'] - (p['N'] * .0036 if n == 'wrap-fore' else 0); p['ao'] = np.maximum(p['ao'], .63)
        elif n in ('head', 'headopen'): v = p['V']; m = (np.abs(v[:, 2]) < .034) & (v[:, 1] > 1.632) & (v[:, 1] < 1.66) & (v[:, 0] > .10); p['ao'][m] = np.maximum(p['ao'][m], .42)
def plan(name, ps):
    r, m, mir, deg = C.plan(name, ps); r = dict(shirt=1., camisa=.36, skin=.56, legs=.42, trousers=.40, lock=.6, camisaskirt=.17, shirtskirt=.22, hat=.24, hatrim=.4, hatband=.28, cuff=.27, basket=.30, baskrim=.30, rope=.34, hem=.30, sole=.5, solecord=.4, thong=.6, kerchief=.62, kerchend=.95, kerchline=.4, collar=.5, scabbard=.7, scabcord=.4, strapback=.7, strapedge=.28, fill=.3, wrapcord=.5, grip=.6, button=.4, placket=.5, band=.6, pocket=.6, scalp=.8).get(name, 1. if name not in ('head', 'headopen') and not name.startswith('helper') else r); return r, m, name in ('head', 'headopen', 'skin', 'helper-upper-teeth', 'helper-lower-teeth'), 45 if ps[0]['part'] == 4 or name == 'blade' else 60 if ps[0]['part'] == 1 else deg
if __name__ == '__main__':
    from rigpts import START
    t = time.time(); a, W, F = C.skin(); M_, K, B = clothes(a, W, F); collar(a, F, K); kerchief(a, F, K); trousers(a, W, F, BROWN); legs(a, W, F); belt(B); hs_ = F[(W[:, BI['head']][F].min(1) > .5)]; FACE = Skin(a, hs_, W); hat(); basket(K, B, a); hairs(a, W, F); bolo(START['h2']); print('built', time.time() - t); C.bake()
    for p in P:
        if p['name'] in ('shirt', 'camisa', 'camisaskirt', 'shirtskirt'): p['ao'] = np.maximum(p['ao'], .5)
        if p['name'] in ('grain', 'stalk', 'awn', 'blade', 'basket', 'hat', 'legs'): p['ao'] = np.maximum(p['ao'], .62)
    P[:] = [p for p in P if p['name'] != 'wrap-shin']; undress(lambda c, t: ((np.abs(c[:, 2]) > .19) & (t > T_ROLL - .06)) | (c[:, 1] > 1.44) & (np.abs(c[:, 2]) < .12)); flat(); ears = [p for p in P if p['name'] in ('grain', 'stalk', 'awn')]; P[:] = [p for p in P if p['name'] not in ('grain', 'stalk', 'awn')]; clean.recipe(P, plan, [SKIN7, ROSE, hexc('#2c0a10'), hexc('#b75450'), HAIR, CAMISA, SHIRT, BROWN, BROWN * 1.12, KERCH, YEL, YEL * .9, STRAW, BASKET, BASKET * .82, WOOD, STEEL, ROPE, DARKST], ('head', 'headopen', 'skin', 'lock', 'scalp', 'legs')); P.extend(ears); import collections; k_ = collections.Counter(); [k_.update({p['name']: len(p['F'])}) for p in P]; print(k_.most_common(24), sum(k_.values())); C.write('kanor', f'{C.here}/../../src/view/models/kanor.ts'); print('done', time.time() - t)
