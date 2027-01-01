"""Instruments and mixing shared by the boss themes. Pure numpy: no samples, no third-party sounds."""
import functools
import numpy as np

SR = 44100
rng = np.random.default_rng(9)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
tt = lambda d: np.arange(int(round(d * SR))) / SR


def band(x, lo, hi, edge=0.35):
    """Zero-phase band filter with soft (log-frequency) edges."""
    n = 1 << int(np.ceil(np.log2(len(x) + 1)))
    f = np.maximum(np.fft.rfftfreq(n, 1 / SR), 1)
    g = 1 / (1 + (lo / f) ** (2 / edge)) / (1 + (f / hi) ** (2 / edge))
    return np.fft.irfft(np.fft.rfft(x, n) * g, n)[: len(x)]


def noise(d, lo, hi):
    x = band(rng.standard_normal(int(round(d * SR))), lo, hi)
    return x / (x.std() + 1e-9) * 0.3


def adsr(n, a, r):
    """Attack and release ramps, in seconds."""
    e = np.ones(n)
    a, r = min(int(a * SR), n // 2), min(int(r * SR), n // 2)
    if a: e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    if r: e[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return e


def norm(x, p=0.9):
    return x / (np.abs(x).max() + 1e-9) * p


def additive(f, amps, ph):
    """Sum harmonics; ph is phase in cycles of the fundamental, amps[k] a scalar or envelope."""
    y = np.zeros(len(ph))
    for k, a in enumerate(amps, 1):
        if k * f > 16000: break
        y += a * np.sin(2 * np.pi * (k * ph + 0.17 * k * k))
    return y


def vib_phase(f, d, rate=5.3, depth=0.006, delay=0.25, scoop=0.0, drift=0.0):
    t = tt(d)
    v = depth * np.clip((t - delay) / 0.3, 0, 1) * np.sin(2 * np.pi * rate * t + rng.uniform(0, 6))
    return np.cumsum(f * (1 + v - scoop * np.exp(-t / 0.045) + drift * t)) / SR


def pluck(f, d, bright, damp):
    """Karplus-Strong string, one period at a time."""
    n = int(round(SR / f)); m = int(d * SR / n) + 2
    p = band(np.tile(rng.uniform(-1, 1, n), 3), 40, bright)[n:2 * n]
    out = np.empty((m, n))
    for i in range(m):
        out[i] = p
        p = damp * (0.5 * p + 0.5 * np.roll(p, 1))
    # np.roll's half-sample delay plus rounding: resample to land exactly on pitch
    return np.interp(np.arange(int(round(d * SR))) * f * (n + 0.5) / SR, np.arange(m * n), out.ravel())


@functools.lru_cache(None)
def shamisen(m, d=0.5):
    t = tt(max(d, 0.35) + 0.15)
    y = norm(pluck(hz(m), len(t) / SR, 9000, 0.985))
    y = np.tanh(2.6 * y + 0.5 * y ** 2)
    skin = noise(len(t) / SR, 500, 2600) * np.exp(-t / 0.012) * 3 + np.sin(2 * np.pi * 230 * t) * np.exp(-t / 0.03) * 0.5
    return norm(band(y + skin, 160, 7500)) * np.exp(-t / 0.28) * adsr(len(t), 0, 0.05)


@functools.lru_cache(None)
def koto(m, d=1.0):
    y = norm(pluck(hz(m), d + 0.8, 5000, 0.9975))
    return y * adsr(len(y), 0.001, 0.5)


@functools.lru_cache(None)
def pizz(m, d=0.4):
    t = tt(0.45); f = hz(m)
    y = additive(f, [np.exp(-t * (7 + 5 * k)) / k for k in range(1, 9)], f * t)
    return norm(y + noise(0.45, 300, 1500) * np.exp(-t / 0.008)) * adsr(len(t), 0.002, 0.05)


@functools.lru_cache(None)
def shaku(m, d):
    """Bamboo flute: scooped attack, breath, slow deep vibrato."""
    f = hz(m); d += 0.12
    y = additive(f, [1, 0.42, 0.2, 0.07, 0.03], vib_phase(f, d, 4.8, 0.012, 0.22, 0.09))
    t = tt(d); n = len(y)
    return norm((y + noise(d, f * 0.8, f * 3.2) * (0.5 + 2.2 * np.exp(-t / 0.05))) * adsr(n, 0.045, 0.12))


@functools.lru_cache(None)
def calliope(m, d):
    """Steam organ: whistle pipes slightly out of tune with each other, steam pressure wobble."""
    f = hz(m); d += 0.06; y = 0
    for r, a in ((1, 1), (1.009, 0.7), (2.004, 0.38), (3.01, 0.14)):
        y = y + a * additive(f * r, [1, 0.22, 0.16, 0.05], vib_phase(f * r, d, 6.4, 0.007, 0.0, 0.05))
    return norm((y + noise(d, f, f * 4) * 0.7) * adsr(len(y), 0.018, 0.05))


@functools.lru_cache(None)
def brass(m, d, bite=1.0):
    f = hz(m); d += 0.1; t = tt(d); y = 0
    open_ = np.clip(t / 0.07, 0, 1) * (0.55 + 0.45 * np.exp(-t / 0.35))
    for det in (0.996, 1.0, 1.005):
        amps = [np.exp(-(k - 1) * (0.62 - 0.46 * bite * open_)) for k in range(1, 26)]
        y = y + additive(f * det, amps, vib_phase(f * det, d, 5, 0.003, 0.3, 0.025))
    return norm(np.tanh(norm(y) * 1.6)) * adsr(len(t), 0.02, 0.09)


@functools.lru_cache(None)
def strings(m, d, trem=False):
    f = hz(m); d += 0.12; y = 0
    for det in (0.994, 0.998, 1.003, 1.007):
        y = y + additive(f * det, [1 / k * (1 if k < 9 else 0.6) for k in range(1, 22)], vib_phase(f * det, d, 5.6, 0.004))
    t = tt(d)
    if trem: y = y * (0.55 + 0.45 * np.sin(2 * np.pi * 13 * t) ** 2)
    return norm(band(y, 150, 5200)) * adsr(len(t), 0.03 if d < 0.6 else 0.12, 0.1)


@functools.lru_cache(None)
def choir(m, d, vowel="ah"):
    f = hz(m); d += 0.35
    forms = {"ah": ((700, 130, 1), (1150, 150, 0.6), (2700, 250, 0.2)), "oo": ((330, 90, 1), (760, 120, 0.22), (2400, 250, 0.04))}[vowel]
    amps = [sum(g * np.exp(-0.5 * ((k * f - c) / w) ** 2) for c, w, g in forms) + 0.12 / k for k in range(1, 30)]
    y = 0
    for i in range(6):
        r = 1 + rng.normal(0, 0.005)
        y = y + additive(f * r, amps, vib_phase(f * r, d, rng.uniform(4.6, 6.2), 0.009, 0.1, 0.02) + rng.uniform())
    return norm(y + noise(d, 900, 4000) * 0.25) * adsr(len(y), 0.12, 0.35)


@functools.lru_cache(None)
def bass(m, d):
    f = hz(m); t = tt(d + 0.05)
    y = additive(f, [np.exp(-(k - 1) * (0.35 + 1.4 * t)) for k in range(1, 14)], f * t + 0.004 * np.exp(-t / 0.02))
    return norm(np.tanh(1.8 * norm(y))) * adsr(len(t), 0.004, 0.05) * np.exp(-t * 0.8)


@functools.lru_cache(None)
def chime(m, d=2.0, broken=0.0):
    """Platform chime; broken=1 bends flat and flutters like a dying tape."""
    f = hz(m); t = tt(d); y = 0
    ph = np.cumsum(f * (1 - broken * (0.012 * t + 0.01 * np.sin(2 * np.pi * 3.1 * t)))) / SR
    for r, a, q in ((1, 1, 0.9), (2.0, 0.4, 0.55), (2.76, 0.28, 0.3), (5.4, 0.12, 0.12)):
        y = y + a * np.sin(2 * np.pi * r * ph) * np.exp(-t / (q * d / 2))
    return norm(y) * adsr(len(t), 0.002, 0.2)


@functools.lru_cache(None)
def musicbox(m, d=1.6):
    f = hz(m); t = tt(d); y = 0
    for r, a, q in ((1, 1, 0.5), (2, 0.18, 0.35), (4.02, 0.3, 0.16), (6.3, 0.12, 0.06)):
        if f * r < 15000: y = y + a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / q)
    return norm(y + noise(d, 2500, 7000) * np.exp(-t / 0.004) * 0.5) * adsr(len(t), 0.001, 0.2)


# ---------- drums and train ----------
@functools.lru_cache(None)
def taiko(p=1.0, d=0.9):
    t = tt(d); f = 58 * p * (1 + 1.1 * np.exp(-t / 0.028))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (0.26 / p)) + 0.35 * np.sin(2 * np.pi * np.cumsum(f * 1.59) / SR) * np.exp(-t / 0.09)
    return norm(np.tanh(1.7 * (y + noise(d, 150, 2200) * np.exp(-t / 0.014) * 1.6))) * adsr(len(t), 0.0005, 0.1)


@functools.lru_cache(None)
def shime(v=0):
    t = tt(0.16)
    return norm(np.sin(2 * np.pi * (410 + 160 * np.exp(-t / 0.01)) * t) * np.exp(-t / 0.035) + noise(0.16, 900, 6000) * np.exp(-t / 0.02))


@functools.lru_cache(None)
def block(p=1.0):
    t = tt(0.2)
    return norm((np.sin(2 * np.pi * 620 * p * t) + 0.5 * np.sin(2 * np.pi * 1490 * p * t)) * np.exp(-t / 0.03))


@functools.lru_cache(None)
def clank(p=1.0, d=0.9):
    """Struck iron: dense inharmonic partials."""
    t = tt(d); y = 0
    for r, a, q in ((1, 1, 0.3), (1.51, 0.8, 0.22), (2.33, 0.9, 0.26), (3.17, 0.6, 0.14), (4.61, 0.5, 0.11), (6.03, 0.35, 0.07), (8.2, 0.25, 0.04)):
        y = y + a * np.sin(2 * np.pi * 417 * p * r * t + r) * np.exp(-t / (q * d))
    return norm(np.tanh(1.5 * y) + noise(d, 1500, 9000) * np.exp(-t / 0.006) * 3) * adsr(len(t), 0.0003, 0.1)


@functools.lru_cache(None)
def chuff(v=0, d=0.16, bright=1.0):
    """One steam exhaust beat; v picks a variation."""
    t = tt(d * 2); a = np.clip(t / 0.006, 0, 1)
    y = noise(d * 2, 260, 1500 * bright) * np.exp(-t / (d * 0.42)) + noise(d * 2, 2200, 6500 * bright) * np.exp(-t / (d * 0.2)) * 0.45
    return norm(a * y + 0.5 * np.sin(2 * np.pi * (74 + 40 * np.exp(-t / 0.02)) * t) * np.exp(-t / 0.05)) * adsr(len(t), 0, 0.05)


@functools.lru_cache(None)
def clack(v=0):
    """Wheel over a rail joint."""
    t = tt(0.14)
    return norm(noise(0.14, 700, 3800) * np.exp(-t / 0.012) * 2 + np.sin(2 * np.pi * (980 + 130 * v) * t) * np.exp(-t / 0.022) * 0.6 + np.sin(2 * np.pi * 145 * t) * np.exp(-t / 0.03))


def whistle(d, notes=(64, 67, 70, 75), scoop=0.10, fall=0.05, breath=0.35, growl=0.0):
    """Multi-pipe steam whistle. The default chord is diminished, so it sounds wrong on purpose."""
    t = tt(d); y = 0
    bend = 1 - scoop * np.exp(-t / 0.07) - fall * np.clip((t - d + 0.35) / 0.35, 0, 1) ** 2
    for i, m in enumerate(notes):
        f = hz(m) * (1 + rng.normal(0, 0.003))
        w = bend * (1 + 0.004 * np.sin(2 * np.pi * (5.5 + i * 0.4) * t + i))
        y = y + additive(f, [1, 0.5, 0.3, 0.13, 0.08, 0.04], np.cumsum(f * w) / SR) * (0.9 ** i)
    y = norm(y) * (1 + growl * np.sin(2 * np.pi * 31 * t))
    return norm(y + noise(d, 900, 5500) * breath * (0.6 + 1.5 * np.exp(-t / 0.06))) * adsr(len(t), 0.05, min(0.3, d / 3))


def steam(d, lo=1200, hi=9000):
    t = tt(d)
    return norm(noise(d, lo, hi) * np.exp(-t / (d * 0.33)) * (1 + 0.25 * np.sin(2 * np.pi * 23 * t)) + noise(d, 200, 900) * np.exp(-t / (d * 0.12))) * adsr(len(t), 0.012, d * 0.3)


def swell(d, lo=300, hi=7000):
    t = tt(d)
    return norm(noise(d, lo, hi)) * (t / d) ** 2.5 * adsr(len(t), 0, 0.02)


# ---------- mixer ----------
def _ir(d=2.4, decay=0.42):
    n = int(d * SR); t = np.arange(n) / SR
    ir = np.stack([band(rng.standard_normal(n), 180, 5200) * np.exp(-t / decay) for _ in range(2)])
    ir[:, : int(0.012 * SR)] = 0
    return ir / np.sqrt((ir ** 2).sum(1, keepdims=True))


IR = _ir()


class Mix:
    """Stereo canvas: named stems, one shared reverb, optional wrap-around so loops have no seam."""

    def __init__(self, seconds, tail=4.0, gain=None, ir=None):
        self.ir = IR if ir is None else ir
        self.gain = gain or {}
        self.n = int(round(seconds * SR)); self.N = self.n + int(tail * SR)
        self.stems = {}; self.send = np.zeros((2, self.N))

    def add(self, stem, t, x, vol=1.0, pan=0.0, rev=0.2):
        i = int(round(t * SR)); vol *= self.gain.get(stem, 1)
        if i < 0: x, i = x[-i:], 0
        x = x[: max(0, self.N - i)]
        lr = np.array([[np.cos((pan + 1) * np.pi / 4)], [np.sin((pan + 1) * np.pi / 4)]]) * vol * x
        buf = self.stems.setdefault(stem, np.zeros((2, self.N)))
        buf[:, i : i + len(x)] += lr; self.send[:, i : i + len(x)] += lr * rev

    def render(self, loop, drive=1.0, peak=0.84, trim=True):
        dry = sum(self.stems.values()); L = 1 << int(np.ceil(np.log2(self.N * 1.2)))
        wet = np.stack([np.fft.irfft(np.fft.rfft(self.send[c], L) * np.fft.rfft(self.ir[c], L), L)[: self.N] for c in (0, 1)])
        y = dry + wet
        if loop:
            tail = y[:, self.n :]; y = y[:, : self.n].copy(); y[:, : tail.shape[1]] += tail
        elif trim:
            y = y[:, : self.n]
        return master(y, drive, peak, loop)


def master(y, drive=1.0, peak=0.84, loop=False):
    """Rumble filter, gentle bus compression, soft limiter."""
    pad = SR // 2; mode = "wrap" if loop else "constant"
    y = np.pad(y, ((0, 0), (pad, pad)), mode=mode)
    y = np.stack([band(c, 38, 17000) + 0.45 * band(c, 1800, 17000) for c in y]); y = y / (y.std() + 1e-9) * 0.16 * drive
    w = int(0.05 * SR); p = np.cumsum(np.pad((y ** 2).mean(0), (w, 0), mode="edge")); lev = np.sqrt(np.maximum(p[w:] - p[:-w], 0) / w)
    y = y / np.maximum(1, lev / 0.17) ** 0.5
    y = np.where(np.abs(y) > 0.5, np.sign(y) * (0.5 + 0.5 * np.tanh((np.abs(y) - 0.5) / 0.5)), y) * peak
    return y[:, pad:-pad]
