"""The clean-up every fighter goes through once its parts are built: merge by distance, decimate, flat colours, cut in half and mirror,
degenerate dissolve, delete loose, shade smooth by angle. Colours, weights, expressions and shadows are carried over from the full model."""
import bpy, bmesh, numpy as np, char as C
from mesh import *
SIDE = np.arange(len(C.NAMES)); [SIDE.__setitem__(i, C.BI[n[:-1] + 'LR'[n[-1] == 'L']]) for i, n in enumerate(C.NAMES) if n[-1] in 'LR' and n[:-1] + 'LR'[n[-1] == 'L'] in C.BI]
_swap = [('kL1', 'kR1'), ('kL2', 'kR2')]
for a, b in _swap: SIDE[C.BI[a]], SIDE[C.BI[b]] = C.BI[b], C.BI[a]
FIELDS = ('W', 'c', 'e', 'g', 'ao', 'uv', 'xa', 'xb', 'xc')
MORE = 1.55  # how many of the triangles that used to be thrown away stay, for everybody. The game adds more of its own up close (src/view/fine.ts)
def curl(V, F, N):
    """0 to 1: how far each point stands out from the points round it, on an edge or a corner that gets rubbed"""
    if len(V) < 8: return np.zeros(len(V))
    k, inv = np.unique(np.round(V / .0004).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); G = inv[F]; n = len(k); m = np.zeros((n, 3)); np.add.at(m, inv, V); X = m / np.bincount(inv, minlength=n)[:, None]; M = vnorm(X, G); A = neighbours(G, n)
    e = np.concatenate([G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]); l = np.linalg.norm(X[e[:, 0]] - X[e[:, 1]], axis=1); L = np.bincount(e[:, 0], l, n) / np.maximum(np.bincount(e[:, 0], minlength=n), 1) + 1e-5
    h = np.einsum('ij,ij->i', X - A @ X, M) / L; h = np.maximum(h, .7 * (A @ h)); return np.clip((h - .10) / .30, 0, 1)[inv]
HANG = [C.BI[n] for n in ('kB1', 'kB2', 'kL1', 'kL2', 'kR1', 'kR2', 'h1', 'h2', 'h3', 's1', 's2')]
def tuck(P, gap=.0055):
    """layers never cut through each other: whatever lies under another piece of clothing is drawn in until it clears it, for skin and cloth alike"""
    import mathutils; from mathutils.bvhtree import BVHTree; vec = mathutils.Vector; groups = {}; B = {}; done = []
    side = lambda p: p['lin'] if len(p.get('lin', ())) == len(p['V']) else np.zeros(len(p['V']))
    for p in P:
        if p['part'] in (0, 1, 3, 5, 6) and len(p['V']) > 60 and 'helper' not in p['name']: groups.setdefault(p['name'], []).append(p)
    for k, ps in groups.items():
        if ps[0]['part'] != 1: continue
        o, V, F = 0, [], []
        for p in ps: V.append(p['V']); F.append(p['F'][side(p)[p['F']].max(1) < .5] + o); o += len(p['V'])
        F = np.concatenate(F)
        if len(F) > 250: V = np.concatenate(V); B[k] = (BVHTree.FromPolygons(V.tolist(), F.tolist()), V.min(0) - .02, V.max(0) + .02, np.concatenate([p['W'] for p in ps])[F].mean(1))
    def over(p, b, step=1):
        """how far outside each point the other surface lies: up to 3 cm when the point is under it, below 0 when the point pokes out through it"""
        T, lo, hi, _ = b; V, N = p['V'], unit(p['N']); q = np.full(len(V), np.nan); over.f = np.full(len(V), -1)
        for i in np.where(((V > lo) & (V < hi)).all(1) & (side(p) < .5))[0][::step]:
            n = vec(N[i]); h = T.ray_cast(vec(V[i] - N[i] * .012), n, .062)
            if h[0] is not None and h[1].dot(n) > .25: q[i] = h[3] - .012; over.f[i] = h[2]
        return q
    for k, ps in groups.items():
        for j, b in B.items():
            if j == k: continue
            if ps[0]['part'] == 1:  # which of two garments is the outer one? The one most of the other lies under
                if k not in B: continue
                u = np.concatenate([over(p, b, 5) for p in ps]); v = np.concatenate([over(p, B[k], 5) for p in groups[j]]); a_, b_ = np.nansum(u > .001), np.nansum(v > .001)
                if a_ < 12 or a_ < 1.6 * b_: continue
            for p in ps:
                d = over(p, b); body = ps[0]['part'] != 1; gap_ = .010 if body else gap; m = d < gap_
                if True:  # what lies under cloth is moved by the bones that move the cloth, so no pose can push it through. Hanging skirts don't pull on what is under them
                    hang = b[3][:, HANG].sum(1) > .04; u = (d < (.042 if body else .022)) & (over.f >= 0) & ~hang[over.f] & ((p['V'][:, 1] < 1.50) | (ps[0]['part'] == 0)); A = neighbours(p['F'], len(p['V'])); k_ = u.astype(float)
                    for _ in range(3): k_ = .5 * k_ + .5 * (A @ k_)
                    X = p['W'].copy(); X[u] = b[3][over.f[u]]; k_ = np.where(u, np.clip(k_ * 1.6 - .5, 0, 1), 0)[:, None]; p['W'] = p['W'] * (1 - k_) + X * k_
                    under = np.where((d < .042) & (over.f >= 0) & ~hang[over.f], 1., 0)
                    for _ in range(2): under = np.minimum(under, A @ under)
                    p['ply'] = np.maximum(p.get('ply', 0), under)  # how surely it is hidden: the game draws such points a little further back
                if ps[0]['part'] > 4: m &= p['V'][:, 1] < 1.565  # the neck, not the face
                if not m.any(): continue
                w = np.where(m, np.minimum(gap_ - d, .016), 0); A = neighbours(p['F'], len(p['V'])); s = w.copy(); N = p['N'].copy()
                for _ in range(3): s = np.maximum(w, .5 * s + .5 * (A @ s))
                if side(p).any(): n = len(w) // 2; s[n:] = s[:n] = np.maximum(s[:n], s[n:]); N[n:] = N[:n]  # both sides of a sheet move together
                p['V'] = p['V'] - unit(N) * s[:, None]; done.append(f'{k}<{j}:{int(m.sum())}')
    # skin that is closed in on every side, like an armpit, is hidden too, even where no cloth lies straight over it
    o, V, F = 0, [], []
    for k in B:
        for p in groups[k]:
            if p['W'][:, HANG].sum(1).mean() < .3: V.append(p['V']); F.append(p['F'] + o); o += len(p['V'])
    if V:
        T = BVHTree.FromPolygons(np.concatenate(V).tolist(), np.concatenate(F).tolist()); r = np.random.default_rng(3); D_ = unit(r.normal(size=(12, 3)))
        for p in P:
            if p['part'] != 0 or len(p['V']) < 60: continue
            h = np.zeros(len(p['V']))
            for i, (v, n) in enumerate(zip(p['V'], unit(p['N']))): h[i] = np.mean([T.ray_cast(vec(v), vec(unit(d * np.sign(d @ n) + n * .5)), .20)[0] is not None for d in D_])
            u = (h > .80).astype(float); A = neighbours(p['F'], len(u)); u = np.minimum(u, S(.35, .75, A @ u)); p['ply'] = np.maximum(p.get('ply', 0), u)
    print('tucked', ' '.join(done))
def deep(P):
    """what lies well under clothing gets ply 1: the game leaves it out altogether, so no pose can push it through (src/view/character.ts, `bury`)"""
    shown = lambda p: p['F'][p['lin'][p['F']].max(1) < .5] if len(p.get('lin', ())) == len(p['V']) else p['F']
    outer = {}
    for p in P:
        if (p['part'] != 1 and not p['name'].startswith('wrap')) or len(p['V']) < 60 or 'helper' in p['name']: continue
        f = shown(p); f = f[p['W'][f][:, :, HANG].sum(2).mean(1) < .12]
        if len(f) < 150 or p['name'] == 'bodice' or not len(p.get('lin', ())) or (p['lin'].max() < .5 and p['part'] == 1 and p['name'] not in ('trousers', 'legs')): continue  # cords and trims are lumps, not sheets
        k = np.unique(np.round(p['V'] / .0004).astype(int), axis=0, return_inverse=True)[1].ravel()[f]; e = np.sort(np.concatenate([k[:, [0, 1]], k[:, [1, 2]], k[:, [2, 0]]]), 1); at = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); u, i, c = np.unique(e, axis=0, return_index=True, return_counts=True); rim = p['V'][at[i[c == 1]].ravel()]
        a, b, c_ = (p['V'][f[:, j]] for j in range(3)); w = np.array([(1, 0, 0), (0, 1, 0), (0, 0, 1), (.5, .5, 0), (0, .5, .5), (.5, 0, .5), (.34, .33, .33)]); X = (w[:, 0, None, None] * a + w[:, 1, None, None] * b + w[:, 2, None, None] * c_).reshape(-1, 3); n = np.tile(unit(np.cross(b - a, c_ - a)), (len(w), 1)); outer[p['name']] = cKDTree(X), X, n, cKDTree(rim) if len(rim) else None, p
    tell = []
    for p in P:
        if p['part'] not in (0, 1): continue
        if p['part'] == 1 and p['name'].rstrip('01LR').split('-')[0] not in ('camisa', 'undershirt', 'shirt', 'legs', 'glove'): continue  # small things that lie on top of each other stay whole
        u = np.zeros(len(p['V']), bool)
        for k, (T, X, n, R, g) in outer.items():
            if k == p['name']: continue
            d, i = T.query(p['V'], k=6); away = np.einsum('ijk,ijk->ij', p['V'][:, None] - X[i], n[i]); near = (d[:, 0] < (.050 if p['part'] == 0 else .026)) & ((away < .001).mean(1) > .8) & (d[:, 0] ** 2 - away[:, 0] ** 2 < (.012 if k.startswith('wrap') else .022) ** 2)
            if p['part'] == 1 and near.mean() < .15: continue
            if R is not None: near &= R.query(p['V'])[0] > (.008 if k.startswith('wrap') else np.clip(.008 + 1.1 * d[:, 0], .012, .026) if p['part'] == 0 else .024)
            u |= near
        if p['part'] == 0: u &= (p['V'][:, 1] < 1.40) | (np.abs(p['V'][:, 2]) > .105)  # the neck and the slope of the shoulders show inside a collar
        if p['part'] == 1 and p['name'] in outer and u.any() and u.mean() > .97: continue
        p['ply'] = np.where(u, 1., np.minimum(p['ply'], .96)); tell.append(f"{p['name']}:{int(u[p['F']].all(1).sum())}/{len(p['F'])}") if u.any() else None
    print('buried', ' '.join(tell))
def shape(V, F, ratio, keep, mirror):
    """the Blender part of the recipe, on one shell"""
    bm = bmesh.new(); hold = bm.verts.layers.float.new('hold') if keep is not None else None; vs = [bm.verts.new(v) for v in V.tolist()]; bm.verts.ensure_lookup_table()
    for f in F.tolist():
        if len(set(f)) == 3:
            try: bm.faces.new([vs[i] for i in f])
            except ValueError: pass
    if hold is not None:
        for v, k in zip(vs, keep): v[hold] = float(k)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0002)
    me = bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    if ratio < 1:
        d = o.modifiers.new('d', 'DECIMATE'); d.ratio = ratio
        if keep is not None:
            g = o.vertex_groups.new(name='free'); h = me.attributes['hold'].data; [g.add([i], 1. - h[i].value, 'REPLACE') for i in range(len(me.vertices)) if h[i].value < 1]; d.vertex_group = 'free'; d.vertex_group_factor = 1.
        bpy.ops.object.modifier_apply(modifier='d')
    bm = bmesh.new(); bm.from_mesh(o.data); bpy.data.objects.remove(o)
    if mirror:
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=.0002, plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_inner=True)
        for v in bm.verts:
            if abs(v.co.z) < .0012: v.co.z = 0
        bmesh.ops.mirror(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], merge_dist=.0003, axis='Z'); bmesh.ops.reverse_faces(bm, faces=[f for f in bm.faces if f.calc_center_median().z < 0])  # the operator's own list leaves out the faces along the cut
    bmesh.ops.dissolve_degenerate(bm, dist=.0004, edges=bm.edges[:]); bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bmesh.ops.delete(bm, geom=[e for e in bm.edges if not e.link_faces], context='EDGES'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.verts.index_update(); W = np.array([v.co[:] for v in bm.verts]); G = np.array([[v.index for v in f.verts] for f in bm.faces]); bm.free(); return W, G
def by_angle(V, F, deg):
    """shade smooth by angle: corners sharper than this get a point, and a normal, for each side"""
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); u = unit(n); at = [[] for _ in V]; cs = np.cos(np.radians(deg)); src, N, G = [], [], F.copy()
    for i, f in enumerate(F): [at[v].append((i, k)) for k, v in enumerate(f)]
    for v, L in enumerate(at):
        sets = []
        for i, k in L:
            for s in sets:
                if any(u[i] @ u[j] > cs for j, _ in s): s.append((i, k)); break
            else: sets.append([(i, k)])
        for s in sets:
            m = unit(sum(n[i] for i, _ in s)); [G.__setitem__((i, k), len(src)) for i, k in s]; src.append(v); N.append(m)
    return np.array(src), G, np.array(N)
def recipe(P, plan, palette, soft=()):
    """plan(name) -> (share of triangles to keep, points to hold or None, mirror?, angle). soft: parts that keep the normals they were given"""
    flat = np.array(palette); out, seen = [], {}; tuck(P)
    for p in P: seen.setdefault(p['name'], []).append(p)
    for name, ps in seen.items():
        ratio, hold, mirror, deg = plan(name, ps); ratio = min(1, ratio * MORE); lin = np.concatenate([p['lin'] if len(p.get('lin', ())) == len(p['V']) else np.zeros(len(p['V'])) for p in ps]); o, V, F = 0, [], []
        for p in ps: V.append(p['V']); F.append(p['F'] + o); o += len(p['V'])
        cat = lambda k: np.concatenate([np.asarray(p[k], float) for p in ps]); V, F = np.concatenate(V), np.concatenate(F); N = unit(cat('N')); X, G = shape(V, F, ratio, None if hold is None else hold(V, cat('W')), mirror)
        src, G, M = by_angle(X, G, deg); X = X[src]; far = mirror & (X[:, 2] < 0); Z = X.copy(); Y = M.copy(); Z[far, 2] *= -1; Y[far, 2] *= -1
        d, i = cKDTree(np.c_[V, N * .012]).query(np.c_[Z, Y * .012], k=3); w = 1 / (d + 1e-5) ** 2; w /= w.sum(1, keepdims=True); take = lambda a: (a[i] * w.reshape(w.shape + (1,) * (a.ndim - 1))).sum(1); q = {k: take(cat(k)) for k in FIELDS}
        q['c'] = cat('c')[i[:, 0]]; q['e'] = cat('e')[i[:, 0]]; q['g'] = cat('g')[i[:, 0]]; q['lin'] = lin[i[:, 0]]; q['ply'] = take(np.concatenate([p['ply'] if len(p.get('ply', ())) == len(p['V']) else np.zeros(len(p['V'])) for p in ps])); q['wear'] = np.maximum(curl(X, G, M), .8 * take(curl(V, F, N))); q['W'][far] = q['W'][far][:, SIDE]
        for k in ('xa', 'xb', 'xc'): q[k][far, 2] *= -1
        if mirror: mid = np.abs(X[:, 2]) < .014; q['uv'][mid, 0] = 1; q['ao'][mid] = np.maximum(q['ao'][mid], .66)  # the cut itself is no seam: no ink and no crease down the middle
        if name in soft: H = take(N); H[far, 2] *= -1; M = unit(H)
        q['c'] = flat[np.argmin(((q['c'][:, None] - flat[None]) ** 2).sum(2), 1)]; out.append(dict(name=name, V=X, F=G, N=M, part=ps[0]['part'], bake=ps[0]['bake'], **q))
    P[:] = out; deep(P); print('recipe', sum(len(p['V']) for p in P), 'points', sum(len(p['F']) for p in P if p['part'] != 6), 'triangles shown', {p['name']: len(p['F']) for p in P})
