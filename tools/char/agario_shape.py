"""Agario's body: lean and quick, a swordsman and not a brawler. Import this before anything reads body.SHAPE."""
import body, head
P = body.P
SHAPE = {P+'asian-male-young': .5, P+'caucasian-male-young': .5, P+'universal-male-young-maxmuscle-averageweight': .5, P+'universal-male-young-averagemuscle-averageweight': .5, P+'proportions/male-young-maxmuscle-averageweight-idealproportions': 1,
  'torso/torso-muscle-pectoral-incr': .3, 'torso/torso-muscle-dorsi-incr': .3, 'torso/torso-vshape-incr': .5, 'arms/*-upperarm-shoulder-muscle-incr': .3, 'arms/*-lowerarm-muscle-incr': .3, 'stomach/stomach-tone-incr': 1, 'hands/*-hand-fingers-diameter-incr': .4,
  # head: a longer oval than Kaouma's, narrower chin, finer nose, calm level brow
  'head/head-oval': .35, 'head/head-invertedtriangular': .3, 'head/head-fat-decr': .4, 'head/head-age-decr': .35, 'chin/chin-prominent-incr': .3, 'chin/chin-bones-incr': .25, 'chin/chin-width-decr': .5, 'chin/chin-height-incr': .15,
  'cheek/*-cheek-bones-incr': .35, 'cheek/*-cheek-volume-decr': .4, 'eyebrows/eyebrows-trans-down': .25, 'eyebrows/eyebrows-trans-forward': .15,
  'eyes/*-eye-scale-incr': .6, 'eyes/*-eye-corner2-up': .3, 'eyes/*-eye-corner1-down': .15, 'eyes/*-eye-epicanthus-out': .5, 'eyes/*-eye-bag-decr': .7,
  'nose/nose-scale-horiz-decr': .7, 'nose/nose-width1-decr': .5, 'nose/nose-width3-decr': .8, 'nose/nose-greek-incr': .25, 'nose/nose-scale-depth-incr': .2, 'nose/nose-point-width-decr': .6, 'nose/nose-volume-decr': .5, 'nose/nose-base-up': .2,
  'mouth/mouth-upperlip-volume-decr': .8, 'mouth/mouth-lowerlip-volume-decr': .55, 'mouth/mouth-scale-depth-decr': .2, 'mouth/mouth-philtrum-volume-decr': .3, 'neck/neck-scale-horiz-incr': .1, 'neck/neck-scale-vert-decr': .15}
body.SHAPE.clear(); body.SHAPE.update(SHAPE)
body.SCALE = .10707  # his eyes at the height the drawn faces expect
head.K.update(jaw=1.3, chin=1.15, nose=1.05, brow=.7)
