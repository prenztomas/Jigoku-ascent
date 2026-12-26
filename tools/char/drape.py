"""Sews a flat pattern together around the body and lets it hang: a small position-based cloth solver."""
import numpy as np
from scipy.spatial import cKDTree
def vnorm(V, F):
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V)
    for i in range(3): np.add.at(N, F[:, i], n)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
def tri(faces): return np.array([t for f in faces for t in ([f] if len(f) == 3 else [[f[0], f[1], f[2]], [f[0], f[2], f[3]]])])
class Body:
    def __init__(s, V, F):
        P, N = [V], [vnorm(V, F)]
        for w in ([1/3]*3, [.6, .2, .2], [.2, .6, .2], [.2, .2, .6]): P.append(sum(V[F[:, i]] * w[i] for i in range(3))); N.append(sum(N[0][F[:, i]] * w[i] for i in range(3)))
        s.P, s.N = np.concatenate(P), np.concatenate(N); s.N /= np.linalg.norm(s.N, axis=1, keepdims=True) + 1e-9; s.t = cKDTree(s.P)
    def push(s, X, gap):
        d, i = s.t.query(X, k=3); w = 1 / (d + 1e-4); w /= w.sum(1, keepdims=True); n = (s.N[i] * w[..., None]).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
        h = (((X[:, None] - s.P[i]) * s.N[i]).sum(2) * w).sum(1); m = (h < gap) & (d[:, 0] < .12); return m, n, gap - h
def edges(F, R):
    E = {}; O = {}
    for f, r in zip(F.tolist(), R):
        for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
            k = (min(f[a], f[b]), max(f[a], f[b])); E.setdefault(k, []).append(np.linalg.norm(r[a] - r[b])); O.setdefault(k, []).append((f[c], r[c], r[a] if f[a] == k[0] else r[b], r[b] if f[a] == k[0] else r[a]))
    e = np.array(list(E)); L = np.array([min(v) if max(v) > 1.15 * min(v) else np.mean(v) for v in E.values()]); b, bl = [], []
    for k, o in O.items():
        if len(o) == 2:  # flat distance between the two far corners, unfolding across the shared edge
            q = []
            for _, c, a0, b0 in o: u = (b0 - a0) / (np.linalg.norm(b0 - a0) + 1e-12); x = (c - a0) @ u; q.append((x, np.sqrt(max(0, (c - a0) @ (c - a0) - x * x))))
            b.append((o[0][0], o[1][0])); bl.append(np.hypot(q[0][0] - q[1][0], q[0][1] + q[1][1]))
    return e, L, np.array(b), np.array(bl)
def colour(e, n):
    used = [0] * n; c = np.zeros(len(e), int)
    for i, (a, b) in enumerate(e.tolist()):
        m = used[a] | used[b]; k = 0
        while m >> k & 1: k += 1
        c[i] = k; used[a] |= 1 << k; used[b] |= 1 << k
    return [np.where(c == k)[0] for k in range(c.max() + 1)]
def drape(q, body, steps=260, iters=14, gap=.006, bend=.05, stiff=1., grav=-9.8, pin=None, dt=1/90, drag=.985, shrink=None, soft=40, fric=.5):
    X = q['V'].copy(); F = q['F']; e, L, b, bl = edges(F, q['R'])
    if shrink is not None: L = L * shrink(X, e)
    bk = np.broadcast_to(bend, len(b)) if np.ndim(bend) == 0 else (bend[b[:, 0]] + bend[b[:, 1]]) / 2
    ce = colour(e, len(X)); cb = colour(b, len(X)); V = np.zeros_like(X)
    for s in range(steps):
        k = np.clip((s + 1 - soft) / 40, 0, 1); V[:, 1] += grav * dt * k; V *= drag; Y = X + V * dt
        for it in range(iters):
            for idx in ce:
                i, j = e[idx, 0], e[idx, 1]; d = Y[j] - Y[i]; l = np.linalg.norm(d, axis=1) + 1e-9; c = (.5 * stiff * (l - L[idx]) / l)[:, None] * d; Y[i] += c; Y[j] -= c
            if it % 3 == 0:
                for idx in cb:
                    i, j = b[idx, 0], b[idx, 1]; d = Y[j] - Y[i]; l = np.linalg.norm(d, axis=1) + 1e-9; c = (.5 * bk[idx] * np.minimum(0, l - bl[idx]) / l)[:, None] * d; Y[i] += c; Y[j] -= c
            if pin is not None: Y = pin(Y, s)
            if it % 4 == 3 or it == iters - 1:
                m, n, h = body.push(Y, gap); Y[m] += n[m] * h[m, None] * .9
        if m.any(): t = Y[m] - X[m]; tn = (t * n[m]).sum(1, keepdims=True) * n[m]; Y[m] -= (t - tn) * fric
        Y[:, 1] = np.maximum(Y[:, 1], .01); V = (Y - X) / dt; sp = np.linalg.norm(V, axis=1, keepdims=True); V *= np.minimum(1, 4 / (sp + 1e-9)); X = Y
    return X
