"""Sound for the anime cutscenes: python3 mix.py silent.mp4 cues.json out.mp4
cues: {"bed": [[file, start in the file, at, seconds, gain, fade out]], "hits": [[at, name, gain]]}. The game's own music and noises, plus a few made here."""
import json, subprocess, sys, os
import numpy as np
SR = 44100; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); rng = np.random.default_rng(5)
def load(p):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout; return np.frombuffer(b, np.float32).reshape(-1, 2).astype(float)
def T(d): return np.arange(int(d * SR)) / SR
def tone(d, f0, f1, k=5, shape='sine'):
    t = T(d); ph = 2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t / d)) / SR; w = np.sin(ph); w = np.sign(w) * .5 if shape == 'square' else w; return w * np.exp(-k * t / d)
def noise(d, lo, hi, k=5, attack=0.0):
    n = rng.standard_normal(int(d * SR)); F = np.fft.rfft(n); f = np.fft.rfftfreq(len(n), 1 / SR); F *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4); n = np.fft.irfft(F, len(n)); n /= np.abs(n).max() + 1e-9; t = T(d); e = np.exp(-k * t / d); return n[:len(t)] * (e if not attack else np.minimum(1, t / attack) * np.exp(-k * np.maximum(0, t - attack) / d))
def add(*l):
    o = np.zeros(max(int(a * SR) + len(x) for a, x in l)); [o.__setitem__(slice(int(a * SR), int(a * SR) + len(x)), o[int(a * SR):int(a * SR) + len(x)] + x) for a, x in l]; return o
S = {
 'gun': lambda: add((0, noise(.10, 300, 9000, 4) * .9), (0, tone(.22, 170, 40, 5)), (.02, noise(.9, 150, 1600, 5) * .35)),
 'punch': lambda: add((0, noise(.16, 80, 2600, 6)), (0, tone(.36, 170, 36, 5) * 1.1), (0, noise(.03, 3000, 9000, 3) * .4)),
 'big': lambda: add((0, noise(.3, 60, 3400, 6)), (0, tone(.9, 130, 26, 5) * 1.2), (.03, noise(1.4, 100, 900, 5) * .4)),
 'whoosh': lambda: noise(.42, 400, 3000, 5, .16) * .6, 'swish': lambda: noise(.2, 1500, 7000, 5, .06) * .5, 'wind': lambda: noise(2.6, 150, 900, 2, .9) * .5,
 'step': lambda: add((0, noise(.09, 100, 900, 5) * .6), (.01, noise(.16, 1500, 6000, 5) * .16)), 'slash': lambda: add((0, noise(.22, 3500, 12000, 5) * .7), (0, tone(.5, 2600, 2300, 6) * .15), (0, tone(.5, 3900, 3600, 7) * .1)),
 'cock': lambda: add((0, noise(.05, 1500, 8000, 4) * .6), (.09, noise(.06, 2000, 9000, 4) * .7), (.09, tone(.08, 2300, 1500, 5) * .2)), 'card': lambda: noise(.05, 700, 5000, 5) * .55, 'sting': lambda: add((0, tone(.7, 880, 880, 5, 'square') * .12), (0, tone(.7, 932, 932, 5, 'square') * .12), (0, noise(.3, 2000, 9000, 6) * .4)),
 'heart': lambda: add((0, tone(.22, 72, 42, 4)), (.22, tone(.26, 62, 38, 4) * .8)), 'ring': lambda: sum(tone(2.2, f, f, 5) for f in (1320, 1981, 2637)) * .12, 'low': lambda: tone(2.6, 58, 40, 3) * .8, 'rise': lambda: noise(1.2, 300, 5000, .1, 1.15) * .4,
 'siren': lambda: (lambda t: np.sin(2 * np.pi * np.cumsum(740 + 190 * np.sin(2 * np.pi * t * .62)) / SR) * np.minimum(1, t / 2) * .10)(T(4.2)), 'splash': lambda: noise(.4, 700, 5000, 5) * .5, 'thunder': lambda: add((0, noise(.4, 60, 3000, 4) * .7), (.1, noise(3, 30, 260, 4)))}
def main(src, cues, out):
    q = json.load(open(cues)); d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src], capture_output=True, text=True).stdout); n = int(d * SR); M = np.zeros((n, 2))
    def lay(x, at, g):
        i = int(at * SR); x = x if x.ndim == 2 else np.stack([x, x], 1); x = x[:max(0, n - i)]; M[i:i + len(x)] += x * g
    for f, s, at, sec, g, fade in q.get('bed', []):
        x = load(os.path.join(ROOT, f))[int(s * SR):]; m = int(sec * SR)
        while len(x) < m: x = np.concatenate([x, x])
        x = x[:m].copy(); e = np.ones(m); a = int(.04 * SR); e[:a] = np.linspace(0, 1, a); b = min(m, int(fade * SR)); 
        if b: e[-b:] *= np.linspace(1, 0, b)
        lay(x * e[:, None], at, g)
    for at, name, g in q.get('hits', []): lay(load(os.path.join(ROOT, name)) if '/' in name else S[name](), at, g)
    M = np.tanh(M * 1.05) ; M *= .89 / max(.89, np.abs(M).max()); a = int(.05 * SR); M[-a:] *= np.linspace(1, 0, a)[:, None]
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-i', src, '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:v', 'libx264', '-crf', '29', '-preset', 'slow', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-g', '48', '-c:a', 'aac', '-b:a', '112k', '-shortest', '-movflags', '+faststart', out], stdin=subprocess.PIPE); p.communicate(M.astype(np.float32).tobytes()); print(out, round(d, 2), 's', os.path.getsize(out) // 1024, 'KB', 'rms', round(float(np.sqrt((M ** 2).mean())), 3))
main(*sys.argv[1:4])
