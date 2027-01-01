"""Mesh helpers shared by the character parts."""
import numpy as np
from scipy.spatial import cKDTree
from drape import vnorm, tri
hexc = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)]) / 255
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
unit = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)
def compact(V, F, *extra): u, i = np.unique(F, return_inverse=True); return (V[u], i.reshape(F.shape), *[e[u] for e in extra])
def neighbours(F, n):
    import scipy.sparse as sp; e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); A = sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)).tocsr(); A = ((A + A.T) > 0).astype(float); return sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
def cut(V, F, f, *extra):
    """keep the part of a mesh where f >= 0, cut clean through the triangles along f = 0 instead of along their edges"""
    f = np.where(np.abs(f) < 1e-7, 1e-7, np.asarray(f, float)); A = [V, *extra]; new, G, n = {}, [], len(V); a_, b_, k_ = [], [], []
    def at(i, j):
        q = (min(i, j), max(i, j))
        if q not in new: new[q] = n + len(a_); a_.append(q[0]); b_.append(q[1]); k_.append(f[q[0]] / (f[q[0]] - f[q[1]]))
        return new[q]
    for t in F.tolist():
        p = [f[i] > 0 for i in t]; s = sum(p)
        if s == 3: G.append(t)
        elif s:
            r = p.index(s == 1); i, j, k = t[r], t[(r + 1) % 3], t[(r + 2) % 3]
            G += [[i, at(i, j), at(i, k)]] if s == 1 else [[j, k, at(i, k)], [j, at(i, k), at(i, j)]]
    k = np.array(k_, float); mix = lambda x: np.concatenate([x, x[a_] * (1 - k.reshape((-1,) + (1,) * (x.ndim - 1))) + x[b_] * k.reshape((-1,) + (1,) * (x.ndim - 1))]) if len(a_) else x
    return compact(mix(V), np.array(G), *[mix(np.asarray(x, float)) for x in extra])
def boundary(F): d = {(a, b) for f in F.tolist() for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0]))}; return np.array([e for e in d if (e[1], e[0]) not in d]).reshape(-1, 2)
SHEETS = []
def lining(V):
    """1 on the inner side of a sheet that `solidify` made, 0 everywhere else"""
    n = len(V); q = np.zeros(n)
    if any(k and k[0] == n and np.abs(k[1] - V[0]).sum() < .05 and np.abs(k[2] - V[-1]).sum() < .05 for k in SHEETS): q[n // 2:] = 1
    return q
def solidify(V, F, t, *extra):
    """gives a sheet real thickness, so its edges catch light and take a line"""
    n = len(V); SHEETS.append(None); N = vnorm(V, F); b = boundary(F); t = np.asarray(t); t = t[:, None] if t.ndim else t; W = np.concatenate([V, V - N * t]); G = [F, F[:, ::-1] + n]
    if len(b): G += [np.stack([b[:, 1], b[:, 0], b[:, 0] + n], 1), np.stack([b[:, 1], b[:, 0] + n, b[:, 1] + n], 1)]
    SHEETS[-1] = (2 * n, W[0].copy(), W[-1].copy()); return (W, np.concatenate(G), *[np.concatenate([e, e]) for e in extra])
def grid(nu, nv, closed=False):
    F = []; m = nu if closed else nu - 1
    for i in range(m):
        for j in range(nv - 1): a, b = i * nv + j, ((i + 1) % nu) * nv + j; F += [[a, b, b + 1], [a, b + 1, a + 1]]
    return np.array(F)
def blender(V, F, how, amount, keep=None):
    """hand a mesh to Blender for remeshing or reducing, and take it back"""
    import bpy; m = bpy.data.meshes.new('x'); m.from_pydata(V.tolist(), [], F.tolist()); m.update(); o = bpy.data.objects.new('x', m); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    if how == 'reduce': d = o.modifiers.new('d', 'DECIMATE'); d.ratio = amount
    if keep is not None and how == 'reduce':  # seams and hems keep their points
        g = o.vertex_groups.new(name='k'); [g.add([int(i)], 1., 'REPLACE') for i in np.where(~keep)[0]]; d.vertex_group = 'k'; d.vertex_group_factor = 1.
    if how == 'reduce': bpy.ops.object.modifier_apply(modifier='d')
    else: print('quadriflow', bpy.ops.object.quadriflow_remesh(target_faces=int(amount), use_preserve_boundary=True, use_preserve_sharp=False, smooth_normals=False))
    m = o.data; W = np.array([v.co[:] for v in m.vertices]); G = tri([list(p.vertices) for p in m.polygons]); bpy.data.objects.remove(o); return W, G
def carry(P, Q, A, k=4):
    """bring per-point values A from points P to points Q"""
    d, i = cKDTree(P).query(Q, k=k); w = 1 / (d + 1e-5) ** 2; w /= w.sum(1, keepdims=True); return (A[i] * w.reshape(w.shape + (1,) * (A.ndim - 1))).sum(1)
def ball(n=1):
    t = (1 + 5 ** .5) / 2; V = unit(np.array([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]], float)); F = np.array([[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]])
    for _ in range(n):
        c, V, G = {}, V.tolist(), []
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in c: V.append(unit((np.array(V[a]) + V[b]) / 2).tolist()); c[k] = len(V) - 1
            return c[k]
        for a, b, d in F.tolist(): x, y, z = mid(a, b), mid(b, d), mid(d, a); G += [[a, x, z], [b, y, x], [d, z, y], [x, y, z]]
        V, F = np.array(V), np.array(G)
    return V, F
def noise(x, seed=0):
    x = np.asarray(x, float); i = np.floor(x).astype(int); f = x - i; f = f * f * (3 - 2 * f); r = lambda k: np.modf(np.abs(np.sin(k * 127.1 + seed * 311.7) * 43758.5453))[0]; return r(i) * (1 - f) + r(i + 1) * f
def reach(V, pts, far):
    """0 on the given points, 1 at `far` metres or more"""
    return np.clip(cKDTree(pts).query(V)[0] / far, 0, 1) if len(pts) else np.ones(len(V))
def seams(F, panel):
    """points where two pattern panels are sewn together"""
    e = {}
    for f, p in zip(F.tolist(), panel.tolist()):
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): e.setdefault((min(a, b), max(a, b)), set()).add(p)
    return np.array(sorted({i for k, v in e.items() if len(v) > 1 for i in k}), int)
def along(V, idx, step=.3):
    """thickens a chain of points by adding midpoints between near neighbours"""
    P = V[idx]; q = cKDTree(P).query_pairs(.022, output_type='ndarray'); return np.concatenate([P] + [P[q[:, 0]] * (1 - t) + P[q[:, 1]] * t for t in (.25, .5, .75)]) if len(q) else P
