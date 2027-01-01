"""Nishoto's body: a heavyset policeman gone hard. Import this before anything reads body.SHAPE."""
import body, head
P = body.P
SHAPE = {P+'asian-male-young': .42, P+'asian-male-old': .28, P+'caucasian-male-young': .30, P+'universal-male-young-maxmuscle-averageweight': .52, P+'universal-male-young-maxmuscle-maxweight': .30, P+'universal-male-young-averagemuscle-averageweight': .18, P+'proportions/male-young-maxmuscle-averageweight-idealproportions': .7,
  'torso/torso-muscle-pectoral-incr': .5, 'torso/torso-muscle-dorsi-incr': .6, 'torso/torso-vshape-incr': .15, 'torso/torso-scale-depth-incr': .25, 'stomach/stomach-pregnant-incr': .52, 'stomach/stomach-tone-decr': .4, 'arms/*-upperarm-shoulder-muscle-incr': .6, 'arms/*-lowerarm-muscle-incr': .5, 'hands/*-hand-fingers-diameter-incr': 1.,
  # head: long and square, heavy jaw, deep brow, a broad nose that has been broken
  'head/head-rectangular': .35, 'head/head-square': .2, 'head/head-fat-decr': .3, 'chin/chin-prominent-incr': .35, 'chin/chin-width-incr': .75, 'chin/chin-bones-incr': .9, 'chin/chin-height-incr': .2, 'chin/chin-cleft-incr': .3,
  'cheek/*-cheek-bones-incr': .55, 'cheek/*-cheek-volume-decr': .85, 'eyebrows/eyebrows-trans-down': .6, 'eyebrows/eyebrows-trans-forward': .7,
  'eyes/*-eye-scale-incr': .35, 'eyes/*-eye-trans-out': .5, 'eyes/*-eye-corner2-down': .1, 'eyes/*-eye-epicanthus-out': .3,
  'nose/nose-scale-horiz-incr': .1, 'nose/nose-width3-decr': .15, 'nose/nose-hump-incr': .55, 'nose/nose-scale-depth-incr': .45, 'nose/nose-base-up': .35,
  'mouth/mouth-trans-up': .9, 'mouth/mouth-scale-horiz-incr': .1, 'mouth/mouth-upperlip-volume-decr': .9, 'mouth/mouth-lowerlip-volume-decr': .6, 'mouth/mouth-scale-depth-decr': .2, 'mouth/mouth-angles-down': .25, 'neck/neck-scale-horiz-incr': .75, 'neck/neck-scale-depth-incr': .5, 'neck/neck-scale-vert-decr': .3}
body.SHAPE.clear(); body.SHAPE.update(SHAPE)
body.SCALE = .1067 * 1.0305  # so his eyes sit at the height the drawn faces expect
head.K.update(jaw=.62, chin=.6, nose=.45, brow=1.8, crook=.0028)
