// The sound of a Circle while he walks or talks. It fades in, sinks under a voice, and leaves when a fight starts.
// Circle 1 has one bed of fog. Circle 2 has a tune for each kind of place and one for its fights. Pieces are fetched only when they are needed.
import type { Audio } from '../view/audio'; import { prefs } from '../ui/prefs';
import LIMBO from './audio/limbo.mp3?url'; import TOWN from './audio/c2-town.mp3?url'; import QUIET from './audio/c2-quiet.mp3?url'; import QUARTER from './audio/c2-quarter.mp3?url'; import BRIDGE from './audio/c2-bridge.mp3?url'; import FIGHT from './audio/c2-fight.mp3?url';
import CHASE from './audio/c4-chase.mp3?url'; import GOLDEN from './audio/c4-city.mp3?url'; import SNEAK from './audio/c4-sneak.mp3?url'; import AUCTION from './audio/c4-auction.mp3?url'; import CAT from './audio/c4-cat.mp3?url'; import LOOPS from './audio/loops.json';
const FILES = { limbo: LIMBO, 'c2-town': TOWN, 'c2-quiet': QUIET, 'c2-quarter': QUARTER, 'c2-bridge': BRIDGE, 'c2-fight': FIGHT, 'c4-chase': CHASE, 'c4-city': GOLDEN, 'c4-sneak': SNEAK, 'c4-auction': AUCTION, 'c4-cat': CAT };
export type Tune = keyof typeof FILES;
/** what is heard in each place; everywhere else is Limbo */
export const TUNES: Record<string, Tune> = { vault4: 'c4-sneak', wheel4: 'c4-city', under4: 'c4-city', heaven4: 'c4-city', den4: 'c4-city', gold4: 'c4-city', metro4: 'c4-city', chase4: 'c4-city', roofs4: 'c4-city', corn: 'c2-quiet', city: 'c2-town', grillhouse: 'c2-town', gold: 'c2-quiet', goldnight: 'c2-quiet', mill: 'c2-quarter', altar: 'c2-quiet', /* C3: on loan until this Circle has its own */ town: 'c2-town', hill: 'c2-quiet', grove: 'c2-quiet', river: 'c2-quiet', quarter: 'c2-quarter', bridge: 'c2-bridge', alley: 'c2-bridge', alley2: 'c2-bridge' };
interface Voice { src: AudioBufferSourceNode; g: GainNode; level: number; stopAt: number }
export class Ambience {
  private bufs = new Map<Tune, AudioBuffer | null>(); private on = new Map<Tune, Voice>();
  constructor(private a: Audio) {} /** C4: a boss in a hurry: a little faster */ rate = 1;
  /** called on every picture. want: the piece for this moment, or null for silence. talk: somebody is speaking */
  update(want: Tune | null, talk: boolean, hush = false) {
    const c = this.a.ctx; if (!c) return; if (want) this.load(c, want);
    const buf = want && this.bufs.get(want);
    if (want && buf && this.a.music && !this.on.has(want)) { const g = c.createGain(), src = c.createBufferSource(), l = LOOPS[want]; g.gain.value = 0; g.connect(c.destination); src.buffer = buf; src.loop = l.loop; src.loopStart = l.loopStart; src.loopEnd = l.loopEnd; src.connect(g); src.start(0, l.loopStart); this.on.set(want, { src, g, level: 0, stopAt: 0 }); }
    for (const [k, v] of this.on) {
      if (Math.abs(v.src.playbackRate.value - (k === want ? this.rate : 1)) > 0.01 && k === want) v.src.playbackRate.setTargetAtTime(this.rate, c.currentTime, 0.6);
      const to = prefs.music * (k === want && this.a.music ? hush ? 0.13 : talk ? 0.34 : k === 'c2-fight' || k === 'c4-chase' || k === 'c4-auction' || k === 'c4-cat' ? 0.5 : 0.58 : 0);
      if (to !== v.level) { v.g.gain.cancelScheduledValues(c.currentTime); v.g.gain.setTargetAtTime(to, c.currentTime, k === 'c2-fight' ? 0.12 : to > v.level && !v.level ? 0.8 : 0.45); v.level = to; v.stopAt = to ? 0 : c.currentTime + 4; }
      if (v.stopAt && c.currentTime > v.stopAt) { v.src.stop(); v.src.disconnect(); v.g.disconnect(); this.on.delete(k); for (const q of this.bufs.keys()) if (this.bufs.size > 3 && q !== want && !this.on.has(q) && this.bufs.get(q)) this.bufs.delete(q); /* an unpacked piece is 10 to 25 MB: only the last few stay */ }
    }
  }
  /** loaded and in charge, so the drums rest */ get here() { for (const v of this.on.values()) if (v.level > 0) return true; return false; }
  private load(c: AudioContext, k: Tune) { if (this.bufs.has(k)) return; this.bufs.set(k, null); fetch(FILES[k]).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).then(b => { this.bufs.set(k, b); }).catch(e => { console.warn('no music', k, e); }); }
}
