"""The Station Master, boss of Circle 1: first look. A one-eyed spirit whose body is his face, wearing a station master's red cap and a dead engine's parts.
x = his left, y = up, z = forward, in metres before scaling. Writes station-master.bin and .json (a list of parts) for tools/boss.ts.
Needs numpy, scipy, scikit-image and bpy. Run: python station-master.py <out folder> [calm]  for the full-detail pictures,
or: python station-master.py ../../src/boss game  for the light, rigged model the game loads (station-master.ts). [calm]   (calm: the gentle conductor he becomes once he is freed)"""
import sys, json, numpy as np
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates
rng = np.random.default_rng(4); CALM = 'calm' in sys.argv; GAME = 'game' in sys.argv; lite = lambda k, f, lo: max(lo, round(k * f)) if GAME else k; NAME = 'station-master-calm' if CALM else 'station-master'
A = lambda *a: np.array(a, float)
hexc = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)]) / 255
unit = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)
# his flat colours
SKIN, COAT, LINING, RED, GOLD, IRON, BONE, SMOKE, FIRE, SPIRIT, PAPER = map(hexc, ('#6a62a8', '#23253a', '#8e1f2c', '#c8322b', '#d9a23c', '#4a4d5e', '#e9dcbc', '#cdc8e2', '#ff7a1e', '#4fe8d0', '#efe3c4'))
# how a part is shaded: 0 plain, 1 skin, 2 smoke, 3 spirit flame, 4 fire, 5 eye, 6 printed paper or dial, 7 metal, 8 bone, 9 tongue
PARTS = []
def part(name, V, F, col, kind=0, N=None, ao=None, x=None, uv=None):
    V = np.asarray(V, float); F = np.asarray(F, int)
    if N is None:
        fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, k], fn) for k in range(3)]; N = unit(N)
    n = len(V); col = np.asarray(col, float); PARTS.append(dict(name=name, V=V, F=F, N=N, c=np.repeat(col[None], n, 0) if col.ndim == 1 else col, kind=np.full(n, float(kind)), ao=np.ones(n) if ao is None else ao, x=np.ones(n) if x is None else x, uv=np.zeros((n, 2)) if uv is None else uv))
# ---- building blocks
def curve(P, n=24):
    """smooth path through the points"""
    P = np.asarray(P, float); m = len(P) - 1; Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); t = np.linspace(0, m, n); i = np.minimum(t.astype(int), m - 1); u = (t - i)[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
    return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3)
def tube(P, r, k=12, flat=1., up=None, power=2.):
    """a round (or flattened, or squarish) sweep with closed ends; r is one radius per point"""
    k = lite(k, .62, 5); P = np.asarray(P, float); r = np.broadcast_to(np.asarray(r, float), (len(P),)).copy(); T = unit(np.gradient(P, axis=0)); u = unit(np.cross(T[0], A(0, 0, 1) if up is None else np.asarray(up, float)) + 1e-9); U = []
    for t in T: u = unit(u - t * (u @ t)); U.append(u)
    U = np.array(U); W = np.cross(T, U); a = np.linspace(0, 2 * np.pi, k, endpoint=False); s = lambda v: np.sign(v) * np.abs(v) ** (2 / power); f = np.broadcast_to(np.asarray(flat, float), (len(P),))
    V = P[:, None] + r[:, None, None] * (s(np.cos(a))[None, :, None] * U[:, None] + (f[:, None] * s(np.sin(a))[None])[..., None] * W[:, None]); V = V.reshape(-1, 3); F = []
    for i in range(len(P) - 1):
        for j in range(k): p, q = i * k + j, i * k + (j + 1) % k; F += [[p, q, q + k], [p, q + k, p + k]]
    n = len(V); V = np.vstack([V, P[0], P[-1]]); e = (len(P) - 1) * k
    for j in range(k): F += [[n, (j + 1) % k, j], [n + 1, e + j, e + (j + 1) % k]]
    return V, np.array(F)
def lathe(prof, k=36, bevel=.012, sx=1., sz=1.):
    """turned shape from (radius, height) points, each corner softened so it takes a clean ink line"""
    k = lite(k, .5, 8); p = [np.array(q, float) for q in prof]; R = [p[0]]
    for a, b, c in zip(p, p[1:], p[2:]): la, lc = np.linalg.norm(a - b), np.linalg.norm(c - b); h = min(bevel, la * .4, lc * .4); R += [b + (a - b) / la * h, b + (c - b) / lc * h]
    R = np.array(R + [p[-1]]); a = np.linspace(0, 2 * np.pi, k, endpoint=False); V = np.stack([R[:, :1] * np.sin(a) * sx, np.repeat(R[:, 1:], k, 1), R[:, :1] * np.cos(a) * sz], -1).reshape(-1, 3); F = []
    for i in range(len(R) - 1):
        for j in range(k): s, t = i * k + j, i * k + (j + 1) % k; F += [[s, t, t + k], [s, t + k, s + k]]
    return V, np.array(F)
def basis(y, z=(0, 0, 1)):
    """columns x, y, z of a frame whose y axis is given"""
    y = unit(np.asarray(y, float)); x = unit(np.cross(y, z)); return np.stack([x, y, np.cross(x, y)], 1)
put = lambda V, o, M=np.eye(3), s=1.: np.asarray(V) * s @ np.asarray(M).T + np.asarray(o, float)
def rot(axis, a):
    x, y, z = unit(np.asarray(axis, float)); K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def ball(o, r, k=20):
    k = lite(k, .58, 6); t = np.linspace(-np.pi / 2, np.pi / 2, k // 2 + 1); V, F = lathe([(max(np.cos(a), 1e-4), np.sin(a)) for a in t], k, 0); return V * np.asarray(r, float) + np.asarray(o, float), F
def rivets(pts, r=.035, name='rivets', col=GOLD):
    for p in pts: V, F = ball(p, r, 8); part(name, V, F, col, 7)
# ---- distance fields, for anything that has to look grown and not built
def sm(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
cut = lambda a, b, k: -sm(-a, b, k)
def ell(p, o, r): r = np.asarray(r, float); q = (p - np.asarray(o, float)) / r; l = np.linalg.norm(q, axis=-1); return (l - 1) * l / (np.linalg.norm(q / r, axis=-1) + 1e-6)
def cap(p, a, b, ra, rb): a, b = np.asarray(a, float), np.asarray(b, float); h = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); return np.linalg.norm(p - a - h[..., None] * (b - a), axis=-1) - (ra + (rb - ra) * h)
def mesh(f, lo, hi, step, share):
    """surface of a distance field, reduced in Blender, with exact normals and creases read back from the field"""
    import bpy
    ax = [np.arange(l, h, step) for l, h in zip(lo, hi)]; D = np.stack([f(np.stack(np.meshgrid([x], ax[1], ax[2], indexing='ij'), -1))[0] for x in ax[0]]); V, F, _, _ = marching_cubes(D, 0, spacing=(step,) * 3); V += np.asarray(lo); F = F[:, ::-1]
    m = bpy.data.meshes.new('m'); m.from_pydata(V.tolist(), [], F.tolist()); o = bpy.data.objects.new('m', m); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; d = o.modifiers.new('d', 'DECIMATE'); d.ratio = share; d.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    V = np.array([v.co[:] for v in o.data.vertices]); F = np.array([p.vertices[:] for p in o.data.polygons]); bpy.data.objects.remove(o); h = step * .6; N = unit(np.stack([f(V + h * e) - f(V - h * e) for e in np.eye(3)], -1))
    if np.einsum('ij,ij->i', np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), N[F[:, 0]]).mean() < 0: F = F[:, ::-1]
    return V, F, N, np.clip(np.mean([f(V + N * t) / t for t in (.05, .11, .2)], 0), 0, 1)
# ---- the body, which is also the face
EYE, ER = A(0, 3.02, .74), .60
mid = lambda x: 1.93 + .30 * x ** 2 - .05 * x; gape = lambda x: (.10 if CALM else .47) * np.sqrt(np.clip(1 - (x / 1.12) ** 2, 1e-4, 1))
def grin(p): return (np.abs(p[..., 1] - mid(p[..., 0])) - gape(p[..., 0])) * .85
def hide(p):
    q = p.copy(); q[..., 0] = np.abs(q[..., 0]); d = ell(p, (0, 2.8, -.05), (1.28, 1.34, 1.08)); d = sm(d, ell(p, (0, 1.88, .22), (1.27, .76, 1.03)), .4); d = sm(d, ell(p, (0, .95, 0), (.95, .9, .85)), .4)
    d = sm(d, ell(q, (.92, 2.50, .62), (.36, .30, .34)), .16)  # cheeks pushed up by the grin
    return d
def body(p):
    q = p.copy(); q[..., 0] = np.abs(q[..., 0]); d = hide(p); g = grin(p); d = sm(d, np.sqrt(np.maximum(g - .05, 0) ** 2 + d ** 2) - .10, .07)  # lips
    d = sm(d, cap(q, (0, 3.72, .92), (.86, 3.52, .62), .13, .10) if CALM else cap(q, (0, 3.40, 1.08), (.92, 3.80, .55), .20, .17), .12)  # one heavy brow, low in the middle
    for i, a in enumerate((.12,)): d = cut(d, cap(q, (.05 + a, 2.44 - .05 * i, 1.16 - .06 * i), (.55 + a * .9, 2.66 - .02 * i, .98 - .08 * i),   .03, .045), .06)  # a bag under the eye
    d = cut(d, np.linalg.norm(p - EYE, axis=-1) - ER - .015, .05); l = np.linalg.norm(p - EYE, axis=-1)
    d = sm(d, np.maximum(np.abs(l - ER - .05) - .05, (EYE[1] + (.34 - .30 * q[..., 0] ** 2 if CALM else .13 + .42 * q[..., 0] ** 1.2)) - p[..., 1]), .05); d = sm(d, np.maximum(np.abs(l - ER - .04) - .045, p[..., 1] - (EYE[1] - .36 + .25 * q[..., 0] ** 2)), .05)  # lids
    return cut(d, np.maximum(np.maximum(g, -.35 - p[..., 2]), np.minimum(hide(p) + .14, .34 - p[..., 2])), .05)
def front(x, y):
    """how far forward the hide is at a point of the face"""
    z = np.linspace(2, 0, 400); P = np.stack([np.full_like(z, x), np.full_like(z, y), z], -1); return z[np.argmax(hide(P) < 0)]
V, F, N, ao = mesh(body, (-1.6, .1, -1.4), (1.6, 4.4, 1.6), .028, .064 if GAME else .22); part('body', V, F, SKIN, 1, N, ao, x=np.clip(hide(V) * 5 + .5, 0, 1))
V, F = ball((0, 0, 0), ER, 28 if GAME else 48); V = V @ rot((1, 0, 0), np.pi / 2).T; part('eye', V + EYE, F, hexc('#ffe9a0'), 5, N=unit(V))
if GAME:  # an eyelid that can close
    n, m = 14, 7; g, H = np.meshgrid(np.linspace(0, 2 * np.pi, n), np.linspace(1e-3, np.radians(62), m), indexing='ij'); V = np.stack([np.sin(H) * np.cos(g), np.sin(H) * np.sin(g), np.cos(H)], -1).reshape(-1, 3); part('lid', V * (ER + .03) + EYE, [f for i in range(n - 1) for j in range(m - 1) for f in ([i * m + j, i * m + j + 1, (i + 1) * m + j + 1], [i * m + j, (i + 1) * m + j + 1, (i + 1) * m + j])], SKIN, 1, N=V); part('lidB', V * (ER + .022) + EYE, [f for i in range(n - 1) for j in range(m - 1) for f in ([i * m + j, i * m + j + 1, (i + 1) * m + j + 1], [i * m + j, (i + 1) * m + j + 1, (i + 1) * m + j])], SKIN, 1, N=V)
# headlamp: a brass ring bolted round the eye, behind the lids
a = np.linspace(0, 2 * np.pi, 61)[:-1]
def ring(o, R, r, M=np.eye(3), k=10, sy=1., n=60):
    n, k = lite(n, .5, 8), lite(k, .6, 5); t = np.linspace(0, 2 * np.pi, n, endpoint=False); a = np.linspace(0, 2 * np.pi, k, endpoint=False); P = np.stack([(R + r * np.cos(a)[None] ) * np.cos(t)[:, None], (R + r * np.cos(a)[None]) * np.sin(t)[:, None] * sy, r * np.sin(a)[None].repeat(n, 0)], -1).reshape(-1, 3); F = []
    for i in range(n):
        for j in range(k): p, q, s, u = i * k + j, i * k + (j + 1) % k, ((i + 1) % n) * k + (j + 1) % k, ((i + 1) % n) * k + j; F += [[p, s, q], [p, u, s]]
    return put(P, o, M), np.array(F)
V, F = ring(EYE + A(0, -.01, .20), .69, .075); part('lamp-ring', V, F, GOLD, 7); rivets([EYE + A(.69 * np.cos(t), .69 * np.sin(t) - .01, .275) for t in np.linspace(0, 2 * np.pi, 12, endpoint=False) + .2], .034, col=IRON)
# teeth and tusks
def tooth(x, side, w, h, lean=0.):
    h *= .42 if CALM else 1.18; y = mid(x) + side * gape(x); z = front(x, y) - .06; d = A(lean, -side, .02); P = np.array([A(x, y, z) + d * t * h for t in (-.25, 0, .4, .75, 1)]); V, F = tube(curve(P, 9), np.interp(np.linspace(0, 1, 9), [0, .3, .8, 1], [w, w, w * .72, w * .22]), 10, .7, power=2.8); part('teeth', V, F, BONE, 8)
for x, w, h in ((-.86, .085, .17), (-.67, .10, .26), (-.45, .115, .22), (-.21, .12, .30), (.04, .125, .23), (.29, .12, .31), (.52, .105, .21), (.72, .095, .27), (.89, .08, .16)): tooth(x, 1, w, h, rng.uniform(-.12, .12))
for x, w, h in ((-.58, .10, .19), (.10, .115, .20), (.34, .11, .25), (.57, .10, .18)): tooth(x, -1, w, h, rng.uniform(-.12, .12))
for s, L in ((-1, .62), (1, .55)) if CALM else ((-1, 1.), (1, .84)):
    x = .82 * s; y = mid(x) - gape(x) * .8; z = front(x, y); V, F = tube(curve([(x, y - .12, z - .14), (x + .05 * s, y + .06, z + .12), (x + .17 * s, y + .36 * L, z + .20), (x + .13 * s, y + .74 * L, z + .10)], 16), np.interp(np.linspace(0, 1, 16), [0, .3, .7, 1], [.13, .14, .09, .012]), 14); part('tusk', V, F, BONE, 8); V, F = ring((x + .045 * s, y + .10, z + .13), .135, .032, basis(A(.0, .3, -1), (.3 * s, 1, .3)), 8, n=24); part('tusk-band', V, F, GOLD, 7)
# tongue, lolling over the lip
x = -.24; zf = front(x, 1.5)
if not CALM: V, F = tube(curve([(x + .1, 1.75, .1), (x + .03, 1.66, .7), (x, 1.60, zf + .06), (x - .04, 1.36, zf + .17), (x - .02, 1.05, zf + .13), (x + .07, .84, zf + .22)], 28), np.interp(np.linspace(0, 1, 28), [0, .5, .85, 1], [.24, .23, .17, .02]), 16, .32, up=(0, 1, 0)); part('tongue', V, F, hexc('#d8344a'), 9)
def flame(o, h, w, lean, col, kind, n=16, name='flame', turn=0.):
    P = curve([o, o + A(lean * .15, h * .35, 0), o + A(-lean * .25, h * .7, 0), o + A(lean, h, 0)], n); t = np.linspace(0, 1, n); V, F = tube(P, w * np.maximum(np.sin(np.pi * np.clip(t * .8 + .2, 0, 1)) ** .8 * (1 - t ** 3), .01), 12, .7); part(name, V, F, col, kind)
for x, h in () if CALM else ((-.72, .34), (-.47, .5), (-.12, .42), (.16, .56), (.45, .46), (.7, .36)): flame(A(x, mid(x) - gape(x) * .95, .45), h, .17, rng.uniform(-.1, .1), FIRE, 4, n=8 if GAME else 16, name='furnace')
# ---- horns, cap, smokestack
for s in (-1, 1):
    n = 30; t = np.linspace(0, 1, n); V, F = tube(curve([(.72 * s, 3.62, .30), (1.12 * s, 3.80, .42), (1.55 * s, 4.18, .50), (1.52 * s, 4.78, .42)], n), np.interp(t, [0, .5, 1], [.20, .145, .012]) * (1 + .07 * (np.arange(n) % 4 == 0) * (t < .7)), 14); part('horn', V, F, BONE, 8)
TILT = rot((0, 0, 1), -.07) @ rot((1, 0, 0), .13); CO = A(0, 3.93, .02); on = lambda V: put(V, CO, TILT)
V, F = lathe([(.80, -.10), (.98, -.10), (.99, .20), (.80, .20)], 48, .02, 1., .95); part('cap-band', on(V), F, COAT)
for y in (-.055, .155): V, F = lathe([(.97, y - .028), (1.015, y - .028), (1.015, y + .028), (.97, y + .028)], 48, .008, 1., .95); part('cap-gold', on(V), F, GOLD, 7)
V, F = lathe([(.97, .19), (1.10, .26), (1.30, .44), (1.33, .52), (1.25, .60), (.9, .67), (.5, .68), (.001, .67)], 48, .03, 1., .95); th = np.arctan2(V[:, 0], V[:, 2]); V[:, 1] += (.10 * np.cos(th) + .022 * np.sin(5 * th)) * np.hypot(V[:, 0], V[:, 2]) * (V[:, 1] > .3); part('cap-crown', on(V), F, RED)
n, m = (24, 5) if GAME else (40, 9); T, R = np.meshgrid(np.linspace(-1.12, 1.12, n), np.linspace(0, 1, m), indexing='ij'); r = .95 + .72 * R * np.sqrt(np.clip(1 - (T / 1.13) ** 2, 0, 1)); U = np.stack([np.sin(T) * r, -.05 - .20 * R ** 1.4 * np.cos(T), np.cos(T) * r * .98], -1).reshape(-1, 3); F = np.array([f for i in range(n - 1) for j in range(m - 1) for f in ([i * m + j, i * m + j + 1, (i + 1) * m + j + 1], [i * m + j, (i + 1) * m + j + 1, (i + 1) * m + j])])
def sheet(name, V, F, th, c1, c2=None, k1=0, k2=0, x=None):
    """cloth or plate with real thickness; c2 is the lining"""
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, k], fn) for k in range(3)]; N = unit(N); part(name, V, F, c1, k1, N=N, x=x); part(name + '-in', V - N * th, F[:, ::-1], c1 if c2 is None else c2, k2, N=-N, x=x)
    d = {(a, b) for f in F.tolist() for a, b in zip(f, f[1:] + f[:1])}; e = np.array([q for q in d if (q[1], q[0]) not in d]); k = len(e); W = np.vstack([V[e[:, 0]], V[e[:, 1]], (V - N * th)[e[:, 0]], (V - N * th)[e[:, 1]]]); i = np.arange(k); part(name + '-edge', W, np.vstack([np.c_[i + k, i, i + 2 * k], np.c_[i + k, i + 2 * k, i + 3 * k]]), c1, k1)
sheet('visor', on(U), F, .04, hexc('#15161f'), k1=7)
# badge: a small engine skull with crossed keys, seen as a wheel from afar
V, F = lathe([(.001, .05), (.10, .055), (.17, .03), (.18, 0)], 24); B = basis((0, .28, 1), (0, 1, 0)); part('badge', on(put(V, (0, .37, 1.18), B)), F, GOLD, 7)
for t in np.linspace(0, 2 * np.pi, 8, endpoint=False): V, F = ball((.225 * np.cos(t), .37 + .225 * np.sin(t), 1.175 - .06 * np.sin(t)), .05, 10); part('badge', on(V), F, GOLD, 7)
for s in (-1, 1): V, F = ball((.06 * s, .385, 1.235), (.036, .05, .02), 10); part('badge-eyes', on(V), F, hexc('#15161f'))
V, F = ball((0, .30, 1.24), (.018, .025, .02), 8); part('badge-eyes', on(V), F, hexc('#15161f'))
ST = rot((0, 0, 1), -.16) @ rot((1, 0, 0), -.06); so = A(.24, 4.41, -.18); st = lambda V: put(V, so, ST)
V, F = lathe([(.30, 0), (.29, .62), (.33, .74), (.52, 1.02), (.54, 1.13), (.47, 1.13), (.27, .80), (.001, .78)], 36, .02); part('stack', st(V), F, IRON, 7)
for y, r in ((.30, .315), (.70, .335), (1.08, .555)): V, F = lathe([(r - .05, y - .045), (r, y - .045), (r, y + .045), (r - .05, y + .045)], 36, .012); part('stack-band', st(V), F, GOLD, 7)
for i in range(9):  # the cap is torn open where the stack came through
    t = i / 9 * 2 * np.pi + .2; d = A(np.cos(t), 0, np.sin(t)); s = np.cross(d, (0, 1, 0)); h = rng.uniform(.18, .32); V = np.array([d * .30 + s * .13, d * .30 - s * .13, d * .46 + s * .09 + A(0, h * .5, 0), d * .46 - s * .07 + A(0, h * .5, 0), d * .66 + A(0, h * .62, 0)]); sheet('cap-tear', st(V + A(0, .06, 0)), np.array([[0, 2, 1], [1, 2, 3], [3, 2, 4]]), .02, RED, LINING)
V, F = lathe([(.05, 0), (.05, .16), (.085, .18), (.085, .42), (.04, .5), (.001, .5)], 16); part('whistle', on(put(V, (-.55, .58, .25), rot((0, 0, 1), .22))), F, GOLD, 7)
# ---- halo: a dead engine's driving wheel, burning with spirit fire
HO, HR = A(0, 3.05, -1.42), 2.25
def turned(prof, k=72): V, F = lathe(prof, k, .02); return put(V @ rot((1, 0, 0), np.pi / 2).T, HO), F
V, F = turned([(HR - .22, -.10), (HR - .02, -.10), (HR, -.13), (HR + .12, -.13), (HR + .12, .10), (HR - .22, .10), (HR - .22, -.10)]); part('wheel-rim', V, F, IRON, 7)
V, F = turned([(.001, .20), (.30, .20), (.36, .10), (.36, -.1)], 36); part('wheel-hub', V, F, GOLD, 7)
for i in range(14): t = i / 14 * 2 * np.pi; d = A(np.cos(t), np.sin(t), 0); V, F = tube([HO + d * r for r in (.3, .8, 1.5, HR - .18)], [.10, .075, .065, .095], 10, .7); part('spoke', V, F, RED)
for i in range(26):  # flames lean the way the wheel turns
    t = i / 26 * 2 * np.pi + .05; d, e = A(np.cos(t), np.sin(t), 0), A(np.sin(t), -np.cos(t), 0); h = (.62 if i % 2 else .36) * rng.uniform(.85, 1.2); b = HO + d * (HR + .06); P = curve([b, b + d * h * .4 + e * .05, b + d * h * .72 + e * .22 * h, b + d * h + e * .62 * h], 8 if GAME else 14); q = np.linspace(0, 1, 8 if GAME else 14); V, F = tube(P, .17 * (h / .5) ** .5 * np.interp(q, [0, .25, .7, 1], [.7, 1, .5, .03]), 10, .6, up=(0, 0, 1)); part('wheel-fire', V, F, SPIRIT, 3, x=np.clip((np.linalg.norm(V - HO, axis=1) - HR) / 1., 0, 1))
# ---- the coat, worn open like a haori
n, m = (56, 15) if GAME else (110, 34); g, H = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing='ij'); op = .92 - .20 * H; t = op + (2 * np.pi - 2 * op) * g; sd = np.sin(np.pi * g) ** .5; fold = (np.sin(t * 13 + 1.5 * np.sin(t * 3)) * .075 + np.sin(t * 29) * .018) * H ** 1.1
rx = np.interp(H, [0, .12, .45, 1], [1.22, 1.52, 1.66, 2.02]) + fold; rz = np.interp(H, [0, .12, .45, 1], [1.02, 1.16, 1.30, 1.62]) + fold; rag = .30 * np.abs(((g * 17) % 1) - .5) + .24 * np.abs(((g * 7.3 + .3) % 1) - .5); y = 3.74 - H * (2.95 - rag * 1.6 * H ** 6) - .18 * np.abs(np.sin(t)) * (1 - H)
V = np.stack([np.sin(t) * rx, y, np.cos(t) * rz], -1).reshape(-1, 3); F = np.array([f for i in range(n - 1) for j in range(m - 1) for f in ([i * m + j, i * m + j + 1, (i + 1) * m + j + 1], [i * m + j, (i + 1) * m + j + 1, (i + 1) * m + j])]); sheet('coat', V, F, .035, COAT, LINING)
E0, E1 = V.reshape(n, m, 3)[1], V.reshape(n, m, 3)[-2]
for E in (E0, E1):  # gold piping and brass buttons down both edges
    V, F = tube(E[:-1], .035, 8); part('piping', V, F, GOLD, 7); s = np.sign(E[4, 0])
    for j in (range(2, 13, 2) if GAME else range(5, 28, 4)): V, F = ball(E[j] + A(.17 * s, 0, -.02) + unit(E[j] * A(1, 0, 1)) * .045, (.085, .085, .085), 14); part('button', V, F, GOLD, 7)
n, m = (32, 4) if GAME else (60, 7); g, H = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing='ij'); t = .95 + (2 * np.pi - 1.9) * g; r = 1 + .30 * H; pk = np.exp(-((g - .02) / .05) ** 2) + np.exp(-((g - .98) / .05) ** 2); V = np.stack([np.sin(t) * 1.20 * r, 3.62 + H * (.52 + .22 * pk) - .18 * np.abs(np.sin(t)), np.cos(t) * 1.0 * r], -1).reshape(-1, 3); F = np.array([f for i in range(n - 1) for j in range(m - 1) for f in ([i * m + j, (i + 1) * m + j + 1, i * m + j + 1], [i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1])]); sheet('collar', V, F[:, ::-1], .04, COAT, LINING)
# ---- arms: sleeve, piston, wheel joint, banded forearm
def along(a, b, prof, **k): a, b = np.asarray(a, float), np.asarray(b, float); V, F = lathe(prof, **k); return put(V, a, basis(b - a)), F
def arm(sh, el, wr):
    sh, el, wr = A(*sh), A(*el), A(*wr); L = np.linalg.norm(el - sh); s = np.sign(sh[0])
    V, F = ball(sh + A(-.02 * s, .10, 0), (.56, .44, .54), 28); part('shoulder', V, F, IRON, 7); V, F = ring(sh + A(-.02 * s, .02, 0), .555, .05, basis((0, 0, 1), (0, 1, 0)) , 8); part('shoulder-band', V, F, GOLD, 7)
    rivets([sh + A(-.02 * s + .47 * np.sin(q), .36, .45 * np.cos(q)) * 1. for q in np.linspace(0, 2 * np.pi, 10, endpoint=False)], .035)
    V, F = along(sh, el, [(.38, 0), (.40, .28 * L), (.48, .50 * L), (.44, .505 * L), (.30, .42 * L)], k=28); q = np.arctan2(V[:, 0], V[:, 2]); part('sleeve', V, F, COAT); V, F = along(sh, el, [(.40, .44 * L), (.475, .44 * L), (.495, .50 * L), (.44, .50 * L)], k=28); part('sleeve-gold', V, F, GOLD, 7)
    V, F = along(sh, el, [(.001, .30 * L), (.27, .30 * L), (.27, .70 * L), (.31, .70 * L), (.31, .77 * L), (.15, .77 * L), (.13, L), (.001, L)], k=24); part('piston', V, F, GOLD, 7)
    d = unit(np.cross(el - sh, wr - el)); V, F = lathe([(.001, -.24), (.33, -.24), (.33, .24), (.001, .24)], 28, .03); part('elbow', put(V, el, basis(d, (0, 0, 1) if abs(d[2]) < .9 else (0, 1, 0))), F, IRON, 7); V, F = lathe([(.001, -.29), (.15, -.29), (.15, .29), (.001, .29)], 20, .02); part('elbow-pin', put(V, el, basis(d, (0, 0, 1) if abs(d[2]) < .9 else (0, 1, 0))), F, GOLD, 7)
    L = np.linalg.norm(wr - el); V, F = along(el, wr, [(.14, 0), (.16, .16 * L), (.27, .22 * L), (.33, .82 * L), (.36, .84 * L), (.36, .97 * L), (.12, .97 * L)], k=28); part('forearm', V, F, IRON, 7)
    for u in (.30, .55, .84, .96): r = np.interp(u, [.22, .82, .84, 1], [.29, .345, .375, .375]); V, F = along(el, wr, [(r - .05, u * L - .03), (r, u * L - .03), (r, u * L + .03), (r - .05, u * L + .03)], k=28); part('forearm-band', V, F, GOLD, 7)
    f = basis(wr - el); o = f[:, 2] * .30; V, F = tube([sh * .45 + el * .55 + o * 1.2, el * .5 + wr * .5 + o * 1.35], .05, 8); part('rod', V, F, RED, 7)
KNUCKLE = {}  # the axis the fingers of each hand bend round
def hand(o, M, curl, spread=.16, size=1., thumb=.7):
    """bare bones: fingers along the frame's y, palm facing its z. curl is one bend per joint, for each finger"""
    def bone(a, b, r, tip=False): t = np.linspace(0, 1, 9); V, F = tube(a + (b - a) * t[:, None], r * (np.interp(t, [0, .4, 1], [1., .55, .03]) if tip else np.array([.55, 1.05, 1.0, .66, .58, .66, 1.0, 1.05, .55])), 10); part('hand', put(V, o, M, size), F, BONE, 8); PARTS[-1]['f'] = fid
    fid = None
    for i in range(4):
        x = (i - 1.5) * .125; sp = (i - 1.5) * -spread; base = A(x, .36, 0); bone(A(x * .6, .0, -.01), base, .062); R = rot((0, 0, 1), sp); p, ang = base, 0.
        for j, l in enumerate((.32, .25, .30)): fid = (i, min(j, 1), put(p, o, M, size)); ang += curl[i][j]; q = p + R @ (A(0, np.cos(ang), np.sin(ang)) * l * (1.08 if i in (1, 2) else .95)); bone(p, q, (.066, .058, .06)[j], j == 2); p = q
    fid = None; p, ang = A(-.17, .08, .04), 0.; bone(A(-.05, -.02, 0), p, .065)
    for j, l in enumerate((.24, .26)): ang += thumb * (.6 if j else .4); q = p + A(-np.cos(ang) * .55, .62, np.sin(ang) * 1.1) * l; bone(p, q, .06, j == 1); p = q
    KNUCKLE[o[0] > 0] = np.asarray(M)[:, 0]; V, F = ball((0, .0, 0), (.17, .13, .12), 14); part('hand', put(V, o, M, size), F, BONE, 8)
S = 1.38
wl, wr = A(2.72, 3.62, 1.02), A(-2.42, 1.88, 1.18)
arm((1.52, 3.12, .05), (2.28, 2.50, .10), wl); arm((-1.52, 3.12, .05), (-2.42, 2.42, .0), wr)
# left hand holds the lantern up by its ring
M = np.stack([unit(A(-.35, .05, .93)), A(0, 0, 0), A(0, 0, 0)], 1); y = unit(A(.30, .93, .20)); x_ = unit(np.cross(y, A(.55, -.45, .8))); M = np.stack([x_, y, np.cross(x_, y)], 1); hand(wl + y * .08, M, [(.75, 1.15, .9), (.85, 1.2, .9), (.75, 1.1, .9), (.55, .9, .8)], .12, S)
LT = wl + y * .62 + M[:, 2] * .42 + A(0, -.80, 0); lp = lambda V: put(V, LT, rot((0, 0, 1), .10), 1.25)
V, F = ring((0, .52, 0), .19, .026, k=8, n=28); part('lantern-ring', lp(V), F, IRON, 7)
V, F = lathe([(.001, .36), (.05, .36), (.09, .27), (.23, .20), (.27, .13), (.20, .13)], 24); part('lantern-top', lp(V), F, GOLD, 7); V, F = lathe([(.20, -.32), (.27, -.32), (.29, -.42), (.20, -.47), (.001, -.47)], 24); part('lantern-foot', lp(V), F, GOLD, 7)
for i in range(6): t = i / 6 * 2 * np.pi + .5; d = A(np.cos(t), 0, np.sin(t)) * .25; V, F = tube([d + A(0, -.34, 0), d * 1.12 + A(0, -.1, 0), d + A(0, .15, 0)], .02, 6); part('lantern-bar', lp(V), F, IRON, 7)
def soul(o, s, face, lean=.25, name='soul'):
    """hitodama: a ball of spirit fire with a tail, and a hollow little face"""
    n = 14 if GAME else 24; t = np.linspace(0, 1, n); P = curve([(0, -.5, 0), (0, -.1, 0), (lean * .5, .55, 0), (-lean * .5, 1.05, 0), (lean, 1.55, 0)], n); V, F = tube(P, np.interp(t, [0, .06, .16, .28, .42, .65, 1], [.06, .30, .47, .50, .36, .17, .01]), 18); part(name, put(V, o, basis((0, 1, 0), unit(face)), s), F, SPIRIT, 3, x=np.clip(V[:, 1] / 3, 0, 1)); M = basis((0, 1, 0), unit(face)); q = M.T @ unit(A(*face)); M = M if q[2] > 0 else M * A(-1, 1, -1)
    for x in (-1, 1): V, F = ball((.17 * x, .02, .455), (.075, .12, .05), 12); part('soul-face', put(V, o, M, s), F, hexc('#0b2a33'))
    V, F = ball((0, -.24, .44), (.07, .11, .05), 12); part('soul-face', put(V, o, M, s), F, hexc('#0b2a33'))
soul(lp(A(0, -.12, 0)), .33, (-.1, 0, 1), .1)
# ---- right hand: the giant ticket punch
ay = unit(A(-.30, .92, .26)); fx = unit(np.cross(ay, A(-.25, 0, 1))); PM = np.stack([fx, ay, np.cross(fx, ay)], 1); PO = wr + A(.0, .30, .42); tp = lambda V: put(V, PO, PM, 1.18)
for s in (-1, 1): V, F = tube(curve([(.05 * -s, 1.02, 0), (.10 * s, .70, 0), (.23 * s, .30, 0), (.17 * s, -.25, 0), (.24 * s, -.72, 0)], 26), np.interp(np.linspace(0, 1, 26), [0, .3, .9, 1], [.12, .10, .085, .10]), 12, power=3); part('punch-handle', tp(V), F, RED if s > 0 else IRON, 7)
V, F = lathe([(.001, -.15), (.17, -.15), (.17, .15), (.001, .15)], 24, .02); part('punch-pin', tp(V @ rot((1, 0, 0), np.pi / 2).T + A(0, .92, 0)), F, GOLD, 7)
def slab(P, r, fl, col, nm): V, F = tube(curve(P, 18), r, 16, fl, up=(0, 0, 1), power=4.5); part(nm, tp(V), F, col, 7)
q = np.linspace(0, 1, 18); slab([(-.05, .90, 0), (-.30, 1.15, 0), (-.33, 1.55, 0), (-.20, 2.02, 0)], np.interp(q, [0, .3, .8, 1], [.12, .17, .20, .13]), 1.25, IRON, 'punch-jawA'); slab([(.05, .90, 0), (.36, 1.18, 0), (.40, 1.60, 0), (.22, 2.10, 0)], np.interp(q, [0, .3, .8, 1], [.12, .20, .22, .10]), 1.25, IRON, 'punch-jawB')
for y in (1.30, 1.50, 1.70, 1.88): V, F = tube([(.26, y, 0), (.13, y, 0), (.03, y + .02, 0)], [.085, .07, .006], 8); part('punch-teethB', tp(V), F, BONE, 8)
for y in (1.40, 1.60, 1.79): V, F = tube([(-.22, y, 0), (-.10, y, 0), (-.01, y + .02, 0)], [.085, .07, .006], 8); part('punch-teethA', tp(V), F, BONE, 8)
V, F = lathe([(.001, -.27), (.10, -.27), (.10, .27), (.001, .27)], 18, .015); part('punch-eyeB', tp(V @ rot((1, 0, 0), np.pi / 2).T + A(.36, 1.42, 0)), F, GOLD, 7)
hy = PM[:, 0]; hz = PM[:, 2]; hx = np.cross(hy, -hz); hand(PO - PM[:, 0] * .34 * 1.18 + PM[:, 2] * .26 - PM[:, 1] * .12, np.stack([hx, hy, -hz], 1), [(.25, 1.45, 1.35)] * 4, .02, S, .9)
# ---- waist rope, papers, pocket watch
RX, RZ, RY = 1.13, 1.10, 1.23; T = np.linspace(0, 2 * np.pi, 103 if GAME else 241); base = np.stack([np.sin(T) * RX, RY - .05 * np.cos(T), np.cos(T) * RZ + .02], -1); rad = unit(base * A(1, 0, 1))
for k in range(3): q = T * 17 + k * 2 * np.pi / 3; V, F = tube(base + rad * (.085 * np.cos(q))[:, None] + A(0, 1, 0) * (.085 * np.sin(q))[:, None], .092, 8); part('rope', V, F, hexc('#d8bf86'), 8)
def paper(o, w, h, face, sway, cell, name='ticket'):
    """printed slip; cell picks the drawing: 0 one-way ticket, 1 talisman, 2 dial"""
    n, m = 4, 12; u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing='ij'); P = np.stack([(u - .5) * w + sway * v ** 2 * .4, -v * h, .06 * np.sin(v * 4 + sway * 9) * v + .02], -1).reshape(-1, 3); M = basis((0, 1, 0), unit(A(*face))); M = M if (M.T @ unit(A(*face)))[2] > 0 else M * A(-1, 1, -1); F = np.array([f for i in range(n - 1) for j in range(m - 1) for f in ([i * m + j, i * m + j + 1, (i + 1) * m + j + 1], [i * m + j, (i + 1) * m + j + 1, (i + 1) * m + j])]); part(name, put(P, o, M), F, PAPER, 6, uv=np.stack([(u + cell) / 3, 1 - v], -1).reshape(-1, 2))
for t, cell, h, sw in ((-.62, 1, .74, -.3), (-.95, 0, .62, -.5), (.32, 1, .70, .15), (.98, 0, .66, .5), (1.35, 1, .74, .6), (-1.35, 0, .6, -.6)): paper(A(np.sin(t) * (RX + .17), RY - .06, np.cos(t) * (RZ + .17)), .30, h, (np.sin(t), 0, np.cos(t)), sw, cell)
z = front(1.0, 3.0); paper(A(.80, 2.98, 1.02), .26, .62, (.55, .1, .8), .15, 1); paper(tp(A(-.2, 2.02, .1)), .30, 1.0, (-.2, 0, 1), -.9, 0)
wo = A(.64, .78, 1.26); V, F = lathe([(.001, -.07), (.25, -.07), (.29, -.03), (.29, .05), (.25, .08), (.24, .055)], 32, .012); Q = basis((.35, .12, .95), (0, 1, 0)); part('watch', put(V, wo, Q), F, GOLD, 7)
w = Q[:, 1]; ux = unit(np.cross((0, 1, 0), w)); uy = np.cross(w, ux); t = np.linspace(0, 2 * np.pi, 33)[:-1]; D = wo + w * .06 + (np.cos(t)[:, None] * ux + np.sin(t)[:, None] * uy) * .245; V = np.vstack([D, wo + w * .06]); part('dial', V, [[32, i, (i + 1) % 32] for i in range(32)], PAPER, 6, uv=np.vstack([np.c_[(2.5 + .5 * np.cos(t)) / 3, .5 + .5 * np.sin(t)], [[2.5 / 3, .5]]]))
C = curve([wo + uy * .30, wo + uy * .42 + w * .03, A(.66, 1.30, 1.10)], 12)
for i, p in enumerate(C[::2] if GAME else C): V, F = ring(p, .035, .013, rot((0, 1, 0), i % 2 * 1.5 + .3), 6, n=10); part('chain', V, F, GOLD, 7)
# ---- a cowcatcher made of ribs
for i in range(7):
    x = (i - 3) / 3; V, F = tube(curve([(.18 * x, 1.06, .85), (.62 * x, .80, 1.30 - .18 * abs(x)), (1.05 * x, .42, 1.62 - .50 * abs(x)), (1.32 * x, .06, 1.98 - .88 * abs(x))], 18), np.interp(np.linspace(0, 1, 18), [0, .1, .6, 1], [.12, .11, .10, .02]), 10); part('rib', V, F, BONE, 8)
# ---- spirit smoke: what he stands on, and what he breathes out
def puff(P, r, n, jit, seed, curls=3):
    """billows along a path: a core, with smaller round heads pushing out of it"""
    g = np.random.default_rng(seed); Q = curve(P, n); R = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(r)), r); B = [(q + g.normal(0, jit, 3) * x, x * g.uniform(.86, 1.1)) for q, x in zip(Q, R)]
    return B + [(q + unit(g.normal(0, 1, 3) * A(1, 1, .7)) * x * .95, x * g.uniform(.36, .58)) for q, x in B for _ in range(curls)]
def coil(o, R, turns, r, a0, n=34): t = np.linspace(0, 1, n); a = a0 + t * turns * 2 * np.pi; return [(np.asarray(o, float) + A(np.cos(b), np.sin(b), .25 * q) * R * (1 - .80 * q), r * (1 - .72 * q)) for q, b in zip(t, a)]
def wisps(B, faces, lo, hi, step, share, name, k=.055):
    c, r = np.array([b[0] for b in B]), np.array([b[1] for b in B]); fc = []
    for o, d, s in faces:
        d = unit(A(*d)); u = unit(np.cross((0, 1, 0), d)); v = np.cross(d, u); o = A(*o)
        for t in np.linspace(0, 2.5, 400):  # walk out from the middle of the puff to its skin
            if np.min(np.linalg.norm(o + d * t - c, axis=1) - r) > 0: o = o + d * t; break
        fc.append((o, np.stack([u, v, d], 1), s))
    def holes(p):
        h = np.full(p.shape[:-1], 9.)
        for o, M, s in fc:
            q = (p - o) @ M / s
            for x in (-1, 1): h = np.minimum(h, ell(q, (.30 * x, .12 + .02 * x, 0), (.15, .24, .34)) * s)
            h = np.minimum(h, ell(q, (.02, -.42, 0), (.17, .30, .34)) * s)
        return h
    def f(p):
        s = p.shape[:-1]; p2 = p.reshape(-1, 3); d = np.full(len(p2), 9.)
        for o, q in zip(c, r): d = sm(d, np.linalg.norm(p2 - o, axis=1) - q, k)
        return cut(d.reshape(s), holes(p), .04)
    V, F, N, ao = mesh(f, lo, hi, step, share); part(name, V, F, SMOKE, 2, N, ao, x=np.clip(holes(V) * 6 + .3, 0, 1))
if GAME: wisps = lambda *a, **k: None
B = []; g = np.random.default_rng(9)
for t in np.linspace(0, 2 * np.pi, 13, endpoint=False): q = g.uniform(.95, 1.2); B.append((A(np.sin(t) * 1.45 * q, g.uniform(.18, .42), np.cos(t) * 1.05 * q - .25), g.uniform(.36, .54)))
for t in np.linspace(0, 2 * np.pi, 26, endpoint=False): q = g.uniform(1.15, 1.4); B.append((A(np.sin(t) * 1.5 * q, g.uniform(.10, .75), np.cos(t) * 1.05 * q - .25), g.uniform(.16, .30)))
for t in np.linspace(0, 2 * np.pi, 9, endpoint=False): B.append((A(np.sin(t) * .85, .62, np.cos(t) * .65 - .15), .45))
B += puff([(1.6, .30, -.1), (2.4, .34, .1), (3.1, .30, .3)], [.42, .38, .24], 7, .12, 2) + coil((3.15, .82, .35), .62, 1.7, .20, -np.pi / 2)  # his tail curls up at the end, as in a woodblock print
B += puff([(-1.6, .3, 0), (-2.3, .30, .25), (-2.9, .24, .3)], [.42, .34, .20], 6, .12, 3) + coil((-2.95, .66, .3), .48, -1.6, .16, -np.pi / 2)
wisps(B, [] if CALM else [((1.85, .40, .4), (.35, .10, 1), .60), ((-1.75, .38, .4), (-.3, .12, 1), .56)], (-3.9, -.15, -2.4), (4.4, 1.9, 2.0), .042, .20, 'smoke-low')
top = st(A(0, 1.05, 0)); B = puff([top, top + A(.10, .42, 0), top + A(.55, .90, .05), top + A(1.25, 1.12, .1), top + A(1.95, 1.05, .1), top + A(2.5, .92, .1)], [.28, .44, .66, .60, .40, .20], 13, .10, 5) + coil(top + A(2.55, 1.50, .1), .62, 1.7, .20, -np.pi / 2) + puff([top + A(.4, 1.1, 0), top + A(.05, 1.6, 0), top + A(-.35, 1.75, 0)], [.46, .30, .18], 5, .10, 6) + coil(top + A(-.45, 2.08, 0), .36, -1.6, .13, -np.pi / 2)
wisps(B, [] if CALM else [(top + A(.62, .95, .1), (.0, .05, 1), .92), (top + A(1.62, 1.08, .1), (.12, .0, 1), .62)], top + A(-1.6, -.35, -1.2), top + A(3.8, 2.8, 1.4), .042, .20, 'smoke-high')
for o, s, f in (((-2.95, 4.35, .6), .42, (.2, 0, 1)), ((-3.55, 3.15, .2), .30, (.3, 0, 1)), ((3.75, 2.05, .9), .36, (-.2, 0, 1)), ((-3.3, 1.35, 1.0), .28, (.2, 0, 1)), ((2.2, 1.35, 1.7), .24, (-.1, 0, 1))): soul(A(*o), s, f, .3)
# ---- write
if GAME: exec(open(__file__.rsplit('/', 1)[0] + '/station-master-rig.py' if '/' in __file__ else 'station-master-rig.py').read()); sys.exit()
out = sys.argv[1] if len(sys.argv) > 1 else '.'; o = 0; V, F = [], []
for p in PARTS: V.append(np.c_[p['V'], p['N'], p['c'], p['kind'], p['ao'], p['x'], p['uv']]); F.append(p['F'] + o); o += len(p['V'])
V, F = np.concatenate(V).astype('<f4'), np.concatenate(F).astype('<u4'); open(f'{out}/{NAME}.bin', 'wb').write(V.tobytes() + F.tobytes()); json.dump(dict(n=len(V), i=F.size, floats=V.shape[1], parts=sorted({p['name'] for p in PARTS})), open(f'{out}/{NAME}.json', 'w'))
print(len(V), 'points', len(F), 'triangles; height of the cap', max(p['V'][:, 1].max() for p in PARTS if p['name'] == 'cap-crown'), 'stack', max(p['V'][:, 1].max() for p in PARTS if p['name'].startswith('stack')))
