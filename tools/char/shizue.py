"""Assembles Shizue, who runs the Kaimaren now: a black kimono lined in red, cut short enough to fight in, a red sash, black hair in a straight bob with one gold pin. She is built the way the Bridge Bride was, on the same body. python shizue.py [clay]"""
import sys, bpy, hashi as H, time, numpy as np
from hashi import CE, C, hair, clean
from tailor import *
BLACK, INK, RED, DEEP, GOLD, SKIN7, ROSE, HAIR7, PALE = map(hexc, ('#23212e', '#14131c', '#b3202f', '#64111f', '#dca63c', '#f8e0d2', '#b8404a', '#15121c', '#efe6e2'))
H.WHITE, H.RED, H.DEEP, H.GOLD = BLACK, RED, DEEP, GOLD
hd = one(1, ('head', 1)); rng = np.random.default_rng(4); j = lambda k: rng.uniform(-k, k)
def bob(a, W, F):
    """one heavy curtain cut level with the jaw, turning in at the ends, and a straight fringe"""
    hair.C, hair.R = np.array([.048, 1.7085, 0]), np.array([.1125, .0960, .0835]); cap = W[:, BI['head']][F].min(1) > .6; cen = a[F].mean(1); az = np.degrees(np.arctan2(np.abs(cen[:, 2]), cen[:, 0] - .05)); line = np.interp(az, [0, 36, 56, 71, 88, 112, 135, 180], [1.758, 1.755, 1.730, 1.695, 1.668, 1.660, 1.630, 1.612]); n0 = vnorm(a, F)
    V, G, n = compact(a, F[cap & (cen[:, 1] > line) & (np.abs(cen[:, 2]) < .0835)], n0); part('scalp', V + n * .006, G, np.repeat(hd, len(V), 0), HAIR7, 2, uv=np.zeros((len(V), 2)), g=1., ao=.2); L = []; at = lambda q, e, o: hair.on(q, e)[0] * 1 + hair.on(q, e)[1] * o
    def fall(q, top, low, w, o, turn, k=22):
        """from the crown over the skull and straight down to `low`"""
        d = np.array([np.cos(np.radians(q)), 0, np.sin(np.radians(q))]); side = at(q, 2, o); p = [at(q * .9, top, .004), at(q, (top + 30) / 2, o * .9), at(q, 28, o), side, side + [0, -.045, 0] + d * .004, side * [1, 0, 1] + [0, low + .022, 0] + d * .004, side * [1, 0, 1] + [0, low, 0] - d * turn]; L.append(hair.strip(CE.spline(np.array(p), k), w, .24, 0., 5.))
    for s in (-1, 1):
        for q, low, w, o in ((74, 1.575, .0165, .020), (84, 1.572, .021, .023), (100, 1.572, .025, .024), (118, 1.568, .027, .022), (138, 1.562, .028, .020), (160, 1.560, .028, .018)): fall(s * (q + j(2)), 74 + j(3), low + j(.004), w, o + j(.0015), .016 + j(.004)); fall(s * (q + 9 + j(2)), 62, low + .012 + j(.004), w * .8, o - .006, .020)
        for q in (120, 150): fall(s * q, 86, 1.566, .030, .027, .014)
    fall(180, 78, 1.558, .030, .022, .018); fall(180, 60, 1.572, .026, .014, .02)
    for q in np.linspace(-46, 46, 11): p = [at(q * .5, 72, .004), at(q * .85, 46, .014), at(q, 26, .018), at(q * 1.02, 12, .018), at(q * 1.03, 1.5 + .004 * q * q * .2 + j(1.2), .012)]; L.append(hair.strip(CE.spline(np.array(p), 14), .0135, .22, 0., 7.))
    for s in (-1, 1): p = np.array([at(s * 52, 60, .006), at(s * 57, 34, .017), at(s * 62, 10, .018), at(s * 65, -14, .015), at(s * 67, -34, .012)]); L.append(hair.strip(CE.spline(p, 14), .0125, .24, 0., 6.))  # cut square beside the eyes
    for V, G, uv in L: n = vnorm(V, G); c = unit(V - hair.C); part('lock', V, G, np.repeat(hd, len(V), 0), HAIR7, 2, N=unit(n * .35 + c * .65), uv=uv, g=1.)
    # the pin: a long one, through the side, with a red bead and a short tassel
    p, n = hair.on(112, 34, .036); d = unit(np.array([-.55, .42, .40])); CE.sweep('pin', p + np.outer(np.linspace(-.075, .085, 7), d), n, .0034, .0034, hd, GOLD); b, g = ball(2); e = p + d * .088; part('pearl', b * .0115 + e, g, np.repeat(hd, len(b), 0), RED, 4); part('pearl', b * .0060 + e + d * .013, g, np.repeat(hd, len(b), 0), GOLD, 4)
    for i in range(5): t = np.linspace(0, 1, 6); CE.sweep('tassel', e + np.c_[-.004 * i * t, -.075 * t, .004 * (i - 2) * t], [0, 0, 1], .0020, .0020, hd, RED, 4)
def crest():
    """the crest of the Kaimaren between her shoulders"""
    for r, wd in ((.052, .0050),): t = np.linspace(0, 2 * np.pi, 33); K.braid('crest', [(1.335 + r * np.sin(x), r * np.cos(x)) for x in t], wd, RED, .005, back=True)
    [K.braid('crest', [(1.335 + y, z) for z in np.linspace(-.045, .045, 7)], .0060, RED, .005, back=True) for y in (-.016, .016)]
def slim():
    """the shafts of her boots drawn in, so they stay under the skirt when she steps"""
    for p in P:
        if p['name'].startswith('boot'): V = p['V']; s = np.sign(V[:, 2]); k = 1 - .34 * S(.10, .17, V[:, 1]); V[:, 2] = s * D['hipW'] + (V[:, 2] - s * D['hipW']) * k; V[:, 0] *= k; V[:, 1] = np.minimum(V[:, 1], .24); p['N'] = vnorm(V, p['F'])
def flat():
    for p in P:
        n = p['name']; c = p['c']; k = len(c)
        if n.startswith('head'): lip = (c[:, 0] - c[:, 1] > .29) & (c[:, 0] > .5); dark = c[:, 0] < .5; p['c'] = np.where(lip[:, None], ROSE, SKIN7); p['c'][dark] = ROSE * .45
        elif n in ('skin', 'skin2'): p['c'] = np.repeat(SKIN7[None], k, 0)
        elif n.startswith('helper'): p['c'] = np.repeat((ROSE if 'tongue' in n else PALE)[None], k, 0)
        elif n.startswith('boot'): p['c'] = np.repeat(INK[None], k, 0)
if __name__ == '__main__':
    t = time.time(); a, W, F = CE.skin(); CE.soften(); H.Sk = Skin(a, F, W); K, B = H.kimono(a, W, F, (.235, .185), .42); P[:] = [p for p in P if p['name'] not in ('drum', 'drumedge', 'case', 'caseedge', 'scarf', 'tassel')]; crest(); H.sleeves(a, W, F, .42); CE.shoes(a); slim(); bob(a, W, F); print('built', time.time() - t); C.bake()
    for p in P:
        if p['name'] in ('kimono', 'robe', 'sleeve', 'collar', 'underrobe'): p['ao'] = np.maximum(p['ao'], .56)
    undress(lambda c, u: (np.abs(c[:, 2]) > .19) & (u > .34) | (c[:, 1] > 1.24) & (np.abs(c[:, 2]) < .13) | (c[:, 1] < .20)); flat(); clean.recipe(P, H.plan, [SKIN7, ROSE, ROSE * .45, HAIR7, BLACK, INK, RED, DEEP, GOLD, PALE], ('head', 'headopen', 'lock', 'scalp')); C.write('shizue', f'{C.here}/../../src/view/models/shizue.ts'); print('done', time.time() - t)
    if 'clay' in sys.argv:
        import clay; clay.reset(); [clay.add(p['name'], p['V'], p['F'].tolist(), tuple(p['c'][0] ** 2.2)) for p in P if p['name'] != 'headopen']; clay.sheet('/tmp/w/clay-shizue.png', [(-25, 1.02, 2.2), (-155, 1.02, 2.2), (-20, 1.72, .62)], (520, 760))
