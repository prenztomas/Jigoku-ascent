"""Drapes Nishoto's trousers and leather jacket on his own body."""
import nishoto_shape, sys, os, pickle, numpy as np, body, drape, head
from garments import load, here
OUT = f'{here}/patterns/nishoto-draped.pkl'
def trousers(B):
    q = load('nishoto-trousers'); V = q['V']; V[:, 1] += 1.075 - V[:, 1].max(); y0 = V[:, 1].copy(); top = y0 > 1.05
    def shrink(X, e): return np.where(top[e].all(1), .97, 1)
    def pin(Y, s): Y[top, 1] = np.clip(Y[top, 1], 1.045, 1.08); return Y
    return drape.drape(q, B, steps=240, pin=pin, bend=.06, shrink=shrink, gap=.009, soft=60), q, top
def jacket(B):
    q = load('nishoto-jacket'); V, F, P, names = q['V'], q['F'], q['P'], q['names']
    seam = np.where((np.abs(V[:, 2]) < .004) & (V[:, 0] > .02))[0]; m = {int(a): len(V) + i for i, a in enumerate(seam)}
    right = np.isin(P, [names.index('right_ftorso'), names.index('right_collar_front')]); F[right] = np.array([[m.get(int(a), a) for a in f] for f in F[right]]); V = np.concatenate([V, V[seam] + [0, 0, .004]]); V[seam, 2] -= .004
    V[:, 1] += .03; q['V'], q['F'] = V, F; col = np.zeros(len(V), bool); col[np.unique(F[[('collar' in names[p]) for p in P]])] = True
    front = np.concatenate([seam, np.arange(len(V) - len(seam), len(V))]); s_ = np.sign(V[front, 2])
    def pin(Y, s):  # hold the front open, so the uniform shows
        k = min(1, s / 80); z = np.abs(Y[front, 2]); w = k * np.interp(Y[front, 1], [.95, 1.2, 1.38, 1.46], [.085, .066, .060, .045]); Y[front, 2] = s_ * np.maximum(z, w); return Y
    return drape.drape(q, B, steps=230, bend=np.where(col, .7, .28), gap=.017, soft=60, fric=.85, pin=pin), q, col
if __name__ == '__main__':
    import clay, time; t = time.time(); v, g, w, J = body.build(); v = head.relief(v, g['body'], w)[0]; B = drape.Body(v, drape.tri(g['body'])); which = sys.argv[1:] or ['t', 'j']; R = pickle.load(open(OUT, 'rb')) if os.path.exists(OUT) else {}
    from multiprocessing import get_context  # the two pieces don't touch, so drape them side by side
    jobs = [(k, f) for k, f in (('t', trousers), ('j', jacket)) if k in which]
    with get_context('fork').Pool(2) as p: R.update(zip([k for k, _ in jobs], [x.get() for x in [p.apply_async(f, (B,)) for _, f in jobs]]))
    pickle.dump(R, open(OUT, 'wb')); print(time.time() - t)
    if os.path.isdir('/tmp/w'):
        clay.reset(); clay.add('b', v, g['body'])
        for k, c in (('t', (.12, .13, .17)), ('j', (.35, .2, .11))): X, q, _ = R[k]; clay.add(k, X, q['F'].tolist(), c)
        clay.sheet('/tmp/w/clay.png', [(0, .9, 1.95), (45, .9, 1.95), (90, .9, 1.95), (180, .9, 1.95)])
