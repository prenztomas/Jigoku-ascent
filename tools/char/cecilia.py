"""Assembles Cecilia: a white and gold gown with great bell sleeves, sapphires, a winged crown and pale blue hair to the waist."""
import bpy, sys, os, pickle, numpy as np, body, head, hair, garments, char as C, nishoto as N, cecilia_shape, clean
from mesh import *
cecilia_shape.use(); D, Q, BI, P, part, one = body.DIM, C.Q, C.BI, C.P, C.part, C.one; fix, box, extrude, near = N.fix, N.box, N.extrude, N.near
C.SKIN = hexc('#f2cdbb'); C.LIPS = '#dd7f86'; C.MOUTH, C.TEETH = .0085, .0045
WHITE, UNDER, LINING, GOLD, BLUE, SOLE = map(hexc, ('#d6d8e0', '#c6d4e8', '#b3c8e6', '#e2ae45', '#1f5fd0', '#c9953a'))
def skin():
    a, W, F = C.skin(); n = vnorm(a, F)
    for p in P:
        if p['name'] == 'wrap-fore': p.update(name='skin2', part=0, V=p['V'] - p['N'] * .0036, c=np.repeat(C.SKIN[None], len(p['V']), 0), uv=np.zeros((len(p['V']), 2)))
    P[:] = [p for p in P if not p['name'].startswith('wrap')]; return a, W, F
def soften():
    """light her face as one smooth egg, so no bone or muscle throws a hard shadow on it"""
    for p in P:
        if p['name'].startswith('head'): V = p['V']; e = unit((V - [.045, 1.678, 0]) / np.array([.105, .125, .080]) ** 2); k = (.78 * S(.03, .08, V[:, 0]) * S(1.575, 1.592, V[:, 1]))[:, None]; p['N'] = unit(p['N'] * (1 - k) + e * k)
class Torso:
    """how far the body reaches from its own middle, at any height and direction, bridged where a tailored dress would bridge it"""
    def __init__(s, a, W, F):
        import mathutils; from mathutils.bvhtree import BVHTree; arm = W[:, [BI[k] for k in ('upL', 'foL', 'haL', 'upR', 'foR', 'haR', 'head')]].sum(1)[F].mean(1); T = BVHTree.FromPolygons(a.tolist(), F[arm < .45].tolist()); s.y = np.linspace(.86, 1.50, 65); s.th = np.linspace(0, 2 * np.pi, 96, endpoint=False); R = np.zeros((65, 96)); s.x0 = np.zeros(65)
        for i, y in enumerate(s.y):
            f, b = [T.ray_cast(mathutils.Vector((sg * .5, y, .02)), mathutils.Vector((-sg, 0, 0)))[0] for sg in (1, -1)]; s.x0[i] = (f[0] + b[0]) / 2
            for j, t in enumerate(s.th): d = mathutils.Vector((np.cos(t), 0, np.sin(t))); h = T.ray_cast(mathutils.Vector((s.x0[i], y, 0)) + d * .6, -d); R[i, j] = min(.6 - h[3], .21) if h[0] is not None else np.nan
        for i in range(65): m = np.isnan(R[i]); R[i, m] = np.interp(np.where(m)[0], np.where(~m)[0], R[i, ~m]) if m.any() and not m.all() else R[i, m]
        for _ in range(3): R = np.maximum(R, (np.roll(R, 3, 1) + np.roll(R, -3, 1)) / 2)
        for _ in range(4): R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4; R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4
        s.R = R
    def at(s, y, t, o=0.):
        y, t = np.broadcast_arrays(np.asarray(y, float), np.asarray(t, float)); i = np.clip((y - s.y[0]) / (s.y[1] - s.y[0]), 0, 63.999); j = (t % (2 * np.pi)) / (2 * np.pi) * 96; i0, j0 = i.astype(int), j.astype(int); u, v = i - i0, j - j0; j0 %= 96; j1 = (j0 + 1) % 96; r = (s.R[i0, j0] * (1 - v) + s.R[i0, j1] * v) * (1 - u) + (s.R[i0 + 1, j0] * (1 - v) + s.R[i0 + 1, j1] * v) * u + o; x = np.interp(y, s.y, s.x0); return np.stack([x + r * np.cos(t), y, r * np.sin(t)], -1)
def sheet(name, X, closed, out, W, c, pt=1, t=.004, ao=1., inside=None, N_=None):
    n, m = X.shape[:2]; V = X.reshape(-1, 3); G = fix(V, grid(n, m, closed), out.reshape(-1, 3)); w = W.reshape(-1, W.shape[-1]); ao = np.broadcast_to(ao, (n, m)).reshape(-1); k = len(V); cc = np.repeat(np.asarray(c)[None], k, 0)
    if t: V, G, w, ao, cc = solidify(V, G, t, w, ao, cc); cc = cc.copy(); cc[k:] = c if inside is None else inside
    part(name, V, G, w, cc, pt, ao=ao)
def norms(X, closed, out): V = X.reshape(-1, 3); return vnorm(V, fix(V, grid(*X.shape[:2], closed), out.reshape(-1, 3))).reshape(X.shape)
def trim(name, X, NN, W, sel, off=.004, t=.005, closed=False, c=None):
    """a gold border: some rows or columns of a cloth grid, raised off it"""
    i, j = sel; Y = (X + NN * off)[i][:, j]; sheet(name, Y, closed, NN[i][:, j], W[i][:, j], GOLD if c is None else c, 4, t)
def sweep(name, pts, side, w, t, W, c=None, pt=4):
    """a flat bar laid along a curve. side: which way its width runs"""
    pts = np.asarray(pts, float); T = unit(np.gradient(pts, axis=0)); s = np.broadcast_to(np.asarray(side, float), pts.shape); s = unit(s - T * (s * T).sum(1, keepdims=True)); o = np.cross(T, s); w = np.broadcast_to(w, len(pts))[:, None]; V = np.stack([pts + s * w * a + o * t * b for a, b in ((-1, 0), (-.7, 1), (.7, 1), (1, 0), (.7, -1), (-.7, -1))], 1).reshape(-1, 3); n = len(pts); G = np.array([[i * 6 + j, i * 6 + (j + 1) % 6, (i + 1) * 6 + (j + 1) % 6] for i in range(n - 1) for j in range(6)] + [[i * 6 + j, (i + 1) * 6 + (j + 1) % 6, (i + 1) * 6 + j] for i in range(n - 1) for j in range(6)] + [[0, j + 1, j] for j in range(1, 5)] + [[(n - 1) * 6, (n - 1) * 6 + j, (n - 1) * 6 + j + 1] for j in range(1, 5)])
    part(name, V, fix(V, G, V - np.repeat(pts, 6, 0)), W if W.shape[0] == len(V) else np.repeat(W, 6, 0) if W.shape[0] == n else np.repeat(W[:1], len(V), 0), GOLD if c is None else c, pt)
def plate(name, poly, h, M, o, W, c=None, bev=.0015):
    """a flat cut-out shape standing in the plane given by M's first two columns"""
    V, G = extrude(poly, h, bev); M = np.asarray(M, float); X = V @ M.T + o; part(name, X, G if np.linalg.det(M) > 0 else G[:, ::-1], np.repeat(W[:1], len(X), 0), GOLD if c is None else c, 4)
def gem(o, n, w, h, W, d=.012, rim=True, c=None):
    """an oval cut stone in a gold setting"""
    n = unit(np.array(n, float)); s = unit(np.cross([0, 1, 0], n)); u = np.cross(n, s); a = np.linspace(0, 2 * np.pi, 20, endpoint=False); mk = lambda L: np.array([o + s * np.cos(x) * w * k + u * np.sin(x) * h * k + n * z for x in a for k, z in L]); W = W[:1]
    if rim: V = mk(((1.0, 0), (1.42, 0), (1.42, d * .45), (1.22, d * .75), (1.0, d * .5))); part('setting', V, fix(V, grid(20, 5, True), V - o + n * .01), np.repeat(W, len(V), 0), GOLD, 4)
    V = mk(((1.05, d * .3), (.80, d * .95), (.45, d * 1.25), (.0, d * 1.3))); part('gem', V, fix(V, grid(20, 4, True), np.tile(n, (len(V), 1)) + (V - o) * 5), np.repeat(W, len(V), 0), BLUE if c is None else c, 4, e=.10)
STAR = [((.42 if i % 2 else 1.) * np.cos(i * np.pi / 4 + np.pi / 2) * (.62 if i % 4 == 2 else 1), (.42 if i % 2 else 1.) * np.sin(i * np.pi / 4 + np.pi / 2) * (1.5 if i == 4 else 1)) for i in range(8)]
star = lambda k: [(x * k, y * k) for x, y in STAR]
def leaf(l, w, bend=.35): t = np.linspace(0, 1, 9); m = bend * l * t ** 2; h = w * np.sin(np.pi * t ** .75) ** .9; return list(zip(t * l, m + h)) + list(zip((t * l)[-2:0:-1], (m - h * .55)[-2:0:-1]))
def crescent(R, r, o): a = np.linspace(.62, 5.66, 21); q = np.linspace(5.30, .98, 21); return [(R * np.cos(x), R * np.sin(x)) for x in a] + [(o + r * np.cos(x), r * np.sin(x)) for x in q]
def gown(a, W, F):
    B = Torso(a, W, F); n = 96; th = np.linspace(0, 2 * np.pi, n, endpoint=False); cs, sn = np.cos(th), np.sin(th); bw = lambda X: C.skinned(X.reshape(-1, 3), grid(*X.shape[:2], True), a, W, ('upL', 'upR', *C.ARMS, 'head', 'neck', *C.LEGS), 6, {'thL': 'hips', 'thR': 'hips'}).reshape(*X.shape[:2], -1)
    az = np.abs((th + np.pi) % (2 * np.pi) - np.pi); top = np.interp(az, [0, .28, .62, 1.1, 1.6, 2.4, np.pi], [1.318, 1.338, 1.350, 1.338, 1.322, 1.300, 1.292]); m = 26; v = np.linspace(0, 1, m); Y = .995 + (top[:, None] - .995) * v; X = B.at(Y, th[:, None], .0075); out = np.stack([cs, 0 * cs, sn], 1)[:, None] * np.ones((1, m, 1)); NN = norms(X, True, out); w = bw(X)
    pl = np.sin(th * 26)[:, None] * S(.0, .2, v) * S(.75, .4, v) * .0016; X = X + NN * pl[..., None]; sheet('bodice', X, True, out, w, WHITE, t=.004, ao=1 - .35 * (np.sin(th * 26)[:, None] < -.6) * S(.0, .2, v) * S(.75, .4, v))
    trim('bodicetop', X, NN, w, (slice(None), slice(m - 5, m)), .004, .006, True); rows = lambda *k: np.array(k)
    fr = lambda y, o=.0: B.at(y, 0., .0075 + o); chest = near(a, W, [B.at(1.3, 0.)[0], 1.3, 0]); cw = one(1, ('chest', 1)); hw = one(1, ('hips', 1))
    gem(fr(1.315, .012), (1, .12, 0), .021, .029, cw, .015); 
    # the relic below it: a sun disc on a filigree plate
    o = fr(1.232, .012); nrm = np.array([1, -.06, 0]); a_ = np.linspace(0, 2 * np.pi, 28, endpoint=False); L = ((0, .012), (.35, .013), (.40, .007), (.62, .007), (.66, .012), (.92, .011), (1, .004), (1, -.004)); V = np.array([o + np.array([0, np.cos(x), np.sin(x)]) * .040 * k + np.array([z, 0, 0]) for x in a_ for k, z in L]); part('relic', V, fix(V, grid(28, len(L), True), V - o + [.004, 0, 0]), np.repeat(cw, len(V), 0), GOLD, 4); gem(o + [.010, 0, 0], (1, 0, 0), .0125, .0125, cw, .010, False)
    for s in (-1, 1):
        for q, l, wd in ((.35, .085, .012), (.95, .075, .010), (-.35, .070, .010)):  # gold leaves spreading over the bust and ribs
            pts = [B.at(o[1] + np.sin(q) * t * l + .012 * np.sin(t * 3), s * (.25 + t * l * np.cos(q) / .105), .012) for t in np.linspace(0, 1, 9)]; sweep('filigree', pts, [0, 1, 0], wd * np.sin(np.pi * np.linspace(.15, 1, 9)) ** .8 + .001, .0035, cw)
        gem(B.at(1.312, s * .62, .011), (np.cos(.62), 0, s * np.sin(.62)), .0085, .0085, cw, .007)
    # waist: a gold girdle, pointed in front
    yb = np.interp(az, [0, .5, 1.2, np.pi], [1.035, 1.066, 1.078, 1.075]); Xg = B.at(yb[:, None] + np.array([-.013, 0, .013]), th[:, None], .0115); wg = np.repeat(np.repeat(one(1, ('spine', .6), ('hips', .4))[None], 3, 1), n, 0); sheet('girdle', Xg, True, out[:, :3], wg, GOLD, 4, .006)
    # skirts. One rule for both layers: smooth over the hips, then deep folds that open toward the hem
    r0 = np.array([np.linalg.norm((B.at(y, th, 0) - [np.interp(y, B.y, B.x0), y, 0]), axis=1) for y in (.90, 1.0)]); 
    def skirt(y, t, o, k, hem, amp):
        q = np.clip((1.02 - y) / (1.02 - hem), 0, 1); tt = t % (2 * np.pi); base = np.linalg.norm(B.at(np.maximum(y, .89), t, 0) - np.stack([np.interp(np.maximum(y, .89), B.y, B.x0), np.maximum(y, .89), 0 * t], -1), axis=-1); R = np.stack([.315 * np.ones_like(t), .31 * np.ones_like(t)]); el = 1 / np.sqrt((np.cos(t) / (.30 + .14 * (np.cos(t) < 0) * np.cos(t) ** 2)) ** 2 + (np.sin(t) / .315) ** 2)
        f = S(.12, 1.0, q) ** .8; r = base * (1 - f) + el * f + .012 * S(0, .25, q); wv = np.sin(t * k + 1.1 * np.sin(t * 2 + o * 40) + .5 * noise(t * 2.5, 5)); wv = np.sign(wv) * np.abs(wv) ** .75; g = S(.10, .85, q); r = r + o + amp * g * wv; return np.stack([np.interp(np.maximum(y, .89), B.y, B.x0) * (1 - q) + r * np.cos(t) - .02 * q, y, r * np.sin(t)], -1), 1 - .55 * np.clip(-wv - .35, 0, 1) * g
    def sw(X):
        y, t = X[..., 1], np.arctan2(X[..., 2], X[..., 0]); h = S(1.0, .72, y); lo = S(.72, .40, y); f = np.clip(np.cos(t), 0, 1) ** 1.2; b, l, r = np.clip(-np.cos(t), 0, 1), np.clip(-np.sin(t), 0, 1), np.clip(np.sin(t), 0, 1); tot = f + b + l + r; w = np.zeros((*y.shape, len(C.NAMES))); w[..., BI['hips']] = 1 - h; zs = S(-.09, .09, X[..., 2])
        for k, v in (('kB', b), ('kL', l), ('kR', r)): w[..., BI[k + '1']] += h * (1 - lo) * v / tot; w[..., BI[k + '2']] += h * lo * v / tot
        for k, v in (('L', 1 - zs), ('R', zs)): w[..., BI['th' + k]] += h * (1 - lo) * f / tot * v; w[..., BI['sh' + k]] += h * lo * f / tot * v
        return w
    n1, m1 = 144, 30; t1 = np.linspace(0, 2 * np.pi, n1, endpoint=False)[:, None] * np.ones((1, m1)); y1 = 1.03 - (1.03 - .09) * np.linspace(0, 1, m1)[None] ** .9 * np.ones((n1, 1)); X, ao = skirt(y1, t1, .0, 13, .09, .026); o1 = np.stack([np.cos(t1), 0 * t1 + .1, np.sin(t1)], -1); w = sw(X); sheet('underskirt', X, True, o1, w, UNDER, t=.004, ao=ao, inside=LINING); trim('underhem', X, norms(X, True, o1), w, (slice(None), slice(m1 - 3, m1)), .003, .005, True)
    n2 = 121; e = .50; t2 = np.linspace(e, 2 * np.pi - e, n2)[:, None] * np.ones((1, m1)); bk = S(.6, np.pi, np.abs(t2 - np.pi) * -1 + np.pi); open_ = .34 * S(.0, 1, np.linspace(0, 1, m1))[None] * (np.sign(np.pi - t2)) * S(1.5, .5, np.minimum(t2, 2 * np.pi - t2)); hem = .13 - .10 * bk[:, :1]; y2 = 1.045 - (1.045 - hem) * np.linspace(0, 1, m1)[None] ** .9; X, ao = skirt(y2, t2 + open_, .026, 10, .05, .034); o2 = np.stack([np.cos(t2), 0 * t2 + .1, np.sin(t2)], -1); w = sw(X); NN = norms(X, False, o2); sheet('overskirt', X, False, o2, w, WHITE, t=.005, ao=ao, inside=LINING)
    trim('overhem', X, NN, w, (slice(None), slice(m1 - 3, m1)), .004, .006); [trim('overedge', X, NN, w, (slice(*k), slice(None)), .005, .006) for k in ((0, 4), (n2 - 4, n2))]
    # a narrow panel down the front, bordered in gold, with hanging chains and stars
    yy = np.linspace(1.03, .34, 22); q = np.linspace(-1, 1, 9); wd = .040 + .045 * np.linspace(0, 1, 22); Xp = np.stack([np.stack([skirt(np.full(9, y), q * w_ / .24, .0, 13, .09, .0)[0][:, 0] + .030 + .012 * (1 - q ** 2), np.full(9, y) - .055 * (1 - np.abs(q)) * S(.55, .34, y), q * w_], -1) for y, w_ in zip(yy, wd)], 1); op = np.zeros_like(Xp); op[..., 0] = 1; w = sw(Xp); NP = norms(Xp, False, op); sheet('panel', Xp, False, op, w, WHITE, t=.004); [trim('paneledge', Xp, NP, w, (slice(*k), slice(None)), .003, .005) for k in ((0, 2), (7, 9))]; trim('paneledge', Xp, NP, w, (slice(None), slice(20, 22)), .003, .005)
    for s, y0, l, zz in ((0, 1.03, .20, 0.), (-1, 1.045, .13, .055), (1, 1.045, .13, .055)):
        k = 9; ys = np.linspace(y0, y0 - l, k); xs = [float(np.interp(y, yy[::-1], Xp[4, :, 0][::-1])) + .012 - abs(s) * .012 for y in ys]; bl, bg = ball(1)
        for y, x in zip(ys[:-1], xs): V = bl * .0052 + [x, y, s * zz]; part('bead', V, bg, np.repeat(sw(V[None])[0][:1], len(V), 0), GOLD, 4)
        plate('starchain', star(.020), .0035, np.stack([[0, 0, 1], [0, 1, 0], [1, 0, 0]], 1), [xs[-1], ys[-1] - .012, s * zz], sw(np.array([[[xs[-1], ys[-1], s * zz + 1e-3]]]))[0])
    for s in (-1, 1):  # hip ornaments where the overskirt opens
        o = skirt(np.array([.985]), np.array([s * .62]), .034, 10, .05, 0.)[0][0]; nn = unit(np.array([np.cos(.62), 0, s * np.sin(.62)])); M = np.stack([np.cross([0, 1, 0], nn), [0, 1, 0], nn], 1)
        for ang, l in ((-1.57, .10), (-1.0, .07), (-2.14, .07), (.4, .05), (2.74, .05)): R2 = np.array([[np.cos(ang), -np.sin(ang), 0], [np.sin(ang), np.cos(ang), 0], [0, 0, 1]]); plate('hipleaf', leaf(l, .013, .1), .003, M @ R2, o, hw)
        gem(o + nn * .003, nn, .011, .014, hw, .010)
    return B
def sleeves(a, W, F):
    X_ = np.array([1., 0, 0])
    for s, S_ in ((-1, 'L'), (1, 'R')):
        d = np.array([0, -Q, s * Q]); e2 = np.array([0, -Q, -s * Q]); sh = np.array([0, D['shoulderY'], s * D['shoulderW']]); wt = lambda t: (lambda k, u: (1 - k)[..., None] * (one(1, ('up' + S_, 1))[0] * u[..., None] + one(1, ('chest', 1))[0] * (1 - u)[..., None]) + k[..., None] * one(1, ('fo' + S_, 1))[0])(S(.21, .33, t), S(.0, .05, t))
        n = 56; ph = np.linspace(0, 2 * np.pi, n, endpoint=False); m = 26; u = np.linspace(0, 1, m); lowr = (.5 + .5 * np.sin(ph))[:, None]; t = .085 + (.455 + .060 * lowr) * u[None]; R = np.interp(u, [0, .12, .35, .65, 1], [.060, .072, .078, .100, .128]); H = .235 * S(.30, 1, u); wv = np.sin(ph * 7 + 1.3 * np.sin(ph * 2) + s)[:, None] * .015 * S(.2, 1, u)[None] + .0035 * np.sin(u * 38 + 2 * np.sin(ph)[:, None]) * S(.0, .1, u) * S(.6, .3, u); r = R[None] + wv
        X = sh + d * t[..., None] + X_ * (np.cos(ph)[:, None] * r * (1 - .10 * S(.4, 1, u) * lowr))[..., None] + e2 * (np.sin(ph)[:, None] * r + H[None] * lowr ** 1.3)[..., None] + X_ * .004; out = X_ * np.cos(ph)[:, None, None] + e2 * np.sin(ph)[:, None, None]; out = np.broadcast_to(out, X.shape); w = wt(t); sheet('sleeve', X, True, out, w, WHITE, t=.005, ao=1 - .5 * np.clip(-wv / .015 - .3, 0, 1), inside=LINING); NN = norms(X, True, out); trim('sleevehem', X, NN, w, (slice(None), slice(m - 5, m)), .004, .006, True); trim('sleeveline', X, NN, w, (slice(None), slice(m - 7, m - 6 + 1)), .003, .004, True)
        t0 = np.array([.070, .078, .095, .112, .120]); r0 = np.array([.061, .068, .069, .068, .062]) + .004; Xb = sh + d * t0[None, :, None] + (X_ * np.cos(ph)[:, None, None] + e2 * np.sin(ph)[:, None, None]) * r0[None, :, None] + X_ * .004; sheet('armband', Xb, True, out[:, :5], wt(np.broadcast_to(t0, (n, 5))), GOLD, 4, .006)
        Xc = sh + d * (.030 + .050 * u[:8][None, :, None] / u[7]) + (X_ * np.cos(ph)[:, None, None] + e2 * np.sin(ph)[:, None, None]) * (.066 + .004 * np.sin(ph * 9)[:, None, None] + .010 * (1 - u[:8] / u[7])[None, :, None]) + X_ * .004; tc = np.broadcast_to(.030 + .050 * u[:8] / u[7], (n, 8)); sheet('armcuff', Xc, True, out[:, :8], wt(tc), WHITE, t=.004, inside=LINING); trim('armcuffedge', Xc, norms(Xc, True, out[:, :8]), wt(tc), (slice(None), slice(0, 2)), .003, .005, True)
        o = sh + d * .095 - e2 * .074 * .72 + X_ * .074 * .72 + X_ * .004; nn = unit(X_ - e2); M = np.stack([np.cross(d, nn), d, nn], 1); uw = one(1, ('up' + S_, 1)); gem(o, nn, .010, .013, uw, .009)
        for ang, l in ((1.57, .075), (.75, .055), (2.4, .055), (-1.57, .050)): R2 = np.array([[np.cos(ang), -np.sin(ang), 0], [np.sin(ang), np.cos(ang), 0], [0, 0, 1]]); plate('armleaf', leaf(l, .011, .1), .003, M @ R2, o, uw)
def neckpiece(a, F):
    th = np.linspace(0, 2 * np.pi, 48, endpoint=False); az = np.abs((th + np.pi) % (2 * np.pi) - np.pi); y0 = np.interp(az, [0, 1.2, np.pi], [1.492, 1.512, 1.530]); r = N.around(a, F, th, y0 + .012); v = np.array([-.013, -.005, .006, .016]); X = np.stack([np.stack([.005 + (r + .0055) * np.cos(th), y0 + k + .006, (r + .0055) * np.sin(th)], -1) for k in v], 1); w = np.broadcast_to(one(1, ('neck', .65), ('chest', .35))[0], (48, 4, len(C.NAMES))); out = np.stack([np.cos(th), 0 * th, np.sin(th)], -1)[:, None] * np.ones((1, 4, 1)); sheet('collar', X, True, out, w, GOLD, 4, .005)
    c = one(1, ('neck', .4), ('chest', .6)); o = np.array([.005 + r[0] + .010, 1.478, 0]); M = np.stack([[0, 0, 1], [0, 1, 0], [1, 0, 0]], 1); [plate('collarleaf', leaf(l, .010, .15 * np.sign(np.cos(g) + 1e-9)), .003, M @ np.array([[np.cos(g), -np.sin(g), 0], [np.sin(g), np.cos(g), 0], [0, 0, 1]]), o, c) for g, l in ((-1.57, .055), (-.55, .055), (-2.59, .055), (.3, .045), (2.84, .045))]; gem(o + [.002, .002, 0], (1, .2, 0), .0125, .0165, c, .011)
RIPPLE = 1.  # how wavy the long hair is
def path(az, el, l, w, out, fall, wave, seg=22, end=0., seed=0, front=False):
    """a long lock: over the skull, off the shoulders, down the back, curling out at the end"""
    p, n = hair.on(az, el, 0); q, Pn = p + n * .002, [p + n * .001]; tang = np.array([-.35 if abs(az) > 55 else .25, -.45, np.sin(np.radians(az)) * out]); d = unit(tang - n * (tang @ n) + n * .12); st = l / seg; ph = seed * 2.4
    for i in range(seg):
        t = (i + 1) / seg; sd = np.sign(q[2]) if abs(q[2]) > .01 else np.sign(np.sin(ph)); g = np.array([fall[0] + .34 * np.sin(t * 9 + ph) * wave, -1, sd * fall[1] + .36 * np.cos(t * 8 + ph) * wave]); g = g + np.array([-.9, .75, sd * .8]) * end * S(.55, 1, t); d = unit(d * .62 + unit(g) * .38); q = q + d * st; r = (q - hair.C) / (hair.R + .010); k = np.linalg.norm(r)
        if k < 1: q = hair.C + r / k * (hair.R + .010)
        if front: q[0] = max(q[0], .098 + .045 * S(1.50, 1.36, q[1]))
        elif q[1] < 1.52: e = np.hypot((q[0] + .005) / .120, q[2] / (.10 + .12 * S(1.52, 1.44, q[1]))); q = q if e > 1 or e < 1e-6 else np.array([-.005 + (q[0] + .005) / e, q[1], q[2] / e])
        Pn.append(q)
    Pn = np.array(Pn)
    if not front:  # long soft waves, nearly in step from lock to lock so the whole fall of hair ripples together
        t = np.linspace(0, 1, len(Pn)); T_ = unit(np.gradient(Pn, axis=0)); o_ = unit((Pn - [-.005, 0, 0]) * [1, 0, 1]); s_ = unit(np.cross(T_, o_)); k_ = RIPPLE * S(.18, .5, t)[:, None]; y_ = Pn[:, 1] * 21 + az * .012 + seed * .25; Pn = Pn + k_ * (s_ * .017 * np.sin(y_)[:, None] + o_ * (.010 + .010 * np.sin(y_ + 1.2))[:, None])
    for _ in range(4): Pn[1:-1] = (Pn[:-2] + 2 * Pn[1:-1] + Pn[2:]) / 4
    return hair.strip(Pn, w, .30, .25 * np.sin(ph))
def spline(p, n):
    """a smooth curve through the points p"""
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for u in np.linspace(0, len(p) - 1 - 1e-6, n + 1): i = int(u); t = u - i; a, b, c, d = q[i:i + 4]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o)
def hairs(a, W, F):
    hair.C, hair.R = np.array([.048, 1.7085, 0]), np.array([.1125, .0960, .0835]); cap = W[:, BI['head']][F].min(1) > .6; cen = a[F].mean(1); az = np.degrees(np.arctan2(np.abs(cen[:, 2]), cen[:, 0] - .05)); line = np.interp(az, [0, 36, 56, 71, 88, 112, 135, 180], [1.758, 1.755, 1.730, 1.695, 1.668, 1.660, 1.630, 1.612]); n0 = vnorm(a, F); V, G, n = compact(a, F[cap & (cen[:, 1] > line) & (np.abs(cen[:, 2]) < .0835)], n0); hd = one(1, ('head', 1)); part('scalp', V + n * .006, G, np.repeat(hd, len(V), 0), hexc('#808000') * [1, 1, 0], 2, uv=np.zeros((len(V), 2)), g=1., ao=.2)
    r = np.random.default_rng(5); j = lambda k: r.uniform(-k, k); L = []; k = 0; light = set()
    for el, azs, l, w in ((80, (-150, -90, -30, 30, 90, 150, 180), .84, .044), (62, (-165, -135, -108, -94, 94, 108, 135, 165), .82, .044), (42, (-172, -146, -120, -96, 96, 120, 146, 172), .78, .044), (18, (-165, -138, -112, 112, 138, 165, 180), .70, .044), (30, (172, -172), .80, .060), (4, (170, -170), .72, .060), (-6, (-150, -120, 120, 150, 180), .60, .040)):
        for a0 in azs: k += 1; L.append(path(a0 + j(5), el + j(3), l * (1 + j(.10)), w * (1 + j(.12)), 1.1, (-.16, .10), 1., end=.45 + j(.25), seed=k))
    for s in (-1, 1):  # the locks that frame her face and fall in front of the shoulders, and two that fly free
        for a0, el, l, w, e in ((58, 48, .40, .0200, .1), (68, 40, .52, .0230, .2), (80, 34, .58, .0240, .3)): k += 1; L.append(path(s * (a0 + j(2)), el, l * (1 + j(.06)), w, .3, (.10, -.12), .5, end=e, seed=k, front=True))
        for a0, el, l, w in ((118, 12, .62, .017),): k += 1; L.append(path(s * a0, el, l, w, 1.3, (-.30, .55), 1.3, end=.9, seed=k))
    # curtain fringe: parted a little off centre, sweeping out over the brows and round the cheeks. (angle, height, distance from the skull)
    O = lambda *q: np.array([hair.on(*k)[0] for k in q])
    for pts, w, tip in ((O((3, 64, .003), (7, 42, .013), (15, 21, .015), (28, 7, .013), (42, -3, .010)), .0165, 2.8), (O((8, 62, .004), (20, 42, .015), (34, 20, .017), (49, 1, .015), (62, -17, .012)), .0195, 2.8), (O((16, 58, .005), (36, 38, .017), (54, 14, .019), (66, -9, .017), (74, -30, .017)), .0205, 2.8),
        (O((-1, 64, .003), (-7, 43, .013), (-13, 24, .015), (-24, 10, .014), (-37, 0, .010)), .0175, 2.8), (O((-6, 62, .004), (-19, 42, .015), (-33, 20, .017), (-48, 1, .015), (-61, -18, .012)), .0195, 2.8), (O((-14, 58, .005), (-35, 38, .017), (-53, 14, .019), (-66, -9, .017), (-74, -30, .017)), .0205, 2.8),
        (O((-3, 60, .008), (-6, 40, .017), (-5, 22, .019), (1, 9, .016)), .0085, 3)): L.append(hair.strip(spline(pts, 14), w, .24, 0., tip))
    for s in (-1, 1):  # a full lock down each cheek, turning in under the jaw
        for pts, w in ((((.090, 1.770, .052), (.118, 1.735, .066), (.118, 1.692, .0720), (.116, 1.648, .0685), (.117, 1.610, .0610), (.121, 1.580, .0480)), .0160), (((.055, 1.770, .066), (.082, 1.730, .087), (.078, 1.675, .0930), (.074, 1.620, .0930), (.080, 1.568, .0850), (.098, 1.530, .0660)), .0230)):
            p = np.array(pts) * [1, 1, s]; p[1:, 1] -= .006 * (s > 0); light.add(len(L)); L.append(hair.strip(spline(p, 18), w, .28, 0., 2.8, (.75, 0, .66 * s)))
    for i, (V, G, uv) in enumerate(L):
        N0 = vnorm(V, G); c = unit(V - hair.C); N0 = unit(N0 * .32 + c * .68); N0 = unit(N0 * .45 + np.array([.42, .80, 0]) * .75) if i in light else N0; id = (i * .618) % 1; y = V[:, 1]; b0, b1, b2 = S(1.70, 1.56, y) * (V[:, 0] < .05), S(1.56, 1.38, y), S(1.38, 1.18, y); fr = (V[:, 0].max() > .10) & (V[:, 1].min() > 1.6); w = np.zeros((len(V), len(C.NAMES)))
        if fr: w[:, BI['head']] = 1
        else: w[:, BI['head']] = 1 - b0; w[:, BI['h1']] = b0 * (1 - b1); w[:, BI['h2']] = b0 * b1 * (1 - b2); w[:, BI['h3']] = b0 * b1 * b2; w[:, BI['head']] += 1 - w.sum(1)
        part('lock', V, G, w, np.array([id, id, 0]), 2, N=N0, uv=uv, g=1.)
def crown():
    hd = one(1, ('head', 1)); at = lambda z, e, o=.031: hair.on(z, e, o)[0]; zs = np.linspace(-98, 98, 41); el = 27 + 28 * np.cos(np.radians(zs * .9)); pts = np.array([at(z, e) for z, e in zip(zs, el)]); nn = np.array([hair.on(z, e)[1] for z, e in zip(zs, el)]); T = unit(np.gradient(pts, axis=0)); up = np.cross(T, nn); up *= np.sign(up[:, 1:2] + .2 * (up[:, 0:1] < 0)); sweep('crown', pts, up, .0085, .0035, hd); sweep('crown', pts + up * .014, up, .0022, .0028, hd)
    for i in range(4, 37, 4):  # points along the band, tallest in front
        k = 1 - abs(zs[i]) / 98; M = np.stack([T[i], up[i], nn[i]], 1); M = M if np.linalg.det(M) > 0 else np.stack([-T[i], up[i], nn[i]], 1); h = .018 + .034 * k ** 2; plate('crownpoint', [(-.0085, 0), (-.0045, h * .45), (-.0075, h * .62), (0, h), (.0075, h * .62), (.0045, h * .45), (.0085, 0)], .0028, M, pts[i] + up[i] * .010, hd)
    i = 20; gem(pts[i] + nn[i] * .004, nn[i] + [.2, 0, 0], .0085, .011, hd, .008)
    for s in (-1, 1):  # crescent moon and three wing feathers over each ear
        p, n = hair.on(s * 74, 30, .024); M = np.stack([[-1., 0, 0], [0, 1., 0], [0, 0, 1.]], 1); M = M if s > 0 else M; nz = np.array([.25, 0, s * 1.]); fx = unit(np.cross([0, 1, 0], nz)) * s; M = np.stack([fx, [0, 1, 0], unit(np.cross(fx, [0, 1, 0]))], 1)  # x runs back to front, y up
        rot = lambda g: np.array([[np.cos(g), -np.sin(g), 0], [np.sin(g), np.cos(g), 0], [0, 0, 1]]); plate('moon', crescent(.034, .027, .013), .0035, M @ rot(1.75), p + [0, .046, s * .006], hd)
        for g, l, wd in ((2.75, .085, .0125), (3.15, .080, .0125), (3.55, .068, .0115), (2.35, .065, .0105)): plate('wing', leaf(l, wd, .28 * (-1 if g > 3 else 1)), .003, M @ rot(g), p + [.012, 0, s * .004], hd)
        gem(p + n * .004, (.2, 0, s), .0095, .0095, hd, .008); e = np.array([.052, 1.632, s * .086]); plate('earring', star(.0135), .0028, np.stack([[0, 0, s], [0, 1, 0], [-s * 1., 0, 0]], 1) if False else np.stack([[.7, 0, -.7 * s], [0, 1, 0], [.7 * s, 0, .7]], 1) if s > 0 else np.stack([[.7, 0, .7], [0, 1, 0], [-.7, 0, .7]], 1), e - [0, .012, 0], hd)
def shoes(a): N.BOOT, N.SOLE = WHITE, SOLE; k = len(P); N.boots(a); P[k:] = [p for p in P[k:] if p['name'].startswith('boot') and p['name'] != 'bootstrap']; [p.update(g=0 * p['g'], uv=np.ones_like(p['uv'])) for p in P[k:]]
# seven flat colours: skin, rose, hair, white, sky, gold, sapphire
SKIN7, ROSE, HAIR7, SILK, SKY, GOLD7, SAPPHIRE = map(hexc, ('#f8d8c6', '#d9727e', '#a2d4f9', '#e8ecf7', '#86bbf3', '#edb443', '#2360d6'))
def flat():
    """every part gets one of the seven before the clean-up"""
    for p in P:
        n = p['name']; c = p['c']
        if n.startswith('head'): lip = (c[:, 0] - c[:, 1] > .29) & (c[:, 0] > .5); dark = c[:, 0] < .5; p['c'] = np.where(lip[:, None], ROSE, SKIN7); p['c'][dark] = ROSE * .45
        elif n in ('skin', 'skin2'): p['c'] = np.repeat(SKIN7[None], len(c), 0)
        elif n.startswith('helper'): p['c'] = np.repeat((ROSE if 'tongue' in n else SILK)[None], len(c), 0)
        elif p['part'] == 2: p['c'] = np.repeat(HAIR7[None], len(c), 0)
        elif n == 'gem': p['c'] = np.repeat(SAPPHIRE[None], len(c), 0)
        elif p['part'] == 4: p['c'] = np.repeat(GOLD7[None], len(c), 0)
        elif n in ('underskirt', 'sleeve'): p['c'] = np.where((np.abs(c - LINING).sum(1) < .02)[:, None] | (n == 'underskirt'), SKY, SILK)
        elif n.startswith('boot'): p['c'] = np.where((np.abs(c - SOLE).sum(1) < .1)[:, None], GOLD7, SILK)
        else: p['c'] = np.repeat(SILK[None], len(c), 0)
def plan(name, ps):
    hands = lambda V, W: 0; mouth = lambda V, W: (V[:, 0] > .10) & (np.abs(V[:, 2]) < .030) & (V[:, 1] > 1.592) & (V[:, 1] < 1.632)
    r = dict(head=.42, headopen=.36, skin=.24, skin2=.4, bodice=.22, bodicetop=.5, underskirt=.15, overskirt=.26, sleeve=.22, panel=.3, paneledge=.35, underhem=.35, overhem=.5, overedge=.35, sleevehem=.3, sleeveline=.4, armband=.2, armcuff=.14, armcuffedge=.4, girdle=.4, collar=.4, bead=.3, gem=.35, setting=.25, relic=.4, filigree=.5, hipleaf=.35, armleaf=.35, collarleaf=.35, wing=.4, moon=.35, crown=.6, crownpoint=.6, bootL=.3, bootR=.3, scalp=.5, lock=.80).get(name, .5)
    if name.startswith('helper'): r = .4
    return r, mouth if name in ('head', 'headopen') else None, name not in ('scalp', 'lock', 'earring', 'paneledge', 'panel', 'bootL', 'bootR', 'helper-tongue'), 40 if ps[0]['part'] == 4 else 70 if ps[0]['part'] == 1 else 180
if __name__ == '__main__':
    import time; t = time.time(); a, W, F = skin(); soften(); gown(a, W, F); sleeves(a, W, F); neckpiece(a, F); shoes(a); hairs(a, W, F); crown(); print('built', time.time() - t); C.bake(); print('baked', time.time() - t); flat(); clean.recipe(P, plan, [SKIN7, ROSE, ROSE * .45, HAIR7, SILK, SKY, GOLD7, SAPPHIRE], ('head', 'headopen', 'lock', 'scalp')); C.write('cecilia', f'{C.here}/../../src/view/models/cecilia.ts'); pickle.dump(P, open('/tmp/cecilia-parts.pkl', 'wb'))
