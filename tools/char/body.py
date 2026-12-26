"""Kaouma's body: shape, then fit to the game's skeleton (arms 45 degrees down, fists closed)."""
import numpy as np, mh
P = 'macrodetails/'
SCALE = .1067
SHAPE = {P+'asian-male-young': .45, P+'caucasian-male-young': .55, P+'universal-male-young-maxmuscle-averageweight': .88, P+'universal-male-young-averagemuscle-averageweight': .12, P+'proportions/male-young-maxmuscle-averageweight-idealproportions': 1,
  'torso/torso-muscle-pectoral-incr': .7, 'torso/torso-muscle-dorsi-incr': .5, 'torso/torso-vshape-incr': .45, 'arms/*-upperarm-shoulder-muscle-incr': .55, 'arms/*-upperarm-muscle-incr': .35, 'arms/*-lowerarm-muscle-incr': .5, 'stomach/stomach-tone-incr': 1, 'hands/*-hand-fingers-diameter-incr': .7,
  # head: compact skull, square jaw, straight nose, low brow
  'head/head-rectangular': .15, 'head/head-invertedtriangular': .15, 'head/head-square': .1, 'head/head-fat-decr': .35, 'head/head-age-decr': .25, 'chin/chin-prominent-incr': .45, 'chin/chin-width-incr': .25, 'chin/chin-bones-incr': .5, 'chin/chin-height-incr': .15,
  'cheek/*-cheek-bones-incr': .3, 'cheek/*-cheek-volume-decr': .45, 'eyebrows/eyebrows-trans-down': .5, 'eyebrows/eyebrows-angle-down': .3, 'eyebrows/eyebrows-trans-forward': .35,
  'eyes/*-eye-scale-incr': .55, 'eyes/*-eye-corner2-up': .35, 'eyes/*-eye-corner1-down': .2, 'eyes/*-eye-epicanthus-out': .5, 'eyes/*-eye-bag-decr': .6, 'eyes/*-eye-trans-down': .15,
  'nose/nose-scale-horiz-decr': .5, 'nose/nose-width1-decr': .4, 'nose/nose-width3-decr': .6, 'nose/nose-greek-incr': .3, 'nose/nose-scale-depth-incr': .3, 'nose/nose-point-width-decr': .5, 'nose/nose-volume-decr': .4, 'nose/nose-base-up': .15,
  'mouth/mouth-scale-horiz-incr': .1, 'mouth/mouth-upperlip-volume-decr': .9, 'mouth/mouth-lowerlip-volume-decr': .7, 'mouth/mouth-scale-depth-decr': .2, 'mouth/mouth-philtrum-volume-decr': .3, 'neck/neck-scale-horiz-incr': .25, 'neck/neck-scale-vert-decr': .15}
# the skeleton these numbers become is in src/view/rig.ts; keep the two in step
DIM = dict(hipY=.97, thigh=.445, shin=.43, ankle=.085, hipW=.105, upper=.27, fore=.272, hand=.12, shoulderY=1.435, shoulderW=.215)
NATIVE = {}
Q = np.sqrt(.5)
def unit(a): return a / np.linalg.norm(a)
def rot(axis, deg):
    x, y, z = unit(axis); a = np.radians(deg); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c+x*x*C, x*y*C-z*s, x*z*C+y*s], [y*x*C+z*s, c+y*y*C, y*z*C-x*s], [z*x*C-y*s, z*y*C+x*s, c+z*z*C]])
def frame(d, up): d = unit(d); u = unit(up - d * up.dot(d)); return np.stack([d, u, np.cross(d, u)], 1)
class T:  # x -> R (x - a) + b
    def __init__(s, R, a, b): s.R, s.a, s.b = R, a, b
    def __call__(s, x): return (x - s.a) @ s.R.T + s.b
def limb(a, b, up, A, B, UP, thick=1.):
    """carry the segment a-b onto A-B, stretching only along its length"""
    F, G = frame(b - a, up), frame(B - A, UP); return T(G @ np.diag([np.linalg.norm(B - A) / np.linalg.norm(b - a), thick, thick]) @ F.T, a, A)
MAP = {'root': 'hips', 'pelvis': 'hips', 'spine05': 'hips', 'spine04': ('hips', 'spine'), 'spine03': 'spine', 'spine02': ('spine', 'chest'), 'spine01': 'chest', 'breast': 'chest', 'clavicle': 'chest', 'shoulder01': ('chest', 'up'), 'upperarm01': 'up', 'upperarm02': 'up', 'lowerarm01': 'fo', 'lowerarm02': 'fo', 'wrist': 'ha', 'upperleg01': 'th', 'upperleg02': 'th', 'lowerleg01': 'sh', 'lowerleg02': 'sh', 'foot': 'ft', 'neck01': 'neck', 'neck02': 'neck', 'neck03': 'neck'}
def bones_of(n):
    b, _, side = n.partition('.'); m = MAP.get(b)
    if m is None: m = 'ha' if b.startswith(('finger', 'metacarpal')) else 'ft' if b.startswith('toe') else 'head'
    return [x + side if x in ('up', 'fo', 'ha', 'th', 'sh', 'ft') else x for x in ([m] if isinstance(m, str) else m)]
def build(face={}, fist=True):
    raw, g = mh.load(); v = mh.morph(raw, {**SHAPE, **face}) * SCALE
    v = v[:, [2, 1, 0]] * [1, 1, -1]  # forward +x, his right side +z
    v[:, 1] -= v[np.unique(np.array(g['body']))][:, 1].min()
    J = mh.joints(v, g); NATIVE.update({k: a[0] for k, a in J.items()}); names, W = mh.weights(len(v)); X, Y = np.array([1., 0, 0]), np.array([0, 1., 0]); D = DIM; tf = {}
    for S, s in (('L', -1), ('R', 1)):
        h = lambda k: J[f'{k}.{S}'][0]
        d = np.array([0, -Q, s * Q]); sh = np.array([0, D['shoulderY'], s * D['shoulderW']]); el = sh + d * D['upper']; wr = el + d * D['fore']
        hinge = unit(np.cross(h('lowerarm01') - h('upperarm01'), h('wrist') - h('lowerarm01')))
        hinge = hinge * np.sign(hinge @ np.cross(d, X))  # the elbow opens forward, like the game's
        tf['up'+S] = limb(h('upperarm01'), h('lowerarm01'), hinge, sh, el, np.cross(d, X)); 
        lat = unit(h('finger2-1') - h('finger5-1')); mid = (h('finger3-1') + h('finger4-1')) / 2; HR = frame(d, X) @ frame(mid - h('wrist'), lat).T; tf['ha'+S] = T(HR * 1.06, h('wrist'), wr)
        # the forearm turns with the hand
        tf['fo'+S] = limb(h('lowerarm01'), h('wrist'), hinge, el, wr, np.cross(d, X)); tf['fw'+S] = limb(h('lowerarm01'), h('wrist'), lat, el, wr, X)
        hp = np.array([0, D['hipY']-.01, s * D['hipW']]); kn = hp - Y * D['thigh']; an = np.array([0, D['ankle'], s * D['hipW']])
        toe = J['toe3-1.'+S][0]; tf['th'+S] = limb(h('upperleg01'), h('lowerleg01'), toe - h('foot'), hp, kn, X); tf['sh'+S] = limb(h('lowerleg01'), h('foot'), toe - h('foot'), kn, an, X)
        f = (toe - h('foot')) * [1, 0, 1]; tf['ft'+S] = T(frame(X, Y) @ frame(f, Y).T, h('foot'), an)
    I = np.eye(3); ho = J['neck01'][0]
    tf.update({k: T(I, np.zeros(3), np.zeros(3)) for k in ('hips', 'spine', 'chest', 'neck')}); hs = .95; hd = J['head'][0]; tf['head'] = T(I * hs, hd, hd)
    def finger(k, S, s):  # curl each finger into the palm, thumb locked over the top
        i, j = int(k[6]), int(k[8]); F = tf['ha'+S]; pts = [F(J[f'finger{i}-{q}.{S}'][0]) for q in (1, 2, 3)] + [F(J[f'finger{i}-3.{S}'][1])]
        d = np.array([0, -Q, s * Q]); palm = np.array([0, -Q, -s * Q]); ax = np.cross(d, palm); R, p = np.eye(3), pts[0].copy()
        if i == 1:
            tip = [(palm * .72 + d * .72 + X * .22), (palm * .42 + d * .62 - X * .62), (palm * -.12 + d * .1 - X)]
            for q in range(j):
                if q: p = p + R @ (pts[q] - pts[q-1])
                cur = R @ unit(pts[q+1] - pts[q]); t = unit(tip[q]); c = np.cross(cur, t); n = np.linalg.norm(c)
                if n > 1e-5: R = rot(c, np.degrees(np.arctan2(n, cur @ t))) @ R
        else:
            c = np.cross(unit(pts[1] - pts[0]), d + X * (3 - i) * .06); R = rot(c, np.degrees(np.arcsin(min(1, np.linalg.norm(c))))) if np.linalg.norm(c) > 1e-5 else R
            for q in range(j):
                if q: p = p + R @ (pts[q] - pts[q-1])
                R = rot(ax, (82, 98, 62)[q]) @ R
        return lambda x: (F(x) - pts[j-1]) @ R.T + p
    out = np.zeros_like(v); 
    for j, n in enumerate(names):
        w = W[:, j]
        if not w.any(): continue
        b, _, S = n.partition('.'); s = -1 if S == 'L' else 1; i = w > 0
        if b.startswith('finger') and fist: q = finger(n, S, s)(v[i])
        elif b == 'lowerarm02': q = tf['fw'+S](v[i])
        elif b == 'lowerarm01': q = (tf['fo'+S](v[i]) * .6 + tf['fw'+S](v[i]) * .4)
        else: q = sum(tf[k](v[i]) for k in bones_of(n)) / len(bones_of(n))
        out[i] += q * w[i, None]
    gb = {}
    for j, n in enumerate(names):
        ks = bones_of(n)
        for k in ks: gb[k] = gb.get(k, 0) + W[:, j] / len(ks)
    return out, g, gb, {k: a[0] for k, a in J.items()}
def helper(v, g, name): f = np.array(g[name]); return f
if __name__ == '__main__':
    import clay; v, g, w, J = build(); b = v[np.unique(np.array(g['body']))]; print(b.min(0), b.max(0)); print({k: J[k].round(3) for k in ('neck01', 'neck03', 'head', 'spine01', 'spine03', 'spine05', 'clavicle.R', 'shoulder01.R', 'upperarm01.R', 'lowerarm01.R', 'wrist.R', 'upperleg01.R', 'lowerleg01.R', 'foot.R')})
    clay.reset(); clay.add('b', v, g['body']); e = clay.add('e', v, g['helper-l-eye'] + g['helper-r-eye'], (.95, .95, .95)); clay.sheet('/tmp/w/clay3.png', [(0, 1.675, .34), (40, 1.675, .34), (90, 1.675, .34)], (560, 560))
