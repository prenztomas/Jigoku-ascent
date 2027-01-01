"""Hair as big, clean locks: each is a curved wedge with a sharp ridge, so it shades in two flat tones like a drawing."""
import numpy as np
from mesh import unit, S
C, R = np.array([.052, 1.708, 0]), np.array([.106, .090, .0785])  # the skull under the hair
def on(az, el, off=0.):
    """a point on the scalp. az 0 = forehead, 90 = his right side, 180 = back; el 90 = crown"""
    a, e = np.radians(az), np.radians(el); d = np.array([np.cos(a) * np.cos(e), np.sin(e), np.sin(a) * np.cos(e)]); n = unit(d / R); return C + d * R + n * off, n
def lock(az, el, l, w, start, end, bend=1., thick=.42, seg=12, twist=0., root=-.004, wave=.055):
    """start, end: directions the hair leaves and finishes in; the strand turns from one to the other"""
    p, n = on(az, el, root); a, b = unit(np.array(start, float)), unit(np.array(end, float)); P, T = [p], []
    for i in range(seg):
        t = (i + .5) / seg; d = unit(a * (1 - t) ** bend + b * (1 - (1 - t) ** bend)); T.append(d); q = P[-1] + d * l / seg
        r = (q - C) / (R + .006); k = np.linalg.norm(r)
        if k < 1: q = C + r / k * (R + .006)  # never through the skull
        P.append(q)
    P = np.array(P); t = np.linspace(0, 1, seg + 1); T = unit(np.gradient(P, axis=0)); s = unit(np.cross(T, unit(P - C))); ph = az * .13 + el * .31  # a slow bend from side to side, growing toward the tip, so no strand is a straight spike
    P = P + (s * np.sin(t * 6.2 + ph)[:, None] + unit(P - C) * .6 * np.sin(t * 5.1 + ph * 1.7)[:, None]) * (wave * l * t ** 1.2)[:, None]
    return strip(P, w, thick, twist)
def strip(P, w, thick=.42, twist=0., tip=1.9, face=None):
    """the wedge itself, laid along the points P. A higher tip keeps it full for longer and rounds the end"""
    seg = len(P) - 1; T = unit(np.gradient(P, axis=0)); V, uv, rows = [], [], seg + 1
    for i in range(rows):
        t = i / seg; o = unit(P[i] - C) if face is None else unit(np.array(face, float)); o = unit(o - T[i] * (o @ T[i])); s = np.cross(T[i], o); ang = twist * t; s, o = s * np.cos(ang) + o * np.sin(ang), o * np.cos(ang) - s * np.sin(ang)
        h = w * (.66 + .34 * np.sin(np.pi * min(1, t * 1.35 + .12))) * (1 - t ** tip) if i < seg else 0
        V += [P[i] + s * h, P[i] + o * h * thick * 1.25 + s * h * .15, P[i] - s * h, P[i] - o * h * thick * .55]; uv += [(0, t), (.35, t), (.7, t), (1, t)]
    F = []
    for i in range(seg):
        for j in range(4): a0, b0 = i * 4 + j, i * 4 + (j + 1) % 4; F += [[a0, b0, b0 + 4], [a0, b0 + 4, a0 + 4]] if i < seg - 1 else [[a0, b0, seg * 4]]
    V = np.array(V); F = np.array(F); u, inv = np.unique(F, return_inverse=True); return V[u], inv.reshape(F.shape), np.array(uv)[u]
def locks():
    L = []; r = np.random.default_rng(7); j = lambda k: r.uniform(-k, k); B = np.array([-1, .0, 0])
    # swept-back rows, front to nape. Every row overlaps the one behind it
    for el, azs, l, w, up, fall in (
        (43, (-40, -21, -4, 14, 30), .118, .027, 2.4, .55), (60, (-60, -36, -12, 12, 36, 60), .172, .036, 1.5, .34), (44, (-76, -56, 58, 78), .160, .034, .9, .12), (82, (-120, 0, 120), .176, .038, 1.2, .30),
        (68, (112, 150, 180, -150, -112), .172, .037, .75, .12), (46, (100, 128, 155, 180, -155, -128, -100), .165, .036, .45, -.10),
        (24, (98, 122, 148, 174, -164, -140, -116, -98), .155, .033, .15, -.42), (3, (106, 130, 154, 178, -162, -138, -114, -100), .128, .029, -.1, -.85), (-17, (126, 150, 172, -170, -148, -126), .096, .024, -.4, -1.5)):
        for a in azs:
            z = np.sin(np.radians(a)); _, n = on(a, el); L.append(lock(a + j(4), el + j(3), l * (1 + j(.16)), w * (1 + j(.12)), n * .9 + B * .35 + [0, up * .5, z * .1], B * 1. + [0, fall + j(.10), z * .42 + j(.10)], bend=1.15, twist=j(.35)))
    # forelocks that break loose over the brow
    for a, el, l, w, dz, x in ((-9, 47, .118, .0200, -.26, .22), (-1, 50, .092, .0130, -.10, .34), (13, 47, .100, .0170, .24, .26), (-27, 44, .132, .0190, -.10, .10), (31, 43, .118, .0180, .10, .12), (-46, 39, .128, .0170, .03, .02), (49, 38, .118, .0165, -.02, .02), (24, 47, .078, .0100, .4, .3)):
        _, n = on(a, el); z = np.sin(np.radians(a)); L.append(lock(a, el, l, w, n + [.35, .55, z * .35], [x, -1, dz], bend=2.1, thick=.34, root=.002))
    for s in (-1, 1):  # sideburns
        for a, el, l, w in ((66, 27, .104, .0135), (80, 20, .088, .0140), (94, 14, .074, .0135)): _, n = on(s * a, el); L.append(lock(s * a, el, l, w, n * .8 + [.15, -.1, 0], [-.10, -1, s * .05], bend=1.8, thick=.36))
    return L
