"""The Ito twins and the men of the Kaimaren gang, on Agario's lean frame. Which one is being built comes in as the first argument: ito or kaimaren. Import this before anything reads body.SHAPE."""
import sys, agario_shape, body, head
P = body.P; S = body.SHAPE; WHO = next((a for a in sys.argv[1:] if a in ('ito', 'kaimaren')), 'ito')
if WHO == 'ito':  # one body for both of them: narrow, soft in the face, neither here nor there
    S.update({P+'universal-male-young-maxmuscle-averageweight': .05, P+'universal-male-young-averagemuscle-averageweight': .95, 'torso/torso-muscle-pectoral-incr': 0., 'torso/torso-muscle-dorsi-incr': 0., 'torso/torso-vshape-incr': .1, 'arms/*-upperarm-shoulder-muscle-incr': 0., 'stomach/stomach-tone-incr': .2,
      'chin/chin-width-decr': .55, 'chin/chin-bones-incr': 0., 'chin/chin-prominent-incr': .1, 'cheek/*-cheek-bones-incr': .1, 'eyes/*-eye-scale-incr': .75}); head.K.update(jaw=1.3, chin=1., nose=1.1, brow=.3)
else:  # somebody who lifts crates by day and trouble by night
    S.update({P+'universal-male-young-maxmuscle-averageweight': .9, P+'universal-male-young-averagemuscle-averageweight': .1, 'torso/torso-muscle-pectoral-incr': .7, 'torso/torso-vshape-incr': .7, 'arms/*-upperarm-shoulder-muscle-incr': .6, 'arms/*-lowerarm-muscle-incr': .7, 'hands/*-hand-fingers-diameter-incr': 1.,
      'chin/chin-width-decr': 0., 'chin/chin-width-incr': .5, 'chin/chin-prominent-incr': .6, 'chin/chin-bones-incr': .6, 'cheek/*-cheek-bones-incr': .7, 'cheek/*-cheek-volume-decr': .7, 'nose/nose-hump-incr': .3, 'nose/nose-width3-decr': .2, 'head/head-square': .3}); head.K.update(jaw=.8, chin=.7, nose=.6, brow=1.4)
