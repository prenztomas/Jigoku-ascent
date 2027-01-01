// All sound is synthesised in the browser: no audio files.
import { prefs } from '../ui/prefs';
export class Audio {
  ctx?: AudioContext; private master!: GainNode; private mus!: GainNode; private verb!: ConvolverNode; private nb!: AudioBuffer; music = true; sfx = true; /** recorded music is playing, so the drums here rest */ score = false; // BOSS
  private next = 0; private step = 0;
  start() {
    if (this.ctx) { void this.ctx.resume(); return; } const c = this.ctx = new AudioContext(); const cmp = c.createDynamicsCompressor(); cmp.threshold.value = -14; cmp.connect(c.destination);
    this.master = c.createGain(); this.master.gain.value = 0.8 * prefs.sfx; this.master.connect(cmp); this.mus = c.createGain(); this.mus.gain.value = this.music ? 0.5 * prefs.music : 0; this.mus.connect(cmp);
    this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.2; } this.verb = c.createConvolver(); this.verb.buffer = ir; const vg = c.createGain(); vg.gain.value = 0.32; this.verb.connect(vg); vg.connect(cmp); this.mus.connect(this.verb);
    this.next = c.currentTime + 0.1; setInterval(() => this.sched(), 60);
  }
  /** follow the two sliders in the settings */
  setMusic(on: boolean) { this.music = on; if (!this.ctx) return; this.mus.gain.setTargetAtTime(on ? 0.5 * prefs.music : 0, this.ctx.currentTime, 0.1); this.master.gain.setTargetAtTime(0.8 * prefs.sfx, this.ctx.currentTime, 0.05); }
  private env(g: GainNode, t: number, a: number, v: number, d: number) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  private noise(t: number, v: number, d: number, f0: number, f1: number, type: BiquadFilterType = 'bandpass', q = 1, out: AudioNode = this.master, a = 0.002) { const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); this.env(g, t, a, v, d); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + a + 0.05); }
  private tone(t: number, v: number, d: number, f0: number, f1: number, type: OscillatorType = 'sine', out: AudioNode = this.master, a = 0.002) { const c = this.ctx!, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); this.env(g, t, a, v, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + a + 0.05); }
  private taiko(t: number, v: number, p = 1) { this.tone(t, v, 0.5, 118 * p, 46 * p, 'sine', this.mus); this.noise(t, v * 0.35, 0.05, 900, 300, 'lowpass', 1, this.mus); }
  private koto(t: number, f: number, v: number) { const c = this.ctx!, n = Math.round(c.sampleRate / f), len = c.sampleRate * 1.5, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; for (let i = n; i < len; i++) d[i] = (d[i - n] + d[i - n + 1 > 0 ? i - n + 1 : 0]) * 0.4975; const s = c.createBufferSource(), g = c.createGain(), h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 160; g.gain.value = v; s.buffer = b; s.connect(h); h.connect(g); g.connect(this.mus); s.start(t); }
  private sched() {
    const c = this.ctx!; if (c.state !== 'running') return; if (this.next < c.currentTime) this.next = c.currentTime + 0.05; const sp = 60 / 104 / 4, sc = [0, 1, 5, 7, 8, 12, 13, 17];
    while (this.next < c.currentTime + 0.2) {
      const s = this.step % 128, b = s % 16, t = this.next, bar = s >> 4;
      if (this.music && !this.score) {
        if (b === 0) this.taiko(t, 0.75); if (b === 6 || b === 10) this.taiko(t, 0.38, 1.25); if (bar % 4 === 3 && b >= 12) this.taiko(t, 0.3 + (b - 12) * 0.1, 1.5); if (b % 4 === 2) this.noise(t, 0.05, 0.03, 6000, 5000, 'highpass', 1, this.mus);
        const line = [0, -1, -1, 4, -1, 3, -1, -1, 2, -1, 1, -1, -1, 0, -1, -1], alt = [5, -1, -1, 4, -1, -1, 6, 5, -1, -1, 4, -1, 3, -1, 2, -1], n = (bar % 4 < 2 ? line : alt)[b]; if (n >= 0 && bar !== 7) this.koto(t, 146.83 * 2 ** ((sc[n] + (bar % 2 ? 0 : 0)) / 12), 0.42);
        if (b === 0 && bar % 2 === 0) { const r = [0, -4, -2, -5][bar >> 1]; for (const [m, v] of [[1, 0.13], [1.5, 0.06], [2.003, 0.05]]) { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 73.4 * 2 ** (r / 12) * m; f.type = 'lowpass'; f.frequency.setValueAtTime(180, t); f.frequency.linearRampToValueAtTime(520, t + sp * 16); f.frequency.linearRampToValueAtTime(180, t + sp * 32); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.8); g.gain.linearRampToValueAtTime(0, t + sp * 33); o.connect(f); f.connect(g); g.connect(this.mus); o.start(t); o.stop(t + sp * 34); } }
      }
      this.next += sp; this.step++;
    }
  }
  play(n: string, k = 1) {
    if (!this.ctx || !this.sfx) return; const t = this.ctx.currentTime + 0.001, r = 0.94 + Math.random() * 0.12;
    switch (n) {
      case 'crack': this.noise(t, 0.9 * k, 0.035, 9000 * r, 3200, 'highpass'); this.noise(t + 0.012, 0.5 * k, 0.22, 2600 * r, 700, 'bandpass', 0.9, this.verb); this.tone(t, 0.35 * k, 0.05, 1900 * r, 240, 'triangle'); this.noise(t + 0.02, 0.22 * k, 0.4, 900, 2600, 'bandpass', 0.7, this.master, 0.03); break;
      case 'ember': for (let i = 0; i < 4; i++) this.noise(t + Math.random() * 0.16, 0.16 * k, 0.03, 2200 + Math.random() * 3800, 1500, 'bandpass', 4); this.noise(t, 0.10 * k, 0.3, 600 * r, 1400, 'bandpass', 0.8, this.master, 0.05); break;
      case 'swish': this.noise(t, 0.2 * k, 0.13, 1800 * r, 6400, 'bandpass', 2.2, this.master, 0.03); break;
      case 'slice': this.noise(t, 0.55 * k, 0.09, 7500 * r, 2400, 'highpass'); for (const f of [2350, 3520, 4700]) this.tone(t, 0.07 * k, 0.32, f * r, f * r * 0.97, 'sine', this.verb); this.tone(t, 0.4 * k, 0.1, 240, 70); break;
      case 'gale': this.noise(t, 0.4 * k, 0.75, 420 * r, 2800, 'bandpass', 1.1, this.master, 0.12); this.noise(t, 0.2 * k, 0.9, 2400, 700, 'bandpass', 2, this.verb, 0.1); break;
      case 'sheath': this.noise(t, 0.25, 0.12, 5200, 8800, 'bandpass', 5, this.master, 0.05); this.tone(t + 0.1, 0.5, 0.06, 1900, 1500, 'square'); this.tone(t + 0.1, 0.2, 0.8, 3136, 3130, 'sine', this.verb); break;
      case 'whoosh': this.noise(t, 0.16 * k, 0.14, 500 * r, 2400, 'bandpass', 1.4, this.master, 0.03); break;
      case 'light': this.noise(t, 0.6, 0.07, 2200 * r, 500, 'lowpass'); this.tone(t, 0.6, 0.1, 210 * r, 70); this.noise(t, 0.2, 0.03, 5200, 3000, 'highpass'); break;
      case 'gun': this.noise(t, 1, 0.09, 6500 * r, 700, 'lowpass'); this.noise(t, 0.5, 0.3, 1500, 220, 'bandpass', 0.8, this.verb); this.tone(t, 0.8, 0.12, 190 * r, 48); this.tone(t + 0.05, 0.05, 0.05, 2900, 2100, 'square'); break;
      case 'heavy': this.noise(t, 0.95, 0.2, 2600 * r, 180, 'lowpass'); this.tone(t, 1, 0.34, 170 * r, 38); this.tone(t, 0.25, 0.12, 900, 120, 'square'); this.noise(t, 0.2, 0.5, 800, 200, 'bandpass', 1, this.verb); break;
      case 'launch': this.noise(t, 0.7, 0.13, 3000, 500, 'lowpass'); this.tone(t, 0.7, 0.22, 110, 420 * r, 'triangle'); this.tone(t, 0.7, 0.2, 150, 48); break;
      case 'block': this.noise(t, 0.4, 0.06, 1400 * r, 700, 'bandpass', 2); this.tone(t, 0.3, 0.08, 320, 180, 'triangle'); break;
      case 'parry': for (const f of [1320, 1980, 2637, 3520]) this.tone(t, 0.16, 0.9, f * r, f * r * 0.995, 'sine'); this.tone(t, 0.2, 0.6, 1320, 1318, 'triangle', this.verb); this.noise(t, 0.5, 0.05, 7000, 4000, 'highpass'); break;
      case 'crush': this.noise(t, 0.9, 0.35, 5200, 400, 'bandpass', 0.7); for (let i = 0; i < 6; i++) this.tone(t + i * 0.025, 0.12, 0.14, 2400 - i * 240, 1500 - i * 100, 'square'); this.tone(t, 0.9, 0.3, 140, 40); break;
      case 'break': for (let i = 0; i < 9; i++) this.noise(t + Math.random() * 0.22, 0.5, 0.05, 900 + Math.random() * 3000, 400, 'bandpass', 3); this.noise(t, 0.7, 0.4, 1800, 200, 'lowpass'); this.noise(t, 0.3, 0.8, 2500, 500, 'bandpass', 1, this.verb); break;
      case 'splat': this.tone(t, 1, 0.3, 110, 34); this.noise(t, 0.7, 0.18, 1200, 160, 'lowpass'); break;
      /* power gathering, one sound per fighter. Never a long rising buzz with rushing air: that is what a train sounds like */
      case 'charge': for (const [i, f] of [523, 659, 784, 1047, 1319].entries()) this.tone(t + i * 0.07, 0.13, 0.55, f * k, f * k, 'sine', this.verb); this.tone(t, 0.5, 0.35, 98, 65); break;
      case 'kaima': for (const [i, v] of [0.9, 0.55, 1].entries()) { this.tone(t + [0, 0.17, 0.5][i], v, 0.34, 98, 40); this.noise(t + [0, 0.17, 0.5][i], v * 0.3, 0.05, 900, 300, 'lowpass'); } for (const f of [311, 440, 622]) this.tone(t, 0.12, 1.1, f, f * 0.94, 'triangle', this.verb); break;
      case 'kaimaHit': this.tone(t, 1, 0.55, 120, 34); this.noise(t, 0.9, 0.16, 3800, 260, 'lowpass'); for (const f of [622, 880, 1245]) this.tone(t, 0.1, 0.8, f, f * 0.97, 'triangle', this.verb); break;
      case 'cock': for (const [at, f] of [[0, 1500], [0.09, 2300]]) { this.tone(t + at, 0.3, 0.05, f, f * 0.7, 'square'); this.noise(t + at, 0.35, 0.04, 5200, 2600, 'bandpass', 2); } for (const at of [0.2, 0.42]) this.tone(t + at, 0.75, 0.2, 82, 44); break;
      case 'shock': this.tone(t, 1, 1, 130, 26); this.noise(t, 1, 0.7, 5000, 120, 'lowpass'); this.noise(t, 0.5, 1.2, 1600, 200, 'bandpass', 1, this.verb); this.tone(t, 0.18, 0.5, 700, 60, 'sawtooth'); break;
      case 'orb': this.tone(t, 0.22 * k, 0.32, 880 * r, 1760 * r, 'sine', this.verb); this.tone(t, 0.2 * k, 0.16, 520 * r, 1300 * r, 'triangle'); this.noise(t, 0.12 * k, 0.12, 3000, 7000, 'bandpass', 2); break;
      case 'ray': this.tone(t, 0.3, 0.4, 1800, 420, 'sawtooth'); this.tone(t, 0.6, 0.35, 160, 60); this.noise(t, 0.5, 0.4, 6500, 1500, 'bandpass', 1.4); this.tone(t, 0.14, 0.7, 2637, 2630, 'sine', this.verb); break;
      case 'judge': this.tone(t, 1, 0.9, 120, 30); this.noise(t, 0.9, 0.8, 7000, 700, 'bandpass', 0.8); this.tone(t, 0.3, 0.8, 2400, 300, 'sawtooth'); for (const f of [1047, 1568, 2093, 3136]) this.tone(t, 0.12, 1.3, f, f * 0.998, 'sine', this.verb); break;
      case 'full': for (const [i, f] of [440, 587, 880].entries()) this.tone(t + i * 0.05, 0.16, 0.4, f, f, 'triangle', this.verb); this.tone(t, 0.12, 0.3, 440, 880, 'triangle'); break;
      case 'step': this.noise(t, 0.1 * k, 0.05, 700 * r, 250, 'lowpass'); break; case 'fall': this.tone(t, 0.6, 0.16, 95, 40); this.noise(t, 0.35, 0.12, 700, 150, 'lowpass'); break;
      case 'knock': this.tone(t, 0.22 * k, 0.09, 260 * r, 120, 'triangle'); this.noise(t, 0.16 * k, 0.05, 1500, 500, 'lowpass'); break; case 'tin': this.tone(t, 0.09 * k, 0.12, 2100 * r, 1500, 'square'); this.noise(t, 0.12 * k, 0.05, 5000, 3000); break;
      case 'now': for (const [i, f] of [2349, 3520].entries()) this.tone(t + i * 0.035, 0.17, 0.32, f, f * 0.998, 'sine', this.verb); this.tone(t, 0.12, 0.07, 1760, 2349, 'triangle'); break;
      case 'warn': this.tone(t, 0.16, 0.3, 620, 930, 'triangle', this.verb); this.tone(t, 0.14, 0.12, 930, 940, 'square'); break; case 'chime': for (const [i, f] of [659, 523, 587, 392].entries()) this.tone(t + i * 0.2, 0.13, 0.7, f, f * 0.998, 'sine', this.verb); this.noise(t, 0.04, 1, 1800, 1500, 'bandpass', 3); break;
      case 'free': for (const [i, f] of [587, 880, 1175, 1760].entries()) this.tone(t + i * 0.07, 0.11, 1.1, f, f * 1.01, 'sine', this.verb); this.noise(t, 0.12, 0.9, 900, 5000, 'bandpass', 2, this.verb, 0.3); break; case 'gong': this.tone(t, 0.6, 2.4, 92, 88); this.tone(t, 0.16, 2, 233, 229, 'sine', this.verb); this.tone(t, 0.08, 1.4, 371, 366, 'sine', this.verb); this.noise(t, 0.2, 0.08, 900, 300, 'lowpass'); break;
      case 'brush': this.noise(t, 0.16, 0.5, 2600 * r, 900, 'bandpass', 1.2, this.master, 0.12); break; case 'tear': for (let i = 0; i < 16; i++) this.noise(t + i * 0.055 + Math.random() * 0.03, 0.3, 0.06, 3200 + Math.random() * 3000, 1400, 'bandpass', 1.6); this.noise(t, 0.3, 1.1, 5200, 1200, 'highpass', 0.8, this.master, 0.2); break;
      case 'coin': for (const [i, f] of [1568, 2093, 2637].entries()) this.tone(t + i * 0.06, 0.14, 0.5, f, f, 'triangle', this.verb); this.tone(t, 0.1, 0.1, 1568, 1570, 'square'); break; case 'bell': for (let i = 0; i < 5; i++) { this.tone(t + i * 0.16, 0.16, 0.3, 1180, 1176, 'triangle', this.verb); this.tone(t + i * 0.16, 0.05, 0.2, 2960, 2950, 'sine'); } break;
      case 'smoke': this.noise(t, 0.4, 0.8, 300, 1700, 'bandpass', 0.9, this.master, 0.45); this.tone(t, 0.3, 0.8, 60, 190, 'sine', this.verb, 0.4); break; case 'warp': this.noise(t, 0.8, 0.35, 5200, 260, 'lowpass'); this.tone(t, 0.8, 0.5, 210, 42); for (const f of [784, 1175, 1568]) this.tone(t + 0.02, 0.09, 0.9, f, f * 1.01, 'sine', this.verb); break; case 'swap': this.noise(t, 0.4, 0.22, 900, 4800, 'bandpass', 1.3, this.master, 0.05); this.tone(t, 0.16, 0.18, 520, 1040, 'triangle'); break; case 'lamp': this.tone(t, 0.3, 0.12, 330 * r, 180, 'square'); this.tone(t + 0.03, 0.14, 0.5, 1320, 1318, 'sine', this.verb); break;
      /* LIFE */ case 'splash': this.noise(t, 0.16 * k, 0.16, 1500 * r, 500, 'bandpass', 1.2, this.master, 0.02); this.tone(t + 0.03, 0.05 * k, 0.09, 700 * r, 1300 * r, 'sine'); break; case 'boom': this.tone(t + 0.25, 0.32 * k, 0.8, 90, 34, 'sine', this.verb); this.noise(t + 0.25, 0.2 * k, 0.7, 900, 160, 'lowpass', 1, this.verb); for (let i = 0; i < 10; i++) this.noise(t + 0.6 + Math.random() * 0.8, 0.05 * k, 0.04, 3800, 2600, 'bandpass', 3, this.verb); break; case 'cat': this.tone(t, 0.11 * k, 0.28, 620 * r, 880 * r, 'triangle'); this.tone(t + 0.16, 0.1 * k, 0.24, 880 * r, 520 * r, 'triangle'); break;
      case 'ui': this.tone(t, 0.12, 0.07, 740, 740, 'triangle'); break; case 'cut': this.noise(t, 0.5, 0.25, 700, 7000, 'bandpass', 1.6, this.master, 0.12); this.taikoHit(t + 0.1); break;
    }
  }
  private taikoHit(t: number) { this.tone(t, 0.9, 0.5, 125, 44); this.noise(t, 0.3, 0.05, 1200, 400, 'lowpass'); }
}
