"""Assembles Agario: a white and gold coat over a navy undershirt, wide trousers, a katana and its scabbard."""
import bpy, agario_shape, sys, pickle, time, numpy as np, body, head, hair, garments, char as C, nishoto as N, clean
from mesh import *
D, Q, BI, P, part, one = body.DIM, C.Q, C.BI, C.P, C.part, C.one; arm_t, fix, extrude, lathe = C.arm_t, N.fix, N.extrude, N.lathe
C.SKIN = hexc('#e8bfa2'); C.MOUTH, C.TEETH, C.LIPS = -.001, 0., '#c8786a'
WHITE, LINING, NAVY, DEEP, SKY, GOLD, STEEL, SOLE = map(hexc, ('#e9edf4', '#8fbfe6', '#26355f', '#18203a', '#6fb4e8', '#e2ae45', '#1f5b86', '#c9953a'))
def onarm(V): return ((V[:, 1] - D['shoulderY'] + np.abs(V[:, 2]) - D['shoulderW']) * Q > -.105) & (np.abs(V[:, 2]) > .17)  # the sleeve, and not the flank below it
def undershirt(a, W, F):
    """a close navy shirt with a high neck, showing where the coat falls open"""
    cen = a[F].mean(1); wf = W[F].mean(1); arm = wf[:, [BI[k] for k in ('upL', 'foL', 'haL', 'upR', 'foR', 'haR')]].sum(1); r = np.hypot(cen[:, 0] - .005, cen[:, 2]); top = 1.545 - .062 * S(-.02, .08, cen[:, 0])
    A_ = neighbours(F, len(a)); av = W[:, [BI[k] for k in ('upL', 'foL', 'haL', 'upR', 'foR', 'haR')]].sum(1)
    for _ in range(3): av = .5 * av + .5 * (A_ @ av)
    V, G, w = cut(a, F[(cen[:, 1] > .9) & (cen[:, 1] < 1.6)], np.minimum.reduce([a[:, 1] - .985, 1.545 - .062 * S(-.02, .08, a[:, 0]) - a[:, 1], (.55 - av) * .1]), W); V = C.smooth(V, G, 14, .5); bod = garments.drape.Body(a, F)
    for _ in range(3): q, nn, h = bod.push(V, .004); V[q] += nn[q] * h[q, None]; V = C.smooth(V, G, 2, .4)
    n = vnorm(V, G); x, y, z = V.T; f = .004 * np.sin(y * 70 + np.abs(z) * 25 + noise(np.arctan2(z, x) * 3, 4) * 3) * S(1.20, 1.06, y); V = V + n * (.0025 + f * .6)[:, None]; part('undershirt', V, G, w, NAVY, 1, uv=np.c_[np.ones(len(V)), reach(V, along(V, np.unique(boundary(G))), .04)])
def tuck():
    """what the coat covers is never seen: drop it, so it can't poke through"""
    import mathutils; from mathutils.bvhtree import BVHTree; k = next(p for p in P if p['name'] == 'undershirt'); c = [p for p in P if p['name'] in ('jacket', 'collar', 'neckband')]; o, V, F = 0, [], []
    for p in c: V.append(p['V']); F.append(p['F'] + o); o += len(p['V'])
    T = BVHTree.FromPolygons(np.concatenate(V).tolist(), np.concatenate(F).tolist()); G = k['F']; m = k['V'][G].mean(1); nn = unit(k['N'][G].mean(1)); hit = np.array([T.ray_cast(mathutils.Vector(a - b * .02), mathutils.Vector(b), .09)[3] is not None for a, b in zip(m, nn)]); zf = np.array([np.abs(V[0][(np.abs(V[0][:, 1] - y) < .02) & (V[0][:, 0] > .03)][:, 2]).min(initial=.09) for y in m[:, 1]])
    drop = (hit | (m[:, 0] < 0)) & ((m[:, 0] < .02) | (np.abs(m[:, 2]) > zf + .095)); ks = ('N', 'W', 'c', 'e', 'g', 'ao', 'uv', 'xa', 'xb', 'xc'); k['V'], k['F'], *r = compact(k['V'], G[~drop], *[k[x] for x in ks]); [k.__setitem__(x, y) for x, y in zip(ks, r)]
def neckband(a, F):
    """the shirt's own standing collar, close round the throat"""
    n = 40; an = np.linspace(-np.pi, np.pi, n, endpoint=False); c = .5 + .5 * np.cos(an); V = []
    y0 = 1.536 - .066 * c ** 1.3; r0 = np.clip(N.around(a, F, an, y0 + .010), .055, .094 + .040 * np.clip(np.cos(an), 0, 1) ** 2)
    for y, o in ((-.020, .012), (0, .0075), (.026, .0065), (.032, .005), (.030, .0)): yy = y0 + y; r = r0; V.append(np.c_[.005 + (r + o) * np.cos(an), yy, (r + o) * np.sin(an)])
    V = np.stack(V, 1).reshape(-1, 3); part('neckband', V, fix(V, grid(n, 5, True), V * [1, 0, 1]), one(len(V), ('neck', .6), ('chest', .4)), NAVY, 1)
def coat(a, W, F):
    R = pickle.load(open(f'{C.here}/patterns/draped.pkl', 'rb')); X, q, cuff = R['t']; V, G = C.smooth(X, q['F'], 2), q['F']; V, crease = C.creases(V, G); ao = np.minimum(C.folds(V, G), 1 - .62 * crease); V, NN = C.plump(V, G, .7); si = seams(G, q['P']); sl = along(V, si); el = along(V, np.unique(boundary(G))); keep = np.zeros(len(V), bool); keep[si] = True; V2, G2 = blender(V, G, 'reduce', .72, keep)
    w = C.skinned(V2, G2, a, W, ('spine', 'chest', 'neck', 'head', 'upL', 'upR', *C.ARMS), 10, {'ftL': 'shL', 'ftR': 'shR', 'spine': 'hips'}); part('trousers', V2, G2, w, NAVY, 1, N=unit(carry(V, V2, NN)), ao=carry(V, V2, ao), uv=np.c_[reach(V2, sl, .03), reach(V2, el, .04)])
    # the coat: the same cut as a fighter's jacket, but whole, with clean hems and sleeves that open like a bell above the elbow
    X, q, col = R['j']; G = q['F'][~col[q['F']].all(1)]; V = C.smooth(X, q['F'], 3); t = arm_t(V); s = np.sign(V[:, 2]); d = np.c_[0 * s, -Q * np.ones(len(s)), Q * s]; o = np.c_[0 * s, np.full(len(s), D['shoulderY']), s * D['shoulderW']]; ax = o + d * t[:, None]; r = V - ax; bell = S(.06, .24, t) * onarm(V); an = np.arctan2(r[:, 0], (r * np.c_[0 * s, Q * np.ones(len(s)), Q * s]).sum(1)); V = V + unit(r) * (bell * (.020 + .010 * np.sin(an * 5 + s)))[:, None]
    cen = V[G].mean(1); m = (~onarm(cen) | (arm_t(cen) < .215 + .03 * np.sin(np.arctan2(cen[:, 0], cen[:, 1] - 1.2)))) & (cen[:, 1] > 1.005); si = seams(G, q['P'][~col[q['F']].all(1)]); sl = along(V, si); ao = C.folds(V, q['F'], .8); V, NN = C.plump(V, q['F'], .35); V, G, ao, NN = compact(V, G[m], ao, NN)
    side = onarm(V) & (arm_t(V) > .03); an = np.arctan2(V[:, 2], V[:, 0]); th = np.linspace(-np.pi, np.pi, 48); low = np.array([V[:, 1][~side & (np.abs(np.angle(np.exp(1j * (an - x)))) < .2)].min(initial=1.3) for x in th])
    for _ in range(3): low[1:-1] = (low[:-2] + 2 * low[1:-1] + low[2:]) / 4
    h = np.interp(an, th, low); k = np.clip((1.42 - V[:, 1]) / (1.42 - h), 0, 1) * ~side; V[:, 1] = np.where(side, V[:, 1], np.where(k > 0, 1.42 - k * (1.42 - 1.032), V[:, 1])); V = V * np.c_[1 - .10 * k ** 2, np.ones(len(k)), 1 - .12 * k ** 2]  # let down to the sash, all round
    for _ in range(3): q_, nn, dp = C.BODY.push(V, .013); V[q_] += nn[q_] * dp[q_, None]; V = C.smooth(V, G, 2, .4)
    bd = np.unique(boundary(G)); e = boundary(G); lk = {}; [lk.setdefault(int(x), []).append(int(y)) for k in e for x, y in (k, k[::-1])]; ids = np.array([k for k, v in lk.items() if len(v) == 2]); nb = np.array([lk[int(k)] for k in ids])
    for _ in range(24): V[ids] += .5 * (V[nb].mean(1) - V[ids])
    V = C.smooth(V, G, 2, .4); w = C.skinned(V, G, a, W, (*C.ARMS, 'head', 'neck', *C.LEGS, 'hips'), 8); inn = S(.15, .23, np.abs(V[:, 2]))
    for b in ('upL', 'upR'): w[:, BI['chest']] += w[:, BI[b]] * (1 - inn) * .8; w[:, BI[b]] *= 1 - (1 - inn) * .8
    el = along(V, bd); keep = np.zeros(len(V), bool); keep[bd] = True; V2, G2 = blender(V, G, 'reduce', .85, keep); uv = np.c_[reach(V2, sl, .03), reach(V2, el, .04)]; w2, a2 = carry(V, V2, w), carry(V, V2, ao); V3, G3, w3, a3 = solidify(V2, G2, .006, w2, a2); n3 = unit(carry(V, V2, NN)); cc = np.repeat(WHITE[None], len(V3), 0); cc[len(V2):] = LINING; part('jacket', V3, G3, w3, cc, 1, N=np.concatenate([n3, -n3]), ao=a3, uv=np.concatenate([uv, np.ones_like(uv)])); return R
def tails():
    """long coat skirts, split at the sides so he can stand wide"""
    th, R = C.waist()
    for name, a0, half, ln, bs, sd in (('back', np.pi, .95, .66, ('kB1', 'kB2'), 2), ('left', -1.42, .60, .58, ('kL1', 'kL2'), 5), ('right', 1.42, .60, .58, ('kR1', 'kR2'), 5)):
        nu, nv = 33, 22; V, W, ao = [], [], []; f = C.chain('hips', *bs, 1.0, .68); sg = 1 if name != 'right' else -1
        for i in range(nu):
            u = i / (nu - 1) * 2 - 1; x = a0 + u * half; r = np.interp((x + np.pi) % (2 * np.pi) - np.pi, th, R, period=2 * np.pi); L = ln * (1 - (.30 * (u * sg * .5 + .5) ** 1.4 if name != 'back' else .16 * (1 - abs(u)) ** 1.2))  # the front corners cut away, the back split like a swallow's tail
            for j in range(nv): t = j / (nv - 1); fo = np.cos(u * sg * 9.5 + sd + 1.2 * np.sin(t * 3)); q = r + .014 + .122 * t ** .85 + .022 * fo * t + .016 * np.sin(t * 6 + u * sg * 1.8 + sd) * t; xx = x + .04 * sg * np.sin(t * 5 + sd) * t; y = 1.0 - L * t; V.append([q * np.cos(xx), y, q * np.sin(xx)]); W.append(f(y)[0]); ao.append(1 - .5 * S(.55, 1, -fo) * S(.1, .5, t))
        V = np.array(V); G = fix(V, grid(nu, nv), V * [1, 0, 1]); u3 = np.c_[np.ones(len(V)), reach(V, along(V, np.unique(boundary(G))), .04)]; V, G, W, ao, u3 = solidify(V, G, .006, np.array(W), np.array(ao), u3); c = np.repeat(WHITE[None], len(V), 0); c[len(V) // 2:] = LINING; part('tail-' + name, V, G, W, c, 1, ao=ao, uv=u3)
def bracers():
    """gold rings at both ends of the navy arm guards"""
    p = next(p for p in P if p['name'] == 'wrap-fore'); V = p['V']; t = arm_t(V)
    for s in (-1, 1):
        d = np.array([0, -Q, s * Q]); u = np.array([0, Q, s * Q]); X = np.array([1., 0, 0]); m = np.sign(V[:, 2]) == s
        for c0, h in ((t[m].min() + .012, .009), (t[m].max() - .010, .008)):
            q = V[m & (np.abs(t - c0) < .012)]; o = q.mean(0); o = o + d * (c0 - arm_t(o[None])[0]); r = q - o; r = r - np.outer(r @ d, d); an = np.arctan2(r @ X, r @ u); th = np.linspace(-np.pi, np.pi, 24, endpoint=False); rr = np.array([np.linalg.norm(r, axis=1)[np.argsort(np.abs(np.angle(np.exp(1j * (an - x)))))[:3]].mean() for x in th]); K = np.array([o + d * v * h + (X * np.sin(x) + u * np.cos(x)) * (q_ + k) for x, q_ in zip(th, rr) for v, k in ((-1, -.001), (-.8, .0045), (.8, .0045), (1, -.001))]); part('ring', K, fix(K, grid(24, 4, True), K - o), one(len(K), ('fo' + 'LR'[s > 0], 1)), GOLD, 4)

def katana(sheath):
    """along +x from the middle of the fist; the edge is on -y. A dark blue blade that the wind lights up: the shader paints its edge and the currents in it (uv: along, across)"""
    out = []; add = lambda vf, c, pt=4, uv=None, e=0.: out.append((vf[0], vf[1], c, pt, uv, e)); cv = lambda x: .034 * (np.maximum(x - .16, 0) / .84) ** 2
    ring_ = lambda x0, x1, r, k=1.: (lambda V: (V, fix(V, grid(14, 4, True), V * [0, 1, 1])))(np.array([[x, cv(x) + r * np.cos(q) * (.6 if e else 1), r * k * np.sin(q) * (.6 if e else 1)] for q in np.linspace(0, 2 * np.pi, 14, endpoint=False) for x, e in ((x0, 1), (x0 + .002, 0), (x1 - .002, 0), (x1, 1))]))
    if sheath:
        sx = np.r_[.17, .1705, np.linspace(.20, .955, 13), .985]; rr = np.r_[0, np.full(13, 1.), .8, 0]; V = np.array([[x, cv(x) + .0245 * np.cos(q) * k, .0145 * np.sin(q) * k] for q in np.linspace(0, 2 * np.pi, 14, endpoint=False) for x, k in zip(sx, rr)]); add((V, fix(V, grid(14, 16, True), V * [0, 1, 1])), NAVY, 1)
        for x, tilt in ((.33, .5), (.365, -.5), (.52, .5), (.555, -.5), (.71, .5), (.745, -.5)):  # white cloth wound round it in crossed pairs
            V, G = ring_(-.0085, .0085, .0262, .62); V = np.c_[V[:, 0] + x + tilt * V[:, 1], V[:, 1] + cv(x), V[:, 2]]; add((V, G), WHITE, 1)
        add(ring_(.172, .205, .029, .68), GOLD); add(ring_(.90, .925, .0262, .66), GOLD); return out
    n = 26; q = np.linspace(0, 1, n); V, uv = [], []
    for t in q:  # single edged: a thick spine, a ridge, and a thin edge that sweeps up into the point
        x = .165 + .82 * t; tip = np.clip((t - .84) / .16, 0, 1); lo = -.0205 + .0375 * tip ** 1.7; hi = .0170 + .003 * np.sin(t * 3) - .0005 * tip; hi = max(hi, lo + .0004); mid = lo + (hi - lo) * .52; h = .0052 * (1 - .75 * tip)
        for y, z, u in ((lo, 0, 0), (mid, h, .5), (hi, h * .72, 1), (hi, -h * .72, 1), (mid, -h, .5)): V.append([x, cv(x) + y, z]); uv.append([t, u])
    V = np.array(V); G = grid(n, 5, True) if False else np.array([f for i in range(n - 1) for j in range(5) for f in ([i * 5 + j, i * 5 + (j + 1) % 5, (i + 1) * 5 + (j + 1) % 5], [i * 5 + j, (i + 1) * 5 + (j + 1) % 5, (i + 1) * 5 + j])]); c0 = V.reshape(n, 5, 3).mean(1); add((V, fix(V, G, V - np.repeat(c0, 5, 0))), STEEL, 4, np.array(uv), 1.)
    # the collar that holds it: gold, reaching out along the spine like a leaf
    add(extrude([(.146, -.024), (.176, -.025), (.186, -.008), (.205, .004), (.262, .0245), (.205, .0265), (.146, .024)], .0072, .002), GOLD)
    # the guard: two long gold leaves, one curling forward over the back of the hand, one sweeping down past the edge
    for sg, ln, k in ((1, .122, .052), (-1, .108, -.040)):
        t = np.linspace(0, 1, 11); cx = .143 + k * t ** 1.8; cy = sg * (.006 + ln * np.sin(t * 1.45)); wd = .0165 * (1 - t) ** .75 * (1 + .55 * np.sin(np.pi * t)) + .0006; d = unit(np.c_[np.gradient(cx), np.gradient(cy)]); m = np.c_[-d[:, 1], d[:, 0]]; add(extrude(np.r_[np.c_[cx, cy] + m * wd[:, None], (np.c_[cx, cy] - m * wd[:, None])[::-1]].tolist(), .0062, .002), GOLD)
    b, g = ball(1); [add((b * [.0075, .0095, .0095] + [.146, y, 0], g), SKY, 4) for y in (.012, -.012)]
    # the grip: white cloth crossed over navy, so it shows through in diamonds
    hx = np.linspace(-.128, .138, 25); V = np.array([[x, .0172 * np.cos(p), .0125 * np.sin(p)] for p in np.linspace(0, 2 * np.pi, 10, endpoint=False) for x in hx]); add((V, fix(V, grid(10, 25, True), V * [0, 1, 1])), NAVY, 1)
    for sgn in (-1, 1):
        t = np.linspace(0, 1, 76); an = sgn * t * 2 * np.pi * 4 + np.pi / 2; X = -.124 + .258 * t; P0 = np.c_[X, .0183 * np.cos(an), .0136 * np.sin(an)]; nn = unit(np.c_[0 * X, np.cos(an), np.sin(an)]); V = np.concatenate([P0 + [-.0085, 0, 0], P0 + nn * .0016, P0 + [.0085, 0, 0]]); G = np.array([f for j in (0, 1) for i in range(75) for f in ([j * 76 + i, j * 76 + i + 1, (j + 1) * 76 + i + 1], [j * 76 + i, (j + 1) * 76 + i + 1, (j + 1) * 76 + i])]); add((V, fix(V, G, np.tile(nn, (3, 1)))), WHITE, 1)
    add(ring_(-.146, -.122, .0215, .78), GOLD); add(extrude([(-.142, .016), (-.166, .030), (-.160, .008), (-.174, -.004), (-.156, -.010), (-.142, -.018)], .0085, .002), GOLD); add((b * [.005, .0065, .0165] + [-.136, 0, 0], g), SKY, 4); return out
def sword():
    """three pieces on spare bones: h2 the drawn blade, h1 the hilt while it is sheathed, s1 the scabbard. All sit around their bone's own start, pointing along +x"""
    from rigpts import START
    for name, bone, g in (('katana', 'h2', katana(False)), ('scabbard', 's1', katana(True)), ('hilt', 'h1', katana(False)[1:])):
        for V, F, c, pt, uv, e in g: part(name, V + START[bone], F, one(len(V), (bone, 1)), c, pt, bake=False, e=e, uv=np.ones((len(V), 2)) if uv is None else uv)
def hairs(a, W, F):
    hd = one(1, ('head', 1)); cap = W[:, BI['head']][F].min(1) > .6; cen = a[F].mean(1); az = np.degrees(np.arctan2(np.abs(cen[:, 2]), cen[:, 0] - .05)); line = np.interp(az, [0, 25, 50, 68, 80, 95, 112, 135, 180], [1.757, 1.756, 1.747, 1.722, 1.690, 1.700, 1.680, 1.630, 1.612]); n0 = vnorm(a, F)
    V, G, n = compact(a, F[cap & (cen[:, 1] > line) & (np.abs(cen[:, 2]) < .0795)], n0); part('scalp', V + n * .0035, G, np.repeat(hd, len(V), 0), np.full(3, .5), 2, uv=np.zeros((len(V), 2)), g=.3); L = []; r = np.random.default_rng(12); j = lambda k: r.uniform(-k, k); lock, on = hair.lock, hair.on; B = np.array([-1., 0, 0])
    # combed back into a tail, loose on top, as if the wind never quite leaves him alone
    for el, azs, l, w, up, fall in ((56, (-40, -14, 12, 38), .175, .036, .42, -.02), (66, (-70, -30, 0, 30, 70), .175, .038, .34, -.06), (48, (-88, -62, 60, 86), .170, .034, .20, -.34), (82, (-120, 0, 120), .180, .040, .34, -.10), (66, (112, 150, 180, -150, -112), .165, .038, .22, -.34), (44, (104, 130, 156, 180, -156, -130, -104), .150, .036, .10, -.60), (22, (98, 122, 148, 174, -164, -140, -116, -98), .125, .032, .02, -.68), (2, (106, 130, 154, 178, -162, -138, -114, -100), .092, .027, -.1, -.6), (-16, (130, 155, 180, -155, -130), .062, .022, -.2, -.5)):
        for q in azs: z = np.sin(np.radians(q)); _, n = on(q, el); L.append(lock(q + j(4), el + j(3), l * (1 + j(.12)), w * (1 + j(.1)), n * .55 + B * .7 + [0, up * .5, z * .05], B + [0, fall + j(.08), -z * .35 + j(.06)], bend=1.2, twist=j(.25), wave=.085))
    # the fringe: parted off centre. Long pieces fall past his left eye, shorter ones to the right, close to the brow
    for q, el, l, w, dz, x in ((-3, 50, .125, .0230, -.75, -.10), (-13, 48, .150, .0230, -.52, -.16), (-25, 46, .120, .0260, -.10, -.40), (-38, 43, .115, .0250, .10, -.50), (-48, 40, .110, .0230, .15, -.50), (8, 50, .105, .0210, .62, -.10), (19, 48, .130, .0200, .46, -.16), (32, 45, .120, .0230, .10, -.40), (46, 41, .115, .0220, -.10, -.48), (1, 52, .080, .0110, -.15, .12)):
        _, n = on(q, el); z = np.sin(np.radians(q)); L.append(lock(q, el, l, w, n * .8 + [.22, .42, z * .4], [x, -1, dz], bend=2.2, thick=.32, root=.002, wave=.07))
    for s in (-1, 1):
        for q, el, l, w in ((58, 32, .140, .0220), (70, 25, .125, .0205), (84, 16, .095, .0170)): _, n = on(s * q, el); L.append(lock(s * q, el, l * (1.08 if s < 0 else .94), w, n * .8 + [.12, -.1, 0], [-.42, -1, -s * .05], bend=2.0, thick=.34, wave=.04))
    # the tail, tied low at the nape
    o = np.array([-.066, 1.655, 0])
    for i, (dy, dz, l, w) in enumerate(((.012, 0, .34, .030), (0, -.014, .31, .026), (0, .014, .32, .026), (-.012, -.007, .27, .024), (-.012, .009, .25, .022), (.004, .0, .37, .020))): t = np.linspace(0, 1, 14); K = o + np.c_[-.050 * np.sin(t * 1.7) - .055 * t, .020 * np.sin(t * 3.1) + dy - l * t ** 1.35 * .92, dz * (1 + 2.6 * t) + .016 * np.sin(t * 5.2 + i) * t]; L.append(hair.strip(K, w, .55, .2 * (i - 2), tip=2.4))
    for i, (V, G, uv) in enumerate(L):
        n = vnorm(V, G); c = unit(V - hair.C); n = unit(n * .72 + c * .28)
        if i >= len(L) - 6: uv = np.c_[uv[:, 0], .25 + .75 * uv[:, 1]]
        part('lock', V, G, np.repeat(hd, len(V), 0), np.full(3, (i * .618) % 1), 2, N=n, uv=uv, g=1.)
    b, g = ball(1); part('hairtie', b * [.018, .013, .023] + o + [-.012, -.002, 0], g, one(len(b), ('head', 1)), GOLD, 4)
SKIN7, ROSE, HAIR7, BLUE7 = map(hexc, ('#f0c8ae', '#cd8375', '#e4c88c', '#2b3b69'))
def flat():
    """seven flat colours: skin, pale gold hair, white, navy, sky blue, gold, steel"""
    C.seven(SKIN7, hexc('#2c0a10'), ROSE, .22); near = lambda c, x: (np.abs(c - x).sum(1) < .05)[:, None]
    for p in P:
        c, n, one_ = p['c'], p['name'], lambda x: np.repeat(x[None], len(p['c']), 0)
        if p['part'] == 2: p['c'] = one_(HAIR7)
        elif 'teeth' in n: p['c'] = one_(WHITE)
        elif n == 'wrap-fore': p['c'] = one_(BLUE7); p['part'] = 1; p['uv'][:] = 1
        elif n == 'wrap-shin': p['c'] = one_(WHITE)
        elif n in ('sash', 'knot') or n.startswith(('end', 'loop')): p['c'] = one_(SKY)
        elif n.startswith('shoe'): p['c'] = np.where(near(c, C.SOLE), GOLD, WHITE)
        elif n == 'collar': p['c'] = np.where(near(c, C.DARK), WHITE, LINING)
        elif p['part'] == 1: p['c'] = np.where(near(c, NAVY), BLUE7, c)
def plan(name, ps):
    r, m, mir, deg = C.plan(name, ps); r = {'undershirt': .30, 'jacket': .62, 'skin': .45, 'tail-back': .7, 'tail-left': .7, 'tail-right': .7, 'lock': .9}.get(name, r); return (1. if name in ('katana', 'hilt', 'scabbard', 'ring', 'hairtie') else r), m, mir or name == 'undershirt', 35 if name in ('katana', 'hilt', 'scabbard') else deg
if __name__ == '__main__':
    t = time.time(); a, W, F = C.skin(); C.BODY = garments.drape.Body(a, F); undershirt(a, W, F); R = coat(a, W, F); C.collar(R); neckband(a, F); tuck(); C.sash(); tails(); C.shoes(); bracers(); hairs(a, W, F); print('built', time.time() - t); C.bake()
    for p in P:
        if p['name'] in ('jacket', 'collar', 'undershirt'): p['ao'] = np.maximum(p['ao'], .56)  # white cloth: no ink blots where it lies close
    k = next(p for p in P if p['name'] == 'skin'); cen = k['V'][k['F']].mean(1); isarm = np.abs(cen[:, 2]) > .19; ks = ('N', 'W', 'c', 'e', 'g', 'ao', 'uv', 'xa', 'xb', 'xc'); k['V'], k['F'], *r = compact(k['V'], k['F'][np.where(isarm, arm_t(cen) > .12, cen[:, 1] > 1.50)], *[k[x] for x in ks]); [k.__setitem__(x, y) for x, y in zip(ks, r)]  # everything the clothes hide
    sword(); flat(); clean.recipe(P, plan, [SKIN7, ROSE, hexc('#2c0a10'), hexc('#b75450'), HAIR7, WHITE, LINING, BLUE7, SKY, GOLD, STEEL], ('head', 'headopen', 'skin', 'lock', 'scalp')); C.write('agario', f'{C.here}/../../src/view/models/agario.ts'); print('done', time.time() - t)
