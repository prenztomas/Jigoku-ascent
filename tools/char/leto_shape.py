"""Leto's body: Agario's lean frame, a little rangier, with a longer jaw and a nose that has lost an argument. Import this before anything reads body.SHAPE."""
import agario_shape, body, head
P = body.P; S = body.SHAPE
S.update({P+'asian-male-young': .05, P+'caucasian-male-young': .95, P+'universal-male-young-maxmuscle-averageweight': .25, P+'universal-male-young-averagemuscle-averageweight': .75, 'torso/torso-vshape-incr': .5, 'arms/*-lowerarm-muscle-incr': .5,
  'head/head-oval': .45, 'head/head-rectangular': 0, 'head/head-round': .15, 'chin/chin-prominent-incr': .15, 'chin/chin-bones-incr': 0, 'chin/chin-width-decr': .7, 'cheek/*-cheek-bones-incr': .2, 'cheek/*-cheek-volume-decr': .3, 'nose/nose-hump-incr': .12, 'nose/nose-scale-depth-incr': -.1, 'chin/chin-height-incr': -.15, 'mouth/mouth-scale-horiz-decr': .2, 'ears/*-ear-scale-decr': .35, 'eyes/*-eye-scale-incr': .55, 'eyes/*-eye-corner2-up': .35}); head.K.update(jaw=1.55, chin=.6, nose=1.2, brow=.6)
def _eyes():
    """his eyes at the height the drawn faces expect, 1.6865. A longer-legged body lifts them, and then the face is painted on his nose and the hair sits on his brow: measure it every time the shape changes"""
    import numpy as np
    for _ in range(3):
        v, g, w, J = body.build(); y = v[np.unique(np.array(g['helper-l-eye'] + g['helper-r-eye']).ravel())][:, 1].mean(); body.SCALE *= 1.6865 / y
    return y
print('eyes were at', _eyes(), 'scale', body.SCALE)
