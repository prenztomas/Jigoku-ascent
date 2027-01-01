"""Cloth laid straight on a body: a close layer over any part of the skin, points on its surface, and flat trims that follow it."""
import numpy as np, body, head, char as C
_was = [dict(x) for x in (body.SHAPE, body.DIM, head.K)], body.SCALE, body.build, head.anime, head.relief, C.SKIN, C.LIPS, C.MOUTH, C.TEETH
import cecilia as CE, nishoto as N  # their files set the shared body to their own shape on the way in: put back whoever was being built
[(x.clear(), x.update(y)) for x, y in zip((body.SHAPE, body.DIM, head.K), _was[0])]; body.SCALE, body.build, head.anime, head.relief, C.SKIN, C.LIPS, C.MOUTH, C.TEETH = _was[1:]
from mesh import *
D, Q, BI, P, part, one = C.D, C.Q, C.BI, C.P, C.part, C.one
ARM = ('upL', 'foL', 'haL', 'upR', 'foR', 'haR')
def layer(name, a, W, F, keep, off, c, soft=24, wrinkle=.004, t=.004, inside=None):
    """the skin where keep(centre, arm share, metres down the arm) says so, smoothed until no muscle shows and pushed out by off"""
    cen = a[F].mean(1); arm = W[F].mean(1)[:, [BI[k] for k in ARM]].sum(1); V, G, w = compact(a, F[keep(cen, arm, C.arm_t(cen))], W); e = boundary(G); lk = {}; [lk.setdefault(int(x), []).append(int(y)) for k in e for x, y in (k, k[::-1])]; ids = np.array([k for k, v in lk.items() if len(v) == 2]); nb = np.array([lk[int(k)] for k in ids])
    for _ in range(14): V[ids] += .5 * (V[nb].mean(1) - V[ids])  # an even hem
    n0 = vnorm(V, G); V0 = V.copy(); V = C.smooth(V, G, soft, .5); d = ((V0 - V) * n0).sum(1); V = V + n0 * np.maximum(d, 0)[:, None]; V = C.smooth(V, G, 6, .4); n = vnorm(V, G); s = C.arm_t(V); el = np.exp(-((s - D['upper']) / .06) ** 2) * (np.abs(V[:, 2]) > .2); an = np.arctan2(V[:, 0], V[:, 1] + np.abs(V[:, 2]) - 1.65)
    f = np.sin(s * 95 + 2 * np.sin(an * 1.3)) * el + .7 * np.sin(V[:, 1] * 75 + np.abs(V[:, 2]) * 30 + 2 * noise(np.arctan2(V[:, 2], V[:, 0]) * 2, 4)) * S(1.20, 1.06, V[:, 1]) * (np.abs(V[:, 2]) < .19); V = V + n * (off + wrinkle * f)[:, None]
    A = neighbours(G, len(V))
    for _ in range(4): w = .5 * w + .5 * (A @ w)
    uv = np.c_[np.ones(len(V)), reach(V, along(V, np.unique(boundary(G))), .04)]; ao = 1 - .5 * np.clip(-f, 0, 1); X, H, w2, ao2, uv2 = solidify(V, G, t, w, ao, uv); cc = np.repeat(np.asarray(c)[None], len(X), 0); cc[len(V):] = c if inside is None else inside; part(name, X, H, w2, cc, 1, ao=ao2, uv=uv2); return Skin(V, G, w)
class Skin:
    """rays onto a finished layer, so buttons and braid sit on the cloth and move with it"""
    def __init__(s, V, F, W): import mathutils; from mathutils.bvhtree import BVHTree; s.m = mathutils; s.V, s.W = V, W; s.T = BVHTree.FromPolygons(V.tolist(), F.tolist())
    def hit(s, o, d): p, n, *_ = s.T.ray_cast(s.m.Vector(list(map(float, o))), s.m.Vector(list(map(float, d)))); return None if p is None else (np.array(p), np.array(n) * (-1 if np.dot(n, d) > 0 else 1))
    def front(s, y, z, back=False): sg = -1 if back else 1; return s.hit((sg * .5, y, z), (-sg, 0, 0))
    def weights(s, X): return carry(s.V, X, s.W)
    def run(s, yz, off=.003, back=False):
        """points along a drawn line, laid on the front or the back"""
        q = [s.front(y, z, back) for y, z in yz]; q = [h for h in q if h]; p = np.array([h[0] for h in q]); n = np.array([h[1] for h in q])
        for _ in range(3): p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4; n[1:-1] = (n[:-2] + 2 * n[1:-1] + n[2:]) / 4
        return p + unit(n) * off, unit(n)
    def braid(s, name, yz, w, c, off=.003, t=.0025, back=False, pt=4): p, n = s.run(yz, off, back); T = unit(np.gradient(p, axis=0)); CE.sweep(name, p, np.cross(T, n), w, t, s.weights(p), c, pt)
    def button(s, y, z, r, c, back=False):
        p, n = s.front(y, z, back); b, g = ball(1); u = unit(np.cross([0, 1, 0], n)); v = np.cross(n, u); X = p + (b[:, :1] * u + b[:, 1:2] * v) * r + b[:, 2:] * n * r * .55 + n * .003; part('button', X, N.fix(X, g, X - p), np.repeat(s.weights(p[None]), len(X), 0), c, 4)
def ring(name, a, F, y, half, off, W, c, pt=4, t=.004, n=60, grow=0.):
    """a band round the body or the neck"""
    th = np.linspace(-np.pi, np.pi, n, endpoint=False); y = np.broadcast_to(np.asarray(y, float), n); r = N.around(a, F, th, y); X = np.stack([np.stack([.005 + (r + off + grow * (k + 1) / 2) * np.cos(th), y + k * half, (r + off + grow * (k + 1) / 2) * np.sin(th)], -1) for k in (-1, -.33, .33, 1)], 1); out = np.stack([np.cos(th), 0 * th, np.sin(th)], -1)[:, None] * np.ones((1, 4, 1)); CE.sheet(name, X, True, out, np.broadcast_to(W, (n, 4, len(C.NAMES))), c, pt, t); return X
def cuff(name, t0, t1, r0, r1, c, pt=1, t=.004):
    """a turned-back cuff, or a gold line on it, on both forearms"""
    for s, S_ in ((-1, 'L'), (1, 'R')):
        d = np.array([0, -Q, s * Q]); u = np.array([0, Q, s * Q]); ph = np.linspace(0, 2 * np.pi, 26, endpoint=False); q = np.linspace(0, 1, 4); sh = np.array([0, D['shoulderY'], s * D['shoulderW']]); o = np.array([1., 0, 0])[None] * np.cos(ph)[:, None] + u[None] * np.sin(ph)[:, None]; X = sh + d * (t0 + (t1 - t0) * q)[None, :, None] + o[:, None] * (r0 + (r1 - r0) * q)[None, :, None]; CE.sheet(name, X, True, np.broadcast_to(o[:, None], X.shape), np.broadcast_to(one(1, ('fo' + S_, 1))[0], (26, 4, len(C.NAMES))), c, pt, t)
def skirts(name, B, y0, y1, gap, flare, folds, amp, c, inside, n=121, m=26, t=.005, off=.02, hem=None, lead=0.):
    """long skirts from the waist, open at the front by gap radians each side (0 closes them). Returns the grid"""
    th = np.linspace(gap, 2 * np.pi - gap, n) if gap else np.linspace(0, 2 * np.pi, n, endpoint=False); q = np.linspace(0, 1, m); low = y1 + (0 * th if hem is None else hem(th)); Y = y0 - (y0 - low[:, None]) * q[None] ** .92; T = th[:, None] * np.ones((1, m)); yy = np.maximum(Y, .89); base = np.linalg.norm(B.at(yy, T, 0) - np.stack([np.interp(yy, B.y, B.x0), yy, 0 * T], -1), axis=-1); ex = np.sin(T * folds + 1.1 * np.sin(T * 2 + 1)); g = S(.12, .9, q)[None]
    r = np.maximum(base, base * (1 - S(.1, .7, q)[None]) + .15 * S(.1, .7, q)[None]) + off + flare * q[None] ** 1.2 + amp * ex * g; X = np.stack([np.interp(yy, B.y, B.x0) * (1 - q[None]) + r * np.cos(T) + lead * q[None], Y, r * np.sin(T)], -1); out = np.stack([np.cos(T), 0 * T + .1, np.sin(T)], -1); w = hang(X); CE.sheet(name, X, not gap, out, w, c, 1, t, ao=1 - .5 * np.clip(-ex - .3, 0, 1) * g, inside=inside); return X, w, out
def hang(X):
    """how a skirt follows the legs in front and the cloth springs behind and beside"""
    y, t = X[..., 1], np.arctan2(X[..., 2], X[..., 0]); h = S(1.0, .72, y); lo = S(.72, .40, y); f = np.clip(np.cos(t), 0, 1) ** 1.2; b, l, r = np.clip(-np.cos(t), 0, 1), np.clip(-np.sin(t), 0, 1), np.clip(np.sin(t), 0, 1); tot = f + b + l + r; w = np.zeros((*y.shape, len(C.NAMES))); w[..., BI['hips']] = 1 - h; zs = S(-.09, .09, X[..., 2])
    for k, v in (('kB', b), ('kL', l), ('kR', r)): w[..., BI[k + '1']] += h * (1 - lo) * v / tot; w[..., BI[k + '2']] += h * lo * v / tot
    for k, v in (('L', 1 - zs), ('R', zs)): w[..., BI['th' + k]] += h * (1 - lo) * f / tot * v; w[..., BI['sh' + k]] += h * lo * f / tot * v
    return w
def trousers(a, W, F, c):
    import pickle; R = pickle.load(open(f'{C.here}/patterns/draped.pkl', 'rb')); X, q, cuff_ = R['t']; V, G = C.smooth(X, q['F'], 2), q['F']; V, crease = C.creases(V, G); ao = np.minimum(C.folds(V, G), 1 - .62 * crease); V, NN = C.plump(V, G, .7); si = seams(G, q['P']); sl = along(V, si); el = along(V, np.unique(boundary(G))); keep = np.zeros(len(V), bool); keep[si] = True; V2, G2 = blender(V, G, 'reduce', .72, keep)
    w = C.skinned(V2, G2, a, W, ('spine', 'chest', 'neck', 'head', 'upL', 'upR', *C.ARMS), 10, {'ftL': 'shL', 'ftR': 'shR', 'spine': 'hips'}); part('trousers', V2, G2, w, c, 1, N=unit(carry(V, V2, NN)), ao=carry(V, V2, ao), uv=np.c_[reach(V2, sl, .03), reach(V2, el, .04)])
def undress(keep):
    """skin the clothes hide is dropped. keep(centre, metres down the arm)"""
    k = next(p for p in P if p['name'] == 'skin'); cen = k['V'][k['F']].mean(1); ks = ('N', 'W', 'c', 'e', 'g', 'ao', 'uv', 'xa', 'xb', 'xc'); k['V'], k['F'], *r = compact(k['V'], k['F'][keep(cen, C.arm_t(cen))], *[k[x] for x in ks]); [k.__setitem__(x, y) for x, y in zip(ks, r)]
