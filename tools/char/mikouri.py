"""Assembles Mikouri: a pink dress cut like a five-petaled flower, puffed white sleeves, two big pockets, navy leggings, a gold bow and blonde pigtails."""
import bpy, sys, time, numpy as np, mikouri_shape, cecilia as G, body, head, hair, char as C, nishoto as N, clean
from mesh import *
from scipy.ndimage import gaussian_filter
from garments import drape
D, Q, BI, P, part, one = body.DIM, C.Q, C.BI, C.P, C.part, C.one; fix, extrude, near, sheet, trim, norms = N.fix, N.extrude, N.near, G.sheet, G.trim, G.norms
D['shoulderW'] = mikouri_shape.SHOULDER
C.SKIN = hexc('#f2cdbb'); C.LIPS = '#dd8f8a'
SKIN7, ROSE, HAIR7, WHITE, PINK, DEEP, SKY, NAVY, GOLD = map(hexc, ('#f4d0b8', '#d9808a', '#e4c88c', '#eef0f7', '#f7a3bf', '#e2648f', '#7cc0f0', '#2b3b69', '#e9b248')); G.GOLD = GOLD
TAU = 2 * np.pi
def leggings(a, W, F):
    cen = a[F].mean(1); wf = W[F].mean(1); arm = wf[:, [BI[k] for k in ('upL', 'foL', 'haL', 'upR', 'foR', 'haR')]].sum(1)
    V, H, w = compact(a, F[(cen[:, 1] > .075) & (cen[:, 1] < 1.03) & (arm < .4)], W); V = C.smooth(V, H, 10, .5); V = V + vnorm(V, H) * .006; part('leggings', V, H, w, NAVY, 1)
def tops(a, W, F):
    B = G.Torso(a, W, F); n = 80; th = np.linspace(0, TAU, n, endpoint=False); cs, sn = np.cos(th), np.sin(th); az = np.abs((th + np.pi) % TAU - np.pi); out = lambda m: np.stack([cs, 0 * cs, sn], 1)[:, None] * np.ones((1, m, 1))
    bw = lambda X: C.skinned(X.reshape(-1, 3), grid(*X.shape[:2], True), a, W, ('upL', 'upR', *C.ARMS, 'head', *C.LEGS), 6, {'thL': 'hips', 'thR': 'hips'}).reshape(*X.shape[:2], -1)
    # blouse: the body's own shape, let out a little, up to the neck
    cen = a[F].mean(1); wf = W[F].mean(1); arm = wf[:, [BI[k] for k in ('upL', 'foL', 'haL', 'upR', 'foR', 'haR')]].sum(1); V, H, w = compact(a, F[(cen[:, 1] > 1.14) & (cen[:, 1] < 1.515) & (arm < .75)], W); V = C.smooth(V, H, 16, .5); V = V + vnorm(V, H) * .008; part('blouse', V, H, w, WHITE, 1)
    # the pinafore: straight from chest to waist, high at the front
    top = np.interp(az, [0, .55, .95, 1.6, 2.3, np.pi], [1.372, 1.368, 1.335, 1.300, 1.330, 1.340]); m = 18; v = np.linspace(0, 1, m); Y = 1.055 + (top[:, None] - 1.055) * v; X = B.at(Y, th[:, None], .017); X[..., 0] += .004; w = bw(X); NN = norms(X, True, out(m)); sheet('bodice', X, True, out(m), w, PINK, t=.005); trim('bodicetop', X, NN, w, (slice(None), slice(m - 3, m)), .003, .005, True)
    for s in (-1, 1):  # straps
        pts = [B.at(y, s * t, .021) for y, t in ((1.350, .62), (1.375, .66), (1.405, .72))] + [np.array(near(a, W, [x, y, s * .078])[0]) * 0 + [x, y, s * .080] for x, y in ()]
        q = np.array([[.105, 1.355, .070], [.100, 1.395, .078], [.076, 1.436, .083], [.030, 1.462, .085], [-.020, 1.458, .083], [-.060, 1.425, .078], [-.083, 1.380, .072], [-.088, 1.33, .068]]) * [1, 1, s]
        q = G.spline(q, 24); T = C.BODY; q = push(q, .012); G.sweep('strap', q, [0, 0, 1], .017, .004, one(1, ('chest', 1)), PINK, 1)
        for x0 in (q[1],): b, g = ball(2); part('button', b * [.007, .0145, .0145] + x0 + [.006, -.004, 0], g, one(len(b), ('chest', 1)), GOLD, 4)
    # the skirt: a white frill, and over it five broad petals
    x0 = float(np.interp(1.0, B.y, B.x0)); mx = lambda y: np.interp(np.maximum(y, .90), B.y, B.x0) * 0 + x0
    def at(y, t, o, full, hem):
        q_ = np.clip((1.07 - y) / (1.07 - hem), 0, 1); yy = np.maximum(y, .96); c = B.at(yy, t, 0); base = np.linalg.norm((c - np.stack([np.interp(yy, B.y, B.x0), yy, 0 * t], -1)), axis=-1); f = S(.05, 1.05, q_) ** .75; r = base * (1 - f) + full * f + .020 + o; return np.stack([x0 + r * np.cos(t), y, r * np.sin(t)], -1), q_
    def sw(X):
        y, t = X[..., 1], np.arctan2(X[..., 2], X[..., 0]); h = S(1.02, .70, y) * .92; f = np.clip(np.cos(t), 0, 1) ** 1.1; b, l, r = np.clip(-np.cos(t), 0, 1), np.clip(-np.sin(t), 0, 1), np.clip(np.sin(t), 0, 1); tot = f + b + l + r; w = np.zeros((*y.shape, len(C.NAMES))); w[..., BI['hips']] = 1 - h; zs = S(-.09, .09, X[..., 2])
        for k, v in (('kB', b), ('kL', l), ('kR', r)): w[..., BI[k + '1']] += h * v / tot
        for k, v in (('L', 1 - zs), ('R', zs)): w[..., BI['th' + k]] += h * f / tot * v
        return w
    n1, m1 = 120, 16; t1 = np.linspace(0, TAU, n1, endpoint=False)[:, None] * np.ones((1, m1)); y1 = 1.04 - .47 * np.linspace(0, 1, m1)[None] * np.ones((n1, 1)); X, q_ = at(y1, t1, -.012, .285, .56); wv = np.sin(t1 * 20); rr = 1 + .055 * wv * S(.25, 1, q_); X = X * [0, 1, 0] + (X - [x0, 0, 0]) * [1, 0, 1] * rr[..., None] + [x0, 0, 0]; o1 = np.stack([np.cos(t1), 0 * t1 + .1, np.sin(t1)], -1); sheet('frill', X, True, o1, sw(X), WHITE, t=.004, ao=1 - .45 * np.clip(-wv - .2, 0, 1) * S(.3, 1, q_), inside=SKY)
    for k in (3, 2, 4, 1, 0):
        a0 = k * TAU / 5 + (0 if k == 0 else 0); nu, nv = 25, 18; u = np.linspace(-1, 1, nu)[:, None] * np.ones((1, nv)); v = np.linspace(0, 1, nv)[None] * np.ones((nu, 1)); L = .435 * (1 - .40 * np.abs(u) ** 2.6) + .018 * np.exp(-(u / .12) ** 2); y = 1.052 - L * v; t = a0 + u * .80 * (1 - .10 * v ** 3); lift = .016 * (u + 1) / 2 + .020 * (1 - u ** 2) * S(.2, 1, v) + .020 * S(.75, 1, v) - .010 * np.exp(-(u / .10) ** 2) * S(.2, .9, v)
        X, _ = at(y, t, lift, .300, .60); o = np.stack([np.cos(t), 0 * t + .1, np.sin(t)], -1); w = sw(X); NN = norms(X, False, o); sheet('petal', X, False, o, w, PINK, t=.005, inside=DEEP, ao=1 - .30 * np.exp(-(u / .07) ** 2) * S(.25, .9, v)); trim('petalhem', X, NN, w, (slice(None), slice(nv - 2, nv)), .003, .005); [trim('petaledge', X, NN, w, (slice(*e), slice(6, nv)), .003, .005) for e in ((0, 2), (nu - 2, nu))]
    # sash, and the big bow behind
    yb = np.array([-.026, -.012, .012, .026]); Xs = B.at(1.062 + yb[None] * np.ones((n, 1)), th[:, None], .028 + .006 * np.array([-1, 1, 1, -1])); Xs[..., 0] += .002; sheet('sash', Xs, True, out(4), np.repeat(np.repeat(one(1, ('hips', .55), ('spine', .45))[None], 4, 1), n, 0), GOLD, 1, .005); hw = one(1, ('hips', 1)); o = B.at(1.065, np.pi, .046)
    b, g = ball(2); part('knot', b * [.022, .030, .028] + o, g, one(len(b), ('hips', 1)), GOLD, 1)
    for s in (-1, 1):
        for up, ln, wd, dr in ((.50, .175, .052, .02), ):  # loops, full and a bit lopsided
            q = np.linspace(0, TAU, 25)[:-1]; r = np.stack([-.012 - .030 * np.sin(q) - .02 * (1 - np.cos(q)) / 2, 1.065 - o[1] + up * ln * (1 - np.cos(q)) / 2 * (1. if s > 0 else .8) + .016 * np.sin(q), s * ln * (1 - np.cos(q)) / 2 * .92], 1) + o; wv = wd * (.42 + .62 * np.sin(q / 2)); ax = unit(np.array([.25, 1, -s * .45])); X = np.stack([r + ax * (wv * k)[:, None] for k in (-1, -.4, .4, 1)], 1); c = X.mean((0, 1)); sheet('bowloop', X, True, X - c, np.repeat(np.repeat(hw[None], 4, 1), len(q), 0), GOLD, t=.005)
        q = np.linspace(0, 1, 14); pts = o + np.stack([-.020 - .10 * q ** 1.2, -.34 * q, s * (.020 + .085 * q + .012 * np.sin(q * 7))], 1); C.ribbon(f'bowtail', pts, np.array([0., 0, 1.]), .018 + .026 * q, lambda y: one(1, ('kB1', float(S(1.03, .86, y)))) + one(1, ('hips', 1 - float(S(1.03, .86, y)))), GOLD, seg=5, wave=.007, seed=int(s + 2), out=(-1, 0, 0))
    # two big pockets, each with a few petals looking out
    for s in (-1, 1):
        c = s * 1.02; nu, nv = 13, 12; u = np.linspace(-1, 1, nu)[:, None] * np.ones((1, nv)); v = np.linspace(0, 1, nv)[None] * np.ones((nu, 1)); wd = .33 * (1 - .22 * v ** 4) ; y = .935 - .145 * v - .012 * (1 - u ** 2) * v; bul = .016 * (1 - u ** 4) * (.35 + .65 * np.sin(np.pi * np.clip(v * .85 + .15, 0, 1))); X, _ = at(y, c + u * wd, .050 + bul, .300, .60); o_ = np.stack([np.cos(c + u), 0 * u, np.sin(c + u)], -1); w = sw(X); NN = norms(X, False, o_); sheet('pocket', X, False, o_, w, WHITE, t=.006); trim('pockethem', X, NN, w, (slice(None), slice(0, 3)), .004, .006)
        for j, (du, tl, l) in enumerate(((-.55, .35, .060), (0, -.12, .072), (.55, -.45, .056))): b0, _ = at(np.array([.930]), np.array([c + du * .30]), .050, .300, .60); b0 = b0[0]; nn = unit(b0 * [1, 0, 1] - [x0, 0, 0]); sd = np.cross([0, 1., 0], nn); M = np.stack([sd, [0, 1, 0], nn], 1); r = np.array([[np.cos(tl), -np.sin(tl), 0], [np.sin(tl), np.cos(tl), 0], [0, 0, 1]]); G.plate('peek', petal(l, .026), .004, M @ r, b0 - [0, .016, 0], sw(b0[None, None])[0], DEEP if j == 1 else PINK, .0015)
    return B
def petal(l, w, notch=.10):
    """one petal of her flower: narrow at the root, broad and dented at the end"""
    t = np.linspace(0, 1, 9); h = w * np.sin(np.pi * np.clip(t, 0, 1) ** 1.25 * .80 + .10); h[0] = w * .22; R = [(x, y) for x, y in zip(h, t * l)]; return R + [(0, l * (1 - notch))] + [(-x, y) for x, y in R[::-1]]
def push(V, gap):
    """lift points off the body"""
    V = np.array(V, float); m, nn, h = C.BODY.push(V, gap); V[m] += nn[m] * h[m, None]; return V
def sleeves(a, W, F):
    X_ = np.array([1., 0, 0])
    for s, S_ in ((-1, 'L'), (1, 'R')):
        d = np.array([0, -Q, s * Q]); e2 = np.array([0, -Q, -s * Q]); sh = np.array([0, D['shoulderY'], s * D['shoulderW']]); wt = lambda t: (lambda k, u: (1 - k)[..., None] * (one(1, ('up' + S_, 1))[0] * u[..., None] + one(1, ('chest', 1))[0] * (1 - u)[..., None]) + k[..., None] * one(1, ('fo' + S_, 1))[0])(S(.20, .34, t), S(-.03, .05, t))
        n = 52; ph = np.linspace(0, TAU, n, endpoint=False); m = 30; u = np.linspace(0, 1, m); t = np.broadcast_to(-.030 + .535 * u, (n, m)); low = .5 + .5 * np.sin(ph)[:, None]; R = np.interp(u, [0, .07, .18, .35, .55, .75, .88, .95, 1], [.050, .070, .083, .078, .073, .084, .082, .056, .040]); g = S(0, .12, u) * S(1, .9, u); wv = np.sin(ph * 9 + 1.5 * np.sin(ph * 2) + s)[:, None] * .006 * S(.45, .85, u) * g + np.sin(ph * 8)[:, None] * .004 * S(.3, .08, u) * g + .003 * np.sin(u * 34 + 2 * np.sin(ph)[:, None]) * g; r = R + wv + .018 * low * S(.5, .82, u) * g
        X = sh + d * t[..., None] + (X_ * np.cos(ph)[:, None, None] + e2 * np.sin(ph)[:, None, None]) * r[..., None] + X_ * .006; out = np.broadcast_to(X_ * np.cos(ph)[:, None, None] + e2 * np.sin(ph)[:, None, None], X.shape); sheet('sleeve', X, True, out, wt(t), WHITE, t=.004, ao=1 - .5 * np.clip(-wv / .006 - .4, 0, 1), inside=SKY)
        t0 = np.array([.492, .496, .516, .520]); r0 = np.array([.040, .046, .046, .040]); X = sh + d * t0[None, :, None] + (X_ * np.cos(ph)[:, None, None] + e2 * np.sin(ph)[:, None, None]) * r0[None, :, None] + X_ * .004; sheet('cuff', X, True, out[:, :4], wt(np.broadcast_to(t0, (n, 4))), GOLD, 4, .005)
def collar(a, F):
    """a flat round collar in two halves, and a blue bow with a gold leaf"""
    c1 = one(1, ('chest', .75), ('neck', .25)); 
    th = np.linspace(-np.pi, np.pi, 64, endpoint=False); r0 = N.around(a, F, th, np.full(64, 1.510)); y0 = 1.512 - .018 * np.cos(th)
    for s in (-1, 1):
        t = np.linspace(.10, np.pi, 26); nv = 8; v = np.linspace(0, 1, nv)[None]; wd = .062 * np.minimum(1, (np.sin(np.clip(t * 2.2, 0, np.pi / 2)) ** .6)); rr = np.interp(t, th, r0) + .008; tt = s * t; X = np.stack([.004 + (rr[:, None] + wd[:, None] * v * .85) * np.cos(tt)[:, None], np.interp(t, th, y0)[:, None] + .016 - wd[:, None] * v * .62, (rr[:, None] + wd[:, None] * v * 1.05) * np.sin(tt)[:, None]], -1); X = push(X.reshape(-1, 3), .027).reshape(X.shape); X = gaussian_filter(X, (2.2, 1.0, 0), mode='nearest'); o = np.stack([np.cos(tt), 0 * t + 1.2, np.sin(tt)], -1)[:, None] * np.ones((1, nv, 1)); w = np.broadcast_to(c1[0], (*X.shape[:2], len(C.NAMES))); NN = norms(X, False, o); sheet('collar', X, False, o, w, WHITE, t=.005); trim('collaredge', X, NN, w, (slice(None), slice(nv - 2, nv)), .003, .004, c=SKY)
    o = push(np.array([[.09, 1.468, 0]]), .038)[0]; b, g = ball(1); cw = one(1, ('chest', 1)); part('brooch', b * [.010, .014, .014] + o + [.006, 0, 0], g, one(len(b), ('chest', 1)), GOLD, 4); M = np.stack([[0, 0, 1], [0, 1, 0], [1, 0, 0]], 1)
    for s in (-1, 1): G.plate('neckbow', [(0, -.006), (s * .030, -.026), (s * .052, -.020), (s * .056, .012), (s * .034, .024), (0, .007)], .010, M, o, cw, SKY, .003); G.plate('neckbow', [(0, 0), (s * .010, -.030), (s * .022, -.062), (s * .036, -.052), (s * .022, -.024), (s * .006, .002)], .006, M, o - [.004, 0, 0], cw, SKY, .002)
def flower(o, n, size, W, c=PINK, mid=GOLD, roll=0., name='bloom'):
    n = unit(np.array(n, float)); s = unit(np.cross([0, 1, 0.01], n)); M = np.stack([s, np.cross(n, s), n], 1); M = M if np.linalg.det(M) > 0 else np.stack([-s, np.cross(n, s), n], 1)
    for k in range(5): q = roll + k * TAU / 5; R = np.array([[np.cos(q), -np.sin(q), 0], [np.sin(q), np.cos(q), 0], [0, 0, 1]]); tl = np.array([[1, 0, 0], [0, .95, -.30], [0, .30, .95]]); G.plate(name, petal(size, size * .40), size * .10, M @ R @ tl, o, W, c, size * .03)
    b, g = ball(1); part(name, b * size * .27 @ np.eye(3) + o + n * size * .13, g, np.repeat(W[:1], len(b), 0), mid, 4)
def hairs(a, W, F):
    hair.C, hair.R = np.array([.048, 1.7085, 0]), np.array([.1125, .0980, .0860]); hd = one(1, ('head', 1)); cap = W[:, BI['head']][F].min(1) > .6; cen = a[F].mean(1); az = np.degrees(np.arctan2(np.abs(cen[:, 2]), cen[:, 0] - .05)); line = np.interp(az, [0, 36, 56, 71, 88, 112, 135, 180], [1.758, 1.755, 1.730, 1.700, 1.690, 1.665, 1.625, 1.612]); V, H, n = compact(a, F[cap & (cen[:, 1] > line) & (np.abs(cen[:, 2]) < .0865)], vnorm(a, F)); part('scalp', V + n * .006, H, np.repeat(hd, len(V), 0), np.full(3, .5), 2, uv=np.zeros((len(V), 2)), g=1., ao=.35)
    r = np.random.default_rng(8); j = lambda k: r.uniform(-k, k); L = []; on = hair.on; O = lambda *q: np.array([on(*k)[0] for k in q])
    tie = {s: on(s * 112, 30, .012)[0] for s in (-1, 1)}
    for s in (-1, 1):  # everything is combed to the nearer tie, from the parting and up from the nape
        for az0, el0, w in ((20, 78, .030), (48, 60, .030), (60, 42, .028), (76, 26, .025), (175, 80, .032), (172, 58, .034), (168, 34, .034), (164, 10, .032), (150, -8, .030), (128, -10, .026), (108, -2, .022)):
            p = on(s * az0, el0, .006)[0]; q = tie[s]; t = np.linspace(0, 1, 13)[:, None]; X = p * (1 - t) + q * t; k = (X - hair.C) / (hair.R + .010); k = np.linalg.norm(k, axis=1, keepdims=True); X = hair.C + (X - hair.C) / k; X[-1] = q; L.append((hair.strip(X, w, .30, 0., 6), 0.))
        # the pigtails: short, thick, springing up from the tie before they fall
        o = tie[s] + [-.004, 0, s * .010]
        for i, (sx, sz, l, w, cu) in enumerate(((0, 0, .335, .046, .3), (.9, .2, .31, .040, .9), (-.9, .3, .32, .041, -.6), (.35, .9, .30, .040, .8), (-.4, .95, .31, .040, -.8), (.1, -.6, .285, .038, .2), (.6, .6, .21, .028, 1.5), (-.7, .7, .22, .028, -1.4))):
            t = np.linspace(0, 1, 18); out = s * (.095 * np.sin(t * 2.3) + .012 * t + .050 * sz * np.sin(np.pi * t * .8)); X = o + np.stack([-.045 * t + .066 * sx * np.sin(np.pi * np.minimum(t * .85, 1)) + .020 * np.sin(t * 6 + i) * t, .060 * np.sin(np.pi * t ** .55 * .75) - l * t ** 1.55, out + s * .020 * np.sin(t * 5.5 + i * 1.3) * t], 1); X[-5:] += (np.array([.5 * cu, .5, s * .3]) * .040)[None] * (np.linspace(0, 1, 5) ** 2)[:, None]; L.append((hair.strip(X, w, .55, .3 * cu, 3.2), 1.))
    print('tie', tie[1].tolist())
    # the fringe: full and a little uneven, she cut it herself. One lock falls between the eyes, a tuft sticks up on top
    for pts, w in ((O((2, 64, .004), (2, 42, .016), (4, 25, .018), (1, 9, .014)), .0215), (O((8, 62, .005), (13, 42, .017), (17, 24, .019), (22, 5, .014)), .0240), (O((16, 60, .006), (26, 40, .018), (33, 22, .020), (37, 1, .015)), .0250), (O((24, 56, .006), (40, 36, .019), (49, 16, .020), (54, -7, .016)), .0250),
        (O((-4, 63, .005), (-9, 42, .017), (-12, 25, .019), (-15, 6, .014)), .0240), (O((-12, 60, .006), (-22, 40, .018), (-28, 22, .020), (-31, 1, .015)), .0250), (O((-22, 57, .006), (-37, 37, .019), (-45, 18, .020), (-49, -7, .016)), .0250), (O((-4, 58, .014), (-3, 38, .022), (0, 22, .023), (5, 11, .019)), .0100)): L.append((hair.strip(G.spline(pts, 14), w, .26, 0., 2.6), 0.))
    for s in (-1, 1):  # short locks in front of the ears, turned in at the chin
        for pts, w in ((((.078, 1.768, .062), (.104, 1.730, .083), (.102, 1.680, .0880), (.098, 1.630, .0850), (.108, 1.588, .0720)), .0190), (((.046, 1.762, .072), (.066, 1.715, .092), (.060, 1.660, .0960), (.062, 1.612, .0900)), .0160)): L.append((hair.strip(G.spline(np.array(pts) * [1, 1, s], 16), w, .28, 0., 2.8, (.75, 0, .66 * s)), .5))
    t = np.linspace(0, 1, 13)[:, None]; p = on(20, 86, .0)[0]
    for sd, l, w in ((1, .062, .0105), (-1, .042, .0085)): X = p + np.c_[.35 * l * np.sin(t * 2.6) * sd * .8 - .01, l * np.sin(t * 1.9), l * .55 * t ** 1.5 * sd]; L.append((hair.strip(X, w, .45, .3, 2.6), 1.))
    for i, ((V, H, uv), sw_) in enumerate(L): N0 = vnorm(V, H); c = unit(V - hair.C); N0 = unit(N0 * (.40 if sw_ < 1 else .75) + c * (.60 if sw_ < 1 else .25)); id = (i * .618) % 1; uv = np.c_[uv[:, 0], uv[:, 1] * max(sw_, .12)]; tail = sw_ == 1. and len(V) and np.abs(V[:, 2]).mean() > .07; part('lock', V, H, np.repeat(hd, len(V), 0), np.array([id, id, 0]), 2, N=N0, uv=uv, g=1., xa=np.c_[uv[:, 1], np.ones(len(V)), np.full(len(V), id)] * .04 if tail else None)  # the pigtails carry how far down they are, for src/view/tails.ts
    for s in (-1, 1): flower(tie[s] + [.012, .006, s * .026], (.55, .25, s), .046, hd, roll=.3 * s, name='tieflower')
SOLE = GOLD
def flat():
    C.seven(SKIN7, hexc('#2c0a10'), SKIN7 * [.985, .93, .93], .22)
    for p in P:
        n = p['name']; one_ = lambda x: np.repeat(x[None], len(p['c']), 0)
        if p['part'] == 2: p['c'] = one_(HAIR7)
        elif 'teeth' in n: p['c'] = one_(WHITE)
        elif n.startswith('shoe'): p['c'] = np.where((np.abs(p['c'] - C.SOLE).sum(1) < .05)[:, None], GOLD, DEEP)
def plan(name, ps):
    mouth = lambda V, W: (V[:, 0] > .10) & (np.abs(V[:, 2]) < .030) & (V[:, 1] > 1.592) & (V[:, 1] < 1.632)
    r = dict(head=.42, headopen=.36, skin=.30, leggings=.35, blouse=.35, bodice=.35, frill=.55, petal=.60, sleeve=.40, collar=.5, sash=.6, knot=.6, pocket=.6, scalp=.5, lock=.85, bowloop=.8, bowtail=.8, brooch=1., button=.6).get(name, .8)
    if name.startswith('helper'): r = .4
    return r, mouth if name in ('head', 'headopen') else None, name in ('head', 'headopen', 'skin', 'blouse', 'bodice', 'leggings'), 40 if ps[0]['part'] == 4 else 70 if ps[0]['part'] == 1 else 180
if __name__ == '__main__':
    t = time.time(); a, W, F = C.skin(); P[:] = [p for p in P if not p['name'].startswith('wrap')]; C.BODY = drape.Body(a, F); G.soften(); leggings(a, W, F); tops(a, W, F); sleeves(a, W, F); collar(a, F); C.BLACK, C.SOLE = hexc('#803050'), hexc('#cfc6b2'); C.shoes(); hairs(a, W, F); print('built', time.time() - t)
    k = next(p for p in P if p['name'] == 'skin'); cen = k['V'][k['F']].mean(1); isarm = np.abs(cen[:, 2]) > .19; ks = ('N', 'W', 'c', 'e', 'g', 'ao', 'uv', 'xa', 'xb', 'xc'); k['V'], k['F'], *r = compact(k['V'], k['F'][np.where(isarm, C.arm_t(cen) > .47, (cen[:, 1] > 1.505) & (np.abs(cen[:, 2]) < .075))], *[k[x] for x in ks]); [k.__setitem__(x, y) for x, y in zip(ks, r)]  # what the clothes hide
    C.bake()
    for p in P:
        if p['part'] == 1: p['ao'] = np.maximum(p['ao'], .52)
    flat(); clean.recipe(P, plan, [SKIN7, ROSE, hexc('#2c0a10'), hexc('#b75450'), HAIR7, WHITE, PINK, DEEP, SKY, NAVY, GOLD], ('head', 'headopen', 'skin', 'lock', 'scalp')); C.write('mikouri', f'{C.here}/../../src/view/models/mikouri.ts'); print('done', time.time() - t)
