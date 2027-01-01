# The game half of station-master.py (run by it, not by itself): gives every part its joint, adds the gentle face, and packs the model.
import subprocess, tempfile, pickle, zlib, base64
JOINTS = [('root', None, (0, 0, 0)), ('body', 'root', (0, .9, 0)), ('chest', 'body', (0, 1.0, 0)), ('jaw', 'chest', (0, 2.25, -.15)), ('lid', 'chest', EYE), ('lidB', 'chest', EYE), ('brow', 'chest', (0, 3.52, .80)), ('cap', 'chest', (0, 3.85, 0)), ('stack', 'cap', so),
          ('tongue0', 'jaw', (-.22, 1.64, .75)), ('tongue1', 'tongue0', (-.25, 1.52, 1.22)), ('tongue2', 'tongue1', (-.28, 1.20, 1.30)), ('watch', 'body', (.66, 1.30, 1.10)), ('ribs', 'body', (0, 1.02, .88)), ('wheel', 'chest', HO), ('coatL', 'chest', (1.3, 3.4, -.1)), ('coatL2', 'coatL', (1.75, 2.0, -.1)), ('coatR', 'chest', (-1.3, 3.4, -.1)), ('coatR2', 'coatR', (-1.75, 2.0, -.1))]
for s, sh, el, w in (('L', (1.52, 3.12, .05), (2.28, 2.50, .10), wl), ('R', (-1.52, 3.12, .05), (-2.42, 2.42, 0), wr)): JOINTS += [('arm' + s, 'chest', sh), ('piston' + s, 'arm' + s, sh), ('fore' + s, 'piston' + s, el), ('hand' + s, 'fore' + s, w)]
JOINTS += [('lamp', 'handL', lp(A(0, .62, 0))), ('biteA', 'handR', tp(A(0, .92, 0))), ('biteB', 'handR', tp(A(0, .92, 0)))]
seen = {}
for p in PARTS:  # two joints for each finger, where its bones begin
    if p.get('f'): seen.setdefault(('L' if p['V'].mean(0)[0] > 0 else 'R',) + p['f'][:2], p['f'][2])
for (s, i, j), at in seen.items(): JOINTS.append((f'finger{s}{i}{j}', f'finger{s}{i}0' if j else 'hand' + s, at))
slips = [p for p in PARTS if p['name'] == 'ticket' and p['V'][:, 1].max() < 1.4]
for i, p in enumerate(slips): p['slip'] = i; JOINTS.append((f'slip{i}', 'body', p['V'][p['V'][:, 1] > p['V'][:, 1].max() - .02].mean(0)))
free = [(-2.95, 4.35, .6), (-3.55, 3.15, .2), (3.75, 2.05, .9), (-3.3, 1.35, 1.), (2.2, 1.35, 1.7)]; JOINTS += [(f'soul{i}', 'root', o) for i, o in enumerate(free)]; J = {n: i for i, (n, _, _) in enumerate(JOINTS)}
FACE = ('body', 'teeth', 'tusk', 'tusk-band', 'tongue', 'furnace')
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def rig(p):
    """joint, second joint and how much of the second, for every point of a part"""
    n, V = p['name'], p['V']; c = V.mean(0); side = 'L' if c[0] > 0 else 'R'; one = lambda j: (np.full(len(V), J[j]), np.full(len(V), J[j]), np.zeros(len(V)))
    two = lambda a, b, w: (np.full(len(V), J[a]), np.full(len(V), J[b]), w)
    if n == 'tongue': y, z = V[:, 1], V[:, 2]; tip, mid_ = S(1.42, 1.02, y), S(1.62, 1.44, y); return (np.where(y > 1.42, J['tongue0'], J['tongue1']), np.where(y > 1.42, J['tongue1'], J['tongue2']), np.where(y > 1.42, mid_, tip)) if not CALM else one('jaw')
    if n == 'body':
        w = S(.05, -.16, V[:, 1] - mid(np.clip(V[:, 0], -1.05, 1.05))) * S(-.45, .15, V[:, 2]) * S(.95, 1.4, V[:, 1]); up = S(3.22, 3.46, V[:, 1]) * S(4.15, 3.80, V[:, 1]) * S(.30, .65, V[:, 2]); low = V[:, 1] < .95
        return np.where(low, J['body'], J['chest']), np.where(low, J['chest'], np.where(V[:, 1] > 3.1, J['brow'], J['jaw'])), np.where(low, S(.15, .95, V[:, 1]), np.where(V[:, 1] > 3.1, up, w))
    if n == 'teeth': return one('jaw' if c[1] < mid(c[0]) else 'chest')
    if n in ('tusk', 'tusk-band', 'furnace'): return one('jaw')
    if n in ('lid', 'lidB'): return one(n)
    if n.startswith(('stack', 'cap-tear')): return one('stack')
    if n.startswith(('cap', 'badge', 'visor', 'whistle')): return one('cap')
    if n.startswith(('coat', 'piping', 'button')):  # from the shoulders to the hem: the coat's own swing, and a later one for its tails
        x, y = V[:, 0], V[:, 1]; a, b = S(3.3, 2.1, y) * S(0, .7, np.abs(x)), S(2.1, 1.0, y) * S(0, .7, np.abs(x)); k = np.where(x > 0, J['coatL'], J['coatR']); tail = y < 2.1; return np.where(tail, k, J['chest']), np.where(tail, k + 1, k), np.where(tail, b, a)
    if n == 'sleeve' or n == 'sleeve-gold' or n.startswith('shoulder'): return one('arm' + side)
    if n in ('piston', 'elbow', 'elbow-pin'): return one('piston' + side)
    if n in ('forearm', 'forearm-band', 'rod'): return one('fore' + side)
    if n == 'hand': return one(f"finger{side}{p['f'][0]}{p['f'][1]}") if p.get('f') else one('hand' + side)
    if 'slip' in p: return one(f"slip{p['slip']}")
    if n in ('watch', 'dial', 'chain'): return one('watch')
    if n == 'rib': return one('ribs')
    if n == 'rope': return one('body')
    if n.startswith('lantern'): return one('lamp')
    if n in ('soul', 'soul-face'): d = [np.linalg.norm(c - A(*o)) for o in free] + [np.linalg.norm(c - LT)]; i = int(np.argmin(d)); return one(f'soul{i}' if i < len(free) else 'lamp')
    if n in ('punch-jawA', 'punch-teethA'): return one('biteA')
    if n in ('punch-jawB', 'punch-teethB', 'punch-eyeB'): return one('biteB')
    if n.startswith('punch') or n.startswith('ticket') and c[0] < -1.7: return one('handR' if c[0] > -9 and not (n.startswith('ticket')) else 'biteA')
    if n.startswith(('wheel', 'spoke')): return one('wheel')
    return one('chest')
if CALM:  # only the face is wanted from this run
    pickle.dump([p for p in PARTS if p['name'] in FACE], open(sys.argv[1], 'wb')); sys.exit()
tmp = tempfile.mktemp(); subprocess.run([sys.executable, __file__, tmp, 'game', 'calm'], check=True); kind_face = pickle.load(open(tmp, 'rb'))
groups = [[p for p in PARTS if p['name'] not in FACE], [p for p in PARTS if p['name'] in FACE], kind_face]; o = 0; B, IX, cnt = [], [], []
for g in groups:
    F = []
    for p in g: a, b, w = rig(p); B.append((p['V'], p['N'], p['c'], np.c_[p['kind'] / 255, p['ao'], p['x']], p['uv'], a, b, w)); F.append(p['F'] + o); o += len(p['V'])
    IX.append(np.concatenate(F)); cnt.append(IX[-1].size)
C = [np.concatenate([q[i] for q in B]) for i in range(8)]; u8 = lambda a: np.clip(np.round(np.asarray(a) * 255), 0, 255).astype('u1'); Q = 5000; pad = lambda b: b + b'\0' * (-len(b) % 4)
raw = b''.join(map(pad, [np.round(C[0] * Q).astype('<i2').tobytes(), np.round(np.clip(C[1], -1, 1) * 127).astype('i1').tobytes(), u8(C[2]).tobytes(), u8(C[3]).tobytes(), np.round(np.clip(C[4], 0, 1) * 65535).astype('<u2').tobytes(), np.c_[C[5], C[6]].astype('u1').tobytes(), u8(C[7]).tobytes(), np.concatenate(IX).astype('<u4').tobytes()]))
data = base64.b64encode(zlib.compress(raw, 9)).decode(); f3 = lambda v: '[' + ', '.join(f'{float(x):.3f}' for x in v) + ']'
open(f'{sys.argv[1]}/station-master.ts', 'w').write(f"""// Generated by tools/char/station-master.py
export const JOINTS: [name: string, parent: string | null, at: [number, number, number]][] = [{', '.join(f"['{n}', {'null' if q is None else repr(q)}, {f3(at)}]" for n, q, at in JOINTS)}];
/** the line the fingers of each hand bend round */
export const KNUCKLE = {{ L: {f3(KNUCKLE[True])}, R: {f3(KNUCKLE[False])} }} as const;
/** i: how many corners belong to everything but the face, the cursed face, and the gentle face */
export default {{ n: {o}, i: [{', '.join(map(str, cnt))}], q: {Q}, data: '{data}' }};
""")
print(o, 'points;', [c // 3 for c in cnt], 'triangles (rest, cursed face, gentle face);', len(data) // 1024, 'KB')
import collections; q = collections.Counter(); [q.update({p['name']: len(p['F'])}) for p in PARTS]; print(q.most_common(24))
