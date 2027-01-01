"""The Station Master as a man: tall, lean and upright, with a long face, a fine straight nose and hollow cheeks. Import this before anything reads body.SHAPE."""
import body, head, agario_shape
P = body.P
body.SHAPE.update({P+'caucasian-male-young': .8, P+'asian-male-young': .2, P+'universal-male-young-maxmuscle-averageweight': .1, P+'universal-male-young-averagemuscle-averageweight': .9, 'torso/torso-vshape-incr': .35, 'torso/torso-muscle-pectoral-incr': 0., 'torso/torso-muscle-dorsi-incr': 0.,
  'cheek/*-cheek-volume-decr': .6, 'nose/nose-greek-incr': .4, 'chin/chin-height-incr': .25})
head.K.update(jaw=1.2, chin=1.1, nose=1.1, brow=.4)
def _eyes():
    """his eyes at the height the drawn faces expect, 1.6865. His long legs lift them, and then the face is painted on his nose: measure it every time the shape changes"""
    import numpy as np
    for _ in range(3):
        v, g, w, J = body.build(); y = v[np.unique(np.array(g['helper-l-eye'] + g['helper-r-eye']).ravel())][:, 1].mean(); body.SCALE *= 1.6865 / y
    return y
print('eyes were at', _eyes(), 'scale', body.SCALE)
