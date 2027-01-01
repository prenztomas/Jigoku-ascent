"""Cecilia's body: a slender young woman, soft oval face, large eyes. Import this before anything reads body.SHAPE."""
import numpy as np, body, head
P = body.P
SHAPE = {P+'asian-female-young': .5, P+'caucasian-female-young': .5, P+'universal-female-young-averagemuscle-averageweight': .75, P+'universal-female-young-averagemuscle-minweight': .25, P+'proportions/female-young-averagemuscle-averageweight-idealproportions': .8,
  'head/head-oval': .5, 'chin/chin-width-decr': 1., 'chin/chin-height-decr': .55, 'chin/chin-bones-decr': .7, 'chin/chin-prominent-decr': .3, 'cheek/*-cheek-bones-decr': .3, 'neck/neck-scale-horiz-decr': .7, 'neck/neck-scale-depth-decr': .4, 'arms/*-upperarm-muscle-decr': .5, 'eyes/*-eye-scale-incr': .8, 'eyes/*-eye-epicanthus-out': .4,
  'nose/nose-scale-horiz-decr': .7, 'nose/nose-width1-decr': .5, 'nose/nose-width3-decr': .7, 'nose/nose-hump-decr': .5, 'nose/nose-point-width-decr': .6, 'nose/nose-volume-decr': .6, 'nose/nose-base-up': .35, 'nose/nose-scale-depth-decr': .2,
  'mouth/mouth-scale-horiz-decr': 1., 'mouth/mouth-upperlip-volume-decr': .7, 'mouth/mouth-lowerlip-volume-decr': .5, 'mouth/mouth-angles-up': .45, 'mouth/mouth-philtrum-volume-decr': .4}
def use():
    import mh; body.SHAPE.clear(); body.SHAPE.update(SHAPE); body.DIM['shoulderW'] = .172; body.SCALE = .115; head.K.update(jaw=1.2, chin=0., nose=1., brow=0., crook=0.)
    for _ in range(3): v, g, w, J = _b({}, fist=False); y = v[np.unique(np.array(g['helper-l-eye'] + g['helper-r-eye']).ravel())].mean(0); body.SCALE *= 1.6865 / y[1]  # eyes at the height the drawn faces expect
    REST['teeth'] = np.unique(np.concatenate([np.array(g[k]).ravel() for k in ('helper-upper-teeth', 'helper-lower-teeth', 'helper-tongue')])); REST['low'] = np.unique(np.array(g['helper-lower-teeth'])); head.anime(v.copy(), g['body'], w)  # measure the face at rest, before any expression
    b = v[np.unique(np.array(g['body']))]; print('scale', body.SCALE, 'eye', y, 'top', b[:, 1].max(), {k: J[k].round(3).tolist() for k in ('upperarm01.R', 'neck01', 'head', 'upperleg01.R')})
# ---- her face: a smooth oval down to a small round chin, a short soft nose, small full lips. All targets are in the game's metres
WIDE = np.array([[1.587, .0090], [1.593, .0150], [1.600, .0222], [1.610, .0322], [1.622, .0428], [1.636, .0525], [1.650, .0600], [1.666, .0660], [1.684, .0700], [1.705, .0708], [1.725, .0705], [1.750, .0690]])
LINE = np.array([[1.586, .1290], [1.592, .1375], [1.600, .1432], [1.609, .1440], [1.617, .1486], [1.6235, .1474], [1.6295, .1506], [1.6365, .1480], [1.642, .1500], [1.6475, .1570], [1.6525, .1600], [1.659, .1572], [1.670, .1518], [1.684, .1478], [1.696, .1472], [1.712, .1500], [1.735, .1495], [1.750, .1455]])
REST = {}
def lift(v, h): k = np.clip(h * 1.15, 0, 1) * head.S(-.03, .06, v[:, 0]); v = v.copy(); v[:, 1] += k * .13 * np.maximum(1.681 - v[:, 1], 0) * head.S(1.50, 1.58, v[:, 1]); return v, k
def refine(v, F, W):
    v, k = lift(v, W['head']); y, z = v[:, 1].copy(), v[:, 2].copy(); q = np.linspace(1.57, 1.77, 101)
    if 'w' not in REST:
        u = np.zeros(len(v), bool); u[np.unique(np.concatenate([np.ravel(f) for f in F]))] = 1; u &= W['head'] > .5; w, x = [], []
        for t in q: i = u & (np.abs(y - t) < .005); a = i & (v[:, 0] > .045) & (np.abs(z) < .078); b = i & (np.abs(z) < .006); w.append(np.abs(z[a]).max(initial=.01)); x.append(v[b, 0].max(initial=.09))
        g = np.exp(-np.linspace(-2, 2, 7) ** 2); g /= g.sum(); sm = lambda a: np.convolve(np.pad(a, 3, 'edge'), g, 'valid'); REST.update(w=sm(np.interp(q, *WIDE.T) / np.array(w)), x=sm(np.interp(q, *LINE.T) - np.array(x)))
    on = np.interp(y, [1.565, 1.59, 1.74, 1.765], [0, 1, 1, 0]); r = np.clip(np.interp(y, q, REST['w']), .6, 1.15); v[:, 2] = z * (1 + (r - 1) * k * on)
    width = np.interp(y, [1.59, 1.612, 1.634, 1.642, 1.665, 1.69, 1.72], [.022, .024, .018, .0105, .0095, .014, .05]); v[:, 0] += np.interp(y, q, REST['x']) * np.exp(-(z / width) ** 2) * k * on * head.S(.09, .125, v[:, 0])
    m = np.abs(v[:, 2]); e = (m > .050) * head.S(.085, .065, v[:, 0]) * head.S(1.62, 1.64, y) * head.S(1.735, 1.715, y) * (W['head'] > .5); v[:, 2] -= np.sign(z) * e * (m - .050) * .8; return v  # small ears, tucked under the hair
_a = head.anime
def her(v, F, W):
    """the face at rest is reshaped once; every expression then moves on top of that same change, so nothing tears"""
    b = _a(v, F, W)
    if 'move' not in REST: REST['move'] = refine(b, F, W) - b; t = REST['teeth']; REST['bite'] = v[t].copy()
    t, r = REST['teeth'], REST['bite']; v[t] += np.c_[np.full(len(t), -.0075), .13 * (1.681 - r[:, 1]) - .0015, -.20 * r[:, 2]]; k = REST['low']; v[k] += [-.008, .013, 0]  # her teeth follow, smaller and set back
    return b + REST['move']
head.anime = her
GENTLE = {'jawOpen': .62, 'noseSneer$': 0., 'mouthUpperUp$': .30, 'mouthLowerDown$': .35, 'mouthStretch$': .35, 'mouthFrown$': .5, 'browDown$': .4, 'cheekSquint$': .5, 'mouthSmileLeft': .42, 'mouthDimpleLeft': .4}
_b = body.build; _r = head.relief; head.relief = lambda a, F, W, amount=.1: _r(a, F, W, .1)  # soft limbs, no drawn muscle
body.build = lambda face={}, fist=False: _b({k: x * GENTLE.get(k, .7) for k, x in face.items()}, False)  # she never snarls
