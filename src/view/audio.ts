// All sound is synthesised in the browser: no audio files.
export class Audio {
  ctx?: AudioContext; private master!: GainNode; private mus!: GainNode; private verb!: ConvolverNode; private nb!: AudioBuffer; music = true; sfx = true; private next = 0; private step = 0;
  start() {
    if (this.ctx) { void this.ctx.resume(); return; } const c = this.ctx = new AudioContext(); const cmp = c.createDynamicsCompressor(); cmp.threshold.value = -14; cmp.connect(c.destination);
    this.master = c.createGain(); this.master.gain.value = 0.8; this.master.connect(cmp); this.mus = c.createGain(); this.mus.gain.value = this.music ? 0.5 : 0; this.mus.connect(cmp);
    this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.2; } this.verb = c.createConvolver(); this.verb.buffer = ir; const vg = c.createGain(); vg.gain.value = 0.32; this.verb.connect(vg); vg.connect(cmp); this.mus.connect(this.verb);
    this.next = c.currentTime + 0.1; setInterval(() => this.sched(), 60);
  }
  setMusic(on: boolean) { this.music = on; if (this.ctx) this.mus.gain.setTargetAtTime(on ? 0.5 : 0, this.ctx.currentTime, 0.1); }
  private env(g: GainNode, t: number, a: number, v: number, d: number) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  private noise(t: number, v: number, d: number, f0: number, f1: number, type: BiquadFilterType = 'bandpass', q = 1, out: AudioNode = this.master, a = 0.002) { const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); this.env(g, t, a, v, d); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + a + 0.05); }
  private tone(t: number, v: number, d: number, f0: number, f1: number, type: OscillatorType = 'sine', out: AudioNode = this.master, a = 0.002) { const c = this.ctx!, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); this.env(g, t, a, v, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + a + 0.05); }
  private taiko(t: number, v: number, p = 1) { this.tone(t, v, 0.5, 118 * p, 46 * p, 'sine', this.mus); this.noise(t, v * 0.35, 0.05, 900, 300, 'lowpass', 1, this.mus); }
  private koto(t: number, f: number, v: number) { const c = this.ctx!, n = Math.round(c.sampleRate / f), len = c.sampleRate * 1.5, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; for (let i = n; i < len; i++) d[i] = (d[i - n] + d[i - n + 1 > 0 ? i - n + 1 : 0]) * 0.4975; const s = c.createBufferSource(), g = c.createGain(), h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 160; g.gain.value = v; s.buffer = b; s.connect(h); h.connect(g); g.connect(this.mus); s.start(t); }
  private sched() {
    const c = this.ctx!; if (c.state !== 'running') return; if (this.next < c.currentTime) this.next = c.currentTime + 0.05; const sp = 60 / 104 / 4, sc = [0, 1, 5, 7, 8, 12, 13, 17];
    while (this.next < c.currentTime + 0.2) {
      const s = this.step % 128, b = s % 16, t = this.next, bar = s >> 4;
      if (this.music) {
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
      case 'whoosh': this.noise(t, 0.16 * k, 0.14, 500 * r, 2400, 'bandpass', 1.4, this.master, 0.03); break;
      case 'light': this.noise(t, 0.6, 0.07, 2200 * r, 500, 'lowpass'); this.tone(t, 0.6, 0.1, 210 * r, 70); this.noise(t, 0.2, 0.03, 5200, 3000, 'highpass'); break;
      case 'heavy': this.noise(t, 0.95, 0.2, 2600 * r, 180, 'lowpass'); this.tone(t, 1, 0.34, 170 * r, 38); this.tone(t, 0.25, 0.12, 900, 120, 'square'); this.noise(t, 0.2, 0.5, 800, 200, 'bandpass', 1, this.verb); break;
      case 'launch': this.noise(t, 0.7, 0.13, 3000, 500, 'lowpass'); this.tone(t, 0.7, 0.22, 110, 420 * r, 'triangle'); this.tone(t, 0.7, 0.2, 150, 48); break;
      case 'block': this.noise(t, 0.4, 0.06, 1400 * r, 700, 'bandpass', 2); this.tone(t, 0.3, 0.08, 320, 180, 'triangle'); break;
      case 'parry': for (const f of [1320, 1980, 2637, 3520]) this.tone(t, 0.16, 0.9, f * r, f * r * 0.995, 'sine'); this.tone(t, 0.2, 0.6, 1320, 1318, 'triangle', this.verb); this.noise(t, 0.5, 0.05, 7000, 4000, 'highpass'); break;
      case 'crush': this.noise(t, 0.9, 0.35, 5200, 400, 'bandpass', 0.7); for (let i = 0; i < 6; i++) this.tone(t + i * 0.025, 0.12, 0.14, 2400 - i * 240, 1500 - i * 100, 'square'); this.tone(t, 0.9, 0.3, 140, 40); break;
      case 'break': for (let i = 0; i < 9; i++) this.noise(t + Math.random() * 0.22, 0.5, 0.05, 900 + Math.random() * 3000, 400, 'bandpass', 3); this.noise(t, 0.7, 0.4, 1800, 200, 'lowpass'); this.noise(t, 0.3, 0.8, 2500, 500, 'bandpass', 1, this.verb); break;
      case 'splat': this.tone(t, 1, 0.3, 110, 34); this.noise(t, 0.7, 0.18, 1200, 160, 'lowpass'); break;
      case 'charge': this.tone(t, 0.3, 0.75, 70, 460, 'sawtooth', this.master, 0.3); this.noise(t, 0.35, 0.7, 300, 5200, 'bandpass', 2, this.master, 0.4); this.tone(t, 0.5, 0.4, 55, 50, 'sine', this.verb); break;
      case 'shock': this.tone(t, 1, 1, 130, 26); this.noise(t, 1, 0.7, 5000, 120, 'lowpass'); this.noise(t, 0.5, 1.2, 1600, 200, 'bandpass', 1, this.verb); this.tone(t, 0.18, 0.5, 700, 60, 'sawtooth'); break;
      case 'full': for (const [i, f] of [440, 587, 880].entries()) this.tone(t + i * 0.05, 0.16, 0.4, f, f, 'triangle', this.verb); this.tone(t, 0.12, 0.3, 440, 880, 'triangle'); break;
      case 'step': this.noise(t, 0.1 * k, 0.05, 700 * r, 250, 'lowpass'); break; case 'fall': this.tone(t, 0.6, 0.16, 95, 40); this.noise(t, 0.35, 0.12, 700, 150, 'lowpass'); break;
      case 'knock': this.tone(t, 0.22 * k, 0.09, 260 * r, 120, 'triangle'); this.noise(t, 0.16 * k, 0.05, 1500, 500, 'lowpass'); break; case 'tin': this.tone(t, 0.09 * k, 0.12, 2100 * r, 1500, 'square'); this.noise(t, 0.12 * k, 0.05, 5000, 3000); break;
      case 'ui': this.tone(t, 0.12, 0.07, 740, 740, 'triangle'); break; case 'cut': this.noise(t, 0.5, 0.25, 700, 7000, 'bandpass', 1.6, this.master, 0.12); this.taikoHit(t + 0.1); break;
    }
  }
  private taikoHit(t: number) { this.tone(t, 0.9, 0.5, 125, 44); this.noise(t, 0.3, 0.05, 1200, 400, 'lowpass'); }
}
