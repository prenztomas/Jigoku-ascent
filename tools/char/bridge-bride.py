"""The Bridge Bride, boss of Circle 2. A jealous bridge spirit (Hashihime) in a white wedding hood, wearing a broken red bridge as her halo, with sleeves that come apart into red thread.
x = her left, y = up, z = forward, in metres before scaling. Shares its building blocks with station-master.py (everything above "the body").
Run: python bridge-bride.py <out folder>        full detail, for pictures
     python bridge-bride.py ../../src/bride game    the light, rigged model the game loads"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); _src = open(HERE + '/station-master.py').read(); exec(_src.split('# ---- the body, which')[0].split('"""', 2)[2]); exec('def sheet(' + _src.split('def sheet(')[1].split("sheet('visor'")[0]); NAME = 'bridge-bride'
SILK, CRIM, GOLD, RED, THREAD, PALE, HAIR, PAPER, IRON, WINE = map(hexc, ('#f3ece6', '#b3142e', '#dba43f', '#c9251f', '#e0182f', '#f2e2da', '#1d1523', '#ffc27a', '#3b3846', '#5a1030'))
# kinds: 0 cloth, 1 porcelain, 2 silk with gold waves (x = how far it has turned crimson), 3 candle flame, 4 red thread, 5 face, 6 lantern paper, 7 metal, 8 lacquer, 9 hair
JOINT = ['root']; TAG = []; _part = part
def part(*a, **k): _part(*a, **k); PARTS[-1]['j'] = JOINT[0]
def at(j): JOINT[0] = j
JPOS = {}  # where a finger's bones begin, and where a lantern hangs from
def flag(v, k): [p.__setitem__('ao', np.full(len(p['V']), v)) for p in PARTS[k:]]  # .25 burns away when she changes, .6 appears then
rng = np.random.default_rng(7); L = np.linspace; W = lambda n, *p: np.interp(L(0, 1, n), [q[0] for q in p], [q[1] for q in p]); G = lambda a, b: b if GAME else a
def grid(n, m, flip=False):
    F = [f for i in range(n - 1) for j in range(m - 1) for f in ([i * m + j, i * m + j + 1, (i + 1) * m + j + 1], [i * m + j, (i + 1) * m + j + 1, (i + 1) * m + j])]; F = np.array(F); return F[:, ::-1] if flip else F
def thread(P, r=.035, n=20, col=THREAD, name='thread', k=6, taper=True): V, F = tube(curve(P, G(n, max(6, n * 6 // 10))), W(G(n, max(6, n * 6 // 10)), (0, r), (.7, r), (1, r * (.25 if taper else 1))), k); part(name, V, F, col, 4)
def curl(o, R, turns, r, a0, side, n=26, name='thread', back=.0):
    t = L(0, 1, n); a = a0 + t * turns * 2 * np.pi; return [np.asarray(o, float) + side * np.cos(b) * R * (1 - .82 * q) + A(0, 1, 0) * np.sin(b) * R * (1 - .82 * q) for q, b in zip(t, a)]
# ---- skirt: a white wedding robe over crimson layers, opening down the front, with a train that turns into thread
def skirt(name, r0, r1, y0, y1, col, kind, open_, seed, nn=(110, 26), out=0.):
    n, m = G(nn[0], 60), G(nn[1], 13); g, H = np.meshgrid(L(0, 1, n), L(0, 1, m), indexing='ij'); op = open_ * (.25 + .75 * H ** .8); t = op + (2 * np.pi - 2 * op) * g; q = np.random.default_rng(seed).uniform(0, 6, 4)
    fold = (np.sin(t * 9 + q[0] + np.sin(t * 2 + q[1])) * .11 + np.sin(t * 21 + q[2]) * .035) * H ** 1.2; r = r0 + (r1 - r0) * (H ** 1.55 * .8 + .2 * H) + fold; bk = np.clip(-np.cos(t), 0, 1) * H ** 2
    V = np.stack([np.sin(t) * r * 1.08, y0 + (y1 - y0) * H + .05 * np.sin(t * 9 + q[0]) * H ** 4, np.cos(t) * r * .92 - bk * .7 + out], -1).reshape(-1, 3); x = np.clip((H - .55) / .45, 0, 1).reshape(-1); sheet(name, V, grid(n, m), .05, col, CRIM, k1=kind, x=x); PARTS[-3]['uv'] = np.c_[(t / (2 * np.pi) * 14).reshape(-1), (H * 6).reshape(-1)]; return V.reshape(n, m, 3)
at('hem'); skirt('under', .60, 1.70, 2.55, .10, WINE, 0, .02, 1); skirt('middle', .66, 1.95, 2.60, .12, CRIM, 0, .30, 2); R = skirt('robe', .74, 2.25, 2.70, .14, SILK, 2, .62, 3)
for E in (R[0], R[-1]): V, F = tube(E, .045, 8); part('piping', V, F, GOLD, 7)
for i in range(G(26, 18)):  # the train unravels along the floor and curls up at the ends, as in a woodblock print
    a = (i + .5) / G(26, 18) * 2 * np.pi; d = A(np.sin(a), 0, np.cos(a)); s = A(d[2], 0, -d[0]) * rng.choice([-1, 1]); q = rng.uniform(.5, 1.5) * (1.25 if abs(d[0]) > .6 else .65); o = d * 2.0 * A(1.05, 1, .9) + A(0, .16, 0); e = o + d * q + s * .35; c = rng.uniform(.16, .34); thread([o - d * .5 + A(0, .15, 0), o, o + d * q * .5 + s * .3 - A(0, .09, 0), e - A(0, .08, 0)] + curl(e + A(0, c - .08, 0), c, rng.uniform(1., 1.5), 0, -np.pi / 2, d, 7), rng.uniform(.045, .085), 34, name='train')
# ---- body, collar and obi
at('chest'); V, F = lathe([(.60, 2.45), (.66, 2.7), (.70, 3.2), (.80, 3.7), (.74, 4.05), (.40, 4.28), (.24, 4.34)], 40, .06, 1.05, .78); part('chest', V, F, SILK, 2)
for k, (c, o) in enumerate(((SILK, .0), (CRIM, .055), (GOLD, .095), (SILK, .13))):  # stacked collars crossing at the front, left over right
    for s in (-1, 1): z = .02 * (s < 0); V, F = tube(curve([(.05 * s, 4.52 - o, -.50 + o), (.40 * s, 4.40 - o, -.26), (.47 * s, 4.18 - o * 1.4, .22 + o), (.26 * s, 3.72 - o, .60 + .03 * k + z), (-.10 * s, 3.24, .66 + .035 * k + z)], 26), .10, 8, .38, up=(1, 0, .4)); part('collar', V, F, c, 0)
at('waist'); V, F = lathe([(.70, 2.52), (.80, 2.50), (.83, 2.60), (.83, 3.20), (.80, 3.30), (.70, 3.28)], 48, .03, 1.05, .84); th = np.arctan2(V[:, 0], V[:, 2]); part('obi', V, F, CRIM, 2, x=np.full(len(V), 1.), uv=np.c_[th * 3.2, V[:, 1] * 3.2])
for y in (2.60, 3.18): V, F = lathe([(.78, y - .035), (.87, y - .035), (.87, y + .035), (.78, y + .035)], 48, .012, 1.05, .84); part('obi-cord', V, F, GOLD, 7)
at('knot'); KO = A(0, 2.90, .84)  # the knot: wedding cords tied in the pattern that can't be undone. This is what you aim at
for k, (c, kd) in enumerate(((THREAD, 4), (GOLD, 7), (SILK, 0))):
    for s in (-1, 1):
        q = 1 - .17 * k; V, F = tube(curve([KO + A(x * s, y, z) * A(q, q, 1) for x, y, z in ((-.10, -.12, .06), (.18, .12, .14), (.52, .40, .10), (.86, .22, .04), (.72, -.16, .04), (.34, -.12, .12), (0, .10, .16), (-.20, .30, .10), (-.12, .52, .06), (.10, .48, .08), (.16, .24, .15))], G(54, 30)), .052, 7); part('knot', V, F, c, kd)
        V, F = tube(curve([KO + A(.05 * s, -.08, .12), KO + A((.20 + .06 * k) * s, -.55, .18 + .03 * k), KO + A((.34 + .10 * k) * s, -1.10 - .1 * k, .42 + .05 * k), KO + A((.62 + .08 * k) * s, -1.32 - .16 * k, .60), KO + A((.72 + .08 * k) * s, -1.12 - .16 * k, .66)], G(26, 14)), .048, 7); part('knot-tail', V, F, c, kd)
V, F = ball(KO + A(0, .06, .17), (.17, .17, .12), 16); part('knot-heart', V, F, GOLD, 7)
# ---- head: a porcelain bride's face, most of it lost in the hood's shadow
at('head'); V, F = lathe([(.17, 4.1), (.16, 4.5), (.18, 4.75)], 18, .02); part('neck', V + A(0, 0, .02), F, PALE, 1)
HO = A(0, 4.98, .24); n, m = G(56, 34), G(44, 26); t, h = np.meshgrid(L(0, 2 * np.pi, n), L(0, np.pi, m), indexing='ij'); X, Y, Z = np.sin(h) * np.sin(t), np.cos(h), np.sin(h) * np.cos(t); fr = np.clip(Z, 0, 1); jaw = np.clip(-Y, 0, 1)
P = np.stack([X * .50 * (1 - .34 * jaw ** 1.6), Y * .64 - .06 * jaw, Z * .50 + fr * .04], -1); P[..., 2] += .075 * np.exp(-(X / .10) ** 2 - ((Y + .20) / .15) ** 2) * (Z > 0) - .035 * (np.exp(-((np.abs(X) - .40) / .16) ** 2 - ((Y - .04) / .13) ** 2)) * (Z > 0) + .025 * np.exp(-(X / .16) ** 2 - ((Y + .52) / .07) ** 2) * (Z > 0)
V = (P + HO).reshape(-1, 3); part('face', V, grid(n, m)[:, ::-1] if False else grid(n, m), PALE, 5, uv=np.stack([P[..., 0], P[..., 1]], -1).reshape(-1, 2), x=(Z > -.05).astype(float).reshape(-1))
_h = len(PARTS); at('hood'); n, m = G(70, 40), G(30, 16); u, v = np.meshgrid(L(-1, 1, n), L(0, 1, m), indexing='ij'); a = u * np.radians(143); s = np.sqrt(np.clip(1 - np.maximum(v - .30, 0) ** 2.3 / .7 ** 2.3 * .985, 0, 1)) * (1 - .30 * np.clip(1 - v / .30, 0, 1) ** 1.8); w = 1.24 + .06 * np.cos(a)
pk = np.exp(-(u / .30) ** 2); V = np.stack([np.sin(a) * w * s, 5.14 + np.cos(a) * 1.42 * s + pk * .10 * (1 - v), 1.10 + .16 * pk - .25 * np.abs(u) ** 3 - v * 2.30], -1); V[..., 1] -= .10 * np.sin(v * np.pi) * (np.abs(u) > .8); V[..., 0] += .018 * np.sin(v * 24) * np.abs(u) ** 2; HV = V
sheet('hood', V.reshape(-1, 3), grid(n, m, True), .055, SILK, CRIM, k1=2, x=np.zeros(n * m)); PARTS[-3]['uv'] = np.c_[(u * 4).reshape(-1), (v * 3 + 9).reshape(-1)]
V, F = tube(V[:, 0], .075, 8); part('hood-rim', V, F, SILK, 0); V, F = tube(HV[:, 0] * A(.90, 1, 1) + A(0, -.03, .035), .026, 6); part('hood-rim', V, F, GOLD, 7)
at('veil')
for i in range(G(17, 13)):  # a veil of single threads hangs from the hood across her eyes, some with a gold bead
    q = (i + .5) / G(17, 13) * 2 - 1; j = int((q * .42 + 1) / 2 * (n - 1)); o = HV[j, 0] - A(0, .03, .03); l = .62 + .20 * np.sin(i * 2.4) - .30 * q * q; thread([o, o - A(.02 * q, l * .5, .0), o - A(.03 * q, l, .05)], .016, 8, k=5, name='veil', taper=False); V, F = ball(o - A(.03 * q, l, .05), .042, 8); part('bead', V, F, GOLD, 7)
flag(.25, _h); at('head')  # what the hood was hiding: horns, and an iron crown with three candles
V, F = ball(HO + A(0, .07, -.10), (.565, .72, .57), 26); part('scalp', V, F, HAIR, 9); _h = len(PARTS)
for s in (-1, 1): V, F = tube(curve([(.20 * s, 5.44, .52), (.27 * s, 5.68, .74), (.33 * s, 5.98, .80), (.30 * s, 6.24, .72)], 12), W(12, (0, .085), (.5, .06), (1, .006)), 9); part('horn', V, F, hexc('#c8323a'), 7)
q = L(0, 2 * np.pi, G(41, 25)); V, F = tube(np.c_[np.sin(q) * .60, 0 * q + 5.42, np.cos(q) * .60 + .12], .055, 8, up=(0, 1, 0)); part('crown', V, F, IRON, 7)
for a in (-1.0, 0, 1.0):
    d = A(np.sin(a), 0, np.cos(a)) * .60 + A(0, 0, .12); V, F = tube([d + A(0, 5.40, 0), d * 1.06 + A(0, 5.62, 0), d * 1.04 + A(0, 5.84, 0)], [.045, .035, .035], 7); part('crown', V, F, IRON, 7); V, F = lathe([(.001, 5.80), (.12, 5.82), (.13, 5.86), (.075, 5.87), (.075, 6.22), (.06, 6.26), (.001, 6.24)], 14, .01); part('candle', V + d * 1.04, F, SILK, 0); q = L(0, 1, 9); V, F = tube(curve([d * 1.04 + A(0, 6.2, 0), d * 1.04 + A(.03, 6.42, 0), d * 1.04 + A(0, 6.72, 0)], 9), .13 * np.maximum(np.sin(np.pi * np.clip(q * .8 + .2, 0, 1)) ** .8 * (1 - q ** 3), .01), 9); part('candle-fire', V, F, CRIM, 3, x=np.clip((V[:, 1] - 6.2) / .5, 0, 1))
flag(.6, _h); at('hair')
for s in (-1, 1):  # hair: long and black, out of the hood and over the robe
    for k in range(5): V, F = tube(curve([(.36 * s + .05 * k * s, 5.35, .38 - .13 * k), (.56 * s + .04 * k * s, 4.72, .46 - .17 * k), (.62 * s + .07 * k * s, 4.0, .68 - .22 * k), (.58 * s + .10 * k * s, 3.2, .90 - .22 * k), (.72 * s + .13 * k * s, 2.3, 1.12 - .25 * k), (.66 * s + .20 * k * s, 1.55 - .1 * (k % 2), 1.32 - .26 * k), (.86 * s + .20 * k * s, 1.2 - .1 * (k % 2), 1.44 - .26 * k)], G(34, 18)), W(G(34, 18), (0, .10), (.4, .125), (.8, .10), (1, .01)), 9, .55); part('hair', V, F, HAIR, 9)
# ---- arms: long furisode sleeves that turn crimson and come apart
def sleeve(s, sh, el, wr):
    n, k = G(44, 22), G(40, 22); P = curve([sh - A(.25 * s, 0, 0), sh, el, wr], n); H = W(n, (0, .62), (.25, .80), (.5, 1.35), (.8, 2.25), (1, 2.55)); th = L(0, 2 * np.pi, k, endpoint=False); T = unit(np.gradient(P, axis=0)); N = unit(np.cross(T, A(0, 1, 0))); V, U, X = [], [], []
    for i in range(n):
        q = i / (n - 1); d = .5 - .5 * np.cos(th); w = (.25 + .09 * np.sin(d * 7 + q * 9)) * np.sin(th) * (1.1 - .45 * d) * (1.3 - .25 * q); y = .27 - d * H[i] + .035 * np.sin(q * 21) * d; dr = -d ** 1.6 * .40 * q * s
        V.append(P[i] + np.outer(y, A(0, 1, 0)) + np.outer(w, N[i]) + np.outer(dr, A(1, 0, 0)) + np.outer(np.sin(d * 5 + q * 6) * .08 * q, N[i])); U.append(np.c_[np.full(k, q * 6), d * H[i] * 2.1]); X.append(np.clip((d * H[i] - .75) / 1.6, 0, 1))
    V = np.concatenate(V); F = [f for i in range(n - 1) for j in range(k) for f in ([i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k], [i * k + j, (i + 1) * k + (j + 1) % k, (i + 1) * k + j])]; F = np.array(F); F = F if s < 0 else F[:, ::-1]; at('sleeve' + 'RL'[s > 0]); part('sleeve', V, F[:, ::-1], SILK, 2, x=np.concatenate(X), uv=np.concatenate(U)); PARTS[-1]['q'] = np.repeat(L(0, 1, n), k); PARTS[-1]['d'] = np.concatenate([(.5 - .5 * np.cos(th)) * h / 2.55 for h in H])
    r = V[-k:]; c = r.mean(0); inn = c + (r - c) * .90 - T[-1] * .20; part('sleeve-in', np.vstack([r, inn, [c - T[-1] * .5]]), [f for j in range(k) for f in ([j, (j + 1) % k, k + (j + 1) % k], [j, k + (j + 1) % k, k + j], [k + j, k + (j + 1) % k, 2 * k])], WINE, 0); q = np.vstack([r, r[:1]]); Vt, Ft = tube(q[::1], .035, 6); part('sleeve-gold', Vt, Ft, GOLD, 7)
    at('shred' + 'RL'[s > 0]); M = G(20, 13)
    for i in range(M):
        q = .50 + .50 * (i + .5) / M; j = int(q * (n - 1)); o = V.reshape(n, k, 3)[j, k // 2 + rng.integers(-2, 3)] + A(0, .12, 0); l = rng.uniform(.7, 1.7) * (.6 + .6 * q); l = min(l, o[1] - .35); x = rng.uniform(-.15, .35) * -s; e = o + A(x, -l, rng.uniform(-.1, .25)); c = rng.uniform(.10, .22); sg = rng.choice([-1, 1]); thread([o, o + A(x * .1 + .10 * sg, -l * .35, 0), o + A(x * .6 - .10 * sg, -l * .7, 0), e] + curl(e + A(c * sg, 0, 0), c, -1.1 * sg, 0, np.pi if sg > 0 else 0, A(1, 0, 0), 6), rng.uniform(.03, .062), 30, name='shred')
TIPS = {}; HM = {}
def hand(s, o, M, bend, spread=.2, size=1.5):
    """a doll's hand: ball joints, long fingers, red nails. y runs along the fingers, z out of the palm"""
    k0 = len(PARTS); f = 'RL'[s > 0]; HM[s] = M; at('hand' + f); pt = lambda V: put(np.asarray(V) * A(s, 1, 1), o, M, size); V, F = tube(L(0, 1, 9)[:, None] * A(0, .50, 0), W(9, (0, .075), (.25, .10), (.7, .165), (1, .12)), 14, .46, up=(1, 0, 0) if False else None); part('palm', pt(V), F, PALE, 1); V, F = ball((0, -.03, 0), .10, 14); part('wrist', pt(V), F, GOLD, 7)
    for i in range(5):
        th = i == 4; JPOS[f'fin{f}{i}a'] = pt((A(-.13, .16, .02) if th else A((i - 1.5) * .088, .47 - .02 * abs(i - 1.3), 0))[None])[0]; p = A(-.13, .16, .02) if th else A((i - 1.5) * .088, .47 - .02 * abs(i - 1.3), 0); R = rot((0, 0, 1), .85 if th else (1.5 - i) * spread); a = 0.
        for j, l in enumerate((.17, .17, .19) if th else np.array((.26, .20, .22)) * (1.08 if i in (1, 2) else .95)):
            at(f'fin{f}{i}' + 'ab'[j > 0]); JPOS.setdefault(JOINT[0], pt(p[None])[0]); a += bend[i][j]; q = p + R @ A(0, np.cos(a), np.sin(a)) * l; V, F = tube(curve([p, (p + q) / 2, q], 7), W(7, (0, .043), (.5, .036), (.9, .038), (1, .008 if j == 2 else .036)), 9); part('finger', pt(V), F, PALE, 1); V, F = ball(p, .047, 9); part('knuckle', pt(V), F, PALE, 1)
            if j == 2: d = unit(q - p); V, F = tube([p + d * l * .5, p + d * l * .9, q + d * .17], [.041, .036, .003], 7); part('nail', pt(V), F, THREAD, 8); TIPS[f, i] = pt((q + d * .05)[None])[0]
            p = q
    for p in PARTS[k0:] if s < 0 else (): p['F'] = p['F'][:, ::-1]; p['N'] = -p['N']
shL, elL, wrL = A(.70, 3.98, 0), A(1.95, 3.62, .30), A(2.72, 4.62, .95); shR, elR, wrR = A(-.70, 3.98, 0), A(-1.95, 3.50, .40), A(-2.72, 3.98, 1.25)
def frame(y, z): y = unit(A(*y)); z = A(*z); z = unit(z - y * (z @ y)); return np.stack([np.cross(y, z), y, z], 1)
for s, sh, el, wr, M, b in ((1, shL, elL, wrL, frame((.22, .95, .25), (-.25, -.15, 1)), [(.25, .35, .4), (.05, .25, .3), (.15, .4, .5), (.35, .5, .6), (.2, .3, .3)]), (-1, shR, elR, wrR, frame((-.60, .48, .60), (.30, .85, -.2)), [(.10, .3, .3), (.25, .45, .4), (.40, .5, .5), (.6, .6, .5), (.3, .3, .2)])):
    sleeve(s, sh, el, wr); at('fore' + 'RL'[s > 0]); V, F = tube(curve([el * .4 + wr * .6, wr + M[:, 1] * .05], 6), .12, 12); part('forearm', V, F, PALE, 1); hand(s, wr + M[:, 1] * .10, M if s > 0 else M * A(1, 1, 1), b)
# ---- halo: a piece of the red bridge, broken off, with the web she has woven in it
at('arch'); AO, AR, ZB = A(0, 3.30, -1.45), 2.95, .42
def arc(r, z, a0, a1, w, h, col, kind, name, n=60):
    n = G(n, n // 2); a = L(a0, a1, n); c, q = np.cos(a), np.sin(a); d = np.stack([c, q, 0 * a], -1); C = AO + d * r + A(0, 0, z); e = [(-w, -h), (-w, h), (w, h), (w, -h)]; V = np.stack([C + d * y + A(0, 0, 1) * x for x, y in e], 1); V = np.repeat(V, 2, 1); V = np.roll(V, -1, 1); F = []
    for i in range(n - 1):
        for j in range(0, 8, 2): F += [[i * 8 + j, i * 8 + j + 1, i * 8 + j + 9], [i * 8 + j, i * 8 + j + 9, i * 8 + j + 8]]
    F += [[0, 4, 2], [0, 6, 4], [(n - 1) * 8 + 0, (n - 1) * 8 + 2, (n - 1) * 8 + 4], [(n - 1) * 8, (n - 1) * 8 + 4, (n - 1) * 8 + 6]]; part(name, V.reshape(-1, 3), F, col, kind)
a0, a1 = np.radians(-24), np.radians(207); arc(AR, 0, a0 + .05, a1 - .04, ZB, .07, hexc('#7a4a34'), 8, 'deck'); [arc(AR - .10, z, a0, a1, .07, .15, RED, 8, 'beam') for z in (-ZB, ZB)]
for z in (-ZB, ZB): arc(AR + .62, z, a0 + .10, a1 - .16, .045, .045, RED, 8, 'rail'); arc(AR + .36, z, a0 + .02, a1 - .08, .035, .035, RED, 8, 'rail')
for i in range(G(23, 23)):  # planks, some sprung loose
    a = a0 + .10 + (a1 - a0 - .2) * i / 22; d = A(np.cos(a), np.sin(a), 0); arc(AR + .10 + .05 * (i % 5 == 2), 0, a - .062, a + .062, ZB + .10 + .05 * (i % 3 == 0), .035, hexc('#8f5a3c' if i % 2 else '#7f4c33'), 8, 'plank', 4)
for i in range(9):  # posts with their gold onion caps
    a = a0 + .13 + (a1 - a0 - .30) * i / 8; d = A(np.cos(a), np.sin(a), 0); B = basis(d)
    for z in (-ZB, ZB):
        o = AO + A(0, 0, z); V, F = tube([o + d * r for r in (AR - .22, AR + .3, AR + .84)], .085, 8, 1, power=4); part('post', V, F, RED, 8); V, F = lathe([(.001, -.02), (.12, -.02), (.12, .05), (.075, .09), (.075, .14), (.135, .22), (.14, .28), (.09, .37), (.02, .47), (.001, .48)], 16, .012); part('giboshi', put(V, o + d * (AR + .82), B), F, GOLD, 7)
at('web')
WC = AO + A(0, .9, .0); ra = [a0 + .15 + (a1 - a0 - .3) * i / 16 for i in range(17)]; E = [AO + A(np.cos(a), np.sin(a), 0) * (AR - .2) for a in ra]
for e in E: thread([WC, (WC + e) / 2 - A(0, .05, 0), e], .022, 8, name='web', k=5, taper=False)
for q in (.40, .60, .80) if GAME else (.36, .52, .68, .84):
    for e, f in zip(E, E[1:]): p, g = WC + (e - WC) * q, WC + (f - WC) * q; m_ = (p + g) / 2; thread([p, m_ + (WC - m_) * .07, g], .015, 5, name='web', k=4, taper=False)
# ---- lanterns with voices in them
def lantern(o, s, face, name):
    at(name); y = L(-1, 1, G(33, 19)); r = .42 * np.sqrt(1 - (y * .86) ** 2) * (1 + .035 * np.cos(y * np.pi * 8)); V, F = lathe([(a, b * .56) for a, b in zip(r, y)], 28, .0); part('paper', V * s + o, F, PAPER, 6, uv=np.c_[V[:, 0] / .42, V[:, 1] / .56], x=np.full(len(V), 1. if face else 0.))
    for q in (-1, 1): V, F = lathe([(.001, .53 * q - .05), (.25, .53 * q - .05), (.25, .53 * q + .05), (.001, .53 * q + .05)], 20, .01); part('lantern-cap', V * s + o, F, IRON, 7)
    for k in range(G(5, 3)): a = k * 6.283 / G(5, 3); thread([o + A(.05 * np.cos(a), -.58, .05 * np.sin(a)) * s, o + A(.08 * np.cos(a), -.85, .08 * np.sin(a)) * s, o + A(.09 * np.cos(a), -1.1, .09 * np.sin(a)) * s], .025 * s, 6, name='tassel', k=5)
LAN = []
def hang(tip, l, s, face, name): o = tip - A(0, l, 0); lantern(o - A(0, .58 * s, 0), s, face, name); JPOS[name] = tip; thread([tip, tip - A(.03, l * .5, 0), o], .018, 6, k=5, taper=False, name='string')
hang(TIPS['L', 0], 1.0, .82, 1, 'lanA'); hang(TIPS['L', 3], 1.75, .62, 1, 'lanB'); hang(TIPS['R', 1], .75, .92, 1, 'lanC')
for i, a in enumerate((.02, .45, 2.70, 3.12)): p = AO + A(np.cos(a), np.sin(a), 0) * (AR - .28) + A(0, 0, ZB); hang(p, .28 + .15 * (i % 2), .50, 0, f'sway{i}')
if GAME: PARTS = [p for p in PARTS if p['name'] not in ('under-in', 'middle-in')]
if GAME: exec(open(HERE + '/bridge-bride-rig.py').read()); sys.exit()
out = sys.argv[1]; o = 0; V, F = [], []
for p in PARTS: V.append(np.c_[p['V'], p['N'], p['c'], p['kind'], p['ao'], p['x'], p['uv']]); F.append(p['F'] + o); o += len(p['V'])
V, F = np.concatenate(V).astype('<f4'), np.concatenate(F).astype('<u4'); open(f'{out}/{NAME}.bin', 'wb').write(V.tobytes() + F.tobytes()); json.dump(dict(n=len(V), i=F.size, floats=V.shape[1]), open(f'{out}/{NAME}.json', 'w')); print(len(V), len(F), V[:, 1].max())
