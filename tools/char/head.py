"""Turns the anatomical head into an anime one: clean planes, tapered jaw, small sharp nose, closed sockets the drawn eyes sit on."""
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as spl
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
# how far each fighter leans on the shared stylisation. jaw: taper to the chin, nose: how small and narrow, brow: ridge over the eyes, crook: a nose that was broken once
K = dict(jaw=1., chin=1., nose=1., brow=1., crook=0.)
G = lambda p, c, r: np.exp(-(((p - np.array(c)) / np.array(r)) ** 2).sum(1))
def adj(F, n):
    e = np.array([(f[i], f[(i + 1) % len(f)]) for f in F for i in range(len(f))]); A = sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)).tocsr(); A = ((A + A.T) > 0).astype(float); d = np.asarray(A.sum(1)).ravel(); return sp.diags(1 / np.maximum(d, 1)) @ A, A
def relief(a, F, W, amount=.5):
    """push the muscles apart the way a figure drawing does: more relief, same anatomy"""
    A = adj(F, len(a))[0]; sm = a.copy(); hand = sum(W[k] for k in W if k.startswith('ha'))
    for _ in range(28): sm = sm + (A @ sm - sm) * .6
    k = np.clip(1 - W['head'] * 3 - hand * 2 - W['neck'], 0, 1) * S(.98, 1.05, a[:, 1]) * S(1.50, 1.44, a[:, 1]); d = (a - sm) * k[:, None]; return a + d * amount, sm
def eye_faces(F, v):
    """the lids' inner rim: cap it, so the socket closes"""
    c = {}
    for f in F:
        for i in range(len(f)): k = (f[i], f[(i + 1) % len(f)]); c[k] = 1
    b = {a: d for a, d in c if (d, a) not in c}; loops = []
    while b:
        a = next(iter(b)); l = [a]; n = b.pop(a)
        while n != l[0] and n in b: l.append(n); n = b.pop(n)
        loops.append(l)
    return loops
def anime(v, F, W):
    n = len(v); P, A = adj(F, n); v = v.copy(); h = W['head'] + W.get('neck', 0) * .3; front = S(-.01, .07, v[:, 0]) * np.clip(h * 1.2, 0, 1)
    o = v.copy(); az = lambda q: np.abs(q[:, 2])
    # quiet the realistic detail: cheeks, mouth folds, lids, brow muscle
    ear = S(.066, .078, az(o)) * S(.09, .05, o[:, 0]); m = np.clip(S(.07, .115, o[:, 0]) * (h > .4) * S(1.735, 1.715, o[:, 1]) * S(1.588, 1.606, o[:, 1]) * S(.068, .056, az(o)), 0, 1)
    nose = np.maximum(G(np.c_[o[:, 1], az(o)], (1.655, 0), (.026, .017)), 0) * front; s = v.copy()
    for _ in range(22): s = s + ((P @ s) - s) * .6 * m[:, None]; s = s - ((P @ s) - s) * .5 * m[:, None]
    for _ in range(5): s = s + ((P @ s) - s) * .5 * m[:, None]
    lip = np.clip(2 * G(np.c_[o[:, 1], az(o)], (1.624, 0), (.013, .032)), 0, 1)
    k = m * (1 - .8 * nose) * (1 - lip); v = v * (1 - k[:, None]) + s * k[:, None]
    # membrane across each socket
    for sg in (-1, 1):
        c = np.array([.145, 1.6865, sg * .034]); d = np.sqrt(((o[:, 1] - c[1]) / .0165) ** 2 + ((o[:, 2] - c[2]) / .029) ** 2); inn = (d < 1) & (o[:, 0] > .085) & (W['head'] > .5); idx = np.where(inn)[0]; out = np.where(~inn)[0]
        L = sp.eye(n).tocsr() - P; x = spl.spsolve(L[idx][:, idx].tocsc(), -(L[idx][:, out] @ v[out])); v[idx] = x
    # bone structure
    y, z, x = v[:, 1].copy(), v[:, 2].copy(), v[:, 0].copy(); f = front * (1 - ear)
    low = 1 - K['jaw'] * (.03 * S(1.68, 1.64, y) + .05 * S(1.635, 1.60, y) + .14 * S(1.605, 1.565, y)) * S(-.02, .10, x); v[:, 2] = z * (1 - f * (1 - low)) 
    v[:, 1] -= f * .004 * K['chin'] * S(1.60, 1.565, y) * S(.06, .13, x)  # longer, finer chin
    v[:, 0] += f * (.006 * G(np.c_[y, z], (1.578, 0), (.014, .016)) - .004 * G(np.c_[y, z], (1.622, 0), (.022, .05)))
    # nose: narrow bridge, small sharp tip
    q = G(np.c_[y, z], (1.650, 0), (.024, .020)) * f; v[:, 2] *= 1 - .36 * K['nose'] * q; v[:, 1] += .005 * G(np.c_[y, z], (1.640, 0), (.013, .02)) * f; v[:, 0] -= .013 * K['nose'] * G(np.c_[y, z], (1.642, 0), (.012, .022)) * f; v[:, 2] += K['crook'] * (G(np.c_[y, z], (1.668, 0), (.009, .016)) - .6 * G(np.c_[y, z], (1.646, 0), (.010, .018))) * f; v[:, 0] += abs(K['crook']) * .9 * G(np.c_[y, z], (1.669, 0), (.007, .008)) * f
    v[:, 0] += .004 * G(np.c_[y, z], (1.676, 0), (.018, .006)) * f
    v[:, 0] -= f * .0035 * np.maximum(G(np.c_[y, z], (1.6865, .034), (.011, .024)), G(np.c_[y, z], (1.6865, -.034), (.011, .024)))
    v[:, 0] += f * .0035 * K['brow'] * np.maximum(G(np.c_[y, z], (1.7065, .030), (.007, .030)), G(np.c_[y, z], (1.7065, -.030), (.007, .030)))
    v[:, 2] *= 1 - .05 * f * S(1.63, 1.68, y)
    return v
if __name__ == '__main__':
    import body, clay
    v, g, w, J = body.build(); F = g['body']; L = eye_faces(F, v); print([(len(l), v[l].mean(0).round(3)) for l in L]); a = anime(v, F, w); F2 = F + [l[::-1] for l in L if v[l].mean(0)[1] > 1.6]
    v2, _, _, _ = body.build({'jawOpen': .8}); 
    clay.reset(); clay.add('b', a, F2); clay.sheet('/tmp/w/clay3.png', [(0, 1.675, .34), (40, 1.675, .34), (90, 1.675, .34)], (560, 560))
