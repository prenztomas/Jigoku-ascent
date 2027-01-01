"""Cuts Kaouma's trousers and jacket from GarmentCode sewing patterns.
Needs a checkout of github.com/maria-korosteleva/GarmentCode (MIT); pass its path as the first argument."""
import sys, os, yaml, pickle, shutil, numpy as np
from copy import deepcopy
here = os.path.dirname(os.path.abspath(__file__)); root = sys.argv[1]; sys.path.insert(0, root); os.chdir(root)
from pathlib import Path
from assets.garment_programs.meta_garment import MetaGarment
from assets.bodies.body_params import BodyParameters
from pygarment.meshgen.boxmeshgen import BoxMesh
base = yaml.safe_load(open('assets/design_params/default.yaml'))['design']
def setp(d, path, v):
    for k in path.split('.')[:-1]: d = d[k]
    d[path.split('.')[-1]]['v'] = v
def cut(name, opts, res):
    body = BodyParameters('assets/bodies/mean_male.yaml')
    d = deepcopy(base)
    for k, v in opts.items(): setp(d, k, v)
    g = MetaGarment(name, body, d); p = g.assembly(); out = Path(here) / 'patterns' / name; shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
    folder = p.serialize(out, to_subfolder=False, with_3d=False, with_text=False, view_ids=False, with_printable=False)
    spec = next(Path(folder).glob('*_specification.json')); m = BoxMesh(spec, res); m.load(); return m, spec
def pack(m):
    """stitched mesh plus, for every triangle, its flat shape on the pattern paper"""
    V = np.array(m.vertices, float); F, R, P = [], [], []
    for pi, (n, p) in enumerate(m.panels.items()):
        g = lambda l: m.verts_loc_glob[(n, l)] if l < p.n_stitches else l - p.n_stitches + p.glob_offset
        pv = np.array(p.panel_vertices, float)[:, :2]
        for t in p.panel_faces: F.append([g(int(q)) for q in t]); R.append(pv[list(t)]); P.append(pi)
    F, R, P = np.array(F), np.array(R), np.array(P); ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])
    M = lambda a: np.stack([a[:, 2], a[:, 1], -a[:, 0]], 1) / 100  # cm, z forward -> metres, x forward
    return dict(V=M(V), F=F[ok], R=R[ok] / 100, P=P[ok], names=list(m.panels))
SETS = {
    'trousers': ({'meta.bottom': 'Pants', 'meta.wb': None, 'pants.length': .9, 'pants.width': 1.36, 'pants.flare': .95, 'pants.rise': 1., 'pants.cuff.type': 'CuffBand', 'pants.cuff.top_ruffle': 2., 'pants.cuff.cuff_len': .06}, 1.7),
    'jacket': ({'meta.upper': 'Shirt', 'meta.wb': None, 'shirt.length': .8, 'shirt.width': 1.12, 'shirt.flare': 1.0, 'sleeve.sleeveless': False, 'sleeve.length': .2, 'sleeve.end_width': 1.15, 'sleeve.connecting_width': .3, 'collar.width': .1, 'collar.fc_depth': .5, 'collar.component.style': 'Turtle', 'collar.component.depth': 6}, 1.5),
    # Nishoto: straight work trousers, and a boxy leather jacket with full sleeves
    'nishoto-trousers': ({'meta.bottom': 'Pants', 'meta.wb': None, 'pants.length': .9, 'pants.width': 1.0, 'pants.flare': .62, 'pants.rise': 1.}, 1.7),
    'nishoto-jacket': ({'meta.upper': 'Shirt', 'meta.wb': None, 'shirt.length': 1.36, 'shirt.width': 1.24, 'shirt.flare': .9, 'sleeve.sleeveless': False, 'sleeve.length': 1.0, 'sleeve.end_width': .62, 'sleeve.connecting_width': .45, 'sleeve.sleeve_angle': 30, 'collar.width': -.05, 'collar.fc_depth': .4, 'collar.component.style': 'Turtle', 'collar.component.depth': 5}, 1.6)}
if __name__ == '__main__':
    for n, (o, r) in SETS.items():
        if sys.argv[2:] and n not in sys.argv[2:]: continue
        m, _ = cut(n, o, r); q = pack(m); print(n, q['V'].shape, q['F'].shape, q['V'].min(0).round(2), q['V'].max(0).round(2), q['names']); pickle.dump(q, open(f'{here}/patterns/{n}.pkl', 'wb'))
