"""Leto the Looter, the seventh fighter. python leto.py [clay]
Ordinary clothes that have been slept in: a charcoal work jacket hanging open over a dark red hooded shirt, a thief's bandana pulled down round his neck, worn jeans, old sneakers, fingerless gloves, other people's watches up one arm and other people's keys on his belt. A whip coiled on the left hip."""
import sys, bpy, leto_shape, time, numpy as np, body, head, hair, char as C
from tailor import *
import clean
C.SKIN, C.LIPS, C.MOUTH, C.TEETH = hexc('#dfae8c'), '#c0806c', -.001, 0.
SKIN7, ROSE, HAIR7, EMBER = map(hexc, ('#e2b294', '#bd7a68', '#33201f', '#b8341c'))
COAT, LINING, RED, DEEP, JEAN, ASH, BRASS, STEEL, LEATHER, RUBBER, GLOVE, PATCH = map(hexc, ('#343338', '#7c2a20', '#7a1f1d', '#541416', '#2c3140', '#b9501b', '#c99a3e', '#9aa2ab', '#4a2c1c', '#d8cdb8', '#201e22', '#5a5148'))
WR = D['upper'] + D['fore']; hd = one(1, ('head', 1)); rng = np.random.default_rng(21); j = lambda k: rng.uniform(-k, k); AX = lambda s: np.array([0, -Q, s * Q]); SH = lambda s: np.array([0, D['shoulderY'], s * D['shoulderW']])
def tube(name, p, r, W, c, pt=1, m=8):
    """a round cord along p"""
    p = np.asarray(p, float); n = len(p); T = unit(np.gradient(p, axis=0)); r = np.broadcast_to(r, n); u = np.linalg.svd(p - p.mean(0), full_matrices=True)[2][2] + np.array([.013, .021, .017]); s = unit(np.cross(T, u)); v = np.cross(s, T); an = np.linspace(0, 2 * np.pi, m, endpoint=False)
    X = p[:, None] + (s[:, None] * np.cos(an)[None, :, None] + v[:, None] * np.sin(an)[None, :, None]) * r[:, None, None]; G = np.array([f for i in range(n - 1) for k in range(m) for f in ([i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m], [i * m + k, (i + 1) * m + (k + 1) % m, (i + 1) * m + k])]); X = X.reshape(-1, 3)
    part(name, X, N.fix(X, G, X - np.repeat(p, m, 0)), np.repeat(W, m, 0) if len(W) == n else np.repeat(W[:1], len(X), 0), c, pt)
def shoes(c, sole):
    N.BOOT, N.SOLE = c, sole; k = len(P); N.boots(a); P[k:] = [p for p in P[k:] if p['name'].startswith('boot') and p['name'] != 'bootstrap']; [p.update(g=0 * p['g'], uv=np.ones_like(p['uv'])) for p in P[k:]]
def clothes():
    Sh = layer('shirt', a, W, F, lambda c, arm, t: (arm < .4) & (np.abs(c[:, 2]) < .150) & (c[:, 1] > .965) & (c[:, 1] < 1.500) & ~((c[:, 1] > 1.455) & (np.hypot(c[:, 0] - .004, c[:, 2]) < .088)), .011, RED, soft=16, wrinkle=.006)
    q = np.linspace(-1, 1, 13)  # the pouch across the front, and the cords of the hood
    g = np.array([[Sh.front(y, z * (.098 - .030 * u))[0] + [.006 + .006 * np.sin(np.pi * u), 0, 0] for u, y in zip(np.linspace(0, 1, 7), np.linspace(1.015, 1.140, 7))] for z in q]); o = np.zeros_like(g); o[..., 0] = 1; CE.sheet('pouch', g, False, o, Sh.weights(g.reshape(-1, 3)).reshape(13, 7, -1), DEEP, 1, .005)
    op = lambda y: np.interp(y, [.97, 1.10, 1.25, 1.40, 1.50], [.112, .104, .092, .080, .072])
    K = layer('coat', a, W, F, lambda c, arm, t: (arm < .5) & (c[:, 1] > 1.015) & (c[:, 1] < 1.535) & ~((c[:, 1] > 1.475) & (np.hypot(c[:, 0] - .004, c[:, 2]) < .088)) & ~((c[:, 0] > -.01) & (np.abs(c[:, 2]) < op(c[:, 1]))) | (arm >= .5) & (t < WR - .125), .022, COAT, soft=22, wrinkle=.007, inside=LINING); B = CE.Torso(a, W, F)
    th = np.linspace(.50, 2 * np.pi - .50, 90); X = np.stack([B.at(y + 0 * th, th, o + .0030 * np.cos(th * 70) * (q > 0)) for y, o, q in ((1.030, .022, 0), (1.024, .036, 1), (1.006, .038, 1), (.984, .036, 1), (.974, .026, 0))], 1); CE.sheet('rib', X, False, np.stack([np.cos(th), 0 * th, np.sin(th)], -1)[:, None] * np.ones((1, 5, 1)), np.broadcast_to(one(1, ('hips', .55), ('spine', .45))[0], (90, 5, len(C.NAMES))), COAT * .62, 1, .005, inside=LINING)
    skirts('tail', B, 1.030, .905, 0, .012, 5, .006, RED, DEEP, off=.014, hem=lambda t: .012 * np.cos(t) + .006 * np.sin(t * 3), m=12, n=90)
    for s in (-1, 1):
        K.braid('band', [(y, s * (op(y) + .014)) for y in np.linspace(1.470, 1.035, 30)], .0085, COAT * 1.25, .004, .003, pt=1); [K.button(v, s * (op(v) + .014), .0075, BRASS) for v in (1.400, 1.300, 1.200, 1.100)]
        z = .150; g = np.array([[(K.front(y, s * (z + u * .030)) or [np.array([.05, y, s * z])])[0] for y in np.linspace(1.345, 1.262, 7)] for u in np.linspace(-1, 1, 7)]); o = np.zeros_like(g); o[..., 0] = 1; ww = K.weights(g.reshape(-1, 3)).reshape(7, 7, -1); CE.sheet('pocket', g + [.006, 0, 0], False, o, ww, COAT * 1.25, 1, .005); CE.sheet('flap', g[:, :3] + [.013, .004, 0], False, o[:, :3], ww[:, :3], COAT, 1, .005); K.button(1.322, s * z, .0062, BRASS)
    # turned-down collar, and the hood that lies over it at the back
    an = np.linspace(.62, 2 * np.pi - .62, 52); x = .5 + .5 * np.cos(an); R = np.clip(N.around(a, F, an, 0 * an + 1.525), .055, .085); w = one(1, ('neck', .3), ('chest', .7))[0]; d = np.stack([np.cos(an), 0 * an, np.sin(an)], -1)
    X = np.stack([[.004, 0, 0] + d * (R + o)[:, None] + np.array([0, 1, 0]) * (1.520 - .030 * x + v - k * x)[:, None] for v, o, k in ((-.030, .040, 0), (.022, .036, 0), (.034, .043, 0), (.020, .060, .012), (-.022, .078, .040))], 1); CE.sheet('collar', X, False, np.repeat(d[:, None], 5, 1), np.broadcast_to(w, (52, 5, len(w))), COAT * 1.25, 1, .004)
    n, m = 49, 17; u = np.linspace(-1, 1, n); v = np.linspace(0, 1, m); H = np.zeros((n, m, 3)); out = np.zeros_like(H)
    for i, uu in enumerate(u):
        t = np.pi + uu * 2.05; f = np.cos(uu * 1.45); r0 = np.interp((t - .62) / (2 * np.pi - 1.24), np.linspace(0, 1, 52), R) + .046
        for k, vv in enumerate(v): ph = vv * np.pi * 1.25; rad = r0 + .012 + (.020 + .070 * f ** 1.5) * (np.sin(ph * .8) ** 1.1) ; y = 1.520 + .030 * np.cos(ph) * (.5 + .5 * f) - (.030 + .145 * f ** 1.6) * vv ** 1.25 - .030 * (1 - f) * 1.2 + .006 * np.sin(uu * 9 + vv * 5); H[i, k] = [.004 + rad * np.cos(t), y, rad * np.sin(t)]; out[i, k] = [np.cos(t), .4 - vv, np.sin(t)]
    for i in range(n):
        for k in range(m):
            h_ = K.front(H[i, k, 1], H[i, k, 2], True) if H[i, k, 0] < -.02 else None
            if h_: H[i, k, 0] = min(H[i, k, 0], h_[0][0] - .012 - (.072 + .012 * np.sin(u[i] * 11 + v[k] * 4)) * np.sin(np.pi * min(1, v[k] * .98 + .06)) ** .7 * np.cos(u[i] * 1.45))
    CE.sheet('hood', H, False, out, np.broadcast_to(one(1, ('chest', .85), ('neck', .15))[0], (n, m, len(C.NAMES))), RED, 1, .006, inside=DEEP); tube('hoodrim', H[:, 0], .0062, one(1, ('chest', .7), ('neck', .3)), DEEP, 1, 7)
    jeans(); shoes(GLOVE, RUBBER)
    for s in (-1,):  # ribbed cuffs, pushed up the arm
        cuff('cuff', WR - .150, WR - .112, .0575, .0560, DEEP, 1)
    return Sh, K, B
def jeans():
    """straight and too long, so they pile up on the shoes; a knee that has been through a window and a patch on the other"""
    J = layer('trousers', a, W, F, lambda c, arm, t: (arm < .4) & (c[:, 1] > .105) & (c[:, 1] < 1.035), .016, JEAN, soft=30, wrinkle=.002); p = next(p for p in P if p['name'] == 'trousers'); V = p['V']; y = V[:, 1]; leg = S(.84, .70, y); sd = np.sign(V[:, 2]); hx = np.interp(y, [.1, .5, .94], [-.030, .005, .018]); hz = np.interp(y, [.1, .5, .94], [.110, .105, .102]) * sd; d = np.stack([V[:, 0] - hx, 0 * y, V[:, 2] - hz], -1); q = np.linalg.norm(d, axis=1); d = d / q[:, None]; an = np.arctan2(d[:, 2] * sd, d[:, 0])
    fold = np.sin(y * 88 + 2.2 * np.sin(an + sd) + sd) * S(.34, .12, y) * 1.1 + .5 * np.sin(y * 70 + 1.7 * np.sin(an * 1.0 - sd)) * np.exp(-((y - .53) / .075) ** 2) * (.5 - .5 * np.cos(an)) + .35 * np.sin(y * 60 + an * 2) * S(.84, .92, y)
    want = np.interp(y, [.1, .2, .42, .53, .80], [.080, .077, .074, .079, .09]); p['V'] = V + d * (leg * np.maximum(want - q, 0) * .9 + .0065 * fold)[:, None]; p['N'] = vnorm(p['V'], p['F']); p['ao'] = np.minimum(p['ao'], 1 - .42 * np.clip(-fold, 0, 1)); J = Skin(p['V'], p['F'], p['W'])
    z = .100; g = np.array([[J.front(y_, z + u)[0] for y_ in np.linspace(.585, .475, 8)] for u in np.linspace(-.034, .034, 6)]); o = np.zeros_like(g); o[..., 0] = 1; CE.sheet('patch', g + [.003, 0, 0], False, o, J.weights(g.reshape(-1, 3)).reshape(6, 8, -1), PATCH, 1, .004)
    for dy, h in ((.030, .010), (-.004, .013)): g = np.array([[J.front(.535 + dy + v * h * (1 - (u / .034) ** 2), -.102 + u)[0] for v in (-1, 0, 1)] for u in np.linspace(-.032, .032, 9)]); o = np.zeros_like(g); o[..., 0] = 1; CE.sheet('rip', g + [.0015, 0, 0], False, o, J.weights(g.reshape(-1, 3)).reshape(9, 3, -1), SKIN7 * .8, 1, .002)
def bandana(Sh):
    """a thief's scarf, pulled down: round the neck, a point in front, knotted behind"""
    w = one(1, ('neck', .35), ('chest', .65))[0]; an = np.linspace(-np.pi, np.pi, 84, endpoint=False); c = .5 + .5 * np.cos(an); r = np.clip(N.around(a, F, an, 0 * an + 1.530), .055, .082); d = np.stack([np.cos(an), 0 * an, np.sin(an)], -1); y = 1.541 - .046 * c ** 1.4; pt = c ** 7
    X = np.stack([[.004, 0, 0] + d * (r + .012 + o + .022 * c + .010 * np.sin(an * 6 + v_ * 40) * q + .020 * pt * q)[:, None] + np.array([0, 1, 0]) * (y + v_ - (.034 + .100 * pt) * q)[:, None] for v_, o, q in ((.012, -.004, 0), (.030, .008, 0), (.020, .026, .04), (-.008, .030, .2), (-.014, .021, .55), (-.022, .020, .8), (-.026, .017, 1.))], 1)
    for i in range(84):
        for k_ in range(1, 7):
            h_ = Sh.front(X[i, k_, 1], X[i, k_, 2]) if np.cos(an[i]) > .2 and X[i, k_, 1] < 1.50 else None
            if h_: X[i, k_, 0] = max(X[i, k_, 0], h_[0][0] + .010 + .006 * np.sin(X[i, k_, 2] * 120))
    CE.sheet('scarf', X, True, np.repeat(d[:, None], 7, 1), np.broadcast_to(w, (84, 7, len(w))), ASH, 1, .0035)
    k = np.array([.004 - float(r[0]) - .030, 1.545, 0]); V, G = N.box(k, [.012, 0, 0], [0, .014, 0], [0, 0, .018], .7); part('scarf', V, G, np.repeat(w[None], len(V), 0), ASH, 1)
    for s, l in ((-1, .125), (1, .105)): t = np.linspace(0, 1, 12); CE.sweep('scarfend', k + np.c_[-.020 * t - .050 * np.sin(t * 2.2), -l * t, s * (.012 + .045 * t) + .008 * np.sin(t * 7)], [0, .3, 1], np.interp(t, [0, .2, .7, 1], [.006, .014, .020, .003]), .003, w[None], ASH, 1)
def loot(B):
    """what he has picked up on the way"""
    hip = one(1, ('hips', 1)); th = np.linspace(0, 2 * np.pi, 64, endpoint=False)
    X = np.stack([B.at(.962 + v, th, .030 + o) for v, o in ((-.020, -.004), (-.016, .003), (.016, .003), (.020, -.004))], 1); CE.sheet('belt', X, True, np.stack([np.cos(th), 0 * th, np.sin(th)], -1)[:, None] * np.ones((1, 4, 1)), np.broadcast_to(hip[0], (64, 4, len(C.NAMES))), LEATHER, 1, .006); N.GOLD = BRASS; V, G = N.box(B.at(.962, 0., .038), [.006, 0, 0], [0, .023, 0], [0, 0, .028], .3); part('buckle', V, G, np.repeat(hip, len(V), 0), BRASS, 4)
    for s, t0, h in ((1, 1.15, .034), (1, 1.75, .028), (-1, 2.35, .034)):  # pouches
        o = B.at(.935, s * t0, .050); n = unit(np.array([np.cos(s * t0), 0, np.sin(s * t0)])); sd = np.array([-n[2], 0, n[0]]); V, G = N.box(o, n * .020, [0, .036, 0], sd * h, .38); part('pouchbag', V, G, np.repeat(hip, len(V), 0), LEATHER, 1); V, G = N.box(o + [0, .018, 0] + n * .004, n * .021, [0, .020, 0], sd * (h + .002), .38); part('pouchlid', V, G, np.repeat(hip, len(V), 0), LEATHER * 1.35, 1); b, g = ball(1); part('stud', b * .0052 + o + n * .026 + [0, .004, 0], g, np.repeat(hip, len(b), 0), BRASS, 4)
    for t0, t1, sag, c in ((.34, 1.02, .075, BRASS), (.42, 1.30, .115, STEEL)): u = np.linspace(0, 1, 15); A_, B_ = B.at(.956, t0, .044), B.at(.956, t1, .050); p = A_ + (B_ - A_) * u[:, None] - np.outer(np.sin(np.pi * u) * sag, [0, 1, 0]) + np.outer(np.sin(np.pi * u) * .030, [.7, 0, .7]); tube('chain', p, .0030 + .0009 * (np.arange(15) % 2), hip, c, 4, 6)
    o = B.at(.915, -.55, .056); tube('ring', o + np.c_[0 * th[::4], .017 * np.cos(th[::4]), .017 * np.sin(th[::4])], .0022, hip, STEEL, 4, 5)  # a ring of keys that open nothing any more
    for k, (dz, l, c) in enumerate(((-.014, .050, BRASS), (-.004, .058, STEEL), (.006, .046, BRASS), (.015, .054, STEEL))): CE.plate('key', [(-.0035, 0), (.0035, 0), (.0035, -l * .6), (.0085, -l * .6), (.0085, -l * .72), (.0035, -l * .72), (.0035, -l * .84), (.0085, -l * .84), (.0085, -l), (-.0035, -l)], .0016, np.stack([[.2 * (k - 1.5), 0, 1], [0, 1, .12 * (k - 1.5)], [1, 0, 0]], 1), o + [.002 * k, -.014, dz], hip, c)
    for i, (t_, c, f) in enumerate(((WR - .038, BRASS, RUBBER), (WR - .062 - .050, STEEL, GLOVE))):  # watches on the left arm
        ax = AX(-1); u = np.array([0, Q, -Q]); ph = np.linspace(0, 2 * np.pi, 24, endpoint=False); o = np.array([1., 0, 0])[None] * np.sin(ph)[:, None] + u[None] * np.cos(ph)[:, None]; R = (.0375, .0605)[i]; X = np.stack([SH(-1) + ax * (t_ + v) + o * (R + k) for v, k in ((-.007, 0), (-.006, .003), (.006, .003), (.007, 0))], 1); CE.sheet('strap', X, True, np.repeat(o[:, None], 4, 1), np.broadcast_to(one(1, ('foL', 1))[0], (24, 4, len(C.NAMES))), LEATHER, 1, .002)
        n = unit(u + np.array([.35, 0, 0])); ce = SH(-1) + ax * t_ + n * (R + .002); s1 = unit(np.cross(n, ax)); b, g = ball(2); M = np.stack([ax, s1, n], 1); part('watch', (b * [.0145, .0145, .0062]) @ M.T + ce, g, one(len(b), ('foL', 1)), c, 4); part('dial', (b * [.0112, .0112, .0030]) @ M.T + ce + n * .0046, g, one(len(b), ('foL', 1)), f, 4)
    b, g = ball(1); e = np.array([.042, 1.648, -.0815]); part('earring', b * [.0030, .0060, .0040] + e, g, np.repeat(hd, len(b), 0), BRASS, 4)
def hairs():
    """a mop nobody has cut for a while: it starts at the crown, falls forward over his brow and down over his ears, and only a few short tufts at the back stand up. Ember red where the fire has been at it"""
    hair.C, hair.R = np.array([.050, 1.7085, 0]), np.array([.1095, .0925, .0800]); cp = W[:, BI['head']][F].min(1) > .6; cen = a[F].mean(1); az = np.degrees(np.arctan2(np.abs(cen[:, 2]), cen[:, 0] - .05)); line = np.interp(az, [0, 25, 50, 68, 80, 95, 112, 135, 180], [1.757, 1.756, 1.748, 1.722, 1.688, 1.694, 1.674, 1.628, 1.610]); n0 = vnorm(a, F); V, G, n = compact(a, F[cp & (cen[:, 1] > line) & (np.abs(cen[:, 2]) < .0808)], n0); part('scalp', V + n * .0035, G, np.repeat(hd, len(V), 0), HAIR7, 2, uv=np.zeros((len(V), 2)), g=.3); L = []
    add = lambda q, el, l, w, st, en, c=HAIR7, **k: L.append((*hair.lock(q, el, l, w, st, en, **{**dict(bend=1.2, twist=j(.2), wave=.07, seg=11, thick=.40), **k}), c))
    # the back, hanging, each row over the one below, the ends turned out a little at the nape
    for el, azs, l, w, lift, out in ((-14, (126, 148, 170, -170, -148, -126), .060, .022, .30, -.55), (6, (108, 130, 152, 174, -164, -142, -120, -104), .085, .027, .45, -.45), (26, (104, 126, 148, 170, -168, -146, -124, -102), .105, .031, .55, -.32), (46, (106, 132, 158, 184, -150, -124, -100), .120, .034, .65, -.25), (66, (120, 156, 192, -132), .125, .036, .75, -.35)):
        for q in azs: z = np.sin(np.radians(q)); x = np.cos(np.radians(q)); _, n = hair.on(q, el); add(q + j(5), el + j(3), l * (.92 + j(.12)), w * (1.35 + j(.1)), n * .7 * lift * (.55 + .45 * abs(x)) + [x * .5, -.15, z * .1], [out * .55 * (-x if x < 0 else .2), -1, -z * .22 + j(.10)], bend=1.5)
    # over the ears
    for s in (-1, 1):
        for q, el, l, w, x in ((98, 34, .122, .0270, -.22), (82, 36, .128, .0270, -.12), (66, 38, .122, .0250, .02), (90, 18, .085, .0200, -.30), (74, 20, .088, .0180, -.05)): _, n = hair.on(s * q, el); add(s * q + j(3), el, l * (1 + j(.10)), w * 1.25, n * .6 + [0, -.1, 0], [x, -1, -s * .12], bend=2.0)
    # the top, from the crown forward
    for el, azs, l, w in ((56, (-118, -92, -68, 68, 92, 118), .135, .036), (64, (-44, -15, 15, 44), .120, .038), (86, (-150, -60, 20, 100), .165, .044), (74, (-95, -62, -32, 0, 32, 62, 95), .150, .041)):
        for q in azs: z = np.sin(np.radians(q)); _, n = hair.on(q, el); add(q + j(5), el, l * (1 + j(.1)), w, n * .75 + [.45 if el > 60 else 0, .12, z * .35 - .08], [.30 if el > 60 else -.08, -1, -z * .12 - .10], bend=1.25, root=.006, thick=.5)
    # the fringe, pushed to his left: broad pieces to the brows, a long one past the left eye, one between the eyes
    for q, el, l, w, dz, x, c in ((-58, 42, .128, .0240, -.10, .02, HAIR7), (-43, 45, .134, .0240, -.26, .02, EMBER), (-29, 47, .142, .0260, -.34, .03, HAIR7), (-15, 49, .116, .0240, -.38, .05, HAIR7), (-2, 50, .136, .0230, -.30, .05, HAIR7), (11, 50, .112, .0240, -.26, .05, HAIR7), (25, 48, .124, .0250, -.16, .03, HAIR7), (40, 46, .116, .0250, .02, .02, HAIR7), (55, 42, .124, .0240, .10, .0, HAIR7), (18, 53, .100, .0130, -.5, .16, EMBER)):
        _, n = hair.on(q, el); z = np.sin(np.radians(q)); add(q, el, l * 1.10, w * 1.42, n * .8 + [.10, .36, z * .1], [x - .16, -1, dz * .8 - z * .12], c, bend=1.9, thick=.38, root=.003, wave=.05)
    # tufts at the crown that won't lie down
    for q, el, l, w, e, c in ((175, 78, .105, .034, [-.80, .55, .10], HAIR7), (-150, 70, .100, .020, [-.90, .30, -.35], EMBER), (145, 68, .100, .032, [-.85, .30, .40], HAIR7), (-95, 76, .092, .031, [-.55, .45, -.55], HAIR7), (95, 74, .092, .031, [-.55, .40, .55], HAIR7), (180, 56, .098, .033, [-1, .02, -.05], HAIR7), (-60, 84, .090, .030, [-.35, .75, -.25], HAIR7), (-135, 48, .092, .030, [-.95, -.15, -.45], HAIR7), (135, 48, .092, .030, [-.95, -.15, .45], HAIR7), (165, 34, .090, .030, [-.95, -.40, .15], HAIR7), (-160, 30, .090, .030, [-.95, -.45, -.20], HAIR7), (-122, 24, .085, .028, [-.90, -.50, -.45], HAIR7), (122, 24, .085, .028, [-.90, -.50, .45], HAIR7), (180, 10, .070, .025, [-.80, -.75, 0], HAIR7), (148, 8, .070, .025, [-.75, -.75, .25], HAIR7), (-145, 6, .070, .025, [-.75, -.75, -.25], HAIR7)):
        _, n = hair.on(q, el); add(q, el, l, w, n + [-.2, .2, 0], e, c, bend=1.3, root=.006)
    for V, G, uv, c in L:
        n = vnorm(V, G); part('lock', V, G, np.repeat(hd, len(V), 0), c, 2, N=unit(n * .55 + unit(V - hair.C) * .45), uv=uv, g=1.)
def whip():
    """h2: the handle in his fist, plaited leather with a brass butt, along +x. s1: all of it coiled on his left hip. The lash itself is a real rope, drawn by the game (src/view/lash.ts)"""
    from rigpts import START
    w = one(1, ('h2', 1)); at = START['h2']; h = np.linspace(-.085, .150, 22); r = np.interp(h, [-.085, -.07, .06, .15], [.0165, .0145, .0135, .0085]); tube('handle', np.c_[h, 0 * h, 0 * h] + at, r, w, LEATHER, 1, 10)
    for sg in (-1, 1): t = np.linspace(0, 1, 90); q = sg * t * 2 * np.pi * 5; x = -.075 + .205 * t; rr = np.interp(x, h, r) + .0012; tube('plait', np.c_[x, rr * np.cos(q), rr * np.sin(q)] + at, .0024, w, GLOVE if sg > 0 else ASH, 1, 5)
    b, g = ball(2); part('butt', b * [.014, .019, .019] + at + [-.092, 0, 0], g, one(len(b), ('h2', 1)), BRASS, 4)
    for x in (-.070, .062, .148): tube('ferrule', np.c_[np.linspace(x - .004, x + .004, 3), np.zeros((3, 2))] + at, np.interp(x, h, r) + .003, w, BRASS, 4, 12)
    w = one(1, ('s1', 1)); at = START['s1']; t = np.linspace(0, 1, 150); q = t * 2 * np.pi * 4.5; R = .060 + .010 * np.sin(q * .9) + .012 * t; tube('coil', np.c_[R * np.cos(q) * .80, R * np.sin(q) * 1.25, .016 * np.cos(t * 9.5) + .010 * np.sin(q * .5)] + at, np.interp(t, [0, 1], [.0078, .0052]), w, LEATHER, 1, 7)
    tube('coilhandle', np.c_[np.linspace(-.020, -.045, 12), np.linspace(.070, -.140, 12), np.full(12, .022)] + at, .0120, w, LEATHER, 1, 9); part('butt', b * [.016, .012, .016] + at + [-.046, -.146, .022], g, one(len(b), ('s1', 1)), BRASS, 4); V, G = N.box(at + [-.010, .070, .006], [.011, 0, 0], [0, .020, 0], [0, 0, .026], .4); part('loop', V, G, np.repeat(w, len(V), 0), GLOVE, 1)
def one_skin():
    q = [p for p in P if p['name'] == 'skin']; k = q[0]; o = np.cumsum([0] + [len(p['V']) for p in q]); k['F'] = np.concatenate([p['F'] + i for p, i in zip(q, o)])
    for x in ('V', 'N', 'W', 'c', 'e', 'g', 'ao', 'uv', 'xa', 'xb', 'xc'): k[x] = np.concatenate([p[x] for p in q])
    P[:] = [p for p in P if p['name'] != 'skin' or p is k]
def flat():
    C.seven(SKIN7, hexc('#2c0a10'), ROSE, .22)
    for p in P:
        n = p['name']; k = len(p['c'])
        if 'teeth' in n: p['c'] = np.repeat(RUBBER[None], k, 0)
        elif n == 'skin': p['c'] = np.repeat(SKIN7[None], k, 0)
        elif n == 'wrap-fore': p['c'] = np.repeat(GLOVE[None], k, 0); p['part'] = 1; p['uv'][:] = 1
def plan(name, ps):
    r, m, mir, deg = C.plan(name, ps); r = dict(coat=.42, tail=.5, rib=.9, shirt=.34, skin=.5, trousers=.32, bootL=.3, bootR=.3, lock=.85, scarf=.7, hood=.55, coil=.45, plait=.45, chain=.7, pouchbag=.5, pouchlid=.5, watch=.5, dial=.5, butt=.5).get(name, r if name in ('head', 'headopen') or name.startswith('helper') else .8); return r, m, name in ('head', 'headopen', 'skin', 'helper-upper-teeth', 'helper-lower-teeth'), 45 if ps[0]['part'] == 4 else 60 if ps[0]['part'] == 1 else deg
if __name__ == '__main__':
    t0 = time.time(); a, W, F = C.skin(); SK = Skin(a, F, W); Sh, K, B = clothes(); bandana(Sh); loot(B); hairs(); whip(); P[:] = [p for p in P if p['name'] != 'wrap-shin']; print('built', time.time() - t0); C.bake()
    for p in P:
        if p['name'] in ('coat', 'tail', 'rib', 'shirt', 'scarf', 'hood'): p['ao'] = np.maximum(p['ao'], .5)
        if p['name'] in ('handle', 'plait', 'butt', 'coil', 'ferrule', 'coilhandle', 'loop'): p['ao'] = np.maximum(p['ao'], .7)
    for p in P:
        if p['name'] in ('head', 'headopen'): p['ao'] = np.where((np.abs(p['V'][:, 2]) < .022) & (p['V'][:, 1] > 1.622) & (p['V'][:, 1] < 1.643), 1, p['ao'])  # no smudges between nose and lip
    one_skin(); undress(lambda c, t: (t > WR - .10) & (np.abs(c[:, 2]) > .19) | (c[:, 1] > 1.44) & (np.abs(c[:, 2]) < .12)); flat(); clean.recipe(P, plan, [SKIN7, ROSE, hexc('#2c0a10'), hexc('#b75450'), HAIR7, EMBER, COAT, COAT * 1.25, COAT * .62, LINING, RED, DEEP, JEAN, PATCH, SKIN7 * .8, ASH, BRASS, STEEL, LEATHER, LEATHER * 1.35, RUBBER, GLOVE], ('head', 'headopen', 'skin', 'lock', 'scalp')); import collections; k_ = collections.Counter(); [k_.update({p['name']: len(p['F'])}) for p in P]; print(k_.most_common(14), sum(k_.values())); C.write('leto', f'{C.here}/../../src/view/models/leto.ts'); print('done', time.time() - t0)
    if 'clay' in sys.argv:
        import clay; clay.reset(); [clay.add(p['name'], p['V'], f.tolist(), tuple(c ** 2.2)) for p in P if p['name'] != 'headopen' for cs, iv in [np.unique(np.round(p['c'][p['F'][:, 0]], 3), axis=0, return_inverse=True)] for c, f in [(cs[k], p['F'][iv.ravel() == k]) for k in range(len(cs))]]; clay.sheet('/tmp/w/clay-leto.png', [(-25, 1.02, 2.2), (-155, 1.25, 1.1), (-20, 1.50, .95)], (520, 760))
