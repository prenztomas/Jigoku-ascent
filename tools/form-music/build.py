"""python3 build.py OUT_DIR [form...]  -> <form>-rite.mp3, <form>-loop.mp3 and loops.json. numpy and ffmpeg only"""
import json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from synth import *
import songs
OUT = sys.argv[1]; PRE = 0.1; ALL = ['reiki', 'kaima', 'guardian', 'fujin', 'astral']; os.makedirs(OUT, exist_ok=True)
def mp3(path, y, kbps): subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libmp3lame", "-b:a", f"{kbps}k", path], input=(np.clip(y, -1, 1).T * 32767).astype("<i2").tobytes(), check=True)
def job(n): s, y = getattr(songs, n.replace('-', '_'))(); return y, {k: round(float(20 * np.log10(v.std() + 1e-9)), 1) for k, v in s.m.stems.items()}
if __name__ == "__main__":
    names = [f"{f}-{k}" for f in (sys.argv[2:] or ALL) for k in ('rite', 'loop')]; J = f"{OUT}/../loops.json"; L = json.load(open(J)) if os.path.exists(J) else {}; p = int(PRE * SR)
    with ProcessPoolExecutor(4) as ex:
        for n, (y, st) in zip(names, ex.map(job, names)):
            if n.endswith('loop'): L[n] = [PRE, round(PRE + y.shape[1] / SR, 6)]; y = np.pad(y, ((0, 0), (p, p)), mode="wrap")
            mp3(f"{OUT}/{n}.mp3", y, 112); print(n, round(y.shape[1] / SR, 2), 's rms', round(float(20 * np.log10(y.std())), 1), 'peak', round(float(np.abs(y).max()), 2), st)
    json.dump(L, open(J, "w"), indent=1)
