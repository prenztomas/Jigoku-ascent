"""Mang Kanor: a farmer in his fifties. Broad forearms and shoulders from the field, lean everywhere else, a wide warm face with a soft nose. Import this before anything reads body.SHAPE."""
import body, head, agario_shape
P = body.P
body.SHAPE.update({P+'caucasian-male-young': .1, P+'asian-male-young': .9, P+'universal-male-young-maxmuscle-averageweight': .35, P+'universal-male-young-averagemuscle-averageweight': .65, 'torso/torso-vshape-incr': .2, 'torso/torso-muscle-pectoral-incr': 0., 'torso/torso-muscle-dorsi-incr': 0.,
  'arms/*-lowerarm-muscle-incr': .7, 'cheek/*-cheek-volume-decr': .5, 'cheek/*-cheek-bones-incr': .55, 'nose/nose-greek-incr': 0., 'nose/nose-width3-decr': .1, 'chin/chin-height-incr': .1, 'chin/chin-width-incr': .3})
head.K.update(jaw=.75, chin=.7, nose=.7, brow=.7)
# the drawn face expects his eyes at 1.6865 m: find the scale that puts them there
import numpy as np
for _ in range(6):
    v, g, w, J = body.build(); f = np.unique(np.array(g['helper-l-eye'])); body.SCALE *= 1 + (1.6865 - v[f][:, 1].mean()) / 1.6865
