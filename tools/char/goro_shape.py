"""Goro: the biggest man in the Quarter. The same kind of body as Nishoto's, with all the muscle and most of the weight a man can carry. Import this before anything reads body.SHAPE."""
import nishoto_shape, body, head
P = body.P; S = body.SHAPE
S.update({P+'asian-male-young': .62, P+'asian-male-old': .12, P+'caucasian-male-young': .26, P+'universal-male-young-maxmuscle-averageweight': .30, P+'universal-male-young-maxmuscle-maxweight': .70, P+'universal-male-young-averagemuscle-averageweight': 0.,
  'torso/torso-muscle-pectoral-incr': 1.1, 'torso/torso-muscle-dorsi-incr': 1.3, 'torso/torso-vshape-incr': .75, 'torso/torso-scale-depth-incr': .55, 'torso/torso-scale-horiz-incr': .45, 'stomach/stomach-pregnant-incr': .42, 'stomach/stomach-tone-decr': 0., 'stomach/stomach-tone-incr': .5,
  'arms/*-upperarm-shoulder-muscle-incr': 1.35, 'arms/*-upperarm-muscle-incr': .75, 'arms/*-lowerarm-muscle-incr': 1.3, 'hands/*-hand-fingers-diameter-incr': 1.5,
  'head/head-square': .5, 'head/head-fat-decr': .1, 'chin/chin-width-incr': 1.1, 'cheek/*-cheek-volume-decr': .5, 'nose/nose-hump-incr': .2, 'nose/nose-scale-horiz-incr': .5, 'nose/nose-width3-incr': .4, 'neck/neck-scale-horiz-incr': 1.6, 'neck/neck-scale-depth-incr': 1.2, 'neck/neck-scale-vert-decr': .5})
S.pop('nose/nose-width3-decr', None)
head.K.update(jaw=.35, chin=.45, nose=.3, brow=2.1, crook=0.)
