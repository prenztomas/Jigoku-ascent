"""Assembles the Station Master as he was in life: a long midnight-violet railway coat with gold buttons, a red cap, white gloves, a silver moustache and a brass monocle."""
import bpy, conductor_shape, time, numpy as np, body, head, hair, char as C
from tailor import *
import clean; clean.MORE = 1.2  # there is a lot of them already
C.SKIN, C.LIPS, C.MOUTH, C.TEETH = hexc('#ecc7b0'), '#c08072', -.001, 0.
SKIN7, ROSE, SILVER, VIOLET, RED, GOLD, CREAM, BLACK, TEAL = map(hexc, ('#f0cdb8', '#c98274', '#b9aee0', '#34305f', '#b3202c', '#e2ae45', '#efe8dc', '#1b1926', '#35c9b8'))
WR = D['upper'] + D['fore']
def coat(a, W, F):
    K = layer('coat', a, W, F, lambda c, arm, t: (arm < .5) & (c[:, 1] > .975) & (c[:, 1] < 1.526) & ~((c[:, 1] > 1.430) & (np.hypot(c[:, 0] - .004, c[:, 2]) < .084)) | (arm >= .5) & (t < WR - .004), .017, VIOLET, inside=RED); B = CE.Torso(a, W, F)
    X, w, out = skirts('skirts', B, 1.03, .40, .16, .115, 9, .020, VIOLET, RED, off=.026, hem=lambda t: .03 * np.cos(t)); NN = CE.norms(X, False, out); CE.trim('skirthem', X, NN, w, (slice(None), slice(23, 25)), .003, .004)
    for k in ((1, 3), (118, 120)): CE.trim('skirtedge', X, NN, w, (slice(*k), slice(None)), .003, .004)
    # the front: a red-lined plastron edged in gold braid, two rows of buttons
    y = np.linspace(1.423, 1.052, 24); edge = lambda y: np.interp(y, [1.047, 1.174, 1.330, 1.423], [.050, .060, .098, .088]); q = np.linspace(-1, 1, 11); G_ = np.array([[K.front(v, u * edge(v)) [0] for v in y] for u in q]); o = np.zeros_like(G_); o[..., 0] = 1; Np = CE.norms(G_, False, o)
    for _ in range(3): G_[:, 1:-1] = (G_[:, :-2] + 2 * G_[:, 1:-1] + G_[:, 2:]) / 4
    CE.sheet('plastron', G_ + Np * .006, False, o, K.weights(G_.reshape(-1, 3)).reshape(11, 24, -1), VIOLET, 1, .004)
    for s in (-1, 1): K.braid('braid', [(v, s * edge(v)) for v in y], .0042, GOLD, .009); [K.button(v, s * (edge(v) - .020), .0125, GOLD) for v in np.linspace(1.374, 1.091, 5)]
    # lapels folded back at the top, showing the red
    for s in (-1, 1):
        r = [(np.array([v, s * z0]), np.array([v2, s * z1])) for v, z0, v2, z1 in ((1.438, .040, 1.446, .070), (1.409, .024, 1.409, .092), (1.369, .012, 1.348, .078), (1.325, .004, 1.311, .022))]; pts = np.array([[K.front(*(p + (e - p) * u))[0] for u in np.linspace(0, 1, 5)] for p, e in r]); pts = np.array([[np.interp(np.linspace(0, 3, 10), range(4), pts[:, j, k]) for k in range(3)] for j in range(5)]).transpose(0, 2, 1); o2 = np.zeros_like(pts); o2[..., 0] = 1; CE.sheet('lapel', pts + [.012, 0, 0], False, o2, K.weights(pts.reshape(-1, 3)).reshape(5, 10, -1), RED, 1, .005); CE.sweep('lapeledge', pts[-1] + [.0145, 0, 0], [0, .5, s], .0032, .0026, K.weights(pts[-1]), GOLD, 4)
    # shoulder boards, with a fringe of gold
    for s, S_ in ((-1, 'L'), (1, 'R')):
        z = np.linspace(.095, .222, 8); h = [x for x in (K.hit((-.012, 1.7, s * v), (0, -1, 0)) for v in z) if x]; p = np.array([x[0] for x in h]) + [0, .007, 0]; w_ = K.weights(p); CE.sweep('board', p, [1, 0, 0], .034, .005, w_, RED, 1); [CE.sweep('boardedge', p + [k * .033, .003, 0], [1, 0, 0], .0042, .004, w_, GOLD, 4) for k in (-1, 1)]; CE.sweep('boardend', np.array([p[-1] + [x, .001 - .25 * x * x * 8, 0] for x in np.linspace(-.042, .042, 9)]), [0, 1, s * .4], .012, .007, w_[-1:], GOLD, 4)
        b, g = ball(1); q0 = p[2] + [0, .008, 0]; part('button', b * [.011, .006, .011] + q0, g, np.repeat(w_[2:3], len(b), 0), GOLD, 4)
    # on his back, the driving wheel
    for r, wd in ((.088, .0055), (.030, .0045)): t = np.linspace(0, 2 * np.pi, 33); K.braid('wheel', [(1.272 + r * np.sin(x), r * np.cos(x)) for x in t], wd, GOLD, .004, back=True)
    for i in range(8): x = i * np.pi / 4; K.braid('wheel', [(1.272 + r * np.sin(x), r * np.cos(x)) for r in np.linspace(.030, .088, 5)], .0036, GOLD, .003, back=True)
    cuff('cuff', WR - .098, WR - .002, .0530, .0590, RED); cuff('cuffline', WR - .104, WR - .094, .0545, .0550, GOLD, 4); cuff('cuffline', WR - .012, WR + .002, .0605, .0615, GOLD, 4); [cuff('cuffline', WR - x, WR - x + .006, .0570, .0580, GOLD, 4) for x in (.074, .058)]
    # a braided cord from his right shoulder to the third button, a second one hanging lower: only on that side
    for low, y1 in ((.030, 1.306), (.075, 1.234)):
        A_, B_ = K.hit((.030, 1.7, .170), (0, -1, 0))[0], K.front(y1, .072)[0]; t = np.linspace(0, 1, 60); p = A_ + (B_ - A_) * t[:, None] - np.array([0, 1, 0]) * (low * np.sin(np.pi * t))[:, None]; h = [K.front(v[1], v[2]) for v in p]; p[:, 0] = [max(v[0], x[0][0] + .008) if x else v[0] for v, x in zip(p, h)]; [p.__setitem__((slice(1, -1), 0), (p[:-2, 0] + 2 * p[1:-1, 0] + p[2:, 0]) / 4) for _ in range(5)]; w_ = K.weights(p)
        for k in (0, np.pi): CE.sweep('aiguille', p + np.c_[.0032 * np.cos(t * 95 + k), .0032 * np.sin(t * 95 + k), 0 * t], [0, .7, .7], .0032, .0032, w_, GOLD, 4)
    # gold fringe under the ends of the shoulder boards
    for s in (-1, 1):
        for x in np.linspace(-.044, .024, 9):
            h = K.hit((x, 1.7, s * .226), (0, -1, 0))
            if h: p = h[0] + [0, .008, 0]; CE.sweep('fringe', np.array([p, p + [0, -.012, s * .008], p + [0, -.032, s * .014]]), [1, 0, 0], .0034, .0034, K.weights(p[None]), GOLD, 4)
    # pocket flaps on the skirts, piped in gold with a button
    for i in (24, 97):
        g = X[i - 5:i + 6, 5:9] + NN[i - 5:i + 6, 5:9] * .006; wg = w[i - 5:i + 6, 5:9]; CE.sheet('flap', g, False, NN[i - 5:i + 6, 5:9], wg, VIOLET * 1.096, 1, .004); CE.sweep('flapline', g[:, -1] + NN[i - 5:i + 6, 8] * .003, [0, 1, 0], .0030, .004, wg[:, -1], GOLD, 4); b_, g_ = ball(1); part('button', b_ * .0085 + g[5, 2] + NN[i, 7] * .006, g_, np.repeat(wg[5:6, 2], len(b_), 0), GOLD, 4)
    return K, B
def neckline(a, F, K):
    w = one(1, ('neck', .6), ('chest', .4))[0]; an = np.linspace(-np.pi, np.pi, 60, endpoint=False); c = .5 + .5 * np.cos(an); y = 1.504 - .020 * c; r = np.clip(N.around(a, F, an, y + .012), .055, .080 + .014 * c); out = np.stack([np.cos(an), 0 * an, np.sin(an)], -1)
    def band(name, prof, col, pt=1): X = np.stack([np.stack([.005 + (r + o) * np.cos(an), y + v, (r + o) * np.sin(an)], -1) for v, o in prof], 1); CE.sheet(name, X, True, np.broadcast_to(out[:, None], X.shape), np.broadcast_to(w, (*X.shape[:2], len(w))), col, pt, .004)
    band('stand', ((-.046, .044), (-.022, .0230), (.012, .0150), (.040, .0165)), VIOLET); band('standline', ((.036, .0180), (.0400, .0195), (.0435, .0180)), GOLD, 4); band('standline', ((-.050, .047), (-.046, .048), (-.042, .043)), GOLD, 4); band('shirt', ((.020, .0090), (.047, .0100)), CREAM)
    # a white neckcloth, and a teal stone the colour of the eye he had
    x0 = K.front(1.472, 0)[0][0] + .006; on = lambda X, o: np.stack([[[max(v[0], (K.front(v[1], v[2]) or [[0]])[0][0] + o), v[1], v[2]] for v in q] for q in X])
    for i, (y1, l, wd, out_) in enumerate(((1.467, .088, .027, .001), (1.473, .068, .027, .008), (1.479, .044, .024, .015))):  # three tiers of pleated linen
        u, v = np.meshgrid(np.linspace(-1, 1, 25), np.linspace(0, 1, 8), indexing='ij'); f = np.sin(u * 3.5 * np.pi + i); J = np.stack([x0 + out_ + .016 * np.sin(v * 1.8) + .0045 * f * v ** .7 - .010 * u ** 2, y1 - l * v * (1 - .22 * u ** 2) - .004 * f * v, u * wd * (.26 + .74 * v ** .8)], -1); J = on(J, .004 + .005 * i + .004 * (1 + np.sin(i))); J[..., 0] += .0035 * f * v; o_ = np.zeros_like(J); o_[..., 0] = 1; CE.sheet('cravat', J, False, o_, np.broadcast_to(w, (25, 8, len(w))), CREAM, 1, .003)
    V_, G_ = N.box(np.array([x0 + .014, 1.478, 0]), [.011, 0, 0], [0, .0125, 0], [0, 0, .0135], .35); part('cravat', V_, G_, np.repeat(w[None], len(V_), 0), CREAM, 1)
    b_, g_ = ball(2); part('gem', b_ * [.006, .0085, .0085] + [x0 + .025, 1.478, 0], g_, np.repeat(w[None], len(b_), 0), TEAL, 4, e=.5); q = np.linspace(0, 2 * np.pi, 21); CE.sweep('badge', np.c_[0 * q + x0 + .024, 1.478 + .0108 * np.sin(q), .0108 * np.cos(q)], [1, 0, 0], .0026, .0026, w[None], GOLD, 4)
def belt(a, W, F, B):
    """a twist of shrine rope, paper talismans, and the watch that stopped"""
    th = np.linspace(0, 2 * np.pi, 220, endpoint=False); w = one(1, ('hips', .75), ('spine', .25)); hip = one(1, ('hips', 1))
    for k in range(3):
        p = B.at(1.035 + .013 * np.sin(th * 14 + k * 2.094), th, .040 + .013 * np.cos(th * 14 + k * 2.094)); m = 6; a_ = np.linspace(0, 2 * np.pi, m, endpoint=False); T = unit(np.roll(p, -1, 0) - np.roll(p, 1, 0)); u = np.array([0, 1., 0]); s = unit(np.cross(T, u)); v = np.cross(s, T); X = (p[:, None] + (s[:, None] * np.cos(a_)[None, :, None] + v[:, None] * np.sin(a_)[None, :, None]) * .0125); n = len(p); G = np.array([f for i in range(n) for j in range(m) for f in ([i * m + j, i * m + (j + 1) % m, ((i + 1) % n) * m + (j + 1) % m], [i * m + j, ((i + 1) % n) * m + (j + 1) % m, ((i + 1) % n) * m + j])]); X = X.reshape(-1, 3); part('rope', X, N.fix(X, G, X - np.repeat(p, m, 0)), np.repeat(w, len(X), 0), CREAM, 1)
    for t, l in ((.42, .125), (-.80, .135), (1.55, .115), (-1.7, .125)):
        o = B.at(1.022, t, .058); d = np.array([np.cos(t), 0, np.sin(t)]); s = np.array([-d[2], 0, d[0]]); q = np.linspace(0, 1, 6); p = o + d * (.012 * np.sin(q * 3))[:, None] + np.array([0, -1, 0]) * (q * l)[:, None] + d * (q * .020)[:, None]; w_ = hang(p[None])[0]; CE.sweep('ticket', p, s, .0235, .0018, w_, CREAM, 1); CE.sweep('ticketband', p[1:3] + d * .0026, s, .0165, .0012, w_[1:3], RED, 1); CE.sweep('ticketband', p[3:5] + d * .0026, s, .0060, .0012, w_[3:5], BLACK, 1)
    # the watch on its chain, at his left hip in front
    t = -.36; o = B.at(.930, t, .064); d = np.array([np.cos(t), 0, np.sin(t)]); s = np.array([-d[2], 0, d[0]]); a_ = np.linspace(0, 2 * np.pi, 24, endpoint=False); L = ((0, .010), (.80, .010), (.82, .014), (1, .012), (1, -.002)); hw = hang(o[None, None])[0]
    X = np.array([o + (s * np.cos(x) + np.array([0, 1, 0]) * np.sin(x)) * .034 * k + d * z for x in a_ for k, z in L]); G = N.fix(X, grid(24, 5, True), X - o + d * .01); part('watch', X, G, np.repeat(hw, len(X), 0), np.array([CREAM if k < .81 else GOLD for x in a_ for k, z in L]), 4)
    for g, l in ((-2.2, .024), (-2.35, .018)): v = (s * np.cos(g) + np.array([0, 1, 0]) * np.sin(g)); CE.sweep('hand', np.array([o + d * .0125 + v * k for k in np.linspace(0, l, 4)]), np.cross(d, v), .0018, .0012, hw, BLACK, 4)
    b, g = ball(1); [part('chain', b * [.0062, .0082, .0062] + p, g, np.repeat(hang(p[None, None])[0], len(b), 0), GOLD, 4) for p in np.linspace(B.at(1.02, t, .060), o + [0, .042, 0], 6)]
def cap():
    """a railwayman's cap: red crown, black band, gold braid, a wheel for a badge"""
    hd = one(1, ('head', 1)); o = np.array([.040, 1.758, 0]); n = 48; th = np.linspace(0, 2 * np.pi, n, endpoint=False); c, s = np.cos(th), np.sin(th); tilt = np.radians(7); M = np.array([[np.cos(tilt), -np.sin(tilt), 0], [np.sin(tilt), np.cos(tilt), 0], [0, 0, 1]])
    def lay(name, prof, col, pt=1): X = np.stack([np.stack([rx * c + dx, 0 * c + y + up * c, rz * s], -1) for rx, rz, y, dx, up in prof], 1) @ M.T + o; out = np.stack([c, 0 * c + .2, s], -1)[:, None] * np.ones((1, len(prof), 1)); G = N.fix(X.reshape(-1, 3), grid(n, len(prof), True), out.reshape(-1, 3)); V = X.reshape(-1, 3); part(name, V, G, np.repeat(hd, len(V), 0), col, pt)
    lay('capband', ((.1180, .1000, -.010, 0, 0), (.1215, .1035, -.008, 0, 0), (.1215, .1035, .034, 0, .004), (.1190, .1010, .036, 0, .004)), BLACK); lay('capline', ((.1220, .1040, -.006, 0, 0), (.1245, .1065, -.004, 0, 0), (.1245, .1065, .003, 0, 0), (.1220, .1040, .005, 0, 0)), GOLD, 4); lay('capline', ((.1220, .1040, .028, 0, .004), (.1250, .1070, .030, 0, .004), (.1250, .1070, .038, 0, .004), (.1200, .1020, .040, 0, .004)), GOLD, 4)
    lay('capcrown', ((.1190, .1010, .034, 0, .004), (.1330, .1150, .050, 0, .006), (.1500, .1330, .070, 0, .010), (.1560, .1390, .082, 0, .013), (.1520, .1350, .092, 0, .014), (.1280, .1130, .098, 0, .012), (.0800, .0700, .096, 0, .008), (.0010, .0010, .092, 0, 0)), RED); lay('cappipe', ((.1545, .1375, .078, 0, .012), (.1590, .1420, .080, 0, .013), (.1590, .1420, .085, 0, .013), (.1545, .1375, .087, 0, .013)), GOLD, 4)
    t = np.linspace(-1.02, 1.02, 25); q = np.linspace(0, 1, 6); e = np.cos(t / 1.02 * np.pi / 2) ** .6; X = np.stack([np.stack([(.1215 + .062 * e * k) * np.cos(t), -.004 - .034 * e * k ** 1.3 - .012 * k * np.abs(t) ** 2 * 0, (.1035 + .030 * e * k) * np.sin(t)], -1) for k in q], 1) @ M.T + o; up = np.zeros_like(X); up[..., 1] = 1; CE.sheet('visor', X, False, up, np.broadcast_to(hd[0], (25, 6, len(C.NAMES))), BLACK, 1, .004); CE.sweep('visoredge', X[:, -1], [0, 1, 0], .0035, .0035, hd, GOLD)
    p = np.array([.1255, .016, 0]) @ M.T + o
    for r, w in ((.0235, .0035), (.0085, .0040)): a_ = np.linspace(0, 2 * np.pi, 25); CE.sweep('badge', np.array([p + [.004, r * np.sin(x), r * np.cos(x)] for x in a_]), np.array([[0, np.sin(x), np.cos(x)] for x in a_]), w, .003, hd, GOLD)
    for i in range(4): x = i * np.pi / 4; v = np.array([0, np.sin(x), np.cos(x)]); CE.sweep('badge', np.array([p + [.003, 0, 0] + v * k for k in np.linspace(-.022, .022, 5)]), np.cross([1, 0, 0], v), .0022, .0022, hd, GOLD)
def hairs(a, W, F):
    hair.C, hair.R = np.array([.050, 1.7085, 0]), np.array([.1085, .0915, .0790]); hd = one(1, ('head', 1)); cp = W[:, BI['head']][F].min(1) > .6; cen = a[F].mean(1); az = np.degrees(np.arctan2(np.abs(cen[:, 2]), cen[:, 0] - .05)); line = np.interp(az, [0, 25, 50, 68, 80, 95, 112, 135, 180], [1.757, 1.756, 1.747, 1.722, 1.690, 1.700, 1.680, 1.630, 1.612]); n0 = vnorm(a, F); V, G, n = compact(a, F[cp & (cen[:, 1] > line) & (np.abs(cen[:, 2]) < .0800)], n0); part('scalp', V + n * .0035, G, np.repeat(hd, len(V), 0), SILVER, 2, uv=np.zeros((len(V), 2)), g=.3); L = []; r = np.random.default_rng(4); j = lambda k: r.uniform(-k, k); B = np.array([-1., 0, 0])
    # combed straight back over the ears and gathered at the nape, not a hair out of place, except one
    for el, azs, l, w, fall in ((24, (74, 92, 112, 134, 156, 180, -156, -134, -112, -92, -74), .135, .031, -.42), (6, (98, 118, 140, 164, 180, -164, -140, -118, -98), .110, .029, -.55), (-12, (120, 142, 166, -166, -142, -120), .085, .025, -.6)):
        for q in azs: z = np.sin(np.radians(q)); _, n = hair.on(q, el); L.append(hair.lock(q + j(3), el + j(2), l * (1 + j(.08)), w, n * .35 + B * .8, B + [0, fall, -z * .75], bend=1.2, twist=j(.15), wave=.04))
    for s in (-1, 1):
        for q, el, l, w in ((62, 26, .100, .0155), (72, 20, .100, .0165)): _, n = hair.on(s * q, el); L.append(hair.lock(s * q, el, l, w, n * .6 + [.05, -.2, 0], [-.42, -1, -s * .05], bend=2., thick=.32, wave=.03))
    o = np.array([-.062, 1.640, 0])  # a short tail
    for i, (dz, l, w) in enumerate(((0, .20, .023), (-.012, .17, .019), (.012, .18, .019))): t = np.linspace(0, 1, 12); L.append(hair.strip(o + np.c_[-.030 * np.sin(t * 1.9) - .030 * t, -l * t ** 1.2, dz * (1 + 1.6 * t)], w, .5, 0., 2.4))
    for i, (V, G, uv) in enumerate(L):
        n = vnorm(V, G); c = unit(V - hair.C); part('lock', V, G, np.repeat(hd, len(V), 0), SILVER, 2, N=unit(n * .6 + c * .4), uv=uv, g=1.)
    b, g = ball(1); part('ribbon', b * [.013, .010, .019] + o + [-.004, .002, 0], g, one(len(b), ('head', 1)), RED, 4)
    # the moustache: it grows out of the groove under his nose, is fullest halfway along each wing, and is waxed into a point that curls up past the corners of his mouth. Five locks a side, the top one longest
    f = Skin(a, F[cp], W); t = np.linspace(0, 1, 18)
    for s in (-1, 1):
        for k, (y0, dz, sag, up, w, lift) in enumerate(((1.6400, .0455, .0070, .0175, .0060, .0080), (1.6368, .0425, .0082, .0135, .0064, .0076), (1.6334, .0365, .0080, .0080, .0060, .0068), (1.6306, .0280, .0062, .0030, .0050, .0056), (1.6405, .0200, .0030, .0010, .0042, .0100))):
            z = .0016 + dz * t; y = y0 - sag * np.sin(np.pi * np.minimum(t * 1.05, 1) ** .75) + up * np.clip((t - .52) / .48, 0, 1) ** 1.9; p = np.array([f.front(yy, s * min(zz, .041))[0] for yy, zz in zip(np.clip(y, 1.626, 1.643), z)]); [p.__setitem__((slice(1, -1), 0), (p[:-2, 0] + 2 * p[1:-1, 0] + p[2:, 0]) / 4) for _ in range(6)]
            p[:, 0] = np.where(z > .041, p[:, 0] - .10 * (z - .041), p[:, 0]) + .0020 + lift * np.sin(np.pi * np.clip(t * .9 + .08, 0, 1)) ** .7 + .005 * t ** 3; p[:, 1], p[:, 2] = y, s * z; V, G, uv = hair.strip(p, w, .75, 0., 2.2, (1, .12, 0)); part('moustache', V, G, np.repeat(hd, len(V), 0), SILVER * (.74 if k % 2 else 1), 2, uv=uv, g=0.)
    # the monocle, over his left eye, on a cord down to the collar
    c = np.array([f.front(1.688, -.034)[0][0] + .0115, 1.687, -.0345]); a_ = np.linspace(0, 2 * np.pi, 33); CE.sweep('monocle', np.array([c + [-.45 * abs(.021 * np.cos(x)) * (np.cos(x) > 0), .0215 * np.sin(x), -.0215 * np.cos(x)] for x in a_]), [1, 0, 0], .0030, .0022, hd, GOLD); t = np.linspace(0, 1, 14); CE.sweep('cord', np.c_[c[0] - .010 - .050 * t, c[1] - .012 - .115 * t - .018 * np.sin(np.pi * t), c[2] - .020 - .010 * np.sin(np.pi * t)], [0, 0, 1], .0011, .0011, hd, GOLD)
def flat():
    C.seven(SKIN7, hexc('#2c0a10'), ROSE, .22)
    for p in P:
        n = p['name']; k = len(p['c'])
        if n in ('head', 'headopen'): v = p['V']; p['g'] = np.maximum(p['g'], S(1.700, 1.706, v[:, 1]) * (v[:, 0] > .05))  # no ink on the brow bone: the cap leaves it bare
        if 'teeth' in n: p['c'] = np.repeat(CREAM[None], k, 0)
        elif n == 'skin': p['c'] = np.where((np.abs(p['V'][:, 2]) > .19)[:, None], CREAM, SKIN7)  # gloves
        elif n == 'wrap-fore': p['c'] = np.repeat(CREAM[None], k, 0); p['part'] = 1; p['uv'][:] = 1
        elif n.startswith('boot'): p['c'] = np.repeat(BLACK[None], k, 0)
def plan(name, ps):
    r, m, mir, deg = C.plan(name, ps); r = dict(coat=.42, skirts=.55, skin=.55, trousers=.35, rope=.45, bootL=.4, bootR=.4, lock=.9, moustache=1., cravat=.9, plastron=.6, stand=.6, button=.5).get(name, .7 if name not in ('head', 'headopen') and not name.startswith('helper') else r); return r, m, name in ('head', 'headopen', 'skin', 'helper-upper-teeth', 'helper-lower-teeth'), 45 if ps[0]['part'] == 4 else 60 if ps[0]['part'] == 1 else deg
def riding(k):
    """tall boots up to the coat's hem, with the trousers tucked in"""
    for p in P[k:]:
        V = p['V']; y = V[:, 1].copy(); m = y > .085; s = np.sign(V[:, 2]); u = np.clip((y - .085) / .16, 0, 1); V[:, 1] = np.where(m, .085 + (y - .085) * 2.05, y); V[:, 0] = np.where(m, V[:, 0] * (1 + .10 * u) - .010 * u, V[:, 0]); z0 = s * (D['hipW'] + .008); V[:, 2] = np.where(m, z0 + (V[:, 2] - z0) * (1 + .12 * u), V[:, 2]); p['N'] = vnorm(V, p['F'])
    t = next(p for p in P if p['name'] == 'trousers'); ks = ('N', 'W', 'c', 'e', 'g', 'ao', 'uv', 'xa', 'xb', 'xc'); t['V'], t['F'], *r = compact(t['V'], t['F'][t['V'][t['F']][:, :, 1].min(1) > .37], *[t[x] for x in ks]); [t.__setitem__(x, y) for x, y in zip(ks, r)]
def straps():
    '''a gold line at the top of each boot, and a strap with a buckle over the ankle'''
    for s, S_ in ((-1, 'L'), (1, 'R')):
        X = np.concatenate([p['V'] for p in P if p['name'].startswith('boot') and np.sign(p['V'][:, 2].mean()) == s]); top = X[:, 1].max(); hw = one(1, ('sh' + S_, 1))
        for y, h, c, pt, off in ((top - .012, .0055, GOLD, 4, .002), (.150, .0110, BLACK * 1.9, 1, .003)):
            q = X[np.abs(X[:, 1] - y) < .022]; m = q.mean(0); a_ = np.linspace(0, 2 * np.pi, 33); r = np.array([np.max(((q - m) * [np.cos(x), 0, np.sin(x)]).sum(1)) for x in a_]); p = np.c_[m[0] + (r + off) * np.cos(a_), 0 * a_ + y, m[2] + (r + off) * np.sin(a_)]; CE.sweep('strap', p, [0, 1, 0], h, .004, hw, c, pt)
            if pt == 1: k = p[int(4 * -s) % 32]; d = unit(k - [m[0], y, m[2]]); u = np.cross([0, 1, 0], d); CE.sweep('buckle', np.array([k + d * .004 + u * a + np.array([0, b, 0]) for a, b in ((-.013, -.014), (.013, -.014), (.013, .014), (-.013, .014), (-.013, -.014))]), d, .0026, .0026, hw, GOLD, 4)
if __name__ == '__main__':
    t = time.time(); a, W, F = C.skin(); K, B = coat(a, W, F); neckline(a, F, K); belt(a, W, F, B); trousers(a, W, F, BLACK); N.BOOT, N.SOLE = BLACK, BLACK; k = len(P); N.boots(a); riding(k); P[k:] = [p for p in P[k:] if p['name'].startswith('boot') and p['name'] != 'bootstrap']; [p.update(g=0 * p['g'], uv=np.ones_like(p['uv'])) for p in P[k:]]; straps(); cap(); hairs(a, W, F); print('built', time.time() - t); C.bake()
    for p in P:
        if p['name'] in ('coat', 'skirts', 'plastron'): p['ao'] = np.maximum(p['ao'], .5)
    P[:] = [p for p in P if p['name'] != 'wrap-shin']; undress(lambda c, t: ((np.abs(c[:, 2]) > .19) & (t > WR - .06)) | (c[:, 1] > 1.49) & (np.abs(c[:, 2]) < .12)); flat(); clean.recipe(P, plan, [SKIN7, ROSE, hexc('#2c0a10'), hexc('#b75450'), SILVER, SILVER * .74, VIOLET, VIOLET * 1.12, RED, GOLD, CREAM, BLACK, BLACK * 1.9, TEAL], ('head', 'headopen', 'skin', 'lock', 'scalp')); C.write('conductor', f'{C.here}/../../src/view/models/conductor.ts'); print('done', time.time() - t)
