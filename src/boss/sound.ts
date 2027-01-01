// Recorded music and train sounds, played beside the game's own synthesised ones. They follow the same Music and Effects switches.
import { prefs } from '../ui/prefs'; import type { Audio } from '../view/audio';
const FILES = import.meta.glob<string>('./audio/*.mp3', { eager: true, query: '?url', import: 'default' });
/** where each loop starts and ends, in seconds */
const LOOPS: Record<string, [number, number]> = { 'phase-1': [0.1, 82.858617], 'phase-2': [0.1, 50.626327], 'ride-home': [0.1, 45.814286], chugging: [0.1, 3.3], 'rail-hum': [0.1, 4.1], 'engine-rumble': [0.1, 4.1] };
export type Tune = 'intro' | 'phase-1' | 'to-phase-2' | 'phase-2' | 'ride-home';
export type Noise = 'whistle-warning' | 'steam-burst' | 'smoke-puff' | 'rail-clatter' | 'brake-screech' | 'metal-clank'; export type Hum = 'chugging' | 'rail-hum' | 'engine-rumble';
/** FORMS: how loud everybody else's music is while a form's own theme plays */ let hush = 1; const all: { levels(k?: number): void }[] = []; export function quieter(k: number) { if (k === hush) return; hush = k; for (const s of all) s.levels(); }
export class Score<T extends string = Tune, N extends string = Noise, H extends string = Hum> {
  private bufs = new Map<string, AudioBuffer>(); private songs: { g: GainNode; s: AudioBufferSourceNode[] } | null = null; private hums = new Map<H, { g: GainNode; s: AudioBufferSourceNode }>(); private mus?: GainNode; private sfx?: GainNode; private want: T[] | null = null;
  /** another boss brings recordings and loops of their own */ constructor(private a: Audio, private files: Record<string, string> = FILES, private loops: Record<string, [number, number]> = LOOPS) { all.push(this); }
  /** never made quieter for another theme */ solo = false;
  private wire() { const c = this.a.ctx; if (!c || this.mus) return !!c; this.mus = c.createGain(); this.sfx = c.createGain(); const k = c.createDynamicsCompressor(); k.threshold.value = -10; this.mus.connect(k); this.sfx.connect(k); k.connect(c.destination); this.levels(); return true; }
  /** follow the switches in the menu. k: how much of the effects is left, down to nothing while an Ultimate holds the picture still */
  levels(k = 1) { if (this.mus) this.mus.gain.value = this.a.music ? 0.62 * prefs.music * (this.solo ? 1 : hush) : 0; if (this.sfx) this.sfx.gain.value = this.a.sfx ? 0.75 * prefs.sfx * k : 0; }
  /** pieces on their way, or that could not be had */ private coming = new Map<string, Promise<void>>(); private idle = 0;
  /** only: nothing but the pieces whose names begin like this */
  async load(only = '') { const c = this.a.ctx; if (!c) return; clearTimeout(this.idle); this.wire(); let fresh = false; await Promise.all(Object.entries(this.files).map(([path, url]) => { const n = path.replace(/^.*\/|\.mp3$/g, ''); if (this.bufs.has(n) || !n.startsWith(only)) return; fresh = true; const was = this.coming.get(n); if (was) return was; const p = (async () => { try { this.bufs.set(n, await c.decodeAudioData(await (await fetch(url)).arrayBuffer())); } catch (e) { console.warn('no sound for', n, e); } this.coming.delete(n); })(); this.coming.set(n, p); return p; })); if (fresh && this.want) this.play(...this.want); }
  private source(n: string, at: number, out: AudioNode) { const c = this.a.ctx!, b = this.bufs.get(n)!, s = c.createBufferSource(), l = this.loops[n]; s.buffer = b; if (l) { s.loop = true; [s.loopStart, s.loopEnd] = l; } s.connect(out); s.start(at, l ? l[0] : 0); return s; }
  /** play these one after another. The last one, if it is a loop, goes on until something else plays */
  play(...names: T[]) {
    this.want = names; const c = this.a.ctx; if (!c || !this.wire()) return; this.a.score = true; this.fade(0.25); if (names.some(n => !this.bufs.has(n))) return; const g = c.createGain(); g.connect(this.mus!); let t = c.currentTime + 0.05; const s = names.map(n => { const q = this.source(n, t, g); t += this.bufs.get(n)!.duration; return q; }); this.songs = { g, s };
  }
  private fade(sec: number) { const o = this.songs, c = this.a.ctx; this.songs = null; if (!o || !c) return; o.g.gain.setTargetAtTime(0, c.currentTime, sec / 3); for (const s of o.s) try { s.stop(c.currentTime + sec * 1.6); } catch { /* it had not begun */ } }
  one(n: N, vol = 1, rate = 1, /** -1 left, 1 right */ pan = 0) { const c = this.a.ctx; if (!c || !this.a.sfx || !this.bufs.has(n)) return; const g = c.createGain(); g.gain.value = vol; if (pan && c.createStereoPanner) { const q = c.createStereoPanner(); q.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(q); q.connect(this.sfx!); } else g.connect(this.sfx!); this.source(n, c.currentTime + 0.001, g).playbackRate.value = rate; }
  /** a sound that goes on: how loud it is now, and how fast */
  hum(n: H, vol: number, rate = 1) { const c = this.a.ctx; if (!c || !this.bufs.has(n)) return; let h = this.hums.get(n); if (!h) { if (vol < 0.01) return; const g = c.createGain(); g.gain.value = 0; g.connect(this.sfx!); h = { g, s: this.source(n, c.currentTime, g) }; this.hums.set(n, h); } h.g.gain.setTargetAtTime(vol, c.currentTime, 0.08); h.s.playbackRate.setTargetAtTime(rate, c.currentTime, 0.1); }
  /** everything off, and the game's own music back */
  stop() { this.want = null; clearTimeout(this.idle); this.idle = window.setTimeout(() => { if (!this.want && !this.hums.size) this.bufs.clear(); }, 20000); /* unpacked music is big, so it is not kept for a fight that is over. Another try within 20 s has it at once */ this.fade(1.2); for (const h of this.hums.values()) { h.s.stop(); h.g.disconnect(); } this.hums.clear(); this.a.score = false; }
}
