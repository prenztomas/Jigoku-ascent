"""Mikouri's body and face: a child of about ten. Straight and slight, a round face with full cheeks, a small chin and a button nose. Import this before cecilia, whose face tools it reuses."""
import numpy as np, body, cecilia_shape as cs
P = body.P
cs.SHAPE = {P+'asian-female-child': .5, P+'caucasian-female-child': .5, P+'universal-female-child-averagemuscle-averageweight': 1.,
  'head/head-round': .4, 'chin/chin-width-decr': .5, 'chin/chin-height-decr': .5, 'chin/chin-bones-decr': .7, 'cheek/*-cheek-bones-decr': .5, 'eyes/*-eye-scale-incr': .8, 'eyes/*-eye-epicanthus-out': .4,
  'nose/nose-scale-horiz-decr': .7, 'nose/nose-width3-decr': .7, 'nose/nose-hump-decr': .7, 'nose/nose-point-width-decr': .5, 'nose/nose-volume-decr': .7, 'nose/nose-base-up': .5, 'nose/nose-scale-depth-decr': .5,
  'mouth/mouth-scale-horiz-decr': .8, 'mouth/mouth-upperlip-volume-decr': .9, 'mouth/mouth-lowerlip-volume-decr': .8, 'mouth/mouth-angles-up': .6}
# how wide the face is at each height, and its outline from the side
cs.WIDE = np.array([[1.587, .0110], [1.593, .0205], [1.600, .0310], [1.610, .0425], [1.622, .0535], [1.636, .0620], [1.650, .0675], [1.666, .0708], [1.684, .0722], [1.705, .0722], [1.725, .0712], [1.750, .0690]])
cs.LINE = np.array([[1.586, .1270], [1.592, .1355], [1.600, .1408], [1.609, .1420], [1.617, .1458], [1.6235, .1450], [1.6295, .1472], [1.6365, .1458], [1.642, .1480], [1.6475, .1528], [1.6525, .1552], [1.659, .1526], [1.670, .1488], [1.684, .1462], [1.696, .1466], [1.712, .1500], [1.735, .1498], [1.750, .1460]])
SHOULDER = .168
