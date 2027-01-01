"""Assembles Kaouma: body, sewn clothes, sash, shoes, beads and hair, then writes the game's model file and a .blend."""
import sys, os, pickle, zlib, base64, numpy as np, body, head, hair, garments
from mesh import *
from scipy.spatial import cKDTree
here = os.path.dirname(os.path.abspath(__file__)); D = body.DIM; Q = np.sqrt(.5)
NAMES = 'hips spine chest neck head upL foL haL upR foR haR thL shL ftL thR shR ftR kB1 kB2 kL1 kL2 kR1 kR2 h1 h2 h3 s1 s2'.split(); BI = {n: i for i, n in enumerate(NAMES)}
SKIN, DARK, TROU, LINING, GREEN, WRAP, BLACK, SOLE = map(hexc, ('#e2b096', '#2a2f42', '#20222d', '#14151c', '#1f8a5a', '#d6d0c2', '#15161d', '#cfc6b2'))
MOUTH, TEETH, LIPS = 0., 0., '#c06a58'  # how far this fighter's mouth and teeth sit from Kaouma's, and the lip tint
one = lambda n, *bs: np.stack([sum((np.eye(len(NAMES))[BI[b]] * w for b, w in bs), 0)] * n)
P = []
def part(name, V, F, W, c, part, N=None, e=0., g=0., ao=1., uv=None, bake=True, xa=None, xb=None, xc=None):
    n = len(V); full = lambda x, k=None: np.broadcast_to(np.asarray(x, float), (n,) if k is None else (n, k)).copy(); P.append(dict(name=name, V=V, F=F, N=vnorm(V, F) if N is None else N, W=W, c=full(c, 3), e=full(e), g=full(g), ao=full(ao), part=part, uv=(np.ones if part == 1 else np.zeros)((n, 2)) if uv is None else uv, bake=bake, xa=np.zeros((n, 3)) if xa is None else xa, xb=np.zeros((n, 3)) if xb is None else xb, xc=np.zeros((n, 3)) if xc is None else xc, lin=lining(V) if part in (1, 4) else np.zeros(n)))
def smooth(V, F, it, k=.5):
    A = neighbours(F, len(V)); b = np.unique(boundary(F)); V = V.copy(); o = V[b].copy()
    for _ in range(it): V += (A @ V - V) * k; V[b] = o
    return V
def body_weights(w, n): W = np.zeros((n, len(NAMES))); [W.__setitem__((slice(None), BI[k]), x) for k, x in w.items()]; return W
def arm_t(V): s = np.sign(V[:, 2]); return (D['shoulderY'] - V[:, 1]) * Q + (np.abs(V[:, 2]) - D['shoulderW']) * Q  # metres down the arm
def flush(c, a, red):
    """hand-painted warmth where blood sits close to the skin, and tinted lips"""
    z = np.abs(a[:, 2]); f = a[:, 0] > .08; g = lambda y, zc, ry, rz: head.G(np.c_[a[:, 1], z], (y, zc), (ry, rz)) * f
    k = np.clip(.34 * g(1.660, .046, .016, .020) + .30 * g(1.643, 0, .010, .012) + .10 * g(1.575, 0, .012, .02) + .40 * S(.069, .078, z) * S(.10, .06, a[:, 0]) * (a[:, 1] > 1.63) * (a[:, 1] < 1.71), 0, .5)[:, None]; c = c * (1 - k) + red * k
    l = np.clip(1.25 * head.G(np.c_[a[:, 1], a[:, 2]], (1.6135 + MOUTH, 0), (.0062, .021)) * (a[:, 0] > .135), 0, .75)[:, None]; return c * (1 - l) + hexc(LIPS) * l
def skin():
    out = {}; RAGE = {'jawOpen': .70, 'mouthStretch$': .45, 'mouthUpperUp$': 1.1, 'mouthLowerDown$': .75, 'mouthFrown$': .25, 'noseSneer$': .8, 'browDown$': .8, 'cheekSquint$': .5}
    SMIRK = {'mouthSmileLeft': 1.15, 'mouthSmileRight': .12, 'mouthDimpleLeft': .7, 'cheekSquintLeft': .8, 'browOuterUpLeft': .6}; SET = {'mouthPress$': .8, 'mouthFrown$': .75, 'mouthStretch$': .35, 'noseSneer$': .35, 'browDown$': .7}
    PAIN = {'jawOpen': .34, 'mouthStretch$': 1., 'mouthFrown$': .9, 'mouthUpperUp$': .6, 'mouthLowerDown$': .6, 'cheekSquint$': 1.1, 'noseSneer$': .7, 'browDown$': .5}; GRIT = {'jawOpen': .10, 'mouthUpperUp$': 1.15, 'mouthLowerDown$': 1.1, 'mouthStretch$': .75, 'noseSneer$': 1., 'browDown$': .9, 'cheekSquint$': .6}
    GRIN = {'jawOpen': .20, 'mouthSmile$': 1.75, 'mouthDimple$': .8, 'mouthStretch$': .55, 'mouthUpperUp$': .85, 'mouthLowerDown$': 1.25, 'cheekSquint$': 1.1, 'noseSneer$': .35}  # Kaima's: ear to ear, teeth shut
    for key, face in ((True, {}), (False, RAGE), ('smirk', SMIRK), ('set', SET), ('pain', PAIN), ('grit', GRIT), ('grin', GRIN)):
        v, g, w, J = body.build(face); W = body_weights(w, len(v)); F0 = g['body']; a = head.anime(v, F0, w); out[key] = (v, a, W, tri(F0), g)
    X = lambda k, base: (out[k][1] - out[base][1], out[k][0] - out[base][0])
    v, a, W, F, g = out[True]; A = neighbours(F, len(a)); t = arm_t(a); hd = W[:, BI['head']]; ha = W[:, BI['haL']] + W[:, BI['haR']]
    a, sm = head.relief(a, g['body'], {k: W[:, BI[k]] for k in NAMES}); N = vnorm(a, F); k = (.0 + 1.5 * np.clip(1 - hd * 3 - ha * 3, 0, 1))[:, None]; N = unit(N + (N - vnorm(sm, F)) * k)  # and light them harder still
    # simplified muscles: only the big creases stay, as lines. Concave places darken
    c = np.einsum('ij,ij->i', A @ a - a, vnorm(a, F))
    for _ in range(2): c = A @ c
    line = np.clip((c - .0008) / .0014, 0, 1) * S(1.45, 1.40, a[:, 1]) * (1 - np.clip(hd * 3, 0, 1)) * (1 - ha)
    fo = W[:, BI['foL']] + W[:, BI['foR']]; fc = F; cen = a[F].mean(1); wf = W[F].mean(1); ct = arm_t(cen); isarm = wf[:, [BI[k] for k in ('upL', 'foL', 'haL', 'upR', 'foR', 'haR')]].sum(1) > .5
    ishead = (W[:, BI['head']][F].min(1) > .02); torso = ~isarm & ~ishead & (cen[:, 1] > .985); wr0, wr1 = D['upper'] + .075, D['upper'] + D['fore'] + .012
    arms = isarm & ~((ct > wr0 + .02) & (ct < wr1 - .012)); keep = torso | arms
    col = np.repeat(SKIN[None], len(a), 0); low = S(1.0, .9, a[:, 1])
    kn = np.clip(ha * S(D['upper'] + D['fore'] + .055, D['upper'] + D['fore'] + .10, t), 0, 1)[:, None]; col = col * (1 - kn * .10) + hexc('#c4785f') * kn * .10
    el = np.clip(np.exp(-((t - D['upper']) / .05) ** 2) * .22 * (a[:, 0] < .0) + .16 * np.exp(-((t + .01) / .05) ** 2) * (np.abs(a[:, 2]) > .17), 0, .3)[:, None]; col = col * (1 - el) + hexc('#cf7f63') * el
    V1, F1, W1, C1, L1, N1 = compact(a, F[keep], W, col, line, N); part('skin', V1, F1, W1, C1, 0, N=N1, ao=1 - .62 * L1)
    a0 = a  # painted colour is placed on the resting face
    # heads share clean, slightly rounded-off normals so shadows fall in simple shapes
    # the inside of the mouth: on the resting face, whatever has lips or cheek in front of it
    cd = np.where((a0[:, 0] > .05) & (np.abs(a0[:, 2]) < .046) & (a0[:, 1] > 1.594 + MOUTH) & (a0[:, 1] < 1.650 + MOUTH) & (N[:, 1] > -.6))[0]; T3 = a0[F[ishead]]; T3 = T3[(T3[:, :, 1].max(1) > 1.575) & (T3[:, :, 1].min(1) < 1.66) & (T3[:, :, 0].max(1) > .05)]
    inner = np.zeros(len(a0), bool); A3, B3, C3 = T3[:, 0], T3[:, 1], T3[:, 2]; den = (B3[:, 1] - A3[:, 1]) * (C3[:, 2] - A3[:, 2]) - (C3[:, 1] - A3[:, 1]) * (B3[:, 2] - A3[:, 2]); den = np.where(np.abs(den) < 1e-12, 1e-12, den)
    for i in cd:
        y, z = a0[i, 1] - A3[:, 1], a0[i, 2] - A3[:, 2]; u = (y * (C3[:, 2] - A3[:, 2]) - (C3[:, 1] - A3[:, 1]) * z) / den; w_ = ((B3[:, 1] - A3[:, 1]) * z - y * (B3[:, 2] - A3[:, 2])) / den
        hit = (u > -.01) & (w_ > -.01) & (u + w_ < 1.01); inner[i] = (hit & (A3[:, 0] + u * (B3[:, 0] - A3[:, 0]) + w_ * (C3[:, 0] - A3[:, 0]) > a0[i, 0] + .004)).any()
    # and jaw below it, which the underside of the chin has not
    T4 = a0[F[ishead]]; T4 = T4[(T4[:, :, 0].max(1) > .04) & (T4[:, :, 1].min(1) < 1.64)]; A4, B4, C4 = T4[:, 0], T4[:, 1], T4[:, 2]; den = (B4[:, 0] - A4[:, 0]) * (C4[:, 2] - A4[:, 2]) - (C4[:, 0] - A4[:, 0]) * (B4[:, 2] - A4[:, 2]); den = np.where(np.abs(den) < 1e-12, 1e-12, den)
    for i in np.where(inner)[0]:
        x, z = a0[i, 0] - A4[:, 0], a0[i, 2] - A4[:, 2]; u = (x * (C4[:, 2] - A4[:, 2]) - (C4[:, 0] - A4[:, 0]) * z) / den; w_ = ((B4[:, 0] - A4[:, 0]) * z - x * (B4[:, 2] - A4[:, 2])) / den; y = A4[:, 1] + u * (B4[:, 1] - A4[:, 1]) + w_ * (C4[:, 1] - A4[:, 1])
        inner[i] = ((u > -.01) & (w_ > -.01) & (u + w_ < 1.01) & (y < a0[i, 1] - .003) & (y > a0[i, 1] - .06)).any()
    for shut in (True, False):
        v2, a2, _, _, _ = out[shut]; n2 = vnorm(a2, F); sm = a2.copy()
        for _ in range(7): sm = sm + (A @ sm - sm) * .6
        nose = head.G(np.c_[a2[:, 1], np.abs(a2[:, 2])], (1.655, 0), (.028, .02)) * (a2[:, 0] > .1); ear = S(.066, .074, np.abs(a2[:, 2])) * S(.085, .05, a2[:, 0]); k = (.75 * (1 - nose) * (1 - ear))[:, None]; n2 = unit(n2 * (1 - k) + vnorm(sm, F) * k)
        area = np.linalg.norm(np.cross(a2[F[:, 1]] - a2[F[:, 0]], a2[F[:, 2]] - a2[F[:, 0]]), axis=1); hf = F[ishead & (area > 1e-9)]
        cc = np.repeat(SKIN[None], len(a), 0); cc = flush(cc, a0, hexc('#d9745c')); ha_, hb_ = (X('smirk', True), X('set', True)) if shut else (X('pain', False), X('grit', False)); r_ = lambda y, z: ((a2[:, 1] - 1.6865) / y) ** 2 + ((np.abs(a2[:, 2]) - .034) / z) ** 2; so = np.where((r_(.021, .031) < 1) & (a2[:, 0] > .09))[0]
        for _ in range(250): n2[so] = (A @ n2)[so]
        n2 = unit(n2); mo = inner; cc[mo] = hexc('#2c0a10'); noink = np.where(mo | (head.G(np.c_[a0[:, 1], a0[:, 2]], (1.615 + MOUTH, 0), (.012, .027)) * (a0[:, 0] > .13) > .35), 1., 0.)
        hc_ = (ha_[0] * 0, ha_[1] * 0) if shut else X('grin', False); V2, F2, W2, C2, N2, XA, XB, G2, XC = compact(a2, hf, W, cc, n2, ha_[0], hb_[0], noink, hc_[0]); part('head' if shut else 'headopen', V2, F2, W2, C2, 5 if shut else 6, N=N2, g=G2, xa=XA, xb=XB, xc=XC); P[-1]['clean'] = (0 if shut else head.G(np.c_[V2[:, 1], np.abs(V2[:, 2])], (1.600 + MOUTH, 0), (.03, .03)) * (V2[:, 0] > .06)) + head.G(np.c_[V2[:, 1], np.abs(V2[:, 2])], (1.6845, .034), (.018, .03)) * (V2[:, 0] > .09)
        if not shut:
            for k, c0 in (('helper-upper-teeth', '#efe9dc'), ('helper-lower-teeth', '#e2dac9'), ('helper-tongue', '#c25a55')):
                f = tri(g[k]); low, tg = k == 'helper-lower-teeth', k == 'helper-tongue'  # wide open, the lower teeth sit out of sight behind the lip. Clenched, they come up
                q = v2 * [1, 1, .84 if low else 1] - [.010 if low else .004, (.0145 if low else .0065 if tg else 0) + TEETH, 0]; up = np.c_[np.full(len(v2), .006), np.full(len(v2), .0155), v2[:, 2] * .16]; T, G, WT, XA, XB, XC = compact(q, f, W, ha_[1] + [0, .006 if low else .002 if tg else 0, 0], hb_[1] + (np.c_[np.full(len(v2), .006), np.full(len(v2), .0155), v2[:, 2] * .16] if low else 0), hc_[1] + (up if low else 0)); tc = hexc(c0)
                if tg: d = S(T[:, 0].max() - .004, T[:, 0].max() - .030, T[:, 0])[:, None]; tc = tc * (1 - d) + hexc('#3a0d14') * d
                part(k, T, G, WT, tc, 6, N=unit(np.c_[np.ones(len(T)), np.full(len(T), .35), T[:, 2] * 12]), g=1., xa=XA, xb=XB, xc=XC, bake=False)
    # bandages: the limb itself, thickened, with a soft bulge at each turn
    for tag, sel, lim, off in (('fore', isarm, np.minimum(t - wr0, wr1 - t), .0042), ('shin', (np.abs(cen[:, 2]) > .02) & ~isarm & (cen[:, 1] < .3), np.minimum.reduce([a[:, 1] - .088, .195 - a[:, 1], .055 - a[:, 0]]), .006)):
        V3, F3, W3, N3 = cut(a, F[sel], lim, W, N); V3, N3 = smooth(V3, F3, 6), None
        if tag == 'shin': sh = W3[:, [BI['ftL'], BI['ftR']]].copy(); W3[:, BI['shL']] += sh[:, 0]; W3[:, BI['shR']] += sh[:, 1]; W3[:, [BI['ftL'], BI['ftR']]] = 0
        n3 = vnorm(V3, F3)
        if tag == 'shin': ax = np.c_[np.zeros(len(V3)), V3[:, 1], np.sign(V3[:, 2]) * D['hipW']]; V3 = ax + (V3 - ax) * (1 - .22 * S(.135, .095, V3[:, 1]))[:, None]
        part('wrap-' + tag, V3 + n3 * off, F3, W3, WRAP, 3)
    return a, W, F
def skinned(V, F, a, W, ban, it=8, remap={}):
    w = W.copy(); 
    for x, y in remap.items(): w[:, BI[y]] += w[:, BI[x]]; w[:, BI[x]] = 0
    ok = w[:, [BI[b] for b in ban]].sum(1) < .3; ok &= a[:, 1] > .05; w = carry(a[ok], V, w[ok], 6); w[:, [BI[b] for b in ban]] = 0; A = neighbours(F, len(V))
    for _ in range(it): w = .5 * w + .5 * (A @ w)
    return w / w.sum(1, keepdims=True)
def plump(V, F, amount, it=14):
    """deepen the folds, and light them harder than they are"""
    s = smooth(V, F, it, .6); return V + (V - s) * amount, unit(vnorm(V, F) * 2.4 - vnorm(s, F) * 1.4)
def folds(V, F, k=1.):
    """crease lines from the draped shape itself"""
    N = vnorm(V, F); A = neighbours(F, len(V)); c = np.einsum('ij,ij->i', A @ V - V, N); c = A @ c; s = np.std(c) + 1e-9; return 1 - .60 * np.clip((c / s - 1.1) / 1.4, 0, 1) * k
ARMS = ('foL', 'haL', 'foR', 'haR'); LEGS = ('thL', 'shL', 'ftL', 'thR', 'shR', 'ftR')
def creases(V, F):
    """the big drawn folds: stacked above the cuffs, fanning from the crotch, pulled across the knee"""
    N = vnorm(V, F); s = np.sign(V[:, 2]); z = V[:, 2] - s * D['hipW']; an = np.arctan2(z * s, V[:, 0]); y = V[:, 1]; ridge = lambda p: (lambda f: np.minimum(f / .28, (1 - f) / .72))(p % 1); w = noise(an * 1.6 + s * 3, 21)
    st = S(.52, .30, y) * S(.17, .215, y); p1 = y / .062 + .42 * np.sin(an + s * .7) + .9 * w; kn = np.exp(-((y - .56) / .075) ** 2); p2 = y / .058 + .75 * np.cos(an) + .5 * w
    d = np.hypot(V[:, 0] - .03, (y - .80) * .9) ; fan = np.exp(-((d - .15) / .085) ** 2) * S(.10, .02, np.abs(V[:, 2])) ; p3 = np.arctan2(y - .80, np.abs(V[:, 2]) + .03) * 2.6 + .4 * w; hip = S(.80, .98, y) * S(1.05, 1.0, y); p4 = an * 2.7 + 1.5 * w + y * 3
    h = .0125 * st * (ridge(p1) - .45) + .0085 * kn * (ridge(p2) - .4) * (np.cos(an) < .55) + .008 * fan * (ridge(p3) - .4) + .006 * hip * (ridge(p4) - .4)
    c = np.maximum.reduce([st * S(.80, 1, 1 - ridge(p1)), .8 * kn * (np.cos(an) < .4) * S(.84, 1, 1 - ridge(p2)), .75 * fan * S(.84, 1, 1 - ridge(p3)), .6 * hip * S(.86, 1, 1 - ridge(p4))]); return V + N * h[:, None], c
def clothes(a, W, F):
    R = pickle.load(open(f'{here}/patterns/draped.pkl', 'rb')); X, q, cuff = R['t']; V, G = smooth(X, q['F'], 2), q['F']; V, crease = creases(V, G); ao = np.minimum(folds(V, G, 1.), 1 - .62 * crease); V, NN = plump(V, G, .7); si = seams(G, q['P']); sl = along(V, si); el = along(V, np.unique(boundary(G))); keep = np.zeros(len(V), bool); keep[si] = True; V2, G2 = blender(V, G, 'reduce', .72, keep); uv = np.c_[reach(V2, sl, .03), reach(V2, el, .04)]
    w = skinned(V2, G2, a, W, ('spine', 'chest', 'neck', 'head', 'upL', 'upR', *ARMS), 10, {'ftL': 'shL', 'ftR': 'shR', 'spine': 'hips'}); part('trousers', V2, G2, w, TROU, 1, N=unit(carry(V, V2, NN)), ao=carry(V, V2, ao), uv=uv)
    X, q, col = R['j']; G = q['F'][~col[q['F']].all(1)]; V = smooth(X, q['F'], 2)
    # sleeves torn off at the shoulder, hem torn across the ribs
    cen = V[G].mean(1); t = arm_t(cen); an = np.arctan2(cen[:, 0], cen[:, 1] - D['shoulderY'] + np.abs(cen[:, 2]) - D['shoulderW']); cut = .115 + .030 * noise(an * 3.1, 1) + .016 * noise(an * 9, 2); an2 = np.arctan2(cen[:, 2], cen[:, 0]); hem = 1.150 + .022 * noise(an2 * 5, 3) + .012 * noise(an2 * 17, 4)
    pj = q['P'][~col[q['F']].all(1)]; m = (t < cut) & (cen[:, 1] > hem); si = seams(G, pj); sl = along(V, si); G = G[m]; ao = folds(V, q['F'], .8); NN = plump(V, q['F'], 0)[1]; V, G, ao, NN = compact(V, G, ao, NN); w = skinned(V, G, a, W, (*ARMS, 'head', 'neck', *LEGS, 'hips'), 8); inn = S(.15, .23, np.abs(V[:, 2]))
    for b in ('upL', 'upR'): w[:, BI['chest']] += w[:, BI[b]] * (1 - inn) * .8; w[:, BI[b]] *= 1 - (1 - inn) * .8
    bd = np.unique(boundary(G)); el = along(V, bd); keep = cKDTree(sl).query(V)[0] < 1e-4; keep[bd] = True; V2, G2 = blender(V, G, 'reduce', .8, keep); uv = np.c_[reach(V2, sl, .03), reach(V2, el, .04)]; w2, ao2 = carry(V, V2, w), carry(V, V2, ao); V3, G3, w3, ao3 = solidify(V2, G2, .006, w2, ao2); n3 = unit(carry(V, V2, NN)); n3 = np.concatenate([n3, -n3]); cc = np.repeat(DARK[None], len(V3), 0); cc[len(V2):] = LINING; part('jacket', V3, G3, w3, cc, 1, N=n3, ao=ao3, uv=np.concatenate([uv, np.ones_like(uv)]))
    return R
def collar(R):
    """a tall stand collar, split at the throat, folding outward toward its points"""
    X, q, col = R['j']; F = q['F']; e = set(); inner = {(x, y) for f in F[col[F].all(1)].tolist() for x, y in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0]))}; outer = {(y, x) for f in F[~col[F].all(1)].tolist() for x, y in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0]))}
    base = np.array(sorted({i for p in inner & outer for i in p})); p = X[base]; o = np.array([-.01, 0, 0]); an = np.arctan2(p[:, 2], -(p[:, 0] - o[0])); i = np.argsort(an); p, an = p[i], an[i]
    u = np.linspace(-1, 1, 57); s = np.linspace(an[0], an[-1], 57); B = np.stack([np.interp(s, an, p[:, k]) for k in range(3)], 1)
    for _ in range(6): B[1:-1] += .5 * ((B[:-2] + B[2:]) / 2 - B[1:-1])
    nv = 9; V = np.zeros((57, nv, 3)); rad = unit((B - [.0, 0, 0]) * [1, 0, 1]); fr = np.abs(u) ** 2.2; ring = np.c_[.004 + rad[:, 0] * .098, 1.512 - .055 * fr + 0 * u, rad[:, 2] * .092]; T_ = B * fr[:, None] + ring * (1 - fr[:, None])
    for j in range(nv):
        t = j / (nv - 1); f = np.abs(u) ** 2.2; h = (.066 + .012 * f + .008 * noise(u * 14, 5)) * t; out = (.004 * t + .022 * t ** 2.5) * (1 - f) + (.004 * t + .046 * t ** 1.6) * f; m_ = S(0, .32, t); lap = rad * (1 - f)[:, None] + np.c_[0 * u, 0 * u, np.sign(B[:, 2])] * f[:, None]; V[:, j] = (B + lap * .024 - [0, .006, 0]) * (1 - m_) + T_ * m_ + rad * out[:, None] + np.c_[-.020 * t * f, h * (1 - .22 * f * t), np.zeros(57)] + rad * (.0035 * np.sin(u * 23 + 1.3 * t))[:, None] * t
    V = V.reshape(-1, 3); m, n_, h = BODY.push(V, .017); V[m] += n_[m] * h[m, None]; G = grid(57, nv); nrm = vnorm(V, G); 
    if (nrm * np.repeat(rad, nv, 0)).sum() < 0: G = G[:, ::-1]
    W = one(len(V), ('chest', .86), ('neck', .14)); ao = 1 - .35 * S(.25, 0, np.tile(np.linspace(0, 1, nv), 57)); V3, G3, W3, a3 = solidify(V, G, .0065, W, ao); uc = np.c_[np.ones(len(V)), reach(V, along(V, np.unique(boundary(G))), .04)]; c = np.repeat(DARK[None], len(V3), 0); c[len(V):] = LINING; part('collar', V3, G3, W3, c, 1, ao=a3, uv=np.concatenate([uc, np.ones_like(uc)]))
def ribbon(name, pts, side, width, bone, c, pt=1, t=.006, seg=5, e=0., wave=.006, torn=0., seed=0, out=(1, 0, 0)):
    """a hanging strip of cloth along pts, with lengthwise folds. bone(y) gives weights by height"""
    n = len(pts); V = []; T = unit(np.gradient(pts, axis=0)); u = np.linspace(-1, 1, seg)
    for i in range(n):
        s = unit(side - T[i] * (side @ T[i])); o = np.cross(T[i], s); o = o * np.sign(o @ np.array(out, float)); r = i / (n - 1)
        for j in range(seg):
            drop = torn * noise(np.array([u[j] * 3.7 + 9]), seed)[0] * S(.55, 1, r); V.append(pts[i] + s * u[j] * width[i] + o * wave * np.cos(u[j] * 5.2 + r * 2 + seed) * (.35 + r) - T[i] * drop)
    V = np.array(V); G = grid(n, seg)
    if (vnorm(V, G) @ np.array(out, float)).sum() < 0: G = G[:, ::-1]
    W = np.concatenate([bone(p[1]) for p in np.repeat(pts, seg, 0)]); ao = 1 - .5 * S(.4, 1, np.tile(np.cos(np.linspace(-1, 1, seg) * 5.2 + seed), n) * -1) * np.repeat(np.linspace(.3, 1, n), seg); u3 = np.c_[np.ones(len(V)), reach(V, along(V, np.unique(boundary(G))), .04)]; V3, G3, W3, a3, u3 = solidify(V, G, t, W, ao, u3); part(name, V3, G3, W3, c, pt, ao=a3, e=e, uv=u3)
def chain(root, a, b, top, mid):
    def f(y): k = float(S(mid - .05, mid + .05, y)); r = float(S(top - .06, top + .01, y)); return one(1, (root, r), (a, (1 - r) * k), (b, (1 - r) * (1 - k)))
    return f
def waist():
    t = next(p for p in P if p['name'] == 'trousers')['V']; an = np.arctan2(t[:, 2], t[:, 0] + .0); r = np.hypot(t[:, 0], t[:, 2]); th = np.linspace(-np.pi, np.pi, 72, endpoint=False); m = np.abs(t[:, 1] - 1.02) < .045
    R = np.array([r[m & (np.abs(np.angle(np.exp(1j * (an - x)))) < .16)].max() for x in th])
    for _ in range(4): R = (np.roll(R, 1) + 2 * R + np.roll(R, -1)) / 4
    return th, R
def sash():
    th, R = waist(); nv = 13; V, ao = [], []
    for x, r in zip(th, R):  # soft cloth wound twice round: slanting folds, uneven edges
        for j in range(nv):
            t = j / (nv - 1); y = 1.022 + (t - .5) * (.098 + .012 * np.sin(x * 2 + 1)) - .010 * np.cos(x - .9); ph = t * 3 + .55 * np.sin(x + .6) + .25 * np.sin(3 * x); fr = ph % 1; ridge = fr ** .7 * (1 - fr) ** .35 * 1.7; edge = min(1, 6 * min(t, 1 - t)); q = r - .006 + (.010 + .010 * ridge) * edge ** .6
            V.append([q * np.cos(x), y, q * np.sin(x)]); ao.append(1 - .52 * (np.exp(-(min(fr, 1 - fr) / .09) ** 2) if .06 < t < .94 else .3))
    V = np.array(V); G = grid(72, nv, True); G = G if (vnorm(V, G) * V * [1, 0, 1]).sum() > 0 else G[:, ::-1]; part('sash', V, G, one(len(V), ('hips', 1)), GREEN, 1, ao=np.array(ao))
    a = .62; r = np.interp(a, th, R) + .014; k = np.array([r * np.cos(a), 1.012, r * np.sin(a)]); o = unit(k * [1, 0, 1]); s = np.array([-o[2], 0, o[0]])
    B, G = ball(2); pin = 1 - .30 * np.exp(-(B[:, 0] / .28) ** 2) * (B[:, 2] > -.2); gr = np.abs(np.sin(np.arctan2(B[:, 1], B[:, 0]) * 2.5)); K = k + (B[:, :1] * s * .037 + B[:, 1:2] * np.array([0, 1, 0]) * .031 + B[:, 2:] * o * .021) * (pin * (.92 + .1 * gr))[:, None]; G = G if (vnorm(K, G) * (K - k)).sum() > 0 else G[:, ::-1]
    part('knot', K, G, one(len(K), ('hips', 1)), GREEN, 1, ao=.45 + .55 * S(.05, .4, gr)); b = chain('hips', 's1', 's2', 1.0, .78)
    for i, (dx, ln, ro) in enumerate(((.012, .46, .016), (-.02, .36, .004))):
        n = 22; q = np.linspace(0, 1, n); pts = k + s * (.020 * np.sin(q * 8.5 + i * 2) * q)[:, None] + o * (.016 * np.sin(q * 7 + i) * q)[:, None] + o * (ro + .012 * np.sin(q * 3))[:, None] + s * (dx + dx * 2.2 * q)[:, None] + np.array([0, -1, 0]) * (q * ln)[:, None] + np.array([.045, 0, .012]) * (q ** 1.2)[:, None]
        ribbon(f'end{i}', pts, s, .016 + .028 * q ** .8, b, GREEN, seg=7, wave=.010, torn=.05, seed=3 + i, out=o)
    for i, sg in enumerate((-1, 1)):  # the two loops of the knot
        n = 9; q = np.linspace(0, np.pi, n); pts = k + s * sg * (.018 + .062 * np.sin(q))[:, None] + np.array([0, 1, 0]) * (-.016 + .020 * np.cos(q) - .018 * np.sin(q))[:, None] + o * (.012 + .010 * np.sin(q))[:, None]; ribbon(f'loop{i}', pts, o, np.full(n, .012), lambda y: one(1, ('hips', 1)), GREEN, seg=3, wave=.001, t=.004, out=(0, 1, 0))
def tails():
    """the torn long skirts of the old coat, hanging from the sash"""
    th, R = waist(); 
    for name, a0, half, ln, bs, sd in (('back', np.pi, .72, .60, ('kB1', 'kB2'), 11), ('left', -1.62, .46, .50, ('kL1', 'kL2'), 5), ('right', 1.72, .44, .54, ('kR1', 'kR2'), 8)):
        nu, nv = 25, 20; V, W, ao = [], [], []; f = chain('hips', *bs, 1.0, .68)
        for i in range(nu):
            u = i / (nu - 1) * 2 - 1; x = a0 + u * half; r = np.interp((x + np.pi) % (2 * np.pi) - np.pi, th, R, period=2 * np.pi); L = ln * (1 - .30 * noise(np.array([u * 4.3 + 7]), sd)[0] - .16 * noise(np.array([u * 11 + 3]), sd)[0]) 
            for j in range(nv): t = j / (nv - 1); fo = np.cos(u * 8.5 + sd + 1.3 * np.sin(t * 3.4)); q = r + .004 + .075 * t ** .9 + .020 * fo * t + .020 * np.sin(t * 6.5 + u * 1.8 + sd) * t; xx = x + .055 * np.sin(t * 5.2 + sd) * t; y = 1.0 - L * t; V.append([q * np.cos(xx), y, q * np.sin(xx)]); W.append(f(y)[0]); ao.append(1 - .55 * S(.55, 1, -fo) * S(.1, .5, t))
        V = np.array(V); G = grid(nu, nv); out = V * [1, 0, 1]; G = G if (vnorm(V, G) * out).sum() > 0 else G[:, ::-1]; u3 = np.c_[np.ones(len(V)), reach(V, along(V, np.unique(boundary(G))), .04)]; V, G, W, ao, u3 = solidify(V, G, .006, np.array(W), np.array(ao), u3); c = np.repeat(DARK[None], len(V), 0); c[len(V) // 2:] = LINING; part('tail-' + name, V, G, W, c, 1, ao=ao, uv=u3)
def shoes():
    """flat cloth-topped fighting shoes: pale sole, clear welt, tongue line over the instep"""
    ys = np.array([0, .004, .012, .017, .0171, .024, .036, .050, .064, .078, .092, .106, .108, .098]); xf = np.array([.190, .199, .202, .202, .195, .196, .186, .158, .118, .084, .064, .058, .052, .046]); xb = -np.array([.070, .078, .080, .080, .074, .076, .077, .075, .071, .067, .064, .064, .058, .052]); hw = np.array([.040, .0465, .049, .049, .0435, .0455, .0460, .0445, .0425, .041, .0405, .042, .036, .031])
    n = 40; th = np.linspace(0, 2 * np.pi, n, endpoint=False)
    for s, S_ in ((-1, 'L'), (1, 'R')):
        V, c, ao = [], [], []
        for x in th:
            for k, y in enumerate(ys):
                cx, sx = np.cos(x), np.sin(x); e = 2 / 2.35; X = np.sign(cx) * abs(cx) ** e; Z = np.sign(sx) * abs(sx) ** e; m, h = (xf[k] + xb[k]) / 2, (xf[k] - xb[k]) / 2; px = m + h * X; ln = S(.05, .17, h); wid = 1 + ln * (.13 * np.exp(-((px - .11) / .05) ** 2) - .17 * np.exp(-((px - .02) / .04) ** 2)); inn = 1 - .12 * ln * S(.05, .19, px) * (Z * s < 0)
                V.append([px, y + .012 * S(.13, .2, px) * (y < .05), s * D['hipW'] + hw[k] * Z * wid - s * .004 * ln * S(.08, .2, px)]); sole = k < 4; c.append(SOLE if sole else BLACK); ao.append(.35 if k in (4, 12, 13) else 1)
        V = np.array(V); G = grid(n, len(ys), True); G = G if (vnorm(V, G) * (V - [.05, .05, s * D['hipW']])).sum() > 0 else G[:, ::-1]; b = len(V); V = np.concatenate([V, [[.06, 0, s * D['hipW']]]]); cap = [[i * len(ys), ((i + 1) % n) * len(ys), b] for i in range(n)]; G = np.concatenate([G, cap, np.array(cap)[:, ::-1]][:2]); c.append(SOLE); ao.append(1)
        V[:, 2] += s * (V[:, 0] - 0) * .0; up = S(.085, .115, V[:, 1]); W = one(len(V), ('ft' + S_, 1)) * (1 - up[:, None] * .6) + one(len(V), ('sh' + S_, 1)) * up[:, None] * .6; part('shoe' + S_, V, G, W, np.array(c), 1, ao=np.array(ao))
def beads(a, F):
    import mathutils; from mathutils.bvhtree import BVHTree
    T = BVHTree.FromPolygons(a.tolist(), F.tolist()); B, G = ball(1); n = 27; path = []
    for th in np.linspace(0, 2 * np.pi, 400):
        c = np.cos(th); o = np.array([.012 + .02 * c, 1.452 - .062 * c - .02 * max(0, c) ** 3, 0]); d = np.array([c, 0, np.sin(th)]); p, nn, *_ = T.ray_cast(mathutils.Vector((o + d * .32).tolist()), mathutils.Vector((-d).tolist())); r = min(.13, np.linalg.norm(np.array(p) - o) if p else .1); path.append(o + d * (r + .012))
    path = np.array(path); 
    for _ in range(12): path = (np.roll(path, 1, 0) + 2 * path + np.roll(path, -1, 0)) / 4
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    for i in [*range(8), *range(n - 7, n)]:
        q = i / n * L[-1]; p = np.array([np.interp(q, L, path[:, k]) for k in range(3)]); r = .0185 if i == 0 else .0122; part('bead', p + B * r + ([.006, -.012, 0] if i == 0 else 0), G, one(len(B), ('chest', 1)), GREEN * 1.05 if i == 0 else hexc('#6b2f2a'), 4, N=B, e=.55 if i == 0 else 0)
def hairs(a, W, F):
    hd = one(1, ('head', 1)); cap = (W[:, BI['head']][F].min(1) > .6); cen = a[F].mean(1); az = np.degrees(np.arctan2(np.abs(cen[:, 2]), cen[:, 0] - .05)); line = np.interp(az, [0, 25, 50, 68, 80, 95, 112, 135, 180], [1.759, 1.758, 1.749, 1.724, 1.690, 1.705, 1.690, 1.640, 1.625]); N = vnorm(a, F)
    V, G, n = compact(a, F[cap & (cen[:, 1] > line) & (np.abs(cen[:, 2]) < .0795)], N); part('scalp', V + n * .0035, G, np.repeat(hd, len(V), 0), np.full(3, .5), 2, uv=np.zeros((len(V), 2)), g=.3)
    for i, (V, G, uv) in enumerate(hair.locks()):
        N = vnorm(V, G); c = unit(V - hair.C); N = unit(N * .72 + c * .28); id = (i * .618) % 1; part('lock', V, G, np.repeat(hd, len(V), 0), np.full(3, id), 2, N=N, uv=uv, g=1.)
def undress():
    """skin that is well covered by the jacket is never seen: drop it, so it can't poke through either"""
    import mathutils; from mathutils.bvhtree import BVHTree; k = next(p for p in P if p['name'] == 'skin'); c = [p for p in P if p['name'] in ('jacket', 'collar')]
    T = BVHTree.FromPolygons(np.concatenate([p['V'] for p in c]).tolist(), np.concatenate([c[0]['F'], c[1]['F'] + len(c[0]['V'])]).tolist()); F = k['F']; m = k['V'][F].mean(1); nn = unit(k['N'][F].mean(1)); hit = np.array([T.ray_cast(mathutils.Vector(a - b * .012), mathutils.Vector(b), .09)[3] is not None for a, b in zip(m, nn)])
    cv = np.concatenate([p['V'] for p in c]); cv = cv[cv[:, 0] > 0]; zf = np.array([np.abs(cv[np.abs(cv[:, 1] - y) < .02][:, 2]).min(initial=.05) for y in m[:, 1]])
    drop = hit & ((m[:, 0] < 0) | (np.abs(m[:, 2]) > zf + .045)) & (m[:, 1] > 1.225) & (arm_t(m) < .05)
    k['V'], k['F'], *r = compact(k['V'], F[~drop], *[k[x] for x in ('N', 'W', 'c', 'e', 'g', 'ao', 'uv', 'xa', 'xb', 'xc')]); [k.__setitem__(x, y) for x, y in zip(('N', 'W', 'c', 'e', 'g', 'ao', 'uv', 'xa', 'xb', 'xc'), r)]; print('hidden skin removed', drop.sum())
def bake():
    """how open each point is to the sky around it"""
    import mathutils; from mathutils.bvhtree import BVHTree; r = np.random.default_rng(1); D_ = unit(r.normal(size=(26, 3)))
    for grp, skip in ((None, 6), (6, 5)):
        ps = [p for p in P if p['part'] != skip]; o, V, F = 0, [], []
        for p in ps: V.append(p['V']); F.append(p['F'] + o); o += len(p['V'])
        T = BVHTree.FromPolygons(np.concatenate(V).tolist(), np.concatenate(F).tolist())
        for p in ps:
            if grp and p['part'] != grp or not p['bake']: continue
            for i, (v, n) in enumerate(zip(p['V'], p['N'])):
                d = D_ * np.where(D_ @ n < 0, -1, 1)[:, None]; w = np.clip(d @ n, .05, 1); O = v + n * .003; h = [T.ray_cast(mathutils.Vector(O), mathutils.Vector(x), .10)[3] for x in d]; occ = np.array([0 if q is None else 1 - (q / .10) ** .6 for q in h]); p['ao'][i] *= 1 - .85 * (occ * w).sum() / w.sum()
            if 'clean' in p: p['ao'] = np.maximum(p['ao'], np.clip(p['clean'] * 3, 0, 1))
def write(name, path):
    for p in P: [p.__setitem__(k, p[k] if len(p.get(k, ())) == len(p['V']) else np.zeros(len(p['V']))) for k in ('wear', 'lin', 'ply')]
    a = lambda k: np.concatenate([p[k] for p in P]); V, N, W = a('V'), unit(a('N')), a('W'); n = len(V); o, F = 0, []
    for p in P: F.append(p['F'] + o); o += len(p['V'])
    F = np.concatenate(F); bi = np.argsort(-W, 1)[:, :4]; bw = np.take_along_axis(W, bi, 1); bw /= bw.sum(1, keepdims=True); bw = np.round(bw * 255); bw[:, 0] += 255 - bw.sum(1); hairy = np.concatenate([np.full(len(p['V']), p['part'] == 2) for p in P])
    mat = np.stack([a('e') * 255, a('g') * 255, np.clip(a('ao'), 0, 1) * 255, np.concatenate([np.full(len(p['V']), p['part'] * 40) for p in P])], 1)
    ex = lambda x, k=None: np.c_[np.clip(np.round(x / .04 * 127), -127, 127), np.zeros(n) if k is None else np.round(np.clip(k, 0, 1) * 127)].astype('i1')  # the spare fourth byte carries how worn an edge is, and which side of the cloth it is
    out = [np.round(V * 16000).astype('<i2'), np.round(N * 127).astype('i1'), np.round(np.clip(a('c'), 0, 1) * 255).astype('u1'), np.round(mat).astype('u1'), np.round(np.clip(a('uv'), 0, 1) * 255).astype('u1'), bi.astype('u1'), bw.astype('u1'), ex(a('xa'), a('wear') if 'wear' in P[0] else None), ex(a('xb'), a('lin') if 'lin' in P[0] else None), ex(a('xc'), a('ply') if 'ply' in P[0] else None), F.astype('<u4')]
    b = b''.join(x.tobytes() + b'\0' * (-len(x.tobytes()) % 4) for x in out); z = zlib.compress(b, 9); open(path, 'w').write(f"// Generated by tools/char/char.py\nexport default {{ n: {n}, i: {F.size}, q: 16000, e: .04, data: '{base64.b64encode(z).decode()}' }};\n"); T = {}
    for p in P: k = p['name'].split('-')[0].rstrip('01LR'); T[k] = T.get(k, 0) + len(p['F'])
    print(n, 'verts', len(F), 'tris', len(z) * 4 // 3 // 1024, 'KB', T)
def blend(path):
    import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
    for p in P:
        m = bpy.data.meshes.new(p['name']); m.from_pydata([(x, -z, y) for x, y, z in p['V'].tolist()], [], p['F'].tolist()); m.shade_smooth(); o = bpy.data.objects.new(p['name'], m); bpy.context.scene.collection.objects.link(o); t = bpy.data.materials.new(p['name']); t.diffuse_color = (*p['c'][0], 1); m.materials.append(t)
        for j in np.where(p['W'].max(0) > .01)[0]:
            g = o.vertex_groups.new(name=NAMES[j])
            for i in np.where(p['W'][:, j] > .01)[0]: g.add([int(i)], float(p['W'][i, j]), 'REPLACE')
    bpy.ops.wm.save_as_mainfile(filepath=path)
SKIN7, HAIR7, NAVY, DEEP, JADE, CREAM, WOOD, LIP7 = map(hexc, ('#e6b498', '#20222f', '#36436b', '#1b1e2d', '#1f9a62', '#e4decf', '#7a3328', '#c4806b'))
def seven(face, dark, lip, over=.25):
    """skin, lips and the inside of the mouth, the same way for every fighter"""
    for p in P:
        c = p['c']
        if p['part'] > 4 and not p['name'].startswith('helper'): p['c'] = np.where(((c[:, 0] - c[:, 1] > over) & (c[:, 0] > .5) & (np.abs(p['V'][:, 1] - 1.612 - MOUTH) < .026) & (np.abs(p['V'][:, 2]) < .034))[:, None], lip, face); p['c'][c[:, 0] < .5] = dark
        elif p['part'] == 0: p['c'] = np.repeat(face[None], len(c), 0)
        elif 'tongue' in p['name']: p['c'] = np.repeat(hexc('#b75450')[None], len(c), 0)
def flat():
    """seven flat colours: skin, hair, navy, near-black, jade, cream, dark wood"""
    seven(SKIN7, hexc('#2c0a10'), LIP7); n_ = lambda c, x: np.abs(c - x).sum(1) < .05
    for p in P:
        c, one_ = p['c'], lambda x: np.repeat(x[None], len(p['c']), 0)
        if p['part'] == 2: p['c'] = one_(HAIR7)
        elif p['part'] == 3 or 'teeth' in p['name']: p['c'] = one_(CREAM)
        elif p['part'] == 4: p['c'] = np.where((c[:, 1] > c[:, 0])[:, None], JADE, WOOD)
        elif p['part'] == 1: p['c'] = np.where(n_(c, GREEN)[:, None], JADE, np.where(n_(c, DARK)[:, None], NAVY, np.where(n_(c, SOLE)[:, None], CREAM, DEEP)))
def plan(name, ps):
    mouth = lambda V, W: (V[:, 0] > .10) & (np.abs(V[:, 2]) < .034) & (V[:, 1] > 1.590 + MOUTH) & (V[:, 1] < 1.638 + MOUTH)
    r = {'skin': .5, 'head': .5, 'headopen': .4, 'trousers': .5, 'jacket': .68, 'collar': .7, 'sash': .8, 'shoeL': .6, 'shoeR': .6, 'bead': .6, 'tail-back': .72, 'tail-left': .72, 'tail-right': .72, 'wrap-fore': .8, 'helper-tongue': .5}.get(name, 1.)
    return r, mouth if name in ('head', 'headopen') else None, name in ('skin', 'trousers', 'jacket', 'wrap-fore', 'wrap-shin'), 40 if ps[0]['part'] == 4 else 75 if ps[0]['part'] == 1 else 180
if __name__ == '__main__':
    import clean
    import time; t = time.time(); a, W, F = skin(); BODY = garments.drape.Body(a, F); R = clothes(a, W, F); collar(R); sash(); tails(); shoes(); beads(a, F); hairs(a, W, F); print('built', time.time() - t); bake(); undress(); print('baked', time.time() - t); flat(); clean.recipe(P, plan, [SKIN7, LIP7, hexc('#2c0a10'), hexc('#b75450'), HAIR7, NAVY, DEEP, JADE, CREAM, WOOD], ('head', 'headopen', 'skin', 'lock', 'scalp')); write('kaouma', f'{here}/../../src/view/models/kaouma.ts'); pickle.dump(P, open('/tmp/kaouma-parts.pkl', 'wb'))
    if 'blend' in sys.argv: blend(f'{here}/kaouma.blend')
