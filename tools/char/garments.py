"""Drapes the cut patterns on Kaouma: trousers gathered above the ankle, short jacket worn open."""
import sys, os, pickle, numpy as np, body, drape, head
here = os.path.dirname(os.path.abspath(__file__)); load = lambda n: pickle.load(open(f'{here}/patterns/{n}.pkl', 'rb'))
def trousers(B, D=body.DIM):
    q = load('trousers'); V = q['V']; V[:, 1] += 1.075 - V[:, 1].max(); y0 = V[:, 1].copy()
    cuff = np.zeros(len(V), bool); cuff[np.unique(q['F'][[('cuff' in q['names'][p]) for p in q['P']]])] = True
    top = y0 > 1.055; side = np.sign(V[:, 2]); cy = y0[cuff]; cy = (cy - cy.min()) / np.ptp(cy)
    def shrink(X, e): return np.where(cuff[e].all(1), 0.50, np.where(top[e].all(1), .93, 1))
    want = .285 + cy * .045
    def pin(Y, s):
        k = min(1, s / 90); Y[top, 1] = np.clip(Y[top, 1], 1.05, 1.08)
        Y[cuff, 1] = y0[cuff] * (1 - k) + want * k; return Y
    bend = np.full(len(V), .04); bend[cuff] = .5
    return drape.drape(q, B, steps=300, pin=pin, bend=bend, shrink=shrink, gap=.007, soft=60), q, cuff
def jacket(B):
    q = load('jacket'); V, F, P, names = q['V'], q['F'], q['P'], q['names']
    # cut it open down the front
    seam = np.where((np.abs(V[:, 2]) < .004) & (V[:, 0] > .02))[0]; m = {int(a): len(V) + i for i, a in enumerate(seam)}
    right = np.isin(P, [names.index('right_ftorso'), names.index('right_collar_front')]); F[right] = np.array([[m.get(int(a), a) for a in f] for f in F[right]]); V = np.concatenate([V, V[seam] + [0, 0, .004]]); V[seam, 2] -= .004
    V[:, 1] += .055; q['V'], q['F'] = V, F; col = np.zeros(len(V), bool); col[np.unique(F[[('collar' in names[p]) for p in P]])] = True
    return drape.drape(q, B, steps=230, bend=np.where(col, .7, .1), gap=.008, soft=70, fric=.8), q, col
if __name__ == '__main__':
    import clay, time; t = time.time(); v, g, w, J = body.build(); v = head.relief(v, g['body'], w)[0]; B = drape.Body(v, drape.tri(g['body'])); which = sys.argv[1:] or ['t', 'j']; out = f'{here}/patterns/draped.pkl'; R = pickle.load(open(out, 'rb')) if os.path.exists(out) else {}
    if 't' in which: R['t'] = trousers(B)
    if 'j' in which: R['j'] = jacket(B)
    pickle.dump(R, open(out, 'wb')); print(time.time() - t)
    clay.reset(); clay.add('b', v, g['body'])
    for k, c in (('t', (.12, .13, .17)), ('j', (.2, .24, .4))): X, q, _ = R[k]; clay.add(k, X, q['F'].tolist(), c)
    clay.sheet('/tmp/w/clay.png', [(0, .9, 1.95), (45, .9, 1.95), (90, .9, 1.95), (180, .9, 1.95)])
