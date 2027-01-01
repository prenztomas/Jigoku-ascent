"""Assembles Nishoto: a policeman's old uniform under a patched leather jacket, two belts, two revolvers."""
import bpy, nishoto_shape, sys, os, pickle, numpy as np, body, head, hair, garments, mh, char as C
from mesh import *
from scipy.spatial import cKDTree
here = C.here; D, Q, BI, NAMES, P, part, one = body.DIM, C.Q, C.BI, C.NAMES, C.P, C.part, C.one
C.SKIN = hexc('#c99a7c'); C.MOUTH, C.TEETH, C.LIPS = -.008, .0045, '#a8604e'
LEATHER, INSIDE, SHIRT, TROU, BELT, TIE, GOLD, STEEL, DARKST, WOOD, BOOT, SOLE, GLOVE = map(hexc, ('#50301b', '#22150f', '#4b5361', '#24262c', '#17130f', '#64101a', '#d8a83c', '#8a909a', '#4a4e57', '#6a3a1e', '#241812', '#0f0d0c', '#1c1714'))
arm_t = C.arm_t; WR = D['upper'] + D['fore']
def fix(V, F, out): return F if (vnorm(V, F) * out).sum() > 0 else F[:, ::-1]
def edges_uv(V, G, seam=None): return np.c_[reach(V, along(V, seam), .03) if seam is not None and len(seam) else np.ones(len(V)), reach(V, along(V, np.unique(boundary(G))), .04)]
def leather(name, V, G, W, c, ao=1., uv=None, t=0., inside=None, N=None, wear=.8):
    """leather parts carry g = 1, which is what the game's material looks for"""
    uv = edges_uv(V, G) if uv is None and t else uv; ao = np.broadcast_to(np.asarray(ao, float), (len(V),)).copy()
    if t: n0 = len(V); V, G, W, ao, uv = solidify(V, G, t, W, ao, uv); c = np.repeat(np.asarray(c)[None], len(V), 0); c[n0:] = INSIDE if inside is None else inside; uv[n0:] = 1; N = None if N is None else np.concatenate([N, -N])
    part(name, V, G, W, c, 1, ao=ao, uv=uv, g=wear, N=N)
# ---------------------------------------------------------------- body
def skin():
    a, W, F = C.skin(); names, w0 = mh.weights(len(a)); tip = sum(w0[:, i] for i, n in enumerate(names) if n.startswith('finger') and not n[8] == '1') + .55 * sum(w0[:, i] for i, n in enumerate(names) if n.startswith('finger') and n[8] == '1' and n[6] != '1')
    P[:] = [p for p in P if not p['name'].startswith('wrap')]; k = next(p for p in P if p['name'] == 'skin'); cen = k['V'][k['F']].mean(1); t = arm_t(cen); isarm = np.abs(cen[:, 2]) > .2
    m = np.where(isarm, t > WR - .03, (np.hypot(cen[:, 0] - .005, cen[:, 2]) < .112) & (cen[:, 1] > np.where(cen[:, 0] > .03, 1.395, 1.50))); ks = ('N', 'W', 'c', 'e', 'g', 'ao', 'uv', 'xa', 'xb', 'xc'); k['V'], k['F'], *r = compact(k['V'], k['F'][m], *[k[x] for x in ks]); [k.__setitem__(x, y) for x, y in zip(ks, r)]
    for p in P:  # a short, full beard: the jaw itself thickened, so it moves with every expression. The shader paints it (keep the outline in step)
        if p['name'] not in ('head', 'headopen'): continue
        v = p['V']; az, jw = np.abs(v[:, 2]), .008 * (p['name'] == 'headopen'); top = np.interp(az, [.024, .040], [1.637, 1.613]); top = top + (1.668 - top) * S(.098, .045, v[:, 0]) - jw; lip = np.hypot((v[:, 1] - 1.6062 + jw * .6) / .0085, v[:, 2] / .0275)
        m = S(top + .004, top - .012, v[:, 1]) * S(1.0, 1.7, lip) * S(.025, .045, v[:, 0]) * S(1.548 - jw * 2, 1.566 - jw * 2, v[:, 1]) * (p['part'] > 4); d = .0035 + .0030 * np.exp(-((v[:, 1] - 1.572) / .016) ** 2 - (v[:, 2] / .034) ** 2) + .0012 * noise(v[:, 1] * 210 + v[:, 2] * 160, 6); p['V'] = v + p['N'] * (d * m)[:, None]
    # fingerless gloves: the hand itself, thickened, cut off past the first knuckle
    cf = a[F].mean(1); hm = np.abs(cf[:, 2]) > .3; A_ = neighbours(F, len(a)); tp = tip.copy()
    for _ in range(3): tp = .5 * tp + .5 * (A_ @ tp)
    V, G, w = cut(a, F[hm], np.minimum(arm_t(a) - WR + .035, (.5 - tp) * .05), W); V = C.smooth(V, G, 3, .4); V = V + vnorm(V, G) * .0030; ha = w[:, BI['foL']] + w[:, BI['foR']]
    leather('glove', V, G, w, GLOVE, t=.0022)
    return a, W, F
# ---------------------------------------------------------------- uniform
def shirt(a, W, F):
    cen = a[F].mean(1); wf = W[F].mean(1); arm = wf[:, [BI[k] for k in ('upL', 'foL', 'haL', 'upR', 'foR', 'haR')]].sum(1); m = (cen[:, 1] > .97) & (cen[:, 1] < 1.575) & (np.hypot(cen[:, 0] - .005, cen[:, 2]) > np.where((cen[:, 0] > .045) & (np.abs(cen[:, 2]) < .085), np.interp(cen[:, 1], [1.43, 1.455, 1.50, 1.56], [0, .082, .108, .130]), np.interp(cen[:, 1], [1.45, 1.48, 1.52, 1.56], [0, .070, .093, .125]))) & ~((cen[:, 0] > 0) & (np.abs(cen[:, 2]) < .040 * S(1.415, 1.47, cen[:, 1])) & (cen[:, 1] > 1.415)) & (arm < .6) & (wf[:, BI['head']] < .05); V, G, w = compact(a, F[m], W); V = C.smooth(V, G, 40, .5); bod = garments.drape.Body(a, F)
    for _ in range(3): q, nn, h = bod.push(V, .002); V[q] += nn[q] * h[q, None]; V = C.smooth(V, G, 3, .4)
    N = vnorm(V, G)
    # a clean edge at the neck and armholes instead of the body's own triangles
    e = boundary(G); lk = {}; [lk.setdefault(int(x), []).append(int(y_)) for q in e for x, y_ in (q, q[::-1])]; ids = np.array([k_ for k_, v_ in lk.items() if len(v_) == 2]); nb = np.array([lk[int(k_)] for k_ in ids])
    for _ in range(40): V[ids] += .5 * (V[nb].mean(1) - V[ids])
    for _ in range(2): V = C.smooth(V, G, 2, .5)
    q, nn, h = bod.push(V, .002); V[q] += nn[q] * h[q, None]; N = vnorm(V, G)
    # cotton pulled toward the buttons and tucked in at the belt
    x, y, z = V.T; f = S(0, .05, x); r = .0045 * f * np.exp(-(np.abs(z) / .055) ** 1.5) * np.abs(np.sin(y * 42 + np.abs(z) * 30)) * S(1.42, 1.36, y) + .006 * S(1.10, 1.03, y) * (noise(np.arctan2(z, x) * 9, 4) - .3); V = V + N * (.0085 + r)[:, None]; ao = 1 - .5 * f * np.exp(-(np.abs(z) / .05) ** 2) * (np.abs(np.sin(y * 42 + np.abs(z) * 30)) < .22) * S(1.42, 1.36, y)
    B = garments.drape.Body(V, G); part('shirt', V, G, w, SHIRT, 1, ao=ao, N=vnorm(C.smooth(V, G, 5), G)); fr = lambda y, z: front(V, y, z)
    ys = np.linspace(1.435, 1.0, 26); q = np.array([[fr(y, 0) + .004, y, 0] for y in ys]); C.ribbon('placket', q, np.array([0, 0, 1.]), np.full(26, .0145), lambda y: near(V, w, [fr(y, 0), y, 0]), SHIRT * 1.06, seg=3, wave=0, t=.003)
    b, bg = ball(1)
    for y in (1.10, 1.045): part('button', b * [.0022, .0052, .0052] + [fr(y, 0) + .0065, y, 0], bg, np.repeat(near(V, w, [fr(y, 0), y, 0]), len(b), 0), GOLD, 4)
    # his left breast pocket, and above it the holes where the badge used to be
    for s in (-1, 1):
        g = np.array([[u, v] for u in np.linspace(-1, 1, 7) for v in np.linspace(0, 1, 5)]); y = 1.332 - .020 * g[:, 1] - .010 * g[:, 1] * (1 - np.abs(g[:, 0])); z = s * (.083 + g[:, 0] * .034); X = np.c_[[fr(yy, zz) + .004 for yy, zz in zip(y, z)], y, z]; G2 = fix(X, grid(7, 5), [1, 0, 0]); part('flap', *solidify(X, G2, .003)[:2], np.concatenate([carry(V, X, w)] * 2), SHIRT * 1.05, 1, uv=np.concatenate([edges_uv(X, G2)] * 2)); y0 = 1.309; part('button', b * [.0022, .0046, .0046] + [fr(y0, s * .083) + .0055, y0, s * .083], bg, np.repeat(near(V, w, [fr(y0, s * .083), y0, s * .083]), len(b), 0), GOLD, 4)
    return V, G, w, B
def front(V, y, z, r=.02):
    """how far forward a garment reaches at this height and side"""
    d = np.hypot(V[:, 1] - y, V[:, 2] - z); m = (d < r) & (V[:, 0] > 0); k = np.exp(-(d[m] / (r * .45)) ** 2); return (V[m, 0] * k).sum() / k.sum() if m.any() else .1
def near(V, w, p): return carry(V, np.array([p], float), w)
def around(a, F, ang, y):
    """distance from the neck's axis to the skin in each direction"""
    import mathutils; from mathutils.bvhtree import BVHTree; T = BVHTree.FromPolygons(a.tolist(), F.tolist()); out = []
    for x, yy in zip(ang, y): d = np.array([np.cos(x), 0, np.sin(x)]); o = np.array([.005, yy, 0]); h = T.ray_cast(mathutils.Vector((o + d * .3).tolist()), mathutils.Vector((-d).tolist()))[3]; out.append(.3 - h if h else .08)
    out = np.array(out)
    for _ in range(4): out[1:-1] = (out[:-2] + 2 * out[1:-1] + out[2:]) / 4
    return out
def lift(V, m, surf, gap, most=.05):
    """cloth lying on a shoulder: raise whatever sank below the surface under it"""
    import mathutils; from mathutils.bvhtree import BVHTree; T = BVHTree.FromPolygons(surf[0].tolist(), surf[1].tolist())
    for i in np.where(m)[0]:
        h = T.ray_cast(mathutils.Vector((V[i, 0], 1.75, V[i, 2])), mathutils.Vector((0, -1, 0)))[0]
        if h is not None and 0 < h[1] + gap - V[i, 1] < most: V[i, 1] = h[1] + gap
def shirt_collar(sv, a, F):
    """soft collar, top button undone, with the points falling outward"""
    n, nv = 57, 11; u = np.linspace(-1, 1, n); s = np.sign(u); an = np.pi - (1 - np.abs(u)) * 0 - np.abs(u) * (np.pi - .30); an = an * np.where(u < 0, -1, 1); c = .5 + .5 * np.cos(an); fr = S(.55, 1, np.abs(u)); y0 = 1.536 - .074 * c ** 1.3; r = np.clip(around(a, F, an, y0 + .016), .055, .098) + .007; out = np.c_[np.cos(an), 0 * u, np.sin(an)]; V = np.zeros((n, nv, 3)); up = np.array([0, 1, 0]); side = np.c_[0 * u, 0 * u, s]
    for j in range(nv):
        t = j / (nv - 1); st, f = S(0, .36, t), np.clip((t - .30) / .70, 0, 1); L = .036 + .034 * np.exp(-((np.abs(u) - .97) / .16) ** 2); V[:, j] = np.array([.005, 0, 0]) + out * (r + .0095 * np.sin(np.pi * min(1, f * 2.2)) * (f > 0) + .020 * f)[:, None] + up * (y0 + .032 * (1 - .35 * fr) * st - (.026 + L) * f ** 1.2)[:, None] + side * (.030 * f * fr)[:, None]
    V = V.reshape(-1, 3); tt = np.tile(np.linspace(0, 1, nv), n)
    for b in (garments.drape.Body(sv[0], sv[1]), garments.drape.Body(a, F)): m, nn, h = b.push(V, .0105); m &= tt > .5; V[m] += nn[m] * h[m, None]
    lift(V, tt > .4, sv, .0115); G = fix(V, grid(n, nv), np.repeat(out, nv, 0)); V = C.smooth(V, G, 3, .5); lift(V, tt > .4, sv, .0105); w = one(len(V), ('chest', .92), ('neck', .08)); uv = edges_uv(V, G); V, G, w, uv = solidify(V, G, .0032, w, uv); part('shirtcollar', V, G, w, SHIRT * 1.12, 1, uv=uv)
def tie(sv, sw):
    """knot pulled down, tails crooked"""
    V = sv[0]; fr = lambda y, z: front(V, y, z); n = 22; q = np.linspace(0, 1, n); y = 1.405 - .315 * q; z = .004 + .012 * np.sin(q * 2.6); pts = np.c_[[fr(a, b) + .0125 + .010 * np.sin(q_ * np.pi) for a, b, q_ in zip(y, z, q)], y, z]; wd = np.interp(q, [0, .12, .86, 1], [.0105, .0150, .0300, .003]); C.ribbon('tie', pts, np.array([0, 0, 1.]), wd, lambda yy: near(V, sw, [fr(yy, 0), yy, 0]), TIE, seg=5, wave=.0022, t=.004, seed=2)
    pts2 = pts[:17] * [1, 1, 1] + [-.004, 0, .010]; pts2[:, 2] += .016 * q[:17]; C.ribbon('tietail', pts2, np.array([0, 0, 1.]), wd[:17] * .72, lambda yy: near(V, sw, [fr(yy, 0), yy, 0]), TIE * .8, seg=4, wave=.001, t=.003, seed=4)
    K, g = box([fr(1.41, 0) + .014, 1.411, .003], [.0085, 0, 0], [0, .0175, .002], [0, -.001, .0185], .45, .66); part('knot', K, g, np.repeat(near(V, sw, [fr(1.41, 0), 1.41, 0]), len(K), 0), TIE, 1)
    for s in (-1, 1):  # the loop, slack, disappearing under the collar
        r = np.linspace(0, 1, 9); pts = np.c_[fr(1.41, 0) + .010 - .030 * r ** 1.5, 1.416 + .050 * r, s * (.012 + .038 * r)]; m, nn, h = garments.drape.Body(*sv).push(pts, .0045); pts[m] += nn[m] * h[m, None]; C.ribbon('tieloop', pts, np.array([0, -.8, s * .5]), np.full(9, .0085), lambda yy: one(1, ('chest', .9), ('neck', .1)), TIE, seg=3, wave=0, t=.003, out=(1, .3, 0))
def trousers(a, W, F):
    X, q, top = R['t']; G = q['F']; V = C.smooth(X, G, 3); y0 = V[:, 1]; s = np.sign(V[:, 2]); ax = np.c_[-.012 + 0 * y0, y0, s * .114]; k = S(.36, .235, y0); r = V - ax; V = ax + r * (1 - .34 * k)[:, None]; V[:, 1] -= .006 * S(.42, .30, y0) * S(.24, .27, y0)  # tucked into the boots, bagging just above them
    N = vnorm(V, G); y = V[:, 1]; z = V[:, 2] - s * D['hipW']; an = np.arctan2(z * s, V[:, 0]); w = noise(an * 1.6 + s * 3, 33); ridge = lambda p: (lambda f: np.minimum(f / .3, (1 - f) / .7))(p % 1)
    st = S(.42, .33, y) * S(.23, .27, y); kn = np.exp(-((y - .53) / .06) ** 2) * (np.cos(an) < .4); fan = np.exp(-((np.hypot(V[:, 0] - .03, (y - .80) * .9) - .15) / .085) ** 2) * S(.10, .02, np.abs(V[:, 2])); p1, p2, p3 = y / .040 + .5 * np.sin(an + s) + .9 * w, y / .052 + .7 * np.cos(an) + .5 * w, np.arctan2(y - .80, np.abs(V[:, 2]) + .03) * 2.6 + .4 * w
    V = V + N * (.0075 * st * (ridge(p1) - .45) + .007 * kn * (ridge(p2) - .4) + .006 * fan * (ridge(p3) - .4))[:, None]; cr = np.maximum.reduce([st * S(.8, 1, 1 - ridge(p1)), .8 * kn * S(.84, 1, 1 - ridge(p2)), .7 * fan * S(.84, 1, 1 - ridge(p3))]); press = np.exp(-((V[:, 2] - s * .114) / .0045) ** 2) * (V[:, 0] > 0) * S(.42, .5, y) * S(.95, .85, y); V[:, 0] += .003 * press
    ao = np.minimum(C.folds(V, G, .8), 1 - .6 * cr); V, NN = C.plump(V, G, .5); G = G[V[G].mean(1)[:, 1] > .20]; si = seams(q['F'], q['P']); sl = along(V, si); keep = np.zeros(len(V), bool); keep[si] = True; V0 = V; V, G, NN, ao, keep = compact(V, G, NN, ao, keep); V2, G2 = blender(V, G, 'reduce', .7, keep); w = C.skinned(V2, G2, a, W, ('spine', 'chest', 'neck', 'head', 'upL', 'upR', *C.ARMS), 10, {'ftL': 'shL', 'ftR': 'shR', 'spine': 'hips'})
    part('trousers', V2, G2, w, TROU, 1, N=unit(carry(V, V2, NN)), ao=carry(V, V2, ao), uv=np.c_[reach(V2, sl, .03), np.ones(len(V2))])
# ---------------------------------------------------------------- jacket
def jacket(a, W, F):
    X, q, col = R['j']; m = ~col[q['F']].all(1); G0 = q['F'][m]; V = C.smooth(X, q['F'], 3); t = arm_t(V); sl_ = S(.06, .12, t); an = np.arctan2(V[:, 0], V[:, 1] + np.abs(V[:, 2]) - D['shoulderY'] - D['shoulderW'])
    # drawn folds: rings at the elbow, stacked at the cuff, pulled from the armpit
    N = vnorm(V, q['F']); w = noise(an * 1.4 + np.sign(V[:, 2]) * 2, 8); ridge = lambda p: (lambda f: np.minimum(f / .3, (1 - f) / .7))(p % 1); el = np.exp(-((t - .27) / .055) ** 2) * (.45 + .55 * (V[:, 0] > 0)); cu = S(.40, .47, t) * S(.575, .54, t); p1 = t / .036 + .5 * np.sin(an + .5) + .8 * w; p2 = t / .030 + .45 * np.cos(an) + .7 * w; ap = np.exp(-((np.hypot(np.abs(V[:, 2]) - .205, V[:, 1] - 1.33) - .07) / .05) ** 2) * (np.abs(V[:, 2]) < .235); p3 = np.arctan2(V[:, 1] - 1.33, .24 - np.abs(V[:, 2])) * 2.4 + .5 * w; wa = np.exp(-((V[:, 1] - 1.03) / .05) ** 2) * (t < .02); p4 = V[:, 1] / .05 + .8 * np.sin(np.arctan2(V[:, 2], V[:, 0]) * 2) + w
    V = V + N * (sl_ * (.0105 * el * (ridge(p1) - .42) + .008 * cu * (ridge(p2) - .42)) + .008 * ap * (ridge(p3) - .4) + .006 * wa * (ridge(p4) - .4))[:, None]; cr = np.maximum.reduce([sl_ * el * S(.78, 1, 1 - ridge(p1)), sl_ * cu * S(.8, 1, 1 - ridge(p2)), .9 * ap * S(.82, 1, 1 - ridge(p3)), .6 * wa * S(.85, 1, 1 - ridge(p4))])
    # knit it in at the waist, so it hangs like a bomber and not a coat
    ax = np.array([.01, 0, 0]); k = S(1.0, .955, V[:, 1]) * (t < .1); V = V - (V - ax) * [1, 0, 1] * (.055 * k)[:, None]
    ao = np.minimum(C.folds(V, q['F'], .7), 1 - .62 * cr); V, _ = C.plump(V, q['F'], .55); V4 = C.smooth(V, q['F'], 5, .6); NN = unit(vnorm(V4, q['F']) * 1.7 - vnorm(C.smooth(V4, q['F'], 14, .6), q['F']) * .7); si = seams(G0, q['P'][m]); sl = along(V, si); keep = np.zeros(len(V), bool); keep[si] = True; V, G, NN, ao, keep = compact(V, G0, NN, ao, keep); bd = np.unique(boundary(G)); keep[bd] = True
    w = C.skinned(V, G, a, W, ('haL', 'haR', 'head', 'neck', *C.LEGS), 12, {'haL': 'foL', 'haR': 'foR', 'neck': 'chest', 'thL': 'hips', 'thR': 'hips'})
    # below the belt it swings a little, on the same springs as a coat tail
    h = .55 * S(1.02, .95, V[:, 1]) * (arm_t(V) < .1); an2 = np.arctan2(V[:, 2], V[:, 0]); bk, lf, rt = np.clip(-np.cos(an2), 0, 1), np.clip(-np.sin(an2), 0, 1), np.clip(np.sin(an2), 0, 1); tot = bk + lf + rt + 1e-6; w = w * (1 - h)[:, None]
    for b, x in (('kB1', bk), ('kL1', lf), ('kR1', rt)): w[:, BI[b]] += h * x / tot
    V2, G2 = blender(V, G, 'reduce', .72, keep); el = along(V, bd); w2 = carry(V, V2, w); leather('jacket', V2, G2, w2, LEATHER, carry(V, V2, ao), np.c_[reach(V2, sl, .03), reach(V2, el, .04)], t=.0075, N=unit(carry(V, V2, NN)), wear=1.)
    return V, G, w, X, q, col
def lapel(J):
    """the big leather collar, folded over and down onto the chest"""
    V0, G0, w0, X, q, col = J; F = q['F']; inner = {(x, y) for f in F[col[F].all(1)].tolist() for x, y in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0]))}; outer = {(y, x) for f in F[~col[F].all(1)].tolist() for x, y in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0]))}
    base = np.array(sorted({i for p in inner & outer for i in p})); p = X[base]; an = np.arctan2(p[:, 2], -(p[:, 0] + .01)); i = np.argsort(an); p, an = p[i], an[i]; n = 65; s = np.linspace(an[0], an[-1], n); B = np.stack([np.interp(s, an, p[:, k]) for k in range(3)], 1); u = np.linspace(-1, 1, n)
    for _ in range(10): B[1:-1] += .5 * ((B[:-2] + B[2:]) / 2 - B[1:-1])
    fr = np.abs(u) ** 2.0; rad = unit((B - [.0, 0, 0]) * [1, 0, 1]); side = np.c_[0 * u - .12, 0 * u, np.sign(u)]; side = side * np.sign((side * B * [0, 0, 1]).sum(1))[:, None]; o = unit(rad * (1 - fr)[:, None] + side * fr[:, None]); nv = 13; V = np.zeros((n, nv, 3)); body_ = garments.drape.Body(V0, G0)
    L = .060 + .040 * S(.55, .97, np.abs(u)); ho = .040 - .022 * S(.6, 1, np.abs(u))
    kn = np.c_[.002 + rad[:, 0] * .108, 1.528 - .045 * fr, rad[:, 2] * .100]; hug = (1 - S(.35, .92, np.abs(u))) * .85
    for j in range(nv):
        t = j / (nv - 1); up = S(0, .30, t); f = np.clip((t - .24) / .76, 0, 1); base_ = B + (kn - B) * (hug * up * (1 - .25 * S(.3, 1, t)))[:, None]; V[:, j] = base_ + np.array([0, 1, 0]) * (ho * up * (1 - .5 * hug))[:, None] + o * (-.006 * up + .012 * np.sin(np.pi * min(1, f * 2.2)) * (f > 0) + L * .80 * f)[:, None] - np.array([0, 1, 0]) * ((ho + L * .45) * f ** 1.25)[:, None] - np.array([0, 1, 0]) * (.034 * f * S(.80, 1, np.abs(u)))[:, None] + rad * (.0025 * np.sin(u * 21) * f)[:, None]
    V = V.reshape(-1, 3); roll = np.tile(np.linspace(0, 1, nv), n) > .45
    for _ in range(3): m, nn, h = body_.push(V, .010); m &= roll; V[m] += nn[m] * h[m, None]
    G = fix(V, grid(n, nv), np.tile([0, 1, 0], (len(V), 1)) * .5 + np.repeat(o, nv, 0)); V = C.smooth(V, G, 2); tt = np.tile(np.linspace(0, 1, nv), n); w = carry(V0, V, w0, 6) * .9 + one(len(V), ('chest', .8), ('neck', .2)) * .1; leather('lapel', V, G, w, LEATHER * 1.05, 1 - .3 * S(.2, 0, tt), t=.006, wear=.9)
def hems(J):
    """cuffs, waistband and the open zip"""
    V, G, w, *_ = J; b = boundary(G); nx = {x: y for x, y in b.tolist()}; loops = []
    while nx:
        s = next(iter(nx)); l = [s]; c = nx.pop(s)
        while c != s and c in nx: l.append(c); c = nx.pop(c)
        loops.append(np.array(l))
    loops.sort(key=len, reverse=True); N = vnorm(V, G)
    for l in loops:
        p = V[l]
        if np.abs(p[:, 2]).min() > .4:  # a sleeve end
            s = np.sign(p[0, 2]); d = np.array([0, -Q, s * Q]); c = p.mean(0); r = p - c - np.outer((p - c) @ d, d); an = np.arctan2(r[:, 0], r @ np.array([0, Q, s * Q])); th = np.linspace(-np.pi, np.pi, 28, endpoint=False); rr = np.array([np.linalg.norm(r, axis=1)[np.argsort(np.abs(np.angle(np.exp(1j * (an - x)))))[:4]].mean() for x in th]); rr = np.clip(rr, 0, .056) * .93 + .001; K = []
            for x, q in zip(th, rr):
                for v, o in ((-.040, .003), (-.034, .0075), (-.004, .0075), (.004, .0055), (.004, -.004)): K.append(c + d * (v - .002) + (np.array([1, 0, 0]) * np.sin(x) + np.array([0, Q, s * Q]) * np.cos(x)) * (q + o))
            K = np.array(K); g = fix(K, grid(28, 5, True), K - c); wv = one(len(K), ('fo' + ('L' if s < 0 else 'R'), 1)); leather('cuff', K, g, wv, LEATHER * .82, uv=np.c_[np.ones(len(K)), np.tile([.0, .35, .35, 0, 0], 28)], wear=.9)
        elif len(l) > 60:  # hem and front edges in one run
            hem = l[V[l][:, 1] < np.percentile(V[l][:, 1], 5) + .035]; fe = l[(V[l][:, 0] > .05) & (V[l][:, 1] > .985) & (V[l][:, 1] < 1.44) & (np.abs(V[l][:, 2]) < .13)]
            for s in (-1, 1):
                e = fe[np.sign(V[fe][:, 2]) == s]
                if len(e) < 5: continue
                e = e[np.argsort(-V[e][:, 1])]; ys = np.linspace(V[e][0, 1], V[e][-1, 1], 40); o = np.argsort(V[e][:, 1]); pts = np.stack([np.interp(ys, V[e][o, 1], V[e][o, k]) for k in range(3)], 1)
                for _ in range(4): pts[1:-1] += .5 * ((pts[:-2] + pts[2:]) / 2 - pts[1:-1])
                K = []; 
                for i, x in enumerate(pts):
                    for dz, dx in ((.0, .0035), (-.0075, .0035), (-.0075, -.0065), (0, -.0065)): K.append(x + [dx, 0, s * dz - s * .001])
                K = np.array(K); g = fix(K, grid(4, 40, False), 0 * K + 1) if False else grid(40, 4); g = fix(K, g, np.tile([.3, 0, -s], (len(K), 1))); part('zip', K, g, carry(V, K, w), GOLD * .75, 1, uv=np.c_[np.ones(len(K)), np.ones(len(K))])
    return
# ---------------------------------------------------------------- belts, holsters, guns
def ring(th, R, y, half, t, tilt=(0, 0), n=6):
    V = []
    for x, r in zip(th, R):
        yy = y + tilt[0] * np.sin(x) + tilt[1] * np.cos(x)
        for v, o in ((-1, 0), (-1, t * .8), (-.8, t), (.8, t), (1, t * .8), (1, 0)): V.append([(r + o) * np.cos(x), yy + v * half, (r + o) * np.sin(x)])
    V = np.array(V); return V, fix(V, grid(len(th), 6, True), V * [1, 0, 1])
def waist_r(y, pad=.0):
    v = np.concatenate([p['V'] for p in P if p['name'] in ('trousers', 'shirt')]); an = np.arctan2(v[:, 2], v[:, 0]); r = np.hypot(v[:, 0], v[:, 2]); th = np.linspace(-np.pi, np.pi, 64, endpoint=False); m = np.abs(v[:, 1] - y) < .03; rr = np.array([r[m & (np.abs(np.angle(np.exp(1j * (an - x)))) < .14)].max() for x in th])
    for _ in range(5): rr = (np.roll(rr, 1) + 2 * rr + np.roll(rr, -1)) / 4
    return th, rr + pad
def box(c, X, Y, Z, bev=.25, taper=1.):
    """a rounded-off block with half axes X, Y, Z"""
    b, g = ball(2); e = np.sign(b) * np.abs(b) ** bev; e = e * (1 + (taper - 1) * (.5 - .5 * e[:, 1:2]) * [1, 0, 1]); V = np.asarray(c) + e[:, :1] * np.asarray(X) + e[:, 1:2] * np.asarray(Y) + e[:, 2:] * np.asarray(Z); return V, fix(V, g, V - np.asarray(c))
def buckle(c, n, w_, h_, W):
    n = unit(np.array(n, float)); s = unit(np.cross([0, 1, 0], n)); up = np.array([0, 1, 0]); a = np.linspace(0, 2 * np.pi, 24, endpoint=False); V = []; sq = lambda x: np.sign(x) * np.abs(x) ** .35
    for x in a:
        for k, o in ((1, 0), (1.0, .004), (.92, .0055), (.70, .0055), (.62, .004), (.62, 0)): V.append(c + s * sq(np.cos(x)) * w_ * k + up * sq(np.sin(x)) * h_ * (k if k == 1 else 1 - (1 - k) * w_ / h_) + n * o)
    V = np.array(V); G = grid(24, 6, True); part('buckle', V, fix(V, G, np.tile(n, (len(V), 1))), one(len(V), *W), GOLD, 4); V, G = box(c + n * .004, s * w_ * .95, up * .0022, n * .002); part('buckle', V, G, one(len(V), *W), GOLD * .9, 4)
def belts():
    th, r = waist_r(1.005); V, G = ring(th, r + .001, 1.004, .0215, .0065); leather('belt', V, G, one(len(V), ('hips', 1)), BELT * 1.4, uv=np.c_[np.ones(len(V)), np.tile([0, .1, .33, .33, .1, 0], 64)]); f = np.interp(0, th, r); buckle(np.array([f + .008, 1.004, 0]), (1, 0, 0), .027, .025, (('hips', 1),))
    # the gun belt hangs lower, dropping to his right
    th, r = waist_r(.955); tl = (-.014, .010); V, G = ring(th, r + .003, .955, .026, .0085, tl); leather('gunbelt', V, G, one(len(V), ('hips', 1)), hexc('#4a2c18'), uv=np.c_[np.ones(len(V)), np.tile([0, .1, .33, .33, .1, 0], 64)]); at = lambda x, o=0.: np.array([(np.interp(x, th, r) + .0115 + o) * np.cos(x), .955 + tl[0] * np.sin(x) + tl[1] * np.cos(x), (np.interp(x, th, r) + .0115 + o) * np.sin(x)]); nr = lambda x: np.array([np.cos(x), 0, np.sin(x)]); buckle(at(.22), nr(.22), .032, .030, (('hips', 1),))
    for x in np.r_[np.linspace(.62, 1.02, 6), np.linspace(-1.02, -.45, 8)]:  # cartridge loops
        c = at(x, .002); n = nr(x); s = np.cross([0, 1, 0], n); a = np.linspace(0, 2 * np.pi, 7, endpoint=False); V = np.array([c + (s * np.cos(q) + n * np.sin(q)) * rr + np.array([0, y, 0]) for q in a for y, rr in ((-.019, .0), (-.019, .0058), (.012, .0058), (.012, .0045), (.022, .0040), (.026, .0))]); part('round', V, fix(V, grid(7, 6, True), V - c), one(len(V), ('hips', 1)), GOLD * .92, 4)
    for x, wd, hh in ((2.45, .026, .030), (-2.5, .030, .026), (3.1, .022, .024)): c = at(x, .012); n = nr(x); s = np.cross([0, 1, 0], n); V, G = box(c, s * wd, [0, hh, 0], n * .013); leather('pouch', V, G, one(len(V), ('hips', 1)), BELT * 1.5); V, G = box(c + n * .004 + [0, hh * .5, 0], s * wd * 1.05, [0, hh * .56, 0], n * .0125); leather('pouch', V, G, one(len(V), ('hips', 1)), BELT * 1.75)
    return at, nr
def extrude(poly, h, bev=.0012, M=None):
    """a flat outline turned into a plate with softened edges. poly in (x, y), thickness along z"""
    import mathutils.geometry as mg; from mathutils import Vector; p = np.array(poly, float); a = (p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]).sum(); p = p if a > 0 else p[::-1]; n = len(p); e = unit(np.roll(p, -1, 0) - p); nn = np.c_[e[:, 1], -e[:, 0]]; vn = unit(nn + np.roll(nn, 1, 0)); q = p - vn * bev; T = np.array(mg.tessellate_polygon([[Vector((*x, 0)) for x in p]])); L = [np.c_[q, np.full(n, h)], np.c_[p, np.full(n, h - bev)], np.c_[p, np.full(n, -h + bev)], np.c_[q, np.full(n, -h)]]; V = np.concatenate(L); F = []
    A = np.cross(np.c_[p, 0 * p[:, 0]][T[:, 1]] - np.c_[p, 0 * p[:, 0]][T[:, 0]], np.c_[p, 0 * p[:, 0]][T[:, 2]] - np.c_[p, 0 * p[:, 0]][T[:, 0]])[:, 2]; T = np.where(A[:, None] > 0, T, T[:, ::-1]); F += T.tolist() + (T[:, ::-1] + 3 * n).tolist()
    for k in range(3):
        for i in range(n): j = (i + 1) % n; F += [[k * n + i, (k + 1) * n + i, (k + 1) * n + j], [k * n + i, (k + 1) * n + j, k * n + j]]
    F = np.array(F); return V, F  # (faces run counter-clockwise from outside)
def lathe(x, r, n=12, flute=0.):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); V = np.array([[xx, rr * np.cos(q) * (1 - flute * (np.cos(q * 6) > .4) * (0 < i < len(x) - 1)), rr * np.sin(q) * (1 - flute * (np.cos(q * 6) > .4) * (0 < i < len(x) - 1))] for q in a for i, (xx, rr) in enumerate(zip(x, r))]); return V, fix(V, grid(n, len(x), True), V * [0, 1, 1] + [0, 0, 0])
def revolver():
    """a long service revolver, heavier than life so it reads on a phone. Barrel along +x, grip down, origin where the fist closes"""
    out = []; add = lambda vf, c, pt=4, o=(0, 0, 0), g=0.: out.append((vf[0] + np.array(o), vf[1], c, pt, g)); Y = .058
    add(extrude([(.062, .008), (.205, .008), (.212, .012), (.212, .024), (.196, .029), (.205, .039), (.196, .040), (.188, .030), (.062, .030)], .0085), STEEL, o=(0, Y - .018, 0)); add(lathe([.2125, .2126, .205], [.0072, .0045, .0045]), DARKST, o=(0, Y + .002, 0)); add(lathe([.080, .195], [.0055, .0055], 8), STEEL * .8, o=(0, Y - .016, 0))
    add(extrude([(-.030, .060), (-.018, .073), (.064, .076), (.066, .040), (.058, .028), (.020, .026), (-.004, .018), (-.012, -.004), (-.026, .000), (-.036, .030)], .0092), DARKST); add(lathe([.012, .013, .017, .050, .056, .057], [0, .0185, .0215, .0215, .0195, 0], 24, .16), STEEL * 1.05, o=(0, Y - .006, 0)); add(extrude([(-.034, .058), (-.026, .060), (-.028, .076), (-.042, .088), (-.049, .085), (-.040, .074)], .0045), STEEL)
    a = np.linspace(-.25, 3.6, 13); o = np.array([.037, .026]); g = [(o + np.array([.026 * np.cos(q), -.024 * np.sin(q)])).tolist() for q in a] + [(o + np.array([.0205 * np.cos(q), -.0185 * np.sin(q)])).tolist() for q in a[::-1]]; add(extrude(g, .0042), DARKST); add(extrude([(.030, .026), (.036, .026), (.034, .014), (.028, .008), (.030, .016)], .0032), STEEL)
    add(extrude([(-.032, .034), (-.012, .024), (-.005, .004), (-.008, -.024), (-.017, -.050), (-.013, -.064), (-.040, -.070), (-.052, -.058), (-.045, -.030), (-.036, -.002), (-.040, .020)], .0135, .0045), WOOD); b, bg = ball(1); add((b * [.0055, .0055, .0155], bg), GOLD, o=(-.024, -.004, 0)); add(extrude([(-.018, -.062), (-.012, -.0655), (-.040, -.0715), (-.046, -.066)], .0145), GOLD * .9)
    return out
def place(name, gun, M, o, W):
    for V, F, c, pt, g in gun: X = V @ np.asarray(M).T + o; F = F if np.linalg.det(M) > 0 else F[:, ::-1]; part(name, X, F, one(len(X), *W), c, pt, g=g)
def armed(at, nr):
    """both guns twice over: holstered, and in the fists. The game shows whichever is in use"""
    g = revolver(); TR = next(p for p in P if p['name'] == 'trousers')
    for s, S_, b in ((1, 'R', 's2'), (-1, 'L', 's1')):
        x = s * 1.50; c = at(x, .014); th_ = np.concatenate([p['V'] for p in P if p['name'] == 'trousers']); m = (np.abs(th_[:, 1] - .80) < .03) & (th_[:, 2] * s > 0); zo = np.abs(th_[m, 2]).max(); m2 = (np.abs(th_[:, 1] - .70) < .03) & (th_[:, 2] * s > 0); zo = max(zo, np.abs(th_[m2, 2]).max()); base = np.array([.012, .865, s * (zo + .024)])
        # holster: a leather scabbard for the barrel, with a drop loop up to the belt
        prof = [(-.036, .052), (.030, .060), (.036, .030), (.030, -.02), (.024, -.10), (.014, -.165), (-.008, -.168), (-.018, -.10), (-.034, -.02), (-.044, .02)]; V, F = extrude(prof, .0165, .007); V = V * [1, 1, s] + base; F = F if s > 0 else F[:, ::-1]; leather('holster', V, F, one(len(V), ('hips', .12), ('th' + S_, .88)), hexc('#53301a')); V, F = extrude([(-.030, .040), (.026, .046), (.020, .115), (-.018, .115)], .004, .002); V = V * [1, 1, s] + base - [0, 0, s * .012]; k = S(.93, .975, V[:, 1])[:, None]; V = V + (np.c_[0 * k, 0 * k, np.full(len(V), c[2]) - V[:, 2]]) * k * .8; leather('holster', V, F if s > 0 else F[:, ::-1], one(len(V), ('hips', .5), ('th' + S_, .5)), hexc('#53301a') * .9)
        M = np.stack([[0, -1, 0], [1, 0, 0], [0, 0, s]], 1).astype(float); place('gunhip', g, M, base + [-.060, .058, 0], ((b, 1),))  # muzzle down, grip to the back... the grip hangs behind him
        d = np.array([0, -Q, s * Q]); up = np.array([1., 0, 0]); MH = np.stack([d, up, np.cross(d, up)], 1); wr = np.array([0, D['shoulderY'] - Q * WR, s * (D['shoulderW'] + Q * WR)]); place('gunhand', g, MH, wr + d * .092 + np.array([0, -Q, -s * Q]) * .012 + up * .006, (('h1' if s < 0 else 'h2', 1),))
def boots(a):
    ys = np.array([0, .004, .020, .026, .0262, .036, .052, .070, .090, .112, .140, .170, .200, .228, .240, .243, .236]); xf = np.array([.188, .200, .203, .200, .192, .194, .184, .160, .122, .088, .068, .060, .058, .060, .062, .060, .054]); xb = -np.array([.078, .086, .088, .086, .079, .080, .080, .078, .076, .073, .072, .074, .078, .082, .084, .082, .076]); hw = np.array([.045, .0525, .054, .053, .0475, .0495, .050, .049, .0475, .0460, .0470, .0500, .0540, .0575, .0590, .0580, .0520]); n = 44; th = np.linspace(0, 2 * np.pi, n, endpoint=False)
    for s, S_ in ((-1, 'L'), (1, 'R')):
        V, c, ao = [], [], []
        for x in th:
            for k, y in enumerate(ys):
                cx, sx = np.cos(x), np.sin(x); e = 2 / 2.3; X = np.sign(cx) * abs(cx) ** e; Z = np.sign(sx) * abs(sx) ** e; m, h = (xf[k] + xb[k]) / 2, (xf[k] - xb[k]) / 2; px = m + h * X; ln = S(.08, .17, h); wid = 1 + ln * (.14 * np.exp(-((px - .11) / .05) ** 2) - .15 * np.exp(-((px - .02) / .04) ** 2)); inn = 1 - .12 * ln * S(.05, .19, px) * (Z * s < 0); cre = .0045 * np.sin(y * 150 + 1.5 * cx) * S(.085, .10, y) * S(.17, .13, y)
                V.append([px + cre * cx, y + .010 * S(.13, .2, px) * (y < .06), s * (D['hipW'] + .008) + (hw[k] + cre) * Z * wid * inn]); c.append(SOLE if k < 4 else BOOT); ao.append(.35 if k in (4, 15, 16) else 1 - .45 * S(.5, 1, -np.sin(y * 150 + 1.5 * cx)) * S(.085, .10, y) * S(.17, .13, y))
        V = np.array(V); nk = len(ys); G = fix(V, grid(n, nk, True), V - [.03, .06, s * D['hipW']]); b = len(V); V = np.concatenate([V, [[.06, 0, s * D['hipW']]]]); cap = np.array([[i * nk, ((i + 1) % n) * nk, b] for i in range(n)]); capn = np.cross(V[cap[0, 1]] - V[cap[0, 0]], V[b] - V[cap[0, 0]])[1]; G = np.concatenate([G, cap if capn < 0 else cap[:, ::-1]]); c.append(SOLE); ao.append(1); y = V[:, 1]; up = S(.085, .13, y)[:, None]; W = one(len(V), ('ft' + S_, 1)) * (1 - up) + one(len(V), ('sh' + S_, 1)) * up
        part('boot' + S_, V, G, W, np.array(c), 1, ao=np.array(ao), g=(y > .024) * 1., uv=np.c_[np.ones(len(V)), S(0, .02, np.abs(y - .243))]); X0 = V
        for i, yy in enumerate(np.linspace(.085, .222, 7)):  # laces
            f = np.interp(yy, ys[5:], xf[5:]) + .003; z0 = s * (D['hipW'] + .008); q = np.linspace(-1, 1, 7); pts = np.c_[f - .012 * q ** 2, yy + .008 * q * (1 if i % 2 else -1), z0 + q * .021]; a_ = np.linspace(0, 2 * np.pi, 5, endpoint=False); T = np.array([p + (np.array([1, .3, 0]) * np.cos(x) + np.array([0, 1, 0]) * np.sin(x)) * .0030 for p in pts for x in a_]); g = np.array([[i0 * 5 + j, i0 * 5 + (j + 1) % 5, (i0 + 1) * 5 + (j + 1) % 5] for i0 in range(6) for j in range(5)] + [[i0 * 5 + j, (i0 + 1) * 5 + (j + 1) % 5, (i0 + 1) * 5 + j] for i0 in range(6) for j in range(5)]); u2 = S(.085, .13, yy); part('lace', T, fix(T, g, T - np.repeat(pts, 5, 0)), one(len(T), ('ft' + S_, 1 - u2 + 1e-6), ('sh' + S_, u2)), hexc('#8c7a5e'), 4)
        yb = .206; V, G = [], None; q = np.array([[xb_ + (xf_ - xb_) * .5 + (xf_ - xb_) * .5 * np.cos(x) * 1.04, v_ * .009 + yb, s * (D['hipW'] + .008) + (hw_ + .003 + o) * np.sin(x)] for x in np.linspace(0, 2 * np.pi, 36, endpoint=False) for v_, o in ((-1, 0), (-1, .003), (1, .003), (1, 0)) for xf_, xb_, hw_ in [(np.interp(yb, ys[5:], xf[5:]) + o, np.interp(yb, ys[5:], xb[5:]) - o, np.interp(yb, ys[5:], hw[5:]))]]); leather('bootstrap', q, fix(q, grid(36, 4, True), q - [0, yb, s * D['hipW']]), one(len(q), ('sh' + S_, 1)), BELT * 1.6)
# ---------------------------------------------------------------- hair
def combed(az, el, l, w, lift, flick, twist, sway, seg=9):
    """a lock that follows the skull back and down, standing off it by `lift` in the middle"""
    p, n = hair.on(az, el, 0); P_ = [p + n * .001]; q = p
    for i in range(seg):
        t = (i + 1) / seg; r = (q - hair.C) / hair.R; n = unit(r / hair.R); g = np.array([-1, -.10, q[2] * 1.2 + sway + .10 * (1 - t)]); d = unit(g - n * (g @ n)) if abs(n[0]) < .93 else unit(np.array([-.05, -1, q[2] * 2 + sway])); d = unit(d + np.array([0, -.9, 0]) * S(-.35, -.8, n[0])); d = unit(d - n * (d @ n)); q = q + d * l / seg; r = (q - hair.C) / hair.R; q = hair.C + r / np.linalg.norm(r) * hair.R; n = unit(r / hair.R); P_.append(q + n * (.007 + lift * np.sin(np.pi * min(1, t * .85 + .10)) + flick * t ** 3))
    return hair.strip(np.array(P_), w, .30, twist)
def hairs(a, W, F):
    hd = one(1, ('head', 1)); hair.C, hair.R = np.array([.050, 1.7085, 0]), np.array([.1115, .0930, .0785]); cap = (W[:, BI['head']][F].min(1) > .6); cen = a[F].mean(1); az = np.degrees(np.arctan2(np.abs(cen[:, 2]), cen[:, 0] - .05)); line = np.interp(az, [0, 20, 36, 48, 56, 64, 71, 79, 88, 97, 112, 135, 180], [1.764, 1.766, 1.768, 1.757, 1.735, 1.716, 1.698, 1.655, 1.668, 1.706, 1.690, 1.640, 1.622]); N = vnorm(a, F)
    V, G, n = compact(a, F[cap & (cen[:, 1] > line) & (np.abs(cen[:, 2]) < .0835)], N); gz = S(1.755, 1.70, V[:, 1]) * .8; part('scalp', V + n * .0040, G, np.repeat(hd, len(V), 0), np.c_[np.full(len(V), .5), np.full(len(V), .5), gz], 2, uv=np.zeros((len(V), 2)), g=.3)
    r = np.random.default_rng(12); j = lambda k: r.uniform(-k, k); L = []; B = np.array([-1., 0, 0])
    # combed straight back by hand, off a side parting: long on top, clipped at the sides
    for el, azs, l, w, lift in ((50, (-38, -25, -12, 1, 14, 27, 39), .150, .0245, .030), (60, (-64, -44, -22, 0, 22, 44, 64), .150, .0290, .024), (72, (-95, -55, -15, 25, 65, 100), .150, .0310, .019), (84, (180, 60, -60), .145, .0320, .016), (70, (120, 148, 176, -156, -128), .125, .0300, .014), (52, (100, 122, 144, 166, -172, -150, -128, -106), .100, .0265, .011), (34, (112, 134, 156, 178, -160, -138, -116), .080, .0230, .009), (16, (142, 164, -174, -152), .055, .0190, .006)):
        for a0 in azs: L.append(combed(a0 + j(4), el + j(2.5), l * (1 + j(.12)), w * (1 + j(.12)), lift * (1 + j(.18)) * (1 - .55 * abs(np.sin(np.radians(a0)))), .004 + j(.004), j(.25), j(.16)))
    for a0, el, l, w, dz, x in ((-16, 47, .098, .0120, -.34, .34), (-24, 45, .118, .0145, -.22, .20), (-9, 48, .070, .0080, -.50, .42)):  # what won't stay combed
        _, n = hair.on(a0, el); L.append(hair.lock(a0, el, l, w, n + [.35, .50, -.2], [x, -1, dz], bend=1.9, thick=.34, root=.002))
    for i, (V, G, uv) in enumerate(L):
        N = vnorm(V, G); c = unit(V - hair.C); N = unit(N * .72 + c * .28); id = (i * .618) % 1; gr = float(np.clip((1.755 - V[:, 1].max()) / .05, 0, 1)) * .7; part('lock', V, G, np.repeat(hd, len(V), 0), np.array([id, id, min(gr, 1)]), 2, N=N, uv=uv, g=1.)
def hide(J):
    """drop uniform and skin that the jacket always covers, so it can't poke through"""
    import mathutils; from mathutils.bvhtree import BVHTree; ks = ('N', 'W', 'c', 'e', 'g', 'ao', 'uv', 'xa', 'xb', 'xc')
    def cull(name, over, far, extra):
        c = [p for p in P if p['name'] in over]; o, V, F = 0, [], []
        for p in c: V.append(p['V']); F.append(p['F'] + o); o += len(p['V'])
        T = BVHTree.FromPolygons(np.concatenate(V).tolist(), np.concatenate(F).tolist()); k = next(p for p in P if p['name'] == name); m = k['V'][k['F']].mean(1); n = unit(k['N'][k['F']].mean(1)); hit = np.array([T.ray_cast(mathutils.Vector(x - y * .01), mathutils.Vector(y), far)[3] is not None for x, y in zip(m, n)]); drop = hit & extra(m); k['V'], k['F'], *r = compact(k['V'], k['F'][~drop], *[k[x] for x in ks]); [k.__setitem__(x, y) for x, y in zip(ks, r)]; print('hidden', name, drop.sum())
    cull('shirt', ('jacket',), .12, lambda m: (m[:, 0] < .0) & (m[:, 1] < 1.38)); cull('skin', ('shirt', 'shirtcollar'), .05, lambda m: (m[:, 1] < 1.44) & (np.abs(m[:, 2]) < .2) & ((m[:, 0] < 0) | (np.abs(m[:, 2]) > .05) | (m[:, 1] < 1.40)))
SKIN7, DARK7, LEATHER7, SHIRT7, TIE7, GOLD7, STEEL7, LIP7 = map(hexc, ('#cf9f80', '#23252f', '#6e4425', '#5f7090', '#8c1826', '#dba63a', '#8d939f', '#ad6f58'))
def flat():
    """seven flat colours: skin, near-black, leather, shirt blue, tie red, gold, steel. The greying hair shares the steel"""
    C.seven(SKIN7, hexc('#2c0a10'), LIP7, .235)
    for p in P:
        n, c, one_ = p['name'], p['c'], lambda x: np.repeat(x[None], len(p['c']), 0)
        if p['part'] == 2: p['c'] = np.where((c[:, 2] > (.42 if n == 'scalp' else .30))[:, None], STEEL7 * .62, DARK7)
        elif 'teeth' in n: p['c'] = one_(hexc('#efe9dc'))
        elif n in ('gunhip', 'gunhand'): q = np.array([GOLD, STEEL, STEEL, DARKST, WOOD]); p['c'] = np.array([GOLD7, STEEL7, STEEL7, DARK7, LEATHER7])[((c[:, None] - q[None]) ** 2).sum(2).argmin(1)]
        elif n in ('button', 'buckle', 'round', 'zip'): p['c'] = one_(GOLD7)
        elif n in ('shirt', 'placket', 'flap', 'shirtcollar'): p['c'] = one_(SHIRT7)
        elif n in ('tie', 'tietail', 'knot', 'tieloop'): p['c'] = one_(TIE7)
        elif n in ('jacket', 'lapel', 'cuff', 'gunbelt', 'holster', 'lace', 'pouch'): p['c'] = np.where((np.abs(c - INSIDE).sum(1) < .05)[:, None], DARK7, LEATHER7)
        elif n in ('bootL', 'bootR'): p['c'] = np.where((np.abs(c - SOLE).sum(1) < .05)[:, None], DARK7, LEATHER7)
        elif p['part'] == 1: p['c'] = one_(DARK7)
def plan(name, ps):
    mouth = lambda V, W: (V[:, 0] > .10) & (np.abs(V[:, 2]) < .034) & (V[:, 1] > 1.582) & (V[:, 1] < 1.630)
    r = dict(skin=.45, head=.5, headopen=.4, glove=.34, shirt=.8, shirtcollar=.5, trousers=.8, jacket=.40, lapel=.6, buckle=.5, round=.6, pouch=.2, lace=.6, bootL=.75, bootR=.75, scalp=.8).get(name, .5 if 'tongue' in name else 1.)
    return r, mouth if name in ('head', 'headopen') else None, name in ('skin', 'glove', 'shirt', 'trousers', 'jacket'), 40 if ps[0]['part'] == 4 else 75 if ps[0]['part'] == 1 else 180
if __name__ == '__main__':
    import clean
    import time; t = time.time(); R = pickle.load(open(f'{here}/patterns/nishoto-draped.pkl', 'rb')); a, W, F = skin(); C.BODY = garments.drape.Body(a, F); sv, sg, sw, SB = shirt(a, W, F); shirt_collar((sv, sg), a, F); tie((sv, sg), sw); trousers(a, W, F); J = jacket(a, W, F); lapel(J); hems(J); at, nr = belts(); armed(at, nr); boots(a); hairs(a, W, F); print('built', time.time() - t)
    for p in P: p['bake'] = p['bake'] and p['name'] not in ('gunhand', 'gunhip')
    show = [p for p in P if p['name'] == 'gunhand']; P[:] = [p for p in P if p['name'] != 'gunhand']; C.bake(); P.extend(show); hide(J); print('baked', time.time() - t); flat(); clean.recipe(P, plan, [SKIN7, LIP7, hexc('#2c0a10'), hexc('#b75450'), hexc('#efe9dc'), DARK7, LEATHER7, SHIRT7, TIE7, GOLD7, STEEL7, STEEL7 * .62], ('head', 'headopen', 'skin', 'lock', 'scalp')); C.write('nishoto', f'{here}/../../src/view/models/nishoto.ts'); pickle.dump(P, open('/tmp/nishoto-parts.pkl', 'wb'))
    if 'blend' in sys.argv: C.blend(f'{here}/nishoto.blend')
