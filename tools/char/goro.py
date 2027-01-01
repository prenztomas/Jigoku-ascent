"""Assembles Goro, who guards the Kaimaren's door: a sleeveless black coat lined in red over a bare chest and a wrapped belly, a red rope for a belt, a tied-up mane and a full beard."""
import bpy, goro_shape, time, numpy as np, body, head, hair, char as C
from tailor import *
import clean
C.SKIN = hexc('#b9835f'); C.MOUTH, C.TEETH, C.LIPS = -.008, .0045, '#94503e'
SKIN7, LIP, HAIR7, COAT, RED, GOLD, CREAM, TROU, BOOT = map(hexc, ('#bd8762', '#94503e', '#17131a', '#25202b', '#a81f2a', '#d8a43c', '#e6dcc6', '#37303f', '#1a1519'))
WR = D['upper'] + D['fore']
def beard():
    """the jaw itself thickened, so it moves with every expression. The game paints it"""
    for p in P:
        if p['name'] not in ('head', 'headopen'): continue
        v = p['V']; az, jw = np.abs(v[:, 2]), .008 * (p['name'] == 'headopen'); top = np.interp(az, [.024, .040], [1.637, 1.613]); top = top + (1.668 - top) * S(.098, .045, v[:, 0]) - jw; lip = np.hypot((v[:, 1] - 1.6062 + jw * .6) / .0085, v[:, 2] / .0275)
        m = S(top + .004, top - .012, v[:, 1]) * S(1.0, 1.7, lip) * S(.025, .045, v[:, 0]) * S(1.548 - jw * 2, 1.566 - jw * 2, v[:, 1]); d = .0055 + .0125 * np.exp(-((v[:, 1] - 1.572) / .019) ** 2 - (v[:, 2] / .046) ** 2) + .0030 * noise(v[:, 1] * 150 + v[:, 2] * 130, 6); p['V'] = v + p['N'] * (d * m)[:, None]
def coat(a, W, F):
    open_ = lambda y: np.interp(y, [.98, 1.15, 1.34, 1.46, 1.56], [.135, .118, .092, .070, .062])
    K = layer('coat', a, W, F, lambda c, arm, t: (arm < .62) & (c[:, 1] > .985) & (c[:, 1] < 1.545) & ~((c[:, 1] > 1.47) & (np.hypot(c[:, 0] - .004, c[:, 2]) < .098)) & ~((c[:, 0] > -.01) & (np.abs(c[:, 2]) < open_(c[:, 1]))), .023, COAT, soft=12, inside=RED, t=.006); B = CE.Torso(a, W, F)
    X, w, out = skirts('skirts', B, 1.05, .50, .62, .13, 7, .026, COAT, RED, off=.030, hem=lambda t: .035 * np.cos(t) + .02 * np.sin(t * 5)); NN = CE.norms(X, False, out); CE.trim('hem', X, NN, w, (slice(None), slice(23, 25)), .003, .004)
    return K, B
def belly(a, W, F):
    K = layer('sarashi', a, W, F, lambda c, arm, t: (arm < .3) & (c[:, 1] > .965) & (c[:, 1] < 1.205), .013, CREAM, soft=6, wrinkle=.0015); P[-1]['part'] = 3; return K
def belt(B):
    """a red shrine rope as thick as a wrist, knotted in front, with two heavy ends"""
    th = np.linspace(0, 2 * np.pi, 150, endpoint=False); w = one(1, ('hips', .8), ('spine', .2)); r0 = .017
    for k in range(3):
        p = B.at(1.022 + r0 * np.sin(th * 13 + k * 2.094), th, .044 + r0 * np.cos(th * 13 + k * 2.094)); m = 6; a_ = np.linspace(0, 2 * np.pi, m, endpoint=False); T = unit(np.roll(p, -1, 0) - np.roll(p, 1, 0)); s = unit(np.cross(T, [0, 1., 0])); v = np.cross(s, T); X = (p[:, None] + (s[:, None] * np.cos(a_)[None, :, None] + v[:, None] * np.sin(a_)[None, :, None]) * .0165); n = len(p)
        G = np.array([f for i in range(n) for j in range(m) for f in ([i * m + j, i * m + (j + 1) % m, ((i + 1) % n) * m + (j + 1) % m], [i * m + j, ((i + 1) % n) * m + (j + 1) % m, ((i + 1) % n) * m + j])]); X = X.reshape(-1, 3); part('rope', X, N.fix(X, G, X - np.repeat(p, m, 0)), np.repeat(w, len(X), 0), RED, 1)
    o = B.at(1.020, 0., .072); b, g = ball(2)
    for d, r in (((0, 0, 0), (.030, .036, .042)), ((-.004, .014, .036), (.024, .024, .030)), ((-.004, -.012, -.036), (.024, .024, .030))): part('knot', b * r + o + d, g, np.repeat(w, len(b), 0), RED, 1)
    for s, l in ((-1, .25), (1, .31)):
        t = np.linspace(0, 1, 26); p = o + np.c_[.012 + .03 * t, -.03 - l * t, s * (.018 + .035 * t)]
        for k in range(2): q = p + np.c_[.0085 * np.cos(t * 26 + k * np.pi), 0 * t, .0085 * np.sin(t * 26 + k * np.pi)]; CE.sweep('ropeend', q, [0, 0, 1], .0115, .0115, hang(q[None])[0], RED, 1)
        e = p[-1]; [CE.sweep('tassel', np.array([e, e + [.006 * np.cos(x), -.04, .006 * np.sin(x)], e + [.022 * np.cos(x), -.095, .022 * np.sin(x)]]), [np.sin(x), 0, -np.cos(x)], .008, .004, hang(e[None, None])[0], RED, 1) for x in np.linspace(0, 2 * np.pi, 8, endpoint=False)]; part('cap', b * [.017, .014, .017] + e, g, np.repeat(hang(e[None, None])[0], len(b), 0), GOLD, 4)
def hairs(a, W, F):
    hair.C, hair.R = np.array([.050, 1.7085, 0]), np.array([.1115, .0930, .0800]); hd = one(1, ('head', 1)); cp = W[:, BI['head']][F].min(1) > .6; cen = a[F].mean(1); az = np.degrees(np.arctan2(np.abs(cen[:, 2]), cen[:, 0] - .05)); line = np.interp(az, [0, 25, 45, 60, 72, 85, 97, 112, 135, 180], [1.768, 1.766, 1.755, 1.728, 1.690, 1.655, 1.690, 1.672, 1.626, 1.606]); n0 = vnorm(a, F)
    V, G, n = compact(a, F[cp & (cen[:, 1] > line) & (np.abs(cen[:, 2]) < .0840)], n0); part('scalp', V + n * .004, G, np.repeat(hd, len(V), 0), HAIR7, 2, uv=np.zeros((len(V), 2)), g=.3); L = []; r = np.random.default_rng(9); j = lambda k: r.uniform(-k, k); knot = np.array([-.045, 1.835, 0])
    # everything dragged up and back into a knot, by someone who does it without a mirror
    for el, azs, l, w in ((22, (68, 92, 116, 140, 164, 180, -164, -140, -116, -92, -68), .190, .036), (40, (-58, -36, -14, 8, 30, 52, 76, 100, 126, 152, 178, -154, -128, -102, -78), .160, .034), (4, (110, 134, 158, 180, -158, -134, -110), .190, .032)):
        for q in azs: p_, n = hair.on(q, el); d = unit(knot - p_); L.append(hair.lock(q + j(3), el + j(3), l * (1 + j(.06)), w, n * .30 + d, d - n * .55, bend=1.0, twist=j(.12), wave=.03))
    for q, el, l, w in ((-34, 34, .100, .012), (22, 38, .085, .010), (74, 14, .11, .016), (-76, 14, .115, .016)): _, n = hair.on(q, el); L.append(hair.lock(q, el, l, w, n * .8 + [0, .5, 0], [.25, -1.1, 0], bend=2.1, thick=.32, wave=.05))
    for i in range(11):  # the brush above the tie
        x = i / 11 * 2 * np.pi; t = np.linspace(0, 1, 10); l = .105 * (1 + j(.25)); L.append(hair.strip(knot + np.c_[np.cos(x) * .012 - .030 * t - .055 * t ** 2 + np.cos(x) * .040 * t, .006 + l * np.sin(t * 1.9) * .9, np.sin(x) * (.010 + .055 * t)], .021, .5, 0., 2.2))
    for i, (V, G, uv) in enumerate(L):
        n = vnorm(V, G); c = unit(V - hair.C); part('lock', V, G, np.repeat(hd, len(V), 0), HAIR7, 2, N=unit(n * .6 + c * .4), uv=uv, g=1.)
    q = np.linspace(0, 2 * np.pi, 21)
    for y in (-.010, .002, .013): CE.sweep('tie', knot + np.c_[.026 * np.cos(q), 0 * q + y, .026 * np.sin(q)], [0, 1, 0], .0070, .0070, hd, RED, 1)
def flat():
    C.seven(SKIN7, hexc('#2c0a10'), LIP, .22)
    for p in P:
        n = p['name']; k = len(p['c'])
        if 'teeth' in n: p['c'] = np.repeat(CREAM[None], k, 0)
        elif n == 'skin': p['c'] = np.repeat(SKIN7[None], k, 0)
        elif n in ('wrap-fore', 'sarashi'): p['c'] = np.repeat(CREAM[None], k, 0)
        elif n.startswith('boot'): p['c'] = np.repeat(BOOT[None], k, 0)
def plan(name, ps):
    r, m, mir, deg = C.plan(name, ps); r = dict(coat=.5, skirts=.6, skin=.75, trousers=.4, rope=.6, bootL=.4, bootR=.4, lock=.9, sarashi=.35, knot=.6, tassel=.5).get(name, r if name in ('head', 'headopen', 'wrap-fore') or name.startswith('helper') else .7); return r, m, name in ('head', 'headopen', 'skin', 'helper-upper-teeth', 'helper-lower-teeth'), 45 if ps[0]['part'] == 4 else 60 if ps[0]['part'] == 1 else deg
def wide(ps, k, y1=.99):
    """a bigger man's legs: the cloth stands further from the middle of each leg"""
    for p in ps: V = p['V']; s = np.sign(V[:, 2]); u = S(y1, .84, V[:, 1]); z0 = s * D['hipW'] * u; V[:, 2] = z0 + (V[:, 2] - z0) * k; V[:, 0] *= k; p['N'] = vnorm(V, p['F'])
if __name__ == '__main__':
    t = time.time(); a, W, F = C.skin(); beard(); K, B = coat(a, W, F); belly(a, W, F); belt(B); k = len(P); trousers(a, W, F, TROU); wide(P[k:], 1.24); N.BOOT, N.SOLE = BOOT, BOOT; k = len(P); N.boots(a); P[k:] = [p for p in P[k:] if p['name'].startswith('boot') and p['name'] != 'bootstrap']; wide(P[k:], 1.18); [p.update(g=0 * p['g'], uv=np.ones_like(p['uv'])) for p in P[k:]]; hairs(a, W, F); print('built', time.time() - t); C.bake()
    for p in P:
        if p['name'] in ('coat', 'skirts', 'sarashi'): p['ao'] = np.maximum(p['ao'], .5)
    P[:] = [p for p in P if p['name'] != 'wrap-shin']; undress(lambda c, t: (t > -.012) & (np.abs(c[:, 2]) > .19) | (c[:, 1] > 1.478) | (c[:, 0] > .0) & (c[:, 1] > 1.192) & (np.abs(c[:, 2]) < np.interp(c[:, 1], [1.15, 1.34, 1.46], [.142, .118, .098]))); flat(); clean.recipe(P, plan, [SKIN7, LIP, hexc('#2c0a10'), hexc('#b75450'), HAIR7, COAT, RED, GOLD, CREAM, TROU, BOOT], ('head', 'headopen', 'skin', 'lock', 'scalp')); C.write('goro', f'{C.here}/../../src/view/models/goro.ts'); print('done', time.time() - t)
