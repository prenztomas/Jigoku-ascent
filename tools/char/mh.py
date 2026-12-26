"""Loads the CC0 MakeHuman base body and applies shape targets. Units: metres, y up, facing +z."""
import gzip, json, os, numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')
_t = {}
def target(name):
    if name in _t: return _t[name]
    p = os.path.join(D, 'targets', name + '.target.gz')
    if os.path.exists(p): lines = gzip.open(p, 'rt')
    else: lines = open(os.path.join(D, 'faceunits01/targets/faceunits', name + '.target'))
    a = np.array([[float(x) for x in l.split()] for l in lines if l.strip() and not l.startswith(('#', '"'))]).reshape(-1, 4)
    _t[name] = (a[:, 0].astype(int), a[:, 1:]); return _t[name]
def load():
    v, uv, groups, g = [], [], {}, None
    for l in open(os.path.join(D, '3dobjs/base.obj')):
        s = l.split()
        if not s: continue
        if s[0] == 'v': v.append([float(x) for x in s[1:4]])
        elif s[0] == 'vt': uv.append([float(x) for x in s[1:3]])
        elif s[0] == 'g': g = s[1]
        elif s[0] == 'f': groups.setdefault(g, []).append([int(x.split('/')[0]) - 1 for x in s[1:]])
    return np.array(v), groups
def morph(v, shapes):
    v = v.copy()
    for n, w in shapes.items():
        for m in ([n.replace('*', 'l'), n.replace('*', 'r')] if '*' in n else [n[:-1] + 'Left', n[:-1] + 'Right'] if n.endswith('$') else [n]):
            i, d = target(m); v[i] += d * w
    return v
def joints(v, groups):
    J = {g: v[sorted({i for f in fs for i in f})].mean(0) for g, fs in groups.items() if g.startswith('joint-')}
    rig = json.load(open(os.path.join(D, 'rigs/standard/rig.default.json'))); rig = rig.get('bones', rig)
    def at(e):
        if e.get('strategy') == 'CUBE': return J[e['cube_name']]
        if e.get('strategy') == 'VERTEX': return v[e['vertex_index']]
        if e.get('strategy') == 'MEAN': return v[e['vertex_indices']].mean(0)
        raise ValueError(e)
    return {k: (at(b['head']), at(b['tail']), b['parent']) for k, b in rig.items()}
def weights(n):
    w = json.load(open(os.path.join(D, 'rigs/standard/weights.default.json')))['weights']
    names = list(w); W = np.zeros((n, len(names)), np.float32)
    for j, k in enumerate(names):
        for i, x in w[k]: W[i, j] = x
    return names, W / np.maximum(W.sum(1, keepdims=True), 1e-6)
